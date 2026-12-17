/* Half-Reps als Bewegung: drei kurze Filme (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife, darüber der Fächer mit dem Bewegungsradius.
   Die Filme liegen in assets/half (<übung>.mp4, dazu <übung>.webp als Standbild bis zum Start). Quelle + Anleitung: Ordner „Animation Half-Reps“.
   Ablauf: eine volle Wiederholung, dann halbe im gedehnten Teil, die immer kürzer werden, bis nichts mehr geht.
   Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist. */
(() => {
  const DIR = "/assets/half/", VER = "?v=5", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  // Lage des Fächers: a0/a1 = Winkel gedehnt/oben, r = Größe, ex/ey = Blickrichtung der Kamera, piv = Drehpunkt alle 100 ms
  const GEO = {"leg":{"a0":194,"a1":84,"r":89.1,"ex":[0.823,-0.211],"ey":[-0.011,-1.019],"piv":[[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.2],[154.1,160.2],[154.1,160.1],[154.1,160.1],[154.1,160],[154.1,159.9],[154.1,159.9],[154.1,159.9],[154.1,159.9],[154.1,159.9],[154.1,159.9],[154.1,160],[154.1,160],[154.1,160],[154.1,160],[154.1,160.1],[154.1,160.1],[154.1,160.1],[154.1,160.1],[154.1,160.2],[154.1,160.2],[154.1,160.2],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.1],[154.1,160],[154.1,159.8],[154.1,159.8],[154.1,159.8],[154.1,159.9],[154.1,159.9],[154.1,160],[154.1,160],[154.1,160.1],[154.1,160.1],[154.1,160.2],[154.1,160.2],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.1],[154.1,159.7],[154.1,159.5],[154.1,159.4],[154.1,159.4],[154.1,159.6],[154.1,159.9],[154.1,160],[154.1,160],[154.1,160.1],[154.1,160.1],[154.1,160.2],[154.1,160.2],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,159.8],[154.1,159.4],[154.1,159],[154.1,158.9],[154.1,159],[154.1,159.2],[154.1,159.6],[154.1,160.1],[154.1,160.2],[154.1,160.2],[154.1,160.2],[154.1,160.2],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3],[154.1,160.3]]},
    "row":{"a0":199,"a1":308,"r":82.7,"ex":[0.898,0.082],"ey":[0.0,-1.034],"piv":[[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.5,106.1],[190.1,104.8],[193.4,102.6],[198.4,99.8],[205.1,97.1],[213.2,95],[222,93.8],[230.6,93.7],[238.3,94.3],[244.3,95.3],[248.1,96.1],[249.3,96.4],[249.2,96.3],[249.4,96.4],[249.5,96.4],[249.3,96.3],[248,96],[245.5,95.5],[241.9,94.8],[237.4,94.2],[232,93.7],[226.1,93.6],[220,94],[213.8,94.8],[208.1,96.2],[202.8,97.9],[198.3,99.9],[194.7,101.8],[191.8,103.6],[189.8,105],[188.6,105.9],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[190.5,104.5],[195.6,101.2],[203.3,97.7],[212.3,95.1],[220.7,93.9],[226.3,93.6],[228.4,93.6],[228.6,93.6],[227.7,93.6],[223.6,93.7],[216.8,94.4],[208.8,96],[201,98.7],[194.6,101.9],[190.3,104.6],[188.4,106.1],[188.3,106.2],[188.3,106.2],[189.5,105.2],[192.4,103.1],[196.1,100.9],[200,98.9],[204,97.4],[206.9,96.4],[208.1,96.2],[209,95.9],[209.2,95.9],[209.1,95.9],[207.1,96.5],[202.7,98],[197.3,100.4],[192.4,103.2],[189.3,105.4],[188.3,106.2],[188.3,106.2],[188.4,106.1],[190.4,104.5],[192.7,102.8],[194.6,101.6],[195.4,101.1],[195.7,100.9],[195.8,100.9],[194.7,101.7],[192.8,102.9],[192.7,103],[192.8,102.9],[192.8,102.9],[192.8,103],[192.6,103.1],[191.3,103.9],[189.7,105.1],[188.5,106.1],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2],[188.3,106.2]]},
    "curl":{"a0":222,"a1":113,"r":99.5,"ex":[0.908,-0.063],"ey":[0.0,-1.009],"piv":[[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.6,164.4],[181,164.2],[181.1,164.1],[181,164.2],[180.7,164.4],[180.3,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.8,164.3],[181.6,163.8],[182.2,163.4],[182.3,163.3],[182,163.5],[181.4,163.9],[180.5,164.5],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.3,164.7],[181.6,163.8],[182.7,163.1],[183.4,162.6],[183.7,162.4],[183.5,162.5],[182.8,163],[181.8,163.7],[180.5,164.6],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7],[180.2,164.7]]}};
  // Ablauf: [von, bis, Dauer in ms, halbe?, so weit geht diese Wiederholung]
  const STEPS = [[0,0,350,0,1],[0,1,1150,0,1],[1,1,350,0,1],[1,0,1650,0,1],[0,0,300,1,0.7],[0,0.7,700,1,0.7],[0.7,0.7,130,1,0.7],[0.7,0,805,1,0.7],[0,0,200,1,0.4],[0,0.4,800,1,0.4],[0.4,0.4,150,1,0.4],[0.4,0,610,1,0.4],[0,0,200,1,0.1],[0,0.1,950,1,0.1],[0.1,0.1,300,1,0.1],[0.1,0,415,1,0.1],[0,0,850,1,0.1]];
  const state = t => { let lim = STEPS[0][4];
    for (const s of STEPS) { if (t < s[2]) { const k = (1 - Math.cos(Math.PI * t / s[2])) / 2; return {p: s[0] + (s[1] - s[0]) * k, half: !!s[3], lim: s[3] ? lim + (s[4] - lim) * k : 1}; } t -= s[2]; lim = s[4]; }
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

  window.halfAnim = (el, opt = {}) => {
    el.classList.add("ha");
    el.innerHTML = `<div class="ha-top"><span class="ha-l"></span><b class="ha-p"></b></div>
      <div class="ha-st" role="img" aria-label="Erst eine volle Wiederholung, dann halbe Wiederholungen im gedehnten Teil, die immer kürzer werden">${EX.map(e => `<video muted playsinline disablepictureinpicture disableremoteplayback preload="auto" poster="${DIR + e[0]}.webp${VER}" tabindex="-1"></video>`).join("")}
      <svg viewBox="0 0 360 242" aria-hidden="true"><defs><pattern id="ha-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="rgba(255,255,255,.07)"/><line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,.26)" stroke-width="1.2"/></pattern></defs>
        <path class="ha-all" fill="url(#ha-h)"/><path class="ha-rim"/><path class="ha-low"/><path class="ha-now"/><path class="ha-arc"/><path class="ha-lim"/></svg></div>
      <div class="ha-tabs" role="tablist">${EX.map((e, i) => `<button type="button" role="tab" data-ha="${i}"><i></i><span>${e[1]}</span></button>`).join("")}</div>`;
    const $ = q => el.querySelector(q), P = {}; ["all", "rim", "low", "now", "arc", "lim"].forEach(k => P[k] = $(".ha-" + k));
    const lab = $(".ha-l"), pc = $(".ha-p"), tabs = [...el.querySelectorAll("[data-ha]")], vids = [...el.querySelectorAll("video")], total = STEPS.reduce((s, x) => s + x[2], 0);
    let cur = 0, t = 0, shown = -1;
    vids.forEach(v => { v.muted = true; });
    const draw = () => {
      const g = GEO[EX[cur][0]], s = state(t), c = pivot(g, t), top = s.half ? s.lim : 1; shown = t;
      P.all.setAttribute("d", pie(g, c, 0, 1)); P.rim.setAttribute("d", "M" + arc(g, c, 0, 1, g.r));
      P.low.setAttribute("d", s.half ? pie(g, c, 0, s.lim) : ""); P.now.setAttribute("d", s.p > .004 ? pie(g, c, 0, s.p) : "");
      P.arc.setAttribute("d", "M" + arc(g, c, 0, top, g.r)); P.lim.setAttribute("d", s.half ? `M${c.map(f).join(" ")}L${pt(g, c, ang(g, s.lim), g.r).map(f).join(" ")}` : "");
      pc.textContent = Math.round(s.p * 100) + " %";
      const l = s.half ? "Half-Reps" : "Volle Wiederholung"; if (lab.textContent !== l) { lab.textContent = l; el.classList.toggle("half", s.half); }
      tabs[cur].firstElementChild.style.transform = `scaleX(${Math.min(1, t / total).toFixed(3)})`;
    };
    const play = () => { const v = vids[cur]; if (!opt.still && v.src && v.paused && el.isConnected) v.play().catch(() => {}); };
    const open = i => {
      vids[cur].pause(); cur = i; t = 0; const id = EX[i][0], v = vids[i];
      tabs.forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.firstElementChild.style.transform = "scaleX(0)"; });
      vids.forEach((x, j) => x.classList.toggle("on", j === i)); draw();
      return load(id).then(u => { if (cur !== i) return; if (v.src !== u) v.src = u; else v.currentTime = 0; play(); const n = (i + 1) % EX.length; load(EX[n][0]).then(w => { if (vids[n].src !== w) vids[n].src = w; }).catch(() => {}); }).catch(() => {});
    };
    // Fächer und Prozentzahl laufen genau mit dem gezeigten Filmbild mit
    vids.forEach((v, i) => {
      v.addEventListener("ended", () => { if (i === cur) open((i + 1) % EX.length); });
      if (v.requestVideoFrameCallback) { const fr = (_, m) => { if (i === cur && !opt.still) { t = m.mediaTime * 1000; draw(); } v.requestVideoFrameCallback(fr); }; v.requestVideoFrameCallback(fr); }
    });
    const step = () => { if (!el.isConnected) return; const v = vids[cur]; if (!v.requestVideoFrameCallback && !opt.still) { const x = v.currentTime * 1000; if (x !== shown) { t = x; draw(); } } requestAnimationFrame(step); };
    el.addEventListener("click", ev => { const b = ev.target.closest("[data-ha]"); if (b) open(+b.dataset.ha); else play(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) play(); });
    document.addEventListener("pointerup", function tap() { if (!el.isConnected) return document.removeEventListener("pointerup", tap); play(); }); // Stromsparmodus: startet erst nach einem Tippen
    el.haSet = (i, ms) => { opt.still = true; return open(i).then(() => new Promise(ok => { const v = vids[i]; v.pause(); const go = () => { v.onseeked = () => { t = ms; draw(); ok(); }; v.currentTime = ms / 1000 + .001; }; v.readyState > 0 ? go() : v.onloadedmetadata = go; })); }; // nur zum Prüfen
    open(0); if (!opt.still) requestAnimationFrame(step);
  };
})();
