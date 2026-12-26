# Implementation Plan — CR-584
## Item Sales (`/reports-module/item-sales`): Menu column + "By Menu" tab

**Date:** 2026-12-26 · **Planning agent:** ALPHA v0.7 Role 2, stage = **Gate 3 (Implementation Plan) only. No code written.**
**Status:** PLAN READY, **awaiting Gate 4 GO** · **Risk:** HIGH (report page, 14-column table, exports) · **Priority:** P1 · **Sprint:** `dec_sprint`, **in the xmas release** · **Client:** ALL · **Assignee:** Abhishek
**Repo:** `xmas-26th-release` @ `28651478`
**Inputs:** `impact/CR-584_IMPACT_ANALYSIS.md` (Gate 2 v3 COMPLETE + section I owner decisions D-584-A..G, OD-584-H/I/J), `investigations/BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md`, evidence `evidence/CR-584_PROBE2_2026_12_25/`, `evidence/XMAS_26TH_PROBE_2026_12_25/topfood_*.json`.

---

## 0. Plan-freshness check (re-verified today at HEAD `28651478`)

| Anchor | Verified |
|---|---|
| `src/pages/reports-module/ItemSalesLedgerMockup.jsx` | **717 lines.** `COLUMNS` L63-77 (13 entries), `DEFAULT_VISIBLE` L79-84, `COL_STORAGE_KEY` L85, `TABS` L87-92, `visibleCols` init L127-133 + persist L134-136, `resetCols` L143, `rowsWithPct` L199-205, `searchedRows` L208-219, `sortedRows` L222-232, `byCategory` L239-252, `byStation` L254-267, `kpis` L270-282, `columnTotals` L285-293, `visibleColList` L295, `buildExportPayload` L298-332 (qty format `'integer'` at L303, sheets L326-330), `cellVal` L344-360, tab counts L495-500, flat row key L586, By Category accordion L616-660, By Station accordion L663-707 |
| `src/api/services/topFoodSalesService.js` | **101 lines.** `parseTopFoodSalesRow` L19-58, `getTopFoodSalesForRange` L70-100, 'check in' filter L90 |
| `src/utils/foodMenu.js` (CR-576) | exports `menuKey`, `buildMenuLabels`, `listMenus`, `matchesMenuFilter`, `buildMenuTotals`, `menuBadgeCls`. Helpers read **`row.food_for`** (raw snake_case) |
| `src/utils/reportExporter.js` | formats `text \| inr \| integer \| decimal \| date \| percent`: `formatForPDF` L97-108, `cellTypeFor` L226-240, `cellValueFor` L242-261, `styleIdFor` L263-274, styles L386-390. **`decimal` = 2 dp** (0.125 → 0.13) |
| Code reality | **NONE** — 0 hits for `food_for` / `foodFor` / `menu` / `CR-584` in both target files |
| Tests | `__tests__/api/services/topFoodSalesService.test.js` (59 lines, BUG-630 fixtures) exists. **No page test** for this page (`__tests__/pages/` has only `DashboardPage.bug452.test.jsx`) |

**Implementation Step 0 must re-verify every line number above before editing.**

## 1. Decisions this plan implements (frozen at Gate 2)

| ID | Rule |
|---|---|
| D-584-A | Backend Option A delivered: rows carry `food_for` + `food_id`. FE only reads them |
| D-584-B | **"By Menu" tab + Menu column.** No dropdown filter anywhere on this page |
| D-584-C | N/A (no filter) — By Menu behaves exactly like By Category / By Station |
| D-584-D | Menu badge on each row inside By Category and By Station groups |
| D-584-E | Menu column visible for everyone **once**, including users with a saved column choice, **without resetting their other choices** |
| D-584-F | Row with blank `food_for` displays **"Normal"** |
| D-584-G | "Unique Items" KPI stays a row count (a dish in two menus counts 2). **No code change** |
| OD-584-H | Export keeps decimals (up to 3) in `Qty Sold` → see **PD-584-1** |
| OD-584-I | Mixed gm/Kg quantity totals stay as they are. No change |
| OD-584-J | Release dependency: backend must be live on production before this ships (owner/backend confirm) |

### New plan decisions (need the owner's nod at Gate 4)

