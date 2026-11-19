import { and, asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { budgetItems, gifts, type BudgetItem, type Event, type Gift } from "@/db/schema";
import type { BudgetItemInput, GiftInput } from "@/lib/validation";
import { ForbiddenError } from "./session";

// Everything in this file is the family's private record. Callers must have checked requireHost().

const MAX_GIFTS = 3000;
const MAX_BUDGET_ITEMS = 500;

export const listGifts = (eventId: string): Promise<Gift[]> =>
  getDb().select().from(gifts).where(eq(gifts.eventId, eventId)).orderBy(desc(gifts.createdAt));

export async function addGift(event: Event, input: GiftInput): Promise<void> {
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(gifts).where(eq(gifts.eventId, event.id));
  if (n >= MAX_GIFTS) throw new ForbiddenError("The gift ledger is full");
  await db.insert(gifts).values({
    eventId: event.id,
    direction: input.direction,
    personName: input.personName,
    relation: input.relation,
    kind: input.kind,
    amountPkr: input.kind === "cash" ? input.amountPkr : null,
    item: input.kind === "item" ? input.item : null,
    note: input.note,
  });
}

export async function toggleGiftReturned(event: Event, giftId: string): Promise<void> {
  const db = getDb();
  const [g] = await db.select().from(gifts).where(and(eq(gifts.id, giftId), eq(gifts.eventId, event.id))).limit(1);
  if (!g) return;
  await db.update(gifts).set({ reciprocated: !g.reciprocated }).where(eq(gifts.id, giftId));
}

export async function deleteGift(event: Event, giftId: string): Promise<void> {
  await getDb().delete(gifts).where(and(eq(gifts.id, giftId), eq(gifts.eventId, event.id)));
}

export const listBudget = (eventId: string): Promise<BudgetItem[]> =>
  getDb().select().from(budgetItems).where(eq(budgetItems.eventId, eventId)).orderBy(asc(budgetItems.category), asc(budgetItems.createdAt));

export async function addBudgetItem(event: Event, input: BudgetItemInput): Promise<void> {
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(budgetItems).where(eq(budgetItems.eventId, event.id));
  if (n >= MAX_BUDGET_ITEMS) throw new ForbiddenError("The budget is full");
  await db.insert(budgetItems).values({
    eventId: event.id,
    category: input.category,
    label: input.label,
    estimatedPkr: input.estimatedPkr,
    actualPkr: input.actualPkr,
    vendorName: input.vendorName,
    vendorPhone: input.vendorPhone,
  });
}

export async function setBudgetActual(event: Event, itemId: string, actualPkr: number | null): Promise<void> {
  await getDb()
    .update(budgetItems)
    .set({ actualPkr })
    .where(and(eq(budgetItems.id, itemId), eq(budgetItems.eventId, event.id)));
}

export async function toggleBudgetPaid(event: Event, itemId: string): Promise<void> {
  const db = getDb();
  const [item] = await db.select().from(budgetItems).where(and(eq(budgetItems.id, itemId), eq(budgetItems.eventId, event.id))).limit(1);
  if (!item) return;
  await db.update(budgetItems).set({ paid: !item.paid }).where(eq(budgetItems.id, itemId));
}

export async function deleteBudgetItem(event: Event, itemId: string): Promise<void> {
  await getDb().delete(budgetItems).where(and(eq(budgetItems.id, itemId), eq(budgetItems.eventId, event.id)));
}
