# BACKEND_BRIEF — Payments daily split + Item Ledger menu — 2026-12-24 (not sent; owner to forward)

## Ask 1: per-day payment split in `insights-sales`
- Endpoint: `POST /api/v2/vendoremployee/report/insights-sales` body `{from_date, to_date}`
- Today: `daily[]` = `{date, revenue, orders, tax, discount, tab_settlement}`; `payments[]` is one list for the whole range.
- Expected: each `daily[]` row also carries `payments: [{method, revenue, orders}]`, with the same method names and the same basis as the top-level `payments[]` (collection date), so the days add up to the range totals.
- Frontend impact: Payments report "Daily Payment Breakdown" shows "—" for every method column (e.g. 24 Dec: total ₹200, Cash —, UPI —; footer Cash ₹100, UPI ₹100).
- Evidence: `evidence/BUG-PAYMENTS-DAILY/insights_sales_2026-12-24_2026-12-24.json`

## Ask 2: menu on each row of `insights-items`
- Endpoint: `POST /api/v2/vendoremployee/report/insights-items`
- Today: item rows have no menu field (only `menu_price`). Evidence: `evidence/BUG-PAYMENTS-DAILY/insights_items_2026-12-17_2026-12-24.json`
- Expected: the food menu of the item (same names as `food_for` in the order report: Normal / Party / Premium / Aggregator / custom). Question: if one item is sold in several menus, is it one row per menu?
- Frontend impact: Item Ledger cannot get a Menu filter next to Station, Category and Type.

## Question 3: date-range anomaly in `insights-sales`
Same data, different start date: 12-17..12-24, 12-21..12-24, 12-22..12-24 and 12-24..12-24 return ₹200 / 2 orders, but 12-18..12-24 and 12-20..12-24 return ₹0 / 0 orders (repeatable), and 12-23..12-23 returns 0. The 7D preset can therefore show an empty report.
