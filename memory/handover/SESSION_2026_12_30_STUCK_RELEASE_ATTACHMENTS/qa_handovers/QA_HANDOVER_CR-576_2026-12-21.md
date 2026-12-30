# QA Handover — CR-576 Phase 1 (Order Report Beta: Menu filter, column, per-menu totals) — 2026-12-21

**From:** IMPLEMENTATION agent · **Gate reached:** 5A (code complete, webpack clean) · **Owner Gate-4 GO:** given 2026-12-21 (assignee Abhishek; hint wording approved).
**Scope:** 1 page edit + 1 new util + 1 new test. No backend, no PDF, no Excel, no KPI/Grand Total change.
**Plan:** `plans/CR-576_IMPLEMENTATION_PLAN.md` · **IA:** `impact/CR-576_IMPACT_ANALYSIS.md` · **Backend contract:** `backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md`

## 1. Inherited from Plan (Verification Matrix results)

| Edit | File | Change | Self-Test Result |
|---|---|---|:---:|
| E0 | `utils/foodMenu.js` (NEW) | helpers: key/label/list/filter/totals/badge | PASS ✅ (V1-V7, V14: 8/8 jest) |
| E1 | `OrderReportBetaPage.jsx` L26 | import helpers | PASS ✅ |
| E2 | same, `applyFilters` | Menu filter; blank menu rows stay visible | PASS ✅ (dropdown Kop -> only Kop rows) |
| E3 | same, `extractFilterOptions` | `menus` from data | PASS ✅ (options All, Normal, Premium, Aggregator, Kop; none hardcoded) |
| E4 | same, `filters` state | `menu: ''` | PASS ✅ |
| E5 | same, new memos | `menuLabels`, `menuTotals` (tab + other filters, not Menu; amount = `getDisplayAmount`) | PASS ✅ |
| E6 | same, filter bar | Menu `FilterSelect` (`filter-menu`) after PG | PASS ✅ |
| E7 | same, strip | `per-menu-totals-strip`, `menu-chip-<key>`, `menu-chip-no-menu-value`, hint text | PASS ✅ |
| E8 | same, table | Menu `<th>` (`menu-col-header`) + `<td>` (`menu-cell-<order_id>`) after Type | PASS ✅ (13 th = 13 td, reconcile off) |

### Self-test evidence (preprod, poki@macha.com owner login via browser automation; credentials NOT recorded)
| Matrix | Result |
|---|---|
| V8 | Dropdown lists menus present; Kop -> 3 orders ₹300; All restores 6 orders ₹618 ✅ |
| V9 | Chips Normal 2/₹218 + Premium 1/₹100 + Kop 3/₹300 = 6 orders ₹618 = `summary-orders` / `summary-amount` ✅ |
| V10 | Selected chip `aria-pressed=true`; other chips unchanged when a menu is selected ✅ |
| V11 | Chip click sets filter (1 row, ₹100); second click clears ✅ |
| V12 | Settled tab changes chips (₹118/₹100/₹100) and summary (3 orders ₹318); Menu filter does not change chips ✅ |
| V15 | th/td count 13/13 ✅ (reconcile-ON not testable on this outlet) |
| V16 | Pills: Normal grey, Premium amber, Aggregator orange, custom "Kop" sky ✅ |
| V17 | 50-day range: Menu=Aggregator 15 orders ₹4,672.5 = Aggregator tab 15 orders ₹4,672.5 ✅ |
| V19 | Export Excel request payload unchanged `{from,to}`; endpoint `daily-order-report-excel-export-combined` ✅ (file content not opened in this self-test) |
| V20 | KPI strip total orders and Grand Total unchanged while filtering ✅ |
| V23 | 50-day range (2 chunks 11-01..12-01, 12-02..12-21): 340 orders ₹59,605.5, chips sum 340 ✅ (KPI strip shows 0 on chunked range: PRE-EXISTING, not this CR) |
| V24 | No page errors during all interactions ✅ |

## 2. Additional test cases (QA to execute)

| # | Test | Steps | Expected |
|---|---|---|---|
| A1 | Excel content | Export Excel for a range with 3 orders incl. Premium/Kop | Last column "Food Menu"; values equal the Menu column on screen |
| A2 | Reconcile ON | Open the page for a restaurant with `reconcileAmount` on | header cells == row cells (15), Menu still after Type |
| A3 | Split-payment | Payment filter = a leg on a partial order | chip amounts use leg amount; chip sum == `summary-amount` |
| A4 | Blank menu | (needs data or mock) a row with empty `food_for` | row visible under any selected menu; dashed "No menu value" chip, not clickable |
| A5 | Lowercase `normal` | ask backend for an old order with `normal` | grouped under one "Normal" chip / filter option |
| A6 | Many menus | outlet with 7+ custom menus | strip scrolls horizontally, no overlap |
| A7 | Selected menu vanishes | choose Kop, then change dates to a range without Kop | table shows only blank rows / empty state; reselect All recovers (accepted behaviour) |
| A8 | PDF | click PDF | behaves exactly as before (known broken: empty table; NOT part of this CR) |
| A9 | Actions | Change / Unpaid / Reprint / Refund / Collect on rows | unchanged |
| A10 | Hold / merged / running rows | ranges that contain them | all carry `food_for`; counted in chips |

## 3. Regression tests
| # | What to verify | Why |
|---|---|---|
| R1 | All 8 tabs + the existing 8 filters still work | shared hotspot page |
| R2 | Day header totals (Revenue / Sales / Discount / Total) unchanged | no change intended |
| R3 | CR-349 / CR-503 / CR-515 action gating | same render block |
| R4 | Other reports (Audit, Item Consumption) unaffected | no shared code changed |

Data caveat: backend end-date window quirk (a one-day range `D..D` can return nothing; use `D..D+1`). Compare chips/table/summary inside one loaded range.

## 4. Registry Sync Confirmation
  Registry synced: YES
  Items: CR-576 (GATE_5A_IMPLEMENTED)
  Sprint: dec_sprint
  CR_REGISTRY.md row updated ✅ · FILE_OWNERSHIP.md section added ✅ · markers `// CR-576` in all 3 files ✅
  Webpack: compiled, 0 new warnings (1 pre-existing in SettlementReportMockup.jsx)
  EXIT GATE: ALL 5 PASSED

## 5. Credentials + Environment
  Account: owner-supplied preprod logins (poki@macha.com, pms@macha.com); password is held by the owner, not stored in docs.
  URL: preview app `/reports-module/order-report-beta` (API base preprod.mygenie.online)
  Probe script: `evidence/CR-576/probe_food_for.py` (reads credentials from environment)
  Testing agent: NOT called (owner rule for this session).
