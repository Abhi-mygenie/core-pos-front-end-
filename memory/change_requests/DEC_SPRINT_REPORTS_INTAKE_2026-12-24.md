# Intake — Reports gaps found 2026-12-24 (BUG-768, CR-584, BUG-769, BUG-770)

**Role:** INTAKE (Role 1) | **Date:** 2026-12-24 | **Sprint:** `dec_sprint` | **Source:** OWNER-REPORTED (Payments, Item Ledger) + AGENT-DISCOVERED in CR-576 QA (PDF, KPI) | **Client:** ALL | **Assignee:** Abhishek (all four; owner confirmed; routing: area Reports, frontend, not backend-blocked)
**Release set (owner, 2026-12-24):** CR-576, CR-582, BUG-767 (already registered) **+ BUG-768 + CR-584**. BUG-769 and BUG-770 are registered but NOT in this release. **CR-583 is PARKED** (multi-menu operations are allowed; mixed orders show as "Multiple").
**Backend:** the two backend asks (per-day payment split, `food_for` per item row) and the date-window fix were delivered and verified on preprod 2026-12-24: `backend_replies/REPORTS_BRIEF_REPLY_2026-12-24.md`.

## Summary
| ID | Type | Sev | Risk | In release | Duplicate check | Blast radius |
|---|---|---|---|---|---|---|
| **BUG-768** Payments "Daily Payment Breakdown" shows "—" for every method | BUG | **P1** | HIGH (report) | **YES** | RELATED: BUG-194, CR-049 | SMALL (1 file + export) |
| **CR-584** Item Ledger: Menu filter + Menu column + two-menu row fix | CR | **P1** | HIGH (report, API contract) | **YES** | RELATED: CR-136, CR-576, BUG-704, BUG-630 | MEDIUM (3 files) |
| **BUG-769** Orders (Beta) PDF export prints an empty table | BUG | **P2** | HIGH (report export) | NO | RELATED: CR-423, CR-576 | SMALL (1 file) |
| **BUG-770** Orders (Beta) KPI strip shows 0 on ranges over 31 days | BUG | **P2** | HIGH (report totals) | NO | RELATED: BUG-353 (chunking), CR-576 | SMALL (1-2 files) |

Severity by rubric: BUG-768 is a feature shown but broken with no on-page workaround (Excel/totals still work) → P1 proposed; BUG-769/770 work partially or have a workaround (Excel; Grand Total) → P2. Risk is HIGH for all four because the risk table lists "reports" as HIGH; none touches money logic, tax, print semantics of bills or auth. FAST LANE: not eligible (reports, more than 10 lines).

---

## BUG-768 — Payments report: Daily Payment Breakdown shows "—" for Cash / UPI
- **Page:** `/reports-module/payments` (`PaymentsMockup.jsx`).
- **Symptom (owner screenshot):** day 2026-12-24 shows Orders 2, Total ₹200.00, Cash "—", UPI "—"; the footer shows Cash ₹100.00, UPI ₹100.00.
- **Code reality: CONFIRMED BUG.** `PaymentsMockup.jsx` L261-265 builds each daily row as `{date, total, orders}` only; the table (L537-541) reads `d[method]`, never set → "—". Export uses the same rows.
- **Backend:** now delivered. `insights-sales` `daily[].payments = [{method, orders, revenue}]`; verified live; per-day sums match; collection-date basis; "Credit" appears on the settlement day.
- **Expected:** each day shows its Cash/UPI/etc. amounts; the days add up to the footer; Excel/PDF export carry the same values.
- **Open points for Planning:** how to show a method that appears on a day but is not in the top-level list (should not happen); the "Credit" label rendering; empty days.
- **Evidence:** `evidence/BUG-768/payments_daily_dash_owner_2026-12-24.png`; API samples `evidence/BUG-PAYMENTS-DAILY/reply_check/sales_*.json`; investigation `investigations/PAYMENTS_DAILY_BREAKDOWN_INVESTIGATION_2026_12_24.md`. Source OWNER-REPORTED; confidence CONFIRMED.
- **Files likely:** `PaymentsMockup.jsx` (daily map + export payload). Hotspot (R5): no.

## CR-584 — Item Ledger: Menu filter, Menu column, and two-menu row fix
- **Page:** `/reports-module/items` (`ItemSalesHybridMockup.jsx`, title "Item Ledger").
- **Request (owner):** add a **Menu** filter next to Station, Category and Type; **plus a Menu column in the table and in the downloads** (owner choice 2026-12-24: filter and column). The "same product in two menus" row fix is **inside this CR** (owner choice), because the filter cannot ship without it.
- **Backend (delivered):** `insights-items` returns **one row per product and menu**, each with `food_for` (Normal / Party / Premium / Aggregator / custom name as created; old lines = "Normal"). Key rows by `food_id + food_for`. `meta.product_count` counts distinct products.
- **Code reality: NONE for the filter/column; the row-identity problem is CONFIRMED by code reading.**
  - `transformItemRows` (`insightsService.js` L748) drops `food_for`.
  - Row id = `food_id` only (`ItemSalesHybridMockup.jsx` L236, L263). With two rows per product: duplicate React key (L1851); both rows highlight on select (L1855); drift lookup `driftByFood[r.id]` (L305) and variation / add-on item sets (L318, L334) merge the two; tab counts count rows, not products.
  - Audit tab uses a different source (`getItemSalesAggregated`, raw orders) with no menu data (open point).
  - `KotVarianceMockup.jsx` also reads `insights-items` and groups by station: summed correctly, no change expected.
