// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Device-local mute: the POS that just placed / ready / served / cancelled must not ring
// or show the matching banner for that action. Other devices have no stamp.

const WINDOW_MS = 8000;
const stamps = [];
const played = [];

const now = () => Date.now();

const prune = (list) => {
  const t = now();
  while (list.length && t - list[0].at > WINDOW_MS) list.shift();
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
  if (action === 'place') return s === 'new_order' || s.includes('new_order');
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

export function stampLocalAction({ orderId = null, action = '', url = '', status = '' } = {}) {
  const resolved = action || actionFromUrl(url, status);
  if (!resolved) return;
  prune(stamps);
  stamps.push({
    orderId: orderId != null && orderId !== '' ? String(orderId) : '',
    action: resolved,
    at: now(),
  });
}

export function stampFromApi(config = {}, data = null) {
  const url = `${config.baseURL || ''}${config.url || ''}`;
  const fromBody = parseBodyFields(config.data);
  let status = fromBody.status;
  let orderId = fromBody.orderId;
  if (data && typeof data === 'object') {
    orderId = orderId || data.order_id || data.orderId || data.id
      || data.order?.id || data.data?.order_id || data.data?.id || null;
  }
  stampLocalAction({ orderId, url, status });
}

/** True when this device just performed the action that would produce this alert. */
export function isLocalActorAlert({ orderId = null, sound = '' } = {}) {
  prune(stamps);
  // BE cancel_silent socket publishes orderId 0 — treat as unknown id.
  const raw = orderId != null && orderId !== '' ? String(orderId) : '';
  const id = raw && raw !== '0' ? raw : '';
  return stamps.some((stamp) => {
    if (!soundMatchesAction(sound, stamp.action)) return false;
    if (id && stamp.orderId) return stamp.orderId === id;
    // No order id to compare — action/sound match is enough (e.g. place before id known).
    return true;
  });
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

export default {
  stampLocalAction,
  stampFromApi,
  isLocalActorAlert,
  markAlertPlayed,
  wasAlertPlayed,
};
