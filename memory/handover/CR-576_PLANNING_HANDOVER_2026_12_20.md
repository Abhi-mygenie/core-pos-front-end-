# CR-576 handover for the next agent (2026-12-20)

**Task for you:** read `control/AGENT_PROMPT_ALPHA.md`, take the **PLANNING** role, and write the **Gate 2 impact analysis** for CR-576 (Phase 1 only). Keep it short: this is a small frontend change (filter, column, totals) plus **one backend field**. Do not edit code. Ask the owner one question at a time, in plain English.

**CR-576:** report split by food menu. Registered 2026-12-17, P0, HIGH, owner Gyan, `GATE_1_INTAKE - BACKEND-BLOCKED`. Source: owner. Evidence: `evidence/CR-576/menu_management_multi_menu.png` (Menu Management dropdown: Normal, Party, Premium, Aggregator).
Full investigation and decision log: `investigations/CR-576_REPORT_MENU_SPLIT_INVESTIGATION_2026_12_20.md` (read it first).

## Owner decisions (all recorded, 2026-12-20)
1. **One menu per order.** Orders mixing menus are out of scope for now.
2. **Phasing:** Phase 1 = **Order Report Beta**. Phase 2 = **all Insights reports** (list of "all" still to be written by you).
3. **Phase 1 display (option C):** a **Menu filter**, a **Menu column** on each order row (also in the **Excel export**), and **per-menu totals** (orders and revenue) with a separate **"No menu value" line** so lines add up to the report total.
4. **Aggregator menu = aggregator (Swiggy/Zomato) orders.** The existing Platform filter already covers aggregator orders. Owner states this; not verified in data (see below).
5. **Old orders:** the backend **backfills** the menu value. Any row still without a value **displays exactly as today**.
6. **Filter behaviour:** when a menu is selected, rows **with no menu value stay visible** (not hidden).

## What the code and API show (read-only checks, preprod, Normal-menu outlet)
- **Order Report Beta** (`frontend/src/pages/reports-module/OrderReportBetaPage.jsx`): one call `getOrderReportBetaCombined` (`api/services/reportService.js` ~L821) to `daily-order-report-details-combined`, returning `daily_reports[].report[]`, one row per order. Filters are **client-side**: `filters` state (~L310), `applyFilters` (~L178), `extractFilterOptions` (~L210), totals `totalFilteredOrders` / `totalFilteredAmount` (~L560, `getDisplayAmount` ~L89). A Menu filter and per-menu totals fit this pattern **once rows carry a menu value**. Excel export is backend: `exportOrderReportBetaExcel` (`ORDER_REPORT_BETA_EXCEL`).
- **Menu is NOT in the Beta rows today.** 70 row fields checked on 320 rows: no menu or food-for field. Rows have a text `food_name` ("name (qty), ...") and `quantity`. `order_details` lines exist only on some rows (61 of 320, all cancelled) and have `food_id` and `quantity` but **no `food_details` / `food_for`**.
- **Where menu does exist:** each menu item has `food_for` (Normal / Party / Premium / Aggregator). Single-order and running-order responses carry `orderDetails[].food_details.food_for` per line (316 orders, all Normal, none mixed). The product list the app loads is filtered by the employee's `assign_food_menu`, so the frontend cannot reliably map other menus' items. **Do not plan a frontend workaround that guesses the menu from names.**
- **Owner's view:** "everything is already coming in order data". True for single-order and running-order data; **not for the Beta report rows** per the check above. Re-verify with one read-only call before the analysis; if you find a field I missed, record it and drop the backend ask. Ask the owner for a login; do not look for or write credentials in documents.
- **Insights** (`SalesMockup.jsx`, `DailySalesMockup.jsx`, `api/services/insightsService.js`): backend-aggregated `insights-sales` etc.; request has only `from_date` / `to_date`. A menu split needs a **backend input or breakdown**; it cannot be done in the browser. Item level already has a menu filter (CR-475, `ItemConsumptionReportPage.jsx`).
- **Unexplained observation (not investigated):** one call to the Beta endpoint for 30 days returned 320 rows; a later call for 60 days returned 7 rows. The app splits long ranges into chunks (BUG-353, `_splitBetaDateRange`). Check this before trusting any large-range test.

## Not verified
- No real Party / Premium / Aggregator orders were seen (outlet has Normal only). Only 1 Zomato row was found; its menu could not be seen.
- Whether the backend can work out the menu for already-stored orders (backfill) is a question, not a fact.
- Mixed-menu behaviour untested by design (deferred).

## What your Gate 2 should contain (suggested)
- Files touched: `OrderReportBetaPage.jsx` (filter state, `applyFilters`, `extractFilterOptions`, column, totals box), possibly the report transform; nothing in Insights for Phase 1.
- Per-menu totals reuse the amount the page already shows for filtered rows (`getDisplayAmount`), so **no new revenue-basis decision** is expected; confirm in code.
- Risks: Beta page is a hotspot with many filters; Excel export is backend, so the column in Excel depends on the backend; rows without a menu value must render as today.
- Test plan: filter, column, totals add up to the report total including the "No menu value" line, rows without a value stay visible, Excel has the column, aggregator row.
- Backend brief for Phase 1 (plain English): one order-level menu value on every row of the Beta list and the Beta Excel; backfill of old orders; confirm "Aggregator" on aggregator orders. **Written 2026-12-20:** `backend_briefs/BACKEND_BRIEF_CR-576_PHASE1_2026-12-20.md` (M1-M5 and four questions). Not yet sent or answered.
- Phase 2: list the Insights pages and the backend shape; keep as a later brief.

## Still open
- Send the Phase 1 backend brief and wait for the backend's answers (field name, backfill, preprod date).
- Phase 2 scope list; priority/risk/assignee confirmation (P0, HIGH, Gyan carried over).
- Registry/tracker: `control/registry.json` notes updated; **`CR_REGISTRY.md` row for CR-576 not changed in this session.**
