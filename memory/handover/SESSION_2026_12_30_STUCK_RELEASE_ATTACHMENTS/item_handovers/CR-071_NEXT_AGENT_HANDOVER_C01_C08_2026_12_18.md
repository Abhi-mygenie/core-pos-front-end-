> **SUPERSEDED 2026-12-19.** Use `CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md`. This file is kept for history: all its open questions OQ-1 to OQ-13 and conflicts C-10 to C-14 are now frozen.

# CR-071 role gating — handover to the next agent (after C-08)

**Date:** 2026-12-18
**Role:** INVESTIGATION (Role 6 in `memory/control/AGENT_PROMPT_ALPHA.md`). Documentation only. **No app code changes. No planning, no intake.**
**Branch:** `20261218_054317` on `Abhi-mygenie/core-pos-front-end-`. Work and push only on this branch.

**Progress:** ALL OQ-1 to OQ-13 frozen 2026-12-19. C-10 frozen 2026-12-19. ALL conflicts C-01 to C-14 frozen 2026-12-19. Section 9 owner decisions: OD-03 decided (a, block `STATION` / `Delivery` / `Buffet` logins); OD-04 decided (b, skip Billing printer filter); OD-11 / G-14 pending (owner asking backend and Flutter POS team, Q-16); G-26 decided (a, payment-link button needs `whatsapp_icon`); OD-10 decided (a, block cancel after a payment link or for child orders; Q-14); OD-08 part 1 decided (React applies `category_ids`), part 2 open (empty list meaning, owner confirming with the backend, Q-13); printer team brief created (`backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`); OD-07 and OD-09 wait for the team's answers; remaining OD-07, 08, 09, 10, 11, 12, 13, 18, 19, 22. Next: report sections 5 to 9 (gate matrix, bug map, hyperlinks, backend points, OD-01 to OD-22), including Confirm (G-14) and Assign / Dispatch (G-21).

**Your first job:** go through the open questions in section 4 of this file with the owner, **one question per turn**, and freeze each one: first OQ-1 to OQ-10 (P-1, C-01 to C-08, N-01 to N-03), then OQ-11 to OQ-13 (C-09, which is partly frozen). Only when every question in section 4 is frozen, parked or dropped by the owner do you move to **C-10**.

---

## 1. Read these first, in this order

| # | File | Why |
|---|---|---|
| 1 | `memory/control/AGENT_PROMPT_ALPHA.md` (Role 6) | Your role and limits |
| 2 | This file | Where we stopped and what to do first |
| 3 | `memory/handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` | The working method (steps 1-8). Follow it exactly |
| 4 | `memory/handover/SESSION_HANDOVER_2026-12-18_CR-071_FREEZE.md` | Frozen table and stop point |
| 5 | `memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md` | Master report. Section 4 (conflicts), 4.1 (decision tracker), 5 (gate matrix), 13 (freeze log) |
| 6 | `memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` | Backend brief (new keys, asks, questions Q-1 to Q-12, change log) |
| 7 | `memory/evidence/CR-071/flutter_vendor_profile_access_gates.md` | Flutter reference (sections 4, 5.1-5.5) |

Before you start, summarise your understanding to the owner and wait for approval.

---

## 2. Frozen so far (do not reopen unless the owner does)

