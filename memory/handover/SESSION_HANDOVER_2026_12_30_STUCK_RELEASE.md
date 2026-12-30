# SESSION HANDOVER — "stuck_release" (2026-12-30)

**Branch:** `stuck_release` on `Abhi-mygenie/core-pos-front-end-`. Earlier push this session: `20261230-081543`.
**Base:** `main` at `abd4bc41` (2026-12-27 push record: `main` = merge `7ad8e2c`, backup branch `backup-main-20261227-025133`).
**Roles used (AGENT_PROMPT_ALPHA.md v0.7):** DEPLOYMENT (Role 7) then INTAKE (Role 1). No planning, no code, no testing agent (owner rule: "no testing agent calls").
**Attachments:** `handover/SESSION_2026_12_30_STUCK_RELEASE_ATTACHMENTS/` (131 files; index in section 7).

## 0. Read this first
- **No application code was fixed or changed in this session.** Nothing was "fixed" in the product. The work was: deploy the repo as-is, register the owner's backlog, find the stuck mid-December items, and write this handover.
- Everything changed is under `memory/`. No `.env`, token or credential is stored anywhere in the repo. The GitHub PAT was used once for the push and is not written to git config.
- 4-line state header:
  - **Sprint:** TBD (new items); `dec_sprint` / "xmas-26th" items are on `main` and wait for QA.
  - **Shipped this session:** deploy of `main`; 9 new registry entries (+4 sub-items); notes on CR-071 and CR-571; stuck-item analysis; this pack.
  - **Blocked:** CR-071 family (owner re-scope + backend key grants), 7 backend-blocked CRs, CR-572 (printer team).
  - **Critical open:** nothing in the xmas set has passed owner smoke on preprod; CR-584 needs production backend confirmed (OD-584-J).

## 1. What was done, in order
1. **Deployment (Role 7).** Backed up platform files to `/root/platform_backup`, cleared `/app`, cloned `main` (`abd4bc41`) into `/app`, restored `.emergent`, `backend/.env`, `frontend/.env`. `yarn install --frozen-lockfile` (yarn.lock found), `yarn start` (craco) under supervisor on 0.0.0.0:3000. Compiles with 1 ESLint warning; app answers 200 locally and on the preview URL; touching `src/index.js` recompiles (hot reload OK). Four frontend secrets were collected through the secure card: `REACT_APP_FIREBASE_API_KEY`, `REACT_APP_FIREBASE_VAPID_KEY`, `REACT_APP_CRM_API_KEYS`, `REACT_APP_GOOGLE_MAPS_KEY`. Owner to check that the saved CRM key list is the full JSON (the pasted list was cut off). `/app/memory` equalled `origin/main` (3,947 files).
2. **INTAKE (Role 1) of the owner's list, items 4–13** (items 1–3 were not in the message). Code-reality grep and duplicate check done per item. Owner answers: link 6 and 8 to existing items; subscription "note as is, step by step"; PMS = one parent CR with sub-items; BUG-771 symptoms as described; client = ALL; item 4 = food app only.
3. **Stuck/released analysis** of everything registered 1–26 Dec (section 3).
4. **Registry updated** (section 2) and **two pushes**: `20261230-081543` (intake) and `stuck_release` (this handover + pack).

## 2. Registry state after this session (`control/registry.json`, total 1,247 items)
New entries, all `GATE_1_INTAKE`, client ALL, sprint_key `TBD`, intake doc `change_requests/BATCH_INTAKE_2026_12_30_OWNER_BACKLOG.md`:

| ID | Pri | Risk | Assignee (proposed) | Open owner decision |
|---|---|---|---|---|
| CR-587 Food app only: integration items needing backend confirmation | P2 | MEDIUM | Gyan | OD-587-1 which integrations |
| CR-588 Subscription module | P2 | HIGH | Gyan | OD-588-1 kind, OD-588-2 first step |
| CR-589 Inventory improvement | P2 | HIGH | Abhishek | OD-589-1 the list |
| CR-590 RFID | P2 | HIGH | Gyan | OD-590-1 use case, OD-590-2 hardware |
| CR-591 PMS non-AIOSELL (parent) + CR-591-A reservation, -B check-in/out, -C housekeeping, -D captain app | P1 | HIGH (may become CRITICAL) | Parth | OD-591-1 order, OD-591-2 captain link, OD-591-3 backend |
| CR-592 Customer feedback capture | P2 | MEDIUM | Gyan | OD-592-1/2 |
| CR-593 Customer count (pax) per table | P2 | HIGH | Abhishek | OD-593-1/2/3 |
| BUG-771 Reports: Last Month blank, first open blank until the filter is re-clicked, long ranges time out | P1 | HIGH | Abhishek | OD-771-1 which reports, repro steps |

