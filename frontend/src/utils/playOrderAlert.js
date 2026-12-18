// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// playOrderAlert — shared ringer entry for socket (and later FCM cutover).
// Honors soundManager Silent Mode + autoplay unlock; no React imports.
// Additive: sound_url + ring_until_accept / ring_max_seconds (default = one-shot).
import soundManager from './soundManager';
import { isLocalActorAlert, markAlertPlayed } from './localAlertMute';

const DEDUP_WINDOW_MS = 2000;
let lastKey = null;
let lastAt = 0;

function resolveSoundUrl(soundUrl) {
  if (!soundUrl || typeof soundUrl !== 'string') return null;
  const trimmed = soundUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = (process.env.REACT_APP_API_BASE_URL || '').replace(/\/+$/, '');
  if (!base) return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const path = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${path}`;
}

/**
 * @param {{
 *   sound?: string|null,
 *   orderId?: string|number|null,
 *   source?: string,
 *   alertKind?: string|null,
 *   soundUrl?: string|null,
 *   ringUntilAccept?: boolean,
 *   ringMaxSeconds?: number|null,
 *   originDevice?: string,
 * }} opts
 * @returns {'played'|'silent'|'suppressed_silent'|'suppressed_locked'|'suppressed_dedup'|'skipped'|Promise<'played'|'skipped'>}
 */
export function playOrderAlert({
  sound,
  orderId = null,
  source = 'socket',
  alertKind = null,
  soundUrl = null,
  ringUntilAccept = false,
  ringMaxSeconds = null,
  originDevice, // CR-568: payload origin_device (undefined = old backend, key absent)
} = {}) {
  if (!sound && !soundUrl) return 'skipped';

  if (sound !== 'silent' && isLocalActorAlert({ orderId, sound, originDevice })) {
    console.log('[playOrderAlert] suppressed — this device performed the action', { source, orderId, sound });
    return 'suppressed_local_actor';
  }

  // Dedup by orderId + sound (2s). Ready then Serve for the same order both play.
  // silent always stops and bypasses this gate.
  if (sound !== 'silent') {
    const tone = sound || soundUrl || '';
    const key = orderId != null && orderId !== ''
      ? `order:${orderId}:${tone}`
      : `nosid:${tone}`;
    const now = Date.now();
    if (key && key === lastKey && (now - lastAt) < DEDUP_WINDOW_MS) {
      console.log('[playOrderAlert] dedup', { source, orderId, sound, soundUrl, alertKind });
      return 'suppressed_dedup';
    }
    lastKey = key;
    lastAt = now;
  }

  if (sound === 'silent') {
    soundManager.play('silent');
    return 'silent';
  }

  const state = soundManager.getState();
  if (!state.isEnabled) {
    console.log('[playOrderAlert] suppressed — Silent Mode', { source, orderId, sound, soundUrl });
    return 'suppressed_silent';
  }
  if (!state.isUnlocked) {
    console.log('[playOrderAlert] suppressed — Tap to enable ringer first', { source, orderId, sound, soundUrl });
    try { soundManager.onBlocked?.(sound || 'custom_url', 'needs_unlock'); } catch { /* ignore */ }
    return 'suppressed_locked';
  }

  const loop = !!ringUntilAccept;
  let maxMs = 0;
  if (loop) {
    const sec = ringMaxSeconds != null ? Number(ringMaxSeconds) : 300;
    const clamped = Number.isFinite(sec) ? Math.min(1800, Math.max(30, sec)) : 300;
    maxMs = clamped * 1000;
  }

  const resolvedUrl = resolveSoundUrl(soundUrl);

  console.log('[playOrderAlert] playing', {
    source, orderId, sound, soundUrl: resolvedUrl, alertKind, loop, maxMs,
  });

  const dispatchPlayed = (playedSound) => {
    try {
      markAlertPlayed({ orderId, sound: playedSound || sound });
      window.dispatchEvent(new CustomEvent('mygenie:order-alert-played', {
        detail: {
          orderId: orderId != null ? String(orderId) : null,
          source,
          sound: playedSound,
        },
      }));
    } catch { /* ignore */ }
  };

  if (resolvedUrl) {
    return soundManager.playUrl(resolvedUrl, { loop, maxMs }).then((ok) => {
      if (ok) {
        dispatchPlayed('custom_url');
        return 'played';
      }
      console.warn('[playOrderAlert] custom URL failed — falling back to preset', {
        soundUrl: resolvedUrl, sound,
      });
      if (sound) {
        soundManager.play(sound, { loop, maxMs });
        dispatchPlayed(sound);
        return 'played';
      }
      return 'skipped';
    });
  }

  soundManager.play(sound, { loop, maxMs });
  dispatchPlayed(sound);
  return 'played';
}

export default playOrderAlert;
