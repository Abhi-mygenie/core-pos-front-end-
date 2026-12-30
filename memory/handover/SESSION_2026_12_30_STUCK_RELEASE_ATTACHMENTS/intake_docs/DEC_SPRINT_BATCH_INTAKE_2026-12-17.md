# Dec Sprint Batch Intake (2026-12-17): 11 owner items

**Role:** INTAKE | **Registered:** 2026-12-17 | **Sprint:** `dec_sprint` | **Client:** ALL (all items)
**Source:** OWNER-REPORTED (in session) | **Severity:** **P0 for all items** (owner override, rationale below)
**Code changes:** none (intake only)

## Owner decisions (2026-12-17)
- OD-1: Client = ALL for every item.
- OD-2: Purchase Orders go into the existing **CR-421**, with the backend brief attached. No new ID. Assignee changes from Parth to Abhishek because the backend is ready.
- OD-3: Role gating + hyperlink clean-up **reopens CR-071** with the Flutter-APK parity scope. No new ID.
- OD-4: **All items are P0.** Owner rationale: "gonna release in this week". The agent's earlier classification is kept in the table under "Agent sev" for traceability.

## Registry summary

| # | ID | Title | Type | Agent sev | Final sev | Risk | Code reality | Duplicate check | Assignee (routing) | Blocked |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | CR-071 (reopened) | Role gating parity with old Flutter APK + messy hyperlink clean-up | CR | P1 | **P0** | CRITICAL (permissions) | PARTIAL: `Sidebar.jsx` `SIDEBAR_PERMISSIONS` + 35 `hasPermission(` call sites; `PermissionGate.jsx` exists (CR-069) | RELATED: CR-068, CR-069, CR-490 | Abhishek (frontend) | Owner doc (Flutter role-module mapping) |
| 2 | CR-569 | Order Report + Order Report Beta: search for an exact order | CR | P2 | **P0** | MEDIUM (filter) | NONE: 0 search refs in `AllOrdersReportPage.jsx` and `reports-module/OrderReportBetaPage.jsx` | DISTINCT | Abhishek (frontend) | No (client-side search on loaded rows; backend param optional) |
| 3 | CR-421 (updated) | Inventory Purchase Orders: create, list, show, update, delete, approve, send, receive, cancel, close | CR | P1 | **P0** | CRITICAL (receive records vendor payments, incl. partial) | NONE: 0 refs to `purchase-order` in `src` | DUPLICATE of CR-421, merged | Abhishek (backend ready) | No (backend brief provided) |
| 4 | CR-570 | Inventory SKU ID per item + FEFO (first-expiry-first-out) consumption | CR | P2 | **P0** | HIGH (stock data) | NONE: 0 refs to `sku` / `fefo` | DISTINCT; RELATED: CR-421 (receive carries `batch` + `expiry_date`) | Parth (Inventory + backend-blocked) | Yes: SKU field + FEFO consumption are backend logic |
| 5 | CR-571 | Order entry: multi-select item cancel | CR | P2 | **P0** | HIGH (order flow) | NONE: single-item cancel only (`OrderEntry.jsx` L183 `cancelItem`, L1617 `orderToAPI.cancelItem`, `CancelFoodModal`) | DISTINCT | Abhishek | Partial: needs a bulk cancel API or a sequential per-item loop (decide at Gate 2) |
| 6 | CR-572 | **[CORRECTED 2026-12-20: print failure feedback, see CR-572_INTAKE_CORRECTION_2026-12-20.md]** was: Order entry: selective KOT print (pick items) | CR | P2 | **P0** | CRITICAL (printing) | PARTIAL: item selection exists only in `ScanOrderPopOut.jsx` (CR-547) | RELATED: CR-547, CR-130 | Abhishek | No (reuse CR-547 pattern) |
| 7 | CR-573 | WhatsApp messages on check-in and other operations through CRM | CR | P2 | **P0** | HIGH (customer data, outbound messages) | NONE for check-in; WhatsApp exists only for payment links (CR-017/CR-164) | RELATED: CR-367 (PMS WhatsApp, backend-blocked), CR-427 (WhatsApp config via CRM) | Parth (PMS + backend-blocked) | Yes: CRM trigger API + templates |
| 8 | BUG-765 | Credit payment + Change Payment Method show only hard-coded Cash/Card/UPI; newly added methods missing | BUG | P1 | **P0** | CRITICAL (settlement) | CONFIRMED: `components/credit/CreditClearanceModal.jsx` L19-22 `ALL_METHODS` = cash/card/upi; `components/reports/PaymentMethodPicker.jsx` L32-34 same | RELATED: BUG-342, CR-483 | Abhishek | Check: whether the settle/change API accepts custom method names |
| 9 | CR-574 | Tab account with several diners: choose whose orders a payment clears (today FIFO only) | CR | P1 | **P0** | CRITICAL (money allocation) | NONE: no diner allocation in `CreditClearanceModal.jsx` / `creditService.js` | RELATED: CR-527 (diner column), CR-526 | Gyan (backend-blocked) | Yes: payment allocation by diner / order ids |
| 10 | CR-575 | Clear credit with a discount | CR | P2 | **P0** | CRITICAL (discount + settlement) | NONE: 0 discount refs in `components/credit/*` | DISTINCT | Gyan (backend-blocked) | Yes: discount on tab clearance + accounting |
| 11 | CR-576 | Sales/order report split by food menu (Normal / Party / Premium / Aggregator) | CR | P2 | **P0** | HIGH (reports) | NONE: menu type is on the user (`assign_food_menu`), not on orders/report transforms | RELATED: BUG-598-B, CR-376 | Gyan (backend-blocked) | Yes: orders/report need a food-menu field |

