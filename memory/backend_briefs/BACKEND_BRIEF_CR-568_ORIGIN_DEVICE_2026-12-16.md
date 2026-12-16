# BACKEND_BRIEF_CR-568_ORIGIN_DEVICE_2026-12-16

## Summary
- Issue: the POS web app muted the acting device with an 8 s timer plus a blanket fallback. That could silence a real YTC / aggregator alert for up to 8 s after the device acted, and could not handle cancel (backend sent `order_id` 0). The fix is to let the backend say which tab caused an alert.
- Classification: CONTRACT_ADDITION (additive, backward compatible)
- Frontend impact: the web app sends `X-Origin-Device` on every POS API call and mutes an alert only when `origin_device` equals its own id. Old backend (key absent) falls back to strict per-order matching.
- Priority/Risk: P1 / HIGH (CR-568)

## Files to sync (5)

| # | File | Change |
|---|---|---|
| 1 | `routes/api/v2/api.php` | Restore `POST` + `DELETE` `restaurant-settings/order-alert-tone` (were missing from the live file). Newer Razorpay routes untouched |
| 2 | `app/CentralLogics/helpers.php` | New `Helpers::resolveOriginDevice()` (reads `X-Origin-Device`, max 64 chars, `''` outside HTTP). `publishOrderAlertSocket` payload gains `origin_device`. `send_firebase_notification` captures the origin at dispatch and passes it to the job / sync fallback. `send_firebase_notification_now(..., $originDevice = null)` writes `origin_device` into FCM `data` (always present, `''` when none) |
| 3 | `app/Jobs/SendFirebaseNotificationJob.php` | Optional constructor arg `$originDevice = null`, forwarded to `send_firebase_notification_now`. Needed because the queue worker has no request / header |
| 4 | `app/Http/Controllers/Api/V2/Vendoremployee/OrderController.php` | `sendscilentNotification($restaurant_id, $status, $orderId = 0)`. Cancel caller passes `$order->id ?? 0`; socket `cancel_silent` publishes the real id (was `0`); silent cancel FCM now carries `orderid` when known. The silent endpoint caller stays `0` |
| 5 | `publish.js` (Node socket relay) | `/order-alert` forwards `origin_device` (string, max 64, `''` when absent). **Without this the relay drops the field** (it builds the payload from a whitelist), so the socket path would never mute |

All new parameters are optional and trailing; no other caller changes.

## Contract

Socket `order_alert_${rid}` payload:
```json
{ "type": "order-alert", "order_id": 101, "restaurant_id": 69, "alert_kind": "order_ready",
  "sound": "order_ready", "source": "ready_to_serve", "origin_device": "7b9c...-tab-uuid" }
```
FCM `data` gains `"origin_device": "<id or empty string>"`.

Rules: set from the request header when the alert is produced inside an authenticated POS HTTP request; empty for aggregator webhooks (UrbanPiper), scheduler and queue-originated alerts, so those always ring. The key is always present on a new backend (empty string if none); its absence tells the web app to use the legacy fallback.

## Deploy
1. Sync the 5 files. 2. `php artisan route:clear` (restored routes). 3. `php artisan queue:restart` (job signature changed; workers on the `firebase` queue). 4. Restart the Node relay (`publish.js`) process, e.g. via your process manager (pm2 restart).
Either order of backend / web deploy is safe.

## Verification
- `php -l` on the four PHP files: clean. `node --check publish.js`: clean.
- On a real device: A marks Ready; A's console shows `[playOrderAlert] suppressed — this device performed the action`; B rings. Log `order_alert_publish` shows `origin_device` non-empty; B's console `order-alert received` payload has `origin_device`.
- Aggregator order right after: rings on A (empty origin).
- Cancel from A: socket payload `order_id` is the real id (not 0).
- Old-backend check: remove the key (or test against an unsynced server): the web app logs nothing special and uses the strict per-order fallback.

## Frontend Workaround
Available: YES (legacy strict per-order fallback while the key is absent).

## Addendum 2026-12-16 (order edit alert) - 1 more backend file

| File | Change |
|---|---|
| `app/Http/Controllers/Api/V2/Vendoremployee/OrderController.php` (`updateOrderCommon`, ~L4098) | The "Items added to order" FCM (`item_added`) used to go only to employees whose role name equals the last edited item's station, and there was no socket alert. Now: (1) `Helpers::publishOrderAlertSocket($order->restaurant_id, $order->id, 'item_added', 'item_added', 'order_edit')` so every open POS tab hears it, (2) the FCM goes to all restaurant employees with a token (station filter removed). `origin_device` is echoed on both, so the editing tab is muted client-side |

Deploy: sync `OrderController.php` only (no route / queue change). `php -l` clean.
Verification: edit an order on device A; device B (any role) rings `item_added` once and shows one "Items added to order" banner; device A stays silent.
