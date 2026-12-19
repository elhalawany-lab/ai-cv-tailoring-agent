/* AI - CV Tailoring Agent — service worker
   Cache namespace: aicv_ only. This worker never deletes caches that belong to
   other apps on the same domain (elhalawany-lab.github.io). */
const BUILD = "2026-12-19.1";
const PREFIX = "aicv_";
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
      keys.filter((k) => k.indexOf(PREFIX) === 0 && k !== CACHE).map((k) => caches.delete(k))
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
