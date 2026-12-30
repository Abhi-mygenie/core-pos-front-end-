# CR-071 — Role gating parity with the Flutter POS — INTAKE (re-scope, CLOSED)

**Date:** 2026-12-31 | **Role:** INTAKE (Role 1) | **No app code changed. No testing agent.**
**Intake status:** CLOSED 2026-12-31 (owner). **Work starts only after the backend has delivered everything and the delivery is validated (Step 0).**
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
| Status | GATE_1_INTAKE_COMPLETE 2026-12-31 — BACKEND-BLOCKED until Step 0 passes |
| Structure (owner 2026-12-31, final) | One parent CR, planned by screen area in **7 slices**, each function built once in its final form. Five old items are covered by it. CR-579 and CR-571 stay separate. |

**Objective:** every screen, page and button in the web POS obeys the role's permissions, as the old Flutter app does. Rule P-1: one function, one permission.

**Owner decision 2026-12-31 (final for this intake):** CR-071 does not start in parts. It starts once the backend has provided all keys and everything else it owes, and that has been validated. The plan is the one in section 4. The two-wave split recorded earlier the same day is withdrawn; it is kept in section 5 as history only.

## 2. Step 0a — Code reality: PARTIAL (checked 2026-12-31)

- 35 `hasPermission(` call sites in 9 files, 15 distinct keys: `print_icon` (5), `order_cancel` (5), `bill` (4), `order_edit_access` (3), `transfer_table`, `merge_table`, `food_transfer`, `show_daily_report`, `report` (2 each), `update_payment`, `order_unpaid`, `discount`, `customer_management`, `complementary_food`, `clear_payment` (1 each).
- Files: `App.js`, `OrderCard.jsx`, `TableCard.jsx`, `Sidebar.jsx`, `CollectPaymentPanel.jsx`, `OrderEntry.jsx`, `DashboardPage.jsx`, `OrderReportBetaPage.jsx`, `AuthContext.jsx`; guards `PermissionGate.jsx`, `PermissionRoute.jsx`.
- `App.js`: only the report routes use `PermissionRoute` (CR-490). `/settings`, `/menu`, `/employees`, `/credit`, `/day-closure`, `/expenses`, `/expense-setup`, `/restaurant-settings`, `/delivery-management`, `/aggregator/setup`, `/local-printer-setup` and `/dashboard` use `ProtectedRoute` (login only).
- `Sidebar.jsx` `SIDEBAR_PERMISSIONS`: dashboard, day-closure, expenses, credit and pms on `pos`; menu on `menu`; settings on `restaurant_settings`; inventory on `inventory`; reports on `report` or `show_daily_report`; insights on `report`.
- No `CR-071` code marker exists in `frontend/src`. No frozen item is already fully built, except the report route guards (CR-490), which planning must not redo.

## 3. Step 0b — Duplicate and related check

| Item | Result | What happens |
|---|---|---|
| BUG-766 | COVERED by CR-071 Slice 1 | ID kept open; closes with the slice; assignee moved to the CR-071 owner |
| BUG-720 | COVERED by CR-071 Slice 2 | Same |
| BUG-470, BUG-721, CR-396 | COVERED by CR-071 Slice 3 | Same |
| CR-579 (waiter sees only tables in the assigned area) | RELATED, separate (owner 2026-12-31) | Not part of CR-071 |
| CR-571 (multiple-item cancellation with its own permission) | RELATED, separate (owner 2026-12-31) | Not part of CR-071 |
| CR-068, CR-069, CR-070, CR-489, CR-490 | RELATED, already built | No change |
| CR-492, CR-515, BUG-711 | RELATED, QA blocked on a low-rights test login | The Step 0 test logins unblock them; BUG-711's collect-drawer print path falls under the print gate (G-28) in Slice 4 |
| BUG-286 (aggregator prints) | RELATED | Bypass is kept by design (C-02) |
| CR-578 (price column by role) | RELATED, outside Flutter parity | No change |

## 4. The plan (owner approved 2026-12-31)

### Step 0 — Start condition: backend readiness validated (nothing starts before this passes)

| # | Check | How | State on 2026-12-31 |
|---|---|---|---|
| R-1 | All 14 keys A-1 to A-14 in the catalog, exact spelling | Read-only check of `all-role-list` | PASS (one restaurant) |
| R-2 | One-time grants done (section 2 of the brief, Q-4, Q-6, Q-8, Q-16, Q-18, Q-19) | Read-only check of `role-list` and the profile, plus a count from the backend across all restaurants | **NOT DONE** (no role holds a new key; checked 3 times) |
| R-3 | Order flags: payment link sent, child order (Q-14) | Read the order response on preprod | not checked |
| R-4 | Day lock: closed-day status, server time, server enforcement (B-1, B-3, B-4) | Read the responses; try a blocked edit on preprod | not checked |
| R-5 | Server-side enforcement (Q-1, Q-7, Q-9, Q-11) | Try a blocked action with a low-rights login on preprod (owner approval needed; writes) | not checked |
| R-6 | Written answers to Q-1 to Q-19 and V-1 to V-6 | Added to the backend brief | none received |
| R-7 | Test roles and employees on preprod: Manager, Waiter, Captain, Billing, hotel front desk, "no rights", "one key" | Created by the backend / owner team or by the agent with owner go-ahead; logins through the secure key card | not created (4 employees, all Owner) |

