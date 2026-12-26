# Implementation Plan — BUG-768
## Payments report: Daily Payment Breakdown shows "—" per method

**Date:** 2026-12-26 · **Planning agent:** ALPHA Role 2, stage = Gate 3 (Implementation Plan). **No code written.**
**Status:** PLAN READY, **awaiting Gate 4 GO** · **Risk:** HIGH (report) · **Priority:** P1 · **Sprint:** `dec_sprint` (**IN RELEASE**) · **Client:** ALL · **Assignee:** Abhishek
**Inputs:** `impact/BUG-768_IMPACT_ANALYSIS.md` (Gate 2 complete + §8 owner decisions + §9 live IA), intake `change_requests/DEC_SPRINT_REPORTS_INTAKE_2026-12-24.md`, backend reply `backend_replies/REPORTS_BRIEF_REPLY_2026-12-24.md`, evidence `evidence/BUG-768/`, `evidence/IA_LIVE_2026-12-25/`.

---

## 0. Plan-freshness check (re-verified 2026-12-26, branch `xmas-26th-release`, HEAD `a7aea29`)

| Anchor | Verified today |
|---|---|
| `grep -rn "BUG-768\|d.payments" frontend/src` | **0 hits** → Code Reality **NONE** |
| `PaymentsMockup.jsx` | 577 lines total |
| L255 | `const allMethodNames = methods.map(m => m.method);` |
| L261-265 | `const daily = (salesData.data?.daily \|\| salesData.daily \|\| []).map(d => ({ date, total: d.revenue \|\| 0, orders: d.orders \|\| 0 }));` |
| L267-268 | `activeMethods = methods.filter(m => m.revenue > 0)` / `stackMethods` (unused in JSX since CR-011 F-6) |
| L272-280 | analytics return object (`methods, activeMethods, stackMethods, methodColorMap, allMethodNames, daily, trend: []…`) |
| L313 / L316 | export sheet "Daily Payment Breakdown" columns / totals use `analytics.allMethodNames` |
| L531-533 | table header `analytics.allMethodNames.map` |
| L542-544 | table body cell `{(d[m] \|\| 0) > 0 ? fmtINR2(d[m]) : '—'}` |
| L553-555 | footer uses `analytics.activeMethods` |
| Conflict | `FILE_OWNERSHIP.md` last modifiers of this file: CR-049, CR-011 F-6, BUG-194 (all merged). No open registry item edits this file. **Parallel-safe.** |

**Implementation agent Step 0 must re-read these lines before editing.**

## 1. Decisions this plan implements (frozen — IA §8)

| Decision | Rule |
|---|---|
| D-768-1 | Per-day cell shows **amount only** (no order count) |
| D-768-2 | **Keep** zero-sale days in table and export; "Days" KPI unchanged |
| D-768-3 | **Do NOT touch** the "Digital vs Cash Trend" export sheet — `trend: []` stays, sheet stays empty |
| D-768-4 | **One method list** for header, body, export columns and footer; a method with ₹0 total in the range is **hidden** |

## 2. Scope lock

**Files WILL change**
1. `frontend/src/pages/reports-module/PaymentsMockup.jsx` — daily mapping + method-column list (≈10 lines)
2. **NEW** `frontend/src/pages/reports-module/paymentsDaily.js` — pure helper (≈20 lines), extracted only so the logic is unit-testable (the page itself imports recharts/services and cannot be loaded in jest)
3. **NEW** `frontend/src/__tests__/pages/reports-module/paymentsDaily.bug768.test.js`
4. Docs/registry on completion (section 6)

**Files will NOT touch:** `insightsService.js`, `insightsCache.js`/`InsightsCacheContext`, `reportExporter.js`, `paymentClassifier.js`, `api/constants.js`, any other report page, the KPI strip / donut / method cards JSX, the `trend` sheet, backend.

## 3. Exact edits

Marker `// BUG-768` on every new/edited block.

### E1 — NEW `frontend/src/pages/reports-module/paymentsDaily.js`

