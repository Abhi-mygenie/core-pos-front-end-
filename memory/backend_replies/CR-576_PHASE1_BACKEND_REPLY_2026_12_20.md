# CR-576 Phase 1: backend reply (received 2026-12-20, as pasted by owner)

Status: **received and curl-probed on preprod 2026-12-21: PASS** (see `impact/CR-576_IMPACT_ANALYSIS.md`, R11 result). Unseen in data: lowercase `normal`, custom menu names, hold/merged/running rows.

## 1. List API: `daily-order-report-details-combined` (ORDER_REPORT_BETA_COMBINED)
Every row in `daily_reports[].report[]` has a new field, `food_for` (string, never null).

```json
{
  "order_id": 1579545,
  "source": "orders",
  "food_name": "maka (1000)",
  "food_for": "Normal"
}
```

Values:
- "Normal", "Party", "Premium" or "Aggregator".
- Custom menu names, exactly as the outlet created them in Menu Management (for example "Kids Menu", "Bar & Drinks", "Breakfast"). Do not hardcode four options; build the filter list from the values present in the rows.
- Rows with `source: "aggregator_orders"` are always "Aggregator".
- Orders with no stored menu come as "Normal", so no "No menu value" line is needed.
- Some very old orders have lowercase "normal". Compare and group case-insensitively.
- Old orders: covered for any date range, the same as new orders.
- Mixed-menu orders: not handled. Such an order shows one of its items' menus; there is no "Mixed" value.

## 2. Excel: `daily-order-report-excel-export-combined` (ORDER_REPORT_BETA_EXCEL)
New last column, "Food Menu", with the same value as `food_for`.

## 3. Nothing else changed
All existing fields, totals and filters are the same. The Menu filter, the Menu column and the per-menu totals are built on the frontend from `food_for`.

## Answers to the Phase 1 brief (M1-M5, Q1-Q4)
| Ask | Answer |
|---|---|
| M1 order-level value on every row | Done, field `food_for` |
| M2 Excel column | Done, "Food Menu", last column |
| M3 backfill | Done, any date range |
| M4 aggregator orders carry "Aggregator" | Yes (`source: "aggregator_orders"`) |
| M5 no items / mixed | No stored menu = "Normal"; mixed shows one item's menu, no "Mixed" |
| Q1 field name and spelling | `food_for`; four standard names plus custom outlet menu names; case may vary on very old orders |
| Q2 stored or computed, slowdown | Not stated in the reply (open) |
| Q3 all order types | Stated as "every row" (cancelled, hold etc. to be confirmed by probe) |
| Q4 preprod date | Confirmed live on preprod 2026-12-21 (probe) |