| Item | Decision (short) | Page |
|---|---|---|
| P-1 | One function, one permission. `pos` is no longer a gate in React. Add Role form loads keys from the backend (BUG-766). Until the backend adds a new key, the function stays on its current gate. | `CR-071_P-1_2026_12_18.html` |
| C-01 | Sidebar sections: Dashboard / order screen `order`; Day Closure `day_closure` (new); Settlement Report `sattle_report`; Expenses `expence`; Expense Setup `expense_setup` (new); Credit Management `credit_management` (new); Rooms & Reservations `pms` (new; per-screen keys in 5.10). Supersedes OD-01, OD-21 and the Credit / PMS part of OD-20. Stays on `pos` until the backend sends the new key. | `CR-071_C-01_2026_12_18.html` |
| N-01 | Day lock for orders, expenses, purchases, credit: locks when backend says the day is closed, else at next business-day start (default 6 am IST). Blocks edit, delete, back-dated add. Support-only override. New keys `expense_edit`, `expense_delete`. | `CR-071_N-01_2026_12_18.html` |
| C-02 | One key `printer` for every print (KOT, bill, payment-screen Print Bill, report reprint). `printer` OR `print_icon` for one release, then `printer` only. Aggregator prints (BUG-286) and auto prints unchanged. | `CR-071_C-02_2026_12_18.html` |
| C-03 | `clear_payment` gates every collect / clear payment (POS running order, dashboard card, hold, pay-later / TAB, Order Report Collect Bill, Credit Record Payment / Bulk Settle). `bill` is Flutter only; `bill` OR `clear_payment` for one release. PMS guest-folio checkout also needs `clear_payment` (OQ-4, 2026-12-19). Role-form label "Collect payment". | `CR-071_C-03_2026_12_18.html` |
| C-04 | Table view and order view use the same gate per button: `order_cancel`, `clear_payment`, `printer`. Card tap not gated; collect on the payment screen needs `clear_payment`. Confirm and Assign decided later in section 5 (G-14, G-21). BUG-721 widened. | `CR-071_C-04_2026_12_18.html` |
| C-05 | Keys and spelling from the backend. Ready buttons (order + per item) need `Ready`; Serve buttons need `serve`; hide when missing. Aggregator Ready unchanged. Backend counts and renames lowercase `ready` / `loyalty` roles (Q-10). | `CR-071_C-05_2026_12_18.html` |
| C-06 | No React change. `order_edit_access` check (CR-489) stays; form gets `order_edit_access` and `swiggy_zomato_price` via BUG-766. `swiggy_zomato_price` Flutter only. | `CR-071_C-06_2026_12_18.html` |
| C-07 | The 4 Customer Intelligence reports (Customer Intelligence, Guest vs Registered, and both Beta) need `report` + `customer_management`; hide + redirect. Order-screen customer actions stay open (as Flutter). Unused `canCustomerManage` line (`OrderEntry.jsx` L360) removed when coding. A future customer edit in these reports gets a new key. | `CR-071_C-07_2026_12_18.html` |
| C-09 (partly) | Each Settings item on its own existing key: Restaurant Setup `restaurant_settings`, Delivery Management `delivery_management`, Table Management `table_management`, Printers `printer_management`, Employee Management `employee`; section shown if the user has any. All Settings: every tab has its own key (8 new keys, OQ-13). Dashboard Display: no key (OQ-11). Missing key: hide (OQ-12). Frozen 2026-12-19. | `CR-071_C-09_2026_12_18.html` |
| C-08 | `role_name` on order APIs: **changed 2026-12-19 (OQ-8)**: the user's own role type (backend accepts all 6), one shared rule for every caller. (Earlier rule `Manager` else `Waiter` superseded.) Dispatch (BUG-628) moves to this rule. Backend to reconfirm (Q-12). | `CR-071_C-08_2026_12_18.html` |

Parked: **N-02** (add / edit / delete actions inside back-office screens; needs a second inventory pass) **N-03** (one key per report in Insights and Daily Report; later investigation) **N-06** (user-defined landing page; parked 2026-12-19), **N-05** (move local dashboard settings to server-side, separate CR later; parked 2026-12-19) and **N-04** (Wallet `virtual_wallet` and Loyalty, together; parked 2026-12-19).

New keys for the backend so far (names confirmed final by the owner 2026-12-19, OQ-7): `day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit`, `expense_delete`, and from C-09 (OQ-13, 2026-12-19) `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications`. C-02 to C-08 added no new key.

---

## 3. How to run the open-questions round

Use the same method as for conflicts (process note section 2), applied to each open question:

1. Take **one question per turn**, in the order of section 4 below.
2. Explain it in plain English: what was decided, what is still open, why it matters, with a real example. Re-check the code or evidence if the question depends on it; say what you checked and what you did not.
3. Give lettered options with your recommendation. Stop and wait.
4. When the owner answers, summarise your understanding back. If anything is unclear (the owner often replies by voice, briefly), ask numbered follow-up questions. Never guess silently; if you interpreted something, say so.
5. Once the owner confirms, record it (section 5 of this file), rebuild, check pages, push, give URLs.
6. Then ask whether to move to the next question.

When every question in section 4 is closed, tell the owner, then start **C-09** with the normal process.

---

## 4. Open questions to freeze with the owner (before C-09)

