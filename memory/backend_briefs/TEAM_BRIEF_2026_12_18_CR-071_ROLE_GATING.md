# Backend brief — CR-071 Role gating (React POS)

**Date:** 2026-12-18 | **From:** React POS frontend | **To:** Backend team
**Status:** LIVING DOCUMENT. It contains only what the owner has frozen (rule P-1, conflicts C-01 to C-14, day lock N-01, and the section 9 decisions made so far). More asks are added as the remaining owner decisions are frozen. Printer questions for the owner's team are in `CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`.
**Source:** `investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md`, section 13.

---

## 1. Background

The owner has frozen this rule for the React POS: **one function, one permission.** Every screen and every sensitive action gets its own permission key. React reuses an existing key where one exists and needs a new key where none exists. React will stop using `pos` as a gate.

React reads permissions from the `role` array of the profile response and matches each string exactly (case-sensitive). The Add Role form will read its list from `all-role-list`.

---

## 2. Ask A — new permission keys

Key names are final (owner, OQ-7, 2026-12-19). Please add these keys to the role module catalog (`all-role-list`) so they can be ticked on a role and are returned in the profile `role` array.

| # | Key | What it allows | Replaces in React today | Frozen in |
|---|---|---|---|---|
| A-1 | `day_closure` | Open Day Closure and close the day | `pos` | C-01 |
| A-2 | `expense_setup` | Open Expense Setup (expense master: items, categories, prices) | `pos` | C-01 |
| A-3 | `credit_management` | Open Credit Management | `pos` | C-01 |
| A-4 | `pms` | Open Rooms & Reservations | `pos` | C-01 |
| A-5 | `expense_edit` | Edit a saved expense | no check today | N-01 |
| A-6 | `expense_delete` | Delete a saved expense | no check today | N-01 |
| A-7 | `operating_hours` | All Settings tab: Operating Hours | `restaurant_settings` | C-09 |
| A-8 | `tax_gst` | All Settings tab: Tax & GST | `restaurant_settings` | C-09 |
| A-9 | `payment_methods` | All Settings tab: Payment Methods | `restaurant_settings` | C-09 |
| A-10 | `discount_types` | All Settings tab: Discount Types | `restaurant_settings` | C-09 |
| A-11 | `cancellation_reasons` | All Settings tab: Cancellation Reasons | `restaurant_settings` | C-09 |
| A-12 | `service_charge` | All Settings tab: Service Charge | `restaurant_settings` | C-09 |
| A-13 | `order_alerts` | All Settings tab: Order Alerts | `restaurant_settings` | C-09 |
| A-14 | `test_notifications` | All Settings tab: Test Notifications | `restaurant_settings` | C-09 |

Existing keys React will now use for these sections (no backend change): `order` (Dashboard / order screen), `sattle_report` (Settlement Report), `expence` (entering expenses).

**Please confirm for each key:**
1. The exact string you will send. React matches case exactly, so `day_closure` and `Day_Closure` are different keys.
2. The catalog category it will sit in (`frontend`, `backend` or `report`).
3. The module ID.

**Existing roles (owner confirmed 2026-12-19, OQ-6: one-time backend grant):** until a new key exists, React keeps that section on `pos`. When the keys go live, any role that has `pos` but not the new key loses the section. To avoid that, we propose a one-time grant of A-1 to A-4 to every role that has `pos` today, and of A-5 and A-6 to every role that has `expence`. A-7 to A-14 are granted once to every role that has `restaurant_settings` today (owner, OQ-13). The existing key `aggregator` (id 17) is granted once to every role that has `order` today (owner, C-11), because React will stop loading and showing Swiggy / Zomato orders for users without it; please confirm it is in every catalog. Existing keys used for the other tabs, no backend change: `restaurant_setup` (Restaurant Info tab; please confirm it is in every catalog), `restaurant_settings` (General Settings tab), `printer_management`, `table_management`, `delivery_management`.

---

## 3. Ask B — day closed status

