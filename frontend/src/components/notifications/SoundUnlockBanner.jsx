// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// SoundUnlockBanner — compact bar when an order alert arrives while ringer is locked
// (Tap to enable / autoplay blocked). Intentional Silent Mode does NOT show this.
// "Turn on ringer" unlocks audio; "Keep it silent" uses existing sidebar Silent Mode.
import { VolumeX } from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';

// CR-568: Android APK WebView exposes window.MyGenieNative; autoplay is always allowed there
// and the app rings natively, so the browser unlock banner is never needed.
export const isNativeApp = () => typeof window !== 'undefined' && !!window.MyGenieNative;

// CR-568: browser-specific wording for where to allow sound.
export const soundHintText = (ua) => {
  const agent = ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  return /firefox/i.test(agent)
    ? 'To keep ringing after refresh: browser padlock → Permissions → Autoplay → Allow Audio and Video'
    : 'To keep ringing after refresh: browser padlock → Site settings → Sound → Allow';
};

export default function SoundUnlockBanner() {
  const {
    audioUnlocked,
    audioBlockedAt,
    soundEnabled,
    setSoundEnabled,
    unlockAudioNow,
  } = useNotifications();
  const { isAuthenticated } = useAuth();

  // CR-568: never on the login / logged-out screen (the unlock probe only runs after login)
  // and never inside the APK.
  if (!isAuthenticated || isNativeApp()) return null;

  // Hide when unlocked, no block stamp, or staff chose Silent (Keep it silent / sidebar).
  if (!audioBlockedAt || audioUnlocked || !soundEnabled) return null;

  const onEnableRinger = async () => {
    await unlockAudioNow();
  };

  const onKeepSilent = () => {
    setSoundEnabled(false);
  };

  return (
    <div
      data-testid="sound-unlock-banner"
      className="fixed bottom-4 left-1/2 z-[9999] flex max-w-[92vw] -translate-x-1/2 flex-col items-stretch gap-1 rounded-2xl bg-red-600 p-2 pl-2.5 text-white shadow-md"
    >
      <div className="flex items-center gap-1.5">
        <VolumeX className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
        <button
          type="button"
          data-testid="sound-unlock-banner-enable"
          onClick={onEnableRinger}
          className="rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors hover:bg-red-700"
        >
          Turn on ringer
        </button>
        <button
          type="button"
          data-testid="sound-unlock-banner-keep-silent"
          onClick={onKeepSilent}
          className="rounded-full border border-white/40 bg-white/10 px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/20"
        >
          Keep it silent
        </button>
      </div>
      <p className="px-1 pb-0.5 text-[10px] leading-snug text-white/85" data-testid="sound-unlock-banner-hint">
        {soundHintText()}
      </p>
    </div>
  );
}
