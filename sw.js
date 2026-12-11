// 離線快取與更新：新版裝好後等使用者按「更新」才切換
const V = "mr-2.0.2";
const FILES = ["./", "./index.html", "./css/app.css", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png",
  "./js/main.js", "./js/store.js", "./js/db.js", "./js/stats.js", "./js/state.js", "./js/util.js", "./js/calc.js", "./js/icons.js",
  "./js/views/common.js", "./js/views/home.js", "./js/views/stats.js", "./js/views/search.js", "./js/views/settings.js", "./js/views/cats.js", "./js/views/entry.js", "./js/views/editor.js", "./js/views/picker.js"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await c.addAll(FILES.map(f => new Request(f, { cache: "reload" })));
    // 從舊版（單一檔案版）升級時直接接手，不用等
    const ks = await caches.keys();
    if (!ks.some(k => k.startsWith("mr-") && k !== V)) await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(V)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skip") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // App 檔案：快取優先（離線可用），版本由 service worker 控制
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || (r.mode === "navigate" ? caches.match("./index.html") : null)).then(hit => hit || fetch(r)));
    return;
  }
  if (u.hostname.endsWith("fonts.googleapis.com") || u.hostname.endsWith("fonts.gstatic.com")) {
    // 字型：有快取先用，背景更新
    e.respondWith(caches.open(V + "-font").then(c => c.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res && (res.ok || res.type === "opaque")) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
