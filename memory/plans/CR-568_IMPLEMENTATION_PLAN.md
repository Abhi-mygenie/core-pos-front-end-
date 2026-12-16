# Implementation Plan - CR-568
## Order alert system (web app) - retroactive plan

**Date:** 2026-12-16
**Status:** Retroactive. Code exists (Code Reality FULL). This plan records what was built, the scope lock, and the verification matrix so QA can execute it.
**Risk:** HIGH | **Severity:** P1 | **Sprint:** `dec_sprint` | **Assignee:** Abhishek | **Client:** ALL
**Gate 4 GO:** retroactive, owner-directed
**Inputs:** `change_requests/ORDER_ALERT_DUAL_WRITE_SOCKET_FCM_INTAKE.md`, `impact/CR-568_IMPACT_ANALYSIS.md`
**Branch / commit:** `order-alert-dual-write` on remote `core`; code commit `c771cc23`

---

## Scope lock

**Files WILL change (24 frontend source files + 1 test mock):**

Modified (19): `craco.config.js`, `public/firebase-messaging-sw.js`, `api/axios.js`, `api/constants.js`, `api/services/restaurantSettingsService.js`, `api/socket/index.js`, `api/socket/socketEvents.js`, `api/socket/socketHandlers.js`, `api/socket/useSocketEvents.js`, `api/transforms/profileTransform.js`, `api/transforms/restaurantSettingsTransform.js`, `components/notifications/SoundUnlockBanner.jsx`, `components/order-entry/OrderEntry.jsx`, `components/panels/SettingsPanel.jsx`, `contexts/NotificationContext.jsx`, `contexts/SocketContext.jsx`, `hooks/useOrderPollingReconciliation.js`, `pages/RestaurantSettingsPage.jsx`, `utils/soundManager.js`.

New (5): `components/notifications/NotificationPermissionBanner.jsx`, `components/panels/settings/OrderAlertToneView.jsx`, `utils/localAlertMute.js`, `utils/playOrderAlert.js`, `utils/screenWakeLock.js`.

Test mock (1): `__tests__/contexts/SocketContext.test.jsx` (added `getStatus` to the mocked `socketService`, because `SocketContext` now calls it).

**Files will NOT touch:** `memory/final/*` (frozen); any financial / billing / tax / settlement / print code; `AppProviders` provider order; `ScanOrderPopOut.jsx`, `DashboardPage.jsx` (accept paths already stop the ring via BUG-750 / BUG-752); any `.env`; `package.json` / `yarn.lock`; backend; Android.

---

## Edits (as built)

| Edit | Sub-scope | File(s) | What it does |
|---|---|---|---|
| E1 | a | `api/socket/socketEvents.js`, `index.js`, `useSocketEvents.js` | Subscribe `order_alert_${rid}`; route payload to `handleOrderAlert` with `getOrderById` |
| E2 | a, c, f | `api/socket/socketHandlers.js` | `handleOrderAlert`: classify kind, ring via `playOrderAlert`, resolve `orderNumber`, dispatch `mygenie:order-alert-banner`; `cancel_silent` stops ring, banner only |
| E3 | a, c | `contexts/NotificationContext.jsx` | FCM processing: socket-owned audio gating (`fcm-socket-fallback`, `fcm-hidden`), `claimDualAlertBanner` (8 s, kinds `order_ready` / `attend_table` / `cancel`), socket banner listener, sequential id body |
| E4 | a, d | `utils/playOrderAlert.js` | Shared ringer: 2 s dedupe by order+sound, mute, unlock gate (`suppressed_locked`), loop = ring-until-accept, max seconds clamp 30-1800 (default 300), custom URL |
| E5 | d | `utils/soundManager.js` | `playUrl(url, { loop, maxMs })` with preset fallback; `_armMaxTimer`; `probeAudibleAutoplay`; BUG-453 mute registry and BUG-747 unlock API unchanged |
| E6 | b | `utils/soundManager.js`, `NotificationContext.jsx`, `SoundUnlockBanner.jsx`, `NotificationPermissionBanner.jsx` | Piggyback first-gesture unlock (`pointerdown` / `keydown`), "Tap to enable" banner, OS permission banner |
| E7 | b | `utils/screenWakeLock.js` | Wake Lock, key `mygenie_keep_screen_awake` (default ON), re-request on visible |
| E8 | e | `utils/localAlertMute.js`, `api/axios.js` | 8 s acting-device stamps from axios interceptors; `isLocalActorAlert`; `markAlertPlayed` / `wasAlertPlayed` |
| E9 | f | `components/order-entry/OrderEntry.jsx` | Remove acting-device cancel toast |
| E10 | d | `api/constants.js`, `restaurantSettingsService.js`, `profileTransform.js`, `restaurantSettingsTransform.js`, `OrderAlertToneView.jsx`, `SettingsPanel.jsx`, `RestaurantSettingsPage.jsx` | Tone upload / clear, ring-until-accept, max seconds; read-back into profile |
| E11 | g | `contexts/SocketContext.jsx` | On visible: ERROR -> `disconnect()` + `connect()` |
| E12 | g | `hooks/useOrderPollingReconciliation.js` | Resume kicks on visibility / focus / pageshow, shared 500 ms debounce |
| E13 | g | `api/socket/useSocketEvents.js` | Disconnect clock through ERROR; rehydrate on RECONNECTING / ERROR -> CONNECTED; micro-blip < 1500 ms skipped |
| E14 | h | `public/firebase-messaging-sw.js`, `NotificationContext.jsx` | SW tray alert (`tag`, `renotify`, vibrate); `REACT_APP_DISABLE_FCM` local test switch |
| E15 | - | `craco.config.js` | Dev server `allowedHosts: "all"` (dev only) |
| E16 | - | `__tests__/contexts/SocketContext.test.jsx` | Mock `getStatus` |
| E17 | e | `utils/originDevice.js` (new), `api/axios.js` | Per-tab id; `X-Origin-Device` header on POS API calls |
| E18 | e | `utils/localAlertMute.js` | `isLocalActorAlert({ originDevice })`: origin tag primary; strict per-order legacy fallback when key absent; no blanket window; `new_order` exact for Place |
| E19 | e | `api/socket/socketHandlers.js`, `utils/playOrderAlert.js`, `contexts/NotificationContext.jsx` | Thread `origin_device` from socket payload and FCM data into every mute check |
| E20 | e | backend: `routes/api/v2/api.php`, `helpers.php`, `SendFirebaseNotificationJob.php`, `OrderController.php`, `publish.js` | Echo `origin_device`; real order id on cancel; restore `order-alert-tone` routes (see backend brief) |
| E21 | e | `__tests__/utils/localAlertMute.cr568.test.js`, `originDevice.cr568.test.js` (new) | 16 tests |

