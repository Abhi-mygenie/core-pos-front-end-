# INTAKE: Order alert system (web app) - socket + FCM dual-write, piggyback unlock, banners, custom ring-until-accept

| Field | Value |
|---|---|
| Registry ID | To be assigned by owner (not registered in `CR_REGISTRY.md` / `registry.json` by this change) |
| Branch | `order-alert-dual-write` (cut from `socket-ring-ytc`) |
| Remote | `core` = `https://github.com/Abhi-mygenie/core-pos-front-end-.git` |
| Status | IMPLEMENTED on UAT / localhost; owner QA pending |
| Surface | POS web app (React), browser / PWA |
| Date | 2026-12-16 |

> **Scope.** This document covers the **web app only** (`pos-react-main/frontend`). The backend is referenced only as the contract the web app consumes (sections 2 and 6). Native Android work is out of scope and is not described here.

---

## 1. Summary and goals

Reliable, non-duplicated, non-silent-by-accident order alerts for staff POS devices in the browser.

Goals:

1. A new order, Ready, Serve and Cancel event reaches every other POS device even if one transport (socket or FCM) fails.
2. A device never rings or shows a banner for an action it performed itself.
3. One event produces exactly one banner and at most one ring per device.
4. Incoming (Yet-To-Confirm / aggregator) orders can ring with a restaurant-chosen tone, repeating until the order is accepted, bounded by a max duration.
5. Browser autoplay rules do not silently kill alerts: a first-gesture unlock ("piggyback") enables audio for the tab session.
6. Opening the app / returning to foreground shows current order status without waiting for the 60 s poll.

---

## 2. Architecture

```mermaid
flowchart LR
  BE[Backend order event] -->|socket publish| Chan["channel order_alert_{rid}"]
  BE -->|FCM push| FCM[Firebase Cloud Messaging]
  Chan --> HOA[handleOrderAlert socketHandlers.js]
  HOA --> POA[playOrderAlert]
  HOA --> SBan[mygenie:order-alert-banner event]
  FCM --> FG[onForegroundMessage]
  FCM --> SW[firebase-messaging-sw.js]
  FG --> PN[NotificationContext.processNotification]
  SW --> PN
  SBan --> NC[NotificationContext onSocketBanner]
  PN --> Claim[claimDualAlertBanner 8s]
  NC --> Claim
  Claim --> Banner[NotificationBanner]
```

**Backend contract the web app relies on** (not changed by this branch):

- Each alert is published **twice**: socket channel `order_alert_${rid}` and an FCM message.
- Socket payload: `{ restaurant_id, order_id, alert_kind, sound, source }`. For YTC / aggregator alerts only, it also carries tone extras: `sound_url`, `ring_until_accept`, `ring_max_seconds`.
- Cancel arrives as socket `source: cancel_silent` (sound `silent`, `order_id` may be `0`) plus a silent FCM titled "Order Cancelled".
- Restaurant setting keys: `order_alert_custom_path` (served as `order_alert_custom_url`), `order_alert_ring_until_accept`, `order_alert_ring_max_seconds`.
- Tone upload/clear endpoint: `/api/v2/vendoremployee/restaurant-settings/order-alert-tone`.

Frontend files:

| File | Role |
|---|---|
| `api/socket/socketEvents.js` | `getOrderAlertChannel(rid)` = `order_alert_${rid}`, `ORDER_ALERT: 'order-alert'` |
| `api/socket/useSocketEvents.js` | subscribes the channel, routes to `handleOrderAlert` with `getOrderById` |
| `api/socket/socketHandlers.js` | `handleOrderAlert`: rings, resolves `orderNumber`, dispatches `mygenie:order-alert-banner` |
| `utils/playOrderAlert.js` | shared ringer entry (dedupe, mute, unlock, loop/max time) |
| `utils/soundManager.js` | HTMLAudio engine, unlock, `playUrl`, loop + `_armMaxTimer` |
| `utils/localAlertMute.js` | acting-device mute stamps, `wasAlertPlayed` |
| `contexts/NotificationContext.jsx` | FCM processing, socket banner listener, dual-write claim |
| `utils/screenWakeLock.js` | keep screen awake so HTMLAudio keeps running |