Notes appended (no status change): **CR-071** (item 6) and **CR-571** (item 8). In this pass a `[2026-12-30 STATE]` note was also appended to each mid-December item listed in section 3, so the registry says where each one stands. Priorities and assignees are agent-proposed; owner confirmation is still needed. Registry sync: `meta.total`, `last_updated`, `last_action` updated; `CR_REGISTRY.md`, `BUG_TRACKER.md`, `CONTROL_DASHBOARD.md` updated.

## 3. Mid-December items: where each stands
"On main" means the code is in `main` (pushed 2026-12-27). The registry has no RELEASED status, and production deploy state could not be verified from the repo. Owner to confirm what is live.

### 3.1 Code on `main`, QA or owner smoke still open
| ID | What | Status | What is missing |
|---|---|---|---|
| BUG-764 | Room Bill print double-counts transfers and room balance | GATE_5A_IMPLEMENTED 2026-12-01 | no QA record |
| CR-568 | Order alert system (socket + FCM) | GATE_5A_IMPLEMENTED 2026-12-16 | QA and owner smoke |
| CR-576 | Orders (Beta) split by menu | GATE_5B_QA_PASS | owner Gate 6 smoke; scenario A2 not testable on preprod |
| BUG-767 | Weighted item 125 gm stays 125 gm | IMPLEMENTED 2026-12-26 (jest 23/23) | preprod checks M1–M5; CR-582 and CR-577 are separate |
| BUG-768 | Payments daily breakdown per method | IMPLEMENTED (jest 8/8) | preprod checks M1–M6 |
| CR-584 | Item Sales "By Menu" tab and column | IMPLEMENTED (mocked data) | preprod checks; **OD-584-J production backend live** |
| CR-585 | CRM Profile page | GATE_5A_IMPLEMENTED (26/26 jest) | preprod M1, M3–M9 on outlets 69 and 675; backend B-585-3..6; writes irreversible, log them |
| CR-586 | 4 General Settings toggles | IMPLEMENTED (13/13 jest) | preprod M1–M6; OD-586-4 (E invoice refresh vs next login) |

Review findings: `qa_handovers/TESTING_FINDINGS_2026_12_26.md` lists 35 open findings still to triage.

### 3.2 STUCK — role gating (CR-071 family, all P0)
| ID | State | Why stuck |
|---|---|---|
| **CR-071** | REOPENED 2026-12-17, GATE_1_INTAKE; investigation FROZEN 2026-12-20; all 22 owner decisions taken | The re-scope into slices was never done (the INTAKE handover of 2026-12-20 was not executed). Needs the owner's slice split, backend grants A-1..A-14, Q-1..Q-19 answers, printer-team answers (Q-P3..Q-P6) and the Flutter role doc. Risk CRITICAL, about 20 files, planning cannot be skipped |
| BUG-470 | Waiter can edit orders: Edit button not gated (covered by gate G-11 `order_edit`) | Waits for CR-071 slice (order and table cards) |
| CR-396 | Waiter order taking, serve-only scope | Backend done, frontend open, inside CR-071 |
| BUG-721 | Table card Print KOT and YTC Cancel gates (C-04, C-14) | Waits for CR-071 |
| BUG-720 | Low-rights user can open /settings, /menu, /employees by link | Gate 1; backend team brief written 2026-11-19 |
| BUG-766 | Add Role form not dynamic | Gate 1; check whether `all-role-list` already returns the full catalog |
| CR-579 | Waiter sees only assigned table area | Backend-blocked |

**Public review pages** `frontend/public/CR-071_*` and `BACKEND_BRIEF_*` ship with production builds. Remove them before any production deploy.

