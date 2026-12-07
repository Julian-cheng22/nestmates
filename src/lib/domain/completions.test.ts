import { describe, expect, it } from "vitest";

import type { Assignment } from "./chores";
import { markDone, type MarkDoneInput } from "./completions";
import type { Chore, Member } from "./types";

const alex: Member = { id: "m1", name: "Alex" };
const sam: Member = { id: "m2", name: "Sam" };
const members = [alex, sam];

const bathroom: Chore = { id: "c-bath", name: "Bathroom", weight: 3 };
const trash: Chore = { id: "c-trash", name: "Trash", weight: 1 };
const chores = [bathroom, trash];

const assignments: Assignment[] = [
  { choreId: "c-bath", memberId: "m1", reason: "fewest points: Alex 0 (Sam 0)" },
  { choreId: "c-trash", memberId: "m2", reason: "fewest points: Sam 0 (Alex 3)" },
];

const base: MarkDoneInput = {
  members,
  chores,
  assignments,
  completions: [],
  actorId: "m1",
  choreId: "c-bath",
  doneOn: "2026-12-02",
};

describe("markDone", () => {
  it("AC US4.1: the assignee marks their chore done and gets a completion with the chore's weight", () => {
    expect(markDone(base)).toEqual({ choreId: "c-bath", memberId: "m1", weight: 3, doneOn: "2026-12-02" });
    expect(markDone({ ...base, actorId: "m2", choreId: "c-trash" })).toEqual({
      choreId: "c-trash",
      memberId: "m2",
      weight: 1,
      doneOn: "2026-12-02",
    });
  });
});
