import type { Assignment } from "./chores";
import { assertDay } from "./dates";
import { DomainError } from "./errors";
import type { ChoreCompletion } from "./report";
import type { Chore, Member } from "./types";

export type MarkDoneInput = {
  members: readonly Member[];
  /** For the weight the chore has right now; the completion keeps it (US8.2). */
  chores: readonly Chore[];
  /** This week's assignments, after any accepted swaps. */
  assignments: readonly Assignment[];
  /** Completions already recorded for this week. */
  completions: readonly ChoreCompletion[];
  actorId: string;
  choreId: string;
  /** ISO date, `YYYY-MM-DD`. */
  doneOn: string;
};

/** US4: the assignee marks their chore done, producing the completion the fairness report (US8) counts. */
export function markDone(input: MarkDoneInput): ChoreCompletion {
  const { members, chores, assignments, completions, actorId, choreId, doneOn } = input;
  if (!members.some((m) => m.id === actorId)) {
    throw new DomainError("UNKNOWN_MEMBER", `${actorId} is not in the household.`);
  }
  const assignment = assignments.find((a) => a.choreId === choreId);
  const chore = chores.find((c) => c.id === choreId);
  // Without the definition there is no weight; a 0-point completion would quietly skew US8.
  if (!assignment || !chore) throw new DomainError("UNKNOWN_CHORE", `${choreId} isn't one of this week's chores.`);
  assertDay(doneOn);
  // PRD "their own chore": no admin override, and a flagged chore (memberId null) has no owner (plan D1, D2).
  if (assignment.memberId !== actorId) {
    throw new DomainError("NOT_ASSIGNEE", `Only the member this chore is assigned to can mark it done.`);
  }
  assertNotDone(completions, choreId);
  return { choreId, memberId: actorId, weight: chore.weight, doneOn };
}

/**
 * A chore is done at most once a week. A repeat is an error, not a no-op, so a double submit can't count the points
 * twice in US8 (plan D3); swaps use the same rule, since a done chore has nothing left to hand off.
 */
export function assertNotDone(completions: readonly ChoreCompletion[], choreId: string): void {
  if (completions.some((c) => c.choreId === choreId)) {
    throw new DomainError("ALREADY_DONE", `This chore is already done this week.`);
  }
}
