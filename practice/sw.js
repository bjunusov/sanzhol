// Санжол service worker: pages and lessons you opened keep working without internet.
// Rule: network first (so a new version always wins when online), the saved copy only when the network fails.
// Only files from this site are saved. Anything from another address (the cloud database, sign-in, live games) is never touched or saved.
const CACHE = "sanzhol-v1", MAX = 500;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["offline.html", "icons/icon-192.png"])).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
async function trim(c) { const ks = await c.keys(); if (ks.length > MAX) for (const k of ks.slice(0, ks.length - MAX)) await c.delete(k); }
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (u.pathname.endsWith("/sw.js")) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(r);
      if (res && res.ok && res.type === "basic") { c.put(r, res.clone()).then(() => trim(c)).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = (await c.match(r)) || (await c.match(r, { ignoreSearch: true })); // the exact copy first, else any version of the same file
      if (hit) return hit;
      if (r.mode === "navigate") return (await c.match("offline.html")) || Response.error();
      return Response.error();
    }
  })());
});
