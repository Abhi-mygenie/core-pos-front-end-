# CR-584 — Item Ledger: Menu filter + Menu column + two-menu row identity: Impact Analysis (Gate 2)

**Role:** PLANNING, stage = Impact Analysis only (no implementation plan, no code).
**Date:** 2026-12-25 | **Repo HEAD at analysis:** `9f6196f1` (branch `20261223_142729`)
**Item:** CR-584 | P1 | Risk HIGH (report, API contract) | Assignee Abhishek | Sprint `dec_sprint` | Client ALL | **IN RELEASE**
**Intake:** `change_requests/DEC_SPRINT_REPORTS_INTAKE_2026-12-24.md` | Evidence: `evidence/CR-584/`, `evidence/BUG-PAYMENTS-DAILY/reply_check/items_*.json`
**Owner scope (2026-12-24):** Menu **filter and column** (table and downloads). Two-menu row fix is inside this CR.
**Page:** `/reports-module/items` → `ItemSalesHybridMockup.jsx` (App.js L173; also `items-hybrid`, L174/L239). `ItemSalesLedgerMockup.jsx` (route `item-sales`, CR-136) is a different page and is **not** in scope.

## 0. Header results

| Check | Result |
|---|---|
| **Code Reality** | **NONE** for filter/column. `grep "CR-584\|food_for\|foodFor"` in `ItemSalesHybridMockup.jsx` and `transformItemRows` → no hits. Menu helpers already exist in `utils/foodMenu.js` (CR-576) and can be **reused read-only**. |
| **Conflict Pre-Check** | `ItemSalesHybridMockup.jsx`: last modifiers CR-011 FE-fixes (2026-06-17), CR-049, CR-042/044 — all closed. `insightsService.js`: last BUG-674 B2a (2026-11-16, closed/QA pass). **Open items on the same files:** (a) **CR-578** (GATE_1_INTAKE, item-wise report qty + role-based price) names `ItemSalesHybridMockup.jsx` as a likely target → **CONFLICT (future)**: CR-584 goes **first**; CR-578 must re-baseline at its Gate 2. (b) BUG-696 / BUG-709 (GATE_2) touch `insightsService.js` dashboard/audit functions only, not `transformItemRows` → parallel-safe. (c) `utils/foodMenu.js` belongs to **CR-576** (awaiting Gate 6) → CR-584 only imports it, no edit → parallel-safe. |
| **R11 probe** | Done 2026-12-24 on preprod: `items_2026-12-17_2026-12-24.json`, `items_2026-11-01_2026-12-24.json`. 25 rows; `food_for` on every row: Normal 23, Premium 1, `kop` 1 (custom name as created). `meta.product_count` = 25. **No product appears under two menus** in any probed range → duplicate-row path is **not testable live**. |
| **Backend blocked?** | **No.** `food_for` and one-row-per-product-and-menu delivered and verified. |
| **Risk** | HIGH (report + changes row identity used by 6 consumers). Not an R5 hotspot; no money/tax/print/auth. |

## 1. Data flow (API → transform → component → UI)

```
POST /api/v2/vendoremployee/report/insights-items {from_date, to_date}
  → insightsService.fetchInsightsItems (cached; returns resp.data.data = {meta, items})
  → ItemSalesHybridMockup useReportFetch (L187-195): transformItemRows(raw.items)   ← drops food_for (insightsService.js L748-796)
  → apiRows useMemo (L262-288): id = r.productId (food_id)                          ← identity = food_id only
  → filteredData (L404-511) → lensFilteredData (L534) → table (L1789-1890), summary (L624), tabCounts (L513)
  → Phase-3 tabs from apiRows: variations (L312), addons (L327), comp_detail (L346), by_station (L355)
  → buildExportPayload (L677-830): uses apiRows (NOT filtered)
  → ItemDrillSheet (L1895) receives selectedRow
```
Backend row (sample): `{food_id: 248359, name, category_id, category_name, station: "KDS", food_for: "Premium", sold:{...}, cancelled, complementary, pending, credit, variations, addons, ...}`. Old lines without a menu come back as `"Normal"`.

## 2. Affected files / lines

