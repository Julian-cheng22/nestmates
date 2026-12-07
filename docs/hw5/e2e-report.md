# E2E check — 2026-12-06

`/e2e-check` (all routes) against `npm run dev` on http://localhost:3000, through the `playwright` MCP server.
Desktop pass at the default viewport, mobile pass at 390×844.

| Route | Loads | Must-see | Invariant (with the sum) | Console | Mobile | Screenshot |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | ✅ | ✅ h1 "Nestmates"; 3 links, each navigates to its h1 ("Chore rotation", "Bills", "Monthly fairness report") | ✅ links work | ✅ 0 errors | ✅ fits | `e2e-home.png` |
| `/chores` | ✅ | ✅ h1; regions Week 1–4; "Effort points after 4 weeks" | ✅ 16/16 rows have a member, 0 unassigned. Totals match rows: Alex 3+3+2+3 = 11, Sam 3+2+3+3 = 11, Kim 2+3+3+2 = 10; 32 = 4 wk × 8 pt | ✅ 0 errors | ✅ fits (358 px content) | `e2e-chores.png` |
| `/ledger` | ✅ | ✅ h1 "Bills"; regions "Balances", "Settle up" | ✅ Balances, in cents: +127,877 − 65,575 − 62,302 = **0**. Alex: 270,000 − (135,000 + 2,913 + 4,210) = 127,877 ✓; Sam: 12,937 − 78,512 = −65,575 ✓; Kim: 15,420 − 77,722 = −62,302 ✓. Transfers: 2 ≤ 3 − 1. Applying them: Alex receives 62,302 + 65,575 = 127,877, so every balance ends at 0 | ✅ 0 errors | ✅ fits | `e2e-ledger.png` |
| `/report` | ✅ | ✅ h1; 3 member rows (Alex, Sam, Kim, in join order) | ✅ Net: 127,877 − 65,575 − 62,302 = **0**. Paid 270,000 + 12,937 + 15,420 = **298,357** = Share 142,123 + 78,512 + 77,722 = **298,357** (US8.4). Each member has a "Why these numbers" entry; the chore lines add up to the points (3+2+1+2+3 = 11, 2+3+2+1+2 = 10, 2+1+2+3+1 = 9) (US8.5) | ✅ 0 errors | ⚠️ fits, nothing clipped, but the table fills all 358 px with no gap between `$2,700.00 $1,421.23 $1,278.77` | `e2e-report.png`, `e2e-report-mobile.png` |

**PASS.** Every route loads, every money invariant holds to the cent, and the console has no errors.

Optional polish (not a failure): on a phone the `/report` table has no room left. Add cell padding or wrap it in
`overflow-x-auto` so the money columns don't run into each other when amounts get longer.
