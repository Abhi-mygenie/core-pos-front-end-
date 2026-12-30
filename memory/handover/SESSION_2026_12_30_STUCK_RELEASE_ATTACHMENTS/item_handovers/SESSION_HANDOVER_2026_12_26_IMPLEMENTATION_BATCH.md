# SESSION HANDOVER — 2026-12-26 · IMPLEMENTATION batch (CR-586, BUG-768, BUG-767, CR-584, CR-585) + push to `main`

**Working branch:** `xmas-26th-release` (local). **Roles used (AGENT_PROMPT_ALPHA.md):** Role 3 IMPLEMENTATION (Gate 4 GO given by the owner in chat for each item, one at a time) → Role 7-style git push.
**Pushed this session:**
- Snapshot branch **`20261227-024641`** = commit `21d558a` (all five items).
- **Backup of the old `main`:** branch **`backup-main-20261227-025133`** = old main `3f44f1f`.
- **`main`** updated with a merge commit whose parents are old main `3f44f1f` and this session's HEAD; its tree is this session's code. History of `main` is kept — no force push.
**Attachments:** `handover/SESSION_2026_12_26_IMPL_ATTACHMENTS/` (index in section 8).
**Previous handover (planning, Gate 3):** `handover/SESSION_HANDOVER_2026_12_26_GATE3_BATCH.md`.

---

## 0. READ THIS FIRST
- **Application code WAS changed in this session** (frontend only, `frontend/src/**`). No backend code. No `.env` committed.
- Every item below is **GATE_5A_IMPLEMENTED** = code + automated tests done. **None has passed live preprod manual checks** (owner login needed; credentials are owner-supplied and NOT stored in `memory/`).
- All browser verification by the testing agent used **MOCKED** preprod responses. No agent wrote to preprod.
- **CR-585 Apply on preprod is irreversible.** Only outlets **69** and **Mantri 675**, log every write (`QA_HANDOVER_2026_12_26_CR585.md`).
- `frontend/public/BACKEND_BRIEF_*` files are publicly downloadable and ship with builds → **remove before production** (also testing finding R-BUG-013).
- Local history and GitHub `main` had **unrelated histories** (platform-created workspace). Content check before pushing: this session's tree contains every `main` source change (CR-568, BUG-764, ultimate-fix pack: all present, 0 files missing in `frontend/src`). Only differences are this session's work + release-branch work (`OrderReportBetaPage.jsx`, CR-576).
- `.gitignore`: the platform workspace had dropped the `.env` ignore lines; they were **restored** in this commit so `.env` files can never be committed to `main`.

## 1. What was done (in order)

