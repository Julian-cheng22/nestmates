---
name: add-story
description: Implement one Nestmates PRD user story (e.g. "/add-story US4") end to end with strict TDD — read the acceptance criteria, write a plan to docs/plans/, then one red→green→refactor cycle per AC in src/lib/domain/ (plus the UI if the story has one), with conventional TDD commits and a coverage + build check. Use when the user asks to build, add or implement a user story or feature from docs/PRD.md. Not for bug fixes in existing stories.
argument-hint: <story id, e.g. US4>
allowed-tools: Read Grep Glob Edit Write Bash(npm test) Bash(npm run typecheck) Bash(npm run lint) Bash(npm run test:coverage) Bash(npm run build) Bash(npx vitest run:*) Bash(git status:*) Bash(git diff:*) Bash(git log:*) Bash(git add:*) Bash(git commit:*)
---

# /add-story — one PRD story, strict TDD (v2)

Argument: `$ARGUMENTS` — a story id from `docs/PRD.md` (e.g. `US4`). If it is missing or not in the PRD, stop and
list the story ids that exist, marking which already have a plan in `docs/plans/`.

## 0. Preconditions (stop if one fails)

- `git status --short`. Note every file that is **already** modified or untracked: those belong to the user. Never
  stage them; always `git add <explicit paths>` of files you changed, never `git add -A` / `git add .`.
- `npm test` is green before you start. If not, stop and report — don't build on a red suite.
- If `docs/plans/<story>-*.md` already exists, the story was started: read it and the git log, and continue from
  the first AC without a test instead of re-planning.

## 1. Explore

Read the story in `docs/PRD.md`, `src/lib/domain/types.ts`, `src/lib/domain/errors.ts`, and every domain file the
story touches. Look for code that **already enforces part of the story** (a validation inside another function, a
type that almost fits) — the plan must reuse it, not duplicate it. Look at `src/lib/demo/household.ts` and
`src/app/` to see whether the story has, or needs, a page.

## 2. Plan → `docs/plans/<story-id-lowercase>-<short-name>.md`

Sections: Context · Explore findings (file paths) · Design (types + signatures, additive where possible — say which
existing types/tests stay untouched) · Refined ACs · **Decisions and open questions** · Commit list.

- Refine vague AC lines into numbered `USn.k` ACs, each one testable on its own, and add them under the story in
  `docs/PRD.md` (keep the original lines).
- A story that describes a **workflow** (requests, acceptance, state changes) needs product decisions the PRD doesn't
  make (who may act, what happens on a repeat, what is rejected). Pick the option that matches the PRD roles table and
  CLAUDE.md decisions, write each choice under "Decisions and open questions" with the alternative, and turn each into
  an AC. Never leave a decision only in code.
- Commit plan + PRD together: `docs(plan): plan USn <name>`.

## 3. Implement — one AC per cycle

| Step | What goes in the commit | Check before committing |
| --- | --- | --- |
| `test(red): AC USn.k …` | Only the new failing test(s), `it("AC USn.k: …")`, in `src/lib/domain/<concept>.test.ts` | Run the file: it fails on an **assertion or missing export**, not a syntax/typo error. Put the failure line in the commit body. If `tsc` fails because the API doesn't exist yet, say so in the body. |
| `feat(green): AC USn.k …` | The minimum production code to pass. **No moving or renaming existing code here.** | Test file green, `npm run typecheck`, `npm run lint` |
| `refactor: …` (optional) | Behaviour-preserving changes only: extracting a shared helper, moving existing code, tidying tests (e.g. hoisting a test helper). | Full `npm test` green, typecheck, lint |

- If green needs existing code reshaped first (e.g. a check that lives inside another function), do it as its own
  `refactor:` commit **before** the red test, with the suite green — not inside the red or green commit.
- One domain concept per file: a new concept (e.g. completions, swaps) gets its own `<concept>.ts` + test file.
- After the last AC: if the story has an invariant (sums, counts, determinism, "state X can never happen"), add a
  fast-check property test in `<concept>.property.test.ts`. It usually passes first time → commit as `test:`, not
  `test(red)`.

## 4. UI (only if the story has a user-facing page or the plan says so)

Component in `src/components/` with a Testing Library test next to it (query by role/label, show the domain
function's `reason`/line items), wired into a page under `src/app/` using `src/lib/demo/household.ts` data, same
red → green commits. Keep routes static (see CLAUDE.md "Do").

## 5. Verify — each as its **own** Bash call, no pipes, no `&&` chains

1. `npm test`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test:coverage` — thresholds on `src/lib/domain/**` must hold (90% lines/functions, 85% branches)
5. `npm run build` — only if step 4 (UI) changed anything under `src/app/` or `src/components/`; every route still
   `○ (Static)`. Then suggest running `/e2e-check` for the changed route.

## 6. Report

1. One-line outcome and branch.
2. Table: AC · test name(s) · the red failure message seen.
3. Decisions you made (from the plan) that the user should confirm.
4. Commits (`git log --oneline <base>..HEAD`), and the check results from step 5.
5. Anything skipped or not done, and why.

## Rules

- **Files are written with Edit/Write only.** Never `cat >> file <<EOF`, `echo >`, `sed -i` or `tee` — they are
  blocked by the permission rules and get the run stuck.
- **One command per Bash call.** Don't chain with `&&`, `;` or `|` — a chained command is not covered by the
  allow-list and needs approval (in a headless run it is simply denied). Read output in full instead of `| grep`.
- Follow CLAUDE.md: pure domain functions (no `next`, React, `Date.now()`), integer cents, deterministic tie-breaks
  by join order, `DomainError` with a new `code` in `errors.ts` for each new kind of invalid input, return
  reasons/line items.
- Never weaken, skip or delete a failing test to get green. If an existing test breaks, stop and report.
- Don't add dependencies, don't touch `AGENTS.md`, `package.json` or `.env*`, don't push.
- No `Co-Authored-By` or other AI trailers. Commit as the current `git config user.name`.
