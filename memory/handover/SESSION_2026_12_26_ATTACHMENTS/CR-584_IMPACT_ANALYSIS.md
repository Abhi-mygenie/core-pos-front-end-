# CR-584 — Item Sales report (`/reports-module/item-sales`): add Menu: Impact Analysis (Gate 2, v2)

**Role:** PLANNING, stage = Impact Analysis only (no implementation plan, no code).
**Date:** 2026-12-25 | **Repo HEAD:** `9f6196f1` (branch `20261223_142729`)
**Item:** CR-584 | P1 | Risk HIGH | Assignee Abhishek | Sprint `dec_sprint` | Client ALL | IN RELEASE
**Owner correction (2026-12-25):** "We are not changing the Item Ledger report (`/reports-module/items`). We are adding the feature to `/reports-module/item-sales`."
→ **v1 of this IA (on `ItemSalesHybridMockup.jsx`, `insights-items`) is SUPERSEDED.** Nothing from v1 applies except the reuse of `utils/foodMenu.js`. v1 live evidence stays in `evidence/IA_LIVE_2026-12-25/` for reference only.

## 0. Header results

| Check | Result |
|---|---|
| **Target** | Route `item-sales` (App.js L189; preview L190) → `pages/reports-module/ItemSalesLedgerMockup.jsx` (CR-136, 716 lines). Data: `api/services/topFoodSalesService.js` → `POST /api/v1/vendoremployee/top-food%20sales-report` body `{from, to}`. Page title "Item Sales". |
| **Code Reality** | **NONE.** `grep "food_for\|foodFor\|menu" ItemSalesLedgerMockup.jsx topFoodSalesService.js` → no hits. |
| **Conflict Pre-Check** | Open items on these files (all code already merged, none editing now): **CR-136** (GATE_5B QA PASS, awaiting owner Gate 6, owns both files); **BUG-630** (IMPLEMENTED, netSales/totalSales in `parseTopFoodSalesRow`); **BUG-704** (GATE_5A, L166 LM preset); **CR-138** (GATE_1, dual Excel on CR-136 screens); **CR-578** (GATE_1, "item-wise sales report: qty sold with role-based price visibility" — very likely **this same page**). → **Sequential, not parallel:** CR-584 goes first; CR-138 and CR-578 must re-baseline at their Gate 2. No blocking conflict today. |
| **R11 live probe** | Done 2026-12-25, preprod, outlet "TH" (owner-given account; password not recorded). 3 ranges, all HTTP 200. Evidence `evidence/CR-584/item_sales_probe_2026-12-25/`. |
| **Backend blocked?** | **YES — BLOCKED.** The endpoint has **no menu field and merges the same dish from two menus into one row** (section 2). |
| **Risk** | HIGH (report + backend contract change). Not an R5 hotspot; no money write/tax calc/print/auth. |

## 1. Data flow (today)

```
POST /api/v1/vendoremployee/top-food%20sales-report  {from, to}
  → resp.data.food_sales_report[]  (all numbers are STRINGS)
  → topFoodSalesService.getTopFoodSalesForRange (cache key 'top-food-sales'; drops 'check in' rows)
  → parseTopFoodSalesRow (L19-58): rank, foodItem, stationName, categoryName, isComplementary, qty, prices, netSales, totalSales, tax
  → ItemSalesLedgerMockup: rowsWithPct (L199) → searchedRows (L208) → sortedRows (L222)
       → All Items / Complementary flat table (L519-610, row key `${foodItem}-${stationName}-${idx}` L586)
       → byCategory (L239) / byStation (L254) accordions (L612-700)
       → kpis (L270), columnTotals (L285)
       → buildExportPayload (L298-332): sheets All Items / By Category / By Station, columns = visible columns
```
Page controls today: date range + presets, **Columns** chooser (saved in localStorage `cr136.columnVisibility.v1`, L85/L127-135), Download (Excel/PDF), tabs **All Items | By Category | By Station | Complementary**, search box. **There are no dropdown filters on this page** (Station and Category exist only as tabs/accordions; there is no "Type" control).

## 2. Live data (the blocker)

Same outlet, same day (24 Dec), two reports:

