# SESSION HANDOVER — CR-071 re-scope and backend verification (2026-12-31)

**From:** INTAKE agent (Role 1) · **To:** PLANNING (Role 2), Gate 2 for CR-071 Wave 1 · **Entry doc:** `change_requests/CR-071_ROLE_GATING_PARITY_INTAKE.md`

## 0. State header
- **Sprint:** dec_sprint (CR-071). **Branch:** `stuck_release` (remote `23c6754f` holds the backend verification; this re-scope was pushed to `stuck_release` on owner instruction the same day; owner rule: push only when told).
- **Shipped this session:** CR-071 re-scoped (GATE_1_INTAKE_COMPLETE, two waves); five items marked covered by Wave 1; backend verification recorded (brief section 6 + evidence).
- **No app code, no testing agent.** Nothing was tested with a low-rights login.
- **Blocked:** Wave 2 on backend grants, flags and day lock. Wave 1 release (not planning) on OD-071-R2.

## 1. What changed
- `registry.json`: CR-071 (title, status, gate, `covers`, `waves`, `open_decisions`, blocked_on POS); BUG-720, BUG-470, BUG-721, CR-396, BUG-766 (status "GATE_1_INTAKE — COVERED BY CR-071 WAVE 1", `covered_by`, assignee Abhishek, previous values kept in notes); CR-579, CR-571 (note only: kept separate). Total unchanged at 1,269.
- `CR_REGISTRY.md`, `BUG_TRACKER.md`, `CONTROL_DASHBOARD.md`: dated blocks added. The 2026-12-20 registry edits for BUG-470 and BUG-721, which were never mirrored in the trackers, are now mirrored.
- New: `change_requests/CR-071_ROLE_GATING_PARITY_INTAKE.md`, this file.
- Earlier the same day (pushed): brief section 6, `evidence/CR-071/backend_verification_2026-12-31/`, rebuilt `frontend/public/CR-071_BACKEND_BRIEF_2026_12_18.*`.

## 2. Backend state (read-only checks on preprod, The Goan Kitchen, Owner login)
- All 14 keys A-1 to A-14 exist in `all-role-list` (exact spelling). `day_closure` is in category `report`, the rest in `frontend`.
- No one-time grant is done: no role holds a new key; `aggregator`, `clear_payment`, `printer` grants also missing. Checked three times on 2026-12-31; the third check came after the backend said keys and roles were added and showed no change (same 13 roles, same 4 Owner employees). Ask the backend which restaurant and environment they changed.
- Open backend points V-1 to V-6 in the brief, section 6.3.

## 3. Owner decisions open
OD-071-R1 to OD-071-R7 (intake doc section 9). The important one for Wave 1 is **R2**: gates on existing keys hide buttons from roles that never had the key (for example `Ready` is held only by Owner on The Goan Kitchen), and system roles cannot be edited from the app.

## 4. Where the next agent picks up
1. PLANNING Gate 2 (Impact Analysis) for **Wave 1** only (intake doc section 4, W1-1 to W1-12). Read the frozen report first; do not reopen frozen items. Check `FILE_OWNERSHIP.md` and the R5 hotspots. The old `impact/CR-071_IMPACT_ANALYSIS.md` (14 Nov) is out of date.
2. Planning must decide with the owner whether the Wave 1 page guards and landing rule use today's sidebar keys (`pos`) until Wave 2 moves the sidebar (transition rule), since `order` is not held by every role that has `pos`.
3. Test roles and employees on preprod are needed before any QA (OD-071-R5). Use the secure key card for logins; never write passwords in documents.
4. Re-run the read-only backend check before Wave 2 planning.
5. Remove `frontend/public/CR-071_*` before any production deploy.
6. Do not stage `.emergent/stripped_env_names` or `.emergent/cron/`.
