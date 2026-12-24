# BUG-768 — Payments report: Daily Payment Breakdown shows "—" per method: Impact Analysis (Gate 2)

**Role:** PLANNING, stage = Impact Analysis only (no implementation plan, no code).
**Date:** 2026-12-25 | **Repo HEAD at analysis:** `9f6196f1` (branch `20261223_142729`)
**Item:** BUG-768 | P1 | Risk HIGH (reports) | Assignee Abhishek | Sprint `dec_sprint` | Client ALL | **IN RELEASE**
**Intake:** `change_requests/DEC_SPRINT_REPORTS_INTAKE_2026-12-24.md` | Evidence: `evidence/BUG-768/`, `evidence/BUG-PAYMENTS-DAILY/reply_check/sales_*.json`

## 0. Header results

| Check | Result |
|---|---|
| **Code Reality** | **NONE.** `grep "BUG-768\|daily\[\].payments\|d.payments"` in `frontend/src` → no hits. Page never reads `daily[].payments`. |
| **Conflict Pre-Check** | `PaymentsMockup.jsx`: last modifiers CR-049 / CR-011 F-6 / BUG-194 / BUG-555 (all CLOSED or QA-passed, not open on this file). Open items touching the file: **BUG-194** (QA PASS, awaiting owner smoke, same file, lines L219/L225/L261 `.data?.` access). Not a code conflict: BUG-194's code is already merged; BUG-768 builds on it. **Parallel-safe.** No other open item in registry touches `PaymentsMockup.jsx`. |
| **R11 probe** | Done 2026-12-24 on preprod (owner login, outlet in use), 8 ranges, files in `evidence/BUG-PAYMENTS-DAILY/reply_check/`. Shape confirmed (section 2). |
| **Backend blocked?** | **No.** `daily[].payments` delivered and verified. |
| **Risk** | HIGH (report, per risk table). No money logic, no tax, no bill print, no auth. Not an R5 hotspot. Not R6 financial-write. |

## 1. Root cause (confirmed in code)

`frontend/src/pages/reports-module/PaymentsMockup.jsx`:

| Line | Code | Problem |
|---|---|---|
| L261-265 | `daily = (...daily).map(d => ({ date, total: d.revenue, orders: d.orders }))` | Per-method values are never put on the row. |
| L542-543 | `{analytics.allMethodNames.map(m => <td>{(d[m]||0) > 0 ? fmtINR2(d[m]) : '—'}</td>)}` | Reads `d['Cash']`, `d['UPI']` → always `undefined` → "—". |
| L313-316 | Export sheet "Daily Payment Breakdown": columns `...allMethodNames` keyed by method name, rows = same `daily` | Excel/PDF show 0 / blank per method too. Totals row sums the missing keys → 0 per method. |
| L276, L338-347 | `trend: []`; export sheet "Digital vs Cash Trend" uses `analytics.trend` | **Side finding:** this sheet is exported **empty** today (stubbed when the charts were removed in CR-011 F-6). It can now be filled from the same data (owner decision D-768-3). |

History: the daily table was built when the page aggregated orders in the frontend (rows had per-method keys). CR-049 moved to the backend `insights-sales` endpoint, which at that time had no per-day split, so the mapping kept only total/orders. Backend added `daily[].payments` on 2026-12-24; the frontend mapping was never updated.

## 2. Data flow (API → transform → component → UI)

```
POST /api/v2/vendoremployee/report/insights-sales {from_date, to_date}
  → insightsService.fetchInsightsSales (cached via insightsCache.fetchOrReuse, returns resp.data.data)
  → PaymentsMockup.fetchData → salesData
  → analytics useMemo (L217-281): methods[] from top-level payments, daily[] from data.daily
  → Daily table (L519-560) + export payload (L284-351)
```

Verified response shape (preprod, 17-24 Dec):
```json
"payments": [{"method":"Cash","orders":1,"revenue":100},{"method":"UPI","orders":1,"revenue":100}],
"daily": [
  {"date":"2026-12-23","revenue":0,"orders":0,"tax":0,"discount":0,"tab_settlement":0,"payments":[]},
  {"date":"2026-12-24","revenue":200,"orders":2,"tax":0,"discount":0,"tab_settlement":0,
   "payments":[{"method":"Cash","orders":1,"revenue":100},{"method":"UPI","orders":1,"revenue":100}]}
]
```
- Sum of `daily[].payments[m].revenue` per method = top-level `payments[m].revenue` (checked on all 8 ranges).
- `daily[]` includes **zero days** with `payments: []` (whole range is listed).
- Method names are the same strings as the top-level list (Cash, UPI; backend also documents Card, "Credit" on settlement day, others pass through).
- `summary.best_day` / `worst_day` also carry `payments` (not used by this page).

