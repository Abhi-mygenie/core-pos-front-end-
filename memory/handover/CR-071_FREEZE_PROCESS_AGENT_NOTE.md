# CR-071 Role gating — process note for any agent continuing this work

**Read this first.** Latest stop point: `memory/handover/SESSION_HANDOVER_2026-12-18_CR-071_FREEZE.md`. It is the working method the owner set on 2026-12-18. Follow it exactly.
**Handover for the next agent:** `memory/handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md`. All open questions OQ-1 to OQ-13 and conflicts C-01 to C-14 are frozen; the work now is report sections 5 to 9 (owner decisions OD-xx), see section 4 of that file.
**FROZEN 2026-12-20. The investigation is closed; the next role is INTAKE. Read `memory/handover/CR-071_INTAKE_HANDOVER_2026_12_20.md` first.** This note stays as the method record.
**Role (until 2026-12-20):** INVESTIGATION (Role 6 in `control/AGENT_PROMPT_ALPHA.md`). No app code changes.

---

## 1. Files

**Phase plan (owner, 2026-12-19; updated 2026-12-20):** Phase 1 = all decided work incl. backend-dependent. The four former Phase 2 items (OD-08 part 2, OD-11 / G-14, OD-07, OD-09) were answered on 2026-12-20 and are in Phase 1; Phase 2 is empty (details: next-agent handover section 0).
**Current state:** `CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md` (read it with this note; section 0 has the four questions to ask the owner first; the 2026-12-19 session is closed). Printer brief for the owner's team: `../backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`.

| What | Path | Note |
|---|---|---|
| Investigation report (master) | `memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md` | Edit this, never the HTML |
| Backend brief (master) | `memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` | Edit this, never the HTML |
| HTML builder | `memory/investigations/build_cr071_html.py` | Run after every change to either master |
| Flutter handover from the owner | `memory/evidence/CR-071/flutter_vendor_profile_access_gates.md` | Reference for Flutter behaviour |
| Review pages (generated) | `frontend/public/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html` and `.md`, `frontend/public/CR-071_BACKEND_BRIEF_2026_12_18.html` and `.md`, item pages `frontend/public/CR-071_<ID>_2026_12_18.html` and `.md` | Generated output. Do not edit by hand |

Review URLs: `<REACT_APP_BACKEND_URL>/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html` and `<REACT_APP_BACKEND_URL>/CR-071_BACKEND_BRIEF_2026_12_18.html`. Read the URL from `frontend/.env`; it changes when the job is forked.

To rebuild: `pip install markdown` (if missing), then `python3 /app/memory/investigations/build_cr071_html.py`. The builder reads its page style from the existing investigation HTML, so do not delete that file.

---

## 2. The process, one item at a time

The owner reviews the report section by section. Inside a section, take **one item per turn**, in order. Do not batch items and do not skip ahead.

For each item (for example a conflict C-xx):

1. **Explain it in plain English.** What React does today, what Flutter does, and why that is a problem. Use a small table when comparing. Give a concrete example of the effect on a real user.
2. **Suggest how to handle it**, following the frozen rules in section 3. Name the exact permission key for each function and say whether it exists or is new.
3. **State the risk** of the suggestion (who could lose access, what could break).
4. **Ask for the decision** with lettered options and your recommendation. Then stop and wait.
5. **When the owner answers, summarise your understanding back** before recording it. The owner often replies by voice and briefly; if any part is unclear, list your doubts as numbered questions with options. Never guess silently. If you had to interpret something, say so and ask for confirmation.
6. **Record the decision** once it is clear:
   - Add a block to section 13 "Freeze log" of the report: `### <ID>: <topic> — FROZEN <date>` with the decision.
   - Update the row in section 4.1 "Decision tracker" (decision text, status FROZEN and date).
   - Add any new key to "New keys for the backend team (running list)" in section 13.
   - Add every backend ask to the backend brief (new key rows in section 2, other asks in section 3, questions in section 4) and add a line to its change log.
7. **Rebuild the HTML** and check every page returns 200 (main report, backend brief and every item page).
   - **Item page.** The builder makes one page per item from its block in section 13: `frontend/public/CR-071_<ID>_2026_12_18.html` and `.md`. The block heading must start `### <ID>:` (for example `### C-04: ...`); several blocks with the same ID go on one page. Never hand-edit the HTML.
   - **Tracker link.** Make the item ID in section 4.1 a link to its page, e.g. `[C-04](CR-071_C-04_2026_12_18.html)`. Just a link. Items not in the tracker table (P-x, N-xx) get the link in the line under the table.
   - Give the owner the item page URL with the report URL.
