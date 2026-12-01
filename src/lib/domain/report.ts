import type { Expense } from "./balances";
import { splitExpense } from "./split";
import type { Cents, Member } from "./types";

/** A chore someone did. `weight` is copied when it's done, so later weight changes don't rewrite past months. */
export type ChoreCompletion = {
  choreId: string;
  memberId: string;
  weight: number;
  /** ISO date, `YYYY-MM-DD`. */
  doneOn: string;
};

/** An expense with the day it was paid (ISO `YYYY-MM-DD`). */
export type DatedExpense = Expense & { date: string };

export type ReportRow = {
  memberId: string;
  points: number;
  paid: Cents;
  owed: Cents;
};

export type MonthlyReport = {
  month: string;
  rows: ReportRow[];
};

export type ReportInput = {
  members: readonly Member[];
  /** Calendar month, `YYYY-MM`. */
  month: string;
  completions: readonly ChoreCompletion[];
  expenses: readonly DatedExpense[];
};

/** US8: effort points done, money paid and money owed per member for one calendar month. */
export function monthlyReport({ members, month, completions, expenses }: ReportInput): MonthlyReport {
  const inMonth = (date: string) => date.startsWith(`${month}-`);
  const memberIds = members.map((m) => m.id);
  // One row per member in join order (US8.1). A Map, so ids like "constructor" are just ids.
  const rows = new Map<string, ReportRow>(memberIds.map((id) => [id, { memberId: id, points: 0, paid: 0, owed: 0 }]));

  for (const completion of completions) {
    const row = rows.get(completion.memberId);
    if (row && inMonth(completion.doneOn)) row.points += completion.weight;
  }

  for (const expense of expenses) {
    if (!inMonth(expense.date)) continue;
    const payer = rows.get(expense.paidBy);
    if (payer) payer.paid += expense.total;
    // The same split rules as the ledger (US5), so the report can never disagree with balances (US6).
    for (const [id, part] of Object.entries(splitExpense(expense, memberIds))) {
      const row = rows.get(id);
      if (row) row.owed += part;
    }
  }

  return { month, rows: [...rows.values()] };
}