```js
// BUG-768 — per-day payment-method amounts for the Daily Payment Breakdown table/export.
// Pure helper: kept out of PaymentsMockup.jsx only so it can be unit-tested.

// Row keys already used by the table/export; a method with one of these names must not overwrite them.
const RESERVED_ROW_KEYS = ['date', 'total', 'orders', 'label'];

// payments: [{ method, revenue, orders }] for ONE day. Duplicate methods are summed (IA R2).
export const sumDayPayments = (payments) => {
  const out = {};
  (Array.isArray(payments) ? payments : []).forEach((p) => {
    const m = p?.method;
    if (!m || RESERVED_ROW_KEYS.includes(m)) return;
    out[m] = (out[m] || 0) + (Number(p?.revenue) || 0);
  });
  return out;
};

// One row per day: { date, total, orders, [method]: revenue }
export const buildDailyRows = (daily) =>
  (Array.isArray(daily) ? daily : []).map((d) => ({
    date: d?.date || '',
    total: d?.revenue || 0,
    orders: d?.orders || 0,
    ...sumDayPayments(d?.payments),
  }));
```

### E2 — `PaymentsMockup.jsx`: import (after L34, the `datePresets` import)

```js
import { buildDailyRows } from './paymentsDaily'; // BUG-768
```

### E3 — `PaymentsMockup.jsx` L261-265 → replace the mapping

current:
```js
const daily = (salesData.data?.daily || salesData.daily || []).map(d => ({ // BUG-194
  date: d.date || '',
  total: d.revenue || 0,
  orders: d.orders || 0,
}));
```
new:
```js
// BUG-768: rows now carry per-method amounts from daily[].payments (BUG-194 data access kept)
const daily = buildDailyRows(salesData.data?.daily || salesData.daily || []);
```
`uniqueDays: daily.length` (L278) therefore unchanged → D-768-2 holds.

### E4 — `PaymentsMockup.jsx`: one method-column list (D-768-4)

In the analytics return object (L272-280) add next to `allMethodNames`:
```js
methodColumns: activeMethods.map(m => m.method), // BUG-768: header/body/export/footer use the same list
```
(`activeMethods` is already defined at L267, above the return. `allMethodNames` and `stackMethods` stay as they are — other consumers unchanged.)

Then replace `analytics.allMethodNames` with `analytics.methodColumns` in exactly **four** places, nothing else:
| Line | Use |
|---|---|
| L313 | export columns of sheet "Daily Payment Breakdown" |
| L316 | `sumAll(analytics.daily, ['orders', 'total', ...analytics.methodColumns])` |
| L531 | table header cells |
| L542 | table body cells |

Footer (L553-555) already maps `analytics.activeMethods` → same list, same order (both derive from `methods`), so header/body/footer columns line up.

### Not edited (explicit)
`trend: []` (L276) and the "Digital vs Cash Trend" sheet (L338-348) — D-768-3. Body cell formatting `(d[m] || 0) > 0 ? fmtINR2(d[m]) : '—'` (L543) stays as written: with the keys present it now prints real amounts and keeps "—" for a day with no collection.

## 4. Execution sequence (Implementation agent)
1. Step 0 entry verification against section 0 (re-read L255/261-265/267/272-280/313/316/531/542; `grep -rn "BUG-768" frontend/src` = 0 hits).
2. E1 helper → write the test file → `cd /app/frontend && CI=true yarn test paymentsDaily.bug768 --watchAll=false`.
3. E2-E4 in `PaymentsMockup.jsx` → confirm webpack compiles with no new warning; `grep -n "allMethodNames" PaymentsMockup.jsx` → only L255, L268, L275 remain.
4. Browser self-check on preprod (owner account, outlet "TH"): Payments → 7D and 1-25 Dec (M1-M3 below).
5. Registry checklist (section 6) + handover for QA.

## 5. Verification Matrix

