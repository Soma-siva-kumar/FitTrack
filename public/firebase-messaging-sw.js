/* eslint-disable no-undef */
// Firebase Cloud Messaging background service worker.
// Public Firebase web config is supplied via query string during registration.

importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');

const swUrl = new URL(self.location.href);
const config = {
  apiKey: swUrl.searchParams.get('apiKey') || '',
  authDomain: swUrl.searchParams.get('authDomain') || '',
  projectId: swUrl.searchParams.get('projectId') || '',
  storageBucket: swUrl.searchParams.get('storageBucket') || '',
  messagingSenderId: swUrl.searchParams.get('messagingSenderId') || '',
  appId: swUrl.searchParams.get('appId') || '',
};

if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
  firebase.initializeApp(config);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload?.notification?.title || payload?.data?.title || 'FitTrack Reminder';
    const body =
      payload?.notification?.body ||
      payload?.data?.body ||
      'Time to check in on your workout and nutrition targets!';
    const targetUrl = payload?.data?.url || '/';

    self.registration.showNotification(title, {
      body,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: payload?.data?.tag || 'fittrack-reminder',
      data: {
        url: targetUrl,
        title,
        body,
        category: payload?.data?.category || 'general',
        scheduledTime: payload?.data?.scheduledTime || '',
      },
    });
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  const params = new URLSearchParams({
    respond: '1',
    title: data.title || 'FitTrack Reminder',
    body: data.body || '',
    category: data.category || 'general',
    time: data.scheduledTime || '',
  });
  const baseUrl = data.url || '/';
  const targetUrl = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${params.toString()}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client && targetUrl) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