### Step 1 — One Impact Analysis for the whole CR (Gate 2)

One document, because the slices share the permission check, the key list and the hotspot files. It replaces `impact/CR-071_IMPACT_ANALYSIS.md` (14 Nov, out of date).

### Step 2 — Build in 7 slices, in this order

Each slice has its own Implementation Plan (Gate 3), owner Gate 4 GO, QA with low-rights logins and owner smoke on preprod.

| # | Slice | Work (frozen item) | Closes |
|---|---|---|---|
| 1 | Role form | Add Role form loads its keys from `all-role-list` and shows every key a role holds (P-1, C-05, C-06) | BUG-766 |
| 2 | Entry points | Block `STATION`, `Delivery`, `Buffet` logins (OD-03); landing rule: `/dashboard` with `order`, else first allowed report, else "No access" (C-10); page guards with the same key as the sidebar item (C-10, 5.10); sidebar on its final keys `order`, `day_closure`, `sattle_report`, `expence`, `expense_setup`, `credit_management`, `pms` (C-01); no link shown to a user who cannot use it (H-1) | BUG-720 |
| 3 | Order and table cards | Edit on `order_edit` (G-11); same gate per button in table view and order view (C-04, C-14); Ready on `Ready`, Serve on `serve` (C-05); Accept / Reject on `confirm_order`, not Swiggy / Zomato (OD-11 / G-14); delivery actions on `assign_online_order` (G-21); cancel blocked after a payment link or for a child order (OD-10); WhatsApp payment-link button on `whatsapp_icon` (G-26); `role_name` = the user's own role type on order APIs (C-08; planning confirms the placement) | BUG-470, BUG-721, CR-396 |
| 4 | Order entry, payment and print | Every manual print on `printer` (C-02); every collect or clear payment on `clear_payment`, including PMS guest-folio checkout (C-03); collect-drawer print path (BUG-711, G-28); POS category panel follows `category_ids`, empty list shows all (OD-08); GST flag accepts `true`, `'true'`, `1` (C-13) | |
| 5 | Settings and Aggregator | Settings items on their own keys; one key per All Settings tab (A-7 to A-14); Restaurant Info on `restaurant_setup`; `/local-printer-setup` on `printer_management` (C-09); Aggregator section and `/aggregator/setup` on `restaurant_settings`; aggregator orders not loaded or shown without `aggregator` (C-11, OD-14) | |
| 6 | Reports, customer, stock | The 4 Customer Intelligence reports need `report` + `customer_management` (C-07); stock recount on `physicalqty_master` (G-57) | |
| 7 | Day lock | Day lock for orders, expenses, purchases and credit (N-01); `expense_edit`, `expense_delete` (A-5, A-6) | |

No React change (decided): C-06, C-12, OD-04, OD-07, OD-09, OD-12, OD-13, OD-19.

### Step 3 — One regression, then release

- Cross-slice regression with every test role, including logout and login as a different role (no data leak between roles).
- Slices 1 to 6 go to production together: one changeover day for restaurants.
- Slice 7 (day lock) is released on its own, because it changes what staff can edit after closing.
- Remove the public review pages `frontend/public/CR-071_*` before the production deploy.

## 5. History: the two-wave split (withdrawn 2026-12-31)

Earlier on 2026-12-31 CR-071 was recorded as Wave 1 (gates on existing keys, could start now) and Wave 2 (waits for the backend). The owner then decided not to start in parts. Reason: the split opens the hotspot files twice and gives users two changeovers. Mapping, for readers of the earlier commit `799e88fc`: Wave 1 items W1-1, W1-2, W1-9, W1-12 are in Slice 2; W1-3, W1-4, W1-5 in Slices 3 and 4; W1-6 in Slice 1; W1-7 in Slice 6; W1-8 in Slice 5; W1-10, W1-11 in Slice 4. Wave 2 items W2-1 in Slice 2; W2-2, W2-5 in Slice 5; W2-3, W2-12 in Slice 7; W2-4 in Slice 4; W2-6, W2-7, W2-9, W2-10, W2-11 in Slice 3; W2-8 in Slice 6.

## 6. Outside CR-071 (listed so they are not lost; not registered now)

