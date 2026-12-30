# CR-071 — Role gating parity with the Flutter POS — INTAKE (re-scope)

**Date:** 2026-12-31 | **Role:** INTAKE (Role 1) | **No app code changed. No testing agent.**
**Replaces the scope text of:** `change_requests/DEC_SPRINT_BATCH_INTAKE_2026-12-17.md` (CR-071 row). **Entry handover used:** `handover/CR-071_INTAKE_HANDOVER_2026_12_20.md`.
**Master (FROZEN 2026-12-20, not reopened here):** `investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md`.

## 1. Summary

| Field | Value |
|---|---|
| ID | CR-071 (no new ID) |
| Title | Role gating parity with the Flutter POS (one function, one permission) |
| Type | CR |
| Area | Permissions / Security |
| Priority / severity | P0 (unchanged; owner override of 2026-12-17) |
| Risk | CRITICAL (permissions, billing, discount, print, auth). Fast Lane: NO. Planning skip: NO. |
| Client | ALL |
| Assignee | Abhishek (unchanged; frontend work, routing table) |
| Status | GATE_1_INTAKE_COMPLETE 2026-12-31 |
| Structure (owner 2026-12-31) | CR-071 is the single parent, in **two waves**. Five old items are covered by it. CR-579 and CR-571 stay separate. |

**Objective:** every screen, page and button in the web POS obeys the role's permissions, as the old Flutter app does. Rule P-1: one function, one permission.

## 2. Step 0a — Code reality: PARTIAL (checked 2026-12-31)

- 35 `hasPermission(` call sites in 9 files, 15 distinct keys: `print_icon` (5), `order_cancel` (5), `bill` (4), `order_edit_access` (3), `transfer_table`, `merge_table`, `food_transfer`, `show_daily_report`, `report` (2 each), `update_payment`, `order_unpaid`, `discount`, `customer_management`, `complementary_food`, `clear_payment` (1 each).
- Files: `App.js`, `OrderCard.jsx`, `TableCard.jsx`, `Sidebar.jsx`, `CollectPaymentPanel.jsx`, `OrderEntry.jsx`, `DashboardPage.jsx`, `OrderReportBetaPage.jsx`, `AuthContext.jsx`; guards `PermissionGate.jsx`, `PermissionRoute.jsx`.
- `App.js`: only the report routes use `PermissionRoute` (CR-490). `/settings`, `/menu`, `/employees`, `/credit`, `/day-closure`, `/expenses`, `/expense-setup`, `/restaurant-settings`, `/delivery-management`, `/aggregator/setup`, `/local-printer-setup` and `/dashboard` use `ProtectedRoute` (login only).
- `Sidebar.jsx` `SIDEBAR_PERMISSIONS`: dashboard, day-closure, expenses, credit and pms on `pos`; menu on `menu`; settings on `restaurant_settings`; inventory on `inventory`; reports on `report` or `show_daily_report`; insights on `report`.
- No `CR-071` code marker exists in `frontend/src`. No frozen item is already fully built, except the report route guards (CR-490), which planning must not redo.

## 3. Step 0b — Duplicate and related check

| Item | Result | What happens |
|---|---|---|
| BUG-720, BUG-470, BUG-721, CR-396, BUG-766 | COVERED by CR-071 Wave 1 | ID kept open; closes when Wave 1 passes owner smoke; assignee moved to the CR-071 owner |
| CR-579 (waiter sees only tables in the assigned area) | RELATED, separate (owner 2026-12-31) | Not part of CR-071 |
| CR-571 (multiple-item cancellation with its own permission) | RELATED, separate (owner 2026-12-31) | Not part of CR-071 |
| CR-068, CR-069, CR-070, CR-489, CR-490 | RELATED, already built | No change |
| CR-492, CR-515, BUG-711 | RELATED, QA blocked on a low-rights test login | The test logins of section 8 unblock them; BUG-711's collect-drawer print path falls under the Wave 1 print gate (G-28) |
| BUG-286 (aggregator prints) | RELATED | Bypass is kept by design (C-02) |
| CR-578 (price column by role) | RELATED, outside Flutter parity | No change |