| Report | Rows for "a1" | Menu info |
|---|---|---|
| `insights-items` (v2) | `a1` food_id 248367 **kop** qty 1 ₹100 · `a1` food_id 248368 **Premium** qty 1 ₹20 | `food_for` on every row |
| **`top-food sales-report` (this page)** | **one row** `a1` qty **2** ₹**120** | **none** |

Full response keys per row (all ranges): `addon_price, category_name, complementary_price, complementary_status, discount, food_item, gst, item_price, net_sales, service_charge, station_name, total_quantity, total_sales, variation_price, vat`.
→ **No `food_id`, no `food_for`.** Rows are grouped by item **name**, so a dish that exists in two menus is summed into one row. The frontend **cannot** split it back.

Totals agree with other reports: root `total_sales` ₹520.00 for 24 Dec, 19-25 Dec and 27 Oct-25 Dec (3 rows: premium food 3/₹300, a1 2/₹120, korean gimchi 1/₹100).
Note: the returned business-day window differs per range (24 Dec → `00:01-23:59`; 19-25 Dec → `19th 03:20 - 25th 05:59`). Not in scope; recorded only.

## 3. Options to unblock (owner decision D-584-A)

| Option | What changes | Effect |
|---|---|---|
| **A. Backend adds menu to this endpoint (recommended)** | Backend groups rows by product **and** menu and adds `food_for` (and ideally `food_id`) to each row. Frontend reads it. | Smallest FE change; numbers keep today's meaning (Net/Total Sales, GST/VAT/SC, variation/addon split, complementary flag). Needs backend work + deploy. |
| B. Switch this page to `insights-items` | Replace the data source of the whole page. | `insights-items` uses a different basis (punch date, sold/pending/credit/cancel buckets, different price fields). Every KPI, column, export and the BUG-630 Net/Total Sales definitions would need re-checking. Large, high regression risk; collides with CR-136/BUG-630/CR-138. **Not recommended.** |

Draft backend brief for Option A: `backend_briefs/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md`.

## 4. Affected files / lines (assuming Option A)

| File | Lines | What is affected |
|---|---|---|
| `api/services/topFoodSalesService.js` | L19-58 `parseTopFoodSalesRow` | Add `foodFor: r.food_for` (+ `foodId` if sent). Search filter on 'check in' unchanged. |
| `pages/reports-module/ItemSalesLedgerMockup.jsx` | L63-77 `COLUMNS` | New column `menu` ("Menu", text, sortable, export as text). |
| same | L79-84 `DEFAULT_VISIBLE` | Add `menu`. **Users who already saved a column choice will NOT see Menu** (stored set L129-130 wins) → D-584-E. |
| same | L87-92 `TABS` + new `byMenu` memo (copy of L254-267) + accordion block (copy of L659-700) | If "By Menu" tab chosen (D-584-B). |
| same | new menu filter state + control near search (L521-532) | If Menu filter chosen (D-584-B). Applies to `searchedRows` (L208), and must decide for KPIs (L270) / accordions (L239/L254) / export (D-584-C). |
| same | L214-218 search | Optionally match menu text. |
| same | L586 row key | `${foodItem}-${stationName}-${idx}` already unique via idx → no identity bug. Add menu for stability. |
| same | L298-332 export | Menu column follows the column chooser automatically (export uses `visibleColList`); "By Menu" sheet if tab chosen. |
| same | L313 accordion row bodies (L637-645, L684-692) | Show menu badge inside Category/Station groups so two "a1" rows are distinguishable (D-584-D). |
| `utils/foodMenu.js` (CR-576) | — | **Import only** (`menuKey`, `buildMenuLabels`, `listMenus`) for consistent labels/order. No edit. |
| `__tests__/api/services/topFoodSalesService.test.js` | — | Extend: `food_for` parsed; missing `food_for` → shown as "Normal"/blank (D-584-F). |

**Will NOT touch:** `ItemSalesHybridMockup.jsx` (`/reports-module/items`), `insightsService.js`, `reportExporter.js`, `insightsCache.js`, App.js.
Estimated size (Option A, tab + column + filter): ~50-80 lines in 2 files + tests. Column only: ~10-15 lines.

## 5. Downstream consumers

