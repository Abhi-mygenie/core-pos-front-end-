# CR-071 role gating — handover to the INTAKE agent (state at 2026-12-20)

**Role for the next agent:** INTAKE (Role 1 in `memory/control/AGENT_PROMPT_ALPHA.md`). Then PLANNING Gate 2 (Impact Analysis) and Gate 3 (Implementation Plan). **No app code, no testing agent.** Risk is **CRITICAL**; the planning skip is not allowed.
**Branch:** `20261218_054317` on `Abhi-mygenie/core-pos-front-end-`. Work and push only on this branch (use the `GITHUB_PAT` secret; never print or store the token). Fetch before you push; platform commits may touch `.emergent/` only. Never commit `.env` files or `.emergent/cron/`.
**This file replaces** `CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md` as the entry point (that file stays as the record of all frozen decisions, section 2).

## 1. State: the investigation is FROZEN (owner approval 2026-12-20)

- The report `memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md` has status **FROZEN 2026-12-20**. Do not reopen a frozen item unless the owner does.
- Frozen: rule P-1, conflicts C-01 to C-14, day lock N-01, open questions OQ-1 to OQ-13, all 22 owner decisions OD-01 to OD-22 plus G-21, G-26, G-57. The last four were answered on 2026-12-20: **OD-08 part 2** (b: an empty `category_ids` list shows every category), **OD-11 / G-14** (a: only users with `confirm_order` can Accept / Reject unconfirmed scan, QR and app orders; others see the order without the buttons; **not Swiggy / Zomato**), **OD-07** (a: no React change), **OD-09** (b: leave as is, duplicates possible). Printer points **Q-P3 to Q-P6**: all four recommendations confirmed.
- **Phase 1 = all of it, including the backend work** (owner confirmed 2026-12-20). **Phase 2 is empty.** The owner provides the backend keys (A-1 to A-14) and the backend asks (Q-1 to Q-19; Q-2 merged into Q-12, Q-5 dropped).
- Registry edited on 2026-12-20 (three entries only): **BUG-470** reopened (covered by G-11, the Edit gate `order_edit`); **CR-396** "backend done, frontend open"; **BUG-721** open with widened scope (C-04 table and order view use the same gate for `order_cancel`, `clear_payment`, `printer`; C-14). **The CR-071 entry itself was not changed:** intake re-scopes it.

Not frozen on purpose (parked or separate CRs, outside this release): N-02 (actions inside back-office screens), N-03 (one key per report; includes `aggregator_report`, `room_report`), N-04 (wallet and loyalty), N-05 (move Dashboard Display settings to the server), N-06 (user-defined landing page), N-07 (delivery orders visible only to the assigned employee), OD-18 (settings parity CR), OD-22 (navigation clean-up H-2 to H-6 CR), OD-19 / Q-17 (Billing, `bill_user_view`, prepaid, later phase). Q-13's second part (are new categories added to existing employees' lists?) is a backend answer, not an owner decision.

## 2. Read first (in this order)

1. `memory/control/AGENT_PROMPT_ALPHA.md`: INTAKE role (Role 1), risk classification, approval matrix.
2. `memory/handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md`: sections 2 (frozen decisions, one line each with its page), 5 (new keys), 6 (backend questions), 8 (cautions).
3. The report (master): section 5 gate matrix, section 9 decisions, section 11 size and risk (about 20 files), section 13 freeze log (the decision text of each item).
4. `memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` (backend asks, sections 2 to 4) and `memory/backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md`.
5. `memory/evidence/CR-071/flutter_vendor_profile_access_gates.md` (Flutter reference). Flutter source code is not available.
6. `memory/control/CR_REGISTRY.md` (CR-071 rows at lines ~139, 679, 1427) and `registry.json`.

Review pages (generated, public): `<REACT_APP_BACKEND_URL>/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html`, `.../CR-071_BACKEND_BRIEF_2026_12_18.html`, `.../CR-071_PRINTER_TEAM_BRIEF_2026_12_19.html` and one page per item `CR-071_<ID>_2026_12_18.html`. Read the URL from the `REACT_APP_BACKEND_URL` line of `frontend/.env` only.

## 3. What the INTAKE agent does

