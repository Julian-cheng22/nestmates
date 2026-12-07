import type { Assignment } from "./chores";
import { DomainError } from "./errors";
import type { ChoreCompletion } from "./report";
import type { Member } from "./types";

export type SwapStatus = "pending" | "accepted" | "declined";

/** A hand-off of one chore from its assignee to another member, who must accept it (PRD US4, plan D5). */
export type SwapRequest = { id: string; choreId: string; fromId: string; toId: string; status: SwapStatus };

export type RequestSwapInput = {
  members: readonly Member[];
  /** This week's assignments, after any accepted swaps. */
  assignments: readonly Assignment[];
  /** Completions already recorded for this week. */
  completions: readonly ChoreCompletion[];
  /** This week's swap requests, any status. */
  requests: readonly SwapRequest[];
  /** Id for the new request; ids come from the caller so this stays deterministic. */
  id: string;
  actorId: string;
  choreId: string;
  toId: string;
};

/** US4.5: the assignee asks another member to take a chore. Nothing is reassigned until they accept. */
export function requestSwap({ members, assignments, id, actorId, choreId, toId }: RequestSwapInput): SwapRequest {
  if (assignments.find((a) => a.choreId === choreId)?.memberId !== actorId) {
    throw new DomainError("NOT_ASSIGNEE", `Only the member this chore is assigned to can hand it off.`);
  }
  if (toId === actorId) throw new DomainError("INVALID_SWAP", `You can't hand a chore to yourself.`);
  if (!members.some((m) => m.id === toId)) throw new DomainError("UNKNOWN_MEMBER", `${toId} is not in the household.`);
  return { id, choreId, fromId: actorId, toId, status: "pending" };
}
