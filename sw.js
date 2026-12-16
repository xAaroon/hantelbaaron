/* Hantelbaaron – Offline-Speicher: Der Plan öffnet sich auch ohne Netz (z. B. im Keller-Gym).
   Seiten: sofort aus dem Speicher, wenn vorhanden. Neue Fassungen holt assets/update.js im Hintergrund (Aufruf mit ?u=… geht immer ins Netz).
   Dateien unter /assets/ (mit ?v=Version): aus dem Speicher, sonst Netz.
   version.json und die Datenbank (Supabase) laufen immer übers Netz. */
const CACHE = "hb-app-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
async function put(req, res) {
  const c = await caches.open(CACHE);
  await c.put(req, res);
}
self.addEventListener("fetch", e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin || u.pathname === "/assets/version.json") return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const key = new Request(u.origin + u.pathname); // ohne ?u=… und #k=…
      if (!u.searchParams.has("u")) { const hit = await caches.match(key); if (hit) return hit; }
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