| # | Item | What changed for the user | Files (frontend/src) | Tests | State |
|---|---|---|---|---|---|
| 1 | **CR-586** General Settings server toggles | 4 toggles inside General Settings with their own Save: edit-order confirm (web), show out-of-stock (web), auto housekeeping on room checkout, E invoice (applies after next login). Partial update — only changed keys sent | `api/services/restaurantSettingsService.js`, `components/panels/settings/ViewEditViews.jsx`, NEW `components/panels/settings/GeneralApiToggles.jsx` | 13/13 jest | GATE_5A; M1-M6 pending |
| 2 | **BUG-768** Payments daily breakdown "—" | Daily Payment Breakdown now shows per-method amounts from `daily[].payments` | `pages/reports-module/PaymentsMockup.jsx`, NEW `pages/reports-module/paymentsDaily.js` | 8/8 jest | GATE_5A; M1-M6 pending |
| 3 | **BUG-767** 125 gm → 130 gm; Kg/L quick picks | Conversion keeps 3 decimals (`toFixed(3)`, both confirm paths); Kg/L start at 50 and use the gm/ml quick-pick list. Owner-narrowed scope only | `components/order-entry/WeightEntryModal.jsx` | 23/23 jest (BUG-648 3 + BUG-767 20) | GATE_5A; M1-M5 pending |
| 3a | Lint blocker found while finishing BUG-767 | `API_NAME_TO_METHOD_ID` was undefined in Collect Payment (would crash that code path) → 1-line fix | `components/order-entry/CollectPaymentPanel.jsx` | 95/95 related jest | fixed |
| 4 | **CR-584** Item Sales menu | Menu column, By Menu tab, menu badges in By Category / By Station, By Menu export sheet, one-time Menu column add that keeps saved columns, `qty3` 3-decimal Qty in exports (PD-584-1 taken as approved with the GO) | `api/services/topFoodSalesService.js`, `pages/reports-module/ItemSalesLedgerMockup.jsx`, `utils/reportExporter.js` | 20/20 jest + mocked browser PASS (`test_reports/iteration_2_CR584.json`) | GATE_5A; M1/M6/M7 + **OD-584-J** pending |
| 5 | **CR-585** CRM Profile page | New 14th Settings tile "CRM Profile". Decides from `pos_managed`: editor (POS master) or import review. Review defaults to POS, per-field CRM pick, "Use CRM for all blank fields" (crm_only only), confirm dialog with counts, Discard / Refresh / Fetch. Editor: partial PUT (changed non-empty only), client validators, per-field 422, sync badge + Retry. Generic error + Retry for any load failure (no role gating) | `api/constants.js` (+`CRM_PROFILE`), NEW `api/services/crmProfileService.js`, NEW `api/transforms/crmProfileTransform.js`, NEW `components/panels/settings/CrmProfileView.jsx`, `CrmImportReview.jsx`, `CrmProfileEditor.jsx`, `components/panels/SettingsPanel.jsx` | 26/26 jest | GATE_5A; M1, M3-M9 pending |
| 5a | Testing-agent fixes on CR-585 | R-BUG-001 page stuck on spinner under React StrictMode (preview/dev) · R-BUG-018 fetch result without pending draft opened an empty review → now reloads · R-BUG-025 auto-fetch could fire after leaving the screen | `CrmProfileView.jsx` + 2 new tests | 26/26 | fixed |

### 1a. Document corrections made this session
- **CR-585 plan §5 M1:** outlet 69 shows **21** review rows, not 19 (evidence: 22 fields, 1 `same`).
- **CR-585 deviations:** `pickCrmForBlanks` (not `useCrmForBlanks`), native `<select>` for date format, Discard also confirmed.
- **CR-584:** PD-584-1 (`qty3`) treated as approved together with the owner's Gate 4 GO.

## 2. Registry state at session end (`control/registry.json`, validated `registry OK`)

| ID | Status | Blocker to close |
|---|---|---|
| CR-586 | GATE_5A_IMPLEMENTED | preprod M1-M6 (owner login) |
| BUG-768 | GATE_5A_IMPLEMENTED | preprod M1-M6 |
| BUG-767 | GATE_5A_IMPLEMENTED | preprod M1-M5 (Mantri 675 login) |
| CR-584 | GATE_5A_IMPLEMENTED | preprod M1/M6/M7 + OD-584-J (backend `food_for` live on production) |
| CR-585 | GATE_5A_IMPLEMENTED | preprod M1, M3-M9 (writes on 69 + 675 only) + B-585-3..6 + production backend |
| CR-576 | GATE_5B_QA_PASS | owner Gate 6 smoke |
| CR-582 | GATE_1_INTAKE | backend F-582-1 / F-582-2 |
| CR-583 | PARKED | — |
| BUG-769 / BUG-770 | GATE_1_INTAKE | not in this release |

