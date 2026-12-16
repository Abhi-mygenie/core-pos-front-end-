// CR-568: order alert system (socket + FCM dual-write, piggyback unlock, banners, ring-until-accept)
// Firebase Messaging Service Worker
// Handles background push notifications when the app is not in focus

/* eslint-disable no-restricted-globals */
/* eslint-disable no-undef */

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

// Firebase config is injected at registration time via query params
// Fallback: read from self.__FIREBASE_CONFIG if set
const urlParams = new URLSearchParams(self.location.search);

const firebaseConfig = {
  apiKey: urlParams.get('apiKey') || '',
  authDomain: urlParams.get('authDomain') || '',
  projectId: urlParams.get('projectId') || '',
  storageBucket: urlParams.get('storageBucket') || '',
  messagingSenderId: urlParams.get('messagingSenderId') || '',
  appId: urlParams.get('appId') || '',
};

// Only initialize if we have a project ID
if (firebaseConfig.projectId) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  // Handle background messages
  messaging.onBackgroundMessage((payload) => {
    console.log('[SW] Background message:', payload);

    const data = payload.data || {};
    const title = data.title || payload.notification?.title || 'MyGenie POS';
    const body = data.body || payload.notification?.body || 'New notification';
    const sound = data.sound || '';
    const isSilent = sound === 'silent';
    const orderId = data.orderid || data.order_id || data.orderId || '';

    // Show native notification — stronger tray alert for non-silent (Android screen-off backup)
    const options = {
      body: body,
      icon: '/logo192.png',
      badge: '/logo192.png',
      tag: orderId
        ? `order-${orderId}`
        : (data.type || data.notification_type || 'notification'),
      data: data,
      requireInteraction: !isSilent,
      renotify: !isSilent,
    };
    if (!isSilent) {
      options.vibrate = [200, 100, 200, 100, 400];
    }

    self.registration.showNotification(title, options);

    // Forward to all clients for sound playback
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      clients.forEach((client) => {
        client.postMessage({
          type: 'BACKGROUND_NOTIFICATION',
          payload: data,
        });
      });
    });
  });
}

// Handle notification click - focus or open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Focus existing tab if available
      for (const client of clients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open a new tab
      return self.clients.openWindow('/dashboard');
    })
  );
});

// BUG-621: do NOT skipWaiting automatically — let the new SW sit in 'waiting' state
// so reg.waiting is truthy and SwUpdateBanner can show the update prompt.
// skipWaiting is triggered only when the user clicks "Reload now" via postMessage.
self.addEventListener('message', (event) => {
  if (event.data?.action === 'skipWaiting') self.skipWaiting();
});

// BUG-597: claim all already-open tabs so the newly-activated SW controls
// them right away, allowing the controllerchange event to fire in the app.
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
