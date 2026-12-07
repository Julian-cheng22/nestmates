import { describe, expect, it } from "vitest";

import type { Assignment } from "./chores";
import { DomainError } from "./errors";
import { requestSwap, respondToSwap, type RequestSwapInput, type RespondInput } from "./swaps";
import type { Member } from "./types";

const codeOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof DomainError ? e.code : "not a DomainError";
  }
  return "did not throw";
};

const alex: Member = { id: "m1", name: "Alex" };
const sam: Member = { id: "m2", name: "Sam" };
const kim: Member = { id: "m3", name: "Kim" };
const members = [alex, sam, kim];

const assignments: Assignment[] = [
  { choreId: "c-bath", memberId: "m1", reason: "fewest points: Alex 0 (Sam 0, Kim 0)" },
  { choreId: "c-dish", memberId: "m2", reason: "fewest points: Sam 0 (Kim 0)" },
  { choreId: "c-trash", memberId: "m3", reason: "fewest points: Kim 0" },
];

const ask: RequestSwapInput = {
  members,
  assignments,
  completions: [],
  requests: [],
  id: "s1",
  actorId: "m1",
  choreId: "c-bath",
  toId: "m2",
};

describe("requestSwap", () => {
  it("AC US4.5: the assignee asks another member to take an open chore → a pending request", () => {
    const before = structuredClone(assignments);
    expect(requestSwap(ask)).toEqual({ id: "s1", choreId: "c-bath", fromId: "m1", toId: "m2", status: "pending" });
    expect(assignments).toEqual(before);
  });

  it("AC US4.6: only the assignee can request a swap (NOT_ASSIGNEE)", () => {
    expect(codeOf(() => requestSwap({ ...ask, actorId: "m3" }))).toBe("NOT_ASSIGNEE");
  });

  it("AC US4.6: a swap to yourself is rejected (INVALID_SWAP)", () => {
    expect(codeOf(() => requestSwap({ ...ask, toId: "m1" }))).toBe("INVALID_SWAP");
  });

  it("AC US4.6: a swap to a non-member is rejected (UNKNOWN_MEMBER)", () => {
    expect(codeOf(() => requestSwap({ ...ask, toId: "m-stranger" }))).toBe("UNKNOWN_MEMBER");
  });

  it("AC US4.7: a chore that is already done can't be handed off (ALREADY_DONE)", () => {
    const completions = [{ choreId: "c-bath", memberId: "m1", weight: 3, doneOn: "2026-12-02" }];
    expect(codeOf(() => requestSwap({ ...ask, completions }))).toBe("ALREADY_DONE");
  });

  it("AC US4.7: a second request while one is pending is rejected (SWAP_PENDING)", () => {
    const requests = [requestSwap(ask)];
    expect(codeOf(() => requestSwap({ ...ask, requests, id: "s2", toId: "m3" }))).toBe("SWAP_PENDING");
  });

  it("AC US4.7: a declined request doesn't block a new one", () => {
    const requests = [{ ...requestSwap(ask), status: "declined" as const }];
    expect(requestSwap({ ...ask, requests, id: "s2", toId: "m3" }).status).toBe("pending");
  });
});

describe("respondToSwap", () => {
  const pending = requestSwap(ask);
  const answer: RespondInput = { members, assignments, completions: [], request: pending, actorId: "m2", accept: true };

  it("AC US4.8: when the target accepts, the chore is theirs with a reason and the rest is unchanged", () => {
    const before = structuredClone(assignments);
    const r = respondToSwap(answer);
    expect(r.request).toEqual({ ...pending, status: "accepted" });
    expect(r.assignments).toEqual([
      { choreId: "c-bath", memberId: "m2", reason: "swapped from Alex, accepted by Sam" },
      assignments[1],
      assignments[2],
    ]);
    expect(assignments).toEqual(before);
  });

  it("AC US4.9: when the target declines, the request is declined and nothing is reassigned", () => {
    const r = respondToSwap({ ...answer, accept: false });
    expect(r.request).toEqual({ ...pending, status: "declined" });
    expect(r.assignments).toEqual(assignments);
  });

  it.each([
    ["the requester", "m1"],
    ["a bystander", "m3"],
  ])("AC US4.10: %s can't answer the request (NOT_SWAP_TARGET)", (_who, actorId) => {
    for (const accept of [true, false]) {
      expect(codeOf(() => respondToSwap({ ...answer, actorId, accept }))).toBe("NOT_SWAP_TARGET");
    }
  });

  it.each(["accepted", "declined"] as const)("AC US4.10: a request already %s can't be answered again (SWAP_CLOSED)", (status) => {
    for (const accept of [true, false]) {
      expect(codeOf(() => respondToSwap({ ...answer, request: { ...pending, status }, accept }))).toBe("SWAP_CLOSED");
    }
  });

  it("AC US4.11: accepting after the chore stopped being the requester's is rejected (NOT_ASSIGNEE)", () => {
    const moved = assignments.map((a) => (a.choreId === "c-bath" ? { ...a, memberId: "m3" } : a));
    expect(codeOf(() => respondToSwap({ ...answer, assignments: moved }))).toBe("NOT_ASSIGNEE");
  });

  it("AC US4.11: accepting after the chore was done is rejected (ALREADY_DONE)", () => {
    const completions = [{ choreId: "c-bath", memberId: "m1", weight: 3, doneOn: "2026-12-02" }];
    expect(codeOf(() => respondToSwap({ ...answer, completions }))).toBe("ALREADY_DONE");
  });

  it("AC US4.11: a stale request can still be declined, which changes nothing", () => {
    const completions = [{ choreId: "c-bath", memberId: "m1", weight: 3, doneOn: "2026-12-02" }];
    const r = respondToSwap({ ...answer, completions, accept: false });
    expect(r.request.status).toBe("declined");
    expect(r.assignments).toEqual(assignments);
  });
});
