// 枠の控え（スマホのアプリ 第1世代 2026-11-28）。束（d/）は控えない：アプリが端末の箱に暗号のまま控える
const CACHE = "ichiran-waku-1";
const SHELL = ["./", "index.html", "fflate.js", "manifest.webmanifest", "icon-180.png", "icon-512.png", "screens/sakanobori.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/d/")) return;
  // まず取りに行き、取れなければ控え（形を変えたときすぐ届くように）
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
