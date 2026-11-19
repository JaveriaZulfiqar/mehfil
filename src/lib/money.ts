/** All money is whole Pakistani rupees (integers). No floats, so totals always add up exactly. */

/**
 * Split `amount` between `n` people. Everyone gets the floor; the leftover rupees go one each to the first
 * people, so the shares always sum to exactly `amount`.
 */
export function splitEqually(amount: number, n: number): number[] {
  if (!Number.isInteger(amount) || amount < 0) throw new Error("amount must be a non-negative integer");
  if (!Number.isInteger(n) || n < 1) throw new Error("need at least one person");
  const base = Math.floor(amount / n);
  const extra = amount - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

export interface ExpenseLine {
  paidById: string;
  amountPkr: number;
  /** Who owes what for this expense. Should sum to amountPkr. */
  shares: { membershipId: string; sharePkr: number }[];
}

/** Net position per person: positive means the group owes them, negative means they owe the group. */
export function computeBalances(expenses: ExpenseLine[]): Map<string, number> {
  const balance = new Map<string, number>();
  const add = (id: string, delta: number) => balance.set(id, (balance.get(id) ?? 0) + delta);
  for (const e of expenses) {
    add(e.paidById, e.amountPkr);
    for (const s of e.shares) add(s.membershipId, -s.sharePkr);
  }
  return balance;
}

export interface Transfer {
  from: string;
  to: string;
  amountPkr: number;
}

/**
 * Settle-up with the fewest payments (greedy min-cash-flow): repeatedly let the biggest debtor pay the biggest
 * creditor. At most (people - 1) transfers, and the money moved is minimal for this approach.
 */
export function settleUp(balances: Map<string, number>): Transfer[] {
  const debtors: { id: string; amt: number }[] = [];
  const creditors: { id: string; amt: number }[] = [];
  for (const [id, v] of [...balances.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (v < 0) debtors.push({ id, amt: -v });
    else if (v > 0) creditors.push({ id, amt: v });
  }
  const transfers: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amt - a.amt || (a.id < b.id ? -1 : 1));
    creditors.sort((a, b) => b.amt - a.amt || (a.id < b.id ? -1 : 1));
    const d = debtors[0];
    const c = creditors[0];
    const pay = Math.min(d.amt, c.amt);
    transfers.push({ from: d.id, to: c.id, amountPkr: pay });
    d.amt -= pay;
    c.amt -= pay;
    if (d.amt === 0) debtors.shift();
    if (c.amt === 0) creditors.shift();
  }
  return transfers;
}

export const formatPkr = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

/* ---------- Neondra / salami ledger ---------- */

export interface GiftLine {
  direction: "received" | "given";
  personName: string;
  kind: "cash" | "item";
  amountPkr: number | null;
  reciprocated: boolean;
}

export interface GiftSummary {
  cashReceived: number;
  cashGiven: number;
  itemsReceived: number;
  /** Received gifts the family has not yet returned. */
  toReturn: number;
  people: { name: string; received: number; given: number; net: number }[];
}

const personKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

export function summarizeGifts(gifts: GiftLine[]): GiftSummary {
  const people = new Map<string, { name: string; received: number; given: number }>();
  let cashReceived = 0;
  let cashGiven = 0;
  let itemsReceived = 0;
  let toReturn = 0;

  for (const g of gifts) {
    const p = people.get(personKey(g.personName)) ?? { name: g.personName.trim(), received: 0, given: 0 };
    const amt = g.kind === "cash" ? (g.amountPkr ?? 0) : 0;
    if (g.direction === "received") {
      cashReceived += amt;
      if (g.kind === "item") itemsReceived += 1;
      if (!g.reciprocated) toReturn += 1;
      p.received += amt;
    } else {
      cashGiven += amt;
      p.given += amt;
    }
    people.set(personKey(g.personName), p);
  }

  return {
    cashReceived,
    cashGiven,
    itemsReceived,
    toReturn,
    people: [...people.values()]
      .map((p) => ({ ...p, net: p.received - p.given }))
      .sort((a, b) => b.net - a.net || a.name.localeCompare(b.name)),
  };
}

/* ---------- Budget ---------- */

export interface BudgetLine {
  category: string;
  estimatedPkr: number;
  actualPkr: number | null;
  paid: boolean;
}

export interface BudgetSummary {
  estimated: number;
  /** Actual cost where known, otherwise the estimate. */
  projected: number;
  paid: number;
  outstanding: number;
  byCategory: { category: string; estimated: number; projected: number }[];
}

export function summarizeBudget(lines: BudgetLine[]): BudgetSummary {
  let estimated = 0;
  let projected = 0;
  let paid = 0;
  const cats = new Map<string, { category: string; estimated: number; projected: number }>();
  for (const l of lines) {
    const cost = l.actualPkr ?? l.estimatedPkr;
    estimated += l.estimatedPkr;
    projected += cost;
    if (l.paid) paid += cost;
    const c = cats.get(l.category) ?? { category: l.category, estimated: 0, projected: 0 };
    c.estimated += l.estimatedPkr;
    c.projected += cost;
    cats.set(l.category, c);
  }
  return {
    estimated,
    projected,
    paid,
    outstanding: projected - paid,
    byCategory: [...cats.values()].sort((a, b) => b.projected - a.projected),
  };
}
