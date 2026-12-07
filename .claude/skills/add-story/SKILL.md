---
name: add-story
description: Implement one Nestmates PRD user story (e.g. "/add-story US4") end to end with strict TDD — read the acceptance criteria, write a plan to docs/plans/, then one red→green→refactor cycle per AC in src/lib/domain/, with conventional TDD commits. Use when the user asks to build, add or implement a user story or feature from docs/PRD.md.
argument-hint: <story id, e.g. US4>
---

# /add-story — one PRD story, strict TDD

Argument: `$ARGUMENTS` — a story id from `docs/PRD.md` (e.g. `US2`). If it is missing or not in the PRD, stop and
list the story ids that exist.

## Steps

1. **Explore.** Read the story and its ACs in `docs/PRD.md`, `src/lib/domain/types.ts`, `src/lib/domain/errors.ts`,
   and any domain file the story touches. Note which existing functions can be reused.
2. **Plan.** Write `docs/plans/<story-id-lowercase>-<short-name>.md` with: context, explore findings, design
   (types + function signatures), the ACs (refine vague ones into numbered `USn.k` ACs and add them to the PRD),
   and the commit list. Commit it as `docs(plan): plan USn <name>`.
3. **Implement, one AC at a time:**
   - `test(red)`: write a failing Vitest test named `it("AC USn.k: …")` in `src/lib/domain/<concept>.test.ts`.
     Run that file and confirm it fails *for the right reason* (assertion, not a typo). Commit.
   - `feat(green)`: the minimum code in `src/lib/domain/<concept>.ts` to pass. Run the file. Commit.
   - `refactor:` only if something is worth cleaning; suite must stay green. Commit.
4. **Invariants.** If the story has an invariant (sums, counts, determinism), add a fast-check property test in
   `<concept>.property.test.ts` and commit it as `test:`.
5. **Verify.** Run `npm test`, `npm run typecheck`, `npm run lint`. All must pass.
6. **Report.** Summarize: ACs covered (with test names), commits made, anything left out.

## Rules

- Follow CLAUDE.md: pure domain functions (no `next`, React, `Date.now()`), integer cents, deterministic tie-breaks,
  `DomainError` with a code for invalid input, return reasons/line items.
- Never weaken, skip or delete a failing test to get green.
- Don't add dependencies. Don't push.
- No `Co-Authored-By` trailers.
