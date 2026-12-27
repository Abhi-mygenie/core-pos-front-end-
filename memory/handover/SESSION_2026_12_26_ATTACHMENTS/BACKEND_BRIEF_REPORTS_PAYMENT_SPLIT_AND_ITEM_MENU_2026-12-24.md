# BACKEND_BRIEF — Reports: daily payment split + food menu per item — 2026-12-24

**Status:** ready to send (agents have no channel to the backend team; the owner forwards it)
**From:** POS frontend | **Items:** CR-576 (menu split in reports), Payments report bug (see investigation `investigations/PAYMENTS_DAILY_BREAKDOWN_INVESTIGATION_2026_12_24.md`)
**Environment tested:** preprod `https://preprod.mygenie.online`, one outlet, 24 Dec 2026

## Message to send (copy-ready)

> Hi team, two small additions are needed in the Insights report APIs, plus one question.
> 1. `POST /api/v2/vendoremployee/report/insights-sales`: please add a per-day payment split inside each `daily[]` row.
> 2. `POST /api/v2/vendoremployee/report/insights-items`: please add the food menu (`food_for`) to each item row.
> 3. Question: `insights-sales` returns ₹0 for some start dates and real data for others (details below). Is that known?
> 4. Question: for 24 Dec, `insights-sales` says ₹200 but `order-logs-report` (sort_by `collect_bill`) says ₹480. Which one is right?
> Samples and exact shapes are below. Thank you.

---

## Ask 1 — Payments report: per-day, per-method split

- **Endpoint:** `POST /api/v2/vendoremployee/report/insights-sales`, body `{ "from_date": "YYYY-MM-DD", "to_date": "YYYY-MM-DD" }`
- **Used by:** Reports > Payments, table "Daily Payment Breakdown" (also its Excel / PDF export).
- **Problem:** the table has one column per payment method (Cash, UPI, ...), but the API gives the method split only for the whole range (`payments[]`). `daily[]` has no method data, so every cell shows "—".
- **Actual response, 24 Dec 2026 (24..24):**
```json
"daily":    [{ "date": "2026-12-24", "revenue": 200, "orders": 2, "tax": 0, "discount": 0, "tab_settlement": 0 }],
"payments": [{ "method": "Cash", "orders": 1, "revenue": 100 }, { "method": "UPI", "orders": 1, "revenue": 100 }]
```
- **Expected:** each `daily[]` row also carries `payments`, using the same method names as the top-level `payments[]`:
```json
"daily": [{
  "date": "2026-12-24", "revenue": 200, "orders": 2, "tax": 0, "discount": 0, "tab_settlement": 0,
  "payments": [ { "method": "Cash", "orders": 1, "revenue": 100 }, { "method": "UPI", "orders": 1, "revenue": 100 } ]
}]
```
- **Rules we rely on:**
  - Same basis as the top-level `payments[]` (collection date, credit counted on settlement, room food included).
  - For every day, the sum of `payments[].revenue` equals that day's `revenue`; summed over all days it equals the top-level `payments[]`.
  - Days with no sales keep `payments: []`.
  - Method labels exactly as in the top-level list (including "Other" and any custom labels).
- **Frontend impact if not delivered:** the daily table keeps showing "—" for all methods. Frontend work after delivery is about 5 lines plus export mapping.
- **Evidence:** `memory/evidence/BUG-PAYMENTS-DAILY/insights_sales_2026-12-24_2026-12-24.json`

## Ask 2 — Item Ledger: food menu on each item row

- **Endpoint:** `POST /api/v2/vendoremployee/report/insights-items`, body `{ "from_date", "to_date" }`
- **Used by:** Reports > Item Ledger (`/reports-module/items`). The owner wants a **Menu** filter next to Station, Category and Type.
- **Problem:** item rows have no menu field. Actual keys of one row: `addons, avg_price_sold, cancel_reasons, cancelled, category_id, category_name, complementary, credit, food_id, menu_price, name, order_charges_distributed, pending, sold, station, tax_calc, tax_rate, tax_type, variations`. (`menu_price` is a price, not a menu.)
- **Expected:** a field per item row with the menu the item was sold under, same values as `food_for` in the Order Report: `Normal`, `Party`, `Premium`, `Aggregator`, or the custom name exactly as the outlet created it.
- **Question for backend (needs a decision):** the same product can be sold under more than one menu in a range. Please choose:
  - (a) one row per product **and menu** (each row has one `food_for`), or
  - (b) one row per product with a list of menus.
  We prefer **(a)**: totals per row stay correct and a menu filter is a simple match. Also tell us what value comes for old orders with no menu (Order Report defaults to `Normal`).