| ID | Decision | Why |
|---|---|---|
| **PD-584-1** | To honour OD-584-H the plan adds **one new export format `qty3`** (3-decimal, trailing zeros trimmed in PDF, numeric in Excel) to `utils/reportExporter.js` — 5 additive switch/style lines, **no existing format changed**. The Gate 2 scope said "WILL NOT touch `reportExporter.js`", so this is a **declared scope addition**. Alternative if refused: export Qty as pre-formatted text (loses Excel numeric type) or accept 2 dp (0.125 → 0.13, which defeats BUG-767) | shared file, additive only |
| **PD-584-2** | Menu column sits **after Station** (position 5 of 14), matching the Station/Category reading order | table width (R6) |
| **PD-584-3** | One-time Menu add uses a **separate flag key** `cr584.menuColAdded.v1`; `cr136.columnVisibility.v1` is **not** renamed or reset (R8: never rename localStorage keys) | D-584-E without losing user choices |
| **PD-584-4** | Grouping and the one-time-add rule are implemented as **2 small exported pure helpers inside the page file** so they can be unit-tested without rendering the 717-line page | automated coverage |

## 2. Scope lock

**Files WILL change**
1. `frontend/src/api/services/topFoodSalesService.js` — `parseTopFoodSalesRow` only (+2 fields, +1 alias)
2. `frontend/src/pages/reports-module/ItemSalesLedgerMockup.jsx` — column, tab, memo, accordion, badges, search, export
3. `frontend/src/utils/reportExporter.js` — **additive `qty3` format only** (PD-584-1; drop this file if PD-584-1 is refused)
4. `frontend/src/__tests__/api/services/topFoodSalesService.test.js` — extend (do not rewrite the BUG-630 cases)
5. **NEW** `frontend/src/__tests__/pages/itemSalesMenu.cr584.test.js` — the 2 pure helpers + export payload shape
6. Docs/registry on completion (section 6)

**Files will NOT touch:** `ItemSalesHybridMockup.jsx` (Item Ledger `/reports-module/items`), `utils/foodMenu.js`, `insightsService.js`, `insightsCache.js`, `InsightsCacheContext.jsx`, `App.js`, `Sidebar.jsx`, any transform, any other report page, backend. No R5 hotspot file.
**Size:** ~70-90 lines across 3 source files + ~120 lines of tests.

## 3. Exact edits

Marker `// CR-584` on every new/edited block.

### E1 — `topFoodSalesService.js`, inside `parseTopFoodSalesRow` return (after L40 `categoryName`)
```js
    foodFor:         (r.food_for || '').trim() || 'Normal',   // CR-584 D-584-F: blank → Normal
    food_for:        (r.food_for || '').trim() || 'Normal',   // CR-584: raw-key alias so utils/foodMenu.js helpers work on parsed rows
    foodId:          r.food_id ?? null,                       // CR-584: product id (differs per menu)
```
Nothing else in the file changes: the 'check in' filter (L90), cache key and `grandTotal` stay as they are.

### E2 — `ItemSalesLedgerMockup.jsx` imports (after L24)
```js
import { menuKey, buildMenuLabels, menuBadgeCls } from '../../utils/foodMenu'; // CR-584
```

### E3 — `COLUMNS` (L63-77): insert after the `stationName` entry (L67) — PD-584-2
```js
  { key: 'foodFor',       label: 'Menu',       align: 'left',   sortable: true,  numericExport: false }, // CR-584
```
`COLUMNS` becomes 14 entries. The column chooser (L434-440), header (L552), totals row (L570) and `cellVal` all iterate `COLUMNS`/`visibleColList`, so they pick it up with no further edit.

### E4 — `DEFAULT_VISIBLE` (L79-84): add `'foodFor',` after `'stationName',` · keep `COL_STORAGE_KEY` unchanged (R8)

### E5 — one-time add for saved column choices (D-584-E / PD-584-3): replace the initialiser body at L127-133
```js
  const [visibleCols, setVisibleCols] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(COL_STORAGE_KEY) || 'null');
      if (Array.isArray(stored) && stored.length > 0) {
        const added = localStorage.getItem(MENU_COL_FLAG_KEY) === '1';           // CR-584
        const next = addMenuColOnce(stored, added);                              // CR-584
        if (!added) { try { localStorage.setItem(MENU_COL_FLAG_KEY, '1'); } catch (_) {} }
        return new Set(next);
      }
    } catch (_) {}
    return new Set(DEFAULT_VISIBLE);
  });
```
with, next to `COL_STORAGE_KEY` (L85):
```js
const MENU_COL_FLAG_KEY = 'cr584.menuColAdded.v1'; // CR-584 PD-584-3: adds 'foodFor' once; never resets the user's other columns
```
and the pure helper (module scope, exported for tests — PD-584-4):
```js
// CR-584: add the Menu column once to an existing saved column list; a user who later hides it keeps it hidden
export const addMenuColOnce = (stored, alreadyAdded) =>
  (alreadyAdded || stored.includes('foodFor')) ? stored : [...stored, 'foodFor'];
```
A fresh user (no stored list) gets `DEFAULT_VISIBLE`, which already contains `foodFor` (E4). `resetCols` (L143) is unchanged.

