# Mygenie Core POS – Frontend Deployment PRD

## Original Problem Statement
Deploy the existing React frontend repo directly into /app and run it as-is, with no code edits.
- Repo: https://github.com/Abhi-mygenie/core-pos-front-end-.git
- Branch: 20261126_164747
- Destination: /app (repo contents pulled directly into /app, not a subfolder)

## Architecture
- **Frontend**: React 19 (CRA + CRACO), running via supervisor from `/app/frontend`
- **Backend**: FastAPI (minimal, platform stub) at `/app/backend`
- **Process Manager**: Supervisor → `yarn start` from `/app/frontend` on port 3000
- **API Target**: `https://preprod.mygenie.online/` (external)
- **Socket**: `https://presocket.mygenie.online`

## What's Been Implemented (2026-11-26)
- Cloned branch `20261126_164747` from `https://github.com/Abhi-mygenie/core-pos-front-end-.git` into `/staging/`
- Synced `/staging/frontend/` → `/app/frontend/` (all source files, excluding node_modules and .env)
- Synced `/staging/memory/` → `/app/memory/` (full memory/investigation reports)
- Preserved platform files: `.emergent/`, `backend/.env`, `frontend/.env` (REACT_APP_BACKEND_URL, WDS_SOCKET_PORT, ENABLE_HEALTH_CHECK)
- Created `/app/frontend/.env` with all env vars from problem statement
- Ran `yarn install` from lockfile (no upgrades)
- Frontend running on port 3000, responding 200, login page confirmed via screenshot
- All 4 missing secrets collected and injected via secrets manager:
  - REACT_APP_FIREBASE_API_KEY
  - REACT_APP_FIREBASE_VAPID_KEY
  - REACT_APP_GOOGLE_MAPS_KEY
  - REACT_APP_CRM_API_KEYS
- Frontend restarted to pick up new secrets

