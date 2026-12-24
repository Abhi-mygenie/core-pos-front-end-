# Backend reply — Reports brief (24 Dec 2026) — recorded verbatim summary + frontend verification

## Reply (from backend, as received)
Changes done in V2 AppReportController; take effect on preprod once deployed.
1. `insights-sales`: each `daily[]` row has `payments:[{method,orders,revenue}]`, same labels and partial-payment handling as top-level `payments[]`; credit (tab) settlements appear as "Credit" on the settlement day; per-day sum = day revenue; all days sum = top-level; no-sales days return `payments: []`.
2. `insights-items`: option (a) one row per product AND menu, each with `food_for` (Normal/Party/Premium/Aggregator/custom name exactly as created; old lines with no menu = "Normal"). A product under two menus = two rows, each with own totals. Do not key by `food_id` alone; use `food_id + food_for`. `meta.product_count` counts distinct products.
3. Zero for some start dates was a bug, fixed: the window close time was taken from the weekday of `from_date` (Fri/Sun hours end 05:59, so the last day got cut). Now opens at `from_date` opening time, closes at `to_date` closing time, `to_date` inclusive; sales counted by collection time (`collect_bill`). 18..24 and 20..24 return ₹200 / 2 orders; 23..23 = ₹0 is correct. Applies to all insights endpoints.
4. ₹200 vs ₹480: ₹200 is correct. `insights-sales` counts by collection date and completed orders only. #000323 was cancelled directly in the database (still `payment_status: paid`, collection time 24 Dec) so `order-logs-report`, which lists every order in the window, includes it. Skip cancelled orders when totalling that report. A missing `sort_by` still returns 403 (that controller's validation style). No change.

## Frontend verification, preprod, 2026-12-24 (investigation, no code changed). Evidence: `evidence/BUG-PAYMENTS-DAILY/reply_check/`
| # | Claim | Result |
|---|---|---|
| 1 | `daily[].payments` live | **VERIFIED** on 7 ranges. 24..24: `[{Cash,1,100},{UPI,1,100}]`. Day sum = day revenue and sum of all days = top-level `payments[]` in every range. No-sales days: `[]`. **Not seen live:** the "Credit" label and partial payments (this outlet has none in range) |
| 2 | `insights-items` `food_for` live | **VERIFIED**: every row has `food_for` (17..24: Normal 13, Premium 1, `kop` 1; 1 Nov..24 Dec: 25 rows). Totals identical to the earlier response (no regression). **Not seen live:** one product under two menus (no duplicate `food_id` exists in this data), so the "two rows" behaviour is untested |
| 3 | Start-date bug fixed | **VERIFIED**: 18..24 and 20..24 now ₹200 / 2 orders (were 0); 17..24, 21..24, 1 Dec..24 and 23..24 unchanged; 23..23 = 0; 17..17 = 0 (the order was created, not collected, on 17 Dec); 24..25 = 200. `insights-dashboard`, `-tax`, `-discounts`, `-staff` return 200 for all three start dates. `insights-cancellations` shows 4 orders / ₹231 from a 17 Dec start and 0 from 18 Dec: consistent with cancellations counted by cancel date (cancelled on 17 Dec), not proven here |
| 4 | #000323 cancelled in DB | **CONSISTENT, not proven by an API field.** Orders (Beta) gives #000323 `payment_type: "Cancel"`, `f_order_status: 3`, `amount 0.00`; `order-logs-report` gives `f_order_status: 3` but `order_status: "delivered"`, `payment_status: "paid"`, `cancel_at: null`, no cancel reason. #351 and #352 have `f_order_status: 6`. So the only signal is `f_order_status == 3` |
| 5 | Missing `sort_by` -> 403 | **CONFIRMED** (403 again). The frontend always sends `sort_by` (`orderLedgerService.js` L138, L219) |

## Frontend impact found (for Planning)
- **Payments daily table:** data is now available. Frontend still needs the change (rows are built from `date/total/orders` only, so Cash/UPI still show "—" until the mapping is added). The columns come from top-level `payments[]` methods; the new daily methods are the same set, so no new columns appear unless a day has a method that the top level lacks (not expected).
- **Item Ledger (`ItemSalesHybridMockup.jsx`):** the page uses `food_id` as the row id (L236/L263). With one row per product and menu, a product in two menus would create two rows with the same `id`. Places that rely on a unique id: React key `row.id` (L1851), selected-row highlight `selectedRow?.id === row.id` (L1855, both rows highlight), drift lookup `driftByFood[r.id]` (L305), variation / add-on `items` sets (L318, L334, would count one product twice), audit tab flags by `foodId`. `transformItemRows` (`insightsService.js` L748) drops `food_for`, so the Menu filter and column need it added there. Product counts shown on tabs would count rows, not distinct products (use `meta.product_count`).
- **KOT Variance (`KotVarianceMockup.jsx`):** groups by station, so duplicate products are summed correctly; no impact.
- **Audit tab:** uses a different, frontend-built source (`getItemSalesAggregated`, raw orders), which has no menu. A Menu filter would not apply to it unless handled.
- **Any consumer summing `order-logs-report`:** must skip rows with `f_order_status == 3`. The old comment at `PaymentsMockup.jsx` L19 shows the report once fed this page; it is not used now.

## Next
Registry: nothing changed in this step. Both backend asks are delivered, so the two frontend changes (Payments daily mapping; Item Ledger Menu filter, with the id fix) can now go to INTAKE then PLANNING. Owner confirmation of scope needed.