### E6 — `TABS` (L87-92): insert after `byStation`
```js
  { id: 'byMenu',        label: 'By Menu'      }, // CR-584 D-584-B
```

### E7 — `byMenu` memo, after `byStation` (after L267) — uses the pure helper (PD-584-4)
```js
// CR-584: group rows by menu; labels/order from utils/foodMenu.js (custom names keep their own spelling, e.g. 'kop')
export const groupRowsByMenu = (rows) => {
  const labels = buildMenuLabels(rows);                      // reads row.food_for (alias from E1)
  const map = {};
  (rows || []).forEach((r) => {
    const key = menuKey(r.foodFor) || 'normal';
    if (!map[key]) map[key] = [];
    map[key].push(r);
  });
  return Object.entries(map)
    .map(([key, items]) => ({
      name: labels.get(key) || 'Normal',
      key,
      items,
      totalNet: items.reduce((s, i) => s + i.netSales, 0),
      totalQty: items.reduce((s, i) => s + i.totalQuantity, 0),
    }))
    .sort((a, b) => b.totalNet - a.totalNet);
};
```
and in the component: `const byMenu = useMemo(() => groupRowsByMenu(rowsWithPct), [rowsWithPct]);`
*(Groups are sorted by net sales like By Category / By Station; `foodMenu.js` supplies the label spelling, not the order, because this page orders groups by money.)*

### E8 — tab count (L495-500): add `: t.id === 'byMenu' ? byMenu.length`

### E9 — search (L214-218): add `|| r.foodFor.toLowerCase().includes(q)` so "premium" / "kop" find rows

### E10 — flat row key (L586): `key={`${row.foodItem}-${row.foodFor}-${row.stationName}-${idx}`}` (identity already unique via `idx`; menu added for stability — IA B.1)

### E11 — `cellVal` (L344-360): render the menu as a badge, next to the `stationName` case (L346)
```js
    if (col.key === 'foodFor') return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${menuBadgeCls(row.foodFor)}`}>{row.foodFor || 'Normal'}</span>; // CR-584