| Consumer | Effect |
|---|---|
| Item Sales table, KPIs, tabs, accordions | Rows split per menu once backend splits → "Unique Items" KPI (L275 = row count) becomes product+menu rows (a1 counts 2). D-584-G. |
| Excel/PDF | Column chooser-aware; Menu column appears if visible. "Unique Items" KPI in export (L319) same as above. |
| `% of Total` (L202) | Unchanged formula; per-row values split. Sum still 100%. |
| Shared cache `top-food-sales` | Same key; extra field only. No other page uses this service (grep: only this page + its test). |
| Variation/Addon Sales page (CR-136 sibling) | Different endpoint → **not affected**. |
| CR-578 / CR-138 (future) | Must re-baseline on top of CR-584. |

## 6. Risks

| # | Risk | Likelihood | Mitigation |
|---|---|---|---|
| R1 | Backend cannot split rows by menu quickly → release slip | Medium | Owner chooses: wait, or ship Option-A FE that shows Menu only when the field exists (hidden otherwise). |
| R2 | Backend changes grouping and totals shift | Low | QA check: root `total_sales` and sum of rows unchanged (₹520 on 24 Dec). |
| R3 | Saved column choices hide the new Menu column | Certain for existing users | D-584-E (e.g. bump storage key to v2 or auto-add `menu` once). |
| R4 | Menu name case/custom names ("kop") | Medium | Reuse `utils/foodMenu.js`. |
| R5 | Same-file items CR-136/BUG-704/CR-138/CR-578 | Certain (sequence) | CR-584 first; others re-baseline. |
| R6 | Wider table on tablet (BUG-555 history) | Low | Menu as short badge; check at 1024px. |

## 7. Owner decisions needed (do not guess — R3)

| ID | Question | Recommended |
|---|---|---|
| **D-584-A** | Backend adds menu to `top-food sales-report` (Option A) or switch page data (Option B)? | **A** |
| **D-584-B** | This page has tabs, not dropdowns. How should Menu appear: "By Menu" tab (like By Category/By Station) + Menu column, or a Menu dropdown filter + column, or all three? | By Menu tab + Menu column (matches how Station/Category work on this page) |
| **D-584-C** | If a Menu filter exists: does it also limit KPIs, the accordions and the download? | Yes, everything on screen and in the download follows the filter |
| **D-584-D** | Inside By Category / By Station groups, show a small menu badge on each row? | Yes (otherwise two "a1" rows look the same) |
| **D-584-E** | Menu column visible for everyone by default, even users who saved a column choice before? | Yes, add it once for everyone |
| **D-584-F** | Old lines with no menu: show "Normal"? | Yes (same as `insights-items` backend rule) |
| **D-584-G** | "Unique Items" KPI: count a dish in two menus as 2 (rows) or 1? | 2 (each menu copy is its own product with its own food id) |

## 8. Test coverage plan (seed for Gate 3)

- Unit: `parseTopFoodSalesRow` keeps `food_for`; blank → "Normal"; byMenu grouping; menu filter; column default incl. users with old saved columns.
- Live (after backend deploy), 24 Dec outlet TH: rows `a1 · kop` 1/₹100 and `a1 · Premium` 1/₹20 (not one row 2/₹120); By Menu: Premium ₹320 (premium food 300 + a1 20), kop ₹200 (korean gimchi 100 + a1 100); total ₹520 unchanged; Excel has Menu column.
- Regression: KPIs, % of Total, By Category/By Station, Complementary tab, column chooser, BUG-630 Net/Total Sales values unchanged when "All Menus".

## 9. Side findings (not in scope, not registered)

1. **Preset highlight mismatch on first open** (this page and Payments): `activePreset` starts as `'7D'` (L107) while dates come from the shared date context (today→today). Screen shows 7D highlighted with 25-25 Dec dates. Seen live on both pages.
2. From v1 (other page, `/reports-module/items`, not changed by this CR): pending/credit/cancel money shown ₹0; Veg Only filter returns nothing.

## Handover

"Impact Analysis v2 complete for CR-584 on `/reports-module/item-sales`. Code reality: NONE. **BACKEND BLOCKED**: `top-food sales-report` has no `food_for`/`food_id` and merges the same dish from two menus (live: a1 kop ₹100 + Premium ₹20 → one row ₹120). Conflict: sequential with CR-136/BUG-704/CR-138/CR-578 (CR-584 first). 2 files + tests. Owner decisions D-584-A..G. Backend brief drafted. Awaiting owner review → Gate 3 only after backend confirms."

