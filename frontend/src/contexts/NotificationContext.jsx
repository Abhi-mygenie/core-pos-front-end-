// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// NotificationContext - Manages incoming notifications, sound playback, and toast display
import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { onForegroundMessage, requestFCMToken } from '../config/firebase';
import { registerDeviceToken } from '../api/services/deviceTokenService'; // BUG-749
import soundManager from '../utils/soundManager';
import fcmDiagLog from '../utils/fcmDiagLog';
import { mapConfirmOrderTone, mapAggregatorOrderTone } from '../utils/toneMapper'; // BUG-600
import { getRestaurantRef } from '../utils/restaurantRef';
import { enqueueYtcFcm } from '../utils/ytcFcmPending';
import SoundUnlockBanner from '../components/notifications/SoundUnlockBanner';
import { playOrderAlert } from '../utils/playOrderAlert';
import { isLocalActorAlert, wasAlertPlayed, originFromPayload } from '../utils/localAlertMute';
import {
  startScreenWakeLock,
  stopScreenWakeLock,
} from '../utils/screenWakeLock';

// Local socket-ringer spike: skip in-app FCM + red unlock banner (CRA restart required).
const DISABLE_FCM = process.env.REACT_APP_DISABLE_FCM === 'true';

// Socket order-alert dual-writes these — skip FCM audible when page is visible
// to avoid double ring. Includes ready/serve now that BE dual-writes them too.
const SOCKET_OWNED_ALERT_SOUNDS = new Set([
  'confirm_order',
  'forty_five_sec_buzzer',
  'five_sec_buzzer',
  'ten_sec_buzzer',
  'new_order',
  'swiggy_new_order',
  'order_ready',
  'attend_table',
  'item_added', // CR-568: order edit dual-write (socket + FCM)
  'silent',
]);

const ALERT_KIND_BANNER_COPY = {
  order_ready: { title: 'Ready to serve', body: 'An item is ready to be served' },
  attend_table: { title: 'Order served', body: 'An order has been served' },
  item_added: { title: 'Items added to order', body: 'New items were added to an order' }, // CR-568
  order_tone: { title: 'New order', body: 'Incoming order alert' },
  alert: { title: 'Order alert', body: 'Incoming order alert' },
};

// Dual-write (FCM + socket) banners: ready / serve / cancel.
// First path to claim wins for 8s; the other is suppressed.
const DUAL_ALERT_BANNER_CLAIM_MS = 8000;
const DUAL_ALERT_BANNER_KINDS = new Set(['order_ready', 'attend_table', 'cancel', 'item_added']);
const dualAlertBannerClaims = new Map();

const dualAlertBannerKey = (kind, orderId) => {
  const raw = orderId != null && orderId !== '' ? String(orderId) : '';
  const id = raw && raw !== '0' ? raw : '';
  return id ? `${kind}:${id}` : kind;
};

/** @returns {boolean} true if this path should show the dual-write banner */
const claimDualAlertBanner = (kind, orderId) => {
  if (!DUAL_ALERT_BANNER_KINDS.has(kind)) return true;
  const key = dualAlertBannerKey(kind, orderId);
  const now = Date.now();
  const prev = dualAlertBannerClaims.get(key);
  if (prev && now - prev < DUAL_ALERT_BANNER_CLAIM_MS) return false;
  dualAlertBannerClaims.set(key, now);
  for (const [k, at] of dualAlertBannerClaims) {
    if (now - at >= DUAL_ALERT_BANNER_CLAIM_MS) dualAlertBannerClaims.delete(k);
  }
  return true;
};

/** Map FCM sound / title+body → dual-write banner kind, or null. */
const dualAlertKindFromFcm = (resolvedSound, title = '', body = '') => {
  if (resolvedSound === 'order_ready') return 'order_ready';
  if (resolvedSound === 'attend_table' || resolvedSound === 'order_serve') return 'attend_table';
  if (resolvedSound === 'item_added') return 'item_added';
  const text = `${title} ${body}`;
  if (/cancel/i.test(text)) return 'cancel';
  if (/\bready\b/i.test(text)) return 'order_ready';
  if (/\bserved\b|\battend\b/i.test(text)) return 'attend_table';
  return null;
};

/** Map socket alertKind / sound / cancel source → dual-write banner kind, or null. */
const dualAlertKindFromSocket = ({ alertKind, sound, isCancelSilent }) => {
  if (isCancelSilent) return 'cancel';
  if (alertKind === 'order_ready' || sound === 'order_ready') return 'order_ready';
  if (alertKind === 'attend_table' || sound === 'attend_table' || sound === 'order_serve') return 'attend_table';
  if (alertKind === 'item_added' || sound === 'item_added') return 'item_added';
  return null;
};