| # | Edit | Check | How | Auto? |
|---|---|---|---|:---:|
| T1 | E1 | `buildDailyRows` puts per-method amounts on each row (`{date,total,orders,Cash,UPI}`) | jest | YES |
| T2 | E1 | Day with `payments: []` → row has only date/total/orders (cell renders "—") | jest | YES |
| T3 | E1 | Duplicate method in one day is **summed**, not overwritten (R2) | jest | YES |
| T4 | E1 | Per-method sums over all days equal the top-level `payments` totals (IA §2 fixture, 8-range shape) | jest | YES |
| T5 | E1 | Unknown/extra method (e.g. "Credit", "Card") passes through with its exact string (R5: no normalising) | jest | YES |
| T6 | E1 | Missing/null `daily`, missing `payments`, non-numeric revenue → no crash, zeros | jest | YES |
| T7 | E1 | A method literally named `total`/`orders`/`date` does not overwrite the row keys | jest | YES |
| T8 | E1 | Zero-sale days are kept in the output array (D-768-2) | jest | YES |
| M1 | E3/E4 | Preprod Payments 7D: **24 Dec row shows Cash ₹420.00 / UPI ₹100.00**, other days "—", footer unchanged ₹420 / ₹100 (IA §9.4) | browser | NO |
| M2 | E4 | Header, body and footer have the **same** method columns and the same order; a ₹0-total method shows no column | browser | NO |
| M3 | E3/E4 | Excel "Daily Payment Breakdown": per-method columns filled, TOTAL row = screen footer; PDF same | browser (download) | NO |
| M4 | D-768-3 | Excel "Digital vs Cash Trend" sheet still empty (unchanged by this fix) | browser | NO |
| M5 | regression | KPI strip, donut, method cards, Days KPI, date presets, 60-day range (60 rows) unchanged; 0 console errors at 1920×800 | browser | NO |
| M6 | regression | Other report pages unaffected (Sales, Order Report Beta open and export) | browser smoke | NO |

Counts: **14 checks — 8 automated, 6 manual.** Credit-settlement and partial-payment days remain **mocked-only** (no preprod data — IA R3); flag in QA handover.

## 6. Post-code Registry Checklist
```
- [ ] registry.json: BUG-768 → status/gate IMPLEMENTED (GATE_5A_IMPLEMENTED), sprint_key dec_sprint, files listed
- [ ] BUG_TRACKER.md: BUG-768 row → IMPLEMENTED
- [ ] FILE_OWNERSHIP.md: add PaymentsMockup.jsx, paymentsDaily.js, paymentsDaily.bug768.test.js (BUG-768, date)
- [ ] // BUG-768 marker in every new/edited source file
- [ ] CONTROL_DASHBOARD.md + handover file for QA
```

## 7. Risk register

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | Method present in `daily[].payments` but ₹0/absent at top level → no column, amount invisible | Very low (sums matched on 14 live ranges) | T4 guards the sum equality; QA M1/M2 compare footer vs rows |
| R2 | Duplicate method lines in one day overwrite each other | Low | sum-by-method in helper, T3 |
| R3 | Credit / partial-payment day split never seen live | Medium | mocked T5; QA handover flags it as untested live |
| R4 | Long ranges list 60 rows incl. zero days | Exists today | D-768-2, unchanged; M5 |
| R5 | Method name collides with a row key (`total`) | Very low | reserved-key guard, T7 |
| R6 | Switching header/body/export to `methodColumns` hides a ₹0 method column that owners expect | Low | D-768-4 is the owner decision; M2 |
| R7 | HIGH-risk report file shared with BUG-194 (merged) | Low | 4 one-token replacements + 1 mapping line; M5/M6 smoke |

## 8. Owner decisions still needed
**None.** D-768-1..4 recorded 2026-12-25.

## 9. Handover
"Plan ready at `plans/BUG-768_IMPLEMENTATION_PLAN.md`. 4 edits in `PaymentsMockup.jsx` + 1 new helper + 1 new test file. Code reality: NONE. Scope: WILL change `PaymentsMockup.jsx`, new `paymentsDaily.js`, new `paymentsDaily.bug768.test.js`; will NOT touch services, cache, `reportExporter.js`, the trend sheet or any other report. Verification matrix: 14 checks (8 automated, 6 manual). Owner decisions needed: none. Awaiting Gate 4 GO."