## Evidence
- CR-071: `evidence/CR-071/role_form_permissions.png` (Add Role form, 53 permissions, Orders & Billing group). Flutter APK role doc not yet provided.
- CR-421: `evidence/CR-421/purchase-order-api-frontend.md` (owner-provided backend brief, 11 endpoints, status lifecycle, error codes).
- BUG-765: `evidence/BUG-765/credit_record_payment_hardcoded_methods.png` (Record Payment shows Cash / Card / UPI only).
- CR-576: `evidence/CR-576/menu_management_multi_menu.png` (Menu Management dropdown: Normal, Party, Premium, Aggregator).
- Others: owner description only. Steps to reproduce are written. Curl: not applicable.
- Confidence: BUG-765 SUSPECTED (agent found in code) + owner screenshot. All others REPORTED.

## CR-421 scope from the backend brief (for Gate 2)
- Base `/api/v2/vendoremployee/inventory/purchase-order/...`
- Statuses: `draft -> approved -> sent -> partially_received / received -> closed | cancelled`
- Settings: `require_po_approval`, `allow_over_receive`, `po_auto_close_on_full_receive`, `po_variance_alert_pct`, `allow_child_direct_vendor_purchase`
- Receive: per-line `received_qty`, `actual_rate`, `batch`, `expiry_date` (must be future); partial payments need at least 2 legs (Cash, Card, UPI, Cash Draw, Unpaid, UPI Drawer, Bank Transfer, Others, TAB); duplicate invoice check
- Out of scope: import/template routes

## Blast radius (quick)
- LARGE: CR-071 (~30 files), CR-421 (new module, about 4-6 new files), CR-574, CR-575
- MEDIUM: CR-569 (2 pages), CR-572 (OrderEntry hotspot + print payload), BUG-765 (2 components + settings source), CR-576
- SMALL to MEDIUM: CR-571 (OrderEntry hotspot + CancelFoodModal)
- Hotspots touched: `OrderEntry.jsx` (CR-571, CR-572), credit components (BUG-765, CR-574, CR-575)

## Release risk flag (agent)
All 11 items are P0 for release this week. 5 of them (CR-570, CR-573, CR-574, CR-575, CR-576) are blocked on backend work, and 6 carry CRITICAL risk, which needs full gates plus E2E regression. Recommended order for Gate 2: BUG-765, CR-569, CR-572, CR-571, CR-421, then CR-071 once the Flutter doc arrives, with the backend-blocked items as soon as their APIs land.

## Open questions for Planning
1. CR-071: share the Flutter APK role-module doc. Which links count as "messy hyperlinks"?
2. CR-569: search by order id only, or also by bill no., phone or table?
3. CR-571: should one cancel reason apply to all selected items, or a reason per item?
4. BUG-765: where are the "newly added" methods configured (admin payment settings)? Does the credit-settle API accept them?
5. CR-574: pick the diner first, or individual orders?
6. CR-575: should a credit discount be a percentage or flat amount? Does it need a permission?
7. CR-573: which operations besides check-in (check-out, booking confirmation, bill)?

## Handover (to PLANNING)
11 items registered or updated: CR-071 (reopened), CR-421 (updated), CR-569 to CR-576, BUG-765. All P0 (owner), client ALL, sprint `dec_sprint`. Next: Planning agent, Gates 2-3, starting with frontend-ready items.
