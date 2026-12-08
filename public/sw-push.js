/* Study SparkX Web Push Service Worker Handler */
self.addEventListener("push", function (event) {
  let payload = {
    title: "Study SparkX 🐾",
    body: "You have a new study update!",
    url: "/focus",
    icon: "/icon-192.png",
    badge: "/favicon.png",
    tag: "sparkx-push",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      try {
        payload.body = event.data.text() || payload.body;
      } catch {}
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || "/icon-192.png",
      badge: payload.badge || "/favicon.png",
      tag: payload.tag || "sparkx-push",
      data: { url: payload.url || "/focus" },
      vibrate: [150, 80, 150],
    }),
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/focus";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client && targetUrl) {
            return client.navigate(targetUrl);
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
