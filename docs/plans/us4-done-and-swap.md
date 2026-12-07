# Plan — US4 Mark done / request swap

## Context
US4 (roommate) is what happens to a week's chores after US3 assigns them: the assignee marks a chore done, or asks
another member to take it, and that member accepts or declines. A completion is the input US8's fairness report
already consumes (`ChoreCompletion`), so marking done is where the report's data comes from. No DB/auth yet, so the
rules are pure state-in → value-out functions; the caller (later a server action) stores the result.

## Explore findings
- `src/lib/domain/chores.ts`: `Assignment = { choreId, memberId: string | null, reason }` is the week's state that
  `assignWeek` returns; `memberId: null` marks a chore nobody was available for (US3).
- `src/lib/domain/report.ts`: `ChoreCompletion = { choreId, memberId, weight, doneOn }` already exists, with the rule
  "a completion keeps the weight the chore had when it was done" (US8.2). `markDone` produces exactly this type.
- `report.ts` has a private `checkDay` (real `YYYY-MM-DD` via `Date.UTC`). US4 needs the same check for `doneOn`, so
  it is moved to a shared `src/lib/domain/dates.ts` as `assertDay` in a `refactor:` commit before the AC that needs
  it — not duplicated.
- `src/lib/domain/errors.ts`: has `UNKNOWN_MEMBER`, `INVALID_DATE`; needs codes for the new workflow errors.
- `src/lib/demo/household.ts` / `src/app/chores/page.tsx`: the chores page shows the rotation for a static demo
  household. There is no notion of "the signed-in member" yet (Auth.js not wired), so an interactive done/swap UI is
  out of scope for this run (see open questions).

## Design (additive — `Assignment`, `ChoreCompletion`, `assignWeek`, `monthlyReport` and their tests stay untouched)

`src/lib/domain/completions.ts` (concept: completing a chore)
```ts
export type MarkDoneInput = {
  members: readonly Member[];
  chores: readonly Chore[];               // for the weight at the time it's done
  assignments: readonly Assignment[];     // this week's, after any accepted swaps
  completions: readonly ChoreCompletion[]; // already recorded for this week
  actorId: string;
  choreId: string;
  doneOn: string;                          // YYYY-MM-DD
};
export function markDone(input: MarkDoneInput): ChoreCompletion; // throws DomainError
```

`src/lib/domain/swaps.ts` (concept: handing a chore to someone else)
```ts
export type SwapStatus = "pending" | "accepted" | "declined";
export type SwapRequest = { id: string; choreId: string; fromId: string; toId: string; status: SwapStatus };

export type RequestSwapInput = {
  members: readonly Member[];
  assignments: readonly Assignment[];
  completions: readonly ChoreCompletion[];
  requests: readonly SwapRequest[];        // this week's requests, any status
  id: string;                              // id for the new request (ids come from the caller; no randomness here)
  actorId: string;
  choreId: string;
  toId: string;
};
export function requestSwap(input: RequestSwapInput): SwapRequest;

export type RespondInput = {
  members: readonly Member[];
  assignments: readonly Assignment[];
  completions: readonly ChoreCompletion[];
  request: SwapRequest;
  actorId: string;
  accept: boolean;
};
export type RespondResult = { request: SwapRequest; assignments: Assignment[] };
export function respondToSwap(input: RespondInput): RespondResult;
```
- New error codes: `NOT_ASSIGNEE`, `ALREADY_DONE`, `UNKNOWN_CHORE`, `INVALID_SWAP`, `SWAP_PENDING`,
  `NOT_SWAP_TARGET`, `SWAP_CLOSED`.
- An accepted swap returns a new assignments array: the chore's `memberId` becomes the target and its `reason` says
  why (`swapped from Alex, accepted by Sam`) — decision 5, explainable. Inputs are never mutated.

## Refined ACs (added under US4 in docs/PRD.md)
Mark done
- US4.1 The member a chore is assigned to marks it done on a real date → a completion with that chore, that member,
  the chore's current weight and the date.
