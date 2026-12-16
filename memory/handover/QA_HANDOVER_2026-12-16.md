# QA Handover - 2026-12-16 - CR-568 (Order alert system, web app)

**Items:** CR-568 | **Risk:** HIGH | **Severity:** P1 | **Sprint:** `dec_sprint`
**Branch:** `order-alert-dual-write` (remote `core` = `Abhi-mygenie/core-pos-front-end-`)
**Plan:** `plans/CR-568_IMPLEMENTATION_PLAN.md` | **Impact:** `impact/CR-568_IMPACT_ANALYSIS.md` | **Intake:** `change_requests/ORDER_ALERT_DUAL_WRITE_SOCKET_FCM_INTAKE.md`
**Surface:** web app only. Backend publishing is a prerequisite (intake section 2); Android is out of scope.

---

## 1. Inherited from Plan (Verification Matrix results)

| Edit | File | Verification | Self-Test Result |
|---|---|---|:---:|
| E5 | `utils/soundManager.js` | `soundManager.bug453.test.js` 4/4 | PASS |
| E11 | `contexts/SocketContext.jsx` | `SocketContext.test.jsx` (after mock `getStatus` fix) | PASS |
| E1/E2 | `api/socket/*` | 5 existing socket suites | PASS |
| E10 | `profileTransform.js` | `profileTransform.cr559.test.js` | PASS |
| Regression | `ScanOrderPopOut`, `deviceTokenService.bug749` | existing suites | PASS |
| E17-E19, E21 | origin tag + mute | `localAlertMute.cr568` + `originDevice.cr568` (16 tests) | PASS |
| All | lint | ESLint on 25 changed files: 0 errors, 29 pre-existing warnings | PASS |
| All | compile | `craco build` (see section 4) | PASS (compiled with warnings, all pre-existing) |
| E3, E4, E6-E9, E12-E15 | manual behaviour | see section 2 | PENDING (needs real browsers) |

Automated totals (alert-related suites): 11 suites run, 10 effectively green; the one failing suite (`api/transforms/profileTransform.test.js`, 3 tests) fails on `roomGstSlabs: null` being returned and is **not related to CR-568** (that field is not touched by this CR; stale expectation). It is listed under known pre-existing failures.

A regression found and fixed during this pass: `SocketContext.test.jsx` B2 failed because the mocked `socketService` had no `getStatus()`. The component now calls it on tab-visible. Fixed in the test mock (marker `CR-568`); no product code change.

## 2. Additional test cases (manual, two real devices)

Setup: two POS devices (or two browsers) A and B, same restaurant, both logged in, banner toggle ON (CR-440), ringer unlocked (click anywhere once), Silent Mode OFF, backend publishing socket + FCM.