const NotificationContext = createContext(null);

// Infer sound from notification title/body when no explicit sound key
const inferSoundFromContent = (title = '', body = '') => {
  const text = `${title} ${body}`.toLowerCase();
  if (text.includes('new order')) return 'new_order';
  if (text.includes('swiggy')) return 'swiggy_new_order';
  // Do not treat "confirmed" / bare "confirm" as YTC — that reopened ScanOrderPopOut after Accept.
  if (/\byet\s*to\s*confirm\b|\bto confirm\b|confirm[_\s-]?order/.test(text)) return 'confirm_order';
  if (text.includes('accepted') || text.includes('confirmed')) return 'order_accepted';
  if (text.includes('rejected') || text.includes('cancelled')) return 'order_rejected';
  if (text.includes('ready')) return 'order_ready';
  if (text.includes('served') || text.includes('attend')) return 'attend_table';
  if (text.includes('bill') || text.includes('payment') || text.includes('settle')) return 'settle_bill';
  if (text.includes('item') && text.includes('added')) return 'item_added';
  return 'new_order'; // default fallback
};

// POS2-007 Phase 1 — detect whether a notification is a confirm-order /
// Yet-to-Confirm event. We're conservative: we trigger the override only for
// notifications that look unambiguously confirm-order. Aggregator / new-order
// / settle-bill / etc. notifications keep their existing FCM/inference path.
//
// Detection priority (any one match → confirm-order):
//   1. data.type === 'confirm_order' / 'confirmOrder' / 'yet_to_confirm' / 'ytc'
//   2. data.notification_type matches the same set
//   3. resolvedSound === 'confirm_order' (i.e. either FCM stamped a confirm-order
//      sound key, or content-inference matched 'confirm' in title/body)
//
// Owner directive 2026-05-09: override applies ONLY to confirm-order; do NOT
// touch any other notification type.
const CONFIRM_ORDER_TYPES = new Set([
  'confirm_order', 'confirmorder', 'yet_to_confirm', 'yettoconfirm', 'ytc',
]);

const isConfirmOrderNotification = (data, resolvedSound) => {
  const type = (data?.type || '').toString().toLowerCase().replace(/[\s-]+/g, '_');
  const notifType = (data?.notification_type || '').toString().toLowerCase().replace(/[\s-]+/g, '_');
  if (CONFIRM_ORDER_TYPES.has(type) || CONFIRM_ORDER_TYPES.has(notifType)) return true;
  if (resolvedSound === 'confirm_order') return true;
  return false;
};

// BUG-600 — detect aggregator order notifications.
// Checks aggregator-specific fields that POS orders never carry.
// Must run BEFORE isConfirmOrderNotification to prevent aggregator orders
// from being caught by the confirm-order override.
const AGGREGATOR_INDICATORS = ['aggregator', 'aggrigator', 'swiggy', 'zomato', 'urbanpiper'];