---

## 3. Socket + FCM dual-write

**Why both.** Socket is instant and works while the page is visible. FCM reaches a hidden or frozen page and a locked device. Neither alone is reliable.

**Ring ownership (audio).**

- `SOCKET_OWNED_ALERT_SOUNDS` (confirm_order, buzzers, new_order, swiggy_new_order, order_ready, attend_table, silent): when the page is **visible**, the socket plays; FCM skips audio unless the socket did not play (`wasAlertPlayed` false), in which case FCM plays as `fcm-socket-fallback`.
- When the page is **hidden**, FCM plays via `playOrderAlert` as `fcm-hidden` (socket HTMLAudio may be frozen) and records `pendingHiddenAlertRef`.
- `silent` always stops current audio and bypasses all dedupe gates.
- Alias: `order_serve` is mapped to the wav `attend_table`.

**Dedupe layers.**

1. `playOrderAlert`: 2 s window keyed by `orderId + sound`. Ready then Serve for the same order both play (different sound key).
2. `processNotification`: 2 s `DEDUP_WINDOW_MS` for the same FCM arriving via the foreground listener and the service-worker forwarder.
3. `markAlertPlayed` / `wasAlertPlayed`: FCM audio is skipped if the socket already played the same order+sound.
4. Banner claim: section 5.

---

## 4. Piggyback unlock, autoplay, wake lock

Browsers block audio until a user gesture. Staff do not always tap "enable".

- **Piggyback (WhatsApp-style):** the first real gesture (`pointerdown` / `keydown`) anywhere in the app calls `soundManager.unlock()` for the tab session. Log line: `Piggyback unlock succeeded (pointerdown/keydown)`.
- `unlock()` = muted gesture-friendly play, then an **audible probe** (`probeAudibleAutoplay`), so `isUnlocked` reflects true autoplay ability, not just a muted play.
- `playOrderAlert` returns `suppressed_locked` and calls `soundManager.onBlocked` when locked. That surfaces the `SoundUnlockBanner` ("Tap to enable"), which also offers "Keep silent".
- `NotificationPermissionBanner` (new) prompts for OS notification permission.
- `screenWakeLock.js` (new): Screen Wake Lock API, device-local preference `mygenie_keep_screen_awake` (default ON), re-requested on visibility return. Prevents the tablet screen/page freeze that would stop HTMLAudio.
- Silent Mode is a separate device-local preference (`mygenie_sound_enabled`); it never counts as "unlocked".

---

## 5. Banners

- Banner feed gated by the CR-440 per-device toggle (`mygenie_notifications_enabled`).
- Socket path: `handleOrderAlert` dispatches `mygenie:order-alert-banner`; `NotificationContext` listens.
- FCM path: `processNotification` adds the banner after audio handling.
- **Sequential id, not DB id.** The socket banner body is `Order #<orderNumber>` (restaurant sequential `restaurant_order_id`, e.g. `Order #000268`), looked up via `getOrderById`. If the order is not yet in `OrderContext`, the kind default copy is used. The database id is never shown in socket banner text.
- **One banner per event.** `claimDualAlertBanner(kind, orderId)` - first path (socket or FCM) to claim within **8 s** wins, the other is suppressed (`banner_suppressed_dual_dedupe` / `socket_banner_suppressed_dual_dedupe`). Kinds: `order_ready`, `attend_table`, `cancel`. Key is `kind:orderId`, or `kind` when the id is missing/`0`.
- Copy: Ready = "Ready to serve", Serve = "Order served", Cancel = "Order Cancelled".
- **Bill / payment / settle banners.** FCM-only. `NotificationBanner.getNotificationType` renders text containing bill / payment / settle as an amber "Action" banner; the inferred sound key is `settle_bill`. There is no socket twin, so no dual-write claim is needed.

