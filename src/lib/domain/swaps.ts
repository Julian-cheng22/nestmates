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
export function requestSwap(input: RequestSwapInput): SwapRequest {
  const { members, assignments, completions, requests, id, actorId, choreId, toId } = input;
  if (assignments.find((a) => a.choreId === choreId)?.memberId !== actorId) {
    throw new DomainError("NOT_ASSIGNEE", `Only the member this chore is assigned to can hand it off.`);
  }
  if (toId === actorId) throw new DomainError("INVALID_SWAP", `You can't hand a chore to yourself.`);
  if (!members.some((m) => m.id === toId)) throw new DomainError("UNKNOWN_MEMBER", `${toId} is not in the household.`);
  if (completions.some((c) => c.choreId === choreId)) {
    throw new DomainError("ALREADY_DONE", `This chore is already done this week.`);
  }
  // One open offer per chore, so two people can't both accept it (plan D7).
  if (requests.some((r) => r.choreId === choreId && r.status === "pending")) {
    throw new DomainError("SWAP_PENDING", `This chore already has a swap request waiting for an answer.`);
  }
  return { id, choreId, fromId: actorId, toId, status: "pending" };
}

export type RespondInput = {
  members: readonly Member[];
  /** This week's assignments, after any accepted swaps. */
  assignments: readonly Assignment[];
  /** Completions already recorded for this week. */
  completions: readonly ChoreCompletion[];
  request: SwapRequest;
  actorId: string;
  accept: boolean;
};

export type RespondResult = { request: SwapRequest; assignments: Assignment[] };

/** US4.8: the target answers a swap request. Accepting hands them the chore; inputs are never mutated. */
export function respondToSwap(input: RespondInput): RespondResult {
  const { members, assignments, completions, request, actorId, accept } = input;
  // A hand-off needs the other member's own yes (PRD US4); nobody answers for them (plan D6).
  if (actorId !== request.toId) {
    throw new DomainError("NOT_SWAP_TARGET", `Only the member being asked can answer this swap request.`);
  }
  if (request.status !== "pending") {
    throw new DomainError("SWAP_CLOSED", `This swap request was already ${request.status}.`);
  }
  if (!accept) return { request: { ...request, status: "declined" }, assignments: [...assignments] };
  // The week may have moved on since the request was made (plan D8).
  if (assignments.find((a) => a.choreId === request.choreId)?.memberId !== request.fromId) {
    throw new DomainError("NOT_ASSIGNEE", `This chore is no longer assigned to the member who offered it.`);
  }
  if (completions.some((c) => c.choreId === request.choreId)) {
    throw new DomainError("ALREADY_DONE", `This chore is already done this week.`);
  }
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? id;
  return {
    request: { ...request, status: "accepted" },
    assignments: assignments.map((a) =>
      a.choreId === request.choreId
        ? {
            choreId: a.choreId,
            memberId: request.toId,
            reason: `swapped from ${nameOf(request.fromId)}, accepted by ${nameOf(request.toId)}`,
          }
        : a,
    ),
  };
}
