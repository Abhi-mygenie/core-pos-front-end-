// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Shown after login when Notification.permission is not granted so FCM can register a device token.
import { Bell } from 'lucide-react';
import { useNotifications } from '../../contexts/NotificationContext';

export default function NotificationPermissionBanner() {
  const { notificationPermission, requestNotificationAccess } = useNotifications();

  if (!notificationPermission || notificationPermission === 'granted' || notificationPermission === 'unsupported') {
    return null;
  }

  const denied = notificationPermission === 'denied';

  return (
    <div
      data-testid="notification-permission-banner"
      className="fixed top-3 left-1/2 z-[9998] flex max-w-[92vw] -translate-x-1/2 flex-col gap-1 rounded-2xl bg-slate-800 px-3 py-2 text-white shadow-md"
    >
      <div className="flex items-center gap-2">
        <Bell className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden />
        {denied ? (
          <p className="text-xs leading-snug">
            Notifications blocked. Padlock → Site settings → Notifications → Allow, then reload.
          </p>
        ) : (
          <button
            type="button"
            data-testid="notification-permission-allow"
            onClick={() => requestNotificationAccess?.()}
            className="rounded-full bg-white/15 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/25"
          >
            Allow notifications
          </button>
        )}
      </div>
    </div>
  );
}