Parked notes N-02 (actions inside back-office screens), N-03 (one key per report; `aggregator_report`, `room_report`), N-04 (wallet and loyalty), N-05 (Dashboard Display settings to the server), N-06 (user-defined landing page), N-07 (delivery orders visible only to the assigned employee); OD-18 (settings parity CR); OD-22 (navigation clean-up H-2 to H-6 CR); OD-19 / Q-17 (Billing, `bill_user_view`, prepaid). Separate registered items: CR-579, CR-571.

## 7. Blast radius: LARGE

About 20 files (report section 11). Hotspots: YES — `OrderEntry.jsx`, `CartPanel.jsx`, `CollectPaymentPanel.jsx`, `OrderCard.jsx`, `TableCard.jsx`, `DashboardPage.jsx`, `App.js`, `Sidebar.jsx`. Each hotspot file is opened once, in its slice. Gate 4 GO needs the owner (CRITICAL, 3+ hotspots, order flow, payment, print, auth).

## 8. Evidence

- Source: OWNER-REPORTED (2026-12-17, re-raised 2026-12-30) + AGENT investigation (code read).
- Confidence: CONFIRMED in code; **not tested with a low-rights login**.
- Screenshot: `evidence/CR-071/role_form_permissions.png`. Flutter reference: `evidence/CR-071/flutter_vendor_profile_access_gates.md`.
- Backend verification (read-only, preprod, The Goan Kitchen): `evidence/CR-071/backend_verification_2026-12-31/`.
- Test logins: The Goan Kitchen has 4 employees, all Owner. 13 roles, all "System Protected" and not editable from the app. Low-rights test roles and employees must be created before QA.

## 9. Owner decisions

**Taken 2026-12-31:** one parent CR in 7 slices (section 4); start only after Step 0 passes; slices 1 to 6 released together, day lock separately; five items covered; CR-579 and CR-571 separate; one assignee (Abhishek) for the family; P0 unchanged.

**Still open (none blocks closing the intake; each is needed at the step shown):**

| # | Decision | Needed at |
|---|---|---|
| OD-071-R1 | The `pos` grant rule also gives Day Closure, Expense Setup, Credit Management and Rooms to floor roles that hold `pos` (waiter, captain, delivery, chef). Keep the frozen rule (OQ-6), or grant only to Owner, Manager, Cashier, Billing User? | Step 0 (R-2), before the backend runs the grant |
| OD-071-R2 | Gates on existing keys hide buttons from roles that never had the key ticked. On The Goan Kitchen today: `Ready` is held only by Owner; `serve` by Owner and Delivery Boy; `order_edit` by Owner, Manager, Waiter; `order_cancel` by Owner and Cashier; `customer_management` and `expence` by Owner; `order` is missing on Delivery Boy. System roles cannot be edited from the app. Who reviews roles per restaurant, and are extra grants needed? | Step 0 / before release |
| OD-071-R3 | Reject in the scan / QR pop-up needs `confirm_order` like Accept (agent reading of 2026-12-20, never confirmed). | Slice 3 plan |
| OD-071-R4 | Add the new keys to the default role templates (`role-master-list`) for new restaurants? (V-2) | Step 0 |
| OD-071-R5 | Test roles and employees on preprod: go-ahead, and who creates them. | Step 0 (R-7) |
| OD-071-R6 | Backend dates for the grants, flags and day lock. | Scheduling |
| OD-071-R7 | When to register the parked items of section 6 (default: later). | Nothing |
| OD-071-R8 | The one-release "old OR new key" rule for Print (`printer` OR `print_icon`) and Collect (`clear_payment` OR `bill`) was frozen to soften the changeover (C-02, C-03). If the grants are confirmed everywhere, keep it or go straight to the new key only? Changing it reopens a frozen item. | Slice 4 plan |

## 10. Handover to PLANNING

```
Item CR-071 re-scoped; intake CLOSED. Intake doc at change_requests/CR-071_ROLE_GATING_PARITY_INTAKE.md.
Code reality: PARTIAL.
Duplicate check: covers BUG-766 (Slice 1), BUG-720 (Slice 2), BUG-470, BUG-721, CR-396 (Slice 3); RELATED and separate: CR-579, CR-571.
Severity: P0 (owner). Risk: CRITICAL.
Blast radius: LARGE (~20 files, hotspots: YES).
Evidence: captured (code read + backend verification); no low-rights login tested.
Client: ALL. Assignee: Abhishek.
Owner decisions needed: OD-071-R1 to R8 (none blocks intake).
Next: NOT planning yet. First Step 0 (backend readiness validation, R-1 to R-7).
When Step 0 passes: Planning agent, Gate 2, one Impact Analysis for the whole CR; then Gate 3 per slice.
```
