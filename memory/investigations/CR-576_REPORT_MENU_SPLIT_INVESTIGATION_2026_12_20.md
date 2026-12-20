# CR-576 investigation: split reports by food menu (2026-12-20)

**Role:** INVESTIGATION. No code changed. Read-only calls to the preprod API (outlet with Normal menu only; no credentials recorded here).

## Owner decisions
1. Scope **assumes every order contains items from one menu only**. Orders mixing menus (half one menu, half another) are **out of scope for now** (second use case deferred).
2. Before asking the backend, find **where the report shows** and whether a **filter** in Order Report Beta is enough.

## Where reports get their data (code + live probe)
| Report | Data source | Menu info in data today? | Where a filter would be applied |
|--------|-------------|--------------------------|---------------------------------|
| **Order Report Beta** (`OrderReportBetaPage.jsx`) | one backend call, `daily-order-report-details-combined` (rows per order, grouped by day) | **No.** 70 row fields checked, none is a menu/food-for field. Rows carry only a text `food_name` ("name (qty), ...") and a `quantity`. `order_details` lines appear only on some rows (61 of 320, all cancelled) with `food_id` and `quantity`, **no `food_details` / `food_for`** | **In the browser**: all existing filters (Pay type, Channel, Platform, Payment, Punched by, Collected by, Status, PG) are applied client-side on the rows (`applyFilters`). A Menu filter fits the same pattern **if each row has a menu value** |
| **Insights > Sales / Daily Sales** (`SalesMockup.jsx`, `DailySalesMockup.jsx`) | backend-aggregated `insights-sales` (summary, daily, channels, payments, hourly, tab settlements); request only has `from_date`/`to_date` | **No** | **Backend only**: the numbers are already totals, the browser cannot split them. Needs a menu parameter or a menu breakdown from the backend |
| Beta Excel export | backend (`ORDER_REPORT_BETA_EXCEL`) | No | Backend must add the column |
| Item Consumption report (CR-475) | item rows | **Yes**, item-level `food_for`, menu filter already exists | Already done at item level |

## Where menu data does exist
- Every **menu item** has `food_for` (Normal / Party / Premium / Aggregator).
- **Single-order and running-order responses** carry `orderDetails[].food_details.food_for` per line (checked on 316 orders: all Normal in this outlet, none mixed).
- The login gives the employee an `assign_food_menu`; the product list is auto-filtered by it (so the browser cannot map food ids from other menus reliably).

## Findings
1. **A Menu filter in Order Report Beta will solve the Beta case**, but only after the backend puts **one menu value on each order row** (and in the Excel). The frontend cannot work it out today: the report rows have no menu, and matching text names against the product list is unreliable (only the logged-in employee's menu items are returned).
2. Because of decision 1, **one order-level value is enough** (no per-line split). Later, for mixed orders, the same field could be "Mixed".
3. **Insights Sales** cannot be filtered in the browser. If you want the split there, the backend must take a menu input or return a breakdown by menu. This is a separate, larger backend ask.
4. Not testable here: this outlet has only Normal items, so Party / Premium / Aggregator values were not seen in real data.
5. Open question: is the **Aggregator menu** the same as orders coming from Swiggy / Zomato? Beta already has a Platform filter (`order_plateform`). Do not assume they are the same.

## Suggested shape (not decided)
- **Phase 1:** backend adds an order-level menu field to `daily-order-report-details-combined` and the Beta Excel; frontend adds a Menu filter (and optionally a column) to Order Report Beta.
- **Phase 2 (if wanted):** Insights Sales / Daily Sales get a menu filter or breakdown via a backend parameter.

## Open decisions for the owner
- Which reports need the split: Beta only, or also Insights Sales / Dashboard / Item reports?
- Filter only, or also a Menu column, or totals per menu?
- Is Aggregator menu the same as Swiggy/Zomato orders?
- What should show for old orders placed before the field existed?

## Owner decision: phasing (2026-12-20)
- **Phase 1: Order Report Beta** (filter on the report, backend adds an order-level menu value to the Beta list and Beta Excel).
- **Phase 2: all Insights reports** (backend menu input or breakdown for Insights Sales, Daily Sales and the other Insights pages; scope of "all" to be listed at Gate 2).
- Still open: filter only vs also a Menu column / totals per menu; Aggregator menu vs Swiggy/Zomato orders; display for orders from before the field existed.

## Owner decision: Beta display (2026-12-20)
- **Option C for Order Report Beta (Phase 1):** Menu filter + Menu column on each order row (also in the Excel export) + per-menu totals summary (orders and revenue per menu).
- Feasibility note (code): the Beta page already totals filtered rows in the browser (`totalFilteredOrders`, `totalFilteredAmount`), so per-menu totals can be computed from rows once each row has a menu value; no extra backend totals are needed for Phase 1. Revenue basis (which amount field, how cancelled/unpaid orders count) is still to be decided at Gate 2.
- Backend need for Phase 1 stays one thing: an order-level menu value on every row of the Beta list and the Beta Excel.

## Owner decision: Aggregator menu (2026-12-20)
- **Owner states:** aggregator orders already appear in Order Report Beta and are **definitely from the Aggregator menu**, so Aggregator menu = aggregator (Swiggy/Zomato) orders, and the existing **Platform filter** already covers that case.
- **Effect on scope:** the Menu filter still lists Normal / Party / Premium / Aggregator for consistency (the backend sends one value per order); no separate aggregator logic is needed on the frontend.
- **Evidence limit (not verified):** the preprod Beta data had only 1 Zomato row in the checked range, and report rows carry no menu value, so "aggregator order = Aggregator menu" could not be confirmed from data. Ask the backend to confirm the order-level menu is "Aggregator" for every aggregator order.
- Still open: what to show for orders from before the field existed.

## Owner decision: older orders (2026-12-20)
- **Backend adds the menu value for old orders too (backfill).** To be confirmed with the backend: can it be worked out from each order's items for orders already stored?
- **If a row still has no menu value, the Beta report shows it exactly as it does today** (nothing added, no "Unknown" label on the row).
- Still open: how rows with no menu value behave when a menu is selected in the filter and in the per-menu totals.

## Owner decision: filter and rows without a menu value (2026-12-20)
- **Option B:** when a menu is selected in the filter, orders with **no menu value stay visible** in the list (no sale disappears).
- Open: how the per-menu totals count those orders (separate "No menu value" line vs left out of menu totals).

## Owner decision: per-menu totals (2026-12-20)
- **Option A:** a separate **"No menu value" line** in the per-menu totals, so the menu lines plus this line equal the full report total.

## Phase 1 decisions summary (Order Report Beta)
1. One menu per order (mixed-menu orders deferred).
2. Menu filter + Menu column (also in Excel) + per-menu totals (orders, revenue) with a "No menu value" line.
3. Rows with no menu value stay visible when a menu is selected; they display as today.
4. Backend: one order-level menu value on every row of the Beta list and Excel, backfilled for old orders; confirm "Aggregator" on aggregator orders.
5. Aggregator menu = aggregator platform orders; Platform filter already exists.
## Still open for Gate 2 / backend brief
- Revenue basis for per-menu totals (which amount field; how cancelled, unpaid and hold orders count).
- Phase 2: which Insights reports are included in "all", and the backend input/breakdown shape.
- Priority/risk/assignee (registered P0, HIGH, Gyan, backend-blocked).

## Backend brief (2026-12-20)
Phase 1 brief written: `backend_briefs/BACKEND_BRIEF_CR-576_PHASE1_2026-12-20.md`. Owner approved writing it. Not yet sent or answered.
