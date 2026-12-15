/* Hantelbaaron – neue Version sofort laden.
   Jede Seite trägt <meta name="hb-version">. Weicht /assets/version.json davon ab, lädt die Seite
   einmal unter neuer Adresse neu – das umgeht den Zwischenspeicher von Handy und Home-Bildschirm-App. */
(function () {
  var meta = document.querySelector('meta[name="hb-version"]');
  if (!meta || !window.fetch) return;
  var mine = meta.content;
  function check() {
    fetch("/assets/version.json?t=" + Date.now(), {cache: "no-store"})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.v || String(j.v) === mine) return;
        var key = "hb-upd-" + j.v;
        try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (e) { return; } // nur ein Versuch je Version
        var u = new URL(location.href); u.searchParams.set("u", j.v); location.replace(u.toString());
      })
      .catch(function () {});
  }
  check();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function () {}); // Plan auch ohne Netz öffnen
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") check(); });
})();
