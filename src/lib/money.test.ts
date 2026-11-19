import { describe, expect, it } from "vitest";
import { computeBalances, settleUp, splitEqually, summarizeBudget, summarizeGifts, type ExpenseLine } from "./money";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("splitEqually", () => {
  it("always sums to the amount", () => {
    for (const [amount, n] of [[100, 3], [1, 5], [0, 4], [7, 7], [1000, 6], [999, 2]]) {
      const shares = splitEqually(amount, n);
      expect(shares).toHaveLength(n);
      expect(sum(shares)).toBe(amount);
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
    }
  });

  it("gives the leftover rupees to the first people", () => {
    expect(splitEqually(100, 3)).toEqual([34, 33, 33]);
  });

  it("rejects bad input", () => {
    expect(() => splitEqually(-1, 2)).toThrow();
    expect(() => splitEqually(10.5, 2)).toThrow();
    expect(() => splitEqually(10, 0)).toThrow();
  });
});

describe("balances and settle-up", () => {
  // Naran trip: Ali pays the jeep for all three, Bilal pays dinner for all three.
  const expenses: ExpenseLine[] = [
    { paidById: "ali", amountPkr: 9000, shares: splitEqually(9000, 3).map((s, i) => ({ membershipId: ["ali", "bilal", "sana"][i], sharePkr: s })) },
    { paidById: "bilal", amountPkr: 3000, shares: splitEqually(3000, 3).map((s, i) => ({ membershipId: ["ali", "bilal", "sana"][i], sharePkr: s })) },
  ];

  it("balances add up to zero", () => {
    const b = computeBalances(expenses);
    expect(sum([...b.values()])).toBe(0);
  });

  it("computes who is owed what", () => {
    const b = computeBalances(expenses);
    // Ali paid 9000, owes 3000+1000; Bilal paid 3000, owes 3000+1000; Sana owes 4000.
    expect(b.get("ali")).toBe(5000);
    expect(b.get("bilal")).toBe(-1000);
    expect(b.get("sana")).toBe(-4000);
  });

  it("settles with the fewest transfers and everyone ends at zero", () => {
    const b = computeBalances(expenses);
    const transfers = settleUp(b);
    expect(transfers.length).toBeLessThanOrEqual(b.size - 1);
    const after = new Map(b);
    for (const t of transfers) {
      after.set(t.from, (after.get(t.from) ?? 0) + t.amountPkr);
      after.set(t.to, (after.get(t.to) ?? 0) - t.amountPkr);
    }
    for (const v of after.values()) expect(v).toBe(0);
    expect(transfers).toEqual([
      { from: "sana", to: "ali", amountPkr: 4000 },
      { from: "bilal", to: "ali", amountPkr: 1000 },
    ]);
  });

  it("needs no transfers when everyone is even", () => {
    expect(settleUp(new Map([["a", 0], ["b", 0]]))).toEqual([]);
  });

  it("handles a larger group without leaving anyone unsettled", () => {
    const people = ["a", "b", "c", "d", "e", "f"];
    const lines: ExpenseLine[] = people.map((p, i) => ({
      paidById: p,
      amountPkr: 1000 * (i + 1) + 7,
      shares: splitEqually(1000 * (i + 1) + 7, people.length).map((s, j) => ({ membershipId: people[j], sharePkr: s })),
    }));
    const b = computeBalances(lines);
    const transfers = settleUp(b);
    expect(transfers.length).toBeLessThanOrEqual(people.length - 1);
    const after = new Map(b);
    for (const t of transfers) {
      after.set(t.from, (after.get(t.from) ?? 0) + t.amountPkr);
      after.set(t.to, (after.get(t.to) ?? 0) - t.amountPkr);
    }
    for (const v of after.values()) expect(v).toBe(0);
  });
});

describe("summarizeGifts", () => {
  it("totals cash, counts items and what is still to return, and groups people case-insensitively", () => {
    const s = summarizeGifts([
      { direction: "received", personName: "Phuppo Nasreen", kind: "cash", amountPkr: 5000, reciprocated: false },
      { direction: "received", personName: "phuppo  nasreen", kind: "cash", amountPkr: 1000, reciprocated: true },
      { direction: "received", personName: "Chachu", kind: "item", amountPkr: null, reciprocated: false },
      { direction: "given", personName: "Phuppo Nasreen", kind: "cash", amountPkr: 2000, reciprocated: false },
    ]);
    expect(s.cashReceived).toBe(6000);
    expect(s.cashGiven).toBe(2000);
    expect(s.itemsReceived).toBe(1);
    expect(s.toReturn).toBe(2);
    const p = s.people.find((x) => x.name === "Phuppo Nasreen")!;
    expect(p).toMatchObject({ received: 6000, given: 2000, net: 4000 });
    expect(s.people).toHaveLength(2);
  });
});

describe("summarizeBudget", () => {
  it("uses actual cost when known, otherwise the estimate", () => {
    const s = summarizeBudget([
      { category: "Catering", estimatedPkr: 500000, actualPkr: 520000, paid: true },
      { category: "Catering", estimatedPkr: 100000, actualPkr: null, paid: false },
      { category: "Decor", estimatedPkr: 80000, actualPkr: null, paid: false },
    ]);
    expect(s.estimated).toBe(680000);
    expect(s.projected).toBe(700000);
    expect(s.paid).toBe(520000);
    expect(s.outstanding).toBe(180000);
    expect(s.byCategory[0]).toEqual({ category: "Catering", estimated: 600000, projected: 620000 });
  });
});
