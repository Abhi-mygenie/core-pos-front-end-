# Backend brief: CR-576 Phase 1, food menu on Order Report Beta (2026-12-20)

**For:** backend team (owner Gyan). **From:** POS frontend. **Status:** request, not yet answered.

## What we want, in one line
In **Order Report Beta**, the cashier or owner should be able to see and filter orders by food menu (Normal, Party, Premium, Aggregator). For that, **every order row in the report needs one menu value.**

## What we found today
The report list (`daily-order-report-details-combined`) returns one row per order with about 70 fields. **None of them says which menu the order is from.** Each menu item does know its menu (`food_for`), and single-order details show it per item, but the report rows do not. The app cannot work it out by itself (the product list it receives only covers the logged-in employee's menu).

## Rules we agreed (owner)
- **One menu per order.** Orders that mix menus are not handled now.
- Menu names are the ones in Menu Management: Normal, Party, Premium, Aggregator.
- Orders from aggregators (Swiggy, Zomato) are from the Aggregator menu.

## Asks
| # | Ask | Why |
|---|-----|-----|
| M1 | Add **one order-level menu value** to every row of `daily-order-report-details-combined` (for example `food_for`, you choose the name and tell us). Value = the menu of the order's items. | The page shows a filter, a column and totals per menu |
| M2 | Add the **same value as a column** in the Beta Excel export (`ORDER_REPORT_BETA_EXCEL`). | Excel must match the screen |
| M3 | **Fill the value for old orders** (orders already stored), worked out from their items. If it is not possible for some orders, tell us which and why; those rows will keep showing as they do today. | Owner wants old and new orders to look the same |
| M4 | Confirm that **every aggregator order carries "Aggregator"**. | Owner's rule; we could only find one Zomato order to look at |
| M5 | Tell us what the value is when an order has **no items** or **items from different menus** (we suggest empty for no items, and "Mixed" for different menus, even though mixed orders are not handled yet). | So the app does not break on edge cases |

## Questions for you
1. What will the field be called, and is it always one of the four names above (exact spelling and capital letters)?
2. Is the value on the **order** or worked out from the items each time? Any slowdown for large date ranges?
3. Does it appear on **all** order types in this report (dine-in, takeaway, delivery, room, aggregator, cancelled, hold)?
4. When can this be on **preprod** so we can test with real Party, Premium and Aggregator orders? (Our test outlet has only Normal items.)

## What stays on our side
Menu filter (rows without a value stay visible), Menu column, per-menu totals with a separate "No menu value" line, and showing rows without a value exactly as today.

## Phase 2 (later, not part of this brief)
Insights reports (Sales, Daily Sales and others) are already totals when they reach the app, so a menu split there needs a backend input or a per-menu breakdown. We will send a separate brief once the pages are listed.

## References
`investigations/CR-576_REPORT_MENU_SPLIT_INVESTIGATION_2026_12_20.md`, `handover/CR-576_PLANNING_HANDOVER_2026_12_20.md`.
