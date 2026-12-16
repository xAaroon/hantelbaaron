/* iPhone, App vom Home-Bildschirm: Beginnt die Seite erst UNTER der Statusleiste? Ergebnis = deren Höhe, sonst 0 (Seite liegt dahinter).
   Die gemeldeten Ränder (safe-area) helfen nicht: iOS nennt auch darunter manchmal 59. innerHeight ist beim Start oft zu klein, 100lvh kennt meist
   gleich die volle Höhe. Nur wenn beide zu klein sind, gilt „darunter“; war eine davon einmal voll, bleibt es bei „dahinter“. */
(function () {
  var full = false, nums = {};
  function px(css, prop) {
    var e = document.createElement("div"), v; e.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;top:0;width:0;" + css;
    document.documentElement.appendChild(e); v = parseFloat(getComputedStyle(e)[prop]) || 0; e.remove(); return v;
  }
  window.hbTop = function () {
    var a = Math.min(screen.width, screen.height), h = Math.max(screen.width, screen.height);
    if (!navigator.standalone || a > 500 || h < 812 || innerWidth > innerHeight) return 0;
    var l = px("height:100vh;height:100lvh", "height"), gap = h - Math.max(innerHeight, l);
    nums = {h: h, i: innerHeight, l: l, d: px("height:100dvh", "height"), e: px("padding-top:env(safe-area-inset-top,0px)", "paddingTop"), o: outerHeight, y: screenY};
    if (gap < 20) full = true;
    return full || gap > 80 ? 0 : gap;
  };
  window.hbTopNums = function () { window.hbTop(); nums.log = log.slice(0, 14); return nums; };
  // Vorübergehend zur Fehlersuche (Logo-Flackern): was sich in den ersten 2 Sekunden ändert. Abgelegt wird es nur in Aarons und Anjulis Plan (plan.js).
  var log = [], prev = "";
  if (navigator.standalone) (function look() {
    var b = document.querySelector(".boot"), i = b && b.firstElementChild, r = i && i.getBoundingClientRect(), now = Math.round(performance.now());
    var v = [innerHeight, px("height:100lvh", "height"), px("padding-top:env(safe-area-inset-top,0px)", "paddingTop"), r ? Math.round(r.top * 10) / 10 : -1, i ? 1 : -1, b ? +b.classList.contains("out") : -1, Math.round(scrollY)], k = v.join();
    if (k !== prev) { prev = k; log.push([now].concat(v)); }
    if (now < 2000) requestAnimationFrame(look);
  })();
})();
/* Hantelbaaron – neue Version laden, ohne dass man davon etwas merkt.
   Jede Seite trägt <meta name="hb-version">. Weicht /assets/version.json davon ab, wird die neue Fassung
   im Hintergrund komplett in den Offline-Speicher geladen und gilt ab dem nächsten Öffnen. Sichtbar neu geladen wird nie
   (das sah wie Flackern aus) – außer die App lag über 10 Minuten im Hintergrund. */
(function () {
  var meta = document.querySelector('meta[name="hb-version"]');
  if (!meta || !window.fetch) return;
  if (/[?&]u=/.test(location.search)) { var l = new URL(location.href); l.searchParams.delete("u"); history.replaceState(null, "", l.toString()); } // Adresse sauber halten
  var mine = meta.content, busy = false, tries = 0, ready = "", away = 0;
  // Nicht mitten in etwas neu starten: laufendes Training (dann erst beim nächsten Öffnen), Zahlenfeld, Pausenuhr, offene Fenster, Texteingabe, Coach mit ungespeicherten Änderungen
  function idle() {
    var a = document.activeElement;
    return !document.documentElement.classList.contains("running") && !document.querySelector("#pad,#timer.show,.boot,#intro,#big,#rirs,#hist") && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !(window.hbBusy && window.hbBusy());
  }
  window.hbRestart = function (key, go) { // je Anlass höchstens einmal
    try { if (sessionStorage.getItem(key)) return; } catch (e) { return; }
    if (!idle()) { setTimeout(function () { window.hbRestart(key, go); }, 3000); return; }
    sessionStorage.setItem(key, "1");
    go ? go() : location.reload();
  };
  function fresh(v) { // Seite unter neuer Adresse, umgeht den Zwischenspeicher
    var u = new URL(location.href); u.searchParams.set("u", v); return u;
  }
  function load(v) {
    if (busy) return; busy = true;
    var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!sw || !window.caches) return; // ohne Offline-Speicher kommt die Seite sowieso frisch aus dem Netz
    var u = fresh(v), html; u.hash = "";
    fetch(u.toString(), {cache: "no-store"}).then(function (r) { return r.text(); }).then(function (t) {
      if (t.indexOf('name="hb-version" content="' + v + '"') < 0) throw 0; // Server liefert noch die alte Seite
      html = t;
      return caches.open("hb-app-1");
    }).then(function (c) {
      var files = (html.match(/\/assets\/[\w.\-\/]+\?v=\d+/g) || []);
      return Promise.all(files.map(function (f) {
        return fetch(f, {cache: "no-store"}).then(function (r) { if (!r.ok) throw 0; return c.put(f, r); });
      })).then(function () {
        return c.put(location.origin + location.pathname, new Response(html, {headers: {"Content-Type": "text/html; charset=utf-8"}}));
      }).then(function () { return c.keys(); }).then(function (ks) { // alte Fassungen aufräumen
        ks.forEach(function (k) { var m = k.url.match(/\?v=(\d+)$/); if (m && m[1] !== v && m[1] !== mine) c.delete(k); });
      });
    }).then(function () { ready = v; })
      .catch(function () { busy = false; if (++tries < 5) setTimeout(check, 15000); });
  }
  function check() {
    fetch("/assets/version.json?t=" + Date.now(), {cache: "no-store"})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.v && String(j.v) !== mine) load(String(j.v)); })
      .catch(function () {});
  }
  check();
  // Merkzeichen für sw.js: Hier läuft die App vom Home-Bildschirm → Seite sofort aus dem Speicher. Im Browser kommt sie immer frisch aus dem Netz.
  if (window.caches && (navigator.standalone || matchMedia("(display-mode: standalone)").matches)) caches.open("hb-app-1").then(function (c) { return c.put("/hb-app", new Response("1")); }).catch(function () {});
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(function () {}); // Plan auch ohne Netz öffnen
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") { away = Date.now(); return; }
    if (ready && away && Date.now() - away > 6e5 && idle()) { window.hbRestart("hb-upd-" + ready); return; }
    check();
  });
})();
