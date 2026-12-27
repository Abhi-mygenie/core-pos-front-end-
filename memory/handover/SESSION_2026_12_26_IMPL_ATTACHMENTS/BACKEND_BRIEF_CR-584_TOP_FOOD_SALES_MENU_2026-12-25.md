# BACKEND BRIEF — CR-584: add Menu to the Item Sales report API (2026-12-25)

**Endpoint:** `POST /api/v1/vendoremployee/top-food%20sales-report` body `{ "from": "YYYY-MM-DD", "to": "YYYY-MM-DD" }`
**Used by:** POS Reports → Item Sales (`/reports-module/item-sales`)
**Status:** READY TO SEND — owner chose Option A on 2026-12-25.

## Problem (live, preprod, outlet "TH", 24 Dec 2026)
The dish "a1" exists in two menus as two products: food_id 248367 (menu `kop`, sold 1 for ₹100) and food_id 248368 (menu `Premium`, sold 1 for ₹20). `insights-items` returns them as two rows with `food_for`. This endpoint returns **one row** `a1`, qty 2, ₹120, with no menu and no food id. So the frontend cannot show sales by menu.

## Ask
1. Group rows by **product and menu** (food_id + food_for), not by item name.
2. Add to every row: `"food_for": "<menu name>"` (same values as `insights-items`; old lines with no menu → `"Normal"`), and `"food_id": <int>`.
3. Keep every existing field, its meaning and string format unchanged (`net_sales`, `total_sales`, `gst`, `vat`, `service_charge`, `item_price`, `variation_price`, `addon_price`, `discount`, `complementary_*`, `total_quantity`), the root `total_sales`, `from`, `to`, and the sort (total_sales DESC).
4. Root `total_sales` must not change (24 Dec TH = 520.00).

## Expected for 24 Dec, outlet TH
| food_item | food_for | total_quantity | net_sales |
|---|---|---|---|
| premium food | Premium | 3 | 300.00 |
| a1 | kop | 1 | 100.00 |
| korean gimchi | kop | 1 | 100.00 |
| a1 | Premium | 1 | 20.00 |

## Please confirm
- Q1: Can rows be split by food_id + food_for? ETA for preprod?
- Q2: Multi-menu orders (Orders (Beta) shows "Multiple") — each line uses its own product's menu (not "Multiple")? Expected: yes.
- Q3: Is the per-range business-day window intended? (24 Dec → 00:01-23:59, 19-25 Dec → 19th 03:20 to 25th 05:59.) Information only.