- **Basis:** the menu of the order line (item), not of the whole order, because one order can now hold several menus (the order report returns `food_for: "Multiple"` for those).
- **Frontend impact if not delivered:** no Menu filter in the Item Ledger.
- **Evidence:** `memory/evidence/BUG-PAYMENTS-DAILY/insights_items_2026-12-17_2026-12-24.json` (15 items, no menu field)

## Question 3 — `insights-sales` returns ₹0 for some start dates

Same outlet, same data, `to_date = 2026-12-24`:

| from_date | total_revenue | total_orders |
|---|---:|---:|
| 2026-12-17 | 200 | 2 |
| 2026-12-18 | **0** | **0** |
| 2026-12-20 | **0** | **0** |
| 2026-12-21 | 200 | 2 |
| 2026-12-22 | 200 | 2 |
| 2026-12-24 | 200 | 2 |

Also `23..23` returns 0 while `23..24` returns the 24 Dec data. The two ₹0 cases were repeated twice with the same result. The Payments "7D" preset (`18 Dec..24 Dec`) therefore shows an empty report. This looks like the date-window problem already seen on the Order Report (a range `D..D` can miss orders of day D). Please confirm the intended date window (is `to_date` inclusive? which timestamp is used?) and fix if it is a bug.

## Question 4 — `insights-sales` and `order-logs-report` disagree for the same day (and the 403 we first saw)

**First, a correction on our side:** our first call to `POST /api/v2/vendoremployee/report/order-logs-report` returned HTTP **403** with body `{"success":false,"errors":{"sort_by":["sort_by is required. Use collect_bill or created_at."]}}`. That was our missing parameter, not a permission problem; we had assumed permission. Please consider returning **422** (not 403) for a missing parameter. With `sort_by` sent, the same login gets **200**.

**The disagreement, 24 Dec 2026, body `{from_date, to_date}` both = `2026-12-24`, same login, same outlet:**

| Source | Orders | Paid amount | Cash | UPI |
|---|---:|---:|---:|---:|
| `insights-sales` (Payments page; subtitle says "revenue by collection date") | 2 | ₹200 | 100 | 100 |
| `order-logs-report`, `sort_by=created_at` | 2 | ₹200 | 100 | 100 |
| `order-logs-report`, `sort_by=collect_bill` | **3** | **₹480** | **380** | 100 |

The extra order is **#000323**: ₹280, cash, `payment_status: paid`, **created 2026-12-17 06:42**, `updated_at` 2026-12-24 05:36 UTC (about 11:06 IST), so it was collected on 24 Dec. The Orders (Beta) report also lists it under 24 Dec (₹280).

**Question:** `insights-sales` appears to count by created date, not by collection date, although the Payments page says "collection date". Which basis is intended? If collection date, then `insights-sales` misses ₹280 of cash collected on 24 Dec. We have not verified which number is correct for the outlet; we only see that the two endpoints differ. Please confirm and say whether the new `daily[].payments` (Ask 1) will follow the collection-date basis.

Evidence: `memory/evidence/BUG-PAYMENTS-DAILY/order-logs-report_2026-12-24_collect_bill.json`, `..._created_at.json`, `insights_sales_2026-12-24_2026-12-24.json`

---

## Summary table

| # | What | Endpoint | Blocks |
|---|---|---|---|
| 1 | `daily[].payments` (method, revenue, orders) | `insights-sales` | Payments daily breakdown |
| 2 | `food_for` per item row (+ decision a/b) | `insights-items` | Item Ledger Menu filter |
| 3 | Question: ₹0 for some start dates | `insights-sales` | Payments 7D preset shows empty |
| 4 | Question: ₹200 vs ₹480 for 24 Dec (collection vs created date); also 403 vs 422 for a missing `sort_by` | `insights-sales`, `order-logs-report` | Correctness of Payments totals |

Reply to be saved in `memory/backend_replies/`.