| # | Item | Open question | What is recorded now | Suggested options (recommend first) |
|---|---|---|---|---|
| OQ-1 | C-06 | Should the backend grant `order_edit_access` once to Owner and Manager roles? All 3 saved Owner logins (CAFE 103, The Palm House, The Goan Kitchen) lack it; React has no owner exemption (`AuthContext.jsx` L59-60), so with the "lock order after bill print" setting on, even the owner is locked. | **FROZEN 2026-12-19.** No React change; React only binds the key via BUG-766. Backend confirms key in every catalog and grants once to Owner + Manager if missing (Q-4). | a) Backend counts and grants once to Owner + Manager b) Owners tick it by hand once the form shows it (BUG-766) |
| OQ-2 | C-05, C-07 | Wallet (`virtual_wallet`) and Loyalty (`Loyalty`): "taken later, together". Should this be recorded as its own parked note (N-04) so it is not lost, and when is it taken? | **FROZEN 2026-12-19 (a).** Parked as note N-04; taken after C-14 and sections 5-9, wallet and Loyalty together. | a) Park as note N-04 now, take after C-14 b) Take now |
| OQ-3 | C-05 | The agent added to BUG-766 scope: the role form shows every key a role has, including keys it does not list (today they are kept but hidden, `RoleFormView.jsx` L15-21). The owner did not answer this explicitly. | **FROZEN 2026-12-19 (a).** Confirmed: role form shows every key the role holds plus every key the backend offers (BUG-766). | a) Confirm b) Drop |
| OQ-4 | C-03 | PMS guest-folio payments stay outside C-03 and keep their current permissions. This was the agent's reading of "no, same permissions". | **FROZEN 2026-12-19 (b).** Owner chose b: PMS guest-folio checkout needs `clear_payment` (and `pms` to open the screens). No `bill` fallback. Other PMS actions stay for N-02. | a) Confirm b) Gate PMS folio payments on `clear_payment` too |
| OQ-5 | N-01 | Point 6: until the backend sends server time, the fallback lock uses the device clock converted to IST. Owner's wording was brief. | **FROZEN 2026-12-19 (b).** No device-clock fallback. The whole day lock waits for backend B-1 (closed status), B-4 (server time IST), B-3 (server enforcement). Until then today's rule stays. | a) Confirm device clock (IST) as interim b) Wait for server time before shipping the fallback |
| OQ-6 | C-01, N-01 | New keys: one-time backend grant to roles that have `pos` / `expence` today, or owners set roles by hand per restaurant? | **FROZEN 2026-12-19 (a).** One-time backend grant: A-1 to A-4 to every role with `pos`; A-5 / A-6 to every role with `expence`. | a) One-time backend grant b) Manual per restaurant |
| OQ-7 | C-01, N-01 | Names of the 6 new keys (`day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit`, `expense_delete`) were chosen by the agent. | **FROZEN 2026-12-19 (a).** Names confirmed final. | a) Keep names b) Owner renames |
| OQ-8 | C-08 | Backend reconfirmation of accepted `role_name` values (Q-12). Owner question only if the backend answer differs from the frozen rule. Brief Q-2 asks the same thing from an earlier draft. | **FROZEN 2026-12-19 (owner).** Backend accepts all 6 types, so the owner chose option b: send the user's own role type. Q-2 merged into Q-12, which asks the backend how each type behaves. | Ask owner: a) Merge Q-2 into Q-12 in the brief b) Keep both |
| OQ-9 | C-05 | Brief Q-5 ("are `Ready` and `Loyalty` the final strings?") overlaps Q-10 (count and rename lowercase roles). | **FROZEN 2026-12-19 (owner).** Use the backend's keys as they are. Q-5 dropped (no spelling question remains); Q-10 stays as the backend action (count and rename old lowercase roles). | a) Keep Q-5 as the confirmation, Q-10 as the action b) Merge |
| OQ-11 | C-09 | Dashboard Display (`/visibility/status-config`) has no Flutter key. Which key? | **FROZEN 2026-12-19 (owner, option c).** No key: Dashboard Display is visible to every logged-in user (device-local, local storage). Parked note N-05: move these settings to the server in a separate CR later; gating decided in its phase two. | a) `restaurant_settings` b) New key `dashboard_display` c) no key (chosen) |
| OQ-12 | C-09 | A user without the key for a Settings item or tab: what do they see? (The page itself is protected in C-10.) | **FROZEN 2026-12-19 (a).** Hide the item / tab; page protected by redirect in C-10. | a) Item / tab hidden b) Shown disabled with "No permission" |
| OQ-13 | C-09 | Owner's message "also need to check if mor..." was cut off. Agent's reading: check whether more Settings items or tabs need their own key. Confirm the reading, then investigate the other 10 All Settings tabs (Restaurant Info, Operating Hours, Tax & GST, Payment Methods, Discount Types, Cancellation Reasons, General Settings, Service Charge, Order Alerts, Test Notifications), `/local-printer-setup` (G-54) and unmapped Flutter section 5.5 keys (`coupon`), and present them one turn at a time. | **FROZEN 2026-12-19.** Reading confirmed (a). Every All Settings tab gets its own key (8 new); Restaurant Info on `restaurant_setup`; one-time grant to roles with `restaurant_settings`; `/local-printer-setup` on `printer_management`; `coupon` waits for a screen. | a) Reading correct, investigate b) Owner meant something else |
| OQ-10 | N-02, N-03 | Parked notes: confirm they stay parked until after C-14 and sections 5-9. | **FROZEN 2026-12-19 (a).** N-02, N-03 (and N-04) stay parked until after C-14 and report sections 5-9. | a) Keep parked until after C-14 b) Take earlier |

