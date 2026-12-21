# Impact Analysis - CR-576 (Phase 1)
## Order Report Beta: Menu filter, Menu column, per-menu totals (backend field `food_for` delivered)

**Date:** 2026-12-20
**Planning agent:** ALPHA v0.7 Role 2 (Gate 2 only, Impact Analysis; no Implementation Plan, no code)
**Sprint:** `dec_sprint`
**Risk:** HIGH (report page, API contract, new totals on a report). No tax, settlement, print or auth logic touched. Not CRITICAL.
**Priority / Assignee / Client:** P0 (owner override) / Gyan carried over (backend part now delivered; frontend part is Abhishek-type work, owner to confirm) / ALL
**Scope:** Phase 1 only (Order Report Beta). Phase 2 (Insights) is NOT analysed here, see section 9.
**Inputs read:** `control/AGENT_PROMPT_ALPHA.md` (Role 2), `handover/CR-576_PLANNING_HANDOVER_2026_12_20.md`, `investigations/CR-576_REPORT_MENU_SPLIT_INVESTIGATION_2026_12_20.md`, `backend_briefs/BACKEND_BRIEF_CR-576_PHASE1_2026-12-20.md`, backend reply (saved as `backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md`), `OrderReportBetaPage.jsx`, `reportService.js`, `FILE_OWNERSHIP.md`, `registry.json`.

---

## Code Reality

**NONE.** `grep -rn "CR-576\|food_for\|foodFor"` in `frontend/src` finds only menu-management and inventory code (item level). Nothing in `OrderReportBetaPage.jsx` or `reportService.js` reads a menu value.

## Backend contract (from the backend reply, now curl-probed on preprod 2026-12-21, see R11 result)

| Item | Contract |
|---|---|
| List API `daily-order-report-details-combined` | Every row in `daily_reports[].report[]` has `food_for` (string, never null) |
| Values | `Normal`, `Party`, `Premium`, `Aggregator`, or the outlet's own menu name exactly as in Menu Management (e.g. "Kids Menu", "Bar & Drinks") |
| Aggregator | Rows with `source: "aggregator_orders"` are always `Aggregator` |
| No stored menu | Comes as `Normal` |
| Old orders | Covered for any date range |
| Case | Some very old orders have lowercase `normal`: compare and group case-insensitively |
| Mixed-menu orders | Not handled; the order shows one of its items' menus; no "Mixed" value |
| Excel `daily-order-report-excel-export-combined` | New LAST column "Food Menu", same value as `food_for` |
| Everything else | Unchanged. Menu filter, Menu column and per-menu totals are built on the frontend |

**R11 result (read-only probe, preprod, 2026-12-21).** Two owner-supplied logins were used (an Owner whose `assign_food_menu` is `Premium`, and a second employee on the Normal menu); passwords are not recorded anywhere. Script: `evidence/CR-576/probe_food_for.py` (reads credentials from environment); summary: `evidence/CR-576/probe_summary_2026-12-21.json`.

