# Implementation Plan - CR-576 (Phase 1)
## Order Report Beta: Menu filter, Menu column, per-menu totals strip

**Date:** 2026-12-21
**Planning agent:** ALPHA v0.7 Role 2, stage = Gate 3 (Implementation Plan). No code written.
**Status:** PLAN READY, **awaiting Gate 4 GO** (and OD-576-06 assignee)
**Risk:** HIGH (report page, new report totals; no tax/settlement/print/auth logic) | **Priority:** P0 | **Sprint:** `dec_sprint` | **Client:** ALL | **Assignee:** OD-576-06 open
**Inputs:** `impact/CR-576_IMPACT_ANALYSIS.md` (Gate 2, decisions all answered except OD-576-06), `/app/design_guidelines.json`, mockup `frontend/public/cr576-food-menu-split-mockup.html`, `backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md`, probe `evidence/CR-576/`.

---

## 0. Plan-freshness check (Step "verify Impact Analysis still accurate")

`OrderReportBetaPage.jsx` last commit is still `877695a` (baseline), 961 lines, no edits since the Impact Analysis. All line anchors below were re-read today and match. Implementation Step 0 must re-verify each anchor before editing (R-Entry Verification) and return to Planning if any differ (CR-569 landing first would shift lines).

## 1. Decisions this plan implements (frozen)

| Decision | Implementation rule |
|---|---|
| Chip click = yes | Clicking a chip sets `filters.menu` to that menu; clicking the active chip clears it |
| OD-576-01 | "No menu value" chip appears only when >= 1 row in the strip's row set has a blank `food_for`; **not clickable** (blank rows are always visible anyway) |
| OD-576-02 | Chip amount = `getDisplayAmount(row, filters.payment).amount` (same as `summary-amount`). Strip rows = tab + all filters EXCEPT Menu. KPI strip and Grand Total untouched |
| OD-576-03 | Menu column right after "Type" |
| OD-576-04 | **No PDF change** (PDF is broken today and stays as is; not touched) |
| OD-576-05 | **No Excel change** (backend added "Food Menu"; frontend sends same request) |
| Gate 2 rules | Filter list built from data, never hardcoded; case-insensitive grouping; blank rows stay visible under any selected menu; mixed orders = one menu (backend) |

## 2. Scope lock

**Files WILL change**
1. `frontend/src/pages/reports-module/OrderReportBetaPage.jsx` (shared hotspot, NOT on the R5 list; 1 hotspot < 3, so no extra owner approval for hotspot count)
2. **NEW** `frontend/src/utils/foodMenu.js` (pure helpers, ~60 lines)
3. **NEW** `frontend/src/__tests__/utils/foodMenu.cr576.test.js` (unit tests)
4. Docs/registry on completion (see section 6)

**Files will NOT touch:** `reportService.js`, `api/constants.js`, `App.js`, `Sidebar.jsx`, `handlePdfExport` (inside the page: do not edit lines 484-534), `handleExport`, any transform, any Insights/Mockup page, `OrderDetailSheet.jsx`, all R5 hotspots, `.env`, localStorage keys, provider order, anything under `memory/final/`.

**Pre-step housekeeping (docs only, owner-visible):** `frontend/public/cr576-food-menu-split-mockup.html` is served from `public/`, so it would be bundled into a release build (pre-release hygiene, role 10 section E). Move it to `memory/mockups/cr576-food-menu-split-mockup.html` and `/app/design_guidelines.json` to `memory/design/CR-576_design_guidelines.json` before QA. No app code involved.

## 3. Exact edits

Line numbers = current file. `// CR-576` marker goes on every edit.

### Edit E0 - NEW `src/utils/foodMenu.js` (prototype-verified in a scratch run: 11 assertions passed)

