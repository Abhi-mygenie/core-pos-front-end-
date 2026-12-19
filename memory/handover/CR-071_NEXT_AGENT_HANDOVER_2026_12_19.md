# CR-071 role gating — current handover to the next agent (state at 2026-12-19)

**This file replaces** `CR-071_NEXT_AGENT_HANDOVER_C01_C08_2026_12_18.md` (kept only for history).
**Role:** INVESTIGATION (Role 6 in `memory/control/AGENT_PROMPT_ALPHA.md`). Documentation only. **No app code changes. No planning, no intake.** Do not call the testing agent.
**Branch:** `20261218_054317` on `Abhi-mygenie/core-pos-front-end-`. Work and push only on this branch (use the `GITHUB_PAT` secret; never print or store the token).
**Read first:** `CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (the method: one question per turn, explain in plain English, give lettered options with a recommendation, wait for the owner, then record everywhere).

## 0. FIRST THING TO DO: phase plan (owner decision 2026-12-19) and the four pending questions

### Phase plan, decided by the owner
- **Phase 1 = everything decided, including the work that needs the backend.** The owner will provide all the backend keys (A-1 to A-14, grants). The other backend asks in the brief that are not keys (day-lock fields and server enforcement, the Q-14 flags, the Q-12 `role_name` behaviour, Q-10 role renames, Q-1 / Q-7 / Q-9 / Q-11 server-side enforcement, Q-4 / Q-15 / Q-18 / Q-19 grants) are also treated as Phase 1: the owner said "in phase one we have to take the backend". **The owner was asked whether any of the non-key asks should move to Phase 2 if the backend cannot deliver; no exception was named. Confirm this once with the owner at the start, then follow it.**
- **Phase 2 = the four open items and what depends on them:** OD-08 part 2 (the `category_ids` filter), OD-11 / G-14 (the `confirm_order` gate), OD-07 and OD-09 (printer points).

### Rule for the next agent (owner instruction)
1. **Ask the owner first whether the four answers are ready** (Q1 to Q4 below).
2. **If the answers are NOT ready:** take the Phase 2 route. Freeze the report as "FROZEN for Phase 1", list the four items under a "Phase 2 (waiting for answers)" heading in the report status line, the process note and both handovers, update the registry (section 0, step 3 below), and move on to INTAKE with the Phase 1 scope only. The four items stay pending and are added as an addendum, and as a Phase 2 slice at planning, when the answers arrive. Note for planning: OD-11 touches the same order and table card code as C-04, so plan it as a small follow-up on those cards.
3. **If the answers ARE ready (all four or some):** record them (section 7); the answered items **move into Phase 1 before intake starts**. Any item still "waiting" stays in Phase 2.
4. In both cases the owner must freeze the report before the registry is touched and before INTAKE starts.

The owner closed the 2026-12-19 session. Everything else in CR-071 is decided, parked or moved to a separate CR. Ask the questions below one at a time (method in the process note), explain in plain words, wait, then record each answer (section 7). The owner may answer "still waiting"; then that item goes to Phase 2.

**Q1. Which categories does a user see when their list is empty? (OD-08 part 2, brief Q-13)**
Each employee can be limited to certain menu categories, and React will now apply that list (decided). What if an employee's list is empty?
- a) Show nothing. The employee can't sell until someone sets their categories (this is Flutter's behaviour).
- b) Show everything (recommended). A new, unset employee can still sell; only a list someone deliberately set restricts them.
- c) Still waiting: the owner believes the backend fills the list with all categories automatically and will confirm with the backend.
Record in: OD-08 row (section 9) and row E-08 of the report; brief Q-13; process note; both handovers.

**Q2. New orders waiting for acceptance: who can accept them, and what does everyone else see? (OD-11 / G-14, brief Q-16)**
Scan, QR and app orders arrive "unconfirmed" and someone must Accept or Reject them. Today everyone in React can.
- a) Anyone with `confirm_order` can accept or reject; others see the order but not the buttons (recommended).
- b) Same as a), but users without the right do not see unconfirmed orders at all.
- c) No restriction (as today).
- d) Still waiting for the backend and the Flutter POS team.
Record in: OD-11 row and row G-14; if decided, add the Confirm gate to the C-04 page (as a `### C-04: ... confirmation` block) since C-04 kept Confirm out of the card gates until now; brief (grant question for `confirm_order`).

**Q3. When "fixed" printing is on, should React decide which device prints? (OD-07, printer brief Q-P1)**
In Flutter, with fixed printing, only one chosen "default user" prints the kitchen ticket on their device and others ask the server to print. React sends printing to the print agents and never looks at who the default user is.
- a) Leave React as it is (recommended); the print agents already handle it, so this does not apply to React.
- b) Copy Flutter's rule in React (a big printing change; would be a separate CR).
- c) Still waiting for the owner's team printer discussion.
Record in: OD-07 row; printer brief section 2 (frozen) or section 3 (question Q-P1); both handovers.

**Q4. Swiggy and Zomato orders: which devices print them automatically? (OD-09, printer brief Q-P2)**
In Flutter only employees on a chosen list (`auto_kot_id`) print Swiggy / Zomato tickets automatically, so several devices do not print the same order twice. React ignores the list, so every device that receives the order may print it (duplicates possible).
- a) Only employees on that list auto-print (recommended).
- b) Leave as it is (duplicates possible).
- c) Still waiting for the owner's team.
Record in: OD-09 row; row E-09 and S-40; printer brief Q-P2; both handovers.