---

## 6. Custom tone - ring until accept, with max time

**Scope.** Only incoming alerts: Yet-To-Confirm (`ytc`) and aggregator (`urbanpiper`, `order_tone`, `aggregator_tone`). Never Ready/Serve presets, never `silent`.

**Settings (per restaurant):**

| Setting | Meaning |
|---|---|
| `order_alert_custom_path` | uploaded tone file |
| `order_alert_ring_until_accept` | loop until accepted |
| `order_alert_ring_max_seconds` | cap on the loop; default 300 |

**Frontend.**

- `handleOrderAlert` passes `soundUrl`, `ringUntilAccept`, `ringMaxSeconds` to `playOrderAlert`.
- `playOrderAlert`: `loop = ringUntilAccept`; max duration = `ring_max_seconds` clamped to **30-1800 s**, default **300 s**. One-shot when `ring_until_accept` is false.
- `soundManager.playUrl(url, { loop, maxMs })` plays the custom file; on failure it falls back to the preset sound. `_armMaxTimer(maxMs)` force-stops after the cap.
- **Stops on accept**: `ScanOrderPopOut` accept/snooze and the OrderEntry / Dashboard accept paths call `soundManager.stop()`. A `silent` alert (e.g. confirm ack, cancel) from another device also stops the ring.
- Settings UI: `OrderAlertToneView.jsx` (new) and `RestaurantSettingsPage.jsx`: upload/clear tone, toggle ring-until-accept, set max seconds. `uploadOrderAlertTone` / `clearOrderAlertTone` in `restaurantSettingsService.js` call the `ORDER_ALERT_TONE` endpoint. Values are read back via `profileTransform.js` and `restaurantSettingsTransform.js`.

---

## 7. Acting-device mute

The device that performed place / confirm / ready / serve / cancel must not ring or show a banner for it.

- `utils/localAlertMute.js` keeps 8 s stamps of local actions.
- `api/axios.js` request/response interceptors call `stampFromApi(config, data)`, mapping the URL (`place-order`, `confirm-order`, `food-status-update`, `order-status-update`, `cancel-food-item`, `delivery-order-cancel`) and status to an action.
- `isLocalActorAlert({ orderId, sound })` is checked in `playOrderAlert`, FCM audio, FCM banner and socket banner. Cancel socket events carry `order_id` 0, treated as "unknown id".
- The cancel toast on the acting device was removed; the acting device gets nothing, other devices get a banner only.

---

## 8. Cancel behavior

- Other devices: stop any ring, show **one** "Order Cancelled" banner, **no** sound.
- The `silent` early-return in `processNotification` is bypassed for cancel text so the banner still shows.
- The shared 8 s claim dedupes the socket `cancel_silent` banner against the silent FCM banner.

---

## 9. Dashboard resume sync (stale status on app open)

Symptom: after opening or returning to the app the dashboard showed old order status for about 30 s.

Cause: a socket stuck in `ERROR` was only recovered by the 30 s heartbeat; the reconnect then looked like a micro-blip and skipped rehydrate; the order poll is 60 s.

Fix:

1. `SocketContext`: on `visibilitychange` -> visible, `ERROR` forces `disconnect()` + `connect()` immediately.
2. `useOrderPollingReconciliation`: resume kicks on `visibilitychange`, `focus`, `pageshow` with one shared 500 ms debounce (bypasses interval backoff).
3. `useSocketEvents`: `ERROR` now starts/keeps the disconnect clock; rehydrate runs on `RECONNECTING -> CONNECTED` and `ERROR -> CONNECTED`; the clock is cleared only on `CONNECTED`.

---

## 10. Service worker tray alert and local test switch

