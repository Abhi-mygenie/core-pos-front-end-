// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Screen Wake Lock — keep POS tab awake so socket order-alert HTMLAudio keeps working
// on Android when the device would otherwise turn the screen off / freeze the page.
// Preference is device-local (localStorage); default ON.

const STORAGE_KEY = 'mygenie_keep_screen_awake';

let wakeLock = null;
let visibilityBound = false;
let desiredEnabled = true;

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

function writePreference(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, String(!!enabled));
  } catch {
    /* localStorage unavailable */
  }
}

function isSupported() {
  return typeof navigator !== 'undefined' && !!navigator.wakeLock?.request;
}

async function requestLock() {
  if (!isSupported()) return false;
  if (!desiredEnabled) return false;
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
    return false;
  }
  try {
    // Releasing an existing lock before re-request is fine; Chrome may already
    // have released it when the page was hidden.
    if (wakeLock) {
      try {
        await wakeLock.release();
      } catch {
        /* ignore */
      }
      wakeLock = null;
    }
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      console.log('[WakeLock] released by system');
      wakeLock = null;
    });
    console.log('[WakeLock] acquired');
    return true;
  } catch (err) {
    console.warn('[WakeLock] request failed', err?.message || err);
    wakeLock = null;
    return false;
  }
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible' && desiredEnabled) {
    requestLock();
  }
}

function ensureVisibilityListener() {
  if (visibilityBound || typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', onVisibilityChange);
  visibilityBound = true;
}

/**
 * @returns {boolean} current preference (default true)
 */
export function isKeepScreenAwakeEnabled() {
  return readPreference();
}

/**
 * Enable/disable wake lock preference and apply immediately.
 * @param {boolean} enabled
 * @returns {Promise<boolean>} true if a lock is held after apply
 */
export async function setKeepScreenAwakeEnabled(enabled) {
  desiredEnabled = !!enabled;
  writePreference(desiredEnabled);
  if (!desiredEnabled) {
    await releaseWakeLock();
    return false;
  }
  ensureVisibilityListener();
  return requestLock();
}

/**
 * Start wake-lock lifecycle when authenticated / dashboard mounted.
 * Reads preference (default on), requests lock if visible, reacquires on visible.
 * @returns {Promise<boolean>}
 */
export async function startScreenWakeLock() {
  desiredEnabled = readPreference();
  ensureVisibilityListener();
  if (!desiredEnabled) {
    await releaseWakeLock();
    return false;
  }
  return requestLock();
}

/**
 * Release lock (logout / disable). Does not clear preference unless via setKeepScreenAwakeEnabled(false).
 */
export async function releaseWakeLock() {
  if (!wakeLock) return;
  try {
    await wakeLock.release();
  } catch {
    /* ignore */
  }
  wakeLock = null;
  console.log('[WakeLock] released');
}

/**
 * Stop lifecycle entirely (logout): release + drop visibility listener desire until next start.
 */
export async function stopScreenWakeLock() {
  await releaseWakeLock();
  if (visibilityBound && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    visibilityBound = false;
  }
}

export function isWakeLockSupported() {
  return isSupported();
}

export function isWakeLockActive() {
  return !!wakeLock;
}

export default {
  isKeepScreenAwakeEnabled,
  setKeepScreenAwakeEnabled,
  startScreenWakeLock,
  releaseWakeLock,
  stopScreenWakeLock,
  isWakeLockSupported,
  isWakeLockActive,
};
