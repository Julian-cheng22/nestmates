# HW5: Custom Skills + MCP Integration (Nestmates)

Branch `hw5/skills-mcp`. Everything for HW5 is listed below.

## Part 1: Custom skills (`.claude/skills/`)

| Skill | What it does | Versions |
| --- | --- | --- |
| [`/add-story <USn>`](../../.claude/skills/add-story/SKILL.md) | Implements one PRD story: plan → one red/green(/refactor) cycle per AC → property test → verify (test, typecheck, lint, coverage, build) → report | v1: [`versions/v1.md`](../../.claude/skills/add-story/versions/v1.md) · v2: `SKILL.md` · what changed and why: [`CHANGELOG.md`](../../.claude/skills/add-story/CHANGELOG.md) |
| [`/e2e-check [route]`](../../.claude/skills/e2e-check/SKILL.md) | Uses the Playwright MCP to open every route, check headings, links, console and phone layout, and verify the money invariants from the rendered page | v1 (one fix before its first run: `curl` → MCP navigate, because `settings.json` denies `curl`) |

Each skill run in the table below was a real Claude Code session, run headless
(`claude -p "/add-story US2" --output-format stream-json --verbose`) so the whole transcript is kept. The raw logs
are the `.jsonl` files. The `.md` versions are readable summaries made with `scripts/summarize-run.py`.

| Run | Skill | Task | Result | Log |
| --- | --- | --- | --- | --- |
| 1 | `/add-story` **v1** | US2 define weighted chores | 4 ACs, 10 commits (`5d86413..9c63fb5`), 131 tests, 152 s, $0.86, **3 permission denials, coverage step skipped** | [`run1-v1-US2.md`](logs/run1-v1-US2.md) |
| 2 | `/add-story` **v2** | US4 mark done / swap | 11 ACs, 28 commits (`e8e7aea..71e73c3`), 161 tests, 100% domain line coverage, 428 s, $2.91, **0 denials** | [`run2-v2-US4.md`](logs/run2-v2-US4.md) |
| 3 | `/e2e-check` | All 4 routes, desktop + 390 px | PASS, 57 s, $0.63 | [`run3-e2e-check.md`](logs/run3-e2e-check.md) · [`e2e-report.md`](e2e-report.md) |

v1 → v2 at a glance (same CLI flags in both runs):

| | Run 1 (v1) | Run 2 (v2) |
| --- | --- | --- |
| Permission denials | 3 (heredoc write, 2 chained commands) | 0 |
| Coverage check | denied, yet the report said "all checks pass" | ran: 100% lines, 98% branches |
| Refactor mixed into red/green commits | yes (US2.2) | no: `e6b848f refactor:` came before the red test that needed it |
| Product decisions written down | n/a (validation story) | D1–D9 in `docs/plans/us4-done-and-swap.md`, each one an AC |

## Part 2: MCP integration (Playwright)

- Config: [`.mcp.json`](../../.mcp.json) (project scope, version pinned)
- Setup, reproduction steps and troubleshooting: [`mcp-setup.md`](mcp-setup.md)
- Demo workflow: `/e2e-check` → [`e2e-report.md`](e2e-report.md), session log [`run3-e2e-check.md`](logs/run3-e2e-check.md).
  The raw snapshots and console logs from the MCP are in `playwright-output/`.

| Home | Chores | Ledger | Report | Report (phone) |
| --- | --- | --- | --- | --- |
| ![](e2e-home.png) | ![](e2e-chores.png) | ![](e2e-ledger.png) | ![](e2e-report.png) | ![](e2e-report-mobile.png) |

### Interactive session (screenshots)

After the headless runs, I approved the project MCP server in an interactive `claude` session and ran the
skill by hand:

| Screenshot | Shows |
| --- | --- |
| [`01-mcp-connected.png`](screenshots/01-mcp-connected.png) | `claude mcp list`: `playwright … @playwright/mcp@0.0.86 … ✔ Connected` |
| [`02-mcp-list-and-e2e-check.png`](screenshots/02-mcp-list-and-e2e-check.png) | Same session: `/e2e-check /report` calls the playwright tools and checks Net = 0 ¢ and Paid = Share = 298,357 ¢ |
| [`03-e2e-check-running.png`](screenshots/03-e2e-check-running.png) | The skill moving on to the 390 px phone check. The permission prompt is the agent trying to overwrite run 3's evidence; I declined it |
| [`04-interactive-report-desktop.png`](screenshots/04-interactive-report-desktop.png), [`05-interactive-report-mobile.png`](screenshots/05-interactive-report-mobile.png) | Screenshots this interactive run took through the MCP |

## Part 3: Retrospective

[`retrospective.md`](retrospective.md)

## Reproduce

```bash
npm install && npx next typegen
claude mcp list            # approve "playwright" once (see mcp-setup.md)
claude                     # then: /add-story US5   or, with `npm run dev` running: /e2e-check
```
