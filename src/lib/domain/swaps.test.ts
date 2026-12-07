import { describe, expect, it } from "vitest";

import type { Assignment } from "./chores";
import { DomainError } from "./errors";
import { requestSwap, type RequestSwapInput } from "./swaps";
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
});
