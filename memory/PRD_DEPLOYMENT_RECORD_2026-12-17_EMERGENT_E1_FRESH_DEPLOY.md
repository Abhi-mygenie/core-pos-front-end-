# Deployment Record — 2026-12-17 Emergent E1 Fresh Deploy

## Date
2026-12-17

## Source
- Repo: https://github.com/Abhi-mygenie/core-pos-front-end-.git
- Branch: main

## What Was Done
1. Backed up all platform-specific files: `.emergent/`, `backend/`, `tests/`, `test_reports/`, `memory/`
2. Cloned repo into `/tmp/pos-repo` (clean clone of main branch)
3. Replaced `/app/frontend/` with repo's `frontend/` (the full POS React app)
4. Synced `/app/memory/` from repo's `memory/` directory (fully in sync with remote)
5. Restored platform files: `.emergent/`, `backend/`, `tests/`, `test_reports/`
6. Created `/app/frontend/.env` with all required environment variables
7. Ran `yarn install --frozen-lockfile` in `/app/frontend` (69 deps, 20 dev deps)
8. Restarted frontend supervisor service
9. Verified: HTTP 200 on port 3000, POS login screen renders correctly

## Environment Variables Set
- REACT_APP_API_BASE_URL=https://preprod.mygenie.online/
- REACT_APP_SOCKET_URL=https://presocket.mygenie.online
- REACT_APP_FIREBASE_AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID, APP_ID, MEASUREMENT_ID
- REACT_APP_CRM_BASE_URL=https://crm.mygenie.online/api
- REACT_APP_SHOW_AUDIT_TAB=true
- Secrets (platform-managed): REACT_APP_FIREBASE_API_KEY, REACT_APP_FIREBASE_VAPID_KEY, REACT_APP_GOOGLE_MAPS_KEY, REACT_APP_CRM_API_KEYS

## Status
- Frontend: RUNNING (port 3000, supervisor-managed)
- Build: webpack compiled with 1 warning (lint only, no errors)
- Memory: Fully in sync with remote branch main

## Notes
- No code edits made — deployed as-is from repo
- @emergentbase/overlay package missing from repo's node_modules; platform overlay degrades gracefully (does not affect app function)
- Backend service retained from platform (not replaced)
