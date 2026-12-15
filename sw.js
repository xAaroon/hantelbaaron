/* Hantelbaaron – Offline-Speicher: Der Plan öffnet sich auch ohne Netz (z. B. im Keller-Gym).
   Seiten: erst Netz (max. 4 s), sonst die zuletzt gespeicherte Fassung.
   Dateien unter /assets/ (mit ?v=Version): aus dem Speicher, sonst Netz.
   version.json und die Datenbank (Supabase) laufen immer übers Netz. */
const CACHE = "hb-app-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
async function put(req, res) {
  const c = await caches.open(CACHE), u = new URL(req.url);
  if (u.pathname.startsWith("/assets/")) { // alte Versionen derselben Datei aufräumen
    for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); }
  }
  await c.put(req, res);
}
self.addEventListener("fetch", e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin || u.pathname === "/assets/version.json") return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const key = new Request(u.origin + u.pathname); // ohne ?u=… und #k=…
      try {
        const res = await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error("langsam")), 4000))]);
        if (res && (res.ok || res.status === 404)) e.waitUntil(put(key, res.clone()));
        return res;
      } catch (err) {
        const hit = await caches.match(key);
        if (hit) return hit;
        return fetch(req);
      }
    })());
    return;
  }
  if (u.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) e.waitUntil(put(req, res.clone())); return res; })));
  }
});