---

## 10. Owner decisions recorded (2026-12-25)

| ID | Decision |
|---|---|
| D-584-A | **Option A — backend adds menu to `top-food sales-report`** (owner) |
| D-584-B | **"By Menu" tab + Menu column** (owner). No dropdown filter. |
| D-584-C | N/A (no filter). By Menu tab follows the same rules as By Category / By Station (all rows, accordion per menu, net total per menu). |
| D-584-D | Menu badge on rows inside By Category / By Station groups (recommended, not objected) |
| D-584-E | **Menu column shown once for everyone**, including users with a saved column choice (owner) |
| D-584-F | Lines with no menu show "Normal" (recommended, backend rule) |
| D-584-G | **Unique Items counts 2 for a dish in two menus** (owner) — equals row count, no special logic |

**Final scope (Gate 3 input):** `topFoodSalesService.js` (parse `food_for`/`food_id`), `ItemSalesLedgerMockup.jsx` (Menu column + default-visible one-time add, `byMenu` memo + By Menu tab + accordion, menu badge in Category/Station groups, "By Menu" export sheet, Menu column in export via column chooser), tests. ~50-70 lines.
**Gate 3 starts only after backend confirms the brief (Q1).** Brief status: READY TO SEND.

---

# v3 REFRESH (2026-12-25) — Backend delivered. **BACKEND BLOCK LIFTED.** Supersedes sections 2, 3 and the "Backend blocked?" row of v2; decisions in section 10 stand.

**Role:** PLANNING, stage = Impact Analysis (Gate 2) only. No plan, no code. Repo `xmas-26th-release` @ `92464e99`. Target unchanged: `/reports-module/item-sales` = `ItemSalesLedgerMockup.jsx`. Item Ledger (`/reports-module/items`) is NOT changed. Risk HIGH.
Evidence: `investigations/BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md`, `evidence/CR-584_PROBE2_2026_12_25/`, `evidence/XMAS_26TH_PROBE_2026_12_25/topfood_*.json`.

## A. Header results (v3)

| Check | Result |
|---|---|
| **Code Reality** | **NONE** (re-verified at HEAD: no `food_for` / `food_id` / `menu` in `ItemSalesLedgerMockup.jsx` or `topFoodSalesService.js`). Anchors in v2 section 4 re-checked: `COLUMNS` L63-77, `DEFAULT_VISIBLE` L79-84, `COL_STORAGE_KEY` L85, `TABS` L87-92, `visibleCols` init L127-135, `rowsWithPct` L199, `searchedRows` L208, `byCategory` L239, `byStation` L254, `kpis` L270, `columnTotals` L285, export L298+, `parseTopFoodSalesRow` L19-58. **Unchanged, still valid.** |
| **Backend** | **DELIVERED on preprod (verified 2026-12-25, read-only).** `POST /api/v1/vendoremployee/top-food%20sales-report` rows now carry `food_for` (string) and `food_id` (number). 284/284 rows (outlet Mantri, 2026-01-01..12-25) and 4/4 rows (outlet 69 "The Goan Kitchen") have both; none blank. Root `total_sales` equals the sum of rows on every range tested (706,175.23 and 520.00). |
| **Two-menu case PROVEN** | Outlet 69, 24 Dec (same on 1 Dec-25 Dec and 1 Jan-25 Dec): `premium food` Premium 3 / ₹300 (id 248359) · `a1` **kop** 1 / ₹100 (id 248367) · `korean gimchi` **kop** 1 / ₹100 (id 248360) · `a1` **Premium** 1 / ₹20 (id 248368). Total ₹520.00 unchanged. The two `a1` rows have **different `food_id`**: they are separate products per menu and are no longer merged. |
| **Conflict pre-check** | Same as v2: CR-136 (GATE_5B QA PASS, owner Gate 6 pending, owns both files), BUG-630 (merged), BUG-704 (merged L166), **CR-138** and **CR-578** (Gate 1, same page, must re-baseline after CR-584). CR-576 `utils/foodMenu.js` is import-only. No open edit conflict. |
| **Release dependency (new)** | The backend fix is verified on **preprod only**. **Confirm it is deployed to production before the frontend ships**, otherwise the By Menu tab and Menu column would show everything as "Normal". |

