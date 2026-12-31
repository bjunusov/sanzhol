// Санжол service worker: pages and lessons you opened keep working without internet.
// Rule: network first (so a new version always wins when online), the saved copy when the network fails or does not answer in 5 seconds.
// Files with the commit id in the address (?v=1a2b3c4) never change, so the saved copy is used at once: fast on slow internet.
// Only files from this site are saved. Anything from another address (the cloud database, sign-in, live games) is never touched or saved.
const CACHE = "sanzhol-v1", MAX = 500; let slowTill = 0;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["offline.html", "icons/icon-192.png"])).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
async function trim(c) { const ks = await c.keys(); if (ks.length > MAX) for (const k of ks.slice(0, ks.length - MAX)) await c.delete(k); }
async function dropOld(c, u) { for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); } } // copies of older versions
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (u.pathname.endsWith("/sw.js")) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const fixed = /[?&]v=[0-9a-f]{7}$/.test(u.search);
    if (fixed) { const hit = await c.match(r); if (hit) return hit; }
    const get = fetch(r).then((res) => {
      slowTill = 0;
      if (res && res.ok && res.type === "basic") { const copy = res.clone(); c.put(r, copy).then(() => (fixed ? dropOld(c, u) : 0)).then(() => trim(c)).catch(() => {}); }
      return res;
    });
    get.catch(() => {}); // handled below
    try {
      let timer; const late = new Promise((ok) => (timer = setTimeout(async () => { slowTill = Date.now() + 60000; ok(await c.match(r)); }, Date.now() < slowTill ? 300 : 5000))); // the saved copy if the internet is very slow; for a minute after that we wait less
      const res = await Promise.race([get, late]).finally(() => clearTimeout(timer));
      return res || (await get);
    } catch (err) {
      const hit = (await c.match(r)) || (await c.match(r, { ignoreSearch: true })); // the exact copy first, else any version of the same file
      if (hit) return hit;
      if (r.mode === "navigate") return (await c.match("offline.html")) || Response.error();
      return Response.error();
    }
  })());
});
