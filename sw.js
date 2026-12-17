/* Hantelbaaron – Offline-Speicher: Der Plan öffnet sich auch ohne Netz (z. B. im Keller-Gym).
   Seiten in der App vom Home-Bildschirm (Merkzeichen /hb-app): sofort aus dem Speicher, neue Fassungen holt assets/update.js im Hintergrund.
   Seiten im Browser: immer frisch aus dem Netz, Speicher nur ohne oder bei sehr langsamem Netz. Sonst legt man das Symbol mit einer alten Seite an.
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
// Nachricht vom Server (Pause vorbei), kommt auch bei gesperrtem Handy. Die offene App erfährt davon, damit sie sich nicht doppelt meldet
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil((async () => {
    (await self.registration.getNotifications({tag: "hb-pause"})).forEach(n => n.close());
    await self.registration.showNotification(d.t || "Weiter geht's", {body: d.b || "", tag: "hb-pause", renotify: true, icon: "/assets/icon-192.png"});
    (await self.clients.matchAll({type: "window", includeUncontrolled: true})).forEach(c => c.postMessage("hb-push"));
  })());
});
// Mitteilung „Pause vorbei“ angetippt: verschwindet, die offene App kommt nach vorn
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(l => { if (l[0]) return l[0].focus(); }));
});
self.addEventListener("fetch", e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin || u.pathname === "/assets/version.json") return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const key = new Request(u.origin + u.pathname); // ohne ?u=… und #k=…
      if (!u.searchParams.has("u") && await caches.match("/hb-app")) { const hit = await caches.match(key); if (hit) return hit; }
      try {
        const res = await Promise.race([fetch(req.url, {cache: "no-cache", redirect: "manual", credentials: "same-origin"}), new Promise((_, rej) => setTimeout(() => rej(new Error("langsam")), 4000))]);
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
