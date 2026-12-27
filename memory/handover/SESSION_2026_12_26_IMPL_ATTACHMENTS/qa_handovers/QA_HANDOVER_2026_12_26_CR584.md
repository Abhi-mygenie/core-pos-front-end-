# QA Handover — CR-584 (2026-12-26)

## 1. Inherited from plan (`plans/CR-584_IMPLEMENTATION_PLAN.md` §5)
T1-T11: PASS (jest). M2-M5, M8: PASS in a real browser with **MOCKED** data (`test_reports/iteration_2.json`); PDF download checked at formatter level only.
M1, M6, M7 (live preprod, outlets 69 / Mantri): **NOT RUN** (owner login needed).

## 2. Additional notes
By Menu groups are sorted by net sales, not canonical menu order (by design).
Export TOTAL rows show no money sums (pre-existing: `exportCols` drops `numericExport`).

## 3. Regression
Other reports' Excel/PDF downloads (shared `reportExporter.js`, additive `qty3` only).

## 4. Registry sync
CR-584 IMPLEMENTED, sprint `dec_sprint`.

## 5. Credentials + environment
Owner-supplied, not stored. Release dependency OD-584-J: confirm backend `food_for` is live on production.