| Check | Result |
|---|---|
| `food_for` on every row (223 rows in 01-20 Dec; 327 rows over 7 x 31-day chunks) | **PASS**: present, never null or blank |
| Values seen | `Normal`, `Aggregator`, **`Premium`** (order #000335, "premium food", cash, settled, amount 100.00). No lowercase `normal`, no custom-named menu exist in this outlet's data, so those two cases are **still untested on real data** |
| Aggregator | **PASS**: all 6 rows with `source: "aggregator_orders"` are `Aggregator` (4 Swiggy, 2 Zomato; payment_method `aggregator` or `payment_gateway`). All 217 `source: "orders"` rows in that range are `Normal` |
| Row types | Cancelled (40), pending (162), cash, COD, TAB (credit) rows all carry `food_for` = `Normal`. Hold, merged and running rows were not present in the sample, so they remain unconfirmed |
| Report is restaurant-wide | **PASS**: the Premium-menu Owner and the Normal-menu employee get identical rows (same 223 / 327 rows, Premium order visible to both). The report is NOT filtered by the logged-in employee's menu, which is what the Menu filter needs |
| Excel | **PASS**: export returns JSON `{message, download_url, export_engine}`; the downloaded .xlsx has 64 header columns, "Food Menu" is the last (column BL) and holds `Normal` / `Premium` per row. Matches the list values |
| Per-menu sample (20-21 Dec, 9 orders) | Normal 8 orders / 4026.00, Premium 1 order / 100.00, sum 4126.00 |

Backend contract confirmed, with two gaps: lowercase `normal` and custom menu names could not be seen in this data (the frontend rule handles them but QA should ask backend for one sample of each).

**Probe finding outside this CR (date window).** For the same data, `from=to=2026-12-20` returned no rows, `2026-12-19..2026-12-20` returned none, but `2026-12-20..2026-12-21` returned 6 rows dated 20 Dec and 3 rows dated 21 Dec; `2026-12-21..2026-12-21` returned the 3 rows of 21 Dec. So the end date behaves as if it needed to be one day later for some orders (probably a time-zone / business-day cut-off on the backend). This is a likely explanation of the earlier "320 rows vs 7 rows" oddity and means QA of this CR must compare totals within one fixed request, not across different ranges. Needs a separate backend question; not changed here.

## Changes to earlier owner decisions caused by the backend reply

| Earlier decision | What the reply changes | Proposal (needs owner OK, see OD-576-01) |
|---|---|---|
| #3 "No menu value" line in totals | Backend never sends null; old orders default to `Normal` | Keep the line but **show it only when at least one row has a blank value** (defensive, zero cost). Normally invisible |
| #5 / #6 rows without a value stay visible / display as today | Same: should never happen | Keep the rule in code (blank = visible under any selected menu, blank cell in column) so a backend rollback cannot hide sales |
| "Do not hardcode four options" (backend) | Menu names are outlet-defined | Filter list and totals lines built from the values present in the rows, like every other filter on this page |
| Mixed-menu deferred | Backend picks one item's menu | Known limitation: revenue of a mixed order is counted fully under one menu. Record it; no UI note in Phase 1 |

## Conflict Pre-Check

| File | Last owners (FILE_OWNERSHIP) | Open items on same file | Verdict |
|---|---|---|---|
| `src/pages/reports-module/OrderReportBetaPage.jsx` (961 lines, **shared hotspot**, 16 ownership rows: CR-117, CR-164, BUG-353/546/626/640/645, CR-423/431/483/503/515, BUG-706/711/724-727/733/735/754/756-B) | All implemented or closed | **CR-569** (search field in Order Report + Beta, `GATE_1_INTAKE`, P0). Same filter bar and `applyFilters` area | **CONFLICT-ADJACENT.** Not blocked. Execution rule: whichever lands second re-checks line numbers; edit sites are line-disjoint if CR-569 only adds a search input and one predicate. Do not run both in one session without owner OK |
| `src/api/services/reportService.js` | CR-377, BUG-353 | none | **Probably not touched** (response passes through untouched; `food_for` rides inside rows). Chunked path (>31 days) merges `daily_reports` only, rows are kept whole |
| Backend Excel / list API | n/a | none | Delivered by backend |

No R5 hotspot (`OrderEntry`, `CollectPaymentPanel`, `orderTransform`, `DashboardPage`, `LoadingPage`) is involved.

## Data flow trace

`POST ORDER_REPORT_BETA_COMBINED` (`reportService.js` L821-844, single call or 31-day chunks)
-> `data.daily_reports[].report[]` rows (raw snake_case, no transform layer by design, header comment L2)
-> `OrderReportBetaPage` state `data` (L301)
-> `dailyReports` (L547) -> `filterOptions = extractFilterOptions` (L210-237, L549)
-> `filteredDays`: `filterByTab` then `applyFilters` (L178-207, L552-558)
-> `totalFilteredOrders` / `totalFilteredAmount` via `getDisplayAmount` (L89-97, L560-561) -> `summary-orders` / `summary-amount` (L652-653)
-> day sections: header sums `dayAmount` (L686), table header (L714-729) and row (L737-854).

`food_for` appears at the row level, so every stage above can read it with no new API call and no transform file.

## What will change (Phase 1)

All in `OrderReportBetaPage.jsx` unless stated. Line numbers are as of today and are indicative only (Gate 3 re-verifies).

| # | Site | Change | Notes |
|---|---|---|---|
| 1 | helper near L162 | Small pure helper: normalise a menu value (`trim`, compare lowercase) and pick a display label | Display label: use the exact backend spelling when any row has a non-lowercase variant; if only lowercase `normal` exists, show it capitalised. Custom names untouched |
| 2 | `filters` state L310 | Add `menu: ''` | |
| 3 | `applyFilters` L178-207 | `if (filters.menu)` keep rows whose normalised menu equals the selected one, plus rows with a blank menu (decision #6) | Client-side, same pattern as the 8 existing filters |
| 4 | `extractFilterOptions` L210-237 | `menus`: unique normalised values present in rows, sorted | No hardcoded list |
| 5 | Filter bar L633-649 | One more `FilterSelect label="Menu"`, `data-testid="filter-menu"` | Filter bar already wraps (`flex-wrap`) |
| 6 | Table header L714-729 and row L737-775 | New **Menu** column, plain text (or pill) from `food_for`; a blank value leaves the cell empty (decision #5, "as today") | Header cell count MUST equal row cell count (BUG-726 / BUG-727 history). New `data-testid` per row, e.g. `menu-cell-<order_id>` |
| 7 | New per-menu totals strip (after L655, before loading state) | One line per menu: orders and amount; plus "No menu value" line only if count > 0; `data-testid="menu-totals"` and per-line ids | Computed in one `useMemo` from the same rows the page already shows (see OD-576-02 for scope and amount basis) |
| 8 | Backend (Excel) | "Food Menu" last column | **No frontend work.** Excel is generated by backend from `from`/`to` only |

**Likely NOT touched:** `reportService.js`, `constants.js`, `App.js`, `Sidebar.jsx`, any transform, any Insights file, `OrderDetailSheet.jsx`, `CollectBillPanelDrawer.jsx`, all R5 hotspots.
**Possible new file (Gate 3 to decide):** a tiny util + unit test for the menu helper and the totals reducer, so the logic is testable without rendering the 961-line page.

## Downstream consumers / interactions

| Consumer | Effect |
|---|---|
| Tabs (`BETA_TAB_FILTERS`) | None. Menu is an extra filter on top of the tab. Aggregator tab keeps using `order_plateform != null`; backend also marks those rows `Aggregator`, so Menu=Aggregator and Aggregator tab/Platform filter should agree on aggregator rows. QA should compare counts, but no code link |
| KPI strip L625-630 and Grand Total L881-921 | Come from backend `order_stats` / `grand_total`. **Not changed, not menu-aware.** They keep showing the whole report while the Menu filter is on (same as every other filter today). Must be clear to the owner (OD-576-02) |
| `summary-orders` / `summary-amount` | Already follow all filters; will follow the Menu filter automatically |
| Payment filter, `getDisplayAmount` (BUG-645) | Under a Payment filter, partial-payment rows show only the matching leg. Per-menu amounts reuse the same function so they stay equal to `summary-amount` |
| Chunked fetch >31 days (BUG-353) | Rows are merged whole, so menu works. **Pre-existing:** the merged response has no `order_stats` / `grand_total`, so the KPI strip and Grand Total show 0 / hide for long ranges. Not part of this CR |
| PDF export `handlePdfExport` L484-534 | **CONFIRMED BROKEN** (reads `day.orders`, which the API does not return; see PDF finding). Owner chose to add a Menu column, so the PDF row mapping must be fixed first (scope decision pending) |
| Reprint / Change method / Unpaid / Collect / Refund actions | Not touched; row `food_for` is an extra field and is not sent anywhere |

## Risks

| # | Risk | Level | Mitigation |
|---|---|---|---|
| R-1 | Hotspot file with 16 prior owners; header/row cell mismatch regressions happened before (BUG-726/727) | MEDIUM | Gate 3 lists exact lines; QA checks header count == cell count with and without `reconcileEnabled` |
| R-2 | Per-menu amounts differ from what the owner expects (cancelled, hold, credit counted?) | MEDIUM | Reuse the page's existing amount (`getDisplayAmount`) so lines add up to `summary-amount`; decide explicitly at OD-576-02 |
| R-3 | Case mismatch (`normal` vs `Normal`) splits one menu into two lines | LOW | Normalise before grouping (backend asked for this) |
| R-4 | Mixed-menu orders counted fully under one menu | LOW (accepted) | Owner decision #1; document in QA notes |
| R-5 | KPI / Grand Total not menu-aware may look like a bug when a menu is selected | LOW-MEDIUM | State it in the plan and QA notes; optional label is an owner choice |
| R-6 | Contract probed 2026-12-21 (PASS); lowercase `normal`, custom menu names, hold/merged/running rows not seen in data | LOW | Re-run the probe script at Implementation Step 0 and ask backend for one sample of each unseen case |
| R-7 | End-date window quirk found by the probe (a day's orders only appear when `to` is one day later); likely cause of the earlier 320-vs-7 rows | MEDIUM (testing, not this feature) | QA compares totals inside one fixed request; raise a separate backend question |
| R-8 | CR-569 lands in the same area | LOW-MEDIUM | See Conflict Pre-Check |
| R-9 | Menu list could be long (many custom menus) in totals strip | LOW | Strip wraps; no scroll logic needed in Phase 1 |

Financial check (R6): no tax, service charge, discount or settlement logic is changed. Totals are additive display only; existing totals untouched. Per the owner approval matrix, new report totals still need explicit owner approval at Gate 4.

## Owner decisions (R3) - answered 2026-12-20/21

| ID | Decision | Status |
|---|---|---|
| Chip click | Clicking a menu chip in the totals strip sets the Menu filter | **DECIDED: yes** |
| OD-576-01 | "No menu value" chip kept, shown only when at least one row has a blank value | **DECIDED** |
| OD-576-02 | Per-menu amount = the amount the page already shows (`getDisplayAmount`, same as `summary-amount`); lines follow tab and other filters but not the Menu filter; KPI strip and Grand Total unchanged | **DECIDED** |
| OD-576-03 | Menu column right after "Type" | **DECIDED** |
| OD-576-04 | PDF export: first answer was "add Menu column"; after the PDF finding below the owner chose **leave PDF alone for now** (final, 2026-12-21) | **DECIDED: no PDF change in Phase 1** |
| OD-576-05 | Excel keeps exporting the whole date range, ignoring on-screen filters | **DECIDED** |
| OD-576-06 | Who takes the frontend work | OPEN |

### PDF finding (owner asked: "does the PDF actually work today?") - CONFIRMED BROKEN

Checked in code (`OrderReportBetaPage.jsx` `handlePdfExport` L484-534) against the live response (probe 2026-12-21):

| What the PDF code reads | What the API actually returns | Effect |
|---|---|---|
| `data.daily_reports[].orders` | key does not exist; rows are in `daily_reports[].report` | PDF row list is **empty** |
| `o.time`, `o.platform`, `o.total_items`, `o.total_amount`, `o.service_charge`, `o.payment_type` (as payment), `o.status` | rows use `order_date` (time), `order_plateform`, `quantity`, `order_amount_raw`, `service_tax`, `payment_method`, `payment_type` (= Paid/Unpaid label) | even with the right list, most columns would be blank or 0 |
| `stats.*` (KPI strip in the PDF) | `order_stats` exists for ranges up to 31 days | KPI numbers work; for ranges over 31 days they are 0 (pre-existing chunk gap) |

So today the PDF prints the title, the three KPI numbers and an **empty "All Orders" table (0 orders)**. The code comes from CR-423 (`877695a`) and looks written against an older response shape. I could not open a rendered PDF in this session (it opens in a print window), so this is confirmed from the code and the real response, not from a screenshot. Owner should open the PDF once on preprod to see it with their own eyes.

**Consequence for OD-576-04:** a Menu column cannot be added to a table that has no rows. The PDF row mapping has to be fixed first (read `day.report`, map the real field names, apply the same filters the screen shows or the whole range: owner decision). This is a **bug fix plus scope expansion** (reports = HIGH risk, amounts printed on a report), so it needs explicit owner approval (OWNER APPROVAL MATRIX: scope expansion; report totals).

**Owner choice (2026-12-21): option C, leave the PDF alone.** The empty-PDF problem is not registered as a bug yet; recommend INTAKE registers it separately when the owner wants it. Options were: (A) fix the PDF inside CR-576 and add the Menu column; (B) register a separate BUG for the empty PDF, fix it first, then CR-576 adds the Menu column; (C) leave the PDF alone in Phase 1 (screen + Excel only). Recommendation: **B** (keeps CR-576 small and gives the PDF fix its own QA), or A if the owner wants one release.

## Out of scope for Phase 1

Insights pages, KPI/Grand Total by menu, mixed-menu handling, PDF, menu filter on any other report, any Excel change (backend did it), the pre-existing chunked-range KPI gap. PDF: owner chose to leave it alone (Menu column and the PDF row-mapping fix both excluded).

## Verification ideas to seed Gate 3 (not the Verification Matrix)

Filter by each menu; `normal`/`Normal` grouped as one; a custom menu appears without code change; Menu column header count equals cell count (with and without reconcile columns); totals lines sum to `summary-amount` when Menu = All; selecting a menu keeps other lines; aggregator rows show `Aggregator` and match the Aggregator tab; Excel has "Food Menu" last; range over 31 days still loads; partial-payment rows under a Payment filter.

## 9. Phase 2 pointer (for the later brief, not analysed)

Insights pages are backend-aggregated through `insightsService.js`. Nine endpoints send only `from_date` / `to_date`: `insights-dashboard`, `-sales`, `-items`, `-cancellations`, `-tax`, `-discounts`, `-staff`, `-customers`, `-locations`; about 30 report pages under `pages/reports-module/*Mockup.jsx` consume them (some via `order-logs-report`). A menu split needs a backend input or breakdown per endpoint. The full "all reports" list and backend shape are a separate Gate 2.

## Handover

```
Planning complete: CR-576 (Phase 1)
Stage: Impact Analysis (Gate 2 only)
Code reality: NONE
Risk: HIGH
Files WILL change: frontend/src/pages/reports-module/OrderReportBetaPage.jsx (+ optional small util/test)
Files WILL NOT touch: reportService.js, constants.js, App.js, Sidebar.jsx, orderTransform.js and all R5 hotspots, any Insights file
Owner decisions: OD-576-01..05 DECIDED (04 = no PDF change); OD-576-06 (frontend assignee) OPEN
Docs: impact/CR-576_IMPACT_ANALYSIS.md, backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md
Next: owner confirms OD-576-06, then Gate 3 (Implementation Plan). R11 probe: DONE (PASS)
```
