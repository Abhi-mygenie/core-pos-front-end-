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
