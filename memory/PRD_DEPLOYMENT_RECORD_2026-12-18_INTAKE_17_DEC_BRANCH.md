# Deployment Record: intake_17_dec_end_week_release → Emergent Preview
**Date:** 2026-12-18
**Branch:** intake_17_dec_end_week_release
**Repo:** https://github.com/Abhi-mygenie/core-pos-front-end-.git
**Preview URL:** https://genie-pos-front-8--25upmbt5.preview.emergentagent.com

## What Was Done

### Phase 1 — Preserved Platform Files
- Backed up `/app/frontend/.env` (REACT_APP_BACKEND_URL, WDS_SOCKET_PORT, ENABLE_HEALTH_CHECK)
- Backed up `/app/backend/.env` (MONGO_URL, DB_NAME)
- Supervisor configs (read-only, untouched)

### Phase 2 — Frontend Code Sync
- Cloned branch `intake_17_dec_end_week_release` to `/tmp/pos-repo`
- Rsynced `/tmp/pos-repo/frontend/` → `/app/frontend/` (excluding node_modules, .env)
- New files added vs previous: `webpack-shims/`, `scripts/`, `eslint.config.js`, `.eslintignore`, `.yarnrc`, expanded `src/` tree

### Phase 3 — Memory Directory Sync
- Rsynced `/tmp/pos-repo/memory/` → `/app/memory/`
- `/app/memory` now contains **78 items** (all investigation reports, PRDs, changelogs, roadmaps, test reports)

### Phase 4 — Environment Variables Set
All 15 REACT_APP_ variables configured:

| Key | Source |
|-----|--------|
| REACT_APP_BACKEND_URL | Platform (preserved) |
| WDS_SOCKET_PORT | Platform (443) |
| REACT_APP_API_BASE_URL | .env → https://preprod.mygenie.online/ |
| REACT_APP_SOCKET_URL | .env → https://presocket.mygenie.online |
| REACT_APP_FIREBASE_AUTH_DOMAIN | .env |
| REACT_APP_FIREBASE_PROJECT_ID | .env |
| REACT_APP_FIREBASE_STORAGE_BUCKET | .env |
| REACT_APP_FIREBASE_MESSAGING_SENDER_ID | .env |
| REACT_APP_FIREBASE_APP_ID | .env |
| REACT_APP_FIREBASE_MEASUREMENT_ID | .env |
| REACT_APP_CRM_BASE_URL | .env → https://crm.mygenie.online/api |
| REACT_APP_SHOW_AUDIT_TAB | .env → true |
| REACT_APP_FIREBASE_API_KEY | Secrets store (live) |
| REACT_APP_FIREBASE_VAPID_KEY | Secrets store (live) |
| REACT_APP_GOOGLE_MAPS_KEY | Secrets store (live) |
| REACT_APP_CRM_API_KEYS | Secrets store (live) |

### Phase 5 — Dependencies Installed
- `yarn install` run in `/app/frontend` with new `yarn.lock`
- 63s install, only peer-dependency warnings (no errors)
- Webpack compiled with 1 linting warning (non-fatal)

### Phase 6 — Verified
- Supervisor restarted: `frontend RUNNING`
- App loads at preview URL — MyGenie POS login screen visible
- Hot reload active

## Status
**RUNNING** — No code modifications made. Deployed as-is from branch.