Owner rule (frozen, N-01): once a day is closed, nothing for that day can be edited, deleted or back-dated. This covers orders (change payment, mark unpaid), expenses, purchases and credit.

| # | Ask | Detail |
|---|---|---|
| B-1 | **Required.** Return a "day closed" status per business date | React needs to ask "is business date X closed for this restaurant?". Either a field on the profile / settlement response or a small endpoint. React found no such status in any response it reads today. |
| B-2 | Tell us what action closes a day | The Day Closure screen settles cash per waiter (`get-settlement-report`, `settlement`, `self-settlement`). Is there a separate "close day" action, or is the day closed when all waiters are settled? |
| B-3 | **Required.** Enforce the lock on the server | Reject edit, delete and back-dated create for a closed business date on these APIs: order payment change, mark unpaid, expense create / update / delete, purchase create, credit entry removal. A frontend-only lock can be bypassed by a direct API call. |
| B-4 | **Required.** Send server time (IST) | If the day was not closed, React locks it at the restaurant's business-day start on the next day (default 6 am IST). Owner decision (OQ-5, 2026-12-19): React will not use the device clock. The whole day lock waits for B-1, B-3 and B-4. |
| B-5 | Support override | The owner wants a locked day to be changeable only through support. Please confirm how support will do this. |

**No fallback (owner, OQ-5, 2026-12-19):** the day lock ships only when B-1, B-3 and B-4 are delivered. Until then React keeps today's today-and-yesterday rule. Please also confirm that the restaurant schedule's opening time is the "business-day start".

---

## 4. Questions