| File | Lines | What is affected |
|---|---|---|
| `api/services/insightsService.js` | L748-796 `transformItemRows` | Must carry `food_for` (e.g. `foodFor: i.food_for`). |
| `pages/reports-module/ItemSalesHybridMockup.jsx` | L263-288 apiRows (backend branch) | Add menu field; make row `id` composite `food_id + food_for`; keep `food_id` separately. |
| same | L130-132 filter state | New `menuFilter` state. |
| same | L407-414 / L496-500 | Apply menu filter in both filter paths (All Items buckets + other tabs). |
| same | L531-532 options | Menu options list (reuse `listMenus` from `utils/foodMenu.js`). |
| same | L1161-1189 filter bar | New Menu `<select>` beside Station / Category / Type (`data-testid` needed). |
| same | L1204-… filter chips | Menu chip + clear. |
| same | L1789-1806 header, L1851-1877 rows | Menu column; row key `${id}_${bucket}` already composite → becomes unique once id is composite. Selection highlight L1855 uses `row.id` → fixed by composite id. |
| same | L734-743 export columns, L763-804 group sheets | Menu column on item sheets; optional "By Menu" sheet (D-584-4). |
| same | L301-309 driftByFood, L318/L334 Set of ids | Use the right key (see section 4). |
| **New** `__tests__/…/itemLedgerMenu.cr584.test.js` | — | Mocked two-menu product test (live data has none). |

**Will NOT touch:** `utils/foodMenu.js` (CR-576 owns it; import only), `ItemSalesLedgerMockup.jsx`, `KotVarianceMockup.jsx`, `ItemDrillSheet.jsx`, `reportExporter.js`, `insightsCache.js`, backend.
Estimated size: ~40-70 lines across 2 files + 1 test file.

## 3. Row identity — the two-menu problem (confirmed in code)

When a product is sold under two menus the backend now returns **two rows with the same `food_id`**. Today:

| Place | Line | Today (id = food_id) | Effect with 2 rows |
|---|---|---|---|
| React row key (non-All-Items tabs) | L1851 | `row.id` | **Duplicate key** → React warning, possible wrong row reuse on sort/filter. |
| React row key (All Items) | L1851 | `${row.id}_${row._bucket}` | Duplicate when both menus are in the same bucket. |
| Row highlight | L1855 | `selectedRow?.id === row.id` | Clicking one row highlights **both**. |
| Drill sheet | L1895 | `item={selectedRow}` | Shows the clicked row only → OK (no lookup by id). |
| `driftByFood` | L301-309 | `m[r.id] = …` | Audit-only data (backend rows have empty `driftLines`) → no effect on main tabs. |
| Variations / Addons "Items" count | L318, L334 | `Set(r.id)` | Same product counted **once** today; with composite id → **twice** (D-584-5). |
| Station tab "Items" (L360), Export group sheets "Items" (L769), KPI "Items" (L812), filter-bar "N ITEMS" (L625), tabCounts (L513-529) | — | count rows | Count **product+menu rows**, not products (D-584-5). |
| Audit flags lookup | L614-617 | `f.foodId === r.id` | Audit tab rows come from the separate raw-order path (L234-259, `id: r.foodId`) — **not affected** if the audit branch keeps its own id. Main-tab grouping at L604-622 skips audit for these tabs. |

## 4. Audit tab (separate data path)

- The Audit tab (env-gated, `SHOW_AUDIT_TAB`, preprod only) loads raw orders via `getItemSalesAggregated` (L207) and builds its own rows (L234-259). Those rows have **no `food_for`** today.
- If the Menu filter stays active when the user opens Audit, rows with no menu would be hidden or all shown depending on the rule (`matchesMenuFilter` keeps blanks). Decision D-584-3.

## 5. Downstream consumers

| Consumer | Effect |
|---|---|
| Item Ledger table + summary strip + tab counts | New column/filter; counts depend on D-584-5. |
| Phase-3 tabs (Variations, Addons, Comp Detail, By Station) | Today **no** filter (station/category/type) applies to them. Menu filter would follow the same rule unless owner decides otherwise (D-584-2). |
| Excel / PDF export | Today exports **ignore all filters** (use `apiRows`). Menu column added; whether the menu filter applies to exports → D-584-4. |
| `KotVarianceMockup.jsx` | Reads `insights-items` and groups by station; two rows per product are summed → totals unchanged. **No change.** Will verify in QA regression. |
| Shared insights cache | Same cache key; transform change only adds a field → other consumers unaffected. |
| `ItemDrillSheet.jsx` | Receives the row object; extra field harmless. |

## 6. Risks

| # | Risk | Likelihood | Mitigation (Gate 3) |
|---|---|---|---|
| R1 | Composite id breaks something that expects a numeric food id | Low (no id-based API calls from this page) | Keep `productId` field; grep all `r.id`/`row.id` uses (listed in section 3). |
| R2 | Duplicate-menu path untested live | High (no data) | Mocked unit test + ask owner to sell one product under 2 menus on preprod before QA (D-584-6). |
| R3 | Menu value case/spelling ("normal" vs "Normal", custom names) | Medium (seen in CR-576) | Reuse `menuKey`/`buildMenuLabels`/`listMenus` from `utils/foodMenu.js`. |
| R4 | CR-578 later edits the same page | Certain (future) | Order: CR-584 first; CR-578 re-baselines. |
| R5 | Counts change meaning (rows vs products) | Medium | Owner decision D-584-5 before Gate 3. |
| R6 | Wider table (one more column) on tablet (BUG-555 history) | Low | Short column, badge style; check at 1024px. |