const isAggregatorOrderNotification = (data, resolvedSound) => {
  const type = (data?.type || '').toString().toLowerCase();
  const notifType = (data?.notification_type || '').toString().toLowerCase();
  const platform = (data?.order_plateform || data?.order_platform || data?.platform || '').toString().toLowerCase();
  const source = (data?.source || '').toString().toLowerCase();
  if (AGGREGATOR_INDICATORS.some(k => type.includes(k) || notifType.includes(k) || platform.includes(k) || source.includes(k))) return true;
  if (resolvedSound === 'swiggy_new_order') return true;
  return false;
};

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  // Preference only (Silent vs want sound) — does NOT mean browser autoplay is unlocked.
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try { return localStorage.getItem('mygenie_sound_enabled') !== 'false'; }
    catch { return true; }
  });
  // CR-440: FCM notification banner kill switch — per-device localStorage, default ON
  // DISABLE_FCM forces banners off for socket-ringer local test.
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    if (DISABLE_FCM) return false;
    try { return localStorage.getItem('mygenie_notifications_enabled') !== 'false'; }
    catch { return true; }
  });
  const foregroundUnsubRef = useRef(null);
  const processNotificationRef = useRef(null);
  // BUG-034 (Apr-2026): dedupe guard — stores the last-processed notification key
  // (messageId or title+body fingerprint) with a timestamp so the same notification
  // arriving from both the foreground listener AND the service-worker forwarder
  // within a short window only plays sound once.
  const lastNotifKeyRef = useRef(null);
  const lastNotifTimeRef = useRef(0);
  const [swUpdatePending, setSwUpdatePending] = useState(false); // BUG-597: true when a new SW version is waiting to activate
  const regRef = useRef(null); // BUG-621: stores SW registration so triggerSwUpdate can postMessage to reg.waiting
  // 2-second window: same key arriving within 2 s is treated as duplicate
  const DEDUP_WINDOW_MS = 2000;

  // BUG-747: autoplay-unlock state powering the sidebar "Tap to enable" Ringer
  const [audioUnlocked, setAudioUnlocked] = useState(() => soundManager.getState().isUnlocked);
  const [audioBlockedAt, setAudioBlockedAt] = useState(0);
  const audioUnlockedRef = useRef(audioUnlocked);
  audioUnlockedRef.current = audioUnlocked;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const notificationsEnabledRef = useRef(notificationsEnabled);
  notificationsEnabledRef.current = notificationsEnabled;
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });
  const pendingHiddenAlertRef = useRef(null); // FCM/SW payload received while page hidden

  // =========================================================================
  // PROCESS NOTIFICATION — play sound + show toast + add to list
  // =========================================================================
  const processNotification = useCallback((payload) => {
    console.log('[Notification] ====== INCOMING NOTIFICATION ======');
    console.log('[Notification] Full payload:', JSON.stringify(payload, null, 2));
    console.log('[Notification] payload.notification:', payload.notification);
    console.log('[Notification] payload.data:', payload.data);
    
    // Merge data from both payload.notification and payload.data
    const notif = payload.notification || {};
    const data = payload.data || {};
    const title = data.title || notif.title || 'Notification';
    const body = data.body || notif.body || '';

    // Diagnostics: record every inbound notification (source + order) before any
    // dedup/mute gating, so the panel can prove whether an order's payload arrived.
    const diagSource = payload.__source || 'simulate';
    const diagOrderId = String(data.orderid || data.order_id || data.orderId || '');
    // CR-568: acting tab id echoed by the backend; undefined = key absent (old backend -> legacy fallback).
    const diagOrigin = originFromPayload(data);
    // BE FCM uses `orderid`; keep underscore/camel aliases for older payloads.
    try { fcmDiagLog.add('received', { source: diagSource, order_id: diagOrderId, type: data.type || data.notification_type || '', title, body }); } catch { /* ignore */ }

    // BUG-034 (Apr-2026): deduplicate notifications that arrive via both the
    // foreground FCM listener and the service-worker forwarder within the same
    // short window. Use message_id (FCM canonical) → order_id → title+body
    // fingerprint as the identity key.
    const notifKey = data.message_id || payload.messageId || data.order_id || `${title}:${body}`;
    const now = Date.now();
    if (notifKey && notifKey === lastNotifKeyRef.current && (now - lastNotifTimeRef.current) < DEDUP_WINDOW_MS) {
      console.log('[Notification] Duplicate suppressed (key:', notifKey, ', elapsed:', now - lastNotifTimeRef.current, 'ms)');
      try { fcmDiagLog.add('suppressed_dedup', { source: diagSource, order_id: diagOrderId, key: String(notifKey) }); } catch { /* ignore */ }
      return;
    }
    lastNotifKeyRef.current = notifKey;
    lastNotifTimeRef.current = now;

    // Determine sound: explicit key > inferred from content
    // Strip .wav/.mp3 if BE/channel stamps filename instead of key.
    const rawSoundKey = data.sound || data.notification_sound || '';
    const soundKey = typeof rawSoundKey === 'string'
      ? rawSoundKey.replace(/\.(wav|mp3|ogg)$/i, '')
      : rawSoundKey;
    let resolvedSound = soundKey || inferSoundFromContent(title, body);

    // BUG-600 — Aggregator order tone override.
    // Runs BEFORE confirm-order check so aggregator orders don't get caught
    // by isConfirmOrderNotification. Reads aggregatorOrderTone from profile.
    // Same override pattern as POS2-007 (confirm-order).
    if (isAggregatorOrderNotification(data, resolvedSound)) {
      const restaurant = getRestaurantRef();
      const profileTone = restaurant?.settings?.aggregatorOrderTone;
      if (profileTone !== undefined) {
        const overriddenSound = mapAggregatorOrderTone(profileTone);
        if (overriddenSound !== resolvedSound) {
          console.log('[Notification] BUG-600 aggregator tone override:',
            'profile=', profileTone, '| from=', resolvedSound, '→ to=', overriddenSound);
        }
        resolvedSound = overriddenSound;
      }
    }

    // POS2-007 Phase 1 — confirm-order tone override.
    // Only activates when the notification is unambiguously a confirm-order /
    // Yet-to-Confirm event (see isConfirmOrderNotification above). Reads the
    // per-restaurant `confirm_order_tone` profile setting via the
    // RestaurantContext bridge (utils/restaurantRef.js) and re-maps the
    // sound key. Sidebar Silent Mode continues to win — soundManager.play
    // early-returns when soundEnabled is false, regardless of any override.
    //
    // Mapping (utils/toneMapper.js):
    //   silent  → 'silent'
    //   default → 'confirm_order'
    //   buzzer  → 'five_sec_buzzer'
    //   missing/null/unknown → 'confirm_order'
    //
    // Phase 2 (POS2-008) plan: backend takes ownership; this block + the
    // toneMapper utility + the restaurantRef bridge are deleted together.
    if (isConfirmOrderNotification(data, resolvedSound)) {
      const restaurant = getRestaurantRef();
      const profileTone = restaurant?.settings?.confirmOrderTone;
      if (profileTone !== undefined) {
        const overriddenSound = mapConfirmOrderTone(profileTone);
        if (overriddenSound !== resolvedSound) {
          console.log('[Notification] POS2-007 confirm-order tone override:',
            'profile=', profileTone, '| from=', resolvedSound, '→ to=', overriddenSound);
          resolvedSound = overriddenSound;
        }
      }
    }

    // After reload, FCM can arrive before/without scan-new-order landing in
    // OrderContext — ask Dashboard to hydrate so ScanOrderPopOut can open.
    // Match yet-to-confirm / confirm_order only — NOT bare "confirm"/"confirmed"
    // (Accept ACKs were re-opening ScanOrderPopOut for an instant).
    const ytcText = `${title || ''} ${body || ''}`;
    const looksLikeYtcConfirm =
      isConfirmOrderNotification(data, resolvedSound) ||
      /\byet\s*to\s*confirm\b|\bto confirm\b|confirm[_\s-]?order/i.test(ytcText);
    if (diagOrderId && looksLikeYtcConfirm) {
      const queuedId = enqueueYtcFcm(diagOrderId);
      try {
        window.dispatchEvent(new CustomEvent('mygenie:ytc-fcm', { detail: { orderId: queuedId || diagOrderId } }));
      } catch { /* ignore */ }
    }

    // BE served ringtone is order_serve; FE wav catalog uses attend_table.
    if (resolvedSound === 'order_serve') {
      console.log('[Notification] Alias order_serve → attend_table');
      resolvedSound = 'attend_table';
    }

    console.log('[Notification] Extracted - title:', title, '| body:', body);
    console.log('[Notification] Sound - from payload:', soundKey, '| resolved:', resolvedSound);

    // Socket order-alert owns new-order / YTC / aggregator tones while visible
    // (avoid double ring). Ready/served and other FCM-only keys still play.
    // When hidden, play all via FCM fallback (socket HTMLAudio may be frozen).
    // silent still stops current audio. Unlock banner if locked so staff can enable for socket.
    if (resolvedSound) {
      const pageHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      const socketOwns = SOCKET_OWNED_ALERT_SOUNDS.has(resolvedSound);
      if (resolvedSound === 'silent') {
        soundManager.play('silent');
      } else if (!audioUnlockedRef.current) {
        console.log('[Notification] FCM sound skipped; Tap to enable:', resolvedSound);
        setAudioBlockedAt(Date.now());
        try { fcmDiagLog.add('suppressed_needs_unlock', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
      } else if (!soundEnabledRef.current) {
        console.log('[Notification] FCM sound skipped — Silent Mode:', resolvedSound);
        try { fcmDiagLog.add('suppressed_sound_off', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
      } else if (isLocalActorAlert({ orderId: diagOrderId, sound: resolvedSound, originDevice: diagOrigin })) {
        console.log('[Notification] FCM sound skipped — this device performed the action:', resolvedSound);
        try { fcmDiagLog.add('fcm_sound_skipped_local_actor', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
      } else if (wasAlertPlayed({ orderId: diagOrderId, sound: resolvedSound })) {
        console.log('[Notification] FCM sound skipped — socket already played:', resolvedSound);
        try { fcmDiagLog.add('fcm_sound_skipped_already_played', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
      } else if (pageHidden) {
        console.log('[Notification] FCM sound via playOrderAlert — page hidden:', resolvedSound);
        try { fcmDiagLog.add('fcm_sound_hidden_fallback', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
        pendingHiddenAlertRef.current = {
          sound: resolvedSound,
          orderId: diagOrderId,
          at: Date.now(),
        };
        playOrderAlert({
          sound: resolvedSound,
          orderId: diagOrderId,
          source: 'fcm-hidden',
          originDevice: diagOrigin,
        });
      } else {
        console.log('[Notification] FCM sound via playOrderAlert fallback:', resolvedSound, socketOwns ? '(socket-owned, socket did not play)' : '');
        try { fcmDiagLog.add('fcm_sound_played', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
        playOrderAlert({
          sound: resolvedSound,
          orderId: diagOrderId,
          source: socketOwns ? 'fcm-socket-fallback' : 'fcm',
          originDevice: diagOrigin,
        });
      }
    }

    // Silent: stop-only, no banner — except Order Cancelled (banner only, no ring).
    const isCancelBanner = /cancel/i.test(`${title} ${body}`);
    if (resolvedSound === 'silent' && !isCancelBanner) return;

    // Acting device: no sound and no orange banner for the action just performed here.
    if (isLocalActorAlert({ orderId: diagOrderId, sound: resolvedSound, originDevice: diagOrigin })) {
      try { fcmDiagLog.add('banner_suppressed_local_actor', { source: diagSource, order_id: diagOrderId, sound: resolvedSound }); } catch { /* ignore */ }
      return;
    }

    // CR-440: banner kill switch — sound already played above; skip banner entry when disabled on this device
    // DISABLE_FCM also suppresses banner feed for socket-only local test.
    if (DISABLE_FCM || !notificationsEnabled) {
      try { fcmDiagLog.add('banner_suppressed_kill_switch', { source: diagSource, order_id: diagOrderId }); } catch { /* ignore */ }
      return;
    }

    // Dual-write ready/serve/cancel: FCM + socket both fire — show one banner only.
    const dualKind = dualAlertKindFromFcm(resolvedSound, title, body)
      || (isCancelBanner ? 'cancel' : null);
    if (dualKind && !claimDualAlertBanner(dualKind, diagOrderId)) {
      try { fcmDiagLog.add('banner_suppressed_dual_dedupe', { source: diagSource, order_id: diagOrderId, kind: dualKind }); } catch { /* ignore */ }
      return;
    }

    const notification = {
      id: Date.now().toString(),
      title,
      body,
      type: data.type || data.notification_type || '',
      sound: resolvedSound,
      orderId: data.orderid || data.order_id || data.orderId || '',
      tableId: data.table_id || data.tableId || '',
      channel: data.channel || data.order_type || '',
      timestamp: new Date(),
      read: false,
    };

    setNotifications((prev) => [notification, ...prev].slice(0, 50));
    try { fcmDiagLog.add('banner_shown', { source: diagSource, order_id: diagOrderId, type: notification.type }); } catch { /* ignore */ }
  }, [DEDUP_WINDOW_MS, notificationsEnabled]); // CR-440: notificationsEnabled read inside callback

  // Keep ref in sync
  processNotificationRef.current = processNotification;

  // =========================================================================
  // INITIALIZE ON AUTH — token register THEN foreground FCM listener
  // =========================================================================
  // BUG-749 / reload fix: do NOT gate on initializedRef. StrictMode double-mount
  // used to set initializedRef=true, cancel the first async onForegroundMessage,
  // then skip remount — leaving no listener after reload. Fresh login worked
  // because isAuthenticated flipped false→true after the StrictMode pass.
  // Order matches login: getToken → POST /device-token → onForegroundMessage.
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    soundManager.preload();

    if (DISABLE_FCM) {
      console.log('[Notification] REACT_APP_DISABLE_FCM=true — skipping FCM token + foreground/SW listeners');
      return undefined;
    }

    let cancelled = false;

    const syncPermission = () => {
      if (typeof Notification === 'undefined') {
        setNotificationPermission('unsupported');
        return 'unsupported';
      }
      setNotificationPermission(Notification.permission);
      return Notification.permission;
    };

    (async () => {
      const perm = syncPermission();
      console.log('[Notification] FCM permission at login:', perm);
      // 1) Re-register live FCM token (BUG-749). Skip if permission not granted.
      if (perm === 'granted') {
        try {
          const r = await requestFCMToken();
          const token = r?.token || null;
          if (!cancelled && token) {
            const res = await registerDeviceToken(token);
            if (!cancelled) {
              console.log('[BUG-749] device-token registered', {
                status: res?.status,
                storedPreview: res?.fcm_token ? `${String(res.fcm_token).slice(0, 12)}…` : null,
              });
              try { fcmDiagLog.add('fcm_token_registered', { ok: true }); } catch { /* ignore */ }
            }
          } else if (!cancelled) {
            console.warn('[Notification] FCM token missing after permission granted');
          }
        } catch (err) {
          if (!cancelled) console.warn('[BUG-749] device-token register failed:', err?.message || err);
        }
      } else {
        console.warn('[Notification] FCM token not registered — permission is', perm);
        try { fcmDiagLog.add('fcm_permission_missing', { permission: perm }); } catch { /* ignore */ }
      }

      if (cancelled) return;

      // 2) Attach foreground listener after token path (CR-562 readiness still applies inside)
      try {
        const unsub = await onForegroundMessage((payload) => {
          console.log('[Notification] Foreground message:', payload);
          processNotificationRef.current?.({ ...payload, __source: 'foreground' });
        });
        if (cancelled) {
          unsub?.();
          return;
        }
        foregroundUnsubRef.current = unsub;
        console.log('[Notification] Foreground FCM listener attached');
      } catch (err) {
        if (!cancelled) console.warn('[Notification] foreground subscribe failed:', err?.message);
      }
    })();

    // Background messages forwarded by service worker
    const handleSWMessage = (event) => {
      if (event.data?.type === 'BACKGROUND_NOTIFICATION') {
        console.log('[Notification] SW forwarded message:', event.data.payload);
        processNotificationRef.current?.({ data: event.data.payload, __source: 'sw' });
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSWMessage);

    return () => {
      cancelled = true;
      if (foregroundUnsubRef.current) {
        foregroundUnsubRef.current();
        foregroundUnsubRef.current = null;
      }
      navigator.serviceWorker?.removeEventListener('message', handleSWMessage);
    };
  }, [isAuthenticated]);

  // BUG-661: SW update detection — NOT gated by auth (OD-661); reload only after user-triggered skipWaiting (hadController guard)
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return undefined;
    const hadController = !!sw.controller; // BUG-661: first-time install claim must not reload the page
    const markIfWaiting = (reg) => { regRef.current = reg; if (reg.waiting) setSwUpdatePending(true); };
    const onVisible = () => { if (document.visibilityState === 'visible') sw.ready.then(markIfWaiting); };
    const onControllerChange = () => { if (hadController) window.location.reload(); }; // BUG-661: hadController guard
    sw.ready.then((reg) => {
      markIfWaiting(reg);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && reg.waiting) setSwUpdatePending(true); });
      });
    });
    sw.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      sw.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Sidebar / banner / piggyback: unlock() = muted play + audible probe.
  // Only flip UI unlocked after audible autoplay is actually allowed.
  const unlockAudioNow = useCallback(async () => {
    const ok = await soundManager.unlock();
    if (ok) { setAudioUnlocked(true); setAudioBlockedAt(0); }
    return ok;
  }, []);

  const requestNotificationAccess = useCallback(async () => {
    if (DISABLE_FCM) return false;
    try {
      const r = await requestFCMToken();
      const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
      setNotificationPermission(perm);
      const token = r?.token || null;
      if (token) {
        const res = await registerDeviceToken(token);
        console.log('[BUG-749] device-token registered after Allow', {
          status: res?.status,
          storedPreview: res?.fcm_token ? `${String(res.fcm_token).slice(0, 12)}…` : null,
        });
        try { fcmDiagLog.add('fcm_token_registered', { ok: true, after: 'allow' }); } catch { /* ignore */ }
        return true;
      }
      console.warn('[Notification] Allow notifications did not yield a token', r);
      return false;
    } catch (err) {
      console.warn('[Notification] Allow notifications failed:', err?.message || err);
      return false;
    }
  }, []);

  // Sidebar Ringer attention state: lock on boot when autoplay is not unlocked;
  // re-lock when a play is blocked. Do not claim unlocked without a successful unlock().
  useEffect(() => {
    if (!soundManager.getState().isUnlocked) {
      setAudioUnlocked(false);
      setAudioBlockedAt(Date.now());
    }
    soundManager.setBlockedHandler(() => { setAudioUnlocked(false); setAudioBlockedAt(Date.now()); });
    return () => { soundManager.setBlockedHandler(null); };
  }, []);

  // Boot audible probe (WhatsApp-after-grant): if Chrome already allows Sound for
  // this origin, unmuted play works with no gesture — mark Ringer On after refresh.
  useEffect(() => {
    if (!isAuthenticated || !soundEnabled) return undefined;
    let cancelled = false;
    (async () => {
      const ok = await soundManager.probeAudibleAutoplay();
      if (cancelled) return;
      if (ok) {
        setAudioUnlocked(true);
        setAudioBlockedAt(0);
        console.log('[Notification] Boot audible autoplay probe OK — ringer unlocked without gesture');
      } else {
        console.log('[Notification] Boot audible autoplay probe blocked — need gesture / Allow Sound');
      }
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, soundEnabled]);

  // WhatsApp-style piggyback: first real gesture unlocks for the tab session.
  // pointerdown/keydown only — pointermove does NOT count as user activation.
  // Skip while Silent Mode so we don't fight "Keep it silent".
  useEffect(() => {
    if (!isAuthenticated || !soundEnabled || audioUnlocked) return undefined;

    let cancelled = false;
    const onGesture = async () => {
      if (cancelled || audioUnlockedRef.current || !soundEnabledRef.current) return;
      const ok = await unlockAudioNow();
      if (ok) {
        console.log('[Notification] Piggyback unlock succeeded (pointerdown/keydown)');
      }
    };

    window.addEventListener('pointerdown', onGesture, { capture: true });
    window.addEventListener('keydown', onGesture, { capture: true });
    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', onGesture, { capture: true });
      window.removeEventListener('keydown', onGesture, { capture: true });
    };
  }, [isAuthenticated, soundEnabled, audioUnlocked, unlockAudioNow]);

  // Screen Wake Lock: keep POS awake while logged in so Android screen-off
  // does not freeze the socket ringer. Preference default ON (device-local).
  useEffect(() => {
    if (!isAuthenticated) {
      stopScreenWakeLock();
      return undefined;
    }
    startScreenWakeLock();
    return () => { stopScreenWakeLock(); };
  }, [isAuthenticated]);

  // Also request wake lock after successful audio unlock (user gesture path).
  useEffect(() => {
    if (isAuthenticated && audioUnlocked) {
      startScreenWakeLock();
    }
  }, [isAuthenticated, audioUnlocked]);

  // On unlock / tab visible: reacquire wake lock and replay a hidden FCM once.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      startScreenWakeLock();
      const pending = pendingHiddenAlertRef.current;
      pendingHiddenAlertRef.current = null;
      if (!pending || !pending.sound || pending.sound === 'silent') return;
      if (Date.now() - pending.at > 120000) return;
      console.log('[Notification] Replay hidden FCM after unlock:', pending.sound, pending.orderId);
      try { fcmDiagLog.add('fcm_replay_on_visible', { sound: pending.sound, order_id: pending.orderId }); } catch { /* ignore */ }
      playOrderAlert({
        sound: pending.sound,
        orderId: pending.orderId,
        source: 'fcm-unlock-replay',
        originDevice: '', // CR-568: already passed the acting-device check when it was queued
      });
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [isAuthenticated]);

  // Reset on logout
  useEffect(() => {
    if (!isAuthenticated) {
      soundManager.stop(); soundManager.clearMutes(); // BUG-453: fresh mute state on next login
      setNotifications([]);
      stopScreenWakeLock();
    }
  }, [isAuthenticated]);

  // Sync sound enabled state + persist preference (not unlock state)
  useEffect(() => {
    soundManager.setEnabled(soundEnabled);
    try { localStorage.setItem('mygenie_sound_enabled', String(soundEnabled)); }
    catch { /* localStorage unavailable */ }
  }, [soundEnabled]);

  // CR-440: sync notification banner preference to localStorage immediately on toggle
  useEffect(() => {
    try { localStorage.setItem('mygenie_notifications_enabled', String(notificationsEnabled)); }
    catch { /* localStorage unavailable */ }
  }, [notificationsEnabled]);

  // Socket order-alert → top banner when CR-440 toggle is ON (FCM is not required).
  useEffect(() => {
    const onSocketBanner = (event) => {
      const detail = event?.detail || {};
      const sound = detail.sound;
      const source = String(detail.source || '');
      const isCancelSilent = source === 'cancel_silent' || /cancel/i.test(source);
      // Silent socket alerts skip banner except cancel (banner only).
      if (!sound || (sound === 'silent' && !isCancelSilent)) return;
      const orderId = detail.orderId != null && detail.orderId !== ''
        ? String(detail.orderId)
        : '';
      if (isLocalActorAlert({ orderId, sound: sound === 'silent' && isCancelSilent ? 'silent' : sound, originDevice: detail.originDevice })) {
        try {
          fcmDiagLog.add('socket_banner_suppressed_local_actor', {
            order_id: orderId,
            sound,
          });
        } catch { /* ignore */ }
        return;
      }
      // CR-440 only — socket banners must work even when REACT_APP_DISABLE_FCM skips FCM listeners.
      if (!notificationsEnabledRef.current) {
        try {
          fcmDiagLog.add('socket_banner_suppressed', {
            order_id: orderId,
            sound,
          });
        } catch { /* ignore */ }
        return;
      }

      const kind = detail.alertKind || '';
      const copy = isCancelSilent
        ? { title: 'Order Cancelled', body: 'An order has been cancelled. Please check the order details.' }
        : (ALERT_KIND_BANNER_COPY[kind]
          || (sound === 'order_ready'
            ? ALERT_KIND_BANNER_COPY.order_ready
            : sound === 'attend_table'
              ? ALERT_KIND_BANNER_COPY.attend_table
              : { title: 'Order alert', body: sound }));

      const usableOrderId = orderId && orderId !== '0' ? orderId : '';
      // Restaurant sequential id (restaurant_order_id) — never show DB order id in banner text.
      const sequential = detail.orderNumber != null && String(detail.orderNumber).trim() !== ''
        ? String(detail.orderNumber).trim()
        : '';

      // Dual-write ready/serve/cancel: socket + FCM both fire — show one banner only.
      const dualKind = dualAlertKindFromSocket({ alertKind: kind, sound, isCancelSilent });
      if (dualKind && !claimDualAlertBanner(dualKind, usableOrderId || orderId)) {
        try {
          fcmDiagLog.add('socket_banner_suppressed_dual_dedupe', {
            order_id: orderId,
            sound,
            kind: dualKind,
          });
        } catch { /* ignore */ }
        return;
      }

      const notification = {
        id: `socket-${Date.now()}`,
        title: copy.title,
        body: isCancelSilent
          ? copy.body
          : (sequential ? `Order #${sequential}` : copy.body),
        type: kind || (isCancelSilent ? 'order_cancelled' : 'order_alert'),
        sound,
        orderId: usableOrderId,
        tableId: '',
        channel: '',
        timestamp: new Date(),
        read: false,
      };
      setNotifications((prev) => [notification, ...prev].slice(0, 50));
      try {
        fcmDiagLog.add('socket_banner_shown', {
          order_id: orderId,
          sound,
          alert_kind: kind,
        });
      } catch { /* ignore */ }
    };

    window.addEventListener('mygenie:order-alert-banner', onSocketBanner);
    return () => window.removeEventListener('mygenie:order-alert-banner', onSocketBanner);
  }, []);

  // =========================================================================
  // PUBLIC METHODS
  // =========================================================================
  const dismissNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const markRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const triggerSwUpdate = useCallback(() => {
    // BUG-621: signal the waiting SW to skipWaiting → triggers controllerchange → reload
    if (regRef.current?.waiting) {
      regRef.current.waiting.postMessage({ action: 'skipWaiting' });
    }
  }, []); // regRef is a ref — reads .current at call time, no deps needed

  // =========================================================================
  // CONTEXT VALUE
  // =========================================================================
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    soundEnabled,
    setSoundEnabled,
    notificationsEnabled,       // CR-440
    setNotificationsEnabled,    // CR-440
    dismissNotification,
    clearAll,
    markRead,
    simulateNotification: processNotification,
    swUpdatePending,            // BUG-597
    triggerSwUpdate,            // BUG-621
    audioUnlocked,              // BUG-747
    audioBlockedAt,             // BUG-747
    unlockAudioNow,             // BUG-747
    notificationPermission,
    requestNotificationAccess,
  }), [
    notifications,
    unreadCount,
    soundEnabled,
    setSoundEnabled,
    notificationsEnabled,
    setNotificationsEnabled,
    dismissNotification,
    clearAll,
    markRead,
    processNotification,
    swUpdatePending,            // BUG-597
    triggerSwUpdate,            // BUG-621
    audioUnlocked,              // BUG-747
    audioBlockedAt,             // BUG-747
    unlockAudioNow,             // BUG-747
    notificationPermission,
    requestNotificationAccess,
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {/* Unlock banner is not FCM — keep as fallback when socket alert hits while locked */}
      <SoundUnlockBanner />
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};

export default NotificationContext;