- **Not testable live yet:** the preprod outlet has no product sold under two menus (no duplicate `food_id` in 17-24 Dec or 1 Nov-24 Dec). Planning must add a mocked-response test or ask for a test setup.
- **Open points for Planning (owner decisions):** (1) Menu filter default "All"; chip/dropdown style same as Orders (Beta)? (2) Show "Multiple" is NOT relevant here (item rows carry the item's own menu). (3) Audit tab: hide the filter or leave it applying only to the main tabs? (4) Menu column position and the Excel/PDF column. (5) Does the Menu filter persist with the other filters (BUG-704 behaviour)?
- **Evidence:** `evidence/CR-584/item_ledger_owner_2026-12-24.png`; `evidence/BUG-PAYMENTS-DAILY/reply_check/items_*.json`. Source OWNER-REPORTED; confidence CONFIRMED.
- **Files likely:** `insightsService.js`, `ItemSalesHybridMockup.jsx` (+ export columns), a new unit test. Hotspot (R5): no (check list at Planning).

## BUG-769 — Orders (Beta) PDF export prints an empty table
- **Source:** AGENT-DISCOVERED in CR-576 QA (QA report note A8/N1), confirmed again; owner chose in CR-576 to leave it, and asked now to register it. Not part of this release.
- **Symptom:** print window shows "TOTAL ROWS 0 / All Orders 0 rows / No rows in this section" while Total Orders 7, Paid 3.
- **Code reality: CONFIRMED BUG (code).** `OrderReportBetaPage.jsx` L492-493 reads `day.orders`, but the API day object holds the rows in `day.report` (keys: `date, report, paid_revenue, ...`). The row field names used after (`o.time`, `o.total_amount`, `o.total_items`) also look different from the report row fields (`order_new_date`, `total_order_value`, `quantity`): to be checked at Planning.
- **Expected:** PDF lists the same rows as the screen (per the owner's earlier decision: leave menu out of the PDF unless re-opened).
- **Evidence:** `test_reports/QA_REPORT_CR-576_2026-12-21.md` (A8); API shape `evidence/BUG-PAYMENTS-DAILY/order_report_beta_2026-12-23_24.json`. Confidence CONFIRMED.
- **Files likely:** `OrderReportBetaPage.jsx` (`handlePdfExport`).

## BUG-770 — Orders (Beta) KPI strip shows 0 on ranges over 31 days
- **Source:** AGENT-DISCOVERED in CR-576 QA (note N2, seen on a 50-day range). Not part of this release.
- **Code reality: CONFIRMED (code).** Ranges over 31 days are split into chunks and merged; the merge returns only `{ daily_reports }` (`reportService.js` L853-855), so `data.order_stats` is missing and the page reads `data?.order_stats || {}` (`OrderReportBetaPage.jsx` L550) → paid/unpaid/cancel counts = 0. A single-chunk range returns `order_stats` (verified: `{paidOrders 2, unpaidOrders 1, cancelOrders 5}` for 23-24 Dec).
- **Expected:** KPI counts for wide ranges equal the sum of the chunk stats (or are recomputed from the rows).
- **Open point:** is `grand_total` also missing for merged ranges? (not checked here).
- **Evidence:** QA report note N2; API `order_stats` present in `order_report_beta_2026-12-23_24.json`. Confidence CONFIRMED (code), not reproduced live in this intake.
- **Files likely:** `reportService.js` (merge) and/or `OrderReportBetaPage.jsx`. Hotspot: no.

---

## Gaps checked and NOT registered (with reason)
| Gap | Decision |
|---|---|
| Backend date-window bug (₹0 for some start dates) | Fixed by backend, verified 2026-12-24; no item |
| ₹200 vs ₹480 for 24 Dec | Closed: #000323 was a manual test order cancelled in the database |
| CR-583 follow-ups (add-item menu guard, transfer to room) | Moot: CR-583 parked, multi-menu is allowed |
| 403 vs 422 for a missing `sort_by` | Backend keeps 403; the app always sends `sort_by`; no item |
| CR-576 reconcile-ON layout (QA A2) and rows not seen live (lowercase `normal`, hold/merged/partial) | Stays a note on CR-576 (needs data); no item |
| CR-576 PDF excludes menu | Part of BUG-769 decision when planned |
| Orders (Beta) "Multiple" menu | Backend sends it; the page shows it; verified; CR-576 note updated |

## Owner decisions recorded
Which gaps to register (4 items above); two-menu row fix inside CR-584; release = Payments split + Item Ledger Menu (+ the three already in the set); client ALL, assignee Abhishek; Item Ledger Menu = filter and column. File: `control/OWNER_DECISIONS_CR576_CR583_2026_12_21.md` (section added).

## Handover to PLANNING
"Items BUG-768, CR-584, BUG-769, BUG-770 registered. Intake doc at `change_requests/DEC_SPRINT_REPORTS_INTAKE_2026-12-24.md`. Code reality: BUG-768 NONE (bug confirmed in code), CR-584 NONE (row identity problem confirmed), BUG-769/770 confirmed in code. Duplicate check: RELATED as listed. Severity P1/P1/P2/P2. Blast radius SMALL/MEDIUM/SMALL/SMALL, no R5 hotspots expected. Evidence captured. Client ALL, assignee Abhishek. Owner decisions needed at planning: the CR-584 open points. Release: BUG-768 + CR-584 only. Next: Planning Gates 2-3 (BUG-768 first, then CR-584)."