```js
// CR-576: Order Report Beta food-menu helpers (pure, no React)
const KNOWN = ['normal', 'party', 'premium', 'aggregator'];

export const menuKey = (v) => String(v ?? '').trim().toLowerCase();

const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// key -> display label. Prefer a non-all-lowercase spelling seen in data; all-lowercase gets a capital first letter.
export const buildMenuLabels = (rows) => {
  const labels = new Map();
  (rows || []).forEach((r) => {
    const raw = String(r?.food_for ?? '').trim();
    const key = menuKey(raw);
    if (!key) return;
    const cur = labels.get(key);
    if (!cur || (cur === cur.toLowerCase() && raw !== raw.toLowerCase())) labels.set(key, raw);
  });
  labels.forEach((v, k) => { if (v === v.toLowerCase()) labels.set(k, capFirst(v)); });
  return labels;
};

// display order only: Normal, Party, Premium, Aggregator first (if present), then other names A-Z
const orderKeys = (keys) => [
  ...KNOWN.filter((k) => keys.includes(k)),
  ...keys.filter((k) => !KNOWN.includes(k)).sort(),
];

export const listMenus = (rows) => {
  const labels = buildMenuLabels(rows);
  return orderKeys([...labels.keys()]).map((k) => labels.get(k));
};

// blank value stays visible under any selected menu (owner decision)
export const matchesMenuFilter = (row, selected) => {
  const sel = menuKey(selected);
  if (!sel) return true;
  const key = menuKey(row?.food_for);
  return key === '' || key === sel;
};

export const buildMenuTotals = (rows, getAmount) => {
  const labels = buildMenuLabels(rows);
  const acc = new Map();
  const blank = { orders: 0, amount: 0 };
  (rows || []).forEach((r) => {
    const key = menuKey(r?.food_for);
    const amt = getAmount(r) || 0;
    if (!key) { blank.orders += 1; blank.amount += amt; return; }
    const line = acc.get(key) || { key, label: labels.get(key), orders: 0, amount: 0 };
    line.orders += 1; line.amount += amt;
    acc.set(key, line);
  });
  return { lines: orderKeys([...acc.keys()]).map((k) => acc.get(k)), blank };
};

const BADGE = {
  normal: 'bg-zinc-100 text-zinc-800 border border-zinc-200',
  party: 'bg-purple-100 text-purple-800 border border-purple-200',
  premium: 'bg-amber-100 text-amber-900 border border-amber-300',
  aggregator: 'bg-orange-100 text-orange-800 border border-orange-200',
};
export const menuBadgeCls = (v) => BADGE[menuKey(v)] || 'bg-sky-100 text-sky-800 border border-sky-200';
```

Note: the design JSON normalises only `normal`; this plan generalises (trim + case-insensitive for every menu) because the backend said to compare case-insensitively. Colours come from `design_guidelines.json`.

### Edit E1 - import (after L25 `import DatePicker ...`)
Add: `import { menuKey, buildMenuLabels, listMenus, matchesMenuFilter, buildMenuTotals, menuBadgeCls } from '../../utils/foodMenu'; // CR-576`
(Import only what is used; drop `menuKey` / `buildMenuLabels` if unused after coding, to keep ESLint at 0 new warnings.)

### Edit E2 - `applyFilters` (L178-207), after the PG lines (L204-205), before `return result;`
```js
  // CR-576: Menu filter — blank menu rows stay visible
  if (filters.menu) result = result.filter(r => matchesMenuFilter(r, filters.menu));
```

### Edit E3 - `extractFilterOptions` (L210-237)
Add `menus: listMenus(all), // CR-576` to the returned object (after `pgOptions`).

### Edit E4 - `filters` state (L310)
`{ payType: '', ..., pg: '' }` -> add `menu: ''` (end of object, with `// CR-576`).

### Edit E5 - menu labels + strip data (new `useMemo`s after L558, before L560)
```js
  // CR-576: per-menu totals — follows tab + all filters EXCEPT the Menu filter; same amount basis as summary-amount
  const menuLabels = useMemo(() => buildMenuLabels(dailyReports.flatMap(d => d.report || [])), [dailyReports]);
  const menuTotals = useMemo(() => {
    const rows = dailyReports.flatMap(day => applyFilters(filterByTab(day.report || [], activeTab), { ...filters, menu: '' }));
    return buildMenuTotals(rows, (r) => getDisplayAmount(r, filters.payment).amount);
  }, [dailyReports, activeTab, filters]);
```
`menuLabels` is used by the table cell (E8) to show one spelling per menu (`normal` row shows "Normal"). If unused elsewhere, keep only this one use.

