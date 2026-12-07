import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { assignWeek, type Assignment } from "./chores";
import { markDone } from "./completions";
import { DomainError } from "./errors";
import type { ChoreCompletion } from "./report";
import { requestSwap, respondToSwap, type SwapRequest } from "./swaps";
import type { Chore, Member } from "./types";

// Households of 2–8 members (PRD US1) with 1–8 chores of weight 1–5 (US2), some members away (US3).
const weekArb = fc
  .tuple(
    fc.uniqueArray(fc.integer({ min: 1, max: 99 }), { minLength: 2, maxLength: 8 }),
    fc.uniqueArray(fc.integer({ min: 1, max: 99 }), { minLength: 1, maxLength: 8 }),
  )
  .chain(([memberIds, choreIds]) =>
    fc.record({
      members: fc.constant(memberIds.map((n): Member => ({ id: `m${n}`, name: `M${n}` }))),
      chores: fc.tuple(
        ...choreIds.map((n) => fc.integer({ min: 1, max: 5 }).map((weight): Chore => ({ id: `c${n}`, name: `C${n}`, weight }))),
      ),
      away: fc.subarray(memberIds.map((n) => `m${n}`)),
    }),
  );

// Indexes are taken modulo the list they pick from, so any number is a valid pick (including picks that must fail).
const actionArb = fc.oneof(
  fc.record({ kind: fc.constant("request" as const), actor: fc.nat(), chore: fc.nat(), to: fc.nat() }),
  fc.record({ kind: fc.constant("respond" as const), actor: fc.nat(), request: fc.nat(), accept: fc.boolean() }),
  fc.record({ kind: fc.constant("done" as const), actor: fc.nat(), chore: fc.nat() }),
);

const pick = <T,>(list: readonly T[], i: number): T => list[i % list.length];

/** Runs `fn`; a DomainError is an allowed rejection (the state stays as it was), anything else is a bug. */
const attempt = <T,>(fn: () => T): T | undefined => {
  try {
    return fn();
  } catch (e) {
    if (e instanceof DomainError) return undefined;
    throw e;
  }
};

describe("done/swap invariants (US4)", () => {
  it("any sequence of requests, answers and completions keeps every chore with one owner and done at most once", () => {
    fc.assert(
      fc.property(weekArb, fc.array(actionArb, { maxLength: 30 }), ({ members, chores, away }, actions) => {
        const start = assignWeek({ members, chores, away }).assignments;
        let assignments: Assignment[] = start;
        let requests: SwapRequest[] = [];
        let completions: ChoreCompletion[] = [];

        for (const action of actions) {
          const before = assignments;
          const actorId = pick(members, action.actor).id;

          if (action.kind === "request") {
            const choreId = pick(assignments, action.chore).choreId;
            const toId = pick(members, action.to).id;
            const id = `s${requests.length}`;
            const req = attempt(() => requestSwap({ members, assignments, completions, requests, id, actorId, choreId, toId }));
            if (req) requests = [...requests, req];
          } else if (action.kind === "respond" && requests.length > 0) {
            const request = pick(requests, action.request);
            const r = attempt(() =>
              respondToSwap({ members, assignments, completions, request, actorId, accept: action.accept }),
            );
            if (r) {
              requests = requests.map((q) => (q.id === request.id ? r.request : q));
              assignments = r.assignments;
              // Only an accepted hand-off moves a chore, and only that chore, and only to the target.
              assignments.forEach((a, i) => {
                const moved = r.request.status === "accepted" && a.choreId === request.choreId;
                expect(a.memberId).toBe(moved ? request.toId : before[i].memberId);
              });
            }
          } else if (action.kind === "done") {
            const choreId = pick(assignments, action.chore).choreId;
            const c = attempt(() =>
              markDone({ members, chores, assignments, completions, actorId, choreId, doneOn: "2026-12-02" }),
            );
            if (c) {
              // Only the current assignee can complete a chore (US4.2).
              expect(c.memberId).toBe(assignments.find((a) => a.choreId === choreId)?.memberId);
              completions = [...completions, c];
            }
          }

          // Same chores, same order, never more than one pending request or completion per chore.
          expect(assignments.map((a) => a.choreId)).toEqual(start.map((a) => a.choreId));
          for (const { choreId } of assignments) {
            expect(requests.filter((q) => q.choreId === choreId && q.status === "pending").length).toBeLessThanOrEqual(1);
            expect(completions.filter((c) => c.choreId === choreId).length).toBeLessThanOrEqual(1);
          }
        }
      }),
    );
  });
});