## 7. Side finding (not in scope, not registered)

- **Type filter (Veg/Non-Veg) does not work on this page:** backend rows are mapped with `isVeg: false` (L268), so "Veg Only" always shows nothing and every row shows a red dot / "Non-Veg" in exports. `insights-items` rows have no veg field. Owner may want this registered separately (needs backend field). Not part of CR-584.

## 8. Owner decisions needed (do not guess — R3)

| ID | Question | Recommended |
|---|---|---|
| **D-584-1** | Menu filter style: dropdown like Station/Category ("All Menus" default), placed after Type? | Yes, dropdown, default "All Menus", same style as the other three. |
| **D-584-2** | Should the Menu filter also apply to Variations / Addons / Comp Detail / By Station tabs? (Station/Category/Type do not apply there today.) | Same as today's filters: main tabs only. |
| **D-584-3** | Audit tab: hide/ignore the Menu filter there? | Ignore on Audit (its data has no menu); show a small "Menu filter not applied" note. |
| **D-584-4** | Downloads: add Menu column to item sheets — yes (owner said). Should the Menu filter also limit the download, and add a "By Menu" summary sheet? (Today no filter limits downloads.) | Menu column + "By Menu" sheet; keep downloads unfiltered (consistent with today). |
| **D-584-5** | When one product sold in 2 menus: "Items" counts (strip, tabs, Variations/Addons, KPI) count it as **1 product** or **2 rows**? | Rows on the table (each row is a line); Variations/Addons "Items" = distinct products. |
| **D-584-6** | Can someone sell one product under two menus on preprod before QA, so the duplicate path is tested live? | Yes, one test order each in Normal and Premium for the same product. |
| **D-584-7** | Menu column position in the table: after Station? | After Station. |
| **D-584-8** | Should the Menu filter be remembered when leaving and coming back (dates are remembered via BUG-704; Station/Category/Type are **not**)? | No (same as the other filters). |

## 9. Test coverage plan (seed for Gate 3 Verification Matrix)

- Unit (new, mocked): `transformItemRows` keeps `food_for`; two rows same `food_id` different menu → two distinct ids, unique keys; menu filter keeps only that menu; option list order Normal, Party, Premium, Aggregator, then custom A-Z; case variants merge.
- Live (preprod, 1 Nov-24 Dec): Menu options = Normal, Premium, kop; "Premium" shows only "premium food"; Menu column on table and Excel; totals with "All Menus" unchanged vs before.
- Regression: KOT Variance page station totals unchanged; Item Ledger existing filters/tabs/exports unchanged; no React duplicate-key warnings in console.

## Handover

"Impact Analysis complete for CR-584. Code reality: NONE (helpers reusable from CR-576). Conflict: future conflict with CR-578 on ItemSalesHybridMockup.jsx (CR-584 first); foodMenu.js import-only. 2 files + 1 test, ~40-70 lines. Owner decisions needed: D-584-1..8. Awaiting owner review → Gate 3."

---

## 10. Owner decisions recorded (2026-12-25) + new live evidence

**Live probe 2026-12-25** (preprod, owner-supplied account for outlet "TH"; password not recorded). Order **#000353** (24 Dec, ₹320, 4 items, cash) shows `food_for: "Multiple"` in Orders (Beta). `insights-items` for 24-25 Dec: 4 rows, `product_count` 4:

| food_id | name | food_for | sold qty |
|---|---|---|---|
| 248359 | premium food | Premium | 3 |
| 248367 | a1 | kop | 1 |
| 248360 | korean gimchi | kop | 1 |
| 248368 | a1 | Premium | 1 |

**Finding:** the same dish ("a1") in two menus is **two products with different `food_id`s** (each menu holds its own copy). **No duplicate `food_id` exists** in the data. This confirms the owner's statement "the food id will be different". Evidence: `evidence/CR-584/probe_2026-12-25/`.

**Effect on this analysis:**
- Section 3 (row identity): the duplicate-key / double-highlight problem **does not happen with real data**. Risk R2 drops from HIGH to LOW. The backend contract still says "key by `food_id + food_for`", so Gate 3 keeps a **composite row id as a cheap safeguard** (no behaviour change when ids differ). No other identity work.
- Two rows named "a1" will show; the new Menu column tells them apart. This is the main user value of the column.

| ID | Decision |
|---|---|
| D-584-1 | Dropdown "All Menus", same style, after Type (recommended, not objected) |
| D-584-2 | **Main tabs only**, like Station/Category/Type (owner) |
| D-584-3 | Audit tab ignores the Menu filter (recommended) |
| D-584-4 | **"Most basic and understandable" (owner)** → **Menu column only** on the item sheets; downloads stay unfiltered as today; **no** "By Menu" sheet |
| D-584-5 | **Food id is different per menu (owner, confirmed by probe)** → each row is one product; existing counts stay as they are; no count change |
| D-584-6 | Test data exists: order #000353 / product "a1" in kop + Premium (owner) |
| D-584-7 | Menu column after Station (recommended) |
| D-584-8 | Filter not remembered, like the other filters (recommended) |