## B. What the live data changes in the analysis

1. **Row grouping is not by dish.** The same `food_id` appears in several rows: grouping is by food + menu + **complimentary flag** + **station** (+ price line). Mantri: 31 `food_id`s repeat (e.g. 138161 one paid row ₹23,270 and one complimentary row ₹0; 138153 one KDS row ₹7,335 and one BAR row ₹450; some rows are identical in qty/amount, e.g. CC 90). Consequences:
   - **Row identity:** `${foodItem}-${stationName}-${idx}` (L586) stays unique through `idx`; plan must keep an index in the key and add menu.
   - **"Unique Items" KPI (L275 = row count) is a row count, not a count of dishes.** Decision D-584-G ("counts 2 for a dish in two menus, equals row count, no special logic") still holds and needs no new code; the KPI label already misdescribes row counts today. Not changed.
2. **Menu comes per product.** The same dish name in two menus is two products with two `food_id`s, so no "Multiple" value can appear in this report (that exists only on order-level reports, CR-576).
3. **Custom menu names are lowercase as created** (`kop`). Reuse `utils/foodMenu.js` (`menuKey`, `buildMenuLabels`, `listMenus`, `menuBadgeCls`, `buildMenuTotals`): keeps `kop` exactly as created (only Normal/Party/Premium/Aggregator get a capital letter), orders Normal, Party, Premium, Aggregator first, then custom A-Z. **Adapter note:** these helpers read `row.food_for` (raw snake_case). `parseTopFoodSalesRow` returns camelCase, so the plan either keeps a `food_for` alias on the parsed row or maps at the call site. **No edit to `foodMenu.js`.**
4. **Quantities are raw numbers in the item's own unit.** Weighted items show gm or Kg without a unit (e.g. `જલેબી` 1000 = gm; a Kg item sold 0.125). `Qty Sold` totals (KPI, group totals, `columnTotals`) mix gm and Kg. **Existing behaviour, outside CR-584.** Recorded as side finding S2.
5. **Export format trap (L303):** `Qty Sold` is exported with format `'integer'`. A weighted quantity such as 0.125 Kg would export as 0 or 1. Existing behaviour; BUG-767 makes 3-decimal quantities normal, so this becomes visible. See OD-584-H.

## C. Scope (unchanged from section 10; code reality NONE)

| File | Change |
|---|---|
| `api/services/topFoodSalesService.js` `parseTopFoodSalesRow` L19-58 | add `foodFor` (`r.food_for`, blank → "Normal" per D-584-F) and `foodId`; keep search/'check in' filter |
| `pages/reports-module/ItemSalesLedgerMockup.jsx` | `COLUMNS` + `menu` column (text, sortable, after Station: plan decides position); `DEFAULT_VISIBLE` + `menu`; **one-time add for users with saved columns (D-584-E)**; `TABS` + "By Menu"; `byMenu` memo (copy of `byStation` L254-267, grouped with `foodMenu` helpers); accordion block (copy of L659-700); menu badge inside By Category / By Station rows (D-584-D); search matches menu text; export: Menu column via column chooser + "By Menu" sheet |
| `__tests__/api/services/topFoodSalesService.test.js` (exists) | extend: `food_for`/`food_id` parsed; blank → "Normal"; custom name kept as created |
| new/extended page test | By Menu grouping and totals; saved-column one-time add |

**WILL NOT touch:** `ItemSalesHybridMockup.jsx` (Item Ledger), `utils/foodMenu.js`, `insightsService.js`, `reportExporter.js`, `insightsCache.js`, `App.js`, backend.
Size: ~50-70 lines in 2 files + tests. Not a hotspot (R5) file. No money write, tax maths, print, auth.
**Plan note for D-584-E:** do not reset users' other saved column choices. Prefer a separate one-time flag key (for example `cr584.menuColAdded`) that adds `menu` once, over bumping `cr136.columnVisibility.v1` (which would reset everything). Plan decides.

## D. Live acceptance baseline for QA (read-only data, no writes)

