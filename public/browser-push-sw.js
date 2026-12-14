self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }

  const title = typeof payload.title === "string" ? payload.title : "Wowstorg";
  const body = typeof payload.body === "string" ? payload.body : "Новое уведомление";
  const href = typeof payload.href === "string" && payload.href.length > 0 ? payload.href : "/";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/playroom/icon-192.png?v=dino",
      badge: "/icon.png",
      data: { href },
      tag: typeof payload.notificationId === "string" ? payload.notificationId : undefined,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const href = event.notification.data && event.notification.data.href ? event.notification.data.href : "/";
  const targetUrl = new URL(href, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client && client.url === targetUrl) return client.focus();
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});

// Only the static fallback is stored on the device. Never cache authenticated HTML or APIs.
const offlineCache = "wowstorg-offline-v1";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(offlineCache).then(cache => cache.add("/offline.html")));
});
self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.mode !== "navigate" || request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(request).catch(async () =>
    (await caches.match("/offline.html", {cacheName: offlineCache})) || Response.error()
  ));
});
