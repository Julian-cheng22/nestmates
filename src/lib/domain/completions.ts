import type { Assignment } from "./chores";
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
export function markDone({ chores, actorId, choreId, doneOn }: MarkDoneInput): ChoreCompletion {
  const weight = chores.find((c) => c.id === choreId)?.weight ?? 0;
  return { choreId, memberId: actorId, weight, doneOn };
}