| # | Question | Why we ask |
|---|---|---|
| Q-1 | Does the backend enforce `role` permissions on its APIs, or is the frontend the only gate? | CR-492 found `complementary_food` is not enforced server-side. |
| Q-2 | *(Merged into Q-12 on 2026-12-19.)* | |
| Q-3 | Is `gst_status` sent as a boolean or as the string `'true'`? | C-13 (owner, 2026-12-19): React will accept `true`, `'true'` and `1` as GST on. Please confirm which type the profile sends, so both sides agree. |
| Q-4 | Is `order_edit_access` in every restaurant's catalog? Owner logins in our samples do not have it. | When the restaurant setting is on, an owner without the key cannot edit a printed order. C-06 / OQ-1 (owner, 2026-12-19): React only binds the key via BUG-766. Please confirm the key is in every catalog and that Owner and Manager roles hold it; if not, grant it once. |
| Q-5 | *(Dropped 2026-12-19, OQ-9: `Ready` and `Loyalty` are the backend's own keys, already used by Flutter. Nothing to confirm. See Q-10.)* | |
| Q-6 | Is `clear_payment` in every restaurant's role catalog, and can it be granted once to every role that has `bill` today? | C-03: React accepts `bill` OR `clear_payment` for one release, then `clear_payment` only. Roles with `bill` only must get `clear_payment` before that release ends. Please also change the catalog label to "Collect payment" if the label comes from the backend. OQ-4 (2026-12-19): PMS guest-folio checkout also needs `clear_payment`, so hotel front-desk roles must hold it too; please include them in the grant. |
| Q-7 | Do the payment-collect APIs (order collect, credit record payment, bulk settle) check `clear_payment` on the server? | Same reason as Q-1. |
| Q-8 | Can `printer` be granted once to every role that has `print_icon` today? | C-02: React gates every print on `printer`. For one release it also accepts `print_icon`, then `printer` only. Roles with `print_icon` only lose printing after that release unless granted. |
| Q-9 | Do the print APIs check `printer` on the server? | Same reason as Q-1. C-02 and C-04 move every print in React (KOT, bill, report reprint) to `printer`. |
| Q-10 | Roles saved with lowercase `ready` / `loyalty`: please count them and, if any exist, rename them once to `Ready` / `Loyalty`. | C-05: the old React role form saved the lowercase spelling, which neither Flutter nor React recognises. React will gate the Ready button on `Ready` and the Serve button on `serve`. |
| Q-11 | Do the mark-ready and mark-served APIs (order and item) check `Ready` / `serve` on the server? | Same reason as Q-1. |
| Q-12 | Order APIs `role_name` (running orders, confirm, cancel, ready, serve, dispatch). We understand the backend accepts all 6 role types: `STATION`, `Waiter`, `Manager`, `Billing`, `Buffet`, `Delivery`. For each type and each of these APIs, what does the backend return or allow (for example all orders or only the user's own orders)? What should React send for a user whose role list has no role type? | C-08 (changed 2026-12-19, OQ-8): React will send the user's own role type from one shared helper, for every caller (including socket reload, order-screen reload, reports and dispatch). We need this answer to confirm the rule is safe. |
| Q-13 | **ANSWERED 2026-12-20 by the owner** (confirmed with the team): an empty `category_ids` list means every category shows, as in Flutter. Still open for the backend: when a new category is added, is it added to existing employees' lists automatically? | OD-08 (2026-12-20): React shows an employee only the categories in the list; an empty list shows all. |
| Q-14 | Cancel order / cancel item: please add two fields to the order response React reads: (1) a flag that a payment link was sent for this order, and (2) a flag that the order is a child of a parent order. Please also say whether the cancel API already rejects these cases. | OD-10 (owner, 2026-12-19): React will block cancel when a payment link was sent or the order is a child order, as Flutter does. React found no such field in the order data today. |
| Q-15 | Is `whatsapp_icon` in every role catalog? How many roles hold it today? | G-26 (owner, 2026-12-19): React will require `whatsapp_icon` (plus the restaurant setting) to show the WhatsApp payment-link button. Roles without it lose the button. |
| Q-16 | `confirm_order` (OD-11 / G-14, decided 2026-12-20): React will show Accept / Reject on unconfirmed scan, QR and app orders only to users with `confirm_order`; others see the order without the buttons (not for Swiggy / Zomato). Please (a) grant `confirm_order` once to every role that confirms orders today, (b) enforce it on the confirm and reject APIs, and (c) confirm the Flutter POS behaves the same. | OD-11 / G-14: decided, Phase 1. Without the grant, roles that accept online orders today lose the buttons. |
| Q-17 | `Billing` role, `bill_user_view` (employee-level) and `order_payment_type = prepaid` (restaurant-level): in Flutter they open the billing / beach billing experience. How should these work in the React app: a billing landing, QSR mode, an order-taking mode, or something else? Should the setting live on the employee, the restaurant or the device? (Also for the Flutter team.) | OD-19 (owner, 2026-12-19): no change now. React keeps the landing on `/dashboard`; QSR mode, order taking and the default view stay local settings in Dashboard Display. To be taken in a later phase with notes N-05 and N-06. |
| Q-18 | `assign_online_order` (id 21, "Permission to assign online orders"): please grant it once to the roles that handle delivery today (proposal: every role that has `order`), and confirm the backend rejects edit, collect and rider-assign on a delivery order for a user without it when `delivery_assign` is Yes. | G-21 (owner, 2026-12-19): when `delivery_assign` is ON, React will hide Assign Rider, Reassign, Change, Edit and Collect on a delivery order without this key. |
| Q-19 | `physicalqty_master` (id 99): please grant it once to the roles that do stock recounts today, and confirm the stock APIs reject a recount (`physical_qty`) from a user without it. | G-57 (owner, 2026-12-19): React will hide the Stock Audit recount and the sub-recipe recount without this key, and send `physicalqty_master: true` only with it. |

---

## 5. Change log

| Date | Change |
|---|---|
| 2026-12-18 | Created. Asks from P-1, C-01 and N-01. |
| 2026-12-18 | C-03 frozen: questions Q-6 and Q-7 added. No new key. |
| 2026-12-18 | C-03 confirmations: one-release `bill` OR `clear_payment` changeover; label "Collect payment". |
| 2026-12-18 | C-02 frozen: one key `printer` for every print; Q-8 (one-time grant from `print_icon`) and Q-9 added. No new key. |
| 2026-12-18 | C-09 partly frozen: Settings items on their own existing keys (`restaurant_settings`, `delivery_management`, `table_management`, `printer_management`, `employee`). No new key, no backend ask yet. |
| 2026-12-18 | C-08 frozen: `role_name` = `Manager` if the list contains `Manager`, else `Waiter`, for every caller. Q-12 added (backend to reconfirm). No new key. |
| 2026-12-18 | C-07 frozen: the 4 Customer Intelligence reports need `report` + `customer_management` (existing). No backend ask now. N-03 parked: one key per Insights / Daily Report report; new keys likely later. |
| 2026-12-18 | C-06 frozen: no change now. `order_edit_access` stays as built; `swiggy_zomato_price` Flutter only. Q-4 grant open. No new key. |
| 2026-12-19 | R-05 parked under N-03 (`room_report`). No backend ask now. |
| 2026-12-19 | G-57 decided: stock recount needs `physicalqty_master`. New question Q-19 (grant). |
| 2026-12-19 | N-07 parked: delivery-order visibility by employee (`delivery_man`, `show_online_order`) is for the next phase. No backend ask now. |
| 2026-12-19 | G-21 decided: Assign / Edit / Collect on delivery orders need `assign_online_order` when `delivery_assign` is ON. New question Q-18 (grant). |
| 2026-12-19 | OD-22 decided: navigation clean-up (H-2 to H-6) is a separate CR in the next phase. No backend ask. |
| 2026-12-19 | OD-19 decided: no change now. New question Q-17 for the backend and Flutter teams (later phase). |
| 2026-12-19 | OD-18 decided: the unused restaurant switches (5.8 ❌ rows) move to a separate settings-parity CR. No backend ask. |
| 2026-12-19 | OD-13 decided: no change this phase; `table_view` is not gated in React (view managed from Dashboard Display). No backend ask. |
| 2026-12-19 | OD-12 decided: Transfer Table stays hidden without `transfer_table`. No backend ask. |
| 2026-12-19 | OD-11 / G-14 pending: new question Q-16 on `confirm_order`, for the backend and the Flutter POS team. |
| 2026-12-20 | OD-08 part 2 answered (empty list shows all; Q-13 answered). OD-11 / G-14 decided: `confirm_order` gates Accept / Reject (Q-16 now a grant and enforcement ask). OD-07 and OD-09 decided with no React change. All non-key asks stay in Phase 1. |
| 2026-12-19 | G-26 decided: the WhatsApp payment-link button needs `whatsapp_icon`. New question Q-15. |
| 2026-12-19 | OD-10 decided: block cancel after a payment link or for child orders. New question Q-14 (two flags on the order). |
| 2026-12-19 | OD-08 (part): React will apply `category_ids`. New question Q-13 on how the backend fills the list. |
| 2026-12-19 | OD-04 decided: Billing offline-printer filter skipped in React. No backend ask. |
| 2026-12-19 | OD-03 decided: React blocks `STATION`, `Delivery` and `Buffet` logins with "Please use the mobile app". No backend ask. |
| 2026-12-19 | C-14 frozen: registry drift decided (BUG-470 back to open, CR-396 frontend open). No backend ask. |
| 2026-12-19 | C-13 frozen: React will accept `true`, `'true'` and `1` for `gst_status`; Q-3 still asks the backend to confirm the type. |
| 2026-12-19 | C-12 frozen: empty `search_by` keeps React's all-fields behaviour. No backend ask. |
| 2026-12-19 | C-11 frozen: React will not load or show aggregator orders without `aggregator`; one-time grant of `aggregator` to every role with `order`. Aggregator menu follows `menu`, reports follow `report`. |
| 2026-12-19 | C-11 (part): Aggregator section and setup page on `restaurant_settings`; `aggregator` for orders only; a separate setup key later (not asked yet). |
| 2026-12-19 | C-10 fully frozen: landing rule decided in React. N-06 parked (user-defined landing page, later CR; likely a server-side field). No backend ask now. |
| 2026-12-19 | C-10 (part) frozen: every page needs the same key as its sidebar item; redirect by React. No new key and no new backend ask. |
| 2026-12-19 | OQ-13 done: `/local-printer-setup` on `printer_management`; `coupon` waits for a coupon screen. No new backend ask. |
| 2026-12-19 | OQ-13 (part): every All Settings tab gets its own key. New keys A-7 to A-14 added, one-time grant to roles with `restaurant_settings`; `restaurant_setup` used for Restaurant Info. |
| 2026-12-19 | OQ-12 confirmed: a Settings item / tab without its key is hidden. No backend ask. |
| 2026-12-19 | OQ-11 confirmed: Dashboard Display needs no key (device-local). N-05 parked: moving dashboard settings to the server is a separate CR; no backend ask now. |
| 2026-12-19 | OQ-9 confirmed: use the backend's keys as they are. Q-5 dropped; Q-10 (count and rename lowercase `ready` / `loyalty` roles) stays. |
| 2026-12-19 | OQ-8 confirmed: C-08 rule changed to the user's own role type for every caller; Q-2 merged into Q-12, which now asks how each of the 6 role types behaves on each API. |
| 2026-12-19 | OQ-7 confirmed: the six key names in section 2 are final. |
| 2026-12-19 | OQ-6 confirmed: one-time backend grant of A-1 to A-4 to every role with `pos`, and of A-5 / A-6 to every role with `expence`. |
| 2026-12-19 | OQ-5 confirmed: the whole day lock waits for the backend. B-1, B-3, B-4 are required; no device-clock fallback. |
| 2026-12-19 | OQ-4 confirmed: PMS guest-folio payments need `clear_payment` (C-03 widened); Q-6 grant to include hotel front-desk roles. |
| 2026-12-19 | OQ-3 confirmed: role form shows every key a role holds (BUG-766). No backend ask. |
| 2026-12-19 | OQ-2 confirmed: Wallet (`virtual_wallet`) and Loyalty parked as note N-04; no backend ask now. |
| 2026-12-19 | OQ-1 confirmed: no React change; backend confirms `order_edit_access` in every catalog and grants it once to Owner and Manager if missing (Q-4). |
| 2026-12-18 | C-05 frozen: Ready buttons on `Ready`, Serve buttons on `serve` (both existing). Q-10 (count and rename lowercase roles) and Q-11 added. No new key. |
| 2026-12-18 | C-04 frozen: table view uses the same gates as order view (`order_cancel`, `clear_payment`, `printer`). No new key, no new ask. |
| 2026-12-31 | Backend verification on preprod (read-only, one restaurant): all 14 keys A-1 to A-14 are in the catalog; no one-time grant done yet. New section 6 with the role-wise grant table and open points V-1 to V-6. No decision changed. |

---

## 6. Backend verification on preprod — 2026-12-31

**What this is:** a read-only check of what the backend has built so far against Ask A (section 2). **Restaurant:** The Goan Kitchen, Owner login, `preprod.mygenie.online`. **Calls (all read-only, after login):** `profile`, `all-role-list`, `role-list`, `role-master-list`, `employees-list`. Nothing was created or changed. **Evidence:** `evidence/CR-071/backend_verification_2026-12-31/` (tokens and personal data removed; `run1` = first check, `run2` = after the backend added the remaining keys).

**Limits:** one restaurant only. No low-rights login was used (all 4 employees of this restaurant are Owner). It is not yet proven that a ticked new key comes back in a user's profile, because no role holds a new key. Server-side enforcement (Q-1, Q-7, Q-9, Q-11) was not tested.

### 6.1 Keys in the catalog (`all-role-list`)

Result: **all 14 keys exist with the exact agreed spelling.** First check: 4 of 14 (A-1 to A-4). Second check the same day: all 14. Catalog size 64 to 74 keys, nothing removed.

| # | Key | Module ID | Catalog category | Created | First check | Second check |
|---|---|---|---|---|---|---|
| A-1 | `day_closure` | 113 | report | 2026-12-18 | present | present |
| A-2 | `expense_setup` | 114 | frontend | 2026-12-18 | present | present |
| A-3 | `credit_management` | 115 | frontend | 2026-12-18 | present | present |
| A-4 | `pms` | 108 | frontend | 2026-12-07 | present | present |
| A-5 | `expense_edit` | 117 | frontend | 2026-12-31 | missing | present |
| A-6 | `expense_delete` | 118 | frontend | 2026-12-31 | missing | present |
| A-7 | `operating_hours` | 119 | frontend | 2026-12-31 | missing | present |
| A-8 | `tax_gst` | 120 | frontend | 2026-12-31 | missing | present |
| A-9 | `payment_methods` | 121 | frontend | 2026-12-31 | missing | present |
| A-10 | `discount_types` | 122 | frontend | 2026-12-31 | missing | present |
| A-11 | `cancellation_reasons` | 123 | frontend | 2026-12-31 | missing | present |
| A-12 | `service_charge` | 124 | frontend | 2026-12-31 | missing | present |
| A-13 | `order_alerts` | 125 | frontend | 2026-12-31 | missing | present |
| A-14 | `test_notifications` | 126 | frontend | 2026-12-31 | missing | present |

This answers "please confirm for each key" in section 2 (exact string, category, module ID) from the API; the backend team has not confirmed it in writing.

### 6.2 One-time grants

Result: **not done.** No role holds any of the 14 new keys, including Owner (Owner login and profile still return the same 50 permissions in both checks). The role list was identical in both checks. The default role templates (`role-master-list`, 10 templates) contain none of the new keys.

Grants still missing on this restaurant, worked out by applying the section 2 rules to what each role holds today (13 roles, all "System Protected" and not editable from the app):

| Role | Grant | Because the role has |
|---|---|---|
| Accountant | nothing | none of the trigger keys |
| BAR | `aggregator` | `order` |
| Billing User | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
| captain | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
| Cashier | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
| Delivery Boy | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
| KDS | `aggregator` | `order` |
| Manager | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
|  | `clear_payment` | `bill` |
| Owner | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `expense_edit`, `expense_delete` | `expence` |
|  | `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications` | `restaurant_settings` |
| Station (Chef) | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
| Waiter | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
|  | `clear_payment` | `bill` |
| Waiter(S) | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |
|  | `printer` | `print_icon` |
| Waiter(T) | `day_closure`, `expense_setup`, `credit_management`, `pms` | `pos` |
|  | `aggregator` | `order` |

Other restaurants can have different roles, so the backend should apply the rules, not copy this table.

Grants that cannot be worked out from a key the role already holds (they depend on who does the work today); holders on this restaurant now:

| Key | Ask | Held today by |
|---|---|---|
| `confirm_order` | Q-16 | Billing User, Owner |
| `assign_online_order` | Q-18 | Cashier, Owner |
| `physicalqty_master` | Q-19 | no role |
| `order_edit_access` | Q-4 | no role |

### 6.3 Open points for the backend (new, from this check)

| # | Point |
|---|---|
| V-1 | Do the one-time grants of section 2 and Q-6, Q-8 (table in 6.2). Until they are confirmed, React keeps each function on its current key (transition rule). |
| V-2 | Should the new keys be added to the default role templates (`role-master-list`), so that newly set-up restaurants get them? Not asked before; owner to decide. |
| V-3 | `day_closure` is in the `report` category; the other 13 new keys are in `frontend`. Is that intended? |
| V-4 | A key `kot_print` (id 116, created 2026-12-18) is in the catalog and is not in this brief. What is it for? |
| V-5 | Not CR-071, seen in the same catalog: `razorpay_refund` appears 2 times (frontend id 111, backend id 107); `razorpay_manage` appears 2 times (frontend id 112, backend id 106). A role form that loads from the catalog (BUG-766) will show them twice. |
| V-6 | Owner question, not a backend ask: the `pos` rule also gives Day Closure, Expense Setup, Credit Management and Rooms to floor roles that hold `pos` (here: Waiter, Waiter(S), Waiter(T), captain, Delivery Boy, Station (Chef)). This keeps today's behaviour (OQ-6, frozen). The owner has not changed it. |