The printer brief also holds Q-P3 to Q-P6 (auto prints and permission, print agents and Billing, reprint after day closure, message when no printer matches). The owner said only the open printer points are held; the frozen printer gates stay in the release. Ask the owner whether to confirm the recommendations for Q-P3 to Q-P6 when you take Q3 and Q4.

**After the answers (or "still waiting" for some), follow the rule above, then:**
1. Run the audit script described in section 7 (links, pages, Q and A numbering, no "NOT YET TAKEN" markers) and push.
2. Ask the owner to freeze the document. Change the report status line from "FREEZE IN PROGRESS" to "FROZEN <date>", and state any items left waiting.
3. Update the CR-071 registry entry (`memory/control/registry.json`): BUG-470 back to open (covered by G-11), CR-396 "backend done, frontend open", BUG-721 open with its widened scope (C-04, C-14). Do not edit anything else in the registry.
4. Hand over to INTAKE (re-scope CR-071) and then PLANNING Gate 2. Risk is CRITICAL, so planning cannot be skipped. This agent role does not do planning or code.
5. Remind the owner: the review pages in `frontend/public/CR-071_*` are public and must be removed before a production deploy.

## 1. Where the work stands (closed at 2026-12-19)

- **All 13 open questions OQ-1 to OQ-13: frozen.** **All 14 conflicts C-01 to C-14: frozen.** Rule P-1 and N-01 (day lock): frozen.
- **Section 9 owner decisions OD-01 to OD-22, G-21, G-26, G-57: all taken.** Decided: OD-01 to OD-06, OD-10, OD-12 to OD-22 (except the pending ones). Pending (section 0): OD-07, OD-08 part 2, OD-09, OD-11 / G-14.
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
| **Pending (ask in section 0), waiting for the owner's team** | **OD-07** (`default_user`, `printing_option`) and **OD-09** (aggregator `auto_kot_id` allow-list), with printer questions Q-P3 to Q-P6: see `backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`. Only the open printer points are held; the frozen printer gates stay in the release. |
| **Pending, owner asking the backend** | **OD-08 part 2** (what an empty `category_ids` means; part 1 decided: React applies `category_ids`) with Q-13. The owner believes the backend auto-fills all categories and unneeded ones are removed. |
| **Pending, owner asking the backend and the Flutter POS team** | **OD-11 / G-14** (the `confirm_order` gate and what a user without it sees) with Q-16. Not decided; C-04 keeps Confirm out of the card gates until then. |
| **Not yet taken** | Nothing. All OD-01 to OD-22, G-21, G-57 are taken; G-19 / G-20 / E-07 are parked as N-07 and R-05 (`room_report`) as part of N-03. |

## 5. New keys for the backend (all names confirmed by the owner)

`day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit`, `expense_delete`, and from C-09: `operating_hours`, `tax_gst`, `payment_methods`, `discount_types`, `cancellation_reasons`, `service_charge`, `order_alerts`, `test_notifications` (14 new keys, brief A-1 to A-14). Existing keys now used: `restaurant_setup` (Restaurant Info tab), `whatsapp_icon` (payment-link button), `aggregator` (orders), `printer`, `clear_payment`, `printer_management`, `Ready`, `serve`, `customer_management`. One-time backend grants: new keys to roles with `pos`, `expence` or `restaurant_settings` (brief section 2), `aggregator` to roles with `order`, `printer` to roles with `print_icon`, `clear_payment` to roles with `bill`.

## 6. Backend and team questions (brief `TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md`, section 4, Q-1 to Q-19)

Waiting on the backend, no owner action unless an answer conflicts with a frozen rule: Q-1 and Q-7, Q-9, Q-11 (server-side enforcement), Q-3 (`gst_status` type), Q-4 (`order_edit_access` in every catalog), Q-6 and Q-8 (grants of `clear_payment`, `printer`), Q-10 (rename old lowercase roles), Q-12 (`role_name` per role type), Q-14 (payment-link-sent and child-order flags), Q-15 (`whatsapp_icon`), Q-19 (grant of `physicalqty_master`), Q-18 (grant of `assign_online_order`), Q-17 (how `Billing`, `bill_user_view` and prepaid map to React, later phase). Q-2 is merged into Q-12 and Q-5 is dropped.
Waiting on the owner's own follow-up: Q-13 (`category_ids`, OD-08 part 2), Q-16 (`confirm_order`, OD-11 / G-14, also for the Flutter POS team), and the printer brief questions Q-P1 to Q-P6 (OD-07, OD-09).

## 7. How to record each frozen answer (every time)

Edit only the master documents, never the generated HTML.

| Document | What to update |
|---|---|
| Report, section 13 (freeze log) | Add a block. For an answer on an existing item use `### <ID>: <topic> — confirmation <date>` (same ID, so it lands on that item's page; the builder only makes pages for IDs like `C-09`, `N-04`, not for `OD-..` or `G-..`). For a new note use `### N-0x: <topic> — PARKED/FROZEN <date>`. |
| Report, section 4.1 (decision tracker) | Update the decision text of the row; keep the ID a link `[C-0x](CR-071_C-0x_2026_12_18.html)`. P-x / N-xx links go in the line under the table. |
| Report, status line (top) | Keep the frozen / parked / pending list correct. |
| Report, section 5 rows and section 9 (OD-xx) | Add "**Decided …**" or "**PENDING …**" next to the row. |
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
