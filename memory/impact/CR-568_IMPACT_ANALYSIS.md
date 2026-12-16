# Impact Analysis - CR-568
## Order alert system (web app): socket + FCM dual-write, piggyback unlock, banners, custom ring-until-accept

**Date:** 2026-12-16
**Planning agent:** ALPHA v0.7 Role 2 (Gate 2), written retroactively
**Sprint:** `dec_sprint`
**Risk:** HIGH (sockets, FCM notifications, localStorage keys, order-flow side effects; no money / tax / print logic)
**Severity:** P1
**Area:** Aggregator / Sockets
**Client / Assignee:** ALL / Abhishek
**Owner Gate 4 GO:** retroactive, owner-directed (owner requested and iterated this build in-session)
**Intake:** `change_requests/ORDER_ALERT_DUAL_WRITE_SOCKET_FCM_INTAKE.md`
**Surface:** web app only (`pos-react-main/frontend`). Backend is a consumed contract; Android is out of scope.

---

## Code Reality

**FULL.** The code was written on branch `order-alert-dual-write` (remote `core`, commit `c771cc23` and the follow-up) before this ID existed. This analysis documents what exists; it does not re-plan it. Registered via the CLOSURE Phase B pattern.

Code marker `CR-568`: added in the same pass as this document (comment-only, no logic change).

---

## Conflict Pre-Check (FILE_OWNERSHIP + registry.json)

Files touched here were previously modified by other items. All of those items are shipped or already implemented; none is mid-edit on the same lines today.

| File | Previous owner(s) | Open item on same file | Verdict |
|---|---|---|---|
| `contexts/NotificationContext.jsx` | BUG-034, BUG-621, BUG-747, BUG-751, CR-562, BUG-759, BUG-760, BUG-600, BUG-661 | BUG-749 `QA_BLOCKED`; BUG-747/751/759/760 `GATE_5A_IMPLEMENTED` (pending QA) | **CONFLICT-ADJACENT.** CR-568 adds the shared claim, socket banner listener, FCM dual gating, acting-device mute and sequential id inside the same file. Execution order: CR-568 lands AFTER the FCM Phase 1-3 pack and BUG-759/760. Regression rows for each are in the QA handover |
| `utils/soundManager.js` | BUG-453, BUG-747, BUG-750 | none open | Adds `playUrl`, `_armMaxTimer`, audible autoplay probe. Must keep the BUG-453 mute registry and BUG-747 `unlock/isUnlocked/setBlockedHandler` API unchanged |
| `components/order-entry/OrderEntry.jsx` (R5 hotspot) | CR-551, CR-561, BUG-750 and many others | several `GATE_5A_IMPLEMENTED` | One small removal: the acting-device "Order Cancelled" success toast in the cancel handler (~L1664) is dropped, because the acting device must get nothing and other devices get the banner. No other edit. Parallel-safe: different region from CR-561 / CR-551 / BUG-750 edits |
| `api/socket/socketHandlers.js`, `useSocketEvents.js` | CR-082, BUG-096, BUG-701 | BUG-701 `IMPLEMENTED` | Adds `handleOrderAlert`, `getOrderById` plumbing, ERROR-aware disconnect clock. No change to existing handlers' signatures |
| `contexts/SocketContext.jsx` | BUG-677 F2 (30 s ERROR heartbeat) | none | Adds visibility-triggered ERROR reconnect; heartbeat kept as the fallback |
| `hooks/useOrderPollingReconciliation.js` | BUG-677 F4 (aggregator in poll), BUG-686 | none | Adds resume listeners with a shared debounce; poll body untouched |
| `public/firebase-messaging-sw.js` | BUG-621 | none | Adds per-order `tag`, `renotify`, vibrate. The BUG-621 message listener is preserved |
| `api/axios.js` | BUG-197/198/300 | none | Adds `X-Origin-Device` header (POS API calls only) and legacy stamp begin / resolve / cancel in the interceptors; no auth change |
| `api/constants.js`, `restaurantSettingsService.js`, `profileTransform.js`, `restaurantSettingsTransform.js`, `RestaurantSettingsPage.jsx`, `SettingsPanel.jsx` | CR-385, CR-493, CR-559, BUG-339 | none | Additive: new setting keys and tone upload / clear |
| `components/notifications/SoundUnlockBanner.jsx` | BUG-747 | none | Layout change to a stacked card plus a one-line hint ("browser padlock -> Site settings -> Sound -> Allow"). Buttons, `data-testid`s and handlers unchanged |
| `craco.config.js` | BUG-661 | none | `allowedHosts: "all"` for LAN testing (dev server only) |

Ownership rows for every file are added to `FILE_OWNERSHIP.md`.

---

## Data flow