## 3. Affected files / lines

| File | Lines | Change type (to be planned at Gate 3) |
|---|---|---|
| `pages/reports-module/PaymentsMockup.jsx` | L261-265 | Spread `d.payments` onto the row as `{[method]: revenue}` |
| same | L542-543 | No change needed once the keys exist (reads `d[m]`) |
| same | L313-316 | Export uses same rows → fixed by the same change; verify totals row |
| same | L276 / L338-347 | Optional: fill `trend` (D-768-3) |

**Will NOT touch:** `insightsService.js`, `insightsCache.js`, `reportExporter.js`, `constants.js`, any other report page.
Estimated size: ~5-15 lines in 1 file.

## 4. Downstream consumers

| Consumer | Effect |
|---|---|
| Daily Payment Breakdown table (screen) | Shows real per-method amounts per day. |
| Footer row (L548-557) | Already uses top-level `activeMethods` → unchanged. Note: header columns use `allMethodNames` while footer uses `activeMethods` (revenue > 0). Same set unless a method has ₹0 total; cosmetic misalignment risk only in that edge (D-768-4). |
| Excel/PDF "Daily Payment Breakdown" sheet | Per-method columns and TOTAL row become correct. |
| KPI strip, donut, method cards | Unchanged (use top-level `payments`). |
| `uniqueDays` / "Days" KPI (L278, L303) | Counts **all** days in range incl. zero days (backend lists them). Pre-existing; not changed unless owner asks (D-768-2). |
| Dashboard, other reports | Not affected (they do not use this page's `analytics`). |

## 5. Risks

| # | Risk | Likelihood | Mitigation (for Gate 3) |
|---|---|---|---|
| R1 | A method appears in `daily[].payments` but not in top-level `payments` → no column for it | Very low (backend sums match) | Build columns from top-level list (current behaviour); add a unit check that per-day sums = top-level. |
| R2 | Duplicate method entries in one day (e.g. two "Cash" lines) | Low | Sum by method, do not overwrite. |
| R3 | Credit / partial payment day split not seen live (no preprod data) | Medium (untested) | Mocked-response unit test; owner smoke if a credit settlement can be created. |
| R4 | Zero days add many empty rows on long ranges (up to 60 days) | Exists today | Owner decision D-768-2. |
| R5 | Method name case/spelling differs between daily and top-level | Low | Match on exact string as backend sends it (same source); do not normalise unless seen. |

## 6. Owner decisions needed (do not guess — R3)

| ID | Question | Recommended |
|---|---|---|
| **D-768-1** | Per-day cells show **amount only** (as today's design), or amount + order count? | Amount only (matches current table and footer). |
| **D-768-2** | Keep zero-sale days in the table and export, or hide them? ("Days" KPI also counts them) | Keep (today's behaviour; no scope growth). |
| **D-768-3** | The exported "Digital vs Cash Trend" sheet is empty today. Fill it from the same daily data (Cash / Card+UPI / Credit Settled per day), or remove the sheet? | Fill it (data now exists, same file, ~5 lines). |
| **D-768-4** | A method with ₹0 total in the range: show its column or hide it? | Hide (use the same list for header, body and footer). |

## 7. Test coverage plan (seed for Gate 3 Verification Matrix)

- Unit test (new, mocked response): daily rows get per-method values; per-method day sums = top-level totals; duplicate method in one day sums; empty `payments` → "—"; unknown/extra method (e.g. "Credit").
- Live (preprod): 24 Dec shows Cash ₹100.00 / UPI ₹100.00; range 17-24 Dec shows the same on 24 Dec and "—" on other days; Excel daily sheet per-method columns and TOTAL row match screen footer.
- Not testable live: Credit settlement day, partial payment (no preprod data) → mocked only, flagged in QA handover.

## Handover

"Impact Analysis complete for BUG-768. Code reality: NONE. Conflict: none blocking (BUG-194 same file, already merged, parallel-safe). 1 file, ~5-15 lines. Owner decisions needed: D-768-1..4. Awaiting owner review → Gate 3."

---

## 8. Owner decisions recorded (2026-12-25)

| ID | Decision |
|---|---|
| D-768-1 | Amount only per cell (recommended, not objected) |
| D-768-2 | Keep zero-sale days (recommended, not objected) |
| D-768-3 | **Leave the "Digital vs Cash Trend" sheet as it is (owner)** → out of scope; stays empty |
| D-768-4 | Same method list for header, body and footer; ₹0 methods hidden (recommended) |

**Revised scope for Gate 3:** `PaymentsMockup.jsx` daily mapping (L261-265) and the header/footer method list alignment only. ~5-10 lines, 1 file + 1 unit test.
