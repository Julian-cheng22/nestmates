# HW5 Retrospective: Custom Skills + MCP

Qingyu Cheng · CS6983 · Project 3 *Nestmates* (with Ruoyu Wang) · branch `hw5/skills-mcp`

## 1. How custom skills changed my workflow

For HW4, our Explore → Plan → strict-TDD loop lived in `CLAUDE.md` as rules. Each session, I had to type a long prompt
for every feature: "read the PRD, write the plan, one red/green per AC, run typecheck and lint…". Then I watched for
the steps it skipped. `/add-story` turns that prompt into a single command. `/add-story US4` now gives me a plan
with refined ACs, one `test(red)` → `feat(green)` pair per AC, a property test and a verification pass, without me
re-explaining the process.

Tasks that got easier:

- **Starting a story.** Run 1 (`/add-story US2`) produced a plan, 4 refined ACs, 10 commits and 131 green tests in
  152 s. Run 2 (`/add-story US4`) did a much bigger workflow story: 11 ACs, 2 new domain files, 28 commits,
  161 tests, 100% line coverage on `src/lib/domain/**`.
- **Product decisions on vague stories.** US4 is one PRD line: "a swap needs the other member's acceptance". The v2
  skill makes the agent list every decision it made in the plan, with the alternative it didn't take (D1–D9), and turn
  each one into an AC. Before, these choices were buried in code. Now I review a table and say yes or no.
- **Reviewing history.** The commit table in the skill means the git log reads as the TDD story. Each red commit
  records the failure message it saw.

**What iteration taught me.** v1 *looked* fine because run 1 finished green. Reading the session log
(`docs/hw5/logs/run1-v1-US2.md`) showed five problems (full table in `.claude/skills/add-story/CHANGELOG.md`):

1. It wrote files with `cat >> <<EOF`, which our permission rules deny, so it wasted turns.
2. It chained commands with `&&` and `|`. That isn't covered by the allow-list, so the **coverage check was silently
   denied**, yet the final report still said "all checks pass". This was the most important finding: a skill can
   report success on a step that never ran.
3. v1's checklist didn't include the coverage thresholds that CLAUDE.md enforces.
4. Refactors (extracting `assertValidWeight`, hoisting a test helper) were mixed into red/green commits. That is the
   same "fix hidden inside an unrelated change" problem from our P2 retro.
5. Nothing stopped it from staging my unrelated dirty files.

v2 fixes each one: Edit/Write only, one command per Bash call, a numbered verify list with coverage and build, a table
of what each commit type may contain, preconditions on `git status`, and an `allowed-tools` list. Run 2 used the
same CLI flags as run 1. It had **0 permission denials** (run 1 had 3), ran coverage, did its two refactors as their
own commits (`e6b848f` moved `checkDay` to `dates.ts` *before* the red test that needed it), and left
`CLAUDE.md`/`package-lock.json` alone. The lesson: a skill's quality shows in its logs, not in its final message.

## 2. What the MCP integration made possible

Before HW5, Claude Code could only check Nestmates through unit tests. Those prove `monthlyReport` sums correctly,
but not that the `/report` page a roommate opens shows numbers that add up, or that it renders on a phone.
With the **Playwright MCP** (`.mcp.json`, pinned `@playwright/mcp@0.0.86`), the agent drives a real
browser. `/e2e-check` navigated all 4 routes, clicked every home-page link, read the accessibility tree, and checked
the PRD invariants **from the rendered text**: ledger balances +127,877 − 65,575 − 62,302 = 0 cents, report Paid
298,357 = Share 298,357 (US8.4), chore lines add up to the points (US8.5). It checked console errors, took
desktop and 390 px screenshots, and wrote `docs/hw5/e2e-report.md`. That took 57 s and cost $0.63. It also found a real (minor)
UI issue we hadn't noticed: on a phone the report table's money columns touch.

None of this was possible before without first writing and maintaining a Playwright test suite. CLAUDE.md still says
"Playwright comes later in the sprint". The MCP gave us browser checks now, and the skill makes them repeatable.

Setup lessons (documented in `docs/hw5/mcp-setup.md`): project scope so my partner gets the same server; pin the
version; project servers need a one-time approval (`⏸ Pending approval` until you run `claude` and accept);
headless runs need `--mcp-config .mcp.json`. Our own `settings.json` denies `curl`, which broke the first draft of
`/e2e-check` (it used `curl` to see if the dev server was up). The fix was to use the MCP's own navigate result.

## 3. What I would build next

- **A `PostToolUse` hook** on `Bash(git commit:*)` that runs `npm run typecheck` and `npm run lint` and blocks a
  `feat(green)`/`refactor` commit that fails them. Skill v2 *asks* the agent to verify; a hook would *enforce* it
  even when the agent forgets, which is the weakness run 1 exposed.
- **A reviewer subagent** (`.claude/agents/tdd-reviewer.md`, read-only tools) that `/add-story` calls at the end to
  check the git log: did every red commit fail for the right reason, does any green commit touch code outside
  its AC? Today I do that review by reading the log myself.
- **More skills:** `/fix-issue <n>` with the GitHub MCP (issue → failing test → `fix(green)` → PR), and turning
  `/e2e-check`'s checks into a committed Playwright spec so CI runs them without an agent.
- **`/add-story` v3 from run 2:** run 2 needed one `fix(green)` for an AC4.4 case it only noticed after green (a
  chore missing from the list counted as 0 points). v3 should make the agent list each AC's edge cases in the plan
  *before* the first red test. Also, UI for US4 was left out because it needs auth. The skill should say up front
  when a story is blocked on infrastructure.
