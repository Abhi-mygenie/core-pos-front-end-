// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Origin device id: identifies THIS browser tab to the backend so alerts caused by this
// tab's own actions can be recognised (origin_device on socket + FCM) without timers.
// Per tab (sessionStorage): a second tab on the same browser is a separate actor and still rings.

export const ORIGIN_DEVICE_STORAGE_KEY = 'mygenie_origin_device';
export const ORIGIN_DEVICE_HEADER = 'X-Origin-Device';

let cached = null;

const generate = () => {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch { /* fall through */ }
  return `d-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
};

export function getOriginDevice() {
  if (cached) return cached;
  try {
    let value = sessionStorage.getItem(ORIGIN_DEVICE_STORAGE_KEY);
    if (!value) {
      value = generate();
      sessionStorage.setItem(ORIGIN_DEVICE_STORAGE_KEY, value);
    }
    cached = value;
  } catch {
    // sessionStorage unavailable: keep an in-memory id for this page load.
    cached = generate();
  }
  return cached;
}

/** Test helper only. */
export function _resetOriginDeviceForTests() {
  cached = null;
}

export default { getOriginDevice, ORIGIN_DEVICE_HEADER };