## 4. Scope — Wave 1 (uses keys that already exist; can go to PLANNING now)

| # | Work | Frozen in | Covers |
|---|---|---|---|
| W1-1 | Page guards: every page needs the same key its sidebar item uses; redirect by `PermissionRoute` | C-10, 5.10 | BUG-720 |
| W1-2 | Landing after login: `/dashboard`, else the first allowed report, else a "No access" page | C-10, 5.9 | |
| W1-3 | Edit button gate on `order_edit` | G-11 | BUG-470 |
| W1-4 | Table view and order view use the same gate per button: Cancel `order_cancel`; Print `printer` OR `print_icon`; Collect `clear_payment` OR `bill` (the OR form for one release) | C-02, C-03, C-04, C-14 | BUG-721, BUG-711 (G-28) |
| W1-5 | Ready button on `Ready`, Serve button on `serve` | C-05 | CR-396 (frontend) |
| W1-6 | Add Role form loads its keys from `all-role-list` and shows every key a role holds | P-1, C-05, C-06 | BUG-766 |
| W1-7 | The 4 Customer Intelligence reports need `report` + `customer_management` | C-07 | |
| W1-8 | Settings items on their own existing keys (`restaurant_settings`, `delivery_management`, `table_management`, `printer_management`, `employee`); Restaurant Info on `restaurant_setup`; `/local-printer-setup` on `printer_management`; Aggregator section and `/aggregator/setup` on `restaurant_settings` | C-09, C-11 | |
| W1-9 | Block `STATION`, `Delivery` and `Buffet` logins with "Please use the mobile app" | OD-03 | |
| W1-10 | POS category panel follows the employee's `category_ids`; an empty list shows everything | OD-08 | |
| W1-11 | Accept `true`, `'true'` and `1` as GST on | C-13 | |
| W1-12 | H-1 only: no link shown to a user who cannot use it | Section 7, OD-22 | |

No React change (decided): C-06, C-12, OD-04, OD-07, OD-09, OD-12, OD-13, OD-19.

## 5. Scope — Wave 2 (waits for the backend)

| # | Work | Frozen in | Waiting for |
|---|---|---|---|
| W2-1 | Sidebar off `pos`: `order`, `day_closure`, `sattle_report`, `expence`, `expense_setup`, `credit_management`, `pms` (the whole sidebar moves together) | C-01 | Grant of A-1 to A-4; role review for the existing keys (section 9, OD-071-R2) |
| W2-2 | One key per All Settings tab | C-09 | Grant of A-7 to A-14 |
| W2-3 | Expense edit and delete gates | N-01 | Grant of A-5, A-6 |
| W2-4 | Print on `printer` only, Collect on `clear_payment` only (end of the one-release OR form); PMS guest-folio checkout on `clear_payment` | C-02, C-03 | Grants Q-6, Q-8 |
| W2-5 | Aggregator orders not loaded or shown without `aggregator` | C-11, OD-14 | Grant to roles with `order` |
| W2-6 | Accept / Reject on scan, QR and app orders need `confirm_order` (not Swiggy / Zomato) | OD-11 / G-14 | Grant and enforcement Q-16 |
| W2-7 | Delivery order actions need `assign_online_order` when `delivery_assign` is ON | G-21 | Q-18 |
| W2-8 | Stock recount needs `physicalqty_master` | G-57 | Q-19 |
| W2-9 | WhatsApp payment-link button needs the setting AND `whatsapp_icon` | G-26 | Q-15 |
| W2-10 | Cancel blocked when a payment link was sent or the order is a child | OD-10 | Two order flags, Q-14 |
| W2-11 | `role_name` on order APIs is the user's own role type | C-08 | Q-12 |
| W2-12 | Day lock (orders, expenses, purchases, credit) | N-01 | B-1, B-3, B-4 (closed-day status, server enforcement, server time) |

Backend state on 2026-12-31: all 14 keys A-1 to A-14 are in the catalog; no one-time grant is done (brief `backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` section 6; re-checked a third time the same day, no change).

## 6. Outside CR-071 (listed so they are not lost; not registered now)

