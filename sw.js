/* مطبخ دودو — Service Worker للإشعارات فقط.
   لا يوجد fetch handler عمدًا: لا نخزّن المنيو في كاش حتى لا تظهر نسخة قديمة.
   استقبال push والموقع مقفول يحتاج أيضًا اشتراك PushManager بمفتاح VAPID
   وخادمًا يرسل الإشعار (انظر PUSH_NOTIFICATIONS.md). هذا الملف وحده لا يرسل شيئًا. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

function notificationFromPayload(raw) {
  let data = {};
  if (raw) {
    try { data = JSON.parse(raw); } catch (e) { data = { body: raw }; }
  }
  return {
    title: data.title || "طلب جديد — مطبخ دودو 🔔",
    options: {
      body: data.body || "وصل طلب جديد، افتح المنيو لمراجعته.",
      tag: data.tag || "dodo-new-order",
      renotify: true,
      dir: "rtl",
      lang: "ar",
      data: { url: data.url || "./?admin=1" }
    }
  };
}

self.addEventListener("push", (event) => {
  const raw = event.data ? event.data.text() : "";
  const n = notificationFromPayload(raw);
  event.waitUntil(self.registration.showNotification(n.title, n.options));
});

/* الصفحة المفتوحة/في الخلفية القريبة تطلب إظهار الإشعار عبر الـSW،
   وهو الطريق المدعوم على أندرويد بدل new Notification(). */
self.addEventListener("message", (event) => {
  const d = event.data || {};
  if (d.type !== "SHOW_ORDER_NOTIFICATION") return;
  const n = notificationFromPayload(JSON.stringify(d));
  event.waitUntil(self.registration.showNotification(n.title, n.options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "./?admin=1", self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const win of wins) {
      if (win.url.startsWith(self.registration.scope) && "focus" in win) return win.focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