8. **Reply with a short summary** of what was frozen, the running list of new backend keys, and ask whether to move to the next item.

If the owner raises something new in the middle (a screenshot, a new requirement):
- Investigate it in the code first. Report what the code really does, even when it differs from what the owner assumes.
- Record it as a note `N-xx` in section 13, with status NOTED, PARKED or FROZEN.
- Then return to the item that was in progress.

---

## 3. Rules already frozen (do not reopen unless the owner does)

- **P-1, one function, one permission.** Every screen and every sensitive action gets its own key. Reuse an existing Flutter / backend key when it has the same meaning. Otherwise ask the backend for a new key, lowercase with underscores. `pos` is no longer a gate in React. The Add Role form must load its list from the backend (BUG-766).
- **Transition.** Until the backend adds a new key, the function stays on its current gate so nobody loses access.
- **C-02, printing.** `printer` gates every print in React. `printer` OR `print_icon` for one release, then `printer` only. Aggregator prints (BUG-286) and auto prints are not gated.
- **C-04, views.** Table view and order view use the same gate for each button.
- **C-05, Ready / Serve.** Ready buttons need `Ready`, Serve buttons need `serve` (backend spelling, exact match). Missing key hides the button.
- **C-06, form keys.** No React change; form keys come from the backend (BUG-766). `swiggy_zomato_price` is Flutter only for now.
- **C-07, customer reports.** The 4 Customer Intelligence reports need `report` + `customer_management`.
- **C-11, aggregator.** `aggregator` key is for orders only; the Aggregator section and `/aggregator/setup` use `restaurant_settings` for now; a separate setup key later. Orders not loaded or shown without `aggregator` (OD-14 a).
- **C-10, routes.** Every page uses the same key as its sidebar item (table in the report section 13); a user without it is redirected by `PermissionRoute`; until a new key exists the page stays on its current key. Landing: `/dashboard` with `order`, else first allowed report, else "No access" page. User-defined landing page is N-06.
- **C-08, role_name.** Changed 2026-12-19 (OQ-8): send the user's own role type (all 6 accepted by the backend) from one shared rule for every caller. Earlier rule (`Manager` else `Waiter`) superseded. Backend to describe each type's behaviour (Q-12).
- **C-09, Settings items.** Each Settings item and its All Settings tab use their own existing key; the section shows if the user has any.
- **C-03, payments.** `clear_payment` is the single gate for collecting or clearing any payment in React. `bill` is not used in React after one release where `bill` OR `clear_payment` is accepted. PMS guest-folio checkout also needs `clear_payment` (OQ-4, 2026-12-19; a role needs `pms` and `clear_payment`).
- **N-01, day lock.** A day locks when the backend reports it closed, or at the restaurant's business-day start the next day (default 6 am IST) if it does not. One rule for orders, expenses, purchases and credit. OQ-5 (2026-12-19): the whole lock waits for backend B-1, B-3, B-4; no device-clock fallback. Edit, delete and back-dated add are blocked. Override only through support.
- **Section 9 decisions (2026-12-19):** OD-03 a (block `STATION`, `Delivery`, `Buffet` logins), OD-04 b (skip Billing printer filter), OD-12 a (keep hiding Transfer Table without the right). Revalidation 2026-12-19: G-19 / G-20 / E-07 parked as N-07 (next phase); G-57 decided a (recount needs `physicalqty_master`, Q-19); R-05 `room_report` parked under N-03. Nothing is left untaken. G-21 a (assign gate with `delivery_assign`; Q-18). OD-22 a (next phase: H-2 to H-6 become a separate navigation clean-up CR). OD-19: no change now (Billing / `bill_user_view` / prepaid keep landing on `/dashboard`; Dashboard Display manages QSR and order taking; Q-17 later phase). OD-18 a (the 15 unused restaurant switches go to a separate "settings parity" CR). OD-13: `table_view` stays ungated this phase (Dashboard Display manages the view; revisit in N-05). OD-10 a (block cancel after a payment link or for child orders), G-26 a (payment-link button needs `whatsapp_icon`). Decided 2026-12-20: OD-07 a (no change), OD-08 part 2 b (empty list shows all), OD-09 b (leave as is), OD-11 / G-14 a (`confirm_order` gates Accept / Reject; not Swiggy / Zomato); printer points Q-P3 to Q-P6 confirmed. OD-12 decided (a, keep hiding).
- **Missing-permission behaviour** is proposed per gate in section 5 of the report (hide, disable with a message, or redirect) and decided by the owner at freeze.
- **Flutter inconsistencies** are listed as owner decisions, not copied.
- **Flutter-only screens** (KDS, token display, delivery-boy app, buffet, beach billing) are listed as "not applicable in React" with the reason.

