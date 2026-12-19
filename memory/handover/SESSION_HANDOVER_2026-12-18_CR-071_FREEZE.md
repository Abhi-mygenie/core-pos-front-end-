# Session handover — CR-071 role gating freeze (2026-12-18)

**Read first:** `memory/handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (the method). This file says where the session stopped.
**Handover for the next agent:** `memory/handover/CR-071_NEXT_AGENT_HANDOVER_C01_C08_2026_12_18.md`. Freeze the open questions OQ-1 to OQ-13 with the owner first, then C-10.
**Role:** INVESTIGATION. Documentation only. No app code has been changed for CR-071. Do not plan, intake or implement until the owner freezes the whole report.

## Branch
- Working branch: `20261218_054317` on `Abhi-mygenie/core-pos-front-end-` (pushed). Source branch was `intake_17_dec_end_week_release`.
- Push uses the `GITHUB_PAT` secret. Never write the token into git config or print it.

## Frozen so far
| Item | Decision |
|---|---|
| P-1 | One function, one permission. `pos` is no longer a gate in React. Add Role form must load keys from the backend (BUG-766). |
| C-01 | Sidebar: `order`, `day_closure` (new), `sattle_report`, `expence`, `expense_setup` (new), `credit_management` (new), `pms` (new). Stays on `pos` until the backend sends the new key. |
| N-01 | Day lock for orders, expenses, purchases, credit: locks when backend says the day is closed, else at next business-day start (default 6 am IST). Blocks edit, delete, back-dated add. Support-only override. New keys `expense_edit`, `expense_delete`. |
| C-02 | One key `printer` for every print (KOT, bill, payment-screen Print Bill, report reprint). `printer` OR `print_icon` for one release. Aggregator and auto prints unchanged. |
| C-04 | Table view and order view use the same gate per button: `order_cancel`, `clear_payment`, `printer`. Card tap not gated; payment-screen collect needs `clear_payment`. BUG-721 widened. |
| C-09 (partly) | Settings items on their own existing keys (`restaurant_settings`, `delivery_management`, `table_management`, `printer_management`, `employee`); section shown with any; All Settings tabs Printers / Tables / Delivery on their own key. Open: Dashboard Display key, missing-key behaviour, check for more items (OQ-11 to OQ-13). |
| C-08 | `role_name` on order APIs: user's own role type, one shared rule for every caller (changed 2026-12-19, OQ-8; earlier rule `Manager` else `Waiter` superseded). Backend to describe each of the 6 types (Q-12). |
| C-07 | The 4 Customer Intelligence reports need `report` + `customer_management`; hide + redirect. Order-screen customer actions stay open. Unused `canCustomerManage` line removed. |
| C-06 | No change now. `order_edit_access` check stays (CR-489); form gets both keys through BUG-766; `swiggy_zomato_price` Flutter only. OQ-1 confirmed 2026-12-19: no React change; backend confirms key and Owner / Manager grant (Q-4). |
| C-05 | Keys and spelling from the backend. Ready buttons (order, item) need `Ready`; Serve buttons need `serve`; hide when missing. Aggregator Ready unchanged. Backend counts and renames lowercase `ready` / `loyalty` roles. Loyalty later, with wallet. |
| C-03 | `clear_payment` gates every collect / clear payment: running order on the POS, dashboard card bill button, hold, pay-later / TAB, Order Report Collect Bill, Credit Record Payment / Bulk Settle. `bill` is Flutter-only; React stops using it. |

## Parked
- N-02 action-level pass inside Menu Management, Daily Report, Settings, Inventory, Insights, Aggregator and other back-office screens.

## C-03 confirmations (answered 2026-12-18)
1. Key: existing `clear_payment`.
2. Changeover: `bill` OR `clear_payment` for one release on the POS order screen and dashboard cards, then `clear_payment` only.
3. PMS guest-folio payments: first outside C-03 (agent's reading); **changed 2026-12-19 (OQ-4): they need `clear_payment` too** (plus `pms` to open the screens).
4. Role-form label for `clear_payment`: "Collect payment".

## Still open from earlier (ask when relevant)
- G-26 decided 2026-12-19 (a): the WhatsApp payment-link button needs the restaurant setting AND `whatsapp_icon` (order card and Orders (Beta) modal); no new key; Q-15 asks the backend to confirm the key.
- OD-10 decided 2026-12-19 (a): cancel blocked when a payment link was sent or the order is a child order; the backend must expose both flags (Q-14).
- OD-08 (2026-12-19): React will apply `category_ids` (decided). What an empty list means is OPEN: the owner believes the backend auto-fills all categories and unneeded ones are removed, and will confirm with the backend (brief Q-13).
- 2026-12-19: owner confirmed only the open printer points (OD-07, OD-09, Q-P3 to Q-P6) are held; frozen printer gates stay in the release.
- 2026-12-19: printer discussion brief for the owner's team created (`backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`, page `CR-071_PRINTER_TEAM_BRIEF_2026_12_19.html`). OD-07 (`default_user` / `printing_option`) and OD-09 (aggregator `auto_kot_id`) are NOT decided; they wait for the team.
- OD-04 decided 2026-12-19: Billing offline-printer filter skipped (React prints through print agents); deliberate difference from Flutter.
- OD-03 decided 2026-12-19: `STATION`, `Delivery`, `Buffet` logins are blocked in React with "Please use the mobile app".
- C-14 FROZEN 2026-12-19: BUG-470 back to open (G-11); CR-396 backend done / frontend open; BUG-721 open (widened by C-04); registry edit at the end.
- C-13 FROZEN 2026-12-19: React accepts `true`, `'true'` and `1` for `gst_status`; Q-3 stays.
- C-12 FROZEN 2026-12-19: empty or missing `search_by` keeps React's behaviour (search all four fields); deliberate difference from Flutter.
- C-11 FROZEN 2026-12-19: `aggregator` is for orders only (orders not loaded or shown without it; one-time grant to roles with `order`); Aggregator section and setup page on `restaurant_settings`; setup key later; aggregator menu follows `menu`, inventory tab `inventory`, report tabs `report` (`aggregator_report` if a dedicated report is built).
- C-10 FROZEN 2026-12-19: every page needs the same key as its sidebar item; redirect by `PermissionRoute`; landing: `/dashboard` with `order`, else first allowed report, else "No access" page. N-06 parked: user-defined landing page (later CR).
- C-09 / OQ-13 (part) 2026-12-19: every All Settings tab gets its own key; 8 new keys (`operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications`); Restaurant Info on `restaurant_setup`; grant to roles with `restaurant_settings`. `/local-printer-setup` on `printer_management`; `coupon` waits for a screen (confirmed). All open questions OQ-1 to OQ-13 are frozen; next is C-10.
- C-09 / OQ-12 confirmed 2026-12-19: a Settings item or tab without its key is hidden (page protected by redirect in C-10).
- C-09 / OQ-11 confirmed 2026-12-19: Dashboard Display needs no key, visible to every logged-in user (device-local). N-05 parked: move local dashboard settings to the server in a separate CR; gating in its phase two.
- OQ-10 confirmed 2026-12-19: N-02, N-03, N-04 stay parked until after C-14 and report sections 5-9.
- C-05 / OQ-9 confirmed 2026-12-19: backend keys used as they are; Q-5 dropped; Q-10 (count and rename lowercase `ready` / `loyalty` roles) stays.
- C-08 / OQ-8 confirmed 2026-12-19: backend accepts all 6 types; rule changed to the user's own role type; Q-2 merged into Q-12.
- C-01 / OQ-7 confirmed 2026-12-19: the 6 new key names are final.
- C-01 / OQ-6 confirmed 2026-12-19: one-time backend grant of the new keys (A-1 to A-4 to roles with `pos`; A-5 / A-6 to roles with `expence`).
- N-01 / OQ-5 confirmed 2026-12-19: whole day lock waits for backend (closed-day status, server time, server enforcement); no device-clock fallback.
- C-03 / OQ-4 confirmed 2026-12-19: PMS guest-folio checkout needs `clear_payment`.
- C-05 / OQ-3 confirmed 2026-12-19: role form shows every key a role holds (BUG-766).
- N-04 parked (2026-12-19): Wallet (`virtual_wallet`) and Loyalty together, after C-14 and sections 5-9.
- C-08: backend to describe how each of the 6 role types behaves on each order API (Q-12; Q-2 merged).
- N-03 parked: one key per report in Insights and Daily Report; later investigation.
- (closed 2026-12-19, OQ-1) `order_edit_access` grant: backend confirms key and grants once if missing (Q-4).
- (N-01 device clock: closed 2026-12-19, OQ-5: whole day lock waits for backend B-1, B-3, B-4)
-  one-time grant of new keys vs manual role setup; (names of the 6 new keys: confirmed final 2026-12-19, OQ-7).

## Per-item review pages — DONE 2026-12-18
Pages for P-1, C-01, C-02, C-03, C-04, C-05, C-06, C-07, C-08, C-09, C-10, C-11, C-12, C-13, C-14, N-01, N-03, N-02, N-04, N-05, N-06 generated from section 13 by the builder; linked from section 4.1. Process note step 7 now requires a page and link for every future item.

## Next item
First the open questions OQ-1 to OQ-13 (see `CR-071_NEXT_AGENT_HANDOVER_C01_C08_2026_12_18.md`), one per turn. Then C-10 (sidebar and routes disagree, BUG-720). Old line kept for history: C-09 — sidebar children are not checked (Settings children: Employees, Tables, Printers, Delivery). Follow the process note, one item per turn.

## Review pages (public, remove before production deploy)
`<REACT_APP_BACKEND_URL>/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html`, `<REACT_APP_BACKEND_URL>/CR-071_BACKEND_BRIEF_2026_12_18.html` and one page per item `<REACT_APP_BACKEND_URL>/CR-071_<ID>_2026_12_18.html`. Rebuild with `python3 /app/memory/investigations/build_cr071_html.py` (needs `pip install markdown`).