```mermaid
flowchart TD
  BE[Backend event] --> Sock["socket order_alert_{rid}"]
  BE --> FCM[FCM push]
  Sock --> HOA[handleOrderAlert]
  HOA --> Mute{isLocalActorAlert}
  Mute -->|yes| Drop[no ring, no banner]
  Mute -->|no| POA[playOrderAlert]
  HOA --> SBan[order-alert-banner event]
  FCM --> FG[onForegroundMessage]
  FCM --> SW[service worker]
  FG --> PN[processNotification]
  SW --> PN
  PN --> Own{socket owns audio and page visible}
  Own -->|socket played| Skip[skip FCM audio]
  Own -->|not played or hidden| POA
  SBan --> Claim[claimDualAlertBanner 8s]
  PN --> Claim
  Claim --> Banner[one NotificationBanner]
  POA --> SM[soundManager preset or playUrl loop+max]
```

Resume sync (separate path): `visibilitychange` / `focus` / `pageshow` -> `SocketContext` (reconnect from ERROR) + `useOrderPollingReconciliation` (500 ms debounced poll kick) + `useSocketEvents` (rehydrate on ERROR -> CONNECTED).

---

## Downstream consumers / affected behaviour

- **Every POS device** for a restaurant: ring and banner behaviour for new order, Ready, Serve, Cancel, YTC, aggregator.
- **Dashboard and order list**: freshness on app open / return; rehydrate triggers a full order fetch (load on the API).
- **Restaurant settings**: new fields `order_alert_custom_url`, `order_alert_ring_until_accept`, `order_alert_ring_max_seconds` read in `profileTransform` / `restaurantSettingsTransform`.
- **ScanOrderPopOut / OrderEntry / Dashboard accept paths** (not modified by this CR): already call `soundManager.stop()` (BUG-750, BUG-752), which is what ends a looping custom tone. Regression-checked in QA.
- **localStorage keys**: `mygenie_keep_screen_awake` (new, default ON); existing `mygenie_notifications_enabled` (CR-440) and `mygenie_sound_enabled` are read, not renamed.
- **Provider order**: unchanged. No new provider added.

---

## Risks

| # | Risk | Likelihood | Mitigation |
|---|---|---|---|
| R1 | A real event gets no banner because the 8 s claim suppresses it | Low | Key is `kind:orderId`. Cancel now carries the real order id from the backend, so two different cancels no longer share one key. `kind` alone is used only when the id is missing (old backend) |
| R2 | Acting-device mute silences an alert the device should hear | Low | **Resolved by origin tag:** mute only when payload `origin_device` equals this tab's id; empty origin always rings. Legacy fallback (old backend) is strict per order, with 3 s id-less cases only for Place-in-flight (exact `new_order`) and old-backend Cancel. Residual: a device that never sends the header rings for its own action (safe direction) |
| R3 | Looping custom tone never stops (accept path missed) | Med | Hard cap 30-1800 s (default 300) via `_armMaxTimer`; silent alert also stops it |
| R4 | Piggyback unlock plays an unintended sound | Low | Unlock uses a muted gesture play + an audible probe at zero risk to ring state |
| R5 | Rehydrate on every ERROR -> CONNECTED increases API load | Low | Micro-blip < 1500 ms skipped; resume kick debounced 500 ms |
| R6 | `REACT_APP_DISABLE_FCM=true` left set in a real build disables FCM | Med | Documented "must be unset"; check build env before release |
| R7 | `craco.config.js` `allowedHosts: "all"` | Low (dev only) | Documented; not used by production builds |
| R8 | FCM banner text from backend can still show a DB id | Known | Only the socket banner uses the sequential id; backend copy is outside this CR |
| R9 | Regression of the FCM Phase 1-3 pack (BUG-747 / 751 / 759 / 760, CR-562) in the shared `NotificationContext.jsx` | Med | Regression rows in `handover/QA_HANDOVER_2026-12-16.md` |
| R10 | No unit tests for `claimDualAlertBanner`, the loop clamp, resume sync | Known | Listed as follow-up; manual cases in QA handover |

---

## Owner decisions

None open. Retroactive Gate 4 GO recorded as owner-directed. Backend publishing and tone settings are a dependency outside this repo (intake section 2 contract).

## Out of scope

Android APK (`pos-android`), backend source / change inventory, the parked APK battery and performance work.


## Addendum 2026-12-16 (origin tag)

- New backend contract: `origin_device` on socket and FCM; backend files: `routes/api/v2/api.php`, `app/CentralLogics/helpers.php`, `app/Jobs/SendFirebaseNotificationJob.php`, `OrderController.php`, relay `publish.js` (relay whitelists fields, so it must forward the key). See the backend brief.
- Rollout order is free: new backend + old web = field ignored; old backend + new web = strict legacy fallback.
- Risk R11: the relay (`publish.js`) not restarted or not updated means the socket path carries no `origin_device`, so the web app uses the legacy fallback for socket alerts while FCM alerts use the origin tag. Verified in the QA handover (T19).
