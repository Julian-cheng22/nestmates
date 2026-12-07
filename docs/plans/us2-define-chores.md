# Plan — US2 Define weighted recurring chores

## Context
US2 (admin) is the input side of US3: chores the rotation assigns. Today a `Chore` is only checked inside
`assignWeek`'s `validate()` (weight 1–5); there is no function that turns an admin's draft into a chore, no name
check, and no frequency. US2 is pure logic and needs no DB/auth, so it can be built in `src/lib/domain/` now.

## Explore findings
- `src/lib/domain/types.ts`: `Chore = { id, name, weight }` — no `frequency`. Used across chores, report, demo data,
  so it is not changed (additive design instead).
- `src/lib/domain/chores.ts`: `validate()` already rejects non-integer / out-of-range weights with `INVALID_WEIGHT`
  and constants `MIN_WEIGHT = 1`, `MAX_WEIGHT = 5`. That check can be extracted and shared with the new function.
- `src/lib/domain/errors.ts`: has `INVALID_WEIGHT`; needs new codes for a bad name and a bad frequency.
- Existing tests: `chores.test.ts` (`it.each` weight rejection through `assignWeek`), `chores.property.test.ts`.

## Design
In `src/lib/domain/chores.ts` (same concept: chores):

```ts
export type Frequency = "weekly";
export type ChoreDraft = { id: string; name: string; weight: number; frequency: string };
export type ChoreDefinition = Chore & { frequency: Frequency };
export function defineChore(draft: ChoreDraft): ChoreDefinition; // throws DomainError
```

- `frequency` is a `string` in the draft because it comes from a form (parsed by Zod at the edge into a string); the
  domain rule, not the type, decides that only `"weekly"` exists today.
- Name is trimmed; blank after trimming is rejected.
- New error codes: `INVALID_NAME`, `INVALID_FREQUENCY`.
- Refactor: `assignWeek`'s weight check calls the same `assertValidWeight` helper, so the rule lives in one place.

## Acceptance criteria (refined, added to docs/PRD.md)
- US2.1 A draft with a non-blank name, an integer weight 1–5 and frequency `weekly` becomes a chore with the same id,
  the trimmed name, that weight and frequency `weekly`.
- US2.2 A weight that is 0, negative, above 5, or not a whole number is rejected (`INVALID_WEIGHT`).
- US2.3 A name that is empty or only whitespace is rejected (`INVALID_NAME`).
- US2.4 Any frequency other than `weekly` is rejected (`INVALID_FREQUENCY`).

Invariant (fast-check): for any integer weight, `defineChore` accepts it iff 1 ≤ weight ≤ 5, and an accepted chore
keeps its weight.

## Commits
1. `docs(plan): plan US2 define chores` — this plan + refined ACs in the PRD
2. `test(red)` US2.1 → `feat(green)` `defineChore`
3. `test(red)` US2.2 → `feat(green)` weight check (shared helper)
4. `test(red)` US2.3 → `feat(green)` name check + `INVALID_NAME`
5. `test(red)` US2.4 → `feat(green)` frequency check + `INVALID_FREQUENCY`
6. `refactor:` if worthwhile
7. `test:` fast-check weight property in `chores.property.test.ts`

## Out of scope
UI / server action for creating chores (needs Prisma + Auth.js admin role), duplicate chore names within a household
(not in the PRD), frequencies other than weekly.
