# /add-story — changelog

`SKILL.md` is always the current version. Older versions are kept in `versions/` (Claude Code only loads
`SKILL.md`, so these files are not loaded as skills).

## v2 — after the first real run (US2, `docs/hw5/logs/run1-v1-US2.md`)

v1 got US2 done: 10 commits, 4 ACs, 131 tests green, 100% domain coverage, $0.86, 152 s. But reading the log
showed five problems. Each v2 change below fixes one of them.

| # | What happened in run 1 (log step) | Why it matters | v2 change |
| --- | --- | --- | --- |
| 1 | Step 8: wrote the test file with `cat >> chores.test.ts <<'EOF'`, which was **denied** ("expansion obfuscation"). Claude then retried with Edit. | A wasted turn. In an interactive session this is a permission prompt the user has to read. | Rule: files are written with Edit/Write only. |
| 2 | Steps 38 and 41: `git commit … && git log … \| head && git status && npm run test:coverage 2>&1 \| grep …` were **denied**, because a chained or piped command is not covered by the allow-list. The coverage check never ran. | A verification step was skipped without anyone noticing. The final report still said "all checks pass". | Rule: one command per Bash call, no pipes. Verify is a numbered list of single commands. The skill also gets an `allowed-tools` list. |
| 3 | v1's Verify step didn't include `npm run test:coverage`, even though CLAUDE.md enforces coverage thresholds on `src/lib/domain/**`. | The skill was less strict than the project's own rules. | Verify step 4: coverage. Step 5: `npm run build` when the UI changed. |
| 4 | Steps 18–21: the US2.2 red commit also hoisted a test helper, and the US2.2 **green** commit extracted `assertValidWeight` out of `assignWeek`, so it changed existing code. | CLAUDE.md: "A refactor commit changes no behaviour" and green is the minimum change. If a refactor is mixed into red or green, a reviewer can't see it (the P2 retro lesson). | Step 3 is now a table that says what each kind of commit may contain. Reshaping existing code is its own `refactor:` commit, made *before* the red step. |
| 5 | The tree already had user changes (`CLAUDE.md`, `package-lock.json`). Run 1 happened to stage only its own files, but v1 never told it to. | One `git add -A` would have committed the user's unrelated work under a TDD message. | Step 0: check preconditions. Note files that were already dirty, never stage them, use explicit `git add` paths, and start only from a green suite. |

Smaller additions, made for the next story:

- US2 was pure validation. The next stories (US4 mark done / swap) are **workflows** whose PRD line doesn't say who may
  act or what happens on a repeat. v2 adds a "Decisions and open questions" section to the plan, and each decision
  becomes an AC. A headless run can't stop to ask, so this keeps the choices visible.
- In explore, v2 says to look for code that already enforces part of the story. Run 1 found the weight check in
  `assignWeek` on its own; v2 makes that search part of every run.
- Resuming: if the story already has a plan, continue from the first AC that has no test.
- Optional UI step, which hands off to `/e2e-check` (Playwright MCP).
- The report also lists the red failure message for each AC and the decisions the user should confirm.

## v1 — first version (`versions/v1.md`)

This was CLAUDE.md's Explore → Plan → strict TDD loop as a slash command. It had 6 steps and 4 rules.