| Outlet / range | Expected after CR-584 |
|---|---|
| Outlet 69, 24 Dec | By Menu: **Premium** 2 rows, qty 4, net ₹320 (premium food 300 + a1 20) · **kop** 2 rows, qty 2, net ₹200 (korean gimchi 100 + a1 100). All Items: 4 rows, `a1` appears twice with Menu kop / Premium. Total ₹520.00, "Unique Items" 4. `% of Total` sums to 100. Menu shows `kop` in lowercase |
| Outlet Mantri, 1 Jan-25 Dec | 284 rows less 3 "Check In" rows = 281 on screen; By Menu has one group "Normal"; totals unchanged versus today |
| Both | Excel has Menu column when visible and a "By Menu" sheet; user with an old saved column list still sees Menu once; all other columns, KPIs, % of Total, Complementary tab unchanged (BUG-630 Net/Total Sales values identical to today when everything is "Normal") |

## E. Downstream and risks (v3)

| # | Risk | Likelihood | Mitigation |
|---|---|---|---|
| R1 | ~~Backend cannot split rows~~ | **Closed** | delivered and verified |
| R2 | Totals shift because of backend grouping | Low | QA: root total = sum of rows, equals pre-change number (checked 706,175.23 / 520.00) |
| R3 | Saved column choices hide Menu | Certain | one-time add (D-584-E) |
| R4 | Backend fix not on production when the frontend ships | **Medium** | owner confirms production deploy before release; fallback: all rows "Normal" (harmless but misleading) |
| R5 | Same-file items (CR-136 Gate 6, CR-138, CR-578, BUG-704) | Certain | CR-584 first; others re-baseline |
| R6 | Wider table on tablet | Low | short badge; check at 1024 px (BUG-555 history) |
| R7 | Quantity format in export (integer) hides decimals | Medium once weighted items sell | OD-584-H |

## F. Owner decisions

Decisions D-584-A..G (section 10) **stand unchanged**; D-584-A is now delivered. New, minor:

| ID | Question | Recommendation |
|---|---|---|
| **OD-584-H** | Excel/PDF export prints `Qty Sold` as integer (L303). Allow decimals (up to 3) so weighted items such as 0.125 Kg export correctly? One-line change inside this CR's file | **Yes** (small scope addition, owner approval needed because it is outside the original CR text) |
| **OD-584-I** | `Qty Sold` mixes gm and Kg across items and in totals. Leave as is for now (unit column / unit-aware totals would be a separate CR, related to CR-582)? | **Leave as is** |
| **OD-584-J** | Confirm the backend change is live on production before release (not only preprod)? | **Yes, owner/backend to confirm** |

## G. Side findings (not registered, owner decides)

- **S1:** first-open preset highlight mismatch (`activePreset` starts `'7D'`, L107) on Item Sales and Payments (unchanged from v2).
- **S2:** unit-less, unit-mixed quantity on Item Sales for weighted items (item B.4).
- **S3:** the page's "Unique Items" label counts rows, not dishes (item B.1).

## H. Handover (v3)

"Impact Analysis v3 complete for CR-584 on `/reports-module/item-sales`. Code reality: NONE. Backend delivered and verified on preprod: `food_for` + `food_id` on every row; two-menu case proven (outlet 69, 24 Dec: 4 rows, a1 kop ₹100 and a1 Premium ₹20 separate, total ₹520). **Blocker lifted.** Scope unchanged: 2 files + tests, ~50-70 lines, risk HIGH, not a hotspot. New: row grouping is food+menu+complimentary+station (row identity and Unique Items stay row-based); `foodMenu.js` helper needs `food_for` alias; export `Qty Sold` is integer-formatted (OD-584-H); confirm production backend deploy (OD-584-J). Next: owner answers OD-584-H/I/J, then Gate 3 (Implementation Plan). Stay in Gate 2."

---

## I. Owner decisions recorded (2026-12-25, after v3)

| ID | Decision |
|---|---|
| **OD-584-H** | **YES.** Excel/PDF export keeps decimals (up to 3) in `Qty Sold`. Small scope addition in `ItemSalesLedgerMockup.jsx` (export format at L303). |
| **OD-584-I** | **YES.** Leave mixed gm/Kg `Qty Sold` totals as they are (unit-aware totals = separate CR). |
| **OD-584-J** | **YES.** Backend change must be confirmed live on production before the frontend release (release dependency, owner/backend to confirm). |

All open CR-584 questions are closed. Gate 2 stays COMPLETE. Next: Gate 3 (Implementation Plan), only when the owner asks. No code changed.