## Environment Variables (all set)
| Key | Status |
|-----|--------|
| REACT_APP_API_BASE_URL | set (https://preprod.mygenie.online/) |
| REACT_APP_SOCKET_URL | set |
| REACT_APP_FIREBASE_API_KEY | set via secrets |
| REACT_APP_FIREBASE_AUTH_DOMAIN | set |
| REACT_APP_FIREBASE_PROJECT_ID | set |
| REACT_APP_FIREBASE_STORAGE_BUCKET | set |
| REACT_APP_FIREBASE_MESSAGING_SENDER_ID | set |
| REACT_APP_FIREBASE_APP_ID | set |
| REACT_APP_FIREBASE_MEASUREMENT_ID | set |
| REACT_APP_FIREBASE_VAPID_KEY | set via secrets |
| REACT_APP_CRM_BASE_URL | set |
| REACT_APP_CRM_API_KEYS | set via secrets |
| REACT_APP_GOOGLE_MAPS_KEY | set via secrets |
| REACT_APP_SHOW_AUDIT_TAB | true |
| CORS_ORIGINS | * |

## Backlog / Next Steps
- P0: Verify login flow connects correctly to preprod API
- P0: Confirm Firebase push notifications working (VAPID key now set)
- P1: Deploy to production (publish)
- P1: Confirm Google Maps feature working in POS
- P2: Set up CI/CD for future branch deploys


## ACTIVE WORK (2026-12-19): CR-071 role gating investigation, freeze nearly complete
Documentation only; no app code changed. Branch `20261218_054317`. Before doing anything on CR-071, read `handover/CR-071_NEXT_AGENT_HANDOVER_2026_12_19.md` (section 0: four pending owner questions, OD-08 part 2, OD-11 / G-14, OD-07, OD-09) and `handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (method and file paths). Phase plan: Phase 1 = all decided work incl. backend-dependent; Phase 2 = those four items (they move into Phase 1 if answered before intake). Everything else is decided, parked (notes N-02 to N-07) or moved to a separate CR. Review pages `frontend/public/CR-071_*` are public: remove before a production deploy.

## ACTIVE WORK (2026-12-26): BUG-768 Gate 3 plan written (planning role, no code)
Plan: `plans/BUG-768_IMPLEMENTATION_PLAN.md` — Payments report Daily Payment Breakdown per-method cells. 4 edits in `pages/reports-module/PaymentsMockup.jsx` (import, daily mapping via new helper, `methodColumns`, 4 `allMethodNames` swaps) + NEW `pages/reports-module/paymentsDaily.js` + NEW `__tests__/pages/reports-module/paymentsDaily.bug768.test.js`. Implements D-768-1..4; trend sheet untouched. 14 checks (8 auto, 6 manual). Registry + BUG_TRACKER set to GATE_3_PLAN_READY. **Awaiting Gate 4 GO.** Still open in the Gate 3 batch: BUG-767 plan not written; CR-584 blocked on PD-584-1 / OD-584-J; CR-585 blocked on backend B-585-3..6; CR-586 plan ready. Remove `frontend/public/BACKEND_BRIEF_*` before a production release.

## ACTIVE WORK (2026-12-26, second pass): BUG-767 Gate 3 plan written (planning role, no code)
Plan: `plans/BUG-767_IMPLEMENTATION_PLAN.md` — owner scope cut only: (1) `WeightEntryModal.jsx` L115/L129 `toFixed(2)`→`toFixed(3)` so 125 gm stays 125 gm, (2) `UNIT_FAMILIES.Kg/L.defaultSmall` 1000→50 and `PILLS.Kg`/`PILLS.L` → 8 buttons (50/100/250/500/750 gm + 1/2/5 Kg; L in ml/L). One source file + NEW `__tests__/components/WeightEntryModal.bug767.test.jsx`; BUG-648 test untouched; no R5 hotspot edited. 16 checks (11 auto, 5 manual). Known consequences carried to QA: cart +/− stepper still rounds to 2 decimals, ≥1 Kg labels still 2 decimals. Registry + CR_REGISTRY set to GATE_3_PLAN_READY. **Awaiting Gate 4 GO.** CR-584/585/586 + BUG-767/768 are now all Gate 3 plan ready.

## 2026-12-26: CR-586 IMPLEMENTED (Gate 5A)
General Settings has 4 server-saved toggles (`GeneralApiToggles.jsx`, service pair in `restaurantSettingsService.js`). Jest 13/13, compile OK. Pending: preprod browser checks M1-M6 (owner login needed) — see `handover/QA_HANDOVER_2026_12_26_CR586.md`.

## 2026-12-26: BUG-768 IMPLEMENTED (Gate 5A)
Payments Daily Payment Breakdown shows per-method amounts (`paymentsDaily.js`, `PaymentsMockup.jsx`). Jest 8/8, compile OK. Pending: preprod checks M1-M6 (owner login) — see `handover/QA_HANDOVER_2026_12_26_BUG768.md`.

## 2026-12-26: BUG-767 IMPLEMENTED (Gate 5A)
`WeightEntryModal.jsx`: 125 gm stays 125 gm; Kg/L quick picks match gm/ml and open at 50. Jest 23/23 (component level). Pending: preprod checks M1-M5 (owner login, printer) — see `handover/QA_HANDOVER_2026_12_26_BUG767.md`.

- 2026-12-26: finish lint gate fix — added missing `API_NAME_TO_METHOD_ID` import in `CollectPaymentPanel.jsx` (pre-existing; prepaid-order payment layout path, BUG-672). One line, not covered by testing_agent; owner smoke: open Collect Bill on a prepaid order.

## 2026-12-26: CR-584 IMPLEMENTED (Gate 5A)
Item Sales: Menu column, By Menu tab, menu badges, By Menu export sheet, 3-decimal Qty (`qty3`). Jest pass; browser verified with MOCKED data (`test_reports/iteration_2.json`). Pending: live preprod checks, OD-584-J (backend on production).

## 2026-12-26 — CR-585 IMPLEMENTED (GATE_5A)
- CRM Profile tile in Settings: decides editor vs import review from `pos_managed`; review defaults to POS, CRM picks per field, "Use CRM for all blank fields", confirm dialog with counts; editor saves only changed fields, shows sync status + Retry.
- 26/26 jest. Pending: preprod manual checks M1, M3-M9 (outlets 69 + Mantri 675 only), backend B-585-3..6, production backend live.
- Open review findings for owner: unsaved-changes warning, Apply with no differences, kept-POS count in dialog, tile not kept on reload.
