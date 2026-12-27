# CR-071 — Role gating parity with the Flutter POS — Investigation Report

**Role:** INVESTIGATION (no code changed) | **Date:** 2026-12-18 | **Branch:** `20261218_054317`
**Backend brief:** [CR-071 backend brief](CR-071_BACKEND_BRIEF_2026_12_18.html)
**Process note for agents:** `handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (read before continuing this work)
**Status:** FROZEN 2026-12-20 (owner approval; Phase 1 = everything, Phase 2 empty; handover to INTAKE: `handover/CR-071_INTAKE_HANDOVER_2026_12_20.md`; registry updated for BUG-470, CR-396, BUG-721). Frozen: rule P-1, C-01 to C-14, N-01 (day lock). Parked notes: N-02, N-03, N-04, N-05, N-06. Section 9 owner decisions: decided OD-01 to OD-06, OD-10, OD-12, OD-13, OD-14 to OD-17, OD-18, OD-19, OD-20, OD-21, OD-22, G-21 and G-26; answered 2026-12-20: OD-07 (a, no change), OD-08 part 2 (b, empty list shows everything), OD-09 (b, leave as is), OD-11 / G-14 (a, `confirm_order` gates Accept / Reject; not Swiggy / Zomato) and printer points Q-P3 to Q-P6 (recommendations confirmed); parked: N-07 (delivery-order visibility by employee, G-19 / G-20 / E-07); decided: G-57 (a); parked in N-03: R-05 (`room_report`). Nothing is left untaken. **Not frozen on purpose (parked / separate CRs):** N-02 to N-07, OD-18 (settings parity CR), OD-22 (navigation clean-up CR), OD-19 / Q-17 (later phase). **Phase plan (owner, 2026-12-19):** Phase 1 = everything decided, including the backend-dependent work (the owner provides the backend keys); Phase 2 = the four pending items. **2026-12-20: all four answers arrived, so all four are in Phase 1 and Phase 2 is empty;** all non-key backend asks also stay in Phase 1 (owner confirmed 2026-12-20). The document is ready for the owner to freeze. Nothing moves to Intake or Planning until the owner freezes this document.
**Risk:** CRITICAL (permissions, billing, discount, print). **Step budget:** owner approved an extended, end-to-end investigation.

---

## 1. Summary

- The Flutter POS checks **57 permission strings**, **10 employee fields** and about **55 restaurant switches**. The React POS checks **19 permission strings**: 15 in components and 4 more in the sidebar only (`pos`, `menu`, `inventory`, `restaurant_settings`).
- Of the 57 Flutter permission strings: **9 are gated in React in the same sense**, **9 are gated but differently or only partly**, **28 are not gated at all**, and **11 do not apply** because React has no such screen (KDS, token display, delivery-boy app, buffet, beach billing).
- **Route protection is the largest gap.** Only the report routes check a permission. `/menu`, `/settings`, `/restaurant-settings`, `/employees`, `/inventory-*`, `/recipes`, `/expenses`, `/credit`, `/day-closure`, `/aggregator/setup`, `/delivery-management`, `/local-printer-setup` and all `/pms/*` open for any logged-in user who types the URL (BUG-720, still open).
- **There are 14 conflicts inside the current React gating** (section 4). The most serious: React uses `print_icon` for every print where Flutter uses `printer`; the sidebar uses `pos` where Flutter uses `order`, `expence` and others; the Add Role form saves `ready` and `loyalty` while the backend key is `Ready` and `Loyalty`; and the table-view cards (`TableCard`) ignore every permission passed to them.
- **Landing screen:** React sends every user to `/dashboard`. Flutter sends a user without `order` to reports and a billing user to billing.
- **22 owner decisions** are listed in section 9. **State at 2026-12-19:** 18 are decided (OD-01 to OD-06, OD-10, OD-12 to OD-22 except the pending ones below), plus G-21 and G-26. **The 4 items that were pending were answered on 2026-12-20:** OD-07 a (no change), OD-08 part 2 b (empty list shows everything), OD-09 b (leave as is) and OD-11 / G-14 a (`confirm_order` gates Accept / Reject; not Swiggy / Zomato). The document is ready for the owner to freeze. **Also found in the 2026-12-19 revalidation:** G-19 / G-20 / E-07 (delivery-order visibility by employee) are parked as note N-07; G-57 (`physicalqty_master`) is decided (2026-12-19, a: the right to recount stock) and R-05 (`room_report`) is parked under N-03 (2026-12-19, option b). Nothing is left untaken.

Confidence: HIGH for what React does today (read from code, file and line given). HIGH for what Flutter does (taken from the owner's handover; the Flutter source was not available to me). Nothing was tested at runtime with a low-rights login.

---

## 2. Sources

| Source | Path |
|---|---|
| Flutter handover (owner, 2026-12-18) | `evidence/CR-071/flutter_vendor_profile_access_gates.md` |
| Live profile responses (role arrays) | `evidence/BATCH-A-IA/probes_2026_11_14/02_profile.json`, `.../cr495_palmhouse/01_profile.json`, `evidence/BUG-523-PROBE/profile_response.json` |
| Live role catalog (`all-role-list`) | `evidence/BATCH-A-IA/probes_2026_11_14/07_all_role_list.json` |
| CR-071 earlier impact analysis | `impact/CR-071_IMPACT_ANALYSIS.md` |
| Team brief for route keys (unanswered) | `backend_briefs/TEAM_BRIEF_2026_11_19_BUG-720_RESTRICTED_PAGE_GATING.md` |
| Batch 1 permissions handover | `SESSION_HANDOVER_2026-11-20_BATCH1_PERMISSIONS.md` |
| Dec sprint intakes | `change_requests/DEC_SPRINT_BATCH_INTAKE_2026-12-17.md`, `..._INTAKE_2_2026-12-18.md` |
| React code | `frontend/src/` (files and lines cited per row) |

**Bugs and CRs reviewed (21):** CR-041, CR-068, CR-069, CR-070, CR-071, CR-096, CR-396, CR-489, CR-490, CR-492, CR-515, CR-578, CR-579, BUG-286, BUG-330, BUG-470, BUG-538 (with 595, 606, 614, 619), BUG-628, BUG-711, BUG-720, BUG-721, BUG-766.

---

## 3. How gating works today

### 3.1 Flutter
- One list, `role`, on the profile response. Each screen calls `role.contains('exact-string')`. Case-sensitive.
- Restaurant switches on `restaurants[0]` and `restaurants[0].settings`, compared as `'Yes'` / `'No'`.
- Several gates need both a switch and a role (discount, edit lock, delivery assign, post-serve cancel).

### 3.2 React
| Piece | File | What it does |
|---|---|---|
| Permission list | `api/transforms/profileTransform.js` L84 | `permissions = api.role` (same list as Flutter, unchanged) |
| Store | `contexts/AuthContext.jsx` L11, L50-56 | Kept in state and `sessionStorage['permissions']` |
| Check | `AuthContext.jsx` L59-71 | `hasPermission`, `hasAnyPermission`, `hasAllPermissions`. Exact, case-sensitive match |
| Route guard | `components/guards/PermissionRoute.jsx` | Redirects to `/dashboard` when the user lacks any of `requiredAny` |
| Login guard | `components/guards/ProtectedRoute.jsx` | Checks login only |
| Element guard | `components/guards/PermissionGate.jsx` | Hides children. **Not used anywhere in the app** |
| Sidebar map | `components/layout/Sidebar.jsx` L41-52 | One permission per top-level section. Children are not checked |
| Role form | `constants/permissionCatalog.js` | Static list of 53 keys shown in Add Role |

The live role array for an owner login has 50-51 strings. `role[0]` is the role type (`Manager` in all three samples). The backend catalog lists 55 assignable keys and 6 role types: `STATION`, `Waiter`, `Manager`, `Billing`, `Buffet` (shown as "Server Waiter"), `Delivery`.

---

## 4. Conflicts in the existing React gating

These are places where React already gates something but the gate disagrees with Flutter, with the backend, or with another part of React.

| # | Conflict | Evidence | Effect |
|---|---|---|---|
| **C-01** | Sidebar uses `pos` for Dashboard, Day Closure, Expenses, Credit and PMS. Flutter never checks `pos` as a permission; it uses `order` for order screens and `expence` for expenses. | `Sidebar.jsx` L42-51 | A user with `pos` sees Expenses and Day Closure without `expence` / `sattle_report`. |
| **C-02** | React gates **every** print (KOT, bill, reprint) on `print_icon`. In Flutter `printer` is the print gate and `print_icon` is only an extra icon on scheduled orders. React never checks `printer`. | `OrderEntry.jsx` L363, L2912; `CartPanel.jsx` L1357, L1422; `OrderCard.jsx` L1101; `OrderReportBetaPage.jsx` L806 | A role set up for Flutter with `printer` but no `print_icon` cannot print in React, and the reverse. OD-515-C parked this question. |
| **C-03** | `clear_payment` gates "Collect" on pay-later/TAB rows in Orders (Beta). In Flutter it gates the clear/reset-payment control on checkout, and collect is gated by `bill`. | `OrderReportBetaPage.jsx` L841 | Same key, two meanings. |
| **C-04** | `TableCard` ignores permissions. `OrderCard` receives `canCancelOrder`, `canPrintBill`, `canBill` and the rest; `TableCard` receives none of them (corrected 2026-12-18: none of its 4 render sites passes a permission) and checks nothing itself. | `ChannelColumn.jsx` L322 vs L361-400; `DashboardPage.jsx` L2223; `TableSection.jsx` L47; `TableCard.jsx` L55 (prop list), L470, L552, L582, L667, L683, L753, L765 | In table view, Cancel, Print KOT, Collect Bill and Settle show for everyone. In order view the same buttons are gated. BUG-721 covers print and cancel only; bill, settle and collect are a new finding. |
| **C-05** | Add Role form key case. The form offers `ready` and `loyalty`. The backend keys are `Ready` and `Loyalty`, and Flutter checks those exact strings. | `permissionCatalog.js` L20, L31; `07_all_role_list.json` | Ticking these in React saves a key nothing recognises. |
| **C-06** | Add Role form is missing `order_edit_access` and `swiggy_zomato_price`, which the backend offers. `order_edit_access` is the key CR-489 depends on. | `permissionCatalog.js`; `07_all_role_list.json` | The CR-489 override cannot be granted from React. BUG-766 covers the general problem. |
| **C-07** | `canCustomerManage` is computed and never used. | `OrderEntry.jsx` L360 (only occurrence) | `customer_management` looks gated in the registry but gates nothing. |
| **C-08** | API `role_name` parameter. React sends `permissions[0]` (falls back to `Manager`). Flutter sends `Manager` if the list contains `Manager`, otherwise `Waiter`. | `LoadingPage.jsx` L557; `DashboardPage.jsx` L1417, L1679, L1704; `OrderEntry.jsx` L1651; `OrderCard.jsx` L333; `TableCard.jsx` L136 | For a `Billing`, `STATION`, `Delivery` or `Buffet` role React sends that word, which Flutter never sends. Some callers pass nothing and default to `Manager` (`useSocketEvents.js` L106, L134; `AllOrdersReportPage.jsx` L227; `reportService.js` L632), so a waiter can receive the manager's order list. |
| **C-09** | Sidebar children are not checked. Settings is gated on `restaurant_settings`, but its children include Employee Management, Table Management, Printers and Delivery Management, each of which has its own Flutter key. | `Sidebar.jsx` L113-125, L364-367 | A user with `employee` but not `restaurant_settings` cannot reach Employees from the menu; a user with `restaurant_settings` but not `employee` can. |
| **C-10** | Sidebar and routes disagree. The sidebar hides Menu, Settings and Inventory without the key, but the routes behind them check login only. | `Sidebar.jsx` L41-52 vs `App.js` L242-289 | Hidden link, open URL. This is BUG-720. |
| **C-11** | Aggregator section has no sidebar permission at all and its route is login-only. Flutter gates it on `aggregator`. | `Sidebar.jsx` L205 (no entry in L41-52); `App.js` L250 | Visible to everyone. |
| **C-12** | Empty `search_by`. React treats an empty list as "search all four fields" (BUG-586). Flutter shows no search field for a missing entry. | `profileTransform.js` L241; `DashboardPage.jsx` L1249 | Deliberate React choice; listed so the owner can confirm it. |
| **C-13** | `gst_status` type. React accepts only boolean `true`. Flutter compares with the string `'true'`. | `profileTransform.js` L189 | If the backend sends the string, React turns GST validation off. Not a role gate, but a parity risk. |
| **C-14** | Registry says done, code says not. BUG-470 (edit without `order_edit`) and CR-396 are at "Gate 6 awaiting owner smoke" on a backend report, yet React has no `order_edit` check anywhere. | `registry.json`; search for `order_edit` in `src` returns only `order_edit_access` | The owner smoke would fail on the frontend. |

### 4.1 Decision tracker

| Conflict | Topic | Decision | Status |
|---|---|---|---|
| [C-01](CR-071_C-01_2026_12_18.html) | Sidebar uses `pos` | Each section gets its own key: `order`, `day_closure` (new), `sattle_report`, `expence`, `expense_setup` (new), `credit_management` (new), `pms` (new). Stays on `pos` until the new key exists. | **FROZEN 2026-12-18** |
| [C-02](CR-071_C-02_2026_12_18.html) | `print_icon` vs `printer` | One key `printer` for every print (KOT, bill, Print Bill on the payment screen, report reprint). `printer` OR `print_icon` for one release, then `printer` only. Aggregator and auto prints unchanged. | **FROZEN 2026-12-18** (parked earlier the same day) |
| [C-03](CR-071_C-03_2026_12_18.html) | `clear_payment` meaning | `clear_payment` is the one gate for collecting / clearing any payment: running order on the POS, hold, pay-later / TAB, credit, and PMS guest-folio checkout (OQ-4, 2026-12-19). `bill` is Flutter-only; React stops using it. | **FROZEN 2026-12-18** (all 4 confirmations answered) |
| [C-04](CR-071_C-04_2026_12_18.html) | `TableCard` ignores permissions | Table view and order view use the same gate per button: cancel `order_cancel`, Collect Bill / Settle `clear_payment` (C-03), all prints `printer` (C-02). Card tap not gated; the payment screen's collect needs `clear_payment`. BUG-721 widened. | **FROZEN 2026-12-18** |
| [C-05](CR-071_C-05_2026_12_18.html) | Role form key case (`ready`, `loyalty`) | Keys and spelling come from the backend (BUG-766): `Ready`, `serve`. Ready buttons need `Ready`, Serve buttons need `serve`, per-item circle the same; hide when missing. Aggregator unchanged. Backend counts and renames saved lowercase roles. Loyalty taken separately. | **FROZEN 2026-12-18** (Loyalty open) |
| [C-06](CR-071_C-06_2026_12_18.html) | Role form missing keys | No change now. `order_edit_access` check stays (CR-489); the form gets both keys through BUG-766. `swiggy_zomato_price` is Flutter only for now. `order_edit_access`: no React change, form binds the backend key via BUG-766; backend confirms key and Owner / Manager grant (Q-4); owner confirmed 2026-12-19. | **FROZEN 2026-12-18** (OQ-1 confirmed 2026-12-19) |
| [C-07](CR-071_C-07_2026_12_18.html) | `customer_management` unused | The 4 Customer Intelligence reports need `report` + `customer_management`; hide + redirect. Order-screen customer actions stay open (as Flutter). Unused line removed. Future customer edit in these reports gets a new key. Wallet and Loyalty later, together. | **FROZEN 2026-12-18** |
| [C-08](CR-071_C-08_2026_12_18.html) | API `role_name` | **Changed 2026-12-19 (OQ-8):** one shared rule for every caller sends the user's own role type (`Manager`, `Waiter`, `Billing`, `STATION`, `Delivery`, `Buffet`); the backend accepts all 6. Backend to describe what each type returns (Q-12). *(Earlier rule, superseded: `Manager` else `Waiter`, as Flutter.)* | **FROZEN 2026-12-18**, changed 2026-12-19 (backend behaviour question open) |
| [C-09](CR-071_C-09_2026_12_18.html) | Sidebar children not checked | Each Settings item gets its own existing key (`restaurant_settings`, `delivery_management`, `table_management`, `printer_management`, `employee`); section shown if the user has any. In All Settings, Printers / Table Management / Delivery Settings tabs follow their own key; every other All Settings tab gets its own key too (8 new keys, OQ-13, 2026-12-19). Dashboard Display: no key, visible to every logged-in user (device-local, OQ-11; server-side move is note N-05). Missing key: hide the item / tab (OQ-12). `/local-printer-setup` on `printer_management`; `coupon` waits for a screen (OQ-13). | **FROZEN 2026-12-19** (all open questions answered; route protection in C-10) |
| [C-10](CR-071_C-10_2026_12_18.html) | Sidebar and routes disagree (BUG-720) | One rule: every page needs the same key as its sidebar item; a user without it is redirected (existing `PermissionRoute`). Pages with several tabs open with any tab's key. Dashboard Display stays open. Until a new key exists, the page stays on its current key. Where a redirected user lands: Flutter's rule, see the C-10 block (landing function); a configurable landing page is note N-06. | **FROZEN 2026-12-19** |
| [C-11](CR-071_C-11_2026_12_18.html) | Aggregator ungated | `aggregator` key is for orders only. The Aggregator sidebar section and `/aggregator/setup` use `restaurant_settings` for now; a separate setup key later. Aggregator menu follows `menu`, aggregator inventory tab `inventory`, aggregator tabs in reports follow `report` (a dedicated report later gets `aggregator_report`). Without `aggregator`, aggregator orders are not loaded or shown (OD-14 a). One-time grant of `aggregator` to roles with `order`. | **FROZEN 2026-12-19** |
| [C-12](CR-071_C-12_2026_12_18.html) | Empty `search_by` | Keep React's behaviour (empty or missing = all four fields); recorded as a deliberate difference from Flutter. | **FROZEN 2026-12-19** |
| [C-13](CR-071_C-13_2026_12_18.html) | `gst_status` type | React will accept `true`, `'true'` and `1` as GST on (not only boolean `true`). Backend still asked to confirm the type (Q-3). | **FROZEN 2026-12-19** |
| [C-14](CR-071_C-14_2026_12_18.html) | Registry says done, code says not | BUG-470 moves back to open (covered by G-11); CR-396 marked backend done, frontend open; BUG-721 stays open with its widened scope (C-04). Registry edit happens when the whole document is frozen. | **FROZEN 2026-12-19** |

Other frozen items: rule [P-1](CR-071_P-1_2026_12_18.html) (one function, one permission) and [N-01](CR-071_N-01_2026_12_18.html) (day lock). Parked: [N-02](CR-071_N-02_2026_12_18.html) (actions inside the remaining sidebar sections) [N-03](CR-071_N-03_2026_12_18.html) (one key per report in Insights and Daily Report) and [N-04](CR-071_N-04_2026_12_18.html) (Wallet and Loyalty) and [N-05](CR-071_N-05_2026_12_18.html) (move local dashboard settings to the server; separate CR) [N-06](CR-071_N-06_2026_12_18.html) (user-defined landing page) and [N-07](CR-071_N-07_2026_12_18.html) (delivery orders visible only to the assigned employee). Details in section 13.

Backend brief: `backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` ([open the brief](CR-071_BACKEND_BRIEF_2026_12_18.html)).

Printer discussion brief for the owner's team: `backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md` ([open the printer brief](CR-071_PRINTER_TEAM_BRIEF_2026_12_19.html)). Current handover for the next agent: `handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md`. Process note: `handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md`.

---

## 5. Master gate matrix

**Status:** ✅ same as Flutter | 🟡 gated, but partly or differently | ❌ not gated | ➖ not applicable in React.
**Proposed behaviour:** **Hide** (element not rendered) | **Disable** (visible, greyed, "No permission" toast) | **Redirect** (route sends the user away). These are proposals for the owner to accept or change at freeze.

### 5.1 Routes and identity (10)

| ID | Token | Flutter | React today | Status | Proposed gate in React | Behaviour | Linked |
|---|---|---|---|---|---|---|---|
| G-01 | `STATION` | Opens KDS (or token display) | No KDS screen. Not checked. | ➖ | None. **Decided (OD-03, 2026-12-19): a `STATION` login is blocked in React with "Please use the mobile app".** | — | — |
| G-02 | `token_display` | With `STATION`, opens token display | No token display screen. Key is in the role form only. | ➖ | None | — | — |
| G-03 | `Delivery` | Delivery-boy dashboard | No such screen | ➖ | None. **Decided (OD-03, 2026-12-19): a `Delivery` login is blocked with "Please use the mobile app".** | — | — |
| G-04 | `Billing` | Billing dashboard; offline printers only | No billing dashboard. No printer filter (`profileTransform.js` L308-318 keeps all printers). | ➖ / ❌ | Landing rule in 5.9. Printer filter: **decided OD-04 (2026-12-19): skip, deliberate difference from Flutter**. | — | — |
| G-05 | `Waiter` | Splash branch and logo | Not checked | ➖ | None | — | — |
| G-06 | `Manager` | All orders, `role_name=Manager` on APIs | `permissions[0]` sent instead (C-08) | 🟡 | Send the user's own role type from one shared helper used by every caller (changed 2026-12-19, OQ-8; earlier rule `Manager` else `Waiter` superseded). **Frozen in C-08** | n/a (API) | BUG-628 |
| G-07 | `Owner` | Logo only | Not checked | ➖ | None | — | — |
| G-08 | `order` | Main "can take orders" gate. Without it: reports home, no product load, no order tiles | Not checked. Add Order (`Header.jsx` L799), Place Order (`CartPanel.jsx` L1700) and the dashboard are open to all. Sidebar uses `pos` instead (C-01). | ❌ | (a) Landing rule 5.9. (b) Add Order and Place Order need `order`. (c) Sidebar Dashboard entry: `order` (OD-01). | Hide Add Order; Disable Place Order | BUG-470, CR-396 |
| G-09 | `bill` | Collect / pay / bill buttons | `OrderCard.jsx` L1281, `CartPanel.jsx` L1717, `OrderEntry.jsx` L361. **Not** in `TableCard` (C-04). | 🟡 | Add to `TableCard` collect-bill, collect and settle buttons (L667, L753, L765) | Hide | BUG-721 |
| G-10 | `Buffet` | Buffet station filtering | No buffet screens | ➖ | None | — | — |

### 5.2 Order actions (17)

| ID | Token | Flutter | React today | Status | Proposed gate in React | Behaviour | Linked |
|---|---|---|---|---|---|---|---|
| G-11 | `order_edit` | Edit button while the order is not served (status 2 needs `order`) | Not checked anywhere. Opening a running order, adding items and changing quantity are open. | ❌ | Opening a placed order for edit, add item to a placed order, quantity change and item price edit need `order_edit`. New orders need only `order`. | Disable with toast | BUG-470, C-14 |
| G-12 | `order_edit_access` | Edit after bill print, only when `settings.order_edit_access` is Yes | `OrderEntry.jsx` L367-370; `OrderCard.jsx` L128; `TableCard.jsx` L147 | ✅ | Keep. The form gets the key through BUG-766. **Frozen in C-06** | Disable with toast (as today) | CR-489 |
| G-13 | `order_cancel` | Cancel order and item. Blocked when a payment link was sent or the order is a child order | `OrderEntry.jsx` L355-356, L376-386; `OrderCard.jsx` L1115. `TableCard` cancel at L470 not gated. Payment-link and child-order blocks not found. | 🟡 | Add to `TableCard`. Payment-link / child-order rule is OD-10. | Hide | CR-068, CR-515, BUG-721 **OD-10 decided a (2026-12-19): block cancel when a payment link was sent or the order is a child; needs backend flags (Q-14)** |
| G-14 | `confirm_order` | See and confirm unconfirmed orders | Not checked. Accept / confirm buttons (`OrderCard` accept-btn L1061, pos-confirm-btn L1084; `TableCard` confirm-btn L479; scan pop-out) open to all. | ❌ | Accept / Confirm / Reject need `confirm_order` | Hide buttons; order stays visible read-only (OD-11) | — **DECIDED 2026-12-20 (OD-11 a):** only users with `confirm_order` can Accept / Reject unconfirmed scan, QR and app orders (the pop-up and the card buttons); others see the order without the buttons. Not for Swiggy / Zomato orders. See C-04 confirmation block (2026-12-20). |
| G-15 | `Ready` | Ready action | Not checked. `ready-btn` (`OrderCard` L1182, `TableCard` L564) open. | ❌ | Ready button and per-item ready need `Ready` (capital R). **Frozen in C-05** | Hide | C-05 |
| G-16 | `merge_table` | Merge control | `OrderEntry.jsx` L358, L2124; `OrderCard.jsx` L620 | ✅ | Keep | Hide (as today) | — |
| G-17 | `transfer_table` | Move order to another table | `OrderEntry.jsx` L357, L2112; `OrderCard.jsx` L637 | ✅ | Keep. Flutter disables, React hides: accept the difference (OD-12). | Hide (as today) | — **OD-12 decided a (2026-12-19): keep hide** |
| G-18 | `food_transfer` | Move items between orders | `OrderEntry.jsx` L359, L3030; `CartPanel.jsx` L69; `OrderCard.jsx` L787 | ✅ | Keep | Hide (as today) | — |
| G-19 | `delivery_man` | With `delivery_assign` Yes, show only orders assigned to this employee | Not checked. No filtering by employee. | ❌ | When `deliveryAssign` is on and the user has `delivery_man`, show only delivery orders where rider = this employee | Filter list | CR-579 (related idea) **Parked 2026-12-19 (owner, option b): note N-07, next phase.** |
| G-20 | `show_online_order` | With `delivery_assign` Yes, also see unassigned online orders | Not checked | ❌ | Applies with G-19 | Filter list | — **Parked 2026-12-19: N-07 (see G-19).** |
| G-21 | `assign_online_order` | With `delivery_assign` Yes, needed to edit / collect a delivery order | Not checked. Assign / Dispatch buttons open (`OrderCard` L1197-1271, `TableCard` L595-710). | ❌ | When `deliveryAssign` is on: edit, collect and assign-rider on a delivery order need this key | Hide | — **Decided 2026-12-19 (owner, a): when `delivery_assign` is ON, on a delivery order Assign Rider, Reassign, Change, Edit and Collect (with `clear_payment`) need `assign_online_order`, hidden when missing. When OFF nothing changes (Dispatch as today). Backend grant: Q-18.** |
| G-22 | `table_view` | Fetch table list and live table updates | Not checked | ❌ | Table view toggle and table grid need `table_view`; without it the user gets order view only (OD-13) | Hide toggle | — **OD-13 decided (2026-12-19): no change this phase; view managed from Dashboard Display; revisit in N-05** |
| G-23 | `order_unpaid` | Unpaid actions on paid / tab / room | `AllOrdersReportPage.jsx` L607; `OrderReportBetaPage.jsx` L790; `RoomOrdersReportPage.jsx` L385; `CreditCustomerDetailSheet.jsx` L224 | ✅ | Keep | Hide (as today) | CR-515, CR-526 |
| G-24 | `update_payment` | Change payment on a paid order | `AllOrdersReportPage.jsx` L606; `OrderReportBetaPage.jsx` L780 | ✅ | Keep | Hide (as today) | CR-515 |
| G-25 | `print_icon` | Extra print icon on scheduled orders only | Used as the gate for all printing (C-02) | 🟡 | See G-28 and OD-02 | — | CR-515, BUG-711 |
| G-26 | `whatsapp_icon` | WhatsApp share on the order card | Not checked. Button gated only by `settings.whatsappMessage` (`OrderCard.jsx` L149, L1128). | ❌ | Require `whatsapp_icon` in addition to the setting | Hide | CR-017 **Decided 2026-12-19 (owner): a. Sending a payment link is a right: the button (order card and Orders (Beta) modal) needs the setting AND `whatsapp_icon`, hidden when missing. No new key. Risk: roles without `whatsapp_icon` lose the button; backend to confirm the key (Q-15).** |
| G-27 | `BAR` | KDS label "Making" | No KDS | ➖ | None | — | — |

### 5.3 Money, print and discount (4)

| ID | Token | Flutter | React today | Status | Proposed gate in React | Behaviour | Linked |
|---|---|---|---|---|---|---|---|
| G-28 | `printer` | Print bill, KOT and receipt | Not checked (C-02) | ❌ | Recommended: KOT, bill and reprint need `printer`; keep `print_icon` only for the print icon on order cards (OD-02) | Hide | CR-515, BUG-711, BUG-721, BUG-286 |
| G-29 | `clear_payment` | Clear / reset payment on checkout (also shown with `bill`) | Used for "Collect" on pay-later rows (C-03). No clear-payment control gated in `CollectPaymentPanel`. | 🟡 | OD-05: keep React meaning, or move Collect to `bill` and use `clear_payment` for clearing a payment | Hide | CR-515 |
| G-30 | `discount` | Needed only when `role_base_discount` is Yes | `CollectPaymentPanel.jsx` L92-93, L1566, L1670 | ✅ | Keep | Hide (as today) | BUG-538, 595, 606, 614, 619 |
| G-31 | `complementary_food` | Complimentary controls on payment screens | `CollectPaymentPanel.jsx` L90, L2193, L2233, L2587, L2629. Existing comp lines read-only (OD-492-A). | ✅ | Keep. QA still blocked on a test account. | Hide / read-only (as today) | CR-492 |

### 5.4 Reports (14)

React has two report keys in use: `report` (everything) and `show_daily_report` (Order Report only, CR-490). No per-report key is checked.

| ID | Token | Flutter section | React screen it would map to | Status | Behaviour |
|---|---|---|---|---|---|
| G-32 | `report` | Main report entry | Reports and Insights sections; all report routes | ✅ | Hide + Redirect (as today) |
| G-33 | `report_summery` | Report summary | Sales Summary `/reports/summary`; Insights Dashboard | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-34 | `revenue_report` | Revenue report row | Insights > Sales group (Sales Overview, Daily, Hourly, Day-of-Week, Channel) | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-35 | `revenue_report_average` | Average revenue block | Average tiles inside Insights Dashboard / Sales | ❌ | Hide block **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-36 | `sales_report` | Sales charts | Items Ledger, Item Sales, Variation & Addon, Sales Audit | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-37 | `cancellation_report` | Cancellation block | Cancellations, Item Cancel Detail | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-38 | `consumption_report` | Consumption block | Consumption Report, Item Consumption, Ingredient Movement | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-39 | `waiter_revenue_report` | Waiter-wise revenue | Server Performance, Cashier Activity | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-40 | `wastage_report` | Wastage | No wastage report screen found | ➖ | — |
| G-41 | `pl_report` | Profit and loss | P&L Report `/reports-module/profit-loss` | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-42 | `sattle_report` | Settlement / day-settle | Settlement Report, Cashier Settlement, Day Closure `/day-closure` (today on `pos`) | ❌ | Hide + Redirect **Parked: N-03 (one key per report), decided 2026-12-19 to be taken after C-14 and sections 5-9.** |
| G-43 | `expence` | Expense module | Expenses, Expense Setup (today on `pos`), Expense Report | 🟡 | Hide + Redirect **Decided in C-01: `expence` for Expenses; Expense Setup on `expense_setup`.** |
| G-44 | `aggregator` | Aggregator orders, menu, reports | Aggregator section, `/aggregator/setup`, aggregator orders on the dashboard | ❌ | Hide + Redirect; order fetch is OD-14 |
| G-45 | `swiggy_zomato_price` | Amount on Swiggy / Zomato cards | Item price on aggregator cards. Code has a "permission guard placeholder" comment (`OrderCard.jsx` L809). | ❌ | Flutter only for now; no React change. **Frozen in C-06** |

The React report-to-key mapping above is my proposal. React has about 45 report screens and Flutter has about 12 sections, so the mapping is a judgement call. **OD-06** asks the owner to confirm it or to keep the simple two-key model.

### 5.5 Back office (12)

| ID | Token | Flutter | React today | Status | Proposed gate in React | Behaviour | Linked |
|---|---|---|---|---|---|---|---|
| G-46 | `menu` | Menu management | Sidebar ✅ (`Sidebar.jsx` L45). Route `/menu` login-only. | 🟡 | Route guard | Redirect | BUG-720 |
| G-47 | `employee` | Employee management | Sidebar child under Settings (parent key only). Route `/employees` login-only. | ❌ | Sidebar child + route guard. **Sidebar part frozen in C-09** | Hide + Redirect | BUG-720 (PII) |
| G-48 | `inventory` | Inventory module | Sidebar ✅ (L49). Routes `/inventory-*`, `/recipes` login-only. | 🟡 | Route guard on all inventory routes and `/recipes` | Redirect | BUG-720, CR-421, CR-570 |
| G-49 | `customer_management` | CRM / customers | Declared, unused (C-07). No standalone customer screen in the sidebar. | ❌ | **Frozen in C-07:** gates the 4 Customer Intelligence reports (with `report`). Order-entry customer actions stay open | Hide + Redirect | — |
| G-50 | `coupon` | Coupon setup | No coupon setup screen found (only reports and settings toggles) | ➖ | Gate if a screen is added | — | — |
| G-51 | `Loyalty` | Loyalty setup | No loyalty setup screen found | ➖ | Gate if a screen is added. Fix key case (C-05). | — | — |
| G-52 | `restaurant_settings` | Restaurant settings | Sidebar ✅ (L48). Routes `/settings`, `/restaurant-settings`, `/visibility/status-config` login-only. | 🟡 | Route guard | Redirect | BUG-720 |
| G-53 | `delivery_management` | Delivery management | Sidebar child, not checked. Route login-only. | ❌ | Sidebar child + route guard. **Sidebar part frozen in C-09** | Hide + Redirect | — |
| G-54 | `printer_management` | Printer management | Sidebar child "Printers", not checked. `/local-printer-setup` login-only. | ❌ | Sidebar child + route guard + Printers tile inside Settings. **Sidebar and tab frozen in C-09** | Hide + Redirect | — |
| G-55 | `table_management` | Table management | Sidebar child, not checked. Lives inside `/settings`. | ❌ | Sidebar child + Table Management tile inside Settings. **Frozen in C-09** | Hide | CR-060 |
| G-56 | `virtual_wallet` | Wallet controls in customer management | Not checked | ❌ | Wallet top-up / adjust controls need the key (OD-15) | Hide | — **Parked: N-04 (Wallet and Loyalty).** |
| G-57 | `physicalqty_master` | Physical-quantity fields on add stock; sent on the stock POST | Sent when a physical quantity is entered, regardless of role (`inventoryTransform.js` L221-228) | ❌ | Show physical-quantity fields and send `true` only with the key | Hide fields | — **Decided 2026-12-19 (owner, a): the right to recount / audit stock. The Stock Audit recount and the sub-recipe recount need `physicalqty_master`, hidden without it; `physicalqty_master: true` is sent only with it. Adding stock stays open to `inventory`. Backend grant: Q-19.** |

### 5.6 Keys React uses that are not in the Flutter document (6)

| ID | Key | Where React uses it | Backend sends it? | Note |
|---|---|---|---|---|
| R-01 | `pos` | Sidebar gate for 5 sections (C-01) | Yes (role list and a root `pos` field) | Flutter does not gate on it |
| R-02 | `food` | Role form only. Was the item-cancel gate until CR-515 moved it to `order_cancel`. | Yes | Not used **No action: not used.** |
| R-03 | `serve` | Role form only. Serve buttons are open (`OrderCard` L1245, `TableCard` L651). | Yes | Serve button and per-item served need `serve`. **Frozen in C-05** (answers OD-16) |
| R-04 | `restaurant_setup` | Role form only | Yes | Proposed: gate "Restaurant Setup" `/restaurant-settings` (OD-17) **Decided in C-09 / OQ-13: `restaurant_setup` is used for the Restaurant Info tab; the sidebar Restaurant Setup item stays on `restaurant_settings` (OD-17).** |
| R-05 | `room_report` | Role form only | Yes | Proposed: gate Room Orders report and Room Transfers **Parked 2026-12-19 (owner, option b): with the per-report keys in N-03; `room_report` is a candidate key for the Room Orders and Room Transfers reports.** |
| R-06 | `show_daily_report` | Sidebar and `/reports/audit` | Yes (module 106) | CR-490, working |

### 5.7 Employee-level fields (10)

| ID | Field | Flutter | React today | Status | Proposal |
|---|---|---|---|---|---|
| E-01 | `role` | The permission list | `permissions` | ✅ | Keep |
| E-02 | `role_name` | KDS station identity | Display only (`Sidebar.jsx` L910) | ➖ | None (no KDS) |
| E-03 | `station_role` | Buffet station list | Not read | ➖ | None |
| E-04 | `default_user` | With `printing_option` Fixed, this user prints | Parsed as `isDefaultUser` (`profileTransform.js` L96), **zero consumers** | ❌ | OD-07 decided 2026-12-20 (a): not applicable; React stays as it is (print agents decide) |
| E-05 | `bill_user_view` | Billing experience without the `Billing` role | Only in the employee edit form | ❌ | Landing rule 5.9 |
| E-06 | `edc_user` | Pine Labs on-device payment | Not read | ➖ | None unless EDC is planned for React |
| E-07 | `emp_id` | Limits orders, prints and delivery to this person | Sent in payloads. No visibility filter found. | 🟡 | Needed for G-19 to G-21 **Parked 2026-12-19: N-07 (see G-19).** |
| E-08 | `category_ids` | Only these menu categories are shown | Not applied to the POS menu | ❌ | Filter the category panel by `category_ids` **OD-08 decided 2026-12-20: React applies it; an empty list shows every category (owner confirmed with the team that Flutter does the same: all categories show until a category is selected)** |
| E-09 | `auto_kot_id` | Only listed employees auto-print aggregator KOT / bill | Config screen only. The runtime pop-out reads the restaurant flags and not the allow-list (`AggregatorOrderPopOut.jsx` L69). | ❌ | **Decided 2026-12-20 (OD-09 b): leave as it is** (every device that receives the order may auto-print; duplicates possible). Not applied in React |
| E-10 | `employee_last_order_id` | Offline order numbering | Not read | ➖ | None (no offline orders) |

### 5.8 Restaurant and settings switches

"Used" means the value reaches a runtime decision in React. "Settings screen only" means it can be edited in React but nothing reads it at runtime.

**Navigation and order modes**

| ID | Key | React today | Status |
|---|---|---|---|
| S-01 | `restaurant_type` (buffet) | Not read | ➖ no buffet |
| S-02 | `order_payment_type` | Settings screen only | ❌ (landing rule 5.9) |
| S-03 | `dine_in` | Used (`Header.jsx` L83, `DashboardPage`) | ✅ |
| S-04 | `delivery` | Used | ✅ |
| S-05 | `take_away` | Used | ✅ |
| S-06 | `def_ord_status` | Used (`defaultOrderStatus`) | ✅ |
| S-07 | `confirm_order_show_tab` | Settings screen only. The dashboard always has a "confirm" filter (`DashboardPage.jsx` L1231). | ❌ |
| S-08 | `search_by` | Used; empty-list default differs (C-12) | 🟡 |
| S-09 | `settelment_report` | Settings screen only. Day Closure shows on `pos`. | ❌ |
| S-10 | `show_popular_category` | Used | ✅ |

**Who sees which orders**

| ID | Key | React today | Status |
|---|---|---|---|
| S-11 | `delivery_assign` | Switches the button label Assign / Dispatch only (`OrderCard.jsx` L132) | 🟡 (see G-19 to G-21) **G-21 decided: `assign_online_order` gate when `delivery_assign` is ON.** |
| S-12 | `cancle_post_serve` | Used with `order_cancel` (`OrderEntry.jsx` L384) | ✅ BUG-330 |
| S-13 | `billing_emp` | Not read | ➖ no billing home |

**Printing**

| ID | Key | React today | Status |
|---|---|---|---|
| S-14 | `printing_option` | Station config screen only | ➖ / OD-07 (decided 2026-12-20: not applicable) |
| S-15 | `print_kot` | Used (`autoKot`) | ✅ |
| S-16 | `billing_auto_bill_print` | Used (`autoBill`) | ✅ |
| S-17 | `show_address_on_bill` | Not found at runtime | ❌ (print payload, not a role gate) |
| S-18 | `list_serve_item` | Settings screen only | ➖ layout only |

**Payment**

| ID | Key | React today | Status |
|---|---|---|---|
| S-19 | `pay_upi`, `pay_cash`, `pay_cc`, `pay_tab` | Used | ✅ |
| S-20 | `payment_types` (prepaid / postpaid) | Used (BUG-672) | ✅ |
| S-21 | `dynamic_upi_value` | Settings screen only | ❌ |
| S-22 | `show_user_gst` | Used only in room check-in | 🟡 |
| S-23 | `gst_status` | Used; type differs (C-13). **Frozen in C-13: accept `true`, `'true'`, `1`** | 🟡 |
| S-24 | `total_round` | Used | ✅ |

**Charges, rooms, check-in**

| ID | Key | React today | Status |
|---|---|---|---|
| S-25 | `tip` | Used (`CollectPaymentPanel.jsx` L483) | ✅ |
| S-26 | `surcharge` | Not read | ❌ |
| S-27 | `service_charge`, `auto_service_charge` | Used | ✅ |
| S-28 | `complementary` | Not read (OD-492-C still open) | ❌ |
| S-29 | `room` | Used | ✅ |
| S-30 | `guest_details`, `booking_details`, `room_gst_applicable` | Used (`checkInFlags`) | ✅ |
| S-31 | `member_id` | Not read | ❌ |
| S-32 | `show_ac_non_menu` | Settings screen only | ❌ |
| S-33 | `food_level_notes` | Settings screen only at restaurant level | ❌ |
| S-34 | `show_food_varriance` | Settings screen only | ❌ |
| S-35 | `inventory`, `inventory_negative` | Not sent from a runtime decision | ❌ |

**`settings` object**

| ID | Key | React today | Status |
|---|---|---|---|
| S-36 | `role_base_discount` | Used | ✅ |
| S-37 | `is_coupon` | Used | ✅ |
| S-38 | `is_loyality` | Used (also behind an internal flag) | ✅ |
| S-39 | `is_customer_wallet` | Used | ✅ |
| S-40 | `aggregator_auto_kot`, `aggregator_auto_bill`, `..._stage` | Used, without the employee allow-list (E-09) | ✅ **OD-09 decided 2026-12-20 (b): leave as is.** |
| S-41 | `auto_dispatch` | Sent on place order | ✅ |
| S-42 | `auto_paid` | Settings screen only | ❌ |
| S-43 | `use_token` | Used | ✅ |
| S-44 | `cancel_note_mandatory` | Used | ✅ |
| S-45 | `order_edit_access` | Used | ✅ |
| S-46 | `restaurant_for` | Used | ✅ |
| S-47 | `short_code` | Settings screen only | ❌ |
| S-48 | `kot_language` | Settings screen only | ❌ |

The ❌ rows in 5.8 are feature switches, not role gates. They are listed because the owner asked for full parity. **OD-18** asked whether they stay inside CR-071 or become a separate CR, since each one changes a different screen. **Decided 2026-12-19 (a): a separate "settings parity" CR; these ❌ rows are its backlog.**

### 5.9 Landing screen after login

| Condition | Flutter sign-in | Flutter splash (reload) | React today | Proposal for React |
|---|---|---|---|---|
| `STATION` (+ `token_display`) | KDS / token display | KDS / token display | `/dashboard` | OD-03 decided 2026-12-19: login blocked, "Please use the mobile app" |
| `Delivery` | Delivery dashboard | Delivery dashboard | `/dashboard` | OD-03 decided 2026-12-19: login blocked, "Please use the mobile app" |
| `Billing` or `bill_user_view` Yes | Billing dashboard | Beach billing (also for prepaid) | `/dashboard` | **OD-19 decided 2026-12-19: no change now.** `/dashboard`; QSR mode, order taking and the default view are managed from Dashboard Display (device-local). `Billing` and `bill_user_view` are employee-level; `order_payment_type` (prepaid) is restaurant-level. Backend / Flutter question Q-17; later phase (N-05, N-06) |
| No `order` | Reports (`PrintReport`) | Reports | `/dashboard` | Send to the first report the user may open. If none, show a "no access" page |
| Has `order` | Table view | Table view | `/dashboard` | `/dashboard` |
| Buffet restaurant | Buffet home | Buffet home (wins over role) | `/dashboard` | ➖ |

React code: `LoginPage.jsx` L89 always goes to `/loading`; `LoadingPage.jsx` L170-175 always goes to `/dashboard` or the URL the user asked for. `PermissionRoute` also redirects to `/dashboard`. So a user without `order` has nowhere else to go today.

**Flutter inconsistencies, for owner decision (not copied):**

| # | Inconsistency | Proposal |
|---|---|---|
| F-1 | Sign-in and splash check roles in a different order | React has one path (login and reload both pass through `/loading`). Use one rule. |
| F-2 | Password reset ignores `token_display` and never sends a no-`order` user to reports | Use the same single rule after password reset |
| F-3 | Splash opens billing for `order_payment_type = prepaid`; sign-in does not | OD-19 |
| F-4 | Admin "login as restaurant" has its own order | React restaurant picker goes through `/loading`, so the single rule applies |
| F-5 | Splash requires `Waiter` or `Manager`; sign-in does not | Do not require them |

### 5.10 Route guards (App.js)

| Route | Today | Proposed key(s) |
|---|---|---|
| `/dashboard` | Login only | `order` (see 5.9) |
| `/reports/audit` | `report` or `show_daily_report` | Keep |
| `/reports/summary`, `/reports/rooms`, `/reports-module/*` | `report` | Keep, plus per-report keys if OD-06 = yes |
| `/menu` | Login only | `menu` |
| `/settings` | Login only | any of `restaurant_settings`, `table_management`, `printer_management` (tiles gated inside) |
| `/restaurant-settings` | Login only | `restaurant_settings` (or `restaurant_setup`, OD-17) |
| `/visibility/status-config` | Login only | `restaurant_settings` |
| `/delivery-management` | Login only | `delivery_management` |
| `/local-printer-setup` | Login only | `printer_management` |
| `/aggregator/setup` | Login only | `aggregator` |
| `/employees` | Login only | `employee` |
| `/expenses`, `/expense-setup` | Login only | `expence` |
| `/credit` | Login only | OD-20 (no Flutter key; today sidebar `pos`) |
| `/day-closure` | Login only | `sattle_report` (and `settelment_report` switch, OD-21) |
| `/inventory-*`, `/recipes` | Login only | `inventory` |
| `/pms/*` (13 routes) | Login only | OD-20 (no Flutter key; today sidebar `pos` + `features.room`) |

This table answers the unanswered team brief for BUG-720, using the Flutter keys. **The final key per route is the C-10 table in section 13** (decided 2026-12-19, using the new keys and the C-09 tab keys). Rows here are the earlier proposal.

### 5.11 Sidebar

| Section | Today | Proposed |
|---|---|---|
| Dashboard | `pos` | `order` |
| Day Closure | `pos` | `sattle_report` |
| Expenses | `pos` | `expence` |
| Menu Management | `menu` | Keep |
| Credit Management | `pos` | OD-20 |
| Daily Report (parent) | `report` or `show_daily_report` | Keep; children by per-report key if OD-06 = yes |
| Settings (parent) | `restaurant_settings` | Show if the user has any child's key |
| — Restaurant Setup | parent only | `restaurant_settings` / `restaurant_setup` |
| — Delivery Management | parent only | `delivery_management` |
| — Table Management | parent only | `table_management` |
| — Printers | parent only | `printer_management` |
| — Employee Management | parent only | `employee` |
| — Dashboard Display | no key; visible to every logged-in user (OQ-11, N-05) | none |
| — All Settings | tab-level keys (OQ-13): `restaurant_setup`, `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `restaurant_settings` (General), `service_charge`, `order_alerts`, `test_notifications`, plus `printer_management`, `table_management`, `delivery_management` | `restaurant_settings` for the section |
| Inventory | `inventory` | Keep |
| Insights | `report` | Keep; children by per-report key if OD-06 = yes |
| Aggregator | none | `restaurant_settings` for the section and the setup page (C-11, 2026-12-19); `aggregator` is for orders only; a setup key later |
| Rooms & Reservations | `pos` + room feature | OD-20 |

---

## 6. Bug and CR map

| Item | Registry status | What the code shows | Gates | Action |
|---|---|---|---|---|
| **CR-071** | Reopened, Gate 1 | Partial | All | This document |
| CR-068 cancel rights | Closed | In place, except `TableCard` | G-13 | Covered by BUG-721 |
| CR-069 / CR-070 role CRUD | QA pass | In place; catalog static | C-05, C-06 | BUG-766 |
| CR-489 edit lock | QA pass | In place | G-12 | Add key to role form |
| CR-490 daily report only | QA pass | In place | G-32, R-06 | None |
| CR-492 comp rights | QA blocked | In place | G-31 | Needs a test login |
| CR-515 Orders (Beta) rights | QA blocked | In place; reprint key parked | G-23, G-24, G-25, G-29 | OD-02, OD-05 |
| BUG-711 reprint without right | QA blocked | Visible reprint gated; collect-drawer print path has no check (`CollectBillPanelDrawer.jsx`, no permission read) | G-28 | Fold into G-28 |
| BUG-538 (+595, 606, 614, 619) role discount | QA pass | In place | G-30 | None |
| BUG-330 post-serve cancel | QA pass | In place | S-12 | None |
| BUG-286 aggregator print bypass | QA pass | Aggregator prints skip the print key by design | G-28 | Keep the bypass |
| **BUG-470** edit without right | Gate 6 smoke | **No frontend gate exists** | G-11 | Registry drift (C-14) |
| **CR-396** waiter scoped serve | Gate 6 smoke | No frontend code | G-19, R-03 | Registry drift (C-14) |
| **BUG-720** route bypass | Gate 1, blocked on key mapping | Open | 5.10, C-10 | Rule frozen in C-10 (2026-12-19): every page needs the same key as its sidebar item. Redirect target still to decide. |
| **BUG-721** TableCard print / cancel | Gate 1 | Open, and wider than reported (C-04) | G-09, G-13, G-28 | Widen scope |
| **BUG-766** role form not dynamic | Gate 1 | Open | C-05, C-06 | Fix before or with CR-071, otherwise roles cannot be configured correctly |
| BUG-628 dispatch `role_name` | Implemented | Uses `permissions[0]` | C-08, G-06 | Moves to the C-08 rule |
| CR-578 price column by role | Gate 1 | No code | New key needed | Outside Flutter parity |
| CR-579 waiter area | Gate 1, backend blocked | No code | Related to G-19 | Outside Flutter parity |

---

## 7. "Messy hyperlink clean-up": what it means

The owner asked for this to be explained. The phrase was recorded in the 17 Dec intake as part of CR-071 with the question "which links count as messy?" and was never defined. No list of links exists anywhere in memory.

My reading, from the code, is that it refers to the **sidebar links**, which have these problems:

| # | Problem | Examples |
|---|---|---|
| H-1 | Links shown to users who cannot use them (hidden section, open URL, or the reverse) | Section 5.10 and 5.11 |
| H-2 | Several links open the same page | Table Management, Printers and All Settings all open `/settings` |
| H-3 | Old and beta versions listed side by side | Order Report and Orders (Beta); Food Court and Food Court Beta; Customer Intelligence and its Beta; Guest vs Registered and its Beta; Front Desk and Front Desk (Beta) |
| H-4 | A very long Insights list with unclear status | 47 sidebar links open `/reports-module/*`. Most render components named `*Mockup`; CR-011 records them as built on live endpoints, but I did not check each one for real data |
| H-5 | The same report under two sections | Settlement Report sits under Daily Report but its route is under Insights; Expense Report likewise |
| H-6 | Redirect-only and preview routes left in the router | `/reports`, `/reports/all-orders`, `/inventory-purchase`, `/inventory-physical`, and 11 `/reports-module/*/preview` routes |

H-1 is role gating and is covered by this document. H-2 to H-6 are navigation tidy-up and do not depend on roles. **OD-22** asked the owner to confirm this reading and decide whether H-2 to H-6 stay in CR-071 or become a separate CR. **Decided 2026-12-19: H-2 to H-6 go to a separate navigation clean-up CR in the next phase; H-1 stays here.**

---

## 8. Backend points to confirm

| # | Question | Why |
|---|---|---|
| B-1 | (= brief Q-1) Does the backend enforce these permissions on its APIs, or is the frontend the only gate? | CR-492 found `complementary_food` is not enforced server-side. If the same holds elsewhere, hidden buttons are the only protection and a direct API call bypasses them. |
| B-2 | (= brief Q-12, Q-2 merged into it) Which `role_name` values the order APIs accept. Answered by the owner: all 6 types | C-08 (rule changed: the user's own role type) |
| B-3 | (= brief Q-3) Is `gst_status` sent as a boolean or the string `'true'`? | C-13 (React will accept `true`, `'true'`, `1`) |
| B-4 | Is there a permission key for Credit, PMS and Purchase Orders, or should new keys be added? | OD-20 (decided in C-01: new keys `credit_management`, `pms`; brief A-3, A-4) |
| B-5 | (= brief Q-4) Does `order_edit_access` exist in every restaurant's catalog? Owner logins in the samples do not have it. | When the setting is switched on, the owner is locked out of editing printed orders. |

**Update 2026-12-19:** the full, current list of backend and team questions is brief section 4, **Q-1 to Q-18** (`TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md`), plus the printer questions Q-P1 to Q-P6 (`CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`). B-1 to B-5 above are the first five of them.

---

## 9. Owner decisions needed to freeze

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **OD-01** | Sidebar and Dashboard: replace `pos` with the Flutter keys? | a) Replace b) Keep `pos` c) Require both | a. **Decided in C-01 (2026-12-18): replaced, with new keys; `pos` stays until a new key exists** |
| **OD-02** | Print gate | a) `printer` for all printing, `print_icon` only for the card icon (Flutter) b) Keep `print_icon` for everything c) Either key allows printing | c for one release, then a. Roles set up for either app keep working. **Decided in C-02: `printer` is the one key for every print; `print_icon` or `printer` accepted for one release** |
| **OD-03** | `STATION`, `Delivery`, `Buffet` logins in React | a) Block with "use the mobile app" b) Let them in as today | a **Decided 2026-12-19 (owner): a. React blocks these logins with "Please use the mobile app".** |
| **OD-04** | Billing users see offline printers only | a) Copy b) Skip (React uses printer agents) | b **Decided 2026-12-19 (owner): b. Skip; deliberate difference from Flutter, React prints through print agents.** |
| **OD-05** | `clear_payment` meaning | a) Flutter meaning; Collect moves to `bill` b) Keep React meaning | a. **Decided in C-03: `clear_payment` is the one gate for collecting and clearing any payment; `bill` or `clear_payment` accepted for one release** |
| **OD-06** | Per-report keys | a) Apply the mapping in 5.4 b) Keep `report` + `show_daily_report` only | a, after the owner checks the mapping. **Decided in C-07 / N-03: parked until after C-14 and sections 5-9; `report` + `show_daily_report` stay for now** |
| **OD-07** | `default_user` and `printing_option` | a) Not applicable b) Implement | a **DECIDED 2026-12-20 (a): leave React as it is; the print agents decide which device prints (printer brief Q-P1).** |
| **OD-08** | `category_ids` empty list | a) Hide all categories (Flutter) b) Show all | b. Safer: an unconfigured employee can still sell. **DECIDED 2026-12-20 (b): React applies `category_ids`; an employee with an empty list sees all categories. The owner confirmed with the team that Flutter behaves the same (all categories show until one is selected). Brief Q-13 answered.** |
| **OD-09** | Aggregator auto-print allow-list (`auto_kot_id`) | a) Implement b) Skip | **DECIDED 2026-12-20 (b): leave as it is.** Every device that receives an aggregator order may auto-print it; duplicates are possible (printer brief Q-P2). The agent had recommended a. |
| **OD-10** | Cancel blocked when a payment link was sent or the order is a child | a) Copy b) Skip | a **Decided 2026-12-19 (owner): a. Copy the rule: cancel is blocked while a payment link is pending and for child orders. Needs the backend to expose a "payment link sent" flag and a child-order flag on the order (brief Q-14).** |
| **OD-11** | Unconfirmed orders without `confirm_order` | a) Hidden b) Visible, buttons hidden | **DECIDED 2026-12-20 (b): only users with `confirm_order` can Accept / Reject; others see the order without the buttons.** Scope: scan, QR and app orders (the Accept pop-up and the card buttons); not Swiggy / Zomato. Brief Q-16 reduced to the grant and server enforcement. |
| **OD-12** | Transfer table: Flutter disables, React hides | a) Keep hide b) Disable | a **Decided 2026-12-19 (owner): a. Keep hiding the Transfer Table button without `transfer_table`; deliberate difference from Flutter (which disables it). No code change.** |
| **OD-13** | No `table_view` | a) Order view only b) Ignore the key | a **Decided 2026-12-19 (owner): b for this phase. `table_view` is not gated in React. The Table / Order view is managed from Dashboard Display (device-local); no change now. To be revisited in N-05 (move to server-side settings, gating in its phase two).** |
| **OD-14** | No `aggregator`: also stop loading aggregator orders? | a) Yes b) Hide the setup screen only | a. **Decided in C-11: orders are not loaded or shown without `aggregator`; the setup page uses `restaurant_settings`.** |
| **OD-15** | `customer_management` and `virtual_wallet` in order entry | a) Gate customer add/edit and wallet b) Leave open | a. **Decided in C-07: b (leave open); wallet later with Loyalty** |
| **OD-16** | `serve` key (not in Flutter doc) gates the Serve button | a) Yes b) No | a. **Decided in C-05: a** |
| **OD-17** | `restaurant_setup` vs `restaurant_settings` | a) `restaurant_setup` for Restaurant Setup, `restaurant_settings` for the rest b) One key for both | a. **Decided in C-09 (OQ-13): the Restaurant Setup sidebar item stays on `restaurant_settings`; `restaurant_setup` is used for the Restaurant Info tab** |
| **OD-18** | Restaurant switches not yet used in React (5.8 ❌ rows) | a) Separate CR b) Inside CR-071 | a. They are features, not role gates. **Decided 2026-12-19 (owner): a. Separate CR ("settings parity"). The 15 switches in the 5.8 ❌ rows (S-02, S-07, S-09, S-17, S-21, S-26, S-28, S-31, S-32, S-33, S-34, S-35, S-42, S-47, S-48) stay listed as that CR's backlog; not part of CR-071.** |
| **OD-19** | Landing for `Billing` / `bill_user_view` / prepaid | a) Dashboard (no billing screen in React) b) Build a billing landing | a **Decided 2026-12-19 (owner): no change now. Billing, `bill_user_view` and prepaid users keep landing on `/dashboard`; QSR mode, order taking and the default view stay managed from Dashboard Display (device-local). Question Q-17 goes to the backend and Flutter teams; taken in a different phase (with N-05 and N-06).** |
| **OD-20** | Credit and PMS have no Flutter key | a) Ask backend for new keys b) Credit on `bill`, PMS on `order` c) Keep `pos` | a, with c until the keys exist. **Decided in C-01: new keys `credit_management` and `pms`, `pos` until they exist** |
| **OD-21** | Day Closure | a) `sattle_report` and `settelment_report` switch b) `sattle_report` only | a. **Decided in C-01: new key `day_closure`; Settlement Report stays on `sattle_report`** |
| **OD-22** | Messy hyperlinks | Confirm the reading in section 7; a) separate CR for H-2 to H-6 b) inside CR-071 | a **Decided 2026-12-19 (owner): a, next phase. H-1 stays in CR-071; H-2 to H-6 become a separate navigation clean-up CR in a later phase.** |

**Default behaviour when a permission is missing (owner to accept or change per gate in section 5):**
- Navigation entries, action buttons and report tiles: **Hide**.
- Actions inside an open order where the user can see the control's context (edit, place order, customer edit): **Disable** with a "No permission" toast, matching the CR-489 lock.
- Routes: **Redirect** to the user's landing screen, not always `/dashboard`.

---

## 10. Retroactive candidates and registry drift

| Item | Finding | Recommendation |
|---|---|---|
| BUG-470 | Registry at Gate 6 smoke; no `order_edit` gate in the frontend | Move back to open; covered by G-11. **Decided in C-14: a** |
| CR-396 | Registry at Gate 6 smoke; no frontend code | Move back to open or mark backend-only. **Decided in C-14: backend done, frontend open** |
| BUG-721 | Scope too narrow | Add bill, collect and settle on `TableCard`. **Decided in C-04: stays open with the widened scope** |
| CR-071 impact analysis (14 Nov) | Lists `food` as a consumed key and item cancel on `food` | Out of date since CR-515 |
| 17 Dec intake | "35 `hasPermission(` call sites" | Count not re-verified; what matters is 15 distinct keys in components (19 with the sidebar) |

No item was found where code is complete but the registry still says not started.

---

## 11. Size and risk if all proposals are accepted

| Area | Files | Risk |
|---|---|---|
| Route guards | `App.js` | HIGH (can lock users out) |
| Sidebar | `Sidebar.jsx` | MEDIUM |
| Landing rule | `LoadingPage.jsx`, `PermissionRoute.jsx` | HIGH |
| Order cards | `OrderCard.jsx`, `TableCard.jsx`, `ChannelColumn.jsx`, `DashboardPage.jsx`, `ScanOrderPopOut.jsx` | HIGH (hotspots) |
| Order entry | `OrderEntry.jsx`, `CartPanel.jsx`, `CollectPaymentPanel.jsx`, `Header.jsx` | CRITICAL (billing, discount) |
| Reports | `OrderReportBetaPage.jsx`, `CollectBillPanelDrawer.jsx`, report routes | HIGH |
| Role form | `permissionCatalog.js`, `RoleFormView.jsx`, `roleService.js` | HIGH |
| API role parameter | 7 call sites | HIGH |
| Other | `inventoryTransform.js`, `AggregatorOrderPopOut.jsx`, category panel | MEDIUM |

**Added by the decisions of 2026-12-19** (the table above is the original estimate): the login block for `STATION`, `Delivery` and `Buffet` (`LoginPage.jsx` / `AuthContext.jsx`, MEDIUM); aggregator orders not loaded without `aggregator` (`LoadingPage.jsx`, `useRefreshAllData.js`, `useOrderPollingReconciliation.js`, `useSocketEvents.js`, `reportService.js`, HIGH); one key per All Settings tab and `/settings` tab filtering (`SettingsPanel.jsx`, MEDIUM); `category_ids` filter on the POS menu (HIGH; an empty list shows every category, decided 2026-12-20); `gst_status` reading (`profileTransform.js`, LOW); cancel blocked after a payment link or for a child order (`OrderCard.jsx`, `TableCard.jsx`, `OrderEntry.jsx`, needs backend flags, MEDIUM); payment-link button on `whatsapp_icon` (`OrderCard.jsx`, `OrderReportBetaPage.jsx`, LOW); assign and delivery gate on `assign_online_order` (`OrderCard.jsx`, `TableCard.jsx`, HIGH). The day lock (N-01) waits for the backend and is not counted. **Added by the decisions of 2026-12-20:** the `confirm_order` gate on Accept / Reject for scan, QR and app orders (`ScanOrderPopOut.jsx`, `OrderCard.jsx`, `TableCard.jsx`, HIGH, plan together with C-04; not for Swiggy / Zomato). OD-07 and OD-09 need no React change.

About 20 files. The largest release risk is that existing roles were built in the React role form with React's key choices (`pos`, `print_icon`). Switching to Flutter keys can remove access from working users on the day of release. Each restaurant's roles should be checked against the new gates before go-live, and OD-02 option c exists to soften this.

---

## 12. Handover

```
Root cause: React fully gates 9 of the 57 Flutter permission strings and partly gates 9 more; routes, sidebar children, TableCard and landing are largely ungated; 14 conflicts in existing gates.
Classification: FE_BUG (missing consumer wiring) + OWNER_DECISION (22 items)
Confidence: HIGH (code traced; not runtime-tested with a low-rights login)
FE fix: yes, about 20 files (section 11 lists the additions of 2026-12-19). Backend ask: yes, brief Q-1 to Q-19 (Q-2 merged, Q-5 dropped) and the printer brief.
Planning skip eligible: NO (CRITICAL, hotspots, financial). Full gate cycle.
Retroactive candidates: none. Registry drift: BUG-470, CR-396, BUG-721.
FROZEN 2026-12-20 (owner approval). Registry updated (BUG-470 reopened, CR-396 backend done / frontend open, BUG-721 open widened). Next: INTAKE re-scopes CR-071 (`handover/CR-071_INTAKE_HANDOVER_2026_12_20.md`), then PLANNING Gate 2.
```

---

## 13. Freeze log (owner decisions, recorded as they are made)

### Rule P-1: one function, one permission — FROZEN 2026-12-18
1. Every screen and every sensitive action gets its own permission key.
2. Where Flutter or the backend already has a key with the same meaning, React uses it.
3. Where no key exists, the backend creates one (lowercase with underscores).
4. No master key. `pos` stays in the backend but React stops gating on it.
5. The Add Role form must load its list from the backend (BUG-766), so new keys can be ticked.

### C-01: sidebar `pos` — FROZEN 2026-12-18

| Section | Key | Existing or new |
|---|---|---|
| Dashboard / order screen | `order` | Existing |
| Day Closure | `day_closure` | **New** |
| Settlement Report | `sattle_report` | Existing |
| Expenses (entering expenses) | `expence` | Existing |
| Expense Setup (expense master) | `expense_setup` | **New** |
| Credit Management | `credit_management` | **New** |
| Rooms & Reservations | `pms` | **New** (per-screen keys to be decided in 5.10) |

Until the backend adds a new key, the section stays on `pos`. This supersedes OD-01, OD-21 and the Credit/PMS part of OD-20.

### New keys for the backend team (running list)

| Key | Gates | From |
|---|---|---|
| `day_closure` | Day Closure screen and closing the day | C-01 |
| `expense_setup` | Expense Setup (expense master) | C-01 |
| `credit_management` | Credit Management | C-01 |
| `pms` | Rooms & Reservations section | C-01 |
| `expense_edit` | Edit a saved expense | N-01 |
| `expense_delete` | Delete a saved expense | N-01 |

**Names confirmed by the owner 2026-12-19 (OQ-7): all six names are final** (lowercase with underscores, as the existing keys). The backend must create exactly these strings; React matches case exactly.

Eight more new keys (OQ-13, 2026-12-19, names proposed by the agent and accepted by the owner): `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications` (C-09). `restaurant_setup` (existing) is now used for the Restaurant Info tab.

C-02 to C-07 use existing keys only (`printer`, `clear_payment`, `order_cancel`, `Ready`, `serve`, `customer_management`). C-08 is not a key.

### N-01: Day-closure lock on edits — findings (decision frozen below)

Owner requirement: edit and delete of expenses and purchases must be allowed only until the day is closed, the same way order payment changes are locked.

Findings:

| Area | Edit / delete today | Permission check | Date lock |
|---|---|---|---|
| Order Report, Orders (Beta), Room Orders: change payment, mark unpaid | Yes | `update_payment`, `order_unpaid` | **Calendar window only**: allowed when the selected date is today or yesterday on the device clock (`utils/businessDay.js` L124-132). Not linked to Day Closure. |
| Expenses: edit and delete a saved expense | Yes (`ExpenseEntryPanel.jsx`, `expense-edit-btn-*`, `expense-delete-btn-*`) | None | None. The date picker (L781) accepts any past date. |
| Expense Setup: edit / delete items, categories, prices, bulk delete | Yes (`ExpenseSetupPanel.jsx`, `ExpenseBulkEditor.jsx`) | None | None (master data; a day lock may not apply) |
| Purchase Entry | Only removing a row from the unsaved form. No edit or delete of a saved purchase was found. Purchase date field accepts any date (`PurchaseEntryPanel.jsx` L143). | None | None |
| Credit: remove a credit entry (`credit-remove-btn-*`) | Yes | `order_unpaid` | None |
| Inventory setup: wastage edit / delete, ingredient and vendor delete | Yes (`InventorySetupPanel.jsx`) | None | None |

No "day is closed" flag was found anywhere in React. The Day Closure screen settles cash per waiter; it does not mark a day as closed, and no API read by React returns such a status.

### N-02: Remaining sidebar sections — NOTED 2026-12-18, to be taken later

Owner sent the sidebar (11 sections). C-01 froze Dashboard, Day Closure, Expenses, Credit Management and Rooms & Reservations at section level. The other six are separate gating topics, parked for later.

| Section | Covered in this document | Not yet covered (gap) |
|---|---|---|
| Menu Management | Section key `menu` (5.5 G-46, 5.10, 5.11) | Actions inside the screen: add, edit, delete, bulk edit, price change, stock on/off |
| Daily Report | `report`, `show_daily_report`; per-report proposal (5.4, OD-06) | Needs redoing under rule P-1: one key per report |
| Settings | Parent and child keys (5.5 G-52 to G-55, 5.11) | The 13 tiles inside All Settings (tax, payment methods, discount types, cancellation reasons, service charge and others); edit rights inside each |
| Inventory | Section key `inventory` (5.5 G-48, 5.10) | Its screens one by one: setup, receive, purchase, smart purchase, stock audit, current stock, sub-recipe stock, recipes, intelligence; edit and delete inside each |
| Insights | `report`; per-report proposal (5.4, OD-06) | Needs redoing under rule P-1 for about 47 report links |
| Aggregator | Section key `aggregator` (5.4 G-44, 5.10, 5.11) | Actions inside Aggregator Setup |
| Rooms & Reservations (frozen at section level) | `pms` | The 13 screens and their actions |
| Expenses, Credit, Day Closure (frozen at section level) | C-01 | Actions inside each screen (see N-01 for edit / delete) |

Overall gap: the document covers who can open each section. It does not yet list the add / edit / delete actions inside back-office screens. Under rule P-1 that needs a second inventory pass, section by section.


Confirmed 2026-12-19 (OQ-10): stays parked until after C-14 and report sections 5 to 9.

### N-01: Day lock — FROZEN 2026-12-18

1. **When a day locks:** when the backend reports the day as closed. If the backend does not send that status, or the day was never closed, it locks at the restaurant's business-day start on the next day (default 6 am). Times are in IST.
2. **Scope:** one rule for orders (change payment, mark unpaid), expenses, purchases and credit. It replaces the current today-and-yesterday rule on orders.
3. **What is blocked on a locked day:** edit, delete, and adding a new back-dated entry.
4. **Override:** none in the app. A locked day can be changed only through support.
5. **Permissions:** new keys `expense_edit`, `expense_delete` (same pattern for purchases when edit / delete exists). The lock ships without waiting for them; until they exist, everyone who can open the screen can edit and delete inside the open window.

Backend asks from N-01:

| Ask | Why |
|---|---|
| Return a "day closed" status per business date | Primary trigger for the lock |
| Add `expense_edit`, `expense_delete` | Rule P-1 |
| Enforce the lock on the server too | A frontend-only lock can be bypassed by a direct API call or a wrong device clock |

Open point (answered 2026-12-19, OQ-5, see the confirmation below): the fallback compares against the current time; the owner chose to wait for server time, not to use the device clock.

### C-01: names of the new keys — confirmation 2026-12-19

Open question OQ-7 (also covers N-01), answered by the owner: **option a, keep the names.** `day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit` and `expense_delete` are final. The backend creates exactly these strings; React matches case exactly. A later rename would need a backend migration and a role cleanup, and the key list is shared with Flutter.

### C-01: existing roles and the new keys — confirmation 2026-12-19

Open question OQ-6 (also covers N-01), answered by the owner: **option a, one-time backend grant.**

When the new keys go live, the backend grants once:
- `day_closure`, `expense_setup`, `credit_management` and `pms` to every role that has `pos` today.
- `expense_edit` and `expense_delete` to every role that has `expence` today.

Nobody loses a section on the day the keys go live. Owners can then remove keys from roles that should not have them, because the role form shows every key a role holds (OQ-3). Until a new key exists in the backend, React keeps the section on `pos` (C-01). Roles start with somewhat more access than strictly needed; owners tighten it.

### N-01: Day lock — confirmation 2026-12-19

Open question OQ-5 (point 6, device clock), answered by the owner: **option b. The whole day lock waits for the backend.** React does not ship the lock on the device clock, and it does not ship a partial lock (closed-day status only).

What the backend must deliver before the day lock ships (backend brief section 3):

| Brief ask | What | Status |
|---|---|---|
| B-1 | "Day closed" status per business date | Required |
| B-4 | Server time in IST (for the "next business-day start, default 6 am IST" rule) | Required (was optional) |
| B-3 | Server rejects edit, delete and back-dated create on a closed day | Required |
| B-2 | What action closes a day | Backend to answer |
| B-5 | How support overrides a locked day | Backend to confirm |

Not blocking: new keys `expense_edit` and `expense_delete` (the lock itself does not depend on them). Business-day start is read from the restaurant schedule (`profileTransform.js` L338, `utils/businessDay.js`); the backend should confirm this is the "business-day start".

Until the backend delivers B-1, B-4 and B-3, nothing changes in React: the current today-and-yesterday rule stays in place (`utils/businessDay.js` L124-132). The fallback line "React applies only the time rule" in the brief is withdrawn.

### C-02: print permission — PARKED 2026-12-18 (frozen later the same day, see below)

Explained to the owner; owner parked it without a decision. Brought forward because C-04 depends on it.

Proposal presented:

| Function | Key | Existing or new |
|---|---|---|
| Print bill | `printer` | Existing (Flutter meaning) |
| Print KOT | `kot_print` | New |
| Reprint a bill from the order reports | `bill_reprint` | New (CR-515 parked reprint right, BUG-711) |
| `print_icon` | React stops using it | Flutter-only |

Questions still open for the owner:
1. Three keys as above, one key `printer` for everything, or another split.
2. Changeover for bill printing: accept either `print_icon` or `printer` for one release, or `printer` only from day one.
3. Aggregator prints: keep skipping the permission check (BUG-286) or gate them.
4. Automatic prints (auto KOT, auto bill): always print, or follow the user's permission. Not yet checked what React does today when the user has no print permission.

### C-03: `clear_payment` — FROZEN 2026-12-18

Owner decision: `bill` is a Flutter-only permission and will not be used in React. One key gates collecting / clearing any payment in React, wherever it happens. The owner wrote the key as "clear_bill"; the existing backend key is `clear_payment`, so the agent recorded `clear_payment` (existing key, no backend change). Owner to confirm.

| Function | Where in React | Gate today | Gate after C-03 |
|---|---|---|---|
| Collect payment on a running order (POS order screen) | `OrderEntry.jsx` L361 `canBill` | `bill` | `clear_payment` |
| Bill / collect button on dashboard cards | `DashboardPage.jsx` L2291, L2327, L2357; `ChannelColumn.jsx` L368, L400; `OrderCard.jsx` L1281 | `bill` | `clear_payment` |
| Collect on hold / pay-later / TAB rows, Orders (Beta) | `OrderReportBetaPage.jsx` L841 | `clear_payment` | `clear_payment` (no change) |
| Collect Bill, Order Report | `AllOrdersReportPage.jsx` | none | `clear_payment` |
| Record Payment and Bulk Settle, Credit Management | `RecordPaymentModal.jsx` and Credit Management page | none (only section access) | `clear_payment` |

The day lock (N-01) still applies on top: a locked business day cannot be collected or cleared in the app.

Risk: today a role with `bill` but without `clear_payment` can take payment on the POS. After the change that role cannot. Roles must be checked before release.

Open confirmations for the owner:
1. Key name: use the existing `clear_payment` (agent's reading of "clear_bill"), or does the owner want a new key named `clear_bill`?
2. Changeover: for one release, accept `bill` OR `clear_payment` on the POS and dashboard, or `clear_payment` only from day one (backend grants `clear_payment` to every role that has `bill` today)?
3. "Any kind of payment" also covers PMS guest-folio payments (`GuestFolioPage.jsx`)? Not yet inspected.
4. React's role form label for `clear_payment` says "Clear or void a payment" (`permissionCatalog.js` L18). Rename to "Collect / clear payment"?

#### C-03 confirmations — answered 2026-12-18

| # | Question | Owner answer |
|---|---|---|
| 1 | Key name | Use the existing key `clear_payment`. No new key. |
| 2 | Changeover | For one release, React accepts `bill` OR `clear_payment` on the POS order screen and dashboard cards. After that, `clear_payment` only. |
| 3 | PMS guest-folio payments | ~~Not part of C-03.~~ **Changed 2026-12-19 (OQ-4): they are part of C-03.** See the block below. |
| 4 | Role form label | Rename "Clear or void a payment" to **"Collect payment"** (`permissionCatalog.js` L18). |

Report Collect Bill and Credit Record Payment / Bulk Settle have no gate today, so they go straight to `clear_payment` (no `bill` fallback needed). PMS guest-folio checkout joined C-03 on 2026-12-19 (OQ-4), same rule.

### C-03: PMS guest-folio payments — confirmation 2026-12-19

Open question OQ-4, answered by the owner: **option b. Clearing a bill in PMS also needs `clear_payment`.** This replaces the earlier agent reading ("outside C-03").

Checked in code: no permission check today in `GuestFolioPage.jsx` (Checkout button L416 opens `PmsCheckoutDrawer.jsx`), `FolioCheckoutPanel.jsx` (Front Desk) or `PmsCheckoutDrawer.jsx`; the `/pms/...` routes use `ProtectedRoute` only. Both checkout paths reuse `CollectPaymentPanel`.

Owner decision:
1. Collecting / clearing a payment on a PMS guest folio (guest-folio Checkout, Front Desk bill / checkout panel, checkout drawer) needs `clear_payment`.
2. Opening the PMS screens needs `pms` (C-01). A role needs both to take a room payment. Without `clear_payment` the user can view the folio, and the payment action is hidden as in the other C-03 places.
3. No `bill` fallback: PMS has no gate today, so it goes straight to `clear_payment` (same as Order Report Collect Bill and Credit Record Payment).
4. Other PMS actions (check-in, new booking, room status, and so on) are unchanged here; they are reviewed in N-02.
5. The day lock (N-01) applies on top, as for every payment.

Risk: hotel front-desk roles that hold `pms` but not `clear_payment` cannot take room payments until `clear_payment` is granted. Check hotel roles before release.

### C-02: print permission — FROZEN 2026-12-18

Print buttons in React today (checked in code):

| Where | Prints | Gate today | Gate after C-02 |
|---|---|---|---|
| Order screen: cart KOT print, Re-print button | KOT / bill | `print_icon` (`CartPanel.jsx` L1357, L1422; `OrderEntry.jsx` L2912) | `printer` |
| Order view card: Print KOT | KOT | `print_icon` (`OrderCard.jsx` L1101) | `printer` |
| Order view card: Bill, On The Way | Bill | `bill` (`OrderCard.jsx` L1281) | `printer` |
| Table view card: Print KOT, Bill, C/Out, On The Way | KOT / bill | none (C-04) | `printer` |
| Payment screen: Print Bill | Bill | none (`CollectPaymentPanel.jsx` L1510) | `printer` |
| Orders (Beta): Reprint | Paid bill | `print_icon` (`OrderReportBetaPage.jsx` L806) | `printer` |
| Order detail sheet: Print Bill | Paid bill | none (`OrderDetailSheet.jsx` L620) | `printer` |
| Audit report, Paid tab: Print Bill | Paid bill | none (`AllOrdersReportPage.jsx` L832) | `printer` |
| Auto KOT / auto bill | KOT / bill | restaurant setting only (`OrderEntry.jsx` L1745) | no change |
| Aggregator KOT / bill | KOT / bill | none, by design (BUG-286) | no change |

Owner decision:
1. **One key, `printer`** (existing, Flutter meaning), gates every print in React: KOT, bill, Print Bill on the payment screen, reprint of a paid bill in the reports. No new keys (`kot_print` and `bill_reprint` dropped).
2. **Changeover:** React accepts `printer` OR `print_icon` for one release after go-live, then `printer` only. React then stops using `print_icon` (Flutter-only).
3. **Aggregator prints:** keep skipping the permission check (BUG-286).
4. **Auto prints** (auto KOT, auto bill): always print, following only the restaurant setting.

Backend ask: one-time grant of `printer` to every role that has `print_icon` today, before the changeover release ends.

Risk: a role with `print_icon` but no `printer` loses printing after the changeover release unless the grant is done. A role with neither key can print today from table view, the payment screen and two reports; after C-02 it cannot.

### C-04: table view ignores permissions — FROZEN 2026-12-18

Finding (corrected): `TableCard` receives no permission props at any of its 4 render sites (`DashboardPage.jsx` L2223, `TableSection.jsx` L47 used twice, `ChannelColumn.jsx` L322) and checks none itself. `OrderCard` receives `canCancelOrder`, `canPrintBill`, `canBill`.

| Button on the card | Order view today | Table view today | Both views after C-04 |
|---|---|---|---|
| Cancel (unconfirmed order) | `order_cancel` | none | `order_cancel` |
| Print KOT | `print_icon` | none | `printer` (C-02) |
| Bill, C/Out, On The Way (print the bill) | `bill` | none | `printer` (C-02) |
| Collect Bill, Settle | `bill` | none | `clear_payment` (C-03; `bill` also accepted for one release) |
| Card tap that opens the payment screen | none | none | no gate on the tap |
| Confirm, Ready, Serve, Assign / Dispatch | none | none | Ready and Serve decided in C-05. Confirm and Assign decided in section 5 (G-14, G-21); then applied to both views |
| Aggregator prints | none (BUG-286) | none | no change |

Owner decision:
1. **Rule:** each button uses the same gate in table view and order view.
2. Keys as in the table above. No new keys.
3. **Card tap:** not gated. The tap may open the payment screen, but collecting or clearing the payment there needs `clear_payment`. Today the payment screen's collect action has no check (`CollectPaymentPanel.jsx`; the tap path `DashboardPage.jsx` L1662-1664 skips the cart's Collect gate at `CartPanel.jsx` L1717). This is covered by C-03 ("`clear_payment` gates every collect").
4. **Bug:** BUG-721 scope widens from print and cancel to every button in the table above and the payment-screen collect.

Risk: users who work in table view and lack a key lose that button. They already cannot do it in order view, so the views now match. Not tested with a low-rights login.

### C-05: role form key case; Ready and Serve buttons — FROZEN 2026-12-18

Findings:

| Source | Spelling | Evidence |
|---|---|---|
| Backend role list | `Ready` (id 43, frontend), `serve` (id 14, frontend), `Loyalty` (id 44, backend) | `07_all_role_list.json` L97-98, L178, L387 |
| Live profiles (3 samples) | `Ready`, `Loyalty` | `02_profile.json`, `cr495_palmhouse/01_profile.json`, `BUG-523-PROBE/profile_response.json` |
| Flutter | checks `Ready`; does not check `serve` | Flutter handover 5.2 |
| React role form | saves `ready`, `loyalty` | `permissionCatalog.js` L20, L31 |
| Role form, editing a role | keys the form does not list (for example `Ready` from Flutter) are kept and saved back, but not shown, so they cannot be unticked | `RoleFormView.jsx` L15-21 |

Ready and Serve buttons today (no check anywhere):

| Button | Where | Gate after C-05 |
|---|---|---|
| Ready (whole order) | `OrderCard.jsx` L1182, `TableCard.jsx` L564 | `Ready` |
| Serve (whole order) | `OrderCard.jsx` L1245, `TableCard.jsx` L651 | `serve` |
| Per-item ready / served circle | `OrderCard.jsx` L845 (`item-action-btn`) | `Ready` for ready, `serve` for served |
| Aggregator Ready | `OrderCard.jsx` L1148, `TableCard.jsx` L510 | no change |

Owner decision:
1. **Spelling comes from the backend.** The role form's fixed list goes away (BUG-766, rule P-1); React uses the backend's exact strings `Ready` and `serve` and keeps exact matching.
2. **Ready buttons need `Ready`; Serve buttons need `serve`.** The per-item circle follows the same keys. Both keys already exist in the backend. Applies in order view and table view (C-04). This decides G-15 and R-03 / OD-16.
3. **Aggregator Ready:** no change.
4. **Missing key:** hide the button.
5. **Roles saved with lowercase `ready` / `loyalty`:** the backend counts them and renames them to `Ready` / `Loyalty` if any exist. The backend handles this.
6. **Loyalty:** taken separately later. Not decided (owner answer "6 c" did not match an option; agent recorded it as "separate, later", owner to confirm whether it becomes note N-03). *Update in C-07: Loyalty goes with wallet, later, together; N-03 is used for one key per report. Confirmed 2026-12-19 (OQ-2): parked as note [N-04](CR-071_N-04_2026_12_18.html).*

Added to BUG-766 scope (agent recommendation; **owner confirmed 2026-12-19, OQ-3**): the role form shows every key a role has, including keys it does not list, so they can be seen and unticked.

Risk: a role without `Ready` / `serve` loses the Ready / Serve buttons in React. Kitchen and waiter roles must be checked before release. Roles saved with lowercase `ready` lose Ready until the backend rename.

### C-05: role form shows every key a role has — confirmation 2026-12-19

Open question OQ-3, answered by the owner: **confirmed (a).**

The Add Role / Edit Role form (BUG-766) shows every key the backend offers plus every key the role already holds, including a held key the backend no longer lists. Nothing is hidden from the owner and any key can be seen and unticked. Today the form lists only its fixed catalog (`permissionCatalog.js`, `RoleFormView.jsx` L226-278) and silently keeps and re-sends other keys on save (L18-23, L132).

### C-04: Assign / Dispatch gate (G-21) — confirmation 2026-12-19

The gate left from C-04 for section 5, decided by the owner (option a).

How React works today (code checked 2026-12-19): the restaurant setting `delivery_assign` (`features.deliveryAssign`, `profileTransform.js` L138) decides the button on a delivery order whose food is ready (status 2, or status 5 with no rider yet): ON shows **Assign Rider** (after assignment **Reassign** / **Change**, own-delivery orders only), which opens `AssignRiderModal` (delivery employees from `getDeliveryEmployees`, then `assignDeliveryRider`); OFF shows **Dispatch**. Same logic on `OrderCard.jsx` L1195-1271 and `TableCard.jsx` L595-710. Aggregator orders show none of these. No user check exists: the key `assign_online_order` is only listed on the role form, and the delivery-visibility keys `delivery_man` and `show_online_order` are not applied either (row E-07).

Flutter: with `delivery_assign` Yes, `assign_online_order` is needed to edit and collect on a delivery order. Backend description: "Permission to assign online orders" (id 21).

Decision:
1. **When `delivery_assign` is ON and the order is a delivery order:** Assign Rider, Reassign, Change, Edit and Collect payment need `assign_online_order` (Collect also needs `clear_payment`, C-03). Hidden when the key is missing, on both card views.
2. **When `delivery_assign` is OFF:** nothing changes; Dispatch stays as today.
3. **Existing roles:** one-time backend grant of `assign_online_order` to the roles that handle delivery today (brief Q-18; the agent's proposal is every role that has `order`, as for `aggregator`; the owner can narrow it).
4. Out of scope: showing delivery orders only to the assigned employee (`delivery_man`, `show_online_order`); not decided and not part of this item.
5. The role form label will come from the backend list after BUG-766, so "Accept Online Orders" (the old React label) goes away.

Risk: roles that assign riders or take delivery orders today lose those buttons until the grant is done.

### C-05: backend questions Q-5 and Q-10 — confirmation 2026-12-19

Open question OQ-9, answered by the owner: **use the backend's keys as they are; Q-5 is dropped, Q-10 stays.**

- The backend role list has `Ready` (id 43) and `Loyalty` (id 44), the 3 saved live profiles carry them, and Flutter already checks those exact strings. The only source of lowercase `ready` / `loyalty` is React's own fixed form list (`permissionCatalog.js` L20, L31), which BUG-766 replaces. So no spelling question remains: **Q-5 ("are `Ready` and `Loyalty` the final strings?") is dropped from the brief.**
- **Q-10 stays as the one backend action:** count the roles saved with lowercase `ready` / `loyalty`, rename them once to `Ready` / `Loyalty`, and report how many. Without it, users of those old roles lose the Ready button once React gates on `Ready`.

### C-06: role form missing `order_edit_access` and `swiggy_zomato_price` — FROZEN 2026-12-18

Findings:

| Key | Backend list | React form | React checks it? | 3 saved Owner logins |
|---|---|---|---|---|
| `order_edit_access` | id 104, "Access to the order editing feature" | missing | Yes, CR-489 edit lock (`OrderCard.jsx` L128, `TableCard.jsx` L147, `OrderEntry.jsx` L367) | none has it |
| `swiggy_zomato_price` | id 103, "To hide the Swiggy zomato price." | missing | No; aggregator item price shown to all (`OrderCard.jsx` L809-813) | none has it |

Saved Owner logins checked: CAFE 103 (`BATCH-A-IA/probes_2026_11_14/02_profile.json`), The Palm House (`.../cr495_palmhouse/01_profile.json`), The Goan Kitchen (`BUG-523-PROBE/profile_response.json`). React has no owner exemption (`AuthContext.jsx` L59-60), so with the edit-lock setting on, these owners could not edit a printed order. Snapshots only, mostly from November.

Meaning note: Flutter shows the aggregator price only with `swiggy_zomato_price`; the backend description says the key hides it.

Owner decision:
1. **No React change now.** The `order_edit_access` check (CR-489) stays as built.
2. **Role form:** both keys appear through BUG-766 (form loads the backend list, P-1). No quick fix to the fixed list.
3. **`swiggy_zomato_price`:** Flutter only for now. React does not check it. Ticking it in React affects Flutter only.
4. **Answered 2026-12-19 (OQ-1):** no React change; the backend confirms the key is in every catalog and grants it once to Owner and Manager if missing (brief Q-4).
5. No new key.

### C-06: `order_edit_access` grant — confirmation 2026-12-19

Open question OQ-1, answered by the owner:

Two things share the name `order_edit_access`:

| | Restaurant setting | Role permission key |
|---|---|---|
| What | Restaurant-level switch "lock order after bill print" | Permission a role can hold; lets that role edit a printed order |
| Where | Restaurant settings from the backend (`profileTransform.js` L457). No React Settings form field exists today; it is managed on the backend. | The user's permission list (`hasPermission('order_edit_access')` in `OrderCard.jsx`, `TableCard.jsx`, `OrderEntry.jsx`) |

An order is locked only when the setting is ON, the bill is printed and the user lacks the key.

Owner decision:
1. **No React change.** The owner believes the backend already provides these keys; React only binds them. The key appears in the role form through BUG-766 (form loads the backend list). No new React Settings toggle for the restaurant setting.
2. **Evidence limit:** the 3 saved Owner login snapshots (mostly November) lack the key. Whether the backend has since added it, and whether Owner and Manager roles hold it, is a backend / data question (brief Q-4). Not tested with a fresh login.
3. **Grant:** if Owner and Manager roles do not already hold the key, the backend grants it once (brief Q-4); otherwise owners tick it by hand on the role form.

### C-07: `customer_management` computed and never used — FROZEN 2026-12-18

Findings:
- `OrderEntry.jsx` L360 `const canCustomerManage = hasPermission('customer_management');` is the only use in React. Nothing reads the result.
- Customer actions in the order screen (Customer Info window `OrderEntry.jsx` L2090; create `CartPanel.jsx` L1123, `CustomerModal.jsx` L375; update saved record `CustomerModal.jsx` L299, L362; delivery addresses `OrderEntry.jsx` L318, `AddressPickerModal.jsx` L20) have no check.
- Flutter (handover section 5.5): `customer_management` only shows the back-office "Customer management" entry (`customer_management.dart`); `virtual_wallet` gates the wallet inside it. No gate on customer actions while ordering.
- React has no customer screen. The 4 Customer Intelligence reports need only `report` today (`Sidebar.jsx` L187-191, `App.js` L171, L208-210):

| Report | Path |
|---|---|
| Customer Intelligence | `/reports-module/customers-rfm` |
| Guest vs Registered | `/reports-module/customers-mix` |
| Customer Intelligence (Beta) | `/reports-module/customers-intel-beta` |
| Guest vs Registered (Beta) | `/reports-module/customers-gvr-beta` |

- All 3 saved Owner logins (CAFE 103, The Palm House, The Goan Kitchen) have `customer_management`.

Owner decision:
1. **The 4 Customer Intelligence reports need `report` AND `customer_management`.** Existing key.
2. **Missing key:** hide the 4 sidebar entries; opening the link redirects (same as other reports).
3. **Order-screen customer actions stay open** (same as Flutter).
4. **Unused line** `OrderEntry.jsx` L360 is removed when the code is written.
5. **Future:** a customer edit option inside these reports gets a new key, decided then.
6. **Wallet (`virtual_wallet`) and Loyalty:** taken later, together; parked as [N-04](CR-071_N-04_2026_12_18.html).
7. One key per report in Insights and Daily Report: parked as N-03.

Risk: roles with `report` but without `customer_management` lose these 4 reports.

### N-03: One key per report in Insights and Daily Report — PARKED 2026-12-18


Confirmed 2026-12-19 (OQ-10): stays parked until after C-14 and report sections 5 to 9.

Owner direction (C-07): every report in Insights and in Daily Report will have its own key. Not investigated yet; parked for a later investigation task. Related rows: G-32 to G-45 (section 5), C-07 (Customer Intelligence reports on `customer_management`). Future key noted in C-11: `aggregator_report` for a dedicated aggregator report, if one is built.


Confirmed 2026-12-19 (R-05, owner option b): the per-report keys also cover `room_report` (backend id 38) for the Room Orders report (`/reports/rooms`, today `report` only) and the Room Transfers report (nested, login-only today). Candidate key; Flutter's use of it is unconfirmed (it is not in the Flutter document).

### N-04: Wallet (`virtual_wallet`) and Loyalty (`Loyalty`) — PARKED 2026-12-19

Owner decision (OQ-2): park as its own note, taken after C-14 and report sections 5 to 9, together.

What is known now:
- **Wallet:** React has no wallet screen. The only trace is the `virtual_wallet` checkbox on the Add Role form (`permissionCatalog.js` L32). Flutter uses `virtual_wallet` for the wallet controls inside Customer Management (handover 5.5). Gate matrix row G-56 (OD-15: wallet later with Loyalty).
- **Loyalty:** React has no loyalty setup screen. There is a `Loyalty` toggle in the Settings form (`ViewEditViews.jsx` L281, L289) and a loyalty column in a discount report. The form saves `loyalty` in lowercase; the backend key is `Loyalty`. The spelling fix is frozen in C-05. Gate matrix row G-51.
- Related: C-05 (spelling), C-07 (customer actions stay open), brief Q-5 / Q-10.

Nothing changes in React or the backend for this note now.

Confirmed 2026-12-19 (OQ-10): stays parked until after C-14 and report sections 5 to 9 (same plan as N-02 and N-03).

### C-10: sidebar and routes disagree (BUG-720) — FROZEN 2026-12-19

Findings (code checked 2026-12-19, `App.js`, `components/guards/PermissionRoute.jsx`, `Sidebar.jsx` L41-52):
- The sidebar hides a section when the key is missing, but the pages behind the links check only that the user is logged in. Typing the address opens the page (hidden link, open URL).
- A guard already exists: `PermissionRoute` redirects a user without the key to `/dashboard`. It protects only the report routes (`/reports/*`, `/reports-module/*`).
- Routes that are login-only today: `/menu`, `/day-closure`, `/expenses`, `/expense-setup`, `/credit`, `/employees`, `/settings`, `/restaurant-settings`, `/delivery-management`, `/local-printer-setup`, `/visibility/status-config`, `/dashboard`, `/aggregator/setup`, 9 inventory routes (`/inventory*`, `/recipes`) and 13 `/pms/*` routes.

Owner decision (option a): **one rule, every page needs the same key as its sidebar item.** A user without the key is redirected by `PermissionRoute`. The sidebar and the route use the same key table, so they cannot disagree again.

| Route | Key (after the keys exist) | Until the new key exists |
|---|---|---|
| `/menu` | `menu` | same |
| `/employees` | `employee` | same |
| `/inventory`, `/inventory-*`, `/recipes` (9 routes) | `inventory` | same |
| `/day-closure` | `day_closure` (new, C-01) | `pos` |
| `/expenses` | `expence` | `pos` |
| `/expense-setup` | `expense_setup` (new, C-01) | `pos` |
| `/credit` | `credit_management` (new, C-01) | `pos` |
| `/pms/*` (13 routes) | `pms` (new, C-01) | `pos` |
| `/settings` (13 tabs) | any of the tab keys: `restaurant_setup`, `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `printer_management`, `cancellation_reasons`, `table_management`, `delivery_management`, `restaurant_settings`, `service_charge`, `order_alerts`, `test_notifications` (C-09); tabs hidden per key | `restaurant_settings` |
| `/restaurant-settings` | `restaurant_settings` | same |
| `/delivery-management` | `delivery_management` | same |
| `/local-printer-setup` | `printer_management` (OQ-13) | same |
| `/visibility/status-config` | none: open to every logged-in user (OQ-11) | same |
| `/dashboard` | `order` (C-01) | `pos`. Landing / redirect rules still to decide (below). |
| `/aggregator/setup` | `restaurant_settings` (C-11) | login only |
| `/reports/*`, `/reports-module/*` | unchanged (`report` / `show_daily_report`); per-report keys follow N-03 | unchanged |
| `/loading`, restaurant picker, login pages | login only (system pages) | same |

**Where a redirected user lands (owner: option a, for now).** The existing guard sends everyone to `/dashboard`, but a user without `order` cannot use `/dashboard` (C-01), which would bounce (and `LoadingPage.jsx` also sends everyone there after login). One landing function now decides, after login and after a redirect:
1. A user with `order` lands on `/dashboard`, as today.
2. A user without `order` lands on the first report page they may open (Flutter's rule; section 5.9).
3. A user with no report access either sees a simple "No access to this page" screen with a Logout button.
OD-19 (Billing / prepaid landing) stays as in section 5.9; no billing screen exists in React. `STATION`, `Delivery` and `Buffet` logins are blocked at login (OD-03, 2026-12-19), so they never reach a landing.

**Ideal, later (owner):** any user should be able to define what the landing page is, when they have `order`. Parked as note N-06.

Consequences: roles lose direct-URL access to pages they have no key for; the sidebar and routes stay in step. Risk: roles that got a section only through the old `pos` key keep access until the new keys are granted (OQ-6, one-time grant), then lose nothing they should have. BUG-720 is unblocked once the redirect target is decided.

### C-11: Aggregator section has no permission — FROZEN 2026-12-19

Findings (code checked 2026-12-19): the Aggregator sidebar section (`Sidebar.jsx` L205-212, one child, Aggregator Setup `/aggregator/setup`) is not in the permission map, so everyone sees it; the route is login-only (`App.js`). In Flutter the backend key `aggregator` (id 17, "Access to aggregators") controls Swiggy / Zomato order fetch, the aggregator menu and the aggregator report sections. React never checks it and always loads aggregator orders at login (`LoadingPage.jsx` L499) and in polling.

Owner decision (option a):
1. **`aggregator` is for orders only.** It does not open the setup page.
2. **For now the Aggregator sidebar section and `/aggregator/setup` need `restaurant_settings`** (the Settings key), shown or hidden by that key; the section stays a separate sidebar section (not moved under Settings). The route guard follows the same key (C-10); a user without it is redirected. No new key, no backend work.
3. **Later, a separate setup key** for managing aggregator setup (name to decide then, for example `aggregator_setup`). Not asked of the backend yet; recorded here so it is not lost.
4. Until the C-10 landing and role grants are in place nothing changes for roles that already hold `restaurant_settings`; roles without it lose the Aggregator section.

5. **Aggregator menu and inventory.** The Aggregator menu is a tab inside Menu Management (`MenuManagementPanel.jsx`) and follows `menu`; the Aggregator inventory tab (`AggregatorInventoryTab.jsx`, inside Recipe Management) follows `inventory`. Neither needs `aggregator`.
6. **Aggregator reports.** React has no dedicated aggregator report: only an Aggregator tab / filter inside Order Ledger and Order Report (Beta), covered by `report`. No new key now. If a dedicated aggregator report is built, it gets its own key `aggregator_report` (owner's name), recorded under the per-report keys of N-03; not requested from the backend yet. (Agent's reading of the owner's conditional "if yes, then a different key"; the owner answered the next question without objecting.)
7. **OD-14, decided: option a.** Without `aggregator`, aggregator orders are not loaded and not shown. Impact checked in code:
   - Skipped: login boot (`LoadingPage.jsx` L497-512), Refresh (`useRefreshAllData.js` L47), polling (`useOrderPollingReconciliation.js` L278), the socket channel `aggregator_order_<restaurant>` (`useSocketEvents.js` L289) and the new-order popup (`AggregatorOrderPopOut.jsx`).
   - Hidden: the Aggregator channel column / filter on the dashboard and the Aggregator tab in the order reports (`reportService.js` L204).
   - Unchanged: the POS order flow and order merge; backend auto-print of aggregator KOT / bill (follows restaurant flags and the `auto_kot_id` allow-list, E-09, not this key).
8. **Risk:** an aggregator order nobody accepts in time is auto-rejected. If a restaurant's only logged-in screens belong to roles without `aggregator`, Swiggy and Zomato orders could be missed.
9. **Existing roles (owner: option a):** one-time backend grant of `aggregator` to every role that has `order` today, so nothing changes on day one. Owners can remove it per role (the role form shows every key, OQ-3). Added to the backend brief.

### C-12: empty `search_by` — FROZEN 2026-12-19

Findings (code checked 2026-12-19): the profile field `search_by` lists the dashboard search fields (`order id`, `table no`, `phone no`, `user id`). React uses all four when the field is missing (`profileTransform.js` L239) and when the list is empty (`DashboardPage.jsx` L1249, "empty = no restriction", BUG-332 / BUG-586, so phone search is on by default). Flutter shows a search field only for entries the list contains; an empty list means no search box (Flutter document, `search_by`).

Owner decision (option a): **keep React's behaviour.** An empty or missing `search_by` means all four fields. It is a deliberate difference from Flutter, not a role gate: searching is a convenience, not a permission. No code change, no backend ask.

Note: a non-empty list is still respected, so a restaurant can narrow the fields by listing only some of them.

### C-13: `gst_status` type — FROZEN 2026-12-19

Findings (code and saved samples checked 2026-12-19): `gst_status` switches GST on (`CartPanel.jsx` L483, `BulkEditor.jsx` L227). React reads it as `api.gst_status === true` (`profileTransform.js` L188), so only the boolean `true` counts. Flutter compares the string `'true'`. In the saved profile responses `gst_status` is a real boolean (`true` or `false`); the separate settings-list endpoint, which React does not read for this, sends the number `1` in some samples. A string or `1` in the profile would turn GST off in React without any error.

Owner decision (option b): **React accepts `true`, `'true'` and `1` as GST on**; anything else (false, `'false'`, `0`, missing) is off. One shared reading of the field, used wherever `gst_status` is parsed. This is a small code change for the build phase, not done now (documentation only). The backend is still asked to confirm the type (brief Q-3) so both sides agree. `vat_info.status` (boolean, BUG-683) is not part of this decision.

Risk: a value of `1` or `'true'` that was meant as something else would turn GST on; low, because the saved samples never show that.

### C-14: registry says done, code says not — FROZEN 2026-12-19

Findings (`memory/control/registry.json` and the code, checked 2026-12-19):
- **BUG-470** ("Waiter role can edit orders despite lacking edit permission", P0, high risk) is at `GATE_6_AWAITING_OWNER_SMOKE` after "Backend reports CLOSED" (22 Oct). React has no `order_edit` check anywhere: opening a placed order, adding items, changing quantity and editing item price are open to everyone (row G-11). The owner smoke would fail on the frontend.
- **CR-396** ("Waiter: Order Taking access with serve-only permission scope", P0) is at `GATE_6_AWAITING_OWNER_SMOKE` after "External team reports DONE" (22 Oct). There is no frontend code; rows G-19 and R-03 cover it only in part.
- **BUG-721** (TableCard Print KOT and YTC Cancel not gated) is at Gate 1; its scope was too narrow, widened in C-04 (collect and settle on `TableCard` too).

Owner decision (option a):
1. **BUG-470** moves back to open, covered by G-11 (`order_edit`) in this CR.
2. **CR-396** is marked "backend done, frontend open", covered by the delivery and serve rows (G-19, R-03).
3. **BUG-721** stays open with its widened scope (C-04).
4. The registry is edited only when the whole document is frozen (handover: update the CR-071 registry entry, then INTAKE re-scopes CR-071, then PLANNING Gate 2). This block is the note for that step. No registry change is made now.

### C-14: stock recount gate (G-57) — confirmation 2026-12-19

Decided by the owner (option a), in plain words: **the right to audit (recount) stock.**

Background (code checked 2026-12-19): a recount replaces the book quantity with a counted shelf quantity. In Flutter the key `physicalqty_master` ("PhysicalQty Master", id 99) shows the physical-quantity fields on add stock; without it they are hidden and `physicalqty_master: false` is sent. React never checks it: `StockAuditPanel.jsx` and the recount mode of `SubRecipeStockPanel.jsx` are open to everyone with `inventory`, and `inventoryTransform.js` L221-228 sends `physicalqty_master: true` with the counted quantity whenever one is entered.

Decision:
1. The **Stock Audit recount** and the **sub-recipe recount mode** need `physicalqty_master`: hidden without it (Stock Audit tab hidden, sub-recipe produce mode stays).
2. `physicalqty_master: true` is sent only for a user who holds the key.
3. Adding stock (quantity only) stays open to users with `inventory`.
4. Existing roles: the backend grants `physicalqty_master` once to the roles that recount today (brief Q-19). The route guard for `/inventory-audit` follows C-10.

Risk: staff who recount today lose it until the grant is done.

### N-07: Delivery orders visible only to the assigned employee — PARKED 2026-12-19

Owner decision (option b, rows G-19, G-20, E-07): not now; taken in the next phase. The owner added that the delivery-man app is the Flutter app, but still considers filtering by assigned employee the right behaviour for the future.

What is known (code checked 2026-12-19): in Flutter, when `delivery_assign` is on, a user with `delivery_man` sees only the delivery orders assigned to them (rider = their `emp_id`), and `show_online_order` also lets them see unassigned online orders. React has no such filter, so every user sees every delivery order. The order data already carries the assigned rider (`deliveryManId`, `orderTransform.js` L337), so the filter is possible. Backend role list: `delivery_man` = "Delivery Man, access to delivery personnel" (id 25), `show_online_order` = "Permission to show online orders" (id 20). React's role form labels `delivery_man` "Assign Riders"; the backend label replaces it after BUG-766. `Delivery` logins are blocked in React (OD-03), so riders use the Flutter app.

Not decided, for the later phase: whether to apply the filter, how it affects dashboard lists, counters and socket updates (HIGH-risk area), and what `show_online_order` should do in React. Related: G-21 (assign gate, frozen), C-14 (CR-396), OD-03.

### N-06: User-defined landing page — PARKED 2026-12-19

Owner requirement (C-10): ideally any user can choose what their landing page is, when they have the `order` right. For now the landing page is fixed by the C-10 rule (`/dashboard` for a user with `order`; first report page, else a "No access" page, for a user without `order`).

Not decided, for the later CR: whose choice it is (the user's own, or set by the owner per role); where it is stored (server-side, like N-05, not device-local); which pages can be chosen (only pages the user's keys allow); how it interacts with the Flutter landing rules (STATION, Delivery, Billing, Buffet). The owner's wording was brief ("when he has order right"); this reading is the agent's and needs confirming when the CR is created.

Related: C-10, N-05, section 5.9, OD-03, OD-19 (2026-12-19: Billing, `bill_user_view` and prepaid landing and QSR / order-taking mode are managed from Dashboard Display for now; to be mapped to employee or restaurant level in a later phase together with this note).

### N-05: Move the local dashboard settings to server-side settings — PARKED 2026-12-19

Owner direction (OQ-11): everything configured on the local Dashboard Display page needs to move to server-side settings. This needs **a different CR, to be created later**. How these settings are gated is decided in phase two of that CR, not now. Until then they stay on the device and Dashboard Display is open to everyone (C-09).

Inventory as found in `StatusConfigPage.jsx` and `utils/orderEntryPrefs.js` (browser local storage keys, 2026-12-19; not yet traced to every reader):

| Group | Local storage keys |
|---|---|
| Dashboard layout and views | `mygenie_enabled_statuses`, `mygenie_station_view_config`, `mygenie_channel_visibility`, `mygenie_layout_table_view`, `mygenie_layout_order_view`, `mygenie_view_mode_table_order`, `mygenie_view_mode_channel_status`, `mygenie_default_pos_view`, `mygenie_default_dashboard_view`, `mygenie_sidebar_expanded` |
| Order-taking rules | `mygenie_walkin_name_required`, `mygenie_walkin_phone_required`, `mygenie_dinein_name_required`, `mygenie_dinein_phone_required`, `mygenie_takeaway_name_required`, `mygenie_takeaway_phone_required`, `mygenie_room_id_upload_required`, `mygenie_weight_prompt_enabled`, `mygenie_order_taking_enabled` |
| Modes and shortcuts | `mygenie_qsr_mode_enabled`, `mygenie_qsr_discount_enabled`, `mygenie_served_auto_expand`, `mygenie_keyboard_shortcuts_enabled`, `mygenie_stay_on_order_after_bill` |

Questions for the phase-two work, not asked now: which of these are per restaurant, per device or per user; who may change each (a key per group, or `restaurant_settings`); the backend fields needed; migration of values already on devices. The order-taking rules affect staff on a shared tablet today.

Related: C-09 (Dashboard Display open to everyone), OQ-11. OD-13 (2026-12-19): the Table / Order view is also managed from Dashboard Display, so `table_view` stays ungated this phase and is looked at again in this note's phase two.

### C-08: API `role_name` parameter — confirmation 2026-12-19 (rule changed)

Open question OQ-8. The owner reported that **the backend accepts all 6 role types** (`STATION`, `Waiter`, `Manager`, `Billing`, `Buffet`, `Delivery`). That differs from the frozen rule (only `Manager` and `Waiter`), so the owner was asked again and chose **option b**.

New decision:
1. **`role_name` is the user's own role type**, from one shared helper used by every caller. No role is mapped to `Manager` or `Waiter` any more.
2. **Callers that hard-code `Manager` today move to the same helper:** socket reload (`useSocketEvents.js` L106, L134), reload after placing / changing an order (`OrderEntry.jsx` L1545, L1558, L3356; `OrderContext.jsx` L36), running orders in reports (`AllOrdersReportPage.jsx` L227, `reportService.js` L632). Callers that already send `permissions[0]` use the helper too, and dispatch (BUG-628) moves to it.
3. **Still unverified:** that each type returns the right order list and accepts the action (running orders, confirm, cancel, ready, serve, dispatch). The owner will ask the backend in one brief question (Q-12): how each of the 6 role types behaves on each of these APIs. Q-2 is merged into Q-12 (OQ-8 merge: owner asked for one question).
4. **Open point for the backend answer:** what to send for a user whose list has no role type. The earlier "no silent `Manager` fallback" idea needs the backend's view; not decided.
5. **Risk:** a waiter's list that switched to all orders after a socket reload (hard-coded `Manager`) will now stay on the waiter's own orders. A `Billing` or `STATION` user gets whatever the backend returns for that type. If Q-12 shows a type behaves badly, this rule is reopened.

### C-08: API `role_name` parameter — FROZEN 2026-12-18

Findings:
- Every role's list starts with its role type (`roleTransform.js` prepends it). Backend role types: `STATION`, `Waiter`, `Manager`, `Billing`, `Buffet`, `Delivery` (`07_all_role_list.json`). All 3 saved Owner logins start with `Manager`.
- Flutter sends `Manager` if `role` contains `Manager`, otherwise `Waiter` (Flutter handover 4.2).

| Order request | React sends today | Where |
|---|---|---|
| Running orders at login, polling, Refresh | `permissions[0]`, fallback `Manager` | `LoadingPage.jsx` L557, `useOrderPollingReconciliation.js` L274, `useRefreshAllData.js` L44 |
| Confirm, cancel, Ready, Serve, Dispatch | `permissions[0]`, fallback `Manager` | `DashboardPage.jsx` L1417, L1442, L1679, L1704; `OrderEntry.jsx` L1651; `OrderCard.jsx` L333; `TableCard.jsx` L136 |
| Reload after socket update | always `Manager` | `useSocketEvents.js` L106, L134 |
| Reload after placing / changing an order | always `Manager` | `OrderEntry.jsx` L1545, L1558, L3356 (`OrderContext.jsx` L36 default) |
| Running orders inside reports | always `Manager` | `AllOrdersReportPage.jsx` L227, `reportService.js` L632 |

Effect: a waiter's list can switch to all orders after a socket update or after placing an order. `Billing`, `STATION`, `Delivery` and `Buffet` roles send words Flutter never sends.

Owner decision (**points 1 and 2 superseded 2026-12-19, see the confirmation block below; points 3 and 4 still apply**):
1. **Same rule as Flutter:** `role_name` = `Manager` if the user's list contains `Manager`, otherwise `Waiter`. One shared rule used by every caller above, including socket reload, order-screen reload and reports. No silent `Manager` fallback.
2. **Billing and the other role types** get `Waiter` unless their list contains `Manager`. A cashier who must see all orders needs `Manager` in the role.
3. **Dispatch** (BUG-628) moves to the same rule.
4. **Backend to reconfirm** (brief Q-12): only `Manager` / `Waiter` are expected, and what happens today with `Billing`, `STATION`, `Delivery`, `Buffet`.
5. Not a permission key; no new key.

Risk: Billing / Delivery / STATION / Buffet users without `Manager` will see only their own orders, as in Flutter. Roles must be checked before release.

### C-09: All Settings tabs, one key each — confirmation 2026-12-19 (decision 2 changed)

Open question OQ-13, owner direction: **every All Settings tab gets its own key; where the backend has none, new keys are needed.** This replaces C-09 decision 2 ("all other tabs `restaurant_settings`"). Same principle as N-03 (one key per report). Checked: the backend list has no key for any of the other 10 tabs, except `restaurant_setup` ("Access to my restaurant", id 3, unused in Flutter and React), which fits Restaurant Info. The existing `discount` key is a per-order permission, not setup.

| Tab | Key | New? |
|---|---|---|
| Restaurant Info | `restaurant_setup` (existing, unused until now) | No |
| Operating Hours | `operating_hours` | Yes |
| Tax & GST | `tax_gst` | Yes |
| Payment Methods | `payment_methods` | Yes |
| Discount Types | `discount_types` | Yes |
| Printers | `printer_management` | No (frozen earlier) |
| Cancellation Reasons | `cancellation_reasons` | Yes |
| Table Management | `table_management` | No (frozen earlier) |
| Delivery Settings | `delivery_management` | No (frozen earlier) |
| General Settings | `restaurant_settings` (keeps its meaning) | No |
| Service Charge | `service_charge` | Yes |
| Order Alerts | `order_alerts` | Yes |
| Test Notifications | `test_notifications` (owner chose a key over "no key") | Yes |

Owner decisions (suggestions accepted as proposed):
1. **Eight new keys:** `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications` (brief A-7 to A-14). Names are the agent's proposal, accepted by the owner.
2. **Restaurant Info on `restaurant_setup`** (existing key). The sidebar Restaurant Setup item (`/restaurant-settings`) stays on `restaurant_settings` as frozen in C-09 decision 1.
3. **Existing roles:** one-time backend grant of A-7 to A-14 to every role that has `restaurant_settings` today (same approach as OQ-6).
4. **Until a new key exists in the backend,** that tab stays on `restaurant_settings`. Missing key: hide the tab (OQ-12). The Settings section shows if the user holds any Settings key.
5. **`/local-printer-setup`** goes on `printer_management` (route protection itself is C-10). **`coupon`** (backend key id 9, used by Flutter): nothing to gate until a coupon setup screen exists in React (row G-50); the key stays in the role form. Confirmed by the owner 2026-12-19 (option a).

Risk: roles that hold `restaurant_settings` but not a new key lose that tab until the backend grant is done. Roles must be checked before release.

### C-09: missing key behaviour — confirmation 2026-12-19

Open question OQ-12, answered by the owner: **option a, hide.** A user without the key for a Settings item or an All Settings tab does not see it. Example: without `printer_management`, the Printers item and the Printers tab are not shown. The page itself is protected by redirect in C-10 (typing the address does not open it). Same behaviour as Ready / Serve (C-05) and the Customer Intelligence reports (C-07). No "No permission" disabled state.

### C-09: Dashboard Display — confirmation 2026-12-19

Open question OQ-11, answered by the owner: **no key. Dashboard Display is visible to every logged-in user**, because it is a local screen configuration that does not affect other users. The agent recommended this instead of `restaurant_settings` or a new `dashboard_display` key, and the owner confirmed it.

Checked in code: `StatusConfigPage.jsx` saves to the browser's local storage on that device (L575-583) and then refreshes the station panel; nothing it saves goes to the backend. Caveat: the page also holds order-taking rules (customer name / phone required for walk-in, dine-in and takeaway, room ID upload, weight prompt, order taking, QSR mode); they are device-local too, so another user on the same tablet is affected.

Consequences: no new key and no backend work; Dashboard Display leaves the Settings key check (the Settings section is still shown if the user holds any of the 5 Settings keys). The owner will move these settings to the server in a separate CR, see note N-05.

### C-09: Settings sidebar children not checked — FROZEN 2026-12-18, completed 2026-12-19 (see the confirmation blocks above)

Findings (`Sidebar.jsx` L41-52, L113-125, L364-367; `SettingsPanel.jsx` L21-33; `App.js` L242-261):
- The whole Settings section is gated on `restaurant_settings`. Its children are not checked.

| Item under Settings | Opens | Flutter key |
|---|---|---|
| Restaurant Setup | `/restaurant-settings` | `restaurant_settings` |
| Delivery Management | `/delivery-management` | `delivery_management` |
| Table Management | `/settings` (Table Management tab) | `table_management` |
| Printers | `/settings` (Printers tab) | `printer_management` |
| Employee Management | `/employees` | `employee` |
| Dashboard Display | `/visibility/status-config` | none (no key; decided in OQ-11) |
| All Settings | `/settings`, 13 tabs: Restaurant Info, Operating Hours, Tax & GST, Payment Methods, Discount Types, Printers, Cancellation Reasons, Table Management, Delivery Settings, General Settings, Service Charge, Order Alerts, Test Notifications | mainly `restaurant_settings` |

- All 5 keys exist in the backend list; all 3 saved Owner logins have all 5. React checks none of `employee`, `table_management`, `printer_management`, `delivery_management`.
- The pages behind the links are login-only (C-10 / BUG-720). Three links open the same `/settings` page (H-2).

Owner decision:
1. **Each Settings item gets its own existing key:** Restaurant Setup `restaurant_settings`; Delivery Management `delivery_management`; Table Management `table_management`; Printers `printer_management`; Employee Management `employee`. The Settings section is shown if the user has **any** of these keys. No new key.
2. **All Settings tabs:** Printers tab `printer_management`, Table Management tab `table_management`, Delivery Settings tab `delivery_management`; ~~all other tabs `restaurant_settings`~~ **changed 2026-12-19 (OQ-13): every other tab gets its own key, see the confirmation block.**

Open, for the next agent to confirm with the owner:
3. **Dashboard Display** (`/visibility/status-config`, no Flutter key): a) `restaurant_settings` (recommended) b) new key `dashboard_display`.
4. **Missing key:** ~~a) hide / b) disabled~~ — **decided 2026-12-19 (OQ-12): a, hide** the sidebar item / tab; the page itself is protected in C-10.
5. **"Also need to check if mor..."** — owner's message was cut off. Agent's reading: check whether more Settings items or tabs need their own key. Candidates to investigate and present: the other 10 All Settings tabs (for example Discount Types, Payment Methods, Cancellation Reasons, Tax & GST, Service Charge), the separate `/local-printer-setup` page (G-54), and Flutter keys in section 5.5 not yet mapped (`coupon`). Confirm the reading with the owner first.

Risk: roles with `restaurant_settings` but without the other keys lose Employees, Tables, Printers or Delivery (matches Flutter). Roles with those keys but without `restaurant_settings` gain them. Hiding links does not protect the pages (C-10).


### C-04: Confirm / Accept gate (OD-11 / G-14) — confirmation 2026-12-20

Question Q2 of the handover, answered by the owner: **only users with `confirm_order` can accept (option a).**

How React works today (code checked 2026-12-20): scan, QR and app orders arrive as `yetToConfirm`. The Accept pop-up (`ScanOrderPopOut.jsx`: Accept calls `handleConfirmOrder`, Reject calls the cancel-modal path) and the card buttons (`OrderCard` accept / confirm, `TableCard` confirm) are open to every user.

Decision:
1. **Accept and Reject on unconfirmed orders need `confirm_order`** (the pop-up and the card buttons, both views). A user without it still sees the order and its details, but not the buttons.
2. **Not for Swiggy and Zomato (aggregator) orders:** the owner said the Accept pop-up is not applicable to them; they keep their own flow (C-11).
3. **Agent's reading, not objected by the owner (check at planning):** Reject in the pop-up needs `confirm_order` too, because it is the same pop-up.
4. **Backend:** grant `confirm_order` once to the roles that confirm orders today and enforce it on the confirm and reject APIs (brief Q-16, now a grant and enforcement ask, Phase 1).

Risk: roles that accept online orders today lose the buttons until the grant is done. CRITICAL gate flow applies.

### OD-07, OD-08, OD-09 and printer points Q-P3 to Q-P6 — confirmation 2026-12-20

- **OD-08 part 2 (Q1):** an empty `category_ids` list shows every category. The owner confirmed with the team that Flutter does the same until a category is selected (this corrects the earlier note that Flutter shows nothing). Brief Q-13 answered.
- **OD-11 / G-14 (Q2):** see the C-04 block above.
- **OD-07 (Q3):** leave React as it is; the print agents decide which device prints. Printer brief Q-P1: not applicable to React.
- **OD-09 (Q4):** leave as it is; duplicates on several devices are possible. Printer brief Q-P2 closed with no change.
- **Q-P3:** auto prints always print, whether or not the user has `printer` (F-4 kept).
- **Q-P4:** keep skipping the Billing printer filter (OD-04 b, F-7 confirmed).
- **Q-P5:** a reprint of a paid bill or KOT from a closed day is allowed with `printer` only (re-check when N-01 is built).
- **Q-P6:** hide the Print button without `printer`; a "no printer found" message is a separate item, not part of this CR.
- **Phase plan:** all four items move into Phase 1; Phase 2 is empty. All non-key backend asks stay in Phase 1 (owner, 2026-12-20).