Execution sequence (as built): E8/E4/E5 (utilities) -> E1/E2 (socket) -> E3 (NotificationContext) -> E6/E7 -> E9 -> E10 -> E11-E13 -> E14/E15 -> E16.

---

## Verification Matrix

| Edit | File | How to verify | Automated? | Self-test result |
|---|---|---|:---:|---|
| E1/E2 | `api/socket/*` | Existing socket suites still pass (`api/socket/*.test.js`); manual: A acts, B receives one event | Partial | Automated PASS (5 socket suites). Manual pending |
| E3 | `NotificationContext.jsx` | Manual: Ready / Serve / Cancel produce exactly one banner (log `*_dedupe` on the second path) | NO | Pending (QA) |
| E4 | `playOrderAlert.js` | Manual: max seconds 60 stops at 60 s; clamp: 5 -> 30, 5000 -> 1800; no value -> 300 | NO | Pending (QA); code read: clamp at L85-87 |
| E5 | `soundManager.js` | `soundManager.bug453.test.js` | YES | PASS (4/4) |
| E6 | unlock / banners | Manual: fresh tab, no click, YTC arrives -> "Tap to enable"; first click -> next alert rings | NO | Pending (QA) |
| E7 | `screenWakeLock.js` | Manual: Chrome devtools, wake lock active; toggle off persists | NO | Pending (QA) |
| E8/E17-E19 | `localAlertMute.js`, `axios.js`, handlers | `localAlertMute.cr568.test.js` + `originDevice.cr568.test.js`; manual: A acts -> A silent, B rings, aggregator order 1 s after rings on A | YES / manual | Automated PASS (16/16). Manual pending |
| E9 | `OrderEntry.jsx` | Manual: cancel order on A -> no toast on A | NO | Pending (QA) |
| E10 | tone settings | `profileTransform.cr559.test.js`; manual: upload tone, set 60 s, reload, values persist | Partial | Automated PASS; `profileTransform.test.js` has 3 failures (`roomGstSlabs`), unrelated, see QA handover. Manual pending |
| E11 | `SocketContext.jsx` | `SocketContext.test.jsx` (B2 now covers visibility path) | YES | PASS (all suites) |
| E12/E13 | resume sync | Manual: background tab, change orders elsewhere, return -> dashboard updates in ~1-2 s | NO | Pending (QA) |
| E14 | SW tray / DISABLE_FCM | Manual: hidden tab push shows tray notification with `tag`; with `REACT_APP_DISABLE_FCM=true` no FCM token | NO | Pending (QA) |
| E15 | `craco.config.js` | Dev server starts with LAN host | NO | Not exercised |
| All | compile | `craco build` + ESLint | YES | ESLint 0 errors (29 pre-existing warnings); build result in QA handover |

Existing suites run as regression: `ScanOrderPopOut`, `deviceTokenService.bug749`, `soundManager.bug453`, socket suites, `SocketContext`.

---

## Risk register

See `impact/CR-568_IMPACT_ANALYSIS.md` section Risks (R1-R10).

## Post-Code Registry Checklist

- [x] `registry.json`: CR-568 -> `GATE_5A_IMPLEMENTED`, `sprint_key: dec_sprint`
- [x] `CR_REGISTRY.md`: row added
- [x] `FILE_OWNERSHIP.md`: all 25 files listed with CR-568 + 2026-12-16
- [x] Code markers: `// CR-568` in every modified or new frontend file (comment-only)

## Follow-ups (not in this CR)

1. Unit tests for `claimDualAlertBanner`, the `playOrderAlert` loop clamp, and resume sync (needs `claimDualAlertBanner` exported or extracted to a util).
2. Backend FCM copy still may show the DB order id (backend-owned).
3. Fix the unrelated stale `profileTransform.test.js` expectation (`roomGstSlabs`).