### Edit E6 - filter bar (L648-649): insert after the PG `FilterSelect`
```jsx
            <FilterSelect label="Menu" value={filters.menu} options={filterOptions.menus}
              onChange={(v) => setFilters(p => ({ ...p, menu: v }))} testId="filter-menu" />{/* CR-576 */}
```
Note: if the selected label no longer exists after a date change, `FilterSelect` value has no matching option and rows behave as "only blank rows visible". Same behaviour class as the other filters; accepted (risk R-3), optional reset not in scope.

### Edit E7 - per-menu totals strip: new block between the Filter Bar `</div>` (L655) and the Loading block (L657)
Render when `data && !isLoading && (menuTotals.lines.length > 0 || menuTotals.blank.orders > 0)`.
- Wrapper `data-testid="per-menu-totals-strip"`, header row: label "Food menu breakdown" + count of menus + hint.
- Hint text (my wording, accurate to the data; owner may change): **"KPIs and Grand Total cover the whole report and ignore the Menu filter. Click a menu to filter."** (The design JSON said "reflect all tab orders", which is not true: `order_stats` / `grand_total` are whole-report, so I corrected it.)
- One `<button type="button">` chip per `menuTotals.lines` entry. Classes from design JSON `chip_card_default` / `chip_card_active` (active when `menuKey(filters.menu) === line.key`). Content: `<Pill label={line.label} cls={menuBadgeCls(line.label)} />`, `{line.orders} orders`, `fmtINR(line.amount)`.
  - `onClick`: `setFilters(p => ({ ...p, menu: menuKey(p.menu) === line.key ? '' : line.label }))`
  - `data-testid={`menu-chip-${line.key.replace(/[^a-z0-9]+/g, '-')}`}`; add `aria-pressed`.
- If `menuTotals.blank.orders > 0`: one non-clickable `<div>` chip, dashed border (`bg-zinc-50 text-zinc-500 border border-dashed border-zinc-300`), text "No menu value", orders, amount, `data-testid="menu-chip-no-menu-value"`.
- Container `flex items-center gap-2.5 overflow-x-auto pb-1` (handles many custom menus: horizontal scroll).
- Single-menu outlet (only Normal): strip still renders (one chip).

### Edit E8 - table header (L718) and row (L756): insert one cell after "Type" in each
- Header, after `<th ...>Type</th>` (L718): `<th className="px-3 py-2 text-left" data-testid="menu-col-header">Menu</th>{/* CR-576 */}`
- Row, after the Type `<td>` (L756 `... capitalize">{row.order_type}</td>`):
```jsx
<td className="px-3 py-2" data-testid={`menu-cell-${row.order_id}`}>{/* CR-576 */}
  {menuLabels.get(menuKey(row.food_for)) && <Pill label={menuLabels.get(menuKey(row.food_for))} cls={menuBadgeCls(row.food_for)} />}
</td>
```
Blank value = empty cell (owner: "displays as today"). **Cell count rule:** +1 header, +1 row cell, independent of `reconcileEnabled` (BUG-726/727 history).

### Not edited (explicit)
`handleExport`, `handlePdfExport`, KPI strip L625-630, Grand Total L881-921, day header L691-707, action buttons, `fetchData`, `reportService.js`.

Edit count: 9 edit items (E0-E8, E0 = new util file) across 2 source files + 1 new test file.

## 4. Verification Matrix (seeds QA handover)

Test account aliases: **OWNER-LOGIN-A** (menu assignment Premium) and **EMP-LOGIN-B** (Normal) on preprod; secrets are given by the owner at test time and are NOT stored in docs. Probe script: `evidence/CR-576/probe_food_for.py` (reads credentials from environment). Reference data at probe time (2026-12-20..21, 9 orders): Normal 8 / 4026.00, Premium 1 / 100.00, total 4126.00; re-run the probe to get today's numbers before comparing.

