# Playwright MCP: setup and how to reproduce it

**Server:** [`@playwright/mcp`](https://github.com/microsoft/playwright-mcp) `0.0.86`, run locally over stdio.
**Why this one:** Nestmates' whole selling point is "explainable numbers". The domain rules are unit-tested, but
nothing checked that the **pages the user actually sees** show numbers that still add up, or that a page loads
without console errors. CLAUDE.md even lists "Playwright comes later in the sprint". The Playwright MCP gives Claude
Code a real browser (navigate, click, accessibility snapshot, console, screenshot) without us writing or maintaining
a Playwright test suite first.

## 1. Requirements

- Node ≥ 22 (`node -v`), the repo installed (`npm install`, then `npx next typegen` once).
- Claude Code ≥ 2.x (`claude --version`).
- A Chromium build for Playwright. The MCP downloads one on first use. If it can't (offline / proxy), run
  `npx playwright install chromium` once.

## 2. Add the server (already done in this repo)

The command we ran from the repo root:

```bash
claude mcp add playwright --scope project -- npx -y @playwright/mcp@0.0.86 --headless --output-dir docs/hw5/playwright-output
```

- `--scope project` writes it to **`.mcp.json`** (committed), so my partner gets the same server when they clone the repo.
  With `--scope local` it would live only in my `~/.claude.json`.
- The version is **pinned** (`@0.0.86`, not `@latest`), so a new release can't change what the agent runs.
- `--headless` means no browser window pops up. Remove it to watch the browser.
- `--output-dir` saves screenshots under `docs/hw5/playwright-output/`, inside the repo, where they can be committed as evidence.

Resulting `.mcp.json`:

```json
{
  "mcpServers": {
    "playwright": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@playwright/mcp@0.0.86", "--headless", "--output-dir", "docs/hw5/playwright-output"],
      "env": {}
    }
  }
}
```

## 3. Approve and verify

Project-scoped servers need a one-time approval, because a cloned repo shouldn't be able to start processes on your
machine without you agreeing:

```bash
claude mcp list
```

At first this shows `playwright: … ⏸ Pending approval`. Start `claude` in the repo and accept the
"New MCP server found in .mcp.json" prompt. After that, `claude mcp list` shows `✔ Connected`, and `/mcp` inside a
session lists the `browser_*` tools.

For a headless / CI run without the prompt, pass the config explicitly:

```bash
claude -p "/e2e-check" --mcp-config .mcp.json --allowedTools "mcp__playwright__*"
```

## 4. Use it

1. Start the app: `npm run dev` (http://localhost:3000).
2. In Claude Code: `/e2e-check` (all routes) or `/e2e-check /report`.
3. Results: a table in chat, plus `docs/hw5/e2e-report.md` and screenshots in `docs/hw5/playwright-output/`.

The skill (`.claude/skills/e2e-check/SKILL.md`) limits the agent to the MCP's read and screenshot tools, which are
listed in `allowed-tools`. It may only open `localhost:3000` and may not edit `src/`.

## 5. What the server provides (the tools we use)

| Tool | Used for |
| --- | --- |
| `browser_navigate` | Open a route |
| `browser_snapshot` | Accessibility tree (roles + names + text). Used for assertions instead of screenshots, so checks are exact text, not pixels |
| `browser_click`, `browser_navigate_back` | Follow the home page links |
| `browser_console_messages` | Fail on any `error` |
| `browser_resize` | Phone-width check (390×844) |
| `browser_take_screenshot` | Evidence for the report |
| `browser_close` | Clean up |

The server also has form filling, file upload, network inspection and `browser_evaluate` (runs JavaScript in the page). The
skill doesn't allow `browser_evaluate` / `browser_run_code_unsafe`: assertions come from the accessibility tree
the user would see, not from code run inside the page.

## 6. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `⏸ Pending approval` | Run `claude` in the repo once and approve, or use `--mcp-config .mcp.json` |
| `Executable doesn't exist … chromium` | `npx playwright install chromium` |
| `net::ERR_CONNECTION_REFUSED` | Dev server not running: `npm run dev` |
| Tools missing in session | `/mcp` → reconnect `playwright`; check `claude mcp get playwright` |
| Remove it | `claude mcp remove playwright --scope project` |
