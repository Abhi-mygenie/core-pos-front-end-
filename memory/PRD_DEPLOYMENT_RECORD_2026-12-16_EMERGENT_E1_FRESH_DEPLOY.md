# Deployment Record — 2026-12-16 (Fresh Deploy from GitHub)

## Session Type
Fresh clone + deploy from GitHub remote

## Source
- Repo: https://github.com/Abhi-mygenie/core-pos-front-end-.git
- Branch: main
- Commit synced: latest main as of 2026-12-16

## What Was Done

### Phase 1 — Preserve platform files
- Preserved `/app/frontend/.env` (REACT_APP_BACKEND_URL, WDS_SOCKET_PORT, ENABLE_HEALTH_CHECK)
- Preserved `/app/.emergent/`, `/app/backend/`, `/app/memory/`, `/app/test_reports/`

### Phase 2 — Sync repo into /app
- `rsync` repo's `frontend/` → `/app/frontend/` (excluding .env, node_modules)
- `rsync` repo's `memory/` → `/app/memory/`
- All 4526 files committed to git on branch `main`

### Phase 3 — Environment variables
Updated `/app/frontend/.env` with all known values from problem statement:
- REACT_APP_API_BASE_URL=https://preprod.mygenie.online/
- REACT_APP_SOCKET_URL=https://presocket.mygenie.online
- REACT_APP_FIREBASE_AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID, APP_ID, MEASUREMENT_ID
- REACT_APP_CRM_BASE_URL=https://crm.mygenie.online/api
- REACT_APP_SHOW_AUDIT_TAB=true
- CORS_ORIGINS=*

Secrets collected via secure card:
- REACT_APP_FIREBASE_API_KEY ✓
- REACT_APP_FIREBASE_VAPID_KEY ✓
- REACT_APP_GOOGLE_MAPS_KEY ✓
- REACT_APP_CRM_API_KEYS ✓

### Phase 4 — Install dependencies
- `yarn install` completed (Node v24.19.0, yarn 1.22.22)
- Initial failure: webpack `util/memoize.js` missing (incomplete background install)
- Fix: ran `yarn install` synchronously, all packages resolved correctly

### Phase 5 — Verify
- Supervisor restarted: `sudo supervisorctl restart frontend`
- webpack compiled with 1 warning (lint only, no errors)
- HTTP 200 on port 3000 ✓
- Login screen renders correctly (MyGenie branding) ✓

## Memory Sync Status
- All files from GitHub `main` branch `memory/` are present in `/app/memory/`
- `/app/memory/` has additional files not in the GitHub repo (evidence/, investigation files from previous sessions) — these are workspace-local and not tracked in the remote
- Remote branch is `main`, confirmed via `/app/memory/.push_branch_name`

## Preview URL
https://genie-pos-web-11--64l8k32m.preview.emergentagent.com

## Status
DEPLOYED ✓ — App live, login screen rendering, all env vars set