Waiting on the backend (no owner action unless an answer conflicts with a frozen rule): Q-1 (server-side enforcement), Q-2 / Q-12 (`role_name`), Q-3 (`gst_status` type), Q-4 (`order_edit_access` in every catalog), Q-10 (rename old lowercase `ready` / `loyalty` roles; Q-5 dropped), Q-6 (`clear_payment` grant), Q-7 (collect APIs check `clear_payment`), Q-8 (`printer` grant), Q-9 (print APIs check `printer`), Q-11 (ready / serve APIs check `Ready` / `serve`).

Not open but must not be forgotten when reaching section 5: Confirm (G-14) and Assign / Dispatch (G-21) gates, which C-04 left to section 5 and which then apply to both card views.

---

## 5. How to update the documents (for every frozen answer)

Edit only the masters, never the generated HTML.

| Document | What to update |
|---|---|
| Report, section 13 (freeze log) | Add a block. For an open question on an existing item use `### <ID>: <topic> — confirmation <date>` (same ID, so it lands on that item's page). For a new note use `### N-0x: <topic> — PARKED/FROZEN <date>`. The builder makes one page per ID from every `### <ID>:` block. |
| Report, section 4.1 (decision tracker) | Update the decision text of that row; keep the ID a link `[C-0x](CR-071_C-0x_2026_12_18.html)`. P-x / N-xx links go in the line under the table. |
| Report, status line (top) | Keep the frozen / parked / pending list correct. |
| Report, section 5 rows | If a gate row is decided, add "**Frozen in C-0x**" to its proposed column. |
| Report, section 9 (OD-xx) | If an owner decision is answered, add "**Decided in C-0x: <option>**". |
| Report, section 13 new-keys list | Add any new key. |
| Backend brief | New keys in section 2, other asks in section 3, questions in section 4 (`Q-nn`), and a line in the change log. Update the intro line "conflicts C-01 to C-xx". |
| Process note `CR-071_FREEZE_PROCESS_AGENT_NOTE.md` | Section 3 frozen rules (one line per item), section 4 status table and "Open confirmations" list. |
| Session handover `SESSION_HANDOVER_2026-12-18_CR-071_FREEZE.md` | Frozen table, "Still open", "Per-item review pages", "Next item". |
| This file | Tick off the OQ row (write the answer and date in the "What is recorded now" column) when it is frozen. |

Then:
1. `pip install markdown` if missing, then `python3 /app/memory/investigations/build_cr071_html.py`.
2. Check every page returns 200: read `REACT_APP_BACKEND_URL` from `frontend/.env` (that line only) and curl `CR-071_ROLE_GATING_INVESTIGATION_2026_12_18`, `CR-071_BACKEND_BRIEF_2026_12_18` and each `CR-071_<ID>_2026_12_18`, `.html` and `.md`.
3. Commit only `memory/investigations`, `memory/handover`, `memory/backend_briefs`, `frontend/public/CR-071_*`. Never commit `.env` files or `.emergent/cron/`.
4. Push to `origin 20261218_054317` using the `GITHUB_PAT` secret. Never print the token or write it into git config; mask it in any output.
5. Give the owner the report URL, the backend brief URL and the item page URL.

---

## 6. Doubts and cautions

- **Evidence limits.** Permission findings come from code reading and 3 saved Owner login snapshots (mostly November). Nothing was tested by logging in as a low-rights user. No cashier / waiter / manager login is saved. Say this when it matters.
- **Flutter source is not available.** Only the Flutter team's document. When the owner's view differs from the document (as in C-07), show what the document says and ask; do not assume either is right.
- **The owner often answers briefly or by voice.** Option letters may not match (for example "6 c" in C-05 when only a / b existed). Always confirm.
- **Review pages are public** in `frontend/public/` and ship with any deploy. Remove all `CR-071_*` files there before a production deploy or when the review ends.
- **Do not call the testing agent.** Documentation only.
- **After the whole document is frozen:** update the CR-071 registry entry, then INTAKE re-scopes CR-071, then PLANNING Gate 2. Risk is CRITICAL, so no planning skip.
- After the open-questions round: C-10 (sidebar and routes disagree; hidden link, open URL — BUG-720; it also protects the C-09 pages), then C-11 to C-14, then report sections 5 to 9.
- C-09 sidebar items must be checked together with C-10 route guards: hiding a link does not protect the page.