- US4.2 Anyone else — another roommate, the admin, or anyone on an unassigned chore — is rejected (`NOT_ASSIGNEE`).
- US4.3 A chore that already has a completion this week is rejected (`ALREADY_DONE`).
- US4.4 A chore that isn't in this week's assignments (`UNKNOWN_CHORE`), an actor who isn't a member
  (`UNKNOWN_MEMBER`) or a `doneOn` that isn't a real `YYYY-MM-DD` (`INVALID_DATE`) is rejected.

Swap
- US4.5 The assignee requests a swap of an open chore to another member → a `pending` request from them to that
  member; the assignments don't change yet.
- US4.6 A request from anyone but the assignee (`NOT_ASSIGNEE`), to themselves (`INVALID_SWAP`) or to a non-member
  (`UNKNOWN_MEMBER`) is rejected.
- US4.7 A request for a chore that is already done (`ALREADY_DONE`) or already has a pending request
  (`SWAP_PENDING`) is rejected.
- US4.8 When the target accepts, the chore is reassigned to them with a reason, the request becomes `accepted`, and
  every other assignment is unchanged.
- US4.9 When the target declines, the request becomes `declined` and the assignments are unchanged.
- US4.10 Only the target may respond (`NOT_SWAP_TARGET`); a request that isn't pending can't be answered again
  (`SWAP_CLOSED`).
- US4.11 Accepting a stale request — the chore is no longer the requester's, or is already done — is rejected
  (`NOT_ASSIGNEE` / `ALREADY_DONE`).

Invariant (fast-check, `swaps.property.test.ts`): after any sequence of requests and accept/decline responses, the
assignments keep the same chore ids in the same order, and only an accepted request's chore changes member.

## Decisions and open questions
| # | Decision (becomes an AC) | Alternative not taken |
| --- | --- | --- |
| D1 | Only the assignee marks a chore done (US4.1–4.2) — PRD says "their own chore"; the admin has no override in the roles table. | Admin or anyone can mark any chore done. |
| D2 | A flagged unassigned chore (`memberId: null`) can't be marked done by anyone (US4.2). | Let a volunteer claim it by marking it done. |
| D3 | A chore is done at most once per week; a repeat is an error, not a no-op (US4.3), so a double-click can't double-count points in US8. | Repeat is idempotent and returns the existing completion. |
| D4 | The completion copies the chore's **current** weight (US4.1), matching US8.2. | Look the weight up at report time. |
| D5 | A "swap" is a **hand-off** of one chore to another member who accepts it; trading two chores is two hand-offs. | Exchange two chores atomically in one request. |
| D6 | Only the target can accept/decline (US4.10); the admin can't accept for someone. | Admin can resolve swaps. |
| D7 | One pending request per chore at a time (US4.7); a declined or accepted request is closed for good (US4.10). | Allow several parallel offers; first to accept wins. |
| D8 | Acceptance re-checks the chore is still the requester's and not done (US4.11) — state can change between request and answer. | Trust the request once created. |
| D9 | Credit follows the work: whoever marks it done gets the points via the completion (US8). The rotation's planned points (US3) are not adjusted by a swap. | Move the planned points with the swap. |

Open questions for the user:
- Should a swap to a member who is **away** that week be rejected at request time? Not done here (the inputs carry
  no away list; the target simply won't accept). Easy follow-up AC if wanted.
- UI: an interactive done/swap control on `/chores` needs "who is signed in" (Auth.js). Left out of this run.

## Commits
1. `docs(plan): plan US4 mark done and swap` — this plan + refined ACs in the PRD
2. `test(red)` / `feat(green)` US4.1 → `markDone` in `completions.ts`
3. `test(red)` / `feat(green)` US4.2, US4.3
4. `refactor: move checkDay to dates.ts as assertDay` (suite green), then `test(red)` / `feat(green)` US4.4
5. `test(red)` / `feat(green)` US4.5 → `requestSwap` in `swaps.ts`; then US4.6, US4.7
6. `test(red)` / `feat(green)` US4.8 → `respondToSwap`; then US4.9, US4.10, US4.11
7. `refactor:` if worthwhile
8. `test:` fast-check property in `swaps.property.test.ts`

## Out of scope
UI and server actions (need Auth.js for "who am I" and Prisma to store state), notifications to the target, undoing a
completion, swap expiry.