1. **Step 0a code reality check:** the registry says CR-071 is "Reopened, Gate 1". Code reality is PARTIAL: `AuthContext.hasPermission()`, `PermissionGate.jsx`, sidebar `SIDEBAR_PERMISSIONS`, about 35 call sites, `PermissionRoute` for reports. Record which frozen items already exist in code (for example the report routes) so planning does not redo them.
2. **Step 0b duplicate and related check:** at least BUG-470, CR-396, BUG-721, BUG-720 (sidebar and routes), BUG-766 (role form keys from the backend), BUG-286 (aggregator prints), CR-069 / CR-070 (role and employee management), CR-068, CR-515, BUG-711. Record DISTINCT / RELATED / DUPLICATE for each.
3. **Re-scope CR-071** with the owner (one question per turn, plain English, lettered options with a recommendation). The decision for the owner is **how to split the release** into registered items. The agent's proposal, to confirm with the owner, is slices that can be planned and smoke-tested separately, in this order of risk: (a) route guards, sidebar and landing (C-01, C-10, `PermissionRoute`), (b) order and table cards (C-04, C-05, C-02, C-03, `confirm_order`, `assign_online_order`, OD-10, G-26), (c) order entry, payment and print (C-02, C-03, OD-04), (d) Settings tabs and Aggregator (C-09, C-11), (e) reports and customer actions (C-07), (f) role form and API `role_name` (BUG-766, C-05, C-06, C-08, C-13), (g) employee fields (E-08 `category_ids`, OD-03 login block), (h) day lock N-01 (waits entirely for the backend). The owner may prefer a single CR with the slices as a plan.
4. **Register** the re-scoped CR-071 (and any new slice items, and the separate CRs the owner already decided: settings parity OD-18, navigation clean-up OD-22), with severity, risk CRITICAL, client, assignee (proposal by the routing table; ask the owner), blast radius (LARGE, about 20 files, hotspots: yes, see section 11 of the report), evidence (the investigation report, code-read only), and update `CR_REGISTRY.md` and `registry.json` (the CR-071 entry status and gate). Create the intake doc at `memory/change_requests/CR-071_ROLE_GATING_PARITY_INTAKE.md`.
5. **Owner decisions needed at intake** (none of the frozen items): the slice split; the assignee; whether to open registry items for the parked notes N-02 to N-07 now or later; the release order against the other open sprint items; the backend delivery dates for the keys and flags (A-1 to A-14, B-1 / B-3 / B-4, Q-6, Q-8, Q-14 flags).
6. **Hand over to PLANNING Gate 2:** "Item CR-071 registered ... Risk CRITICAL ... Next: Planning agent for Gates 2-3", in the format of the role. Gate 4 GO needs the owner (CRITICAL, 3+ hotspots, order flow, payment, print, auth).

## 4. Things the next agents must keep in mind

- **Transition rule:** until a new key exists in the backend, the function stays on its current gate so nobody loses access. Existing roles need the one-time backend grants (brief section 2 and Q-6 / Q-8 / Q-18 / Q-19 / Q-16). Confirm the grants before go-live; otherwise users lose buttons on release day.
- **Confirm gate (new, 2026-12-20):** Accept / Reject for scan, QR and app orders (`ScanOrderPopOut.jsx`, `OrderCard.jsx` accept / confirm, `TableCard.jsx` confirm) needs `confirm_order`; not for Swiggy / Zomato orders. The agent's reading, not objected by the owner: **Reject in the pop-up needs the key too** (the same pop-up). Confirm this at planning. Plan it together with C-04.
- **`category_ids` (OD-08):** React filters the POS category panel; an empty list shows everything. Flutter does the same (owner confirmed with the team).
- **Printing:** `printer` gates every manual print (with `print_icon` accepted for one release); auto prints and aggregator prints are never gated; reprint on a closed day needs `printer` only; no "no printer found" message in this CR. React's print routing (`default_user`, `auto_kot_id`) is unchanged.
- **Evidence limits:** the findings come from code reading and 3 saved Owner login snapshots. Nothing was tested with a low-rights login. QA and regression must include low-rights roles (waiter, captain, manager, billing, hotel front desk).
- **Public review pages:** every `frontend/public/CR-071_*` file is served publicly and ships with a deploy. **Remove them before any production deploy** or when the owner ends the review. The builder `memory/investigations/build_cr071_html.py` regenerates them; the audit script `memory/investigations/audit_cr071.py` checks the documents (run both after any edit to the masters; edit the masters, never the HTML).
- **Owner style:** plain English, short, tables for comparisons, lettered options with a recommendation, one question per turn; the owner answers briefly or by voice, so summarise the reading back and confirm before recording.
- Never print `frontend/.env` or `backend/.env`.
- **Trackers not yet synced:** on 2026-12-20 only `registry.json` was edited (BUG-470, CR-396, BUG-721). The rows in `BUG_TRACKER.md` and `CR_REGISTRY.md` for those three are not updated yet; do it at intake together with the CR-071 re-scope.

## 5. Document map (all in sync on 2026-12-20, audit script: 0 fails)

| Document | Path |
|---|---|
| Investigation report (master, FROZEN) | `memory/investigations/CR-071_ROLE_GATING_INVESTIGATION_REPORT_2026_12_18.md` |
| Backend brief (Q-1 to Q-19, A-1 to A-14) | `memory/backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md` |
| Printer brief (Q-P1 to Q-P6, all decided) | `memory/backend_briefs/CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md` |
| Frozen decisions, one line each | `memory/handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md` (section 2) |
| Process note (method) | `memory/handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` |
| Session handover | `memory/handover/SESSION_HANDOVER_2026-12-18_CR-071_FREEZE.md` |
| This file | `memory/handover/CR-071_INTAKE_HANDOVER_2026_12_20.md` |
| HTML builder and audit script | `memory/investigations/build_cr071_html.py`, `memory/investigations/audit_cr071.py` |
