import { describe, expect, it } from "vitest";

import type { Assignment } from "./chores";
import { markDone, type MarkDoneInput } from "./completions";
import { DomainError } from "./errors";
import type { Chore, Member } from "./types";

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

  it("AC US4.2: anyone but the assignee is rejected with NOT_ASSIGNEE", () => {
    expect(codeOf(() => markDone({ ...base, actorId: "m2", choreId: "c-bath" }))).toBe("NOT_ASSIGNEE");
  });

  it("AC US4.2: an unassigned chore can't be marked done by anyone", () => {
    const flagged: Assignment[] = [{ choreId: "c-bath", memberId: null, reason: "nobody available" }];
    for (const actorId of ["m1", "m2"]) {
      expect(codeOf(() => markDone({ ...base, assignments: flagged, actorId }))).toBe("NOT_ASSIGNEE");
    }
  });

  it("AC US4.3: a chore already done this week is rejected with ALREADY_DONE", () => {
    const completions = [markDone(base)];
    expect(codeOf(() => markDone({ ...base, completions, doneOn: "2026-12-03" }))).toBe("ALREADY_DONE");
  });

  it("AC US4.3: another chore's completion doesn't block this one", () => {
    const completions = [markDone({ ...base, actorId: "m2", choreId: "c-trash" })];
    expect(markDone({ ...base, completions }).choreId).toBe("c-bath");
  });

  it("AC US4.4: a chore that isn't in this week's assignments is rejected with UNKNOWN_CHORE", () => {
    expect(codeOf(() => markDone({ ...base, choreId: "c-ghost" }))).toBe("UNKNOWN_CHORE");
  });

  it("AC US4.4: an assigned chore missing from the chore list is rejected, not counted as 0 points", () => {
    expect(codeOf(() => markDone({ ...base, chores: [trash] }))).toBe("UNKNOWN_CHORE");
  });

  it("AC US4.4: an actor who isn't a member is rejected with UNKNOWN_MEMBER", () => {
    expect(codeOf(() => markDone({ ...base, actorId: "m-stranger" }))).toBe("UNKNOWN_MEMBER");
  });

  it.each(["2026-02-30", "2026-13-01", "2026-12-2", "yesterday", ""])(
    "AC US4.4: doneOn %j is rejected with INVALID_DATE",
    (doneOn) => {
      expect(codeOf(() => markDone({ ...base, doneOn }))).toBe("INVALID_DATE");
    },
  );
});
