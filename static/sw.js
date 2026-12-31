const CACHE = "kaya-public-review-v5-rust";
const PAGES = ["/", "/glossary", "/print", "/sources", "/about", "/exam-day", "/offline", "/manifest.json", "/icon.svg"];
const PRIVATE = ["/practice", "/session", "/mock", "/drill", "/review", "/history", "/analytics", "/rooms", "/account", "/api/"];
const isPrivate = (path) => PRIVATE.some((p) => path === p || path.startsWith(p + "/") || path.startsWith("/api/"));

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PAGES).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin || isPrivate(url.pathname)) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok && res.type === "basic") {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match("/offline")))
  );
});
