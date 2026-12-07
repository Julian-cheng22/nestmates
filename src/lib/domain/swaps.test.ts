import { describe, expect, it } from "vitest";

import type { Assignment } from "./chores";
import { requestSwap, type RequestSwapInput } from "./swaps";
import type { Member } from "./types";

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
});
