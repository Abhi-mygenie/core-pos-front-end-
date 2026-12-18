// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Acting-device mute: the POS tab that just placed / ready / served / cancelled must not ring
// or show the matching banner for that action. Other devices have no stamp.
//
// PRIMARY (origin tag): the backend echoes the acting tab's X-Origin-Device as `origin_device` on
// both the order_alert socket payload and the FCM data. A tab mutes an alert only when that value
// equals its own id. Empty origin (aggregator webhook, scheduler) always rings. No timers.
//
// LEGACY FALLBACK (only when the payload has no `origin_device` key = old backend): strict
// per-order stamps. No blanket window: an alert is muted only for the same order id, with two
// narrow id-less cases (Place while its request is still pending, Cancel which the old backend
// publishes with order_id 0).
import { getOriginDevice } from './originDevice';

const WINDOW_MS = 8000;          // stamp with a known order id (legacy fallback)
const PENDING_MS = 3000;         // id-less stamp (Place in flight / Cancel with order_id 0)
let stamps = [];
const played = [];

const now = () => Date.now();

const prune = (list) => {
  const t = now();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (t - list[i].at > WINDOW_MS) list.splice(i, 1);
  }
};

const normalizeId = (orderId) => {
  const raw = orderId != null && orderId !== '' ? String(orderId) : '';
  // BE cancel_silent (old backend) publishes order_id 0 — treat as unknown id.
  return raw && raw !== '0' ? raw : '';
};

const actionFromUrl = (url = '', payloadStatus = '') => {
  const u = String(url).toLowerCase();
  const status = String(payloadStatus || '').toLowerCase();
  if (u.includes('place-order') || u.includes('update-place-order')) return 'place';
  if (u.includes('confirm-order')) return 'confirm';
  if (u.includes('food-status-update') || u.includes('order-status-update')) {
    if (status === 'ready') return 'ready';
    if (status === 'serve' || status === 'served') return 'serve';
    if (status === 'cancel' || status === 'cancelled') return 'cancel';
    return 'status';
  }
  if (u.includes('cancel-food-item') || u.includes('delivery-order-cancel')) return 'cancel';
  return '';
};

const soundMatchesAction = (sound, action) => {
  const s = String(sound || '').toLowerCase();
  // Place: the POS-created order's own tone only. Never aggregator / YTC tones
  // (swiggy_new_order, order_tone, aggregator_tone, confirm_order).
  if (action === 'place') return s === 'new_order';
  if (action === 'ready') return s === 'order_ready' || s.includes('ready');
  if (action === 'serve') return s === 'attend_table' || s === 'order_serve' || s.includes('serve') || s.includes('attend');
  if (action === 'confirm') return s === 'confirm_order' || s === 'silent';
  // Cancel FCM uses silent + "Order Cancelled"; inference may use order_rejected.
  if (action === 'cancel') {
    return s === 'silent' || s === 'order_rejected' || s.includes('cancel') || s.includes('reject');
  }
  return false;
};

const parseBodyFields = (body) => {
  let status = '';
  let orderId = null;
  try {
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      const raw = body.get('data');
      if (typeof raw === 'string' && raw) {
        const parsed = JSON.parse(raw);
        status = parsed.order_status || parsed.status || '';
        orderId = parsed.order_id || parsed.orderId || null;
      }
      return { status, orderId };
    }
    if (body && typeof body === 'object') {
      status = body.order_status || body.status || '';
      orderId = body.order_id || body.orderId || null;
      return { status, orderId };
    }
    if (typeof body === 'string') {
      const parsed = JSON.parse(body);
      status = parsed.order_status || parsed.status || '';
      orderId = parsed.order_id || parsed.orderId || null;
    }
  } catch { /* ignore */ }
  return { status, orderId };
};

const orderIdFromResponse = (data) => {
  if (!data || typeof data !== 'object') return null;
  return data.order_id || data.orderId || data.id
    || data.order?.id || data.data?.order_id || data.data?.id || null;
};

