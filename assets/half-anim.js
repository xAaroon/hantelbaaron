/* Half-Reps als Bewegung: drei kurze Filme (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife.
   Der Halbkreis mit dem Bewegungsradius ist seit v195 auf Aarons Wunsch weg (steht noch in v194 im Verlauf bei GitHub).
   Die Filme liegen in assets/half (<übung>.mp4, dazu <übung>.webp als Standbild bis zum Start). Quelle + Anleitung: Ordner „Animation Half-Reps“.
   Ablauf je Übung etwas anders: eine volle Wiederholung, dann mehrere halbe im gedehnten Teil, zum Schluss geht fast nichts mehr.
   Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist.
   halfAnim.pre() lädt den ersten Film vor. Neue Filme: VER hochzählen (f statt v, damit update.js sie nicht bei jeder App-Version aus dem Speicher wirft). */
(() => {
  const DIR = "/assets/half/", VER = "?f=13", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  const HALF_AB = 3500; // ab dieser Millisekunde kommen im Film die halben Wiederholungen (schreibt einbau.py)

  // Film ganz laden und als Datei aus dem Speicher abspielen: ruckelt nicht und geht auch ohne Netz
  const films = {};
  const load = id => films[id] = films[id] || fetch(DIR + id + ".mp4" + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => URL.createObjectURL(new Blob([b], {type: "video/mp4"}))).catch(e => { delete films[id]; throw e; });

  if (window.caches) caches.open("hb-app-1").then(c => c.keys().then(ks => ks.forEach(k => { const u = new URL(k.url); if (u.pathname.startsWith(DIR) && u.search !== VER) c.delete(k); }))).catch(() => {}); // alte Filme aufräumen

  window.halfAnim = (el, opt = {}) => {
    el.classList.add("ha");
    el.innerHTML = `<div class="ha-top"><span class="ha-l"></span></div>
      <div class="ha-st" role="img" aria-label="Erst eine volle Wiederholung, dann halbe Wiederholungen im gedehnten Teil, bis fast nichts mehr geht">${EX.map(e => `<video muted playsinline disablepictureinpicture disableremoteplayback preload="auto" poster="${DIR + e[0]}.webp${VER}" tabindex="-1"></video>`).join("")}</div>
      <div class="ha-z" aria-hidden="true">${EX.map(() => "<i><b></b></i>").join("")}</div>`;
    const lab = el.querySelector(".ha-l"), vids = [...el.querySelectorAll("video")], bars = [...el.querySelectorAll(".ha-z b")];
    let cur = 0;
    vids.forEach(v => { v.muted = true; });
    const name = t => { const h = t >= HALF_AB, l = h ? "Half-Reps" : "Volle Wiederholung"; if (lab.textContent !== l) { lab.textContent = l; el.classList.toggle("half", h); }
      const d = vids[cur].duration; bars.forEach((b, j) => { b.style.transform = `scaleX(${j < cur ? 1 : j > cur || !d ? 0 : Math.min(1, t / 1000 / d).toFixed(4)})`; }); }; // Zeitleiste: ein Balken je Übung
    const play = () => { const v = vids[cur]; if (!opt.still && v.src && v.paused && el.isConnected) v.play().catch(() => {}); };
    const open = i => {
      const old = vids[cur]; old.pause(); cur = i; const id = EX[i][0], v = vids[i];
      if (old !== v) { // weich überblenden, der alte Film springt erst unsichtbar an den Anfang zurück
        setTimeout(() => { if (vids[cur] !== old && old.readyState > 0) old.currentTime = 0; }, 600);
      }
      vids.forEach((x, j) => x.classList.toggle("on", j === i)); name(0);
      return load(id).then(u => { if (cur !== i) return; if (v.src !== u) v.src = u; else if (v.currentTime > 0) v.currentTime = 0; play(); const n = (i + 1) % EX.length; load(EX[n][0]).then(w => { if (vids[n].src !== w) vids[n].src = w; }).catch(() => {}); }).catch(() => {});
    };
    vids.forEach((v, i) => v.addEventListener("ended", () => { if (i === cur) open((i + 1) % EX.length); }));
    const step = () => { if (!el.isConnected) return; const v = vids[cur]; if (!v.paused) name(v.currentTime * 1000); requestAnimationFrame(step); };
    el.addEventListener("click", play);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) play(); });
    document.addEventListener("pointerup", function tap() { if (!el.isConnected) return document.removeEventListener("pointerup", tap); play(); }); // Stromsparmodus: startet erst nach einem Tippen
    el.haSet = (i, ms) => { opt.still = true; return open(i).then(() => new Promise(ok => { const v = vids[i]; v.pause(); const go = () => { v.onseeked = () => { v.onseeked = null; name(ms); ok(); }; v.currentTime = ms / 1000 + .001; }; v.readyState > 0 ? go() : v.onloadedmetadata = go; })); }; // nur zum Prüfen
    open(0); if (!opt.still) requestAnimationFrame(step);
  };
  halfAnim.pre = () => { load(EX[0][0]).catch(() => {}); };
})();
