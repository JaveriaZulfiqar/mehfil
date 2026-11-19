import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { expenseShares, expenses, memberships, type Event, type Membership } from "@/db/schema";
import { computeBalances, settleUp, splitEqually, type ExpenseLine, type Transfer } from "@/lib/money";
import type { ExpenseInput } from "@/lib/validation";
import { enforce } from "./rate-limit";
import { ForbiddenError, isHost } from "./session";

const MAX_EXPENSES = 500;

export interface ExpenseView {
  id: string;
  description: string;
  amountPkr: number;
  paidById: string;
  paidByName: string;
  sharedBy: number;
  createdAt: string;
  canDelete: boolean;
}

export interface HisaabView {
  people: { id: string; name: string; balance: number }[];
  expenses: ExpenseView[];
  transfers: Transfer[];
  totalPkr: number;
}

/** Everything the Hisaab page shows: expenses, each person's net position, and the suggested settle-up. */
export async function getHisaab(event: Event, viewer: Membership): Promise<HisaabView> {
  const db = getDb();
  const people = await db
    .select({ id: memberships.id, name: memberships.displayName })
    .from(memberships)
    .where(and(eq(memberships.eventId, event.id), isNull(memberships.revokedAt)))
    .orderBy(asc(memberships.createdAt));
  const nameOf = new Map(people.map((p) => [p.id, p.name]));

  const rows = await db.select().from(expenses).where(eq(expenses.eventId, event.id)).orderBy(desc(expenses.createdAt));
  const shareRows = rows.length
    ? await db.select().from(expenseShares).where(inArray(expenseShares.expenseId, rows.map((r) => r.id)))
    : [];

  const sharesByExpense = new Map<string, { membershipId: string; sharePkr: number }[]>();
  for (const s of shareRows) {
    const list = sharesByExpense.get(s.expenseId) ?? [];
    list.push({ membershipId: s.membershipId, sharePkr: s.sharePkr });
    sharesByExpense.set(s.expenseId, list);
  }

  const lines: ExpenseLine[] = rows.map((r) => ({
    paidById: r.paidById,
    amountPkr: r.amountPkr,
    shares: sharesByExpense.get(r.id) ?? [],
  }));
  const balances = computeBalances(lines);
  const host = isHost(viewer);

  return {
    people: people.map((p) => ({ ...p, balance: balances.get(p.id) ?? 0 })),
    expenses: rows.map((r) => ({
      id: r.id,
      description: r.description,
      amountPkr: r.amountPkr,
      paidById: r.paidById,
      paidByName: nameOf.get(r.paidById) ?? "Former guest",
      sharedBy: sharesByExpense.get(r.id)?.length ?? 0,
      createdAt: r.createdAt.toISOString(),
      canDelete: host || r.paidById === viewer.id,
    })),
    transfers: settleUp(balances),
    totalPkr: rows.reduce((sum, r) => sum + r.amountPkr, 0),
  };
}

export async function addExpense(event: Event, viewer: Membership, input: ExpenseInput): Promise<void> {
  // Guests record what they paid themselves; only hosts may record on behalf of someone else.
  if (input.paidById !== viewer.id && !isHost(viewer)) throw new ForbiddenError("You can only add your own payments");
  await enforce(`expense:${viewer.id}`, 40, 600);

  const db = getDb();
  const sharers = [...new Set(input.shareWith)].sort();
  const involved = [...new Set([input.paidById, ...sharers])];
  const valid = await db
    .select({ id: memberships.id })
    .from(memberships)
    .where(and(eq(memberships.eventId, event.id), isNull(memberships.revokedAt), inArray(memberships.id, involved)));
  if (valid.length !== involved.length) throw new ForbiddenError("Pick people who are in this event");

  const [{ n }] = await db.select({ n: count() }).from(expenses).where(eq(expenses.eventId, event.id));
  if (n >= MAX_EXPENSES) throw new ForbiddenError("This event has reached its expense limit");

  const shares = splitEqually(input.amountPkr, sharers.length);
  await db.transaction(async (tx) => {
    const [exp] = await tx
      .insert(expenses)
      .values({ eventId: event.id, paidById: input.paidById, amountPkr: input.amountPkr, description: input.description })
      .returning({ id: expenses.id });
    await tx.insert(expenseShares).values(sharers.map((id, i) => ({ expenseId: exp.id, membershipId: id, sharePkr: shares[i] })));
  });
}

export async function deleteExpense(event: Event, viewer: Membership, expenseId: string): Promise<void> {
  const db = getDb();
  const [row] = await db.select().from(expenses).where(and(eq(expenses.id, expenseId), eq(expenses.eventId, event.id))).limit(1);
  if (!row) return;
  if (!isHost(viewer) && row.paidById !== viewer.id) throw new ForbiddenError("Only the person who paid, or a host, can delete this");
  await db.delete(expenses).where(eq(expenses.id, expenseId));
}
