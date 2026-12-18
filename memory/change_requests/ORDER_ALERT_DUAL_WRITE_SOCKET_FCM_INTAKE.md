# INTAKE: CR-568 - Order alert system (web app) - socket + FCM dual-write, piggyback unlock, banners, custom ring-until-accept

| Field | Value |
|---|---|
| Registry ID | **CR-568** (retroactive registration 2026-12-16, CLOSURE Phase B pattern: code existed before the ID) |
| Type | CR |
| Branch | `order-alert-dual-write` (cut from `socket-ring-ytc`) |
| Remote | `core` = `https://github.com/Abhi-mygenie/core-pos-front-end-.git` |
| Status | `GATE_5A_IMPLEMENTED 2026-12-16`; owner QA / smoke pending |
| Surface | POS web app (React), browser / PWA |
| Date | 2026-12-16 |
| Severity | P1 (alerts are the order-capture notification path; failure means missed or duplicated orders, no workaround on a locked/hidden device) |
| Risk | **HIGH** - triggers: sockets, FCM notifications, localStorage keys, order-flow side effects. Not CRITICAL: no money, tax, settlement or print logic is touched. Fast Lane: NO |
| Area | `Aggregator / Sockets` (sockets, FCM notifications, buzzer) |
| Client | ALL |
| Assignee | Abhishek (auto-routed: area is not Old POS / Printer / Inventory / PMS, and the item is not blocked at backend) |
| Sprint | `dec_sprint` |
| Code reality | **FULL** at registration (code written before the ID; see Impact Analysis and Implementation Plan) |
| Duplicate check | **RELATED** (not duplicate): CR-440 (banner toggle), CR-562 (FCM messaging-ready), BUG-453 (mute / ringer race), BUG-454 (superseded by BUG-747), BUG-747 (autoplay unlock + SoundUnlockBanner), BUG-749 (device token re-registration), BUG-750 / BUG-752 (buzzer stop on update / accept), BUG-760 (mute button vs next ring), BUG-600 (aggregator tone) |
| Blast radius | LARGE: 24 frontend files (19 modified + 5 new); hotspots touched: `NotificationContext.jsx`, `OrderEntry.jsx` (R5). Several R5/R16-adjacent files are shared with the FCM Phase 1-3 pack (CR-562, BUG-747/749/750/751/752) |
| Gate 4 GO | Retroactive, owner-directed (the owner requested and iterated this build in-session). Recorded here per the Owner Approval Matrix |
| Plan docs | `impact/CR-568_IMPACT_ANALYSIS.md`, `plans/CR-568_IMPLEMENTATION_PLAN.md`, `handover/QA_HANDOVER_2026-12-16.md` |

> **Scope.** This document covers the **web app only** (`pos-react-main/frontend`). The backend is referenced only as the contract the web app consumes (sections 2 and 6). Native Android work is out of scope and is not described here.

## Evidence

- Screenshot: owner-provided in-session screenshots of the duplicate "Order Cancelled" banners, the DB-id banner text, and the duplicate Ready / Serve banners (not stored as files; descriptions captured in sections 5, 8 and 9).
- Steps to reproduce: owner-provided in-session (two POS devices on the same restaurant: act on device A, observe device B; open / return to the app and watch the dashboard).
- Curl output: not applicable (frontend-only; backend contract described in section 2).
- Source: OWNER-REPORTED
- Confidence: CONFIRMED (owner reproduced each symptom; fixes verified on UAT / localhost by the owner informally; formal QA pending)

## Sub-scope (all under CR-568)

| # | Item | Section |
|---|---|---|
| a | Socket + FCM dual-write alert consumer, ring ownership, dedupe | 3 |
| b | Piggyback first-gesture unlock, audible autoplay probe, permission banner, wake lock | 4 |
| c | Banners: one per event, restaurant sequential order id | 5 |
| d | Custom tone: ring until accept, bounded by max seconds | 6 |
| e | Acting-device mute | 7 |
| f | Cancel = stop ring + one banner, no sound | 8 |
| g | Dashboard resume sync (stale status on open, ~30 s) | 9 |
| h | Service worker tray alert + `REACT_APP_DISABLE_FCM` test switch | 10 |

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
- **Stops on accept**: the existing `ScanOrderPopOut` accept/snooze and OrderEntry / Dashboard accept paths (BUG-750, BUG-752; not modified here) call `soundManager.stop()`. A `silent` alert (e.g. confirm ack, cancel) from another device also stops the ring.
- Settings UI: `OrderAlertToneView.jsx` (new, mounted as the "Order Alerts" tab in `SettingsPanel.jsx`) and `RestaurantSettingsPage.jsx`: upload/clear tone, toggle ring-until-accept, set max seconds. `uploadOrderAlertTone` / `clearOrderAlertTone` in `restaurantSettingsService.js` call the `ORDER_ALERT_TONE` endpoint. Values are read back via `profileTransform.js` and `restaurantSettingsTransform.js`.

---

## 7. Acting-device mute (origin tag)

The tab that performed place / confirm / ready / serve / cancel must not ring or show a banner for it, and must never be silenced for anyone else's alert.

- **Origin tag (primary).** `utils/originDevice.js` gives each tab an id (`sessionStorage` key `mygenie_origin_device`). `api/axios.js` sends it as header `X-Origin-Device` on POS API calls. The backend echoes it as `origin_device` on both the `order_alert_${rid}` socket payload and the FCM `data` (see `backend_briefs/BACKEND_BRIEF_CR-568_ORIGIN_DEVICE_2026-12-16.md`). `isLocalActorAlert({ originDevice })` mutes **only** when `origin_device` equals this tab's id. Empty origin (aggregator webhook, scheduler, queue) always rings. No timers and no id comparison, so a different order one second later rings.
- **Legacy fallback (key absent = old backend).** Strict per-order stamps (`utils/localAlertMute.js`): Ready / Serve / Confirm match the same order id only; Place mutes only the exact `new_order` tone while its request is pending (3 s max) and is converted to a per-order stamp when the response arrives; a failed request leaves no stamp; Cancel (old backend sends `order_id` 0) is matched for 3 s. Aggregator / YTC tones are never muted by a Place or Confirm stamp. There is no blanket 8 s window any more.
- `isLocalActorAlert` is checked in `playOrderAlert`, FCM audio, FCM banner and socket banner (the call sites pass `originDevice` from the payload). A `silent` alert still always stops the ring, including on the acting tab.
- The cancel toast on the acting device was removed; the acting device gets nothing, other devices get a banner only. Backend now publishes the real order id on cancel, so the shared banner claim is per order.
- Not changed: the service-worker tray alert is not origin-aware (the SW cannot read the tab id). If the acting tab is hidden when its own push arrives, the OS tray notification can still show.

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
- `frontend/src/components/order-entry/OrderEntry.jsx` (removed the acting-device cancel toast only)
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

---

## Addendum 2026-12-16: order edit alert and unlock banner

- **Order edit alert.** Adding items to an existing order publishes a socket `order-alert` (`sound`/`alert_kind` `item_added`, `source` `order_edit`) and sends the `item_added` FCM to all restaurant staff devices. Web: `item_added` is a socket-owned sound with one shared banner per order (8 s claim); the editing tab is muted by `origin_device`.
- **Sound unlock banner.** Not shown on the login / logged-out screen or in the Android APK (`window.MyGenieNative`); the hint names the right setting for Chromium (Sound -> Allow) or Firefox (Autoplay -> Allow Audio and Video).
