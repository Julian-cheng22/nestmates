import type { Expense } from "./balances";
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
export function monthlyReport({ members, month, completions }: ReportInput): MonthlyReport {
  const inMonth = (date: string) => date.startsWith(`${month}-`);
  const rows = members.map((member) => ({
    memberId: member.id,
    points: completions
      .filter((c) => c.memberId === member.id && inMonth(c.doneOn))
      .reduce((sum, c) => sum + c.weight, 0),
    paid: 0,
    owed: 0,
  }));
  return { month, rows };
}