| # | Test | Steps | Expected |
|---|---|---|---|
| T1 | Ready, acting device | A marks an order Ready | A: no ring, no banner. B: one ring, one banner "Ready to serve - Order #<seq>" |
| T2 | Serve, acting device | A marks Serve | Same pattern, "Order served" |
| T3 | One banner per event | B receives both socket and FCM for T1 | Exactly one banner; console shows one `*_dedupe` line |
| T4 | Cancel | A cancels an order | A: nothing (no toast). B: any ring stops, one "Order Cancelled" banner, no sound |
| T5 | Custom tone loop with cap | Settings > Order Alerts: upload tone, ring-until-accept ON, max 60 s. New YTC order arrives | Tone loops; stops on Accept; force-stops at 60 s if not accepted |
| T6 | Custom tone one-shot | Same, ring-until-accept OFF | Plays once |
| T7 | Max clamp (ring-until-accept ON; cap applies only when looping) | Set max 5 then 5000 | Effective cap 30 s and 1800 s; unset -> 300 s (profile transform defaults 0/invalid to 300) |
| T8 | Piggyback unlock | Fresh tab, no click; YTC arrives | `suppressed_locked`, "Tap to enable" banner. After first click or keypress: `Piggyback unlock succeeded`; next alert rings |
| T9 | Silent Mode | Turn Silent Mode ON | No ring; banners still follow CR-440 toggle |
| T10 | Banner toggle OFF | CR-440 toggle OFF | No banner; ring still plays |
| T11 | Sequential id | Socket banner text | `Order #<restaurant_order_id>` (never the DB id). If order not yet loaded, generic copy |
| T12 | Resume sync | Background tab 1-2 min, change orders on another device, return | Dashboard updates within ~1-2 s; log `[OrderPolling] ok (visibility|focus|pageshow...)` or rehydrate line |
| T13 | ERROR recovery | Force socket ERROR (offline then online) and return to the tab | `Tab visible, ERROR state - force reconnect`; orders rehydrate |
| T14 | Bill / settle banner | Backend sends a bill / settle FCM | Amber "Action" banner, FCM-only, one banner |
| T15 | Service worker tray | Hide the tab, send push | Tray notification with per-order tag; second push for the same order replaces (renotify) |
| T16 | `REACT_APP_DISABLE_FCM` | Build / run with it `true` | No FCM token, no FCM listeners, FCM banners off; socket banners still work. Must be unset for real builds |
| T17 | Wake lock | Toggle "Keep screen awake" | Persists in `mygenie_keep_screen_awake`; default ON; re-acquired on visible |
| T18 | Notification permission | First login with permission `default` | `NotificationPermissionBanner` appears; hides after allow / deny |
| T19 | Origin tag, socket | A marks Ready; B open | A: `suppressed — this device performed the action`; B rings. Both consoles show `origin_device` in the `order-alert received` payload (proves `publish.js` forwards it) |
| T20 | Origin tag, FCM | Same, FCM path (hide the tab or test FCM fallback) | `origin_device` present in FCM data; acting tab muted, other tab rings |
| T21 | No loophole | A places an order, then within 1 s an aggregator (UrbanPiper) or YTC order arrives | Rings on A |
| T22 | Another order right after | A acts on order 1; another device acts on order 2 one second later | A rings for order 2 |
| T23 | Cancel id | A cancels order 7; B | Socket and FCM carry `order_id` 7 (not 0); B one banner; cancelling two different orders within 8 s gives two banners |
| T24 | Old backend fallback | Run web against a backend without the change | No crash; Place mutes only its own `new_order` (3 s), aggregator rings, failed place-order mutes nothing |
| T25 | Tone routes | Settings > Order Alerts: upload and clear a tone | 200, no 404 (`order-alert-tone` routes restored) |
| T26 | Order edit alert | A adds items to an existing order; B open (any role) | B rings `item_added` once and shows one "Items added to order" banner (`Order #seq`); A is silent. B also gets the FCM when the tab is hidden |
| T27 | Banner logged out | Open the login page / log out (Chromium and Firefox) | No red "Turn on ringer" banner |
| T28 | Banner in APK | Open the APK, login, dashboard | Red banner never shown; Silent Mode button still works |
| T29 | Banner hint | Browser blocks sound after login | Chromium: "Site settings -> Sound -> Allow"; Firefox: "Permissions -> Autoplay -> Allow Audio and Video" |

## 3. Regression tests

| # | What to verify | Why |
|---|---|---|
| G1 | CR-440: banner toggle in StatusConfigPage still gates banners | Shared `NotificationContext` |
| G2 | BUG-453: mute button stops ring; per-order mute honoured | `soundManager` changed |
| G3 | BUG-747 / BUG-454: tri-state ringer (On / Silent / Tap to enable) and `SoundUnlockBanner` buttons (`sound-unlock-banner-enable`, `sound-unlock-banner-keep-silent`) | Banner layout changed |
| G4 | BUG-750 / BUG-752: accepting / updating an order stops the buzzer, including a looping custom tone | Ring loop is new |
| G5 | BUG-751 / CR-562: after reload, confirm FCM still opens the YTC popup; messaging-ready race | Shared file |
| G6 | BUG-759 / BUG-760: Mute button state vs next ring | Shared file |
| G7 | BUG-600: aggregator order uses buzzer / configured tone, not `confirm_order` | Tone resolution |
| G8 | BUG-677 / BUG-686: 30 s ERROR heartbeat and aggregator polling still work | Same hooks |
| G9 | Cancel order flow: order is cancelled, redirect to dashboard works, Razorpay auto-refund path (CR-165) still runs | Toast removed in the same handler |
| G10 | Login -> logout -> login: no stale banner, audio, or token state | Logout path in `NotificationContext` |

## 4. Registry Sync Confirmation

```
Registry synced: YES
Items: CR-568
Sprint: dec_sprint
EXIT GATE: see SESSION_HANDOVER_2026-12-16.md (5 checkboxes)
```

Build: `craco build` (output to a temp dir, deleted afterwards) finished "Compiled with warnings" with no errors; ESLint reports 0 errors on the 25 changed files.

## 5. Credentials + Environment

- Accounts: use aliases from `memory/test_credentials.md` (not reproduced here); needs a restaurant with FCM tokens registered on both devices and the backend alert publisher enabled.
- URL: preprod web app, or localhost with `REACT_APP_DISABLE_FCM` unset (set it only for socket-only tests).
- No `.env` files are part of this branch or this handover.

## Known gaps (carry to QA report)

1. No unit tests for `claimDualAlertBanner`, the `playOrderAlert` loop clamp, resume sync.
2. Socket banner sequential id needs the order in `OrderContext`; otherwise generic copy.
3. FCM banner text (backend-authored) may still show a DB id.
4. `craco.config.js` `allowedHosts: "all"` is dev only.
5. Pre-existing failing test: `__tests__/api/transforms/profileTransform.test.js` (3 tests, `roomGstSlabs`), not CR-568.