| # | Edit | Check | How to verify | Auto? |
|---|---|---|---|:---:|
| V1 | E0 | `menuKey` trims and lowercases; null/undefined -> '' | unit test | YES |
| V2 | E0 | `buildMenuLabels`: `normal` + `Normal` -> one label `Normal`; only `normal` -> `Normal`; `Kids Menu` kept exactly | unit test | YES |
| V3 | E0 | `listMenus` order: Normal, Party, Premium, Aggregator first (if present), then custom A-Z; no hardcoded entries for absent menus | unit test | YES |
| V4 | E0 | `matchesMenuFilter`: match case-insensitive; other menu false; blank/missing true; empty selection true | unit test | YES |
| V5 | E0 | `buildMenuTotals`: line orders/amount correct; blank bucket counted; **sum(lines)+blank == sum of all amounts** | unit test | YES |
| V6 | E0 | Amount function is injected (a partial-payment leg amount flows through unchanged) | unit test with custom `getAmount` | YES |
| V7 | E0 | `menuBadgeCls`: Normal zinc, Party purple, Premium amber, Aggregator orange, any other sky | unit test | YES |
| V8 | E1-E4,E6 | Menu dropdown present (`filter-menu`) with options from data; selecting Premium shows Premium rows (+ blank rows) only; All restores | browser, preprod | NO |
| V9 | E7 | Strip shows one chip per menu; chip count/amount equals manual sum of the rows; Menu=All: sum of chip amounts == `summary-amount` and sum of chip orders == `summary-orders` | browser + probe script | NO |
| V10 | E7 | Selecting a menu keeps the other chips unchanged; selected chip highlighted | browser | NO |
| V11 | E7 | Click chip -> filter set and table narrows; click same chip again -> cleared | browser | NO |
| V12 | E7 | Tab switch (Settled, Cancelled, Credit...) and another filter (Payment, Channel) change chip numbers; Menu filter does not | browser | NO |
| V13 | E7 | Payment filter on partial-payment orders: chip amounts use the leg amount, still equal `summary-amount` | browser with a split order, or document as not testable if none exists | NO |
| V14 | E7 | "No menu value" chip absent normally; appears (dashed, not clickable) only if a row has blank menu (use mocked data / unit test, since backend never sends blank) | unit + code review | PARTIAL |
| V15 | E8 | Menu column right after Type; header cell count == row cell count, with and without `reconcileEnabled` (check on a restaurant with reconcile on and one off) | browser DOM count | NO |
| V16 | E8 | Pill colours: Normal grey, Premium amber, Aggregator orange; a custom-named menu gets sky | browser (custom menu: ask backend for a sample) | NO |
| V17 | E8/E0 | Aggregator rows show `Aggregator`; counts equal the Aggregator tab count and Platform=swiggy+zomato count | browser | NO |
| V18 | - | Lowercase `normal` row groups with `Normal` (one chip, one filter option) | unit test (V2/V5) + backend sample if available | PARTIAL |
| V19 | none | **Excel**: download still works, request payload unchanged, file has "Food Menu" last column with the same value as the screen for 3 orders | browser + open file | NO |
| V20 | none | KPI strip and Grand Total unchanged vs before the change (same numbers for same range) | browser compare | NO |
| V21 | none | PDF button behaves exactly as before (unchanged; not part of this CR) | browser | NO |
| V22 | none | Existing actions still work: Reprint, Change payment, Unpaid, Collect, Refund buttons render for the same rows | browser | NO |
| V23 | none | Range > 31 days still loads; menu column/strip work on chunked data (KPIs showing 0 there is pre-existing) | browser | NO |
| V24 | all | Loading / error / empty states unchanged; strip hidden while loading | browser | NO |
| V25 | all | Single-menu outlet: strip shows one chip, filter has one option | browser (the probe outlet is mostly Normal) | NO |
| V26 | all | `yarn build`-level lint: 0 new ESLint warnings; webpack compiles; only the 3 planned source files in `git diff --stat` | `git diff --stat` + compile log | PARTIAL |

Test data caveat (Gate 2): the backend end-date window quirk means a one-day range like 20..20 can return nothing. QA must compare chips vs table vs summary **within one loaded range** and use ranges where the end date is one day after the last order day.

## 5. Risk register

