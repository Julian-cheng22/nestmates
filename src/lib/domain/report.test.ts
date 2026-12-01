import { describe, expect, it } from "vitest";

import { monthlyReport, type ChoreCompletion } from "./report";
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
