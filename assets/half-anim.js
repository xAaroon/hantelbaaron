/* Half-Reps als Bewegung: drei kurze Filme (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife, darüber der Fächer mit dem Bewegungsradius.
   Die Filme liegen in assets/half (<übung>.mp4, dazu <übung>.webp als Standbild bis zum Start). Quelle + Anleitung: Ordner „Animation Half-Reps“.
   Ablauf je Übung etwas anders: eine volle Wiederholung, dann mehrere halbe im gedehnten Teil, zum Schluss geht fast nichts mehr.
   Aufruf: halfAnim(element, {note: "Text unter dem Film"}). Läuft nur, solange das Element auf der Seite ist.
   halfAnim.pre() lädt den ersten Film vor. Neue Filme: VER hochzählen (f statt v, damit update.js sie nicht bei jeder App-Version aus dem Speicher wirft). */
(() => {
  const DIR = "/assets/half/", VER = "?f=12", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  // Lage des Fächers: a0/a1 = Winkel gedehnt/oben, r = Größe, ex/ey = Blickrichtung der Kamera, piv = Drehpunkt alle 100 ms
  const GEO = {"leg":{"a0":194,"a1":84,"r":83.8,"ex":[0.909,-0.163],"ey":[-0.011,-1.021],"piv":[[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.4],[148.5,165.4],[148.5,165.3],[148.5,165.2],[148.5,165.2],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.4],[148.5,165.2],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.3],[148.5,165],[148.5,164.8],[148.5,164.8],[148.5,164.8],[148.5,165],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.3],[148.5,164.9],[148.5,164.6],[148.5,164.4],[148.5,164.4],[148.5,164.6],[148.5,164.9],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.4],[148.5,164.9],[148.5,164.5],[148.5,164.3],[148.5,164.2],[148.5,164.3],[148.5,164.6],[148.5,165],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6]]},
    "row":{"a0":199,"a1":287,"r":82.7,"ex":[0.898,0.076],"ey":[0.005,-1.034],"piv":[[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.7,106.1],[189,105.1],[191.5,103.3],[195.5,100.9],[200.6,98.5],[206.8,96.3],[213.6,94.6],[220.3,93.7],[226.4,93.3],[231.2,93.3],[234.2,93.4],[235.2,93.5],[235.1,93.5],[235.3,93.5],[235.3,93.5],[235.2,93.5],[234.1,93.4],[232.1,93.3],[229.3,93.3],[225.6,93.3],[221.4,93.6],[216.8,94.1],[212,95],[207.3,96.1],[202.9,97.6],[198.9,99.3],[195.4,101],[192.5,102.6],[190.3,104.1],[188.8,105.2],[187.8,106],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[189.1,105],[192.2,102.8],[196.4,100.4],[201.1,98.2],[205.1,96.8],[207.5,96.1],[208.4,95.8],[208.5,95.8],[207.7,96],[204.5,97],[199.9,98.8],[195,101.2],[190.9,103.7],[188.4,105.6],[187.5,106.2],[187.5,106.2],[187.6,106.2],[189.6,104.6],[192.8,102.4],[196.8,100.1],[200.8,98.3],[204.3,97],[206.8,96.3],[208,95.9],[208.5,95.8],[208.5,95.8],[207.7,96],[204.6,97],[200,98.8],[195.1,101.2],[191,103.7],[188.4,105.5],[187.5,106.2],[187.5,106.2],[187.6,106.2],[189.9,104.3],[193,102.2],[196.9,100],[200.8,98.2],[203.8,97.1],[206.2,96.4],[207.5,96.1],[208.2,95.9],[208.3,95.9],[208.4,95.8],[208.3,95.9],[206.2,96.5],[202.1,97.9],[197.2,100.1],[192.6,102.6],[189.3,104.8],[187.7,106.1],[187.5,106.2],[187.5,106.2],[188.8,105.2],[191,103.5],[193.2,102],[194.5,101.2],[194.8,101],[194.7,101.1],[194.1,101.5],[192.3,102.7],[191,103.7],[191.1,103.6],[191.2,103.5],[191.1,103.6],[191.1,103.6],[190.5,104],[189.2,104.9],[188,105.8],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2]]},
    "curl":{"a0":222,"a1":113,"r":99.5,"ex":[0.98,-0.038],"ey":[0.0,-1.009],"piv":[[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[173.4,165],[173.7,164.7],[173.9,164.7],[173.7,164.7],[173.4,165],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[173.5,164.9],[174.2,164.5],[174.5,164.3],[174.5,164.2],[174.2,164.5],[173.6,164.9],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[173,165.2],[174,164.6],[174.8,164.1],[175.2,163.8],[175.2,163.8],[174.8,164.1],[174,164.6],[173,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[173.4,165],[174.6,164.2],[175.5,163.7],[176,163.4],[175.9,163.4],[175.4,163.7],[174.5,164.3],[173.3,165],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[174.1,164.5],[175.3,163.8],[176.3,163.2],[176.7,163],[176.6,163],[176,163.4],[174.9,164],[173.6,164.8],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2],[172.9,165.2]]}};
  // Ablauf: [von, bis, Dauer in ms, halbe?, so weit geht diese Wiederholung]
  const STEPS = {"leg":[[0,0,350,0,1],[0,1,1150,0,1],[1,1,350,0,1],[1,0,1650,0,1],[0,0,300,1,0.7],[0,0.7,690,1,0.7],[0.7,0.7,130,1,0.7],[0.7,0,805,1,0.7],[0,0,200,1,0.5],[0,0.5,777,1,0.5],[0.5,0.5,149,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.5],[0,0.5,863,1,0.5],[0.5,0.5,206,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.1],[0,0.1,950,1,0.1],[0.1,0.1,300,1,0.1],[0.1,0,415,1,0.1],[0,0,850,1,0.1]],"row":[[0,0,350,0,1],[0,1,1150,0,1],[1,1,350,0,1],[1,0,1650,0,1],[0,0,300,1,0.5],[0,0.5,690,1,0.5],[0.5,0.5,130,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.5],[0,0.5,777,1,0.5],[0.5,0.5,149,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.5],[0,0.5,863,1,0.5],[0.5,0.5,206,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.1],[0,0.1,950,1,0.1],[0.1,0.1,300,1,0.1],[0.1,0,415,1,0.1],[0,0,850,1,0.1]],"curl":[[0,0,350,0,1],[0,1,1150,0,1],[1,1,350,0,1],[1,0,1650,0,1],[0,0,300,1,0.7],[0,0.7,690,1,0.7],[0.7,0.7,130,1,0.7],[0.7,0,805,1,0.7],[0,0,200,1,0.5],[0,0.5,755,1,0.5],[0.5,0.5,141,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.5],[0,0.5,820,1,0.5],[0.5,0.5,172,1,0.5],[0.5,0,675,1,0.5],[0,0,200,1,0.3],[0,0.3,885,1,0.3],[0.3,0.3,226,1,0.3],[0.3,0,545,1,0.3],[0,0,200,1,0.1],[0,0.1,950,1,0.1],[0.1,0.1,300,1,0.1],[0.1,0,415,1,0.1],[0,0,850,1,0.1]]};
  const state = (u, t) => { const S = STEPS[u]; let lim = S[0][4];
    for (const s of S) { if (t < s[2]) { const k = (1 - Math.cos(Math.PI * t / s[2])) / 2; return {p: s[0] + (s[1] - s[0]) * k, half: !!s[3], lim: s[3] ? lim + (s[4] - lim) * k : 1}; } t -= s[2]; lim = s[4]; }
    return {p: 0, half: true, lim}; };
  const f = n => n.toFixed(1);
  const pivot = (g, t) => { const l = g.piv, x = Math.min(l.length - 1, t / 100), i = Math.floor(x), j = Math.min(l.length - 1, i + 1), k = x - i; return [l[i][0] + (l[j][0] - l[i][0]) * k, l[i][1] + (l[j][1] - l[i][1]) * k]; };
  const pt = (g, c, a, r) => { const w = a * Math.PI / 180, x = Math.cos(w) * r, y = Math.sin(w) * r; return [c[0] + x * g.ex[0] + y * g.ey[0], c[1] + x * g.ex[1] + y * g.ey[1]]; };
  const ang = (g, p) => g.a0 + (g.a1 - g.a0) * p;
  const arc = (g, c, p, q, r) => { const n = Math.max(2, Math.ceil(Math.abs(q - p) * 30)); return Array.from({length: n + 1}, (_, i) => pt(g, c, ang(g, p + (q - p) * i / n), r).map(f).join(" ")).join("L"); };
  const pie = (g, c, p, q) => `M${c.map(f).join(" ")}L${arc(g, c, p, q, g.r)}Z`;

  // Film ganz laden und als Datei aus dem Speicher abspielen: ruckelt nicht und geht auch ohne Netz
  const films = {};
  const load = id => films[id] = films[id] || fetch(DIR + id + ".mp4" + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => URL.createObjectURL(new Blob([b], {type: "video/mp4"}))).catch(e => { delete films[id]; throw e; });

  if (window.caches) caches.open("hb-app-1").then(c => c.keys().then(ks => ks.forEach(k => { const u = new URL(k.url); if (u.pathname.startsWith(DIR) && u.search !== VER) c.delete(k); }))).catch(() => {}); // alte Filme aufräumen

  window.halfAnim = (el, opt = {}) => {
    el.classList.add("ha");
    el.innerHTML = `<div class="ha-top"><span class="ha-l"></span></div>
      <div class="ha-st" role="img" aria-label="Erst eine volle Wiederholung, dann halbe Wiederholungen im gedehnten Teil, bis fast nichts mehr geht">${EX.map(e => `<video muted playsinline disablepictureinpicture disableremoteplayback preload="auto" poster="${DIR + e[0]}.webp${VER}" tabindex="-1"></video>`).join("")}
      <svg viewBox="0 0 360 242" aria-hidden="true"><defs><pattern id="ha-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="rgba(255,255,255,.07)"/><line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,.26)" stroke-width="1.2"/></pattern></defs>
        <path class="ha-all" fill="url(#ha-h)"/><path class="ha-rim"/><path class="ha-low"/><path class="ha-now"/><path class="ha-ab"/><path class="ha-arc"/><path class="ha-lb"/><path class="ha-lim"/></svg></div>${opt.note ? `<p class="ha-n">${opt.note}</p>` : ""}`;
    const $ = q => el.querySelector(q), P = {}; ["all", "rim", "low", "now", "ab", "arc", "lb", "lim"].forEach(k => P[k] = $(".ha-" + k));
    const lab = $(".ha-l"), vids = [...el.querySelectorAll("video")];
    let cur = 0, t = 0, shown = -1;
    vids.forEach(v => { v.muted = true; });
    const draw = () => {
      const g = GEO[EX[cur][0]], s = state(EX[cur][0], t), c = pivot(g, t), top = s.half ? s.lim : 1; shown = t;
      P.all.setAttribute("d", pie(g, c, 0, 1)); P.rim.setAttribute("d", "M" + arc(g, c, 0, 1, g.r));
      P.low.setAttribute("d", s.half ? pie(g, c, 0, s.lim) : ""); P.now.setAttribute("d", s.p > .004 ? pie(g, c, 0, s.p) : "");
      const A = "M" + arc(g, c, 0, top, g.r), B = s.half ? `M${c.map(f).join(" ")}L${pt(g, c, ang(g, s.lim), g.r).map(f).join(" ")}` : "";
      P.ab.setAttribute("d", A); P.arc.setAttribute("d", A); P.lb.setAttribute("d", B); P.lim.setAttribute("d", B); // ab/lb: dunkler Rand, damit die Linien auch auf der hellen Figur zu sehen sind
      const l = s.half ? "Half-Reps" : "Volle Wiederholung"; if (lab.textContent !== l) { lab.textContent = l; el.classList.toggle("half", s.half); }
    };
    const play = () => { const v = vids[cur]; if (!opt.still && v.src && v.paused && el.isConnected) v.play().catch(() => {}); };
    const open = i => {
      const old = vids[cur]; old.pause(); cur = i; t = 0; const id = EX[i][0], v = vids[i];
      if (old !== v) { // weich überblenden, der alte Film springt erst unsichtbar an den Anfang zurück
        setTimeout(() => { if (vids[cur] !== old && old.readyState > 0) old.currentTime = 0; }, 600);
        el.classList.add("sw"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove("sw")));
      }
      vids.forEach((x, j) => x.classList.toggle("on", j === i)); draw();
      return load(id).then(u => { if (cur !== i) return; if (v.src !== u) v.src = u; else if (v.currentTime > 0) v.currentTime = 0; play(); const n = (i + 1) % EX.length; load(EX[n][0]).then(w => { if (vids[n].src !== w) vids[n].src = w; }).catch(() => {}); }).catch(() => {});
    };
    // Der Fächer läuft genau mit dem gezeigten Filmbild mit
    vids.forEach((v, i) => {
      v.addEventListener("ended", () => { if (i === cur) open((i + 1) % EX.length); });
      if (v.requestVideoFrameCallback) { const fr = (_, m) => { if (i === cur && !opt.still) { t = m.mediaTime * 1000; draw(); } v.requestVideoFrameCallback(fr); }; v.requestVideoFrameCallback(fr); }
    });
    const step = () => { if (!el.isConnected) return; const v = vids[cur]; if (!v.requestVideoFrameCallback && !opt.still) { const x = v.currentTime * 1000; if (x !== shown) { t = x; draw(); } } requestAnimationFrame(step); };
    el.addEventListener("click", play);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) play(); });
    document.addEventListener("pointerup", function tap() { if (!el.isConnected) return document.removeEventListener("pointerup", tap); play(); }); // Stromsparmodus: startet erst nach einem Tippen
    el.haSet = (i, ms) => { opt.still = true; return open(i).then(() => new Promise(ok => { const v = vids[i]; v.pause(); const go = () => { v.onseeked = () => { v.onseeked = null; t = ms; draw(); ok(); }; v.currentTime = ms / 1000 + .001; }; v.readyState > 0 ? go() : v.onloadedmetadata = go; })); }; // nur zum Prüfen
    el.haNow = () => [EX[cur][0], state(EX[cur][0], t)]; el.haPlan = STEPS; // nur zum Prüfen
    open(0); if (!opt.still) requestAnimationFrame(step);
  };
  halfAnim.pre = () => { load(EX[0][0]).catch(() => {}); };
})();