/** Legacy fallback stamp. Returns the stamp so the response/error handler can resolve/cancel it. */
export function stampLocalAction({ orderId = null, action = '', url = '', status = '', pending = false } = {}) {
  const resolved = action || actionFromUrl(url, status);
  if (!resolved) return null;
  prune(stamps);
  const stamp = {
    orderId: normalizeId(orderId),
    action: resolved,
    at: now(),
    pending: !!pending,
  };
  stamps.push(stamp);
  return stamp;
}

/** Request interceptor: stamp as pending until the response says which order it was. */
export function beginStampFromApi(config = {}) {
  const url = `${config.baseURL || ''}${config.url || ''}`;
  const fromBody = parseBodyFields(config.data);
  return stampLocalAction({ orderId: fromBody.orderId, url, status: fromBody.status, pending: true });
}

/** Response interceptor: attach the real order id; stamp becomes strictly per order. */
export function resolveStamp(stamp, data = null) {
  if (!stamp) return;
  if (!stamp.orderId) stamp.orderId = normalizeId(orderIdFromResponse(data));
  stamp.pending = false;
  stamp.at = now();
}

/** Error interceptor: a failed request produced no alert, so it must not mute anything. */
export function cancelStamp(stamp) {
  if (!stamp) return;
  stamps = stamps.filter((s) => s !== stamp);
}

const isLocalActorLegacy = ({ orderId, sound }) => {
  prune(stamps);
  const id = normalizeId(orderId);
  const t = now();
  return stamps.some((stamp) => {
    if (!soundMatchesAction(sound, stamp.action)) return false;
    if (id) {
      if (stamp.orderId) return stamp.orderId === id; // strict per order
      // Place still in flight (alert can beat the HTTP response): only its own exact tone, 3 s max.
      return stamp.action === 'place' && stamp.pending && t - stamp.at <= PENDING_MS;
    }
    // Alert without an order id: only the old-backend cancel (order_id 0), 3 s max.
    return stamp.action === 'cancel' && t - stamp.at <= PENDING_MS;
  });
};

/**
 * True when this tab caused the alert.
 * originDevice: value of `origin_device` from the payload; undefined/null = key absent (old backend).
 */
export function isLocalActorAlert({ orderId = null, sound = '', originDevice } = {}) {
  if (originDevice !== undefined && originDevice !== null) {
    const origin = String(originDevice);
    return origin !== '' && origin === getOriginDevice();
  }
  return isLocalActorLegacy({ orderId, sound });
}

/** Read `origin_device` from a payload; undefined when the key is absent (old backend). */
export function originFromPayload(payload) {
  if (!payload || typeof payload !== 'object') return undefined;
  if (!Object.prototype.hasOwnProperty.call(payload, 'origin_device')) return undefined;
  return payload.origin_device == null ? '' : String(payload.origin_device);
}

export function markAlertPlayed({ orderId = null, sound = '' } = {}) {
  prune(played);
  played.push({
    orderId: orderId != null && orderId !== '' ? String(orderId) : '',
    sound: String(sound || ''),
    at: now(),
  });
}

/** Same order + same sound already played (Ready must not block Serve). */
export function wasAlertPlayed({ orderId = null, sound = '' } = {}) {
  prune(played);
  const id = orderId != null && orderId !== '' ? String(orderId) : '';
  const s = String(sound || '');
  if (!s) return false;
  return played.some((item) => {
    if (item.sound !== s) return false;
    if (id && item.orderId) return item.orderId === id;
    if (!id && !item.orderId) return true;
    return false;
  });
}

/** Test helper only. */
export function _resetMuteStateForTests() {
  stamps = [];
  played.length = 0;
}

export default {
  stampLocalAction,
  beginStampFromApi,
  resolveStamp,
  cancelStamp,
  isLocalActorAlert,
  originFromPayload,
  markAlertPlayed,
  wasAlertPlayed,
};