- **Service worker tray alert** (`public/firebase-messaging-sw.js`): per-order notification `tag` (`order-<id>`), `renotify` and a vibrate pattern for non-silent pushes; `requireInteraction` is off for `silent`. Backup alert for a locked screen in the browser.
- **`REACT_APP_DISABLE_FCM`**: local socket-ringer test switch. When `true` it skips the FCM token and the foreground/SW listeners and forces FCM banners off; socket banners still work when the CR-440 toggle is on. Must be unset for normal builds.

---

## 11. Test / verify checklist

| # | Scenario | Expected |
|---|---|---|
| 1 | Device A marks Ready | A: no ring, no banner. B: one "Ready to serve - Order #seq" banner, one ring |
| 2 | Device A marks Serve | same pattern, "Order served" |
| 3 | Ready banner on a device receiving both socket + FCM | exactly one banner (second logs `*_dedupe`) |
| 4 | Cancel from A | A: nothing. B: ring stops, one "Order Cancelled" banner, no sound |
| 5 | YTC order with custom tone, ring-until-accept ON, max 60 s | loops until Accept; force-stops at 60 s if not accepted |
| 6 | Same with ring-until-accept OFF | plays once |
| 7 | Fresh tab, no click, YTC arrives | `suppressed_locked` -> "Tap to enable" banner; after first click/keypress piggyback unlock succeeds and the next alert rings |
| 8 | Silent Mode ON | no ring; banners still follow the CR-440 toggle |
| 9 | Socket banner text | restaurant sequential id, never the DB id |
| 10 | Background the tab, change orders elsewhere, return | dashboard updates within ~1-2 s; log `[OrderPolling] ok (visibility|focus|pageshow...)` or a rehydrate line |
| 11 | Banner toggle OFF | no banner, ring still plays |

Diagnostics: `fcmDiagLog` events (`banner_shown`, `banner_suppressed_local_actor`, `banner_suppressed_dual_dedupe`, `socket_banner_shown`, `fcm_sound_skipped_already_played`, `suppressed_needs_unlock`, ...).

---

## 12. File inventory (this branch)

Modified:

- `frontend/craco.config.js` (dev server `allowedHosts: "all"` for LAN testing)
- `frontend/public/firebase-messaging-sw.js`
- `frontend/src/api/axios.js`
- `frontend/src/api/constants.js` (`ORDER_ALERT_TONE`)
- `frontend/src/api/services/restaurantSettingsService.js`
- `frontend/src/api/socket/index.js`, `socketEvents.js`, `socketHandlers.js`, `useSocketEvents.js`
- `frontend/src/api/transforms/profileTransform.js`, `restaurantSettingsTransform.js`
- `frontend/src/components/notifications/SoundUnlockBanner.jsx`
- `frontend/src/components/order-entry/OrderEntry.jsx`
- `frontend/src/components/panels/SettingsPanel.jsx`
- `frontend/src/contexts/NotificationContext.jsx`, `SocketContext.jsx`
- `frontend/src/hooks/useOrderPollingReconciliation.js`
- `frontend/src/pages/RestaurantSettingsPage.jsx`
- `frontend/src/utils/soundManager.js`

New:

- `frontend/src/components/notifications/NotificationPermissionBanner.jsx`
- `frontend/src/components/panels/settings/OrderAlertToneView.jsx`
- `frontend/src/utils/localAlertMute.js`
- `frontend/src/utils/playOrderAlert.js`
- `frontend/src/utils/screenWakeLock.js`
- this intake document

---

## 13. Known gaps / risks

1. No new unit tests for `claimDualAlertBanner`, the `playOrderAlert` loop clamp, or the resume-sync changes.
2. The sequential `#id` on the socket banner depends on the order already being in `OrderContext`; otherwise generic copy is shown.
3. FCM banner text comes from the backend and can still show its own order-id wording. Only the socket banner uses the sequential id, and the shared claim means whichever path wins is what staff see.
4. `craco.config.js` `allowedHosts: "all"` is dev-server only and must not be relied on for production builds.
5. The web app depends on the backend contract in section 2; the tone settings and alert publishing must be deployed server-side for sections 3 and 6 to work end to end.