| # | Risk | Level | Mitigation / test |
|---|---|---|---|
| 1 | Header/cell mismatch in the 14-column table | MEDIUM | V15; edits are one `th` + one `td` side by side |
| 2 | Chip totals differ from the summary | MEDIUM | Same rows, same amount function; V9 proves equality |
| 3 | Selected menu disappears after a date change (empty table) | LOW | Same as other filters; V8 notes; optional reset deferred |
| 4 | CR-569 (order search) lands first and shifts lines | LOW-MED | Implementation Step 0 re-verifies anchors; no both-in-one-session without owner OK |
| 5 | Mixed-menu orders counted fully under one menu | LOW (accepted) | Documented limitation |
| 6 | Hint text wording | LOW | Owner can edit text; logic unaffected |
| 7 | Mockup file bundled into release | LOW | Pre-step housekeeping moves it to `memory/mockups/` |
| 8 | Backend regresses and drops `food_for` | LOW | Column empty, chips hidden unless blank rows (blank chip shows); no crash because every access uses optional chaining |
| 9 | Contract cases not seen in data: lowercase `normal`, custom names, hold/merged/running rows | LOW | Covered by unit tests; ask backend for one real sample of each before QA |
| 10 | Performance: `applyFilters` runs again for the strip | LOW | Rows per range are in the hundreds to low thousands; `useMemo` guarded |

R6 (financial logic sacred): no tax, service charge, discount, round-off, room billing or print semantics change. New totals reuse `getDisplayAmount` and add display only. Per approval matrix new report totals still need owner Gate 4 GO.

## 6. Post-Code Registry Checklist (Implementation agent must execute)

```
- [ ] registry.json: CR-576 -> status IMPLEMENTED (GATE_5A_IMPLEMENTED), sprint_key: dec_sprint, assignee set (OD-576-06)
- [ ] CR_REGISTRY.md: CR-576 row updated
- [ ] FILE_OWNERSHIP.md: add OrderReportBetaPage.jsx (CR-576 edits E1-E8), utils/foodMenu.js (NEW), __tests__/utils/foodMenu.cr576.test.js (NEW)
- [ ] Code markers: // CR-576 in OrderReportBetaPage.jsx, foodMenu.js, the test file
- [ ] Mockup + design JSON moved out of /public and /app root (section 2)
- [ ] Compile check: webpack 0 new warnings; ESLint 0 new warnings
- [ ] QA handover written from section 4 with EXIT GATE 5/5
```

## 7. Execution sequence

1. Step 0 entry check: re-read each anchor in the page (L25, L178-207, L210-237, L310, L558-561, L633-655, L714-729, L737-757); confirm item registered at status >= Gate 3; confirm CR-569 not mid-edit.
2. Housekeeping move (docs only).
3. Re-run the probe script (read-only) to refresh reference numbers.
4. E0 new util + unit tests; run `npx craco test --watchAll=false --testPathPattern=foodMenu.cr576` (PASS before touching the page).
5. E1-E4 (logic), compile.
6. E5-E8 (UI), compile; one screenshot of the page on preprod data.
7. Self-verify V8-V26, exit gate, QA handover.

Rollback: revert the 3 files (`git checkout` of the page, delete the 2 new files). No data or backend change to undo.

## 8. Gate 4

```
OWNER APPROVAL REQUIRED
Reason: new totals on a report page (approval matrix) and scope as listed above
Risk: HIGH
Proposed next step: Gate 4 GO for CR-576 Phase 1, with OD-576-06 (frontend assignee) answered
I will not proceed until owner approves.
```

## Handover

```
Plan ready at plans/CR-576_IMPLEMENTATION_PLAN.md. 9 edit items (E0-E8) across 2 source files + 1 new test file.
Code reality: NONE.
Scope: Files WILL change: OrderReportBetaPage.jsx, utils/foodMenu.js (new), __tests__/utils/foodMenu.cr576.test.js (new)
       Files WILL NOT touch: reportService.js, constants.js, PDF/Excel code, KPI/Grand Total, R5 hotspots
Verification matrix: 26 checks (7 automated, 3 partly automated, 16 manual).
Owner decisions needed: OD-576-06 assignee; hint wording (optional); Gate 4 GO.
Awaiting Gate 4 GO.
```
