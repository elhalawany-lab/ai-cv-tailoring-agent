/* AI - CV Tailoring Agent — service worker (full app, /)
   Cache namespace: aicv_app_ only. This worker never touches caches that belong
   to the /go/ shortcut build (aicv_go_*) or to other apps on the same domain. */
const BUILD = "2026-12-19.2";
const PREFIX = "aicv_app_";
const LEGACY = /^aicv_\d{4}-\d{2}-\d{2}\.\d+$/; // cache name used by builds before 2026-12-19.2
const CACHE = PREFIX + BUILD;
const BASE = new URL("./", self.location.href).href;
const ASSETS = [BASE, BASE + "index.html", BASE + "manifest.json", BASE + "icon.svg", BASE + "icon-192.png", BASE + "icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== CACHE && (k.indexOf(PREFIX) === 0 || LEGACY.test(k))).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const c = await caches.open(CACHE);
          c.put(BASE + "index.html", res.clone());
        }
        return res;
      } catch (_) {
        const c = await caches.open(CACHE);
        return (await c.match(BASE + "index.html")) || (await c.match(BASE)) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone());
      return res;
    } catch (_) {
      return Response.error();
    }
  })());
});