## 3. Where the next agent picks up (priority order)
1. **QA role:** run the preprod manual checks with the owner's login, item by item, using `qa_handovers/QA_HANDOVER_2026_12_26_*.md`. Order: CR-586 → BUG-768 → BUG-767 → CR-584 (read-only) → CR-585 (read-only M1 first, then writes on Mantri 675, then 69). Promote each to GATE_5B on pass.
2. **Owner asks:** OD-584-J (production backend for CR-584), CR-585 backend B-585-3..6 and production deploy, CR-576 Gate 6 smoke.
3. **Owner triage of the testing-agent findings** (`TESTING_FINDINGS_2026_12_26.md`, 38 items). Highest user impact: R-BUG-006 cart 50 gm stepper rounds (125+50 → 180 gm), R-BUG-026 25 gm silently becomes 50 gm, R-BUG-009 Item Sales export TOTAL rows blank, R-BUG-014 Payments cache after outlet switch, R-BUG-019/020 old Settings screens do not persist. Each needs INTAKE (Role 1) before code — none is approved.
4. **Release hygiene:** remove `frontend/public/BACKEND_BRIEF_*` before production (R-BUG-013).
5. Re-baseline CR-136 / CR-138 / CR-578 on top of CR-584 (same Item Sales files).

## 4. Facts a new agent would otherwise re-derive
- CRM profile base `/api/v2/vendoremployee/crm-profile` (+`/sync`, `/import-draft`, `/import-draft/apply`, `/import-draft/fetch`); owner bearer; restaurant from token. UI must trust `pos_managed`, never a stale draft.
- Settings update is a **partial** update (`data.basic` only changed keys).
- Order line quantity is `decimal(10,3)` on the backend; 3-decimal frontend quantities are safe.
- Known non-blocking webpack warning: `SettlementReportMockup.jsx` L143 `allDays` useMemo deps (pre-existing).
- Test logins: none stored. `memory/test_credentials.md` is intentionally empty.

## 5. Risks carried forward
| # | Risk | Where |
|---|---|---|
| 1 | CR-584 / CR-585 backend verified on preprod only | OD-584-J, CR-585 R11 |
| 2 | CR-585 Apply is irreversible on real preprod data | CR-585 R10, B-585-4 |
| 3 | `main` now carries xmas-release code that has not passed live QA | section 3 step 1; rollback = backup branch |
| 4 | Public backend briefs ship with builds | R-BUG-013 |
| 5 | Weight entry/cart rounding issues outside BUG-767 scope | R-BUG-006/007/008/026 |

## 6. Git record
- Snapshot branch: `20261227-024641` → `21d558a`.
- Backup of old main: `backup-main-20261227-025133` → `3f44f1f`. New main: merge commit `7ad8e2c` + record commit. Details: `handover/GIT_PUSH_RECORD_2026_12_27.md`.
- Rollback of `main` if needed: reset `main` to the backup branch from GitHub (owner action).

## 7. Self-assessment
- Done: 5 items implemented with automated tests; one real crash bug (Collect Payment undefined constant) and three CR-585 defects fixed; governance docs updated after each item.
- Not done: any live preprod verification; the 35 other testing findings (untriaged, mostly pre-existing).
- Assumption: PD-584-1 approved with CR-584 Gate 4 GO; owner may revisit.

## 8. Attachment index — `handover/SESSION_2026_12_26_IMPL_ATTACHMENTS/`
| Path | Content |
|---|---|
| `BACKEND_REPLIES_DIGEST_2026_12_26.md` | every backend reply (BUG-767, CR-582, CR-584, BUG-768, CR-585, CR-586) + section 7 status at session end |
| `BACKEND_BRIEF_*.md` | briefs sent to backend (BUG-767, CR-584, reports payment split) |
| `investigations/` | every December investigation report (BUG-767 print unit, backend recheck, CR-071 role gating, CR-576 ×2, collect-bill deps + checklist, payments daily breakdown, xmas release readiness) |
| `evidence_CR-584_PROBE2/`, `evidence_CR-585/` | read-only preprod probe responses |
| `plans/` | Gate 3 plans for all five items |
| `qa_handovers/` | QA handovers incl. new CR-585 |
| `item_handovers/` | per-item implementation handovers (CR-586, BUG-768, BUG-767, CR-584) |
| `test_reports/` | iteration_1 (BUG-767), iteration_2 (CR-584), review run (CR-585 + whole-app review) |
| `TESTING_FINDINGS_2026_12_26.md` | all 38 review findings with FIXED / OPEN status |
