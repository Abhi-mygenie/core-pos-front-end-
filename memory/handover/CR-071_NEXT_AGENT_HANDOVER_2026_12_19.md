# CR-071 role gating — current handover to the next agent (state at 2026-12-19)

> **2026-12-20: the investigation is FROZEN. The entry point for the next agent is `CR-071_INTAKE_HANDOVER_2026_12_20.md` (role INTAKE).** This file stays as the record of the frozen decisions (section 2), new keys (section 5) and backend questions (section 6).

**This file replaces** `CR-071_NEXT_AGENT_HANDOVER_C01_C08_2026_12_18.md` (kept only for history).
**Role:** INVESTIGATION (Role 6 in `memory/control/AGENT_PROMPT_ALPHA.md`). Documentation only. **No app code changes. No planning, no intake.** Do not call the testing agent.
**Branch:** `20261218_054317` on `Abhi-mygenie/core-pos-front-end-`. Work and push only on this branch (use the `GITHUB_PAT` secret; never print or store the token).
**Read first:** `CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (the method: one question per turn, explain in plain English, give lettered options with a recommendation, wait for the owner, then record everywhere).

## 0. STATE AT 2026-12-20: the four questions are ANSWERED and the document is FROZEN (owner approval 2026-12-20)

### Phase plan
- **Phase 1 = everything, including the backend work.** The owner confirmed on 2026-12-20 that all non-key backend asks stay in Phase 1 (day-lock fields and server enforcement, Q-14 flags, Q-12, Q-10, Q-1 / Q-7 / Q-9 / Q-11 enforcement, Q-4 / Q-15 / Q-16 / Q-18 / Q-19 grants).
- **Phase 2 = empty.** All four former Phase 2 items were answered and moved into Phase 1.

### Answers recorded 2026-12-20 (report section 13, "confirmation 2026-12-20" blocks; sections 4, 5 and 9 updated)
| Q | Item | Answer |
|---|---|---|
| Q1 | OD-08 part 2 (brief Q-13) | b: an empty `category_ids` list shows every category. The owner confirmed with the team that Flutter does the same. |
| Q2 | OD-11 / G-14 (brief Q-16) | a: only users with `confirm_order` can Accept / Reject unconfirmed scan, QR and app orders (pop-up and card buttons); others see the order without the buttons. **Not applicable to Swiggy / Zomato.** Agent's reading, not objected: Reject needs the key too. Goes into the C-04 gate set. |
| Q3 | OD-07 (printer Q-P1) | a: leave React as it is; the print agents decide. |
| Q4 | OD-09 (printer Q-P2) | b: leave as it is; duplicates possible. (The agent had recommended a.) |
| Q-P3 to Q-P6 | printer points | All four recommendations confirmed: auto prints always print; Billing printer filter stays skipped; reprint on a closed day allowed with `printer`; hide Print without `printer`, "no printer found" message is a separate item. |

### What the next agent does
1. Run the audit script described in section 7 (links, pages, Q and A numbering, no stale pending markers) and push.
2. ~~Ask the owner to freeze the document.~~ **Done 2026-12-20:** the report status is "FROZEN 2026-12-20".
3. ~~Update the registry.~~ **Done 2026-12-20** (`registry.json`, three entries only): BUG-470 reopened (G-11), CR-396 "backend done, frontend open", BUG-721 open with its widened scope (C-04, C-14).
4. Hand over to INTAKE: **written, see `CR-071_INTAKE_HANDOVER_2026_12_20.md`**. Original text: (re-scope CR-071) and then PLANNING Gate 2. Risk is CRITICAL, so planning cannot be skipped. Planning note: the `confirm_order` gate (OD-11) touches the same order and table card code as C-04, so plan it with C-04.
5. Remind the owner: the review pages in `frontend/public/CR-071_*` are public and must be removed before a production deploy.

## 1. Where the work stands (closed at 2026-12-19)

- **All 13 open questions OQ-1 to OQ-13: frozen.** (2026-12-20: the four pending items are answered too.) **All 14 conflicts C-01 to C-14: frozen.** Rule P-1 and N-01 (day lock): frozen.
- **Section 9 owner decisions OD-01 to OD-22, G-21, G-26, G-57: all taken.** Decided: OD-01 to OD-06, OD-10, OD-12 to OD-22 (except the pending ones). OD-07 a, OD-08 part 2 b, OD-09 b and OD-11 / G-14 a were decided on 2026-12-20 (section 0).
- **Parked notes:** N-02, N-03 (includes `aggregator_report`, `room_report`), N-04, N-05, N-06, N-07 (section 3). **Separate CRs for later phases:** settings parity (OD-18), navigation clean-up H-2 to H-6 (OD-22).
- **Documents in sync (revalidated 2026-12-19):** report, backend brief (Q-1 to Q-19, A-1 to A-14), printer brief (Q-P1 to Q-P6), process note, both handovers, 50 pages in `frontend/public/CR-071_*` (all 200).
- When everything is frozen: update the CR-071 registry entry, then INTAKE re-scopes CR-071, then PLANNING Gate 2.

## 2. Frozen decisions (one line each; the item page has the detail)

| Item | Decision | Page |
|---|---|---|
| P-1 | One function, one permission. `pos` is no longer a gate in React. The Add Role form loads its keys from the backend (BUG-766). | `CR-071_P-1_2026_12_18.html` |
| C-01 | Sidebar keys: `order`, `day_closure` (new), `sattle_report`, `expence`, `expense_setup` (new), `credit_management` (new), `pms` (new). A section stays on `pos` until the backend sends its new key. One-time backend grant of the new keys to existing roles (OQ-6). Key names final (OQ-7). | `CR-071_C-01_2026_12_18.html` |
| N-01 | Day lock (orders, expenses, purchases, credit): locks when the backend says the day is closed, or at the next business-day start. Blocks edit, delete, back-dated add; support-only override. New keys `expense_edit`, `expense_delete`. **The whole lock waits for the backend** (closed-day status, server time in IST, server enforcement); no device-clock fallback (OQ-5). | `CR-071_N-01_2026_12_18.html` |
| C-02 | One key `printer` gates every print; `printer` OR `print_icon` for one release; aggregator and auto prints are not gated. | `CR-071_C-02_2026_12_18.html` |
| C-03 | `clear_payment` gates every collect or clear payment, including PMS guest-folio checkout (OQ-4). `bill` OR `clear_payment` for one release. | `CR-071_C-03_2026_12_18.html` |
| C-04 | Table view and order view use the same gate per button (`order_cancel`, `clear_payment`, `printer`). Card tap not gated. BUG-721 widened. | `CR-071_C-04_2026_12_18.html` |
| C-05 | Backend spelling: `Ready` and `serve` buttons hide when the key is missing. Role form shows every key a role holds (OQ-3). Backend keys used as they are; Q-5 dropped, Q-10 (rename old lowercase roles) stays (OQ-9). | `CR-071_C-05_2026_12_18.html` |
| C-06 | No React change; `order_edit_access` check stays; form gets the keys through BUG-766. Backend confirms the key and grants it once to Owner and Manager if missing (OQ-1, Q-4). The restaurant setting and the role key share the name `order_edit_access`. | `CR-071_C-06_2026_12_18.html` |
| C-07 | The 4 Customer Intelligence reports need `report` + `customer_management`. Order-screen customer actions stay open. | `CR-071_C-07_2026_12_18.html` |
| C-08 | `role_name` on order APIs is the user's own role type for every caller (changed 2026-12-19, OQ-8; backend accepts all 6 types). Q-12 asks the backend how each type behaves. | `CR-071_C-08_2026_12_18.html` |
| C-09 | Each Settings item on its own key. Every All Settings tab has its own key (8 new keys, OQ-13); Restaurant Info on `restaurant_setup`; `/local-printer-setup` on `printer_management`; `coupon` waits for a screen. Dashboard Display: no key, visible to everyone (OQ-11). A missing key hides the item or tab (OQ-12). | `CR-071_C-09_2026_12_18.html` |
| C-10 | Every page needs the same key as its sidebar item; a user without it is redirected by `PermissionRoute`. Landing: `/dashboard` with `order`, else the first allowed report, else a "No access" page. | `CR-071_C-10_2026_12_18.html` |
| C-11 | `aggregator` is for orders only: without it orders are not loaded or shown; one-time grant to roles with `order`. The Aggregator section and `/aggregator/setup` use `restaurant_settings` for now (setup key later). Aggregator menu follows `menu`, inventory tab `inventory`, report tabs `report`. | `CR-071_C-11_2026_12_18.html` |
| C-12 | Empty `search_by` keeps React's behaviour (search all four fields). | `CR-071_C-12_2026_12_18.html` |
| C-13 | React accepts `true`, `'true'` and `1` as GST on (`gst_status`). Q-3 stays. | `CR-071_C-13_2026_12_18.html` |
| C-14 | Registry drift: BUG-470 back to open (G-11); CR-396 backend done, frontend open; BUG-721 open (widened). Registry is edited at the end. | `CR-071_C-14_2026_12_18.html` |

## 3. Parked notes (not decided, owner takes them after C-14 and sections 5 to 9)

| Note | What | Page |
|---|---|---|
| N-02 | Add / edit / delete actions inside the remaining back-office screens; needs a second inventory pass. | `CR-071_N-02_2026_12_18.html` |
| N-03 | One key per report in Insights and Daily Report (a dedicated aggregator report would use `aggregator_report`; `room_report` for the Room Orders and Room Transfers reports, R-05). | `CR-071_N-03_2026_12_18.html` |
| N-04 | Wallet (`virtual_wallet`) and Loyalty, together. | `CR-071_N-04_2026_12_18.html` |
| N-05 | Move the local Dashboard Display settings to the server (separate CR; gating in its phase two). | `CR-071_N-05_2026_12_18.html` |
| N-06 | User-defined landing page (separate CR; server-side). | `CR-071_N-06_2026_12_18.html` |
| N-07 | Delivery orders visible only to the assigned employee (G-19, G-20, E-07; `delivery_man`, `show_online_order`; parked 2026-12-19, next phase). | `CR-071_N-07_2026_12_18.html` |

## 4. Report section 9 (owner decisions OD-01 to OD-22): status

| Status | Items |
|---|---|
| **Decided** | OD-01 (C-01), OD-02 (C-02), OD-03 (a: block `STATION`, `Delivery`, `Buffet` logins with "Please use the mobile app"), OD-04 (b: skip the Billing offline-printer filter), OD-05 (C-03), OD-06 (parked as N-03), OD-10 (a: block cancel when a payment link was sent or the order is a child; Q-14), OD-12 (a: keep hiding Transfer Table without `transfer_table`), OD-13 (no change this phase: `table_view` stays ungated, the view is managed from Dashboard Display; revisit in N-05), OD-14 (a: no aggregator orders without `aggregator`), OD-15 (C-07), OD-16 (C-05), OD-17 (C-09), OD-18 (a: the 15 unused restaurant switches in 5.8 go to a separate "settings parity" CR), OD-19 (no change now: Billing, `bill_user_view` and prepaid keep landing on `/dashboard`; QSR / order taking managed from Dashboard Display; Q-17 to the backend and Flutter teams, later phase), OD-20 and OD-21 (C-01), OD-22 (a, next phase: H-2 to H-6 navigation clean-up becomes a separate CR; H-1 stays in CR-071). Also G-57 (a: the Stock Audit recount and sub-recipe recount need `physicalqty_master`; Q-19), G-21 (a: when `delivery_assign` is ON, Assign Rider / Reassign / Change / Edit / Collect on a delivery order need `assign_online_order`; Q-18) and G-26 (a: the WhatsApp payment-link button needs the setting AND `whatsapp_icon`; Q-15). |
| **Decided 2026-12-20: OD-07 (a, no change) and OD-09 (b, leave as is)** | **OD-07** (`default_user`, `printing_option`) and **OD-09** (aggregator `auto_kot_id` allow-list), with printer questions Q-P3 to Q-P6 (all confirmed as recommended): see `backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`. The frozen printer gates stay in the release. |
| **Decided 2026-12-20: OD-08 part 2 (b, empty list shows everything)** | **OD-08 part 2** (what an empty `category_ids` means; part 1 decided: React applies `category_ids`) with Q-13. The owner confirmed with the team that Flutter shows all categories until one is selected, so React does the same. |
| **Decided 2026-12-20: OD-11 / G-14 (a, `confirm_order` gates Accept / Reject; not Swiggy / Zomato)** | **OD-11 / G-14** (the `confirm_order` gate and what a user without it sees) with Q-16. Confirm / Accept / Reject join the C-04 card gates (block `C-04: Confirm / Accept gate`, 2026-12-20). |
| **Open items** | None. Nothing is left untaken. All OD-01 to OD-22, G-21, G-57 are taken; G-19 / G-20 / E-07 are parked as N-07 and R-05 (`room_report`) as part of N-03. |

## 5. New keys for the backend (all names confirmed by the owner)

`day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit`, `expense_delete`, and from C-09: `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications` (14 new keys, brief A-1 to A-14). Existing keys now used: `restaurant_setup` (Restaurant Info tab), `whatsapp_icon` (payment-link button), `aggregator` (orders), `printer`, `clear_payment`, `printer_management`, `Ready`, `serve`, `customer_management`. One-time backend grants: new keys to roles with `pos`, `expence` or `restaurant_settings` (brief section 2), `aggregator` to roles with `order`, `printer` to roles with `print_icon`, `clear_payment` to roles with `bill`.

## 6. Backend and team questions (brief `TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md`, section 4, Q-1 to Q-19)

Waiting on the backend, no owner action unless an answer conflicts with a frozen rule: Q-1 and Q-7, Q-9, Q-11 (server-side enforcement), Q-3 (`gst_status` type), Q-4 (`order_edit_access` in every catalog), Q-6 and Q-8 (grants of `clear_payment`, `printer`), Q-10 (rename old lowercase roles), Q-12 (`role_name` per role type), Q-14 (payment-link-sent and child-order flags), Q-15 (`whatsapp_icon`), Q-19 (grant of `physicalqty_master`), Q-18 (grant of `assign_online_order`), Q-17 (how `Billing`, `bill_user_view` and prepaid map to React, later phase). Q-2 is merged into Q-12 and Q-5 is dropped.
Answered by the owner on 2026-12-20: Q-13 (empty list shows all), Q-16 (now a grant and enforcement ask for the backend), and the printer brief questions Q-P1 to Q-P6.

## 7. How to record each frozen answer (every time)

Edit only the master documents, never the generated HTML.

| Document | What to update |
|---|---|
| Report, section 13 (freeze log) | Add a block. For an answer on an existing item use `### <ID>: <topic> — confirmation <date>` (same ID, so it lands on that item's page; the builder only makes pages for IDs like `C-09`, `N-04`, not for `OD-..` or `G-..`). For a new note use `### N-0x: <topic> — PARKED/FROZEN <date>`. |
| Report, section 4.1 (decision tracker) | Update the decision text of the row; keep the ID a link `[C-0x](CR-071_C-0x_2026_12_18.html)`. P-x / N-xx links go in the line under the table. |
| Report, status line (top) | Keep the frozen / parked / pending list correct. |
| Report, section 5 rows and section 9 (OD-xx) | Add "**Decided …**" next to the row (or "**PENDING …**" while it is open). |
| Report, section 13 new-keys list | Add any new key. |
| Backend brief | New keys in section 2, questions in section 4 (`Q-nn`), and a line in the change log. |
| Printer brief | If a printing decision is made, update section 2 (frozen) or section 3 (questions). |
| Process note, this file, session handover | Update the status tables so they agree with the report. |

Then: `pip install markdown` if missing, run `python3 /app/memory/investigations/build_cr071_html.py`, check every page returns 200 (read `REACT_APP_BACKEND_URL` from `frontend/.env`, that line only), commit only `memory/investigations`, `memory/handover`, `memory/backend_briefs`, `frontend/public/CR-071_*`, and push to `origin 20261218_054317`. Never commit `.env` files or `.emergent/cron/`. Give the owner the report, brief and item-page URLs.

## 8. Doubts and cautions

- **Evidence limits.** Permission findings come from code reading and 3 saved Owner login snapshots (mostly November). Nothing was tested by logging in as a low-rights user.
- **Flutter source is not available.** Only the Flutter team's document. When the owner's view differs from it, show what it says and ask.
- **The owner answers briefly or by voice.** Option letters may not match. Always summarise your reading and confirm. The owner may add a new idea mid-answer (for example N-05, N-06, `aggregator_report`); record it as a note.
- **Another commit may appear on the branch** (platform checkpoint commits by `emergent-agent-e1` touch only `.emergent/`). Fetch before you push.
- **Review pages are public** in `frontend/public/` and ship with any deploy. Remove all `CR-071_*` files there before a production deploy or when the review ends.
