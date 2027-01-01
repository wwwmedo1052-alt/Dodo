/* مطبخ دودو — Service Worker: إشعارات + كاش آمن للتثبيت كتطبيق.
   الصفحة نفسها network-first دايمًا: النسخة الجديدة توصل أول ما النت موجود،
   والكاش بديل احتياطي بس لو النت قطع. الأصول الثابتة cache-first مع تحديث خلفي.
   استقبال push والموقع مقفول يحتاج أيضًا اشتراك PushManager بمفتاح VAPID
   وخادمًا يرسل الإشعار (انظر PUSH_NOTIFICATIONS.md). هذا الملف وحده لا يرسل شيئًا. */
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    /* precache خفيف للعميل بس؛ صفحة الإدارة تتكاش عند أول فتح لها (network-first) */
    try { const c = await caches.open("dodo-v61"); await c.addAll(["./index.html", "./shared.js?v=20270101l", "./shared.css?v=20270101l", "./manifest.json", "./logo.svg", "./icon.svg"]); } catch (e) {}
    await self.skipWaiting();
  })());
});

const CACHE = "dodo-v61";

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE && k !== CACHE + "-assets").map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    // توفير بيانات: الصور والخطوط من الكاش أولًا مع تحديث خلفي، Supabase شبكة مباشرة دايمًا
    if (req.destination === "image" || req.destination === "font" || /\.(?:png|jpe?g|webp|gif|svg|woff2?)(?:\?|$)/i.test(url.pathname + url.search)) {
      event.respondWith((async () => {
        const cache = await caches.open(CACHE + "-assets");
        const hit = await cache.match(req);
        const net = fetch(req).then(async (res) => {
          if (res.ok || res.type === "opaque") {
            await cache.put(req, res.clone());
            /* سقف لكاش الصور والخطوط عشان ما يكبرش بلا حد على موبايل العميل */
            const keys = await cache.keys();
            if (keys.length > 90) await Promise.all(keys.slice(0, keys.length - 90).map((k) => cache.delete(k)));
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })());
    }
    return;
  }
  if (url.pathname.endsWith("/version.json")) return; // رقم النسخة من الشبكة دايمًا، ممنوع كاش
  if (req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html")) {
    // network-first: ما نحبسش نسخة قديمة أبدًا
    const pageKey = url.pathname.endsWith("/admin.html") ? "./admin.html" : url.pathname.endsWith(".html") ? "./" + url.pathname.split("/").pop() : "./index.html";
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh.ok) { const cache = await caches.open(CACHE); await cache.put(pageKey, fresh.clone()); }
        return fresh;
      } catch (e) {
        const cache = await caches.open(CACHE);
        return (await cache.match(pageKey)) || (await cache.match("./index.html")) || Response.error();
      }
    })());
    return;
  }
  /* صور المينيو المستقلة img/ في كاش الأصول بسقف، تتخزن مرة وتتشارك بين المينيو والإدارة */
  const isImg = url.pathname.includes("/img/");
  event.respondWith((async () => {
    const cache = await caches.open(isImg ? CACHE + "-assets" : CACHE);
    const hit = await cache.match(req);
    const net = fetch(req).then(async (res) => {
      if (res.ok) {
        await cache.put(req, res.clone());
        if (isImg) { const keys = await cache.keys(); if (keys.length > 40) await Promise.all(keys.slice(0, keys.length - 40).map((k) => cache.delete(k))); }
      }
      return res;
    }).catch(() => hit);
    return hit || net;
  })());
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
      renotify: false /* نفس tag لا يعيد التنبيه */,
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
      if (win.url.startsWith(self.registration.scope) && "focus" in win) { if ("navigate" in win && !win.url.includes("admin.html")) { try { await win.navigate(target); } catch (e) {} } return win.focus(); }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