### 3.3 STUCK — other Gate 1 items
| Blocker | Items |
|---|---|
| Backend | CR-570 (SKU and expiry-first), CR-573 (WhatsApp at check-in), CR-574 (tab with several diners), CR-575 (clear a tab with a discount), CR-580 (table reservation), CR-581 (order source, client Aarva), CR-582 (weight unit on KOT/bill), CR-577 (B5–B7), BUG-612 / BUG-719 / BUG-722 (long-range report timeouts) |
| Printer team | CR-572 print failure feedback |
| Nobody, never planned | BUG-765 (hard-coded Cash/Card/UPI, P0), CR-569 (order search, P0), CR-571 (multi-select item cancel, P0), CR-578 (item-wise sales role price), BUG-769 (Orders Beta PDF empty), BUG-770 (Orders Beta KPI 0 over 31 days) |
| Owner parked | CR-583 (block mixed-menu merge) |

## 4. Where the next agent picks up
1. **Ask the owner first:** (a) which items are live in production, (b) assignee and priority confirmation for the 9 new IDs, (c) the CR-071 slice split.
2. **Do not code anything for CR-071** until the owner approves the slice split and Gate 2/3 are done for each slice. Use `handover/CR-071_INTAKE_HANDOVER_2026_12_20.md` section 3 (what the INTAKE agent does; section 3 step 3 has the slice proposal).
3. **Recommended order (not blocked, high value):** BUG-771 (reproduce first), BUG-765, CR-569, CR-571 Gate 2, then BUG-769 and BUG-770.
4. **QA role:** preprod owner checks for section 3.1 (needs owner logins; never store passwords in memory files).
5. **Backend briefs to write:** CR-570, CR-573, CR-574, CR-575, CR-579, CR-580, CR-581 have none yet (see `BACKEND_REPLIES_DIGEST_2026_12_30.md` section B).

## 5. Owner decisions pending (consolidated)
OD-584-J; OD-586-4; B-585-3..6; OD-587-1; OD-588-1/2; OD-589-1; OD-590-1/2; OD-591-1..3; OD-592-1/2; OD-593-1..3; OD-771-1; CR-071 slice split and release order; confirmation of priorities and assignees for the new IDs; whether PMS and room items stay in scope (owner said "food app only" for CR-587 only).

## 6. Cautions
- Never print or store credentials. Preprod test account passwords stay out of memory files.
- Platform commits may touch `.emergent/` only. Do not commit `.env` or `.emergent/cron/`.
- High-risk files and rules: R5 hotspots and R6 financial logic in `control/AGENT_PROMPT_ALPHA.md`; reports, print, auth and permissions are CRITICAL or HIGH.
- Rollback of `main`: point it back to `backup-main-20261227-025133`.

## 7. Attachment index (`SESSION_2026_12_30_STUCK_RELEASE_ATTACHMENTS/`)
| Folder | Content |
|---|---|
| `BACKEND_REPLIES_DIGEST_2026_12_30.md` | replies received and open backend asks per item |
| `backend_replies/` (7) | every backend reply file in the repo (CR-576 Phase 1, reports brief reply, earlier validations) |
| `backend_briefs/` (11) | December briefs (CR-071 team and printer, CR-576, 577, 583, 584, 568, BUG-767, reports, BUG-720) |
| `investigations/` (9) | every December investigation including CR-071 role gating, CR-576, payments, BUG-767/582/584 recheck, xmas readiness, collect-bill dependencies |
| `intake_docs/` (17) | December sprint intake batches and per-item intake docs, plus this session's batch intake |
| `impact/` (8), `plans/` (7) | Gate 2 and Gate 3 docs for CR-071, 576, 583, 584, 585, 586, BUG-767, 768 |
| `item_handovers/` (14) | CR-071 handovers and freeze notes, xmas release and implementation batch handovers, push record |
| `qa_handovers/` (16) | QA handovers and the 12-26 testing findings |
| `evidence/` (11) | evidence for CR-071, BUG-765..768, CR-576, 583, 584, 585 and the live IA probes |

Originals stay in their normal folders; these are copies for the handover.
