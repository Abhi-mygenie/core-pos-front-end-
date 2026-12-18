# MyGenie POS — Emergent Platform PRD

## Project
MyGenie POS — React frontend for a hospitality POS/PMS system by HOSIGENIE HOSPITALITY SERVICES PRIVATE LIMITED.

## Source
- Repo: https://github.com/Abhi-mygenie/core-pos-front-end-.git
- Branch deployed: 20261218_054317
- Architecture: Frontend-only React app (CRA + CRACO), no backend logic needed from Emergent

## What Was Done (2026-12-18)
- Cloned branch `20261218_054317` to `/tmp/pos-repo`
- Synced `/tmp/pos-repo/frontend/` → `/app/frontend/` via rsync (preserving platform `.env`)
- Synced `/tmp/pos-repo/memory/` → `/app/memory/` (full memory dir with all investigation reports, PRDs, changelogs, handovers)
- Updated `/app/frontend/.env` with all known env vars from problem statement
- Collected 4 missing secrets securely via Emergent secrets card: `REACT_APP_FIREBASE_API_KEY`, `REACT_APP_FIREBASE_VAPID_KEY`, `REACT_APP_GOOGLE_MAPS_KEY`, `REACT_APP_CRM_API_KEYS`
- Ran `yarn install` in `/app/frontend` (58s, all packages resolved)
- Restarted frontend supervisor — app compiled with 1 warning (no errors)
- Verified app is live at preview URL — login screen rendering correctly

## Env Variables Set
| Key | Source |
|-----|--------|
| REACT_APP_BACKEND_URL | Platform-managed |
| WDS_SOCKET_PORT | Platform-managed (443) |
| REACT_APP_API_BASE_URL | https://preprod.mygenie.online/ |
| REACT_APP_SOCKET_URL | https://presocket.mygenie.online |
| REACT_APP_FIREBASE_* (6 keys) | Problem statement + secrets card |
| REACT_APP_CRM_BASE_URL | https://crm.mygenie.online/api |
| REACT_APP_CRM_API_KEYS | Secrets card |
| REACT_APP_GOOGLE_MAPS_KEY | Secrets card |
| REACT_APP_SHOW_AUDIT_TAB | true |
| CORS_ORIGINS | * |

## Stack
- React (CRA v5 + CRACO)
- Tailwind CSS + Radix UI + shadcn
- Firebase (auth + FCM)
- Axios + Socket.IO client
- React Router v7

## Platform Notes
- Supervisor runs frontend via `yarn start` from `/app/frontend` on port 3000
- Backend (FastAPI) runs from `/app/backend` on port 8001 — not used by this frontend-only deploy
- Hot reload enabled; only restart supervisor when `.env` or dependencies change
- Node.js v24.19.0 on platform; webpack 5.112.2 (bundled in react-scripts) confirmed working

## Backlog / Next Steps
- P0: Supply live Firebase API key + VAPID key + Google Maps key for production deploy
- P1: Publish to production via Emergent deploy flow
- P2: Verify all API calls to preprod.mygenie.online succeed after login