**Revised scope for Gate 3:** `insightsService.js` (`transformItemRows` + `foodFor`), `ItemSalesHybridMockup.jsx` (filter state/options/select/chip, Menu column in table, Menu column in export item sheets, composite id safeguard), 1 unit test. Estimated ~30-50 lines.

---

## 11. Live-data Impact Analysis (2026-12-25, preprod, outlet "TH", owner account; password not recorded)

Evidence: `evidence/IA_LIVE_2026-12-25/` (6 `insights-items` ranges + Orders (Beta) 1-25 Dec), UI screenshot `ui/item_ledger_7d_two_a1_rows.png`.

### 11.1 Live UI today (Item Ledger, 7D = 19-25 Dec)
Filters shown: **All Stations / All Categories / All Types** (no Menu). Table columns: Item, Category, Station, Qty, … (no Menu).
```
SOLD · 4 ITEMS
premium food   po  KDS  3  ₹300.00
korean gimchi  po  KDS  1  ₹100.00
a1             po  KDS  1  ₹100.00   ← kop menu   (food_id 248367)
a1             po  KDS  1  ₹20.00    ← Premium menu (food_id 248368)
PENDING BILLING · 11 ITEMS ...
```
**The two "a1" rows cannot be told apart on screen** — this is the user-visible problem CR-584 solves. Different food_ids → no duplicate React keys, separate highlight (section 10 confirmed in the UI).

### 11.2 API check (HTTP 200 all ranges)
| Range | rows | `product_count` | `food_for` values | missing `food_for` | duplicate `food_id` | same name in >1 menu |
|---|---|---|---|---|---|---|
| 25 Dec | 0 | 0 | — | 0 | none | none |
| 24 Dec | 4 | 4 | Premium 2, kop 2 | 0 | none | a1 (kop, Premium) |
| 18-25 Dec | 13 | 13 | Normal, Premium, kop | 0 | none | a1 |
| 27 Oct-25 Dec | 27 | 27 | Normal 23, Premium 2, kop 2 | 0 | none | a1 |

- `rows == product_count` on every range → one row per food_id; counts stay meaningful (D-584-5 confirmed).
- Menu values seen: `Normal`, `Premium`, custom `kop` (lower-case as created). Expected dropdown order with `listMenus`: Normal, Premium, then kop.
- Per-menu buckets are present on Normal rows (pending/cancelled/credit only) → filter must work across all buckets (sold, pending, credit, cancelled, comp), not only sold.

### 11.3 Live expected result after the fix (QA baseline)
| Menu filter | Range | Expected Sold rows |
|---|---|---|
| All Menus | 24 Dec | 4 rows, ₹520.00 (unchanged) |
| Premium | 24 Dec | premium food 3 / ₹300, a1 1 / ₹20 → ₹320.00 |
| kop | 24 Dec | korean gimchi 1 / ₹100, a1 1 / ₹100 → ₹200.00 |
| Normal | 27 Oct-25 Dec | 0 sold; pending/cancelled/credit rows only |
Sum over menus = ₹520.00 = Payments total for 24 Dec.

### 11.4 Cross-report note for owner (no action, expected behaviour)
Orders (Beta) 24 Dec by menu: Premium ₹200 (#000351, #000352) + **Multiple ₹320** (#000353). Item Ledger by menu: Premium ₹320 + kop ₹200. Both total ₹520, but **per-menu numbers differ** because Orders (Beta) puts a mixed order under "Multiple" while Item Ledger splits it per line. This is correct by design; Definitions text may mention it (Gate 3 to decide wording only if owner wants).

### 11.5 Side findings from live data (not in scope, not registered)
1. **Item Ledger shows ₹0 for pending, credit, cancelled and complimentary money.** `apiRows` (L271-280) hard-codes those revenues to 0 ("per-bucket breakdowns not available yet", CR-049), but the backend now sends them: 7D `total_pending_revenue` ₹10,020.62 (UI shows "PENDING ₹0.00 · 4029 qty"); 60 days `total_cancelled_revenue` ₹8,922 (UI "₹0.00 loss"), `total_credit_revenue` ₹3,508. Also makes "AVG ₹0.13" wrong. Same page as CR-584 → if registered, plan **after** CR-584 or merge by owner decision.
2. **Veg Only filter** returns 0 rows live (confirmed; `isVeg: false` L268).

**Impact Analysis result with live data: scope unchanged (2 files + 1 test, ~30-50 lines). Need confirmed live. Ready for Gate 3.**