```

### E12 — menu badge inside By Category and By Station rows (D-584-D)
- By Category row (L639-644): insert after the food-item `<td>` (L639) a `<td className="px-3 py-2">` with the same badge span as E11.
- By Station row (L686-691): insert after the food-item `<td>` (L686) the same badge cell.
Both group tables are plain `<td>` lists with no `<colgroup>`, so one extra cell per row is safe. Headers do not exist in these accordions.

### E13 — "By Menu" accordion block, after the By Station block (after L707)
A copy of the By Station block (L663-707) with: `activeTab === 'byMenu'`, container `data-testid="item-sales-menu-accordion"`, accordion id prefix `mn-${group.name}`, row `data-testid={`menu-row-${group.name.replace(/\s+/g,'-')}`}`, group pill class `menuBadgeCls(group.name)`, and the per-row cells of the By Station variant (food item · category · qty · gross · discount · net). Empty state copy identical to By Station.

### E14 — export (L298-332)
1. Qty format (L303) — PD-584-1: `format: c.numericExport ? 'inr' : c.key === 'totalQuantity' ? 'qty3' : 'text',`
2. Add a 4th sheet after "By Station" (L329): `{ name: 'By Menu', columns: exportCols, rows: flattenGroups(byMenu), totals: makeTotals(rowsWithPct) },`
3. The Menu column itself needs no export code: `exportCols` is built from `visibleColList`, so it appears exactly when the user has it visible (owner-confirmed behaviour of this page).
KPIs (L318-325) are unchanged (D-584-G).

### E15 — `utils/reportExporter.js`: new `qty3` format (PD-584-1 — additive only)
```js
// CR-584: quantity with up to 3 decimals (weighted items: 0.125 Kg must not print as 0 or 0.13)
formatForPDF  (L99 switch):  case 'qty3': return Number(value).toLocaleString('en-IN', { maximumFractionDigits: 3 });
cellTypeFor   (L228 switch): case 'qty3': (added to the Number group)
cellValueFor  (L244 switch): case 'qty3': return String(Number(value));
styleIdFor    (L265 switch): case 'qty3': return 'sQty3';
styles        (after L388):  <Style ss:ID="sQty3"><NumberFormat ss:Format="#,##0.###"/><Font ss:FontName="Consolas" ss:Size="10" ss:Color="#333333"/><Alignment ss:Horizontal="Right"/></Style>
```
No existing case is modified, so every other report keeps its current output. Header comment L95 updated with the new name.

### Not edited (explicit)
`kpis` (L270-282) and the export KPI list — "Unique Items" stays a row count (D-584-G). `columnTotals` (L285-293) — Qty total keeps today's meaning (OD-584-I). `getTopFoodSalesForRange`, the cache key and the 'check in' filter.

## 4. Execution sequence (Implementation agent)

1. Step 0 entry verification (section 0 anchors + `grep -n "food_for\|foodFor" ` = 0 hits).
2. **E1** service → extend `topFoodSalesService.test.js` (T1-T3) → run `cd frontend && CI=true yarn test topFoodSalesService --watchAll=false`.
3. **E15** exporter (only if PD-584-1 is approved at Gate 4) → T10-T11.
4. **E2-E7** column, flag, tab, memo + new test file (T4-T9) → run.
5. **E8-E14** UI (counts, search, key, badges, By Menu accordion, export sheet).
6. Compile check (webpack: 0 new warnings) + full `yarn test src/__tests__/api/services src/__tests__/pages --watchAll=false`.
7. Browser self-check on preprod, outlet 69, 24 Dec: 4 rows, `a1` twice with Menu `kop` / `Premium`, total ₹520.00; 1 screenshot of All Items and 1 of By Menu; check at **1024 px** width (R6/BUG-555).
8. Registry checklist (section 6) → QA handover with section 5.

## 5. Verification Matrix

| # | Edit | Check | How | Auto? |
|---|---|---|---|:---:|
| T1 | E1 | `food_for: 'kop'` → `foodFor === 'kop'` and `food_for === 'kop'` (alias), `foodId` kept | jest | YES |
| T2 | E1 | missing / blank / whitespace `food_for` → `'Normal'` (D-584-F) | jest | YES |
| T3 | E1 | BUG-630 fixtures still pass unchanged (netSales, totalSales, tax) | jest (existing cases) | YES |
| T4 | E7 | `groupRowsByMenu` on the live outlet-69 shape → 2 groups: Premium (2 rows, qty 4, net 320) and kop (2 rows, qty 2, net 200), sorted by net desc | jest | YES |
| T5 | E7 | custom menu name keeps its own spelling (`kop`, not `Kop`); `normal`/`premium` get a capital letter | jest | YES |
| T6 | E7 | rows with blank menu land in one "Normal" group; group totals sum to the grand total | jest | YES |
| T7 | E5 | `addMenuColOnce(['rank','foodItem'], false)` → adds `foodFor`; `(…, true)` → unchanged; already present → unchanged (no duplicate) | jest | YES |
| T8 | E5 | a saved list keeps **all** its other keys (nothing reset) | jest | YES |
| T9 | E14 | export payload: 4 sheets (All Items, By Category, By Station, By Menu); Qty column format `qty3`; Menu column present only when visible | jest (call `buildExportPayload` shape via helper/snapshot of the column mapper) | YES |
| T10 | E15 | `formatForPDF(0.125,'qty3')` = `0.125`; `(2,'qty3')` = `2`; `(1000,'qty3')` = `1,000` | jest | YES |
| T11 | E15 | Excel: `cellTypeFor('qty3',0.125)` = `Number`, `cellValueFor` = `'0.125'`; `integer`/`inr`/`decimal` outputs unchanged (regression) | jest | YES |
| M1 | all | **Outlet 69, 24 Dec (read-only):** All Items = 4 rows, `a1` twice with Menu `kop` / `Premium`; Menu column visible; Total ₹520.00; Unique Items 4; `% of Total` sums to 100 | browser | NO |
| M2 | E13 | By Menu tab: **Premium** qty 4 / ₹320 net (premium food 300 + a1 20) · **kop** qty 2 / ₹200 (korean gimchi 100 + a1 100); accordions open/close; counts in the tab label | browser | NO |
| M3 | E12 | By Category and By Station rows show the menu badge; the two `a1` rows are distinguishable | browser | NO |
| M4 | E5 | User with an old saved column list (set `cr136.columnVisibility.v1` by hand, remove the flag key) sees Menu once, keeps their other columns, and hiding Menu again survives a reload | browser + devtools | NO |
| M5 | E14 | Excel: Menu column present, 4th sheet "By Menu", Qty `0.125` shows as 0.125 (not 0 / 0.13); PDF same | browser (download both) | NO |
| M6 | regression | **Outlet Mantri, 1 Jan-25 Dec:** 281 rows on screen (284 − 3 "Check In"), single "Normal" menu group, root total and every money column identical to today (compare against `evidence/XMAS_26TH_PROBE_2026_12_25/topfood_*.json`, root 706,175.23) | browser + curl read | NO |
| M7 | regression | Other reports' downloads unaffected by the new export format: 1 Excel from Payments/Settlement still opens with correct numbers | browser | NO |
| M8 | layout | 14 columns at 1024 px: horizontal scroll works, sticky header/TOTALS row intact (BUG-555 history) | browser | NO |

Counts: **11 automated, 8 manual.** All manual cases are **read-only** (no writes to preprod).

## 6. Post-code Registry Checklist
```
- [ ] registry.json: CR-584 -> status IMPLEMENTED, gate GATE_5A_IMPLEMENTED, sprint_key dec_sprint, files [5 files]
- [ ] CR_REGISTRY.md: CR-584 row -> IMPLEMENTED
- [ ] FILE_OWNERSHIP.md: topFoodSalesService.js, ItemSalesLedgerMockup.jsx, reportExporter.js (qty3 only), 2 test files (CR-584, date)
- [ ] // CR-584 marker in every edited/new source file
- [ ] CONTROL_DASHBOARD.md + SESSION_HANDOVER + QA handover (M1-M8, outlet 69 + Mantri, read-only)
- [ ] Note for CR-138 / CR-578 / CR-136 Gate 6: re-baseline on top of CR-584
```

## 7. Risk register

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | Backend `food_for` not live on **production** at release → everything shows "Normal" | Med | OD-584-J: owner/backend confirm before release; harmless fallback (D-584-F) |
| R2 | Saved column choices hide Menu | Certain | one-time flag (E5, T7/T8, M4); no key rename (R8) |
| R3 | `foodMenu.js` helpers read `food_for`, parsed rows are camelCase | Certain | alias kept on the parsed row (E1, T1); `foodMenu.js` untouched |
| R4 | Touching the shared `reportExporter.js` affects other reports | Low | additive case only, no existing format changed; T11 + M7 regression |
| R5 | 14th column widens the table on tablet | Low | short badge, M8 at 1024 px |
| R6 | Extra `<td>` in the accordion rows misaligns the group tables | Low | both tables are plain cell lists, no colgroup; M3 |
| R7 | Same-file items CR-136 (Gate 6 pending), BUG-704, CR-138, CR-578 | Certain | CR-584 goes first; the others re-baseline (noted in section 6) |
| R8 | Menu group order differs from `foodMenu.js` canonical order | Low (by design) | groups sorted by net sales like the other two tabs; stated in E7 and in the QA handover |
| R9 | "Unique Items" counts rows, not dishes | Certain (today's behaviour) | unchanged by design (D-584-G); side finding S3 stays unregistered |

## 8. Owner decisions still needed (Gate 4)

| ID | Ask |
|---|---|
| **PD-584-1** | Approve the 5-line additive `qty3` format in the shared `utils/reportExporter.js` (needed for OD-584-H). If refused, say which fallback: Qty exported as text, or keep 2 decimals |
| **PD-584-2/3/4** | No objection expected (column after Station, separate one-time flag key, pure helpers for tests) — confirm with the GO |
| **OD-584-J** | Confirm the backend `food_for`/`food_id` change is live on production before this ships |

## 9. Handover

"Plan ready at `plans/CR-584_IMPLEMENTATION_PLAN.md`. 15 edits across 3 existing source files (`topFoodSalesService.js` +3 lines, `ItemSalesLedgerMockup.jsx` column/tab/memo/accordion/badges/search/export, `reportExporter.js` +5 additive lines for `qty3`) + 1 extended and 1 new test file; ~70-90 source lines. Code reality: NONE. Scope: WILL change those 3 files + tests; will NOT touch Item Ledger, `foodMenu.js`, insights services/cache, App.js, other report pages, backend. Verification matrix: 19 checks (11 automated, 8 manual, all read-only on outlets 69 and Mantri). Owner decisions needed: PD-584-1 (additive export format for 3-decimal Qty) and OD-584-J (production backend). Awaiting Gate 4 GO."