---

## 4. Where things stand (update this section when you stop)

| Item | Status |
|---|---|
| P-1 rule | FROZEN 2026-12-18 |
| C-01 sidebar `pos` | FROZEN 2026-12-18. OQ-6 (2026-12-19): one-time backend grant of the new keys to existing roles |
| N-01 day lock | FROZEN 2026-12-18 |
| N-02 actions inside the remaining sidebar sections | PARKED, owner will take later. Needs a second inventory pass of add / edit / delete inside each back-office screen |
| C-02 print permission | FROZEN 2026-12-18 (brought forward for C-04). One key `printer` for every print; `printer` OR `print_icon` for one release; aggregator and auto prints unchanged |
| C-03 `clear_payment` | FROZEN 2026-12-18. `clear_payment` gates every collect / clear payment (POS running order, hold, pay-later / TAB, credit). `bill` is Flutter-only. Changeover: `bill` OR `clear_payment` for one release. PMS folio checkout also needs `clear_payment` (2026-12-19). (old: PMS folio keeps its own permissions. Role-form label "Collect payment". All confirmations answered |
| C-04 `TableCard` | FROZEN 2026-12-18. Same gate per button in table and order view: `order_cancel`, `clear_payment`, `printer`. Card tap not gated; payment-screen collect needs `clear_payment`. BUG-721 widened |
| C-05 role form case; Ready / Serve | FROZEN 2026-12-18. Backend spelling (`Ready`, `serve`); Ready buttons need `Ready`, Serve buttons need `serve`, per-item too; hide. Aggregator unchanged. Backend renames lowercase roles. Loyalty later, with wallet (N-04). Role form shows every held key: confirmed 2026-12-19 |
| C-06 role form missing keys | FROZEN 2026-12-18. No change now; form gets both keys via BUG-766; `swiggy_zomato_price` Flutter only. OQ-1 (2026-12-19): backend confirms `order_edit_access` and grants it once to Owner / Manager if missing (Q-4) |
| C-07 `customer_management` | FROZEN 2026-12-18. 4 Customer Intelligence reports need `report` + `customer_management`; hide + redirect. Order-screen customer actions open. Unused line removed |
| N-05 local dashboard settings to server | PARKED 2026-12-19. Separate CR later; gating decided in its phase two. Until then Dashboard Display has no key (OQ-11) |
| N-04 Wallet and Loyalty | PARKED 2026-12-19. `virtual_wallet` and `Loyalty` taken together after C-14 and sections 5-9 |
| N-03 one key per report | PARKED 2026-12-18. Every Insights and Daily Report report gets its own key; later investigation |
| C-08 API `role_name` | FROZEN 2026-12-18, changed 2026-12-19 (OQ-8): user's own role type for every caller; backend to describe each type (Q-12) |
| C-09 Settings children | FROZEN 2026-12-18, completed 2026-12-19. Dashboard Display: no key, visible to everyone (OQ-11, 2026-12-19). Missing key: hide item / tab (OQ-12). All Settings tabs: one key each, 8 new keys; `/local-printer-setup` on `printer_management`; `coupon` waits for a screen (OQ-13, 2026-12-19). Each item on its own existing key; section shown with any; All Settings tabs Printers / Tables / Delivery on their own key. Open: OQ-11 to OQ-13 |
| Open questions OQ-1 to OQ-13 | ALL FROZEN 2026-12-19 (N-02, N-03, N-04, N-05 stay parked until after C-14 and sections 5-9). Done; see the rows below |
| C-10 sidebar and routes disagree (BUG-720) | FROZEN 2026-12-19. Every page needs the same key as its sidebar item; redirect with `PermissionRoute`; landing: `/dashboard` with `order`, else first allowed report, else "No access" page. User-defined landing page parked as N-06 |
| N-06 user-defined landing page | PARKED 2026-12-19. Later CR; stored server-side |
| N-07 delivery orders visible only to the assigned employee | PARKED 2026-12-19 (G-19, G-20, E-07). Next phase |
| C-11 aggregator | FROZEN 2026-12-19. `aggregator` = orders only (not loaded or shown without it; one-time grant to roles with `order`); section and setup page on `restaurant_settings`, setup key later; aggregator menu follows `menu`, inventory tab `inventory`, report tabs `report` (`aggregator_report` if a dedicated report is built) |
| C-12 empty `search_by` | FROZEN 2026-12-19. Keep React behaviour (empty or missing = all four fields); deliberate difference from Flutter |
| C-13 `gst_status` type | FROZEN 2026-12-19. React accepts `true`, `'true'` and `1` as GST on; backend asked to confirm the type (Q-3) |
| C-14 registry drift | FROZEN 2026-12-19. BUG-470 back to open (G-11); CR-396 backend done / frontend open; BUG-721 open (widened). Registry edited at the end |
| Report sections 5 to 9 | COMPLETE 2026-12-20 (all OD-01 to OD-22 taken; ready for the owner's freeze). Decided 2026-12-19: OD-03 a (`STATION`, `Delivery`, `Buffet` logins blocked: "Please use the mobile app"). OD-04 b (Billing offline-printer filter skipped). Printer discussion brief for the team created 2026-12-19 (`backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`); OD-07 and OD-09 were decided on 2026-12-20 (no React change). Owner confirmed 2026-12-19: only the open printer points are held; the frozen printer gates (C-02, C-04, C-09, C-10, OD-04) stay in the release. OD-08 decided (React applies `category_ids`; an empty list shows everything, 2026-12-20, brief Q-13 answered). OD-10 a (cancel blocked when a payment link was sent or the order is a child; backend flags Q-14). G-26 a (sending a payment link needs `whatsapp_icon`). OD-11 / G-14 decided 2026-12-20 (a). Nothing remains. Printer points Q-P3 to Q-P6 confirmed 2026-12-20. **Next: the owner freezes the document, then the registry, then INTAKE.** |

Open confirmations (all answered; kept for history). **Current open items are in `CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md` section 4.**
1. ~~N-01 point 6 device clock~~ — ANSWERED 2026-12-19 (OQ-5): no device clock; the whole day lock waits for backend server time, closed-day status and server enforcement.
2. ~~Backend brief section 2: one-time grant or manual~~ — ANSWERED 2026-12-19 (OQ-6): one-time backend grant.
3. ~~Names of the new keys~~ — CONFIRMED FINAL 2026-12-19 (OQ-7): `day_closure`, `expense_setup`, `credit_management`, `pms`, `expense_edit`, `expense_delete`.
4. ~~Wallet and Loyalty~~ — PARKED as N-04 2026-12-19 (OQ-2).
5. ~~`order_edit_access` grant to Owner and Manager roles~~ — CONFIRMED 2026-12-19 (OQ-1): no React change; backend confirms key and grants once if missing (brief Q-4).

Earlier owner decisions superseded by P-1 and C-01: OD-01, OD-21 and the Credit / PMS part of OD-20. When reaching section 9, re-read each OD against P-1 before presenting it.

---

## 5. How to write for this owner

- Plain English, short sentences, no jargon. Lead with the point.
- Tables for comparisons; lettered options for decisions; always give a recommendation.
- Say clearly what was checked in code and what was not. Nothing in this investigation has been tested by logging in as a low-rights user.
- Always give the review URL after an update.

---

## 6. Cautions

- The review pages are in `frontend/public/`, so **anyone with the link can open them and they ship with a deploy**. They describe ungated routes. Remove all generated `CR-071_*` files from `frontend/public/` before any production deploy, or when the owner finishes the review.
- Never print `frontend/.env` or `backend/.env`; they hold secrets. Read only the `REACT_APP_BACKEND_URL` line.
- Do not call the testing agent for this work: it is documentation only.
- When the whole document is frozen: update the registry entry for CR-071, then hand over to INTAKE to re-scope CR-071, then PLANNING Gate 2. Risk is CRITICAL, so no planning skip.