Parked notes N-02 (actions inside back-office screens), N-03 (one key per report; `aggregator_report`, `room_report`), N-04 (wallet and loyalty), N-05 (Dashboard Display settings to the server), N-06 (user-defined landing page), N-07 (delivery orders visible only to the assigned employee); OD-18 (settings parity CR); OD-22 (navigation clean-up H-2 to H-6 CR); OD-19 / Q-17 (Billing, `bill_user_view`, prepaid). Separate registered items: CR-579, CR-571.

## 7. Blast radius: LARGE

About 20 files (report section 11). Hotspots: YES — `OrderEntry.jsx`, `CartPanel.jsx`, `CollectPaymentPanel.jsx`, `OrderCard.jsx`, `TableCard.jsx`, `DashboardPage.jsx`, `App.js`, `Sidebar.jsx`. Wave 1 alone touches most of the hotspots. Gate 4 GO needs the owner (CRITICAL, 3+ hotspots, order flow, payment, print, auth).

## 8. Evidence

- Source: OWNER-REPORTED (2026-12-17, re-raised 2026-12-30) + AGENT investigation (code read).
- Confidence: CONFIRMED in code; **not tested with a low-rights login**.
- Screenshot: `evidence/CR-071/role_form_permissions.png`. Flutter reference: `evidence/CR-071/flutter_vendor_profile_access_gates.md`.
- Backend verification (read-only, preprod, The Goan Kitchen): `evidence/CR-071/backend_verification_2026-12-31/`.
- Test logins: The Goan Kitchen has 4 employees, all Owner. 13 roles, all "System Protected" and not editable from the app. Low-rights test roles and employees must be created before QA.

## 9. Owner decisions needed

| # | Decision | Blocks |
|---|---|---|
| OD-071-R1 | The `pos` grant rule also gives Day Closure, Expense Setup, Credit Management and Rooms to floor roles that hold `pos` (waiter, captain, delivery, chef). Keep the frozen rule (OQ-6), or grant only to Owner, Manager, Cashier, Billing User? | Wave 2 grant |
| OD-071-R2 | Gates on existing keys hide buttons from roles that never had the key ticked. On The Goan Kitchen today: `Ready` is held only by Owner; `serve` by Owner and Delivery Boy; `order_edit` by Owner, Manager, Waiter; `order_cancel` by Owner and Cashier; `customer_management` by Owner; `expence` by Owner; `order` is missing on Delivery Boy. The roles are system roles and cannot be edited from the app. Who reviews the roles per restaurant, and are extra grants needed before Wave 1 goes live? | Wave 1 release (not planning) |
| OD-071-R3 | Reject in the scan / QR pop-up needs `confirm_order` like Accept (agent reading of 2026-12-20, never confirmed). | Wave 2 planning |
| OD-071-R4 | Add the new keys to the default role templates (`role-master-list`) for new restaurants? | Backend ask V-2 |
| OD-071-R5 | Create test roles and employees on preprod (writes test data): go-ahead, and who creates them. | QA of both waves |
| OD-071-R6 | Release order against the other open sprint items; backend dates for the grants, flags and day lock. | Scheduling |
| OD-071-R7 | When to register the parked items of section 6 (owner default: later). | Nothing |

Reminder: the review pages `frontend/public/CR-071_*` are public and ship with any deploy. Remove them before a production deploy.

## 10. Handover to PLANNING

```
Item CR-071 re-scoped. Intake doc at change_requests/CR-071_ROLE_GATING_PARITY_INTAKE.md.
Code reality: PARTIAL.
Duplicate check: covers BUG-720, BUG-470, BUG-721, CR-396, BUG-766; RELATED and separate: CR-579, CR-571.
Severity: P0 (owner). Risk: CRITICAL.
Blast radius: LARGE (~20 files, hotspots: YES).
Evidence: captured (code read + backend verification); no low-rights login tested.
Client: ALL. Assignee: Abhishek (frontend; owner approved one owner for the family).
Owner decisions needed: OD-071-R1 to R7.
Next: Planning agent, Gate 2 (Impact Analysis) for Wave 1. Wave 2 waits for the backend.
```
