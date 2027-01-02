/* Phone and desktop notifications for Chess Game TH (web push through Firebase Cloud Messaging).
 * Only shows what the sender (apps-script/Code.gs, pushHandle) sends: a title, a line and where a tap goes.
 * No caching or offline work here: the game itself is not changed by this worker. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { const j = e.data ? e.data.json() : {}; d = j.data || (j.notification ? { ...j.notification, url: j.fcmOptions && j.fcmOptions.link } : j); } catch (_) { /* not JSON */ }
  const title = String(d.title || 'Chess Game TH').slice(0, 80);
  // Every push shows a notification (Safari and Chrome stop delivering to sites whose pushes stay silent).
  e.waitUntil(self.registration.showNotification(title, {
    body: String(d.body || '').slice(0, 160),
    icon: 'img/icon-192.png',
    badge: 'img/icon-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    data: { url: d.url || './' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  // The sender may still name the old address: open the same page on the site that shows the notification.
  const to = String((e.notification.data && e.notification.data.url) || './').replace(/^https:\/\/rochano\.github\.io\/chess\//, './');
  const url = new URL(to, self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // The game is open already: bring it forward on the new address.
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) try { await c.navigate(url); } catch (_) { /* other page */ }
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
