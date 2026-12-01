import { describe, expect, it } from "vitest";

import { computeBalances } from "./balances";
import { monthlyReport, type ChoreCompletion, type DatedExpense } from "./report";
import type { Member } from "./types";

const members: Member[] = [
  { id: "a", name: "Alex" },
  { id: "s", name: "Sam" },
  { id: "k", name: "Kim" },
];

const done = (memberId: string, weight: number, doneOn: string, choreId = "c-trash"): ChoreCompletion => ({
  choreId,
  memberId,
  weight,
  doneOn,
});

const rowOf = (report: ReturnType<typeof monthlyReport>, id: string) => report.rows.find((r) => r.memberId === id);

describe("monthlyReport — effort points", () => {
  it("AC US8.1: every member gets exactly one row, in join order, all zeros when nothing happened", () => {
    const report = monthlyReport({ members, month: "2026-11", completions: [], expenses: [] });
    expect(report.month).toBe("2026-11");
    expect(report.rows.map((r) => r.memberId)).toEqual(["a", "s", "k"]);
    for (const row of report.rows) {
      expect(row).toMatchObject({ points: 0, paid: 0, owed: 0 });
    }
  });

  it("AC US8.2: points are the sum of the weights of the member's completions that month", () => {
    const report = monthlyReport({
      members,
      month: "2026-11",
      completions: [done("a", 3, "2026-11-03", "c-bathroom"), done("a", 1, "2026-11-10"), done("s", 2, "2026-11-12", "c-kitchen")],
      expenses: [],
    });
    expect(rowOf(report, "a")?.points).toBe(4);
    expect(rowOf(report, "s")?.points).toBe(2);
    expect(rowOf(report, "k")?.points).toBe(0);
  });

  it("AC US8.2: the first and last day of the month count; the days around it don't", () => {
    const report = monthlyReport({
      members,
      month: "2026-11",
      completions: [
        done("a", 1, "2026-10-31"),
        done("a", 2, "2026-11-01"),
        done("a", 3, "2026-11-30"),
        done("a", 4, "2026-12-01"),
      ],
      expenses: [],
    });
    expect(rowOf(report, "a")?.points).toBe(5);
  });

  it("AC US8.2: a completion keeps the weight it was done with", () => {
    const report = monthlyReport({
      members,
      month: "2026-11",
      completions: [done("k", 2, "2026-11-05", "c-bathroom"), done("k", 3, "2026-11-19", "c-bathroom")],
      expenses: [],
    });
    expect(rowOf(report, "k")?.points).toBe(5);
  });
});

const expenses: DatedExpense[] = [
  // Oct 31 and Dec 1 are outside November and must not count.
  { id: "e-oct", description: "Halloween snacks", paidBy: "a", total: 3000, split: { mode: "even" }, date: "2026-10-31" },
  { id: "e-rent", description: "Rent", paidBy: "a", total: 270000, split: { mode: "shares", shares: { a: 2, s: 1, k: 1 } }, date: "2026-11-01" },
  { id: "e-power", description: "Electricity", paidBy: "s", total: 8737, split: { mode: "even" }, date: "2026-11-15" },
  { id: "e-pizza", description: "Pizza night", paidBy: "s", total: 4200, split: { mode: "even", among: ["s", "k"] }, date: "2026-11-30" },
  { id: "e-dec", description: "Groceries", paidBy: "k", total: 5000, split: { mode: "even" }, date: "2026-12-01" },
];

describe("monthlyReport — money", () => {
  const report = monthlyReport({ members, month: "2026-11", completions: [], expenses });

  it("AC US8.3: paid is the total of the expenses the member paid that month", () => {
    expect(rowOf(report, "a")?.paid).toBe(270000);
    expect(rowOf(report, "s")?.paid).toBe(8737 + 4200);
    expect(rowOf(report, "k")?.paid).toBe(0);
  });

  it("AC US8.3: owed is the member's part of each split that month", () => {
    // Rent 2:1:1 → 135000 / 67500 / 67500. Electricity 8737 even → 2913 / 2912 / 2912. Pizza 4200 among s, k → 2100 each.
    expect(rowOf(report, "a")?.owed).toBe(135000 + 2913);
    expect(rowOf(report, "s")?.owed).toBe(67500 + 2912 + 2100);
    expect(rowOf(report, "k")?.owed).toBe(67500 + 2912 + 2100);
  });

  it("AC US8.3: paid − owed equals the member's balance over the same month's expenses", () => {
    const november = expenses.filter((e) => e.date.startsWith("2026-11-"));
    const balances = computeBalances(members.map((m) => m.id), november);
    for (const row of report.rows) {
      expect(row.paid - row.owed).toBe(balances[row.memberId].balance);
    }
  });

  it("AC US8.4: across the household, total paid equals total owed", () => {
    const sum = (key: "paid" | "owed") => report.rows.reduce((total, row) => total + row[key], 0);
    expect(sum("paid")).toBe(sum("owed"));
  });
});

describe("monthlyReport — explanations", () => {
  const report = monthlyReport({
    members,
    month: "2026-11",
    completions: [done("a", 3, "2026-11-03", "c-bathroom"), done("a", 1, "2026-11-10"), done("a", 2, "2026-12-02")],
    expenses,
  });

  it("AC US8.5: chore lines list each completion that month and add up to the points", () => {
    const alex = rowOf(report, "a");
    expect(alex?.choreLines).toEqual([
      { choreId: "c-bathroom", doneOn: "2026-11-03", weight: 3 },
      { choreId: "c-trash", doneOn: "2026-11-10", weight: 1 },
    ]);
    expect(alex?.choreLines.reduce((sum, line) => sum + line.weight, 0)).toBe(alex?.points);
  });

  it("AC US8.5: expense lines show paid and owed per expense and add up to the totals", () => {
    const sam = rowOf(report, "s");
    expect(sam?.expenseLines).toEqual([
      { expenseId: "e-rent", description: "Rent", date: "2026-11-01", paid: 0, owed: 67500 },
      { expenseId: "e-power", description: "Electricity", date: "2026-11-15", paid: 8737, owed: 2912 },
      { expenseId: "e-pizza", description: "Pizza night", date: "2026-11-30", paid: 4200, owed: 2100 },
    ]);
    expect(sam?.expenseLines.reduce((sum, line) => sum + line.paid, 0)).toBe(sam?.paid);
    expect(sam?.expenseLines.reduce((sum, line) => sum + line.owed, 0)).toBe(sam?.owed);
  });

  it("AC US8.5: a member who neither paid nor took part in an expense gets no line for it", () => {
    expect(rowOf(report, "a")?.expenseLines.map((line) => line.expenseId)).toEqual(["e-rent", "e-power"]);
  });
});
