/* Half-Reps als Bewegung: drei kurze Filme (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife, darüber der Fächer mit dem Bewegungsradius.
   Die Filme liegen in assets/half (<übung>.mp4, dazu <übung>.webp als Standbild bis zum Start). Quelle + Anleitung: Ordner „Animation Half-Reps“.
   Ablauf: eine volle Wiederholung, dann halbe im gedehnten Teil, die immer kürzer werden, bis nichts mehr geht.
   Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist. */
(() => {
  const DIR = "/assets/half/", VER = "?v=7", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  // Lage des Fächers: a0/a1 = Winkel gedehnt/oben, r = Größe, ex/ey = Blickrichtung der Kamera, piv = Drehpunkt alle 100 ms
  const GEO = {"leg":{"a0":194,"a1":84,"r":83.8,"ex":[0.909,-0.163],"ey":[-0.011,-1.021],"piv":[[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.4],[148.5,165.4],[148.5,165.3],[148.5,165.2],[148.5,165.2],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.4],[148.5,165.2],[148.5,165.1],[148.5,165.1],[148.5,165.1],[148.5,165.2],[148.5,165.2],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.3],[148.5,165],[148.5,164.8],[148.5,164.7],[148.5,164.7],[148.5,164.9],[148.5,165.2],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.3],[148.5,165.4],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.5],[148.5,165.1],[148.5,164.6],[148.5,164.3],[148.5,164.2],[148.5,164.3],[148.5,164.5],[148.5,164.9],[148.5,165.4],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.5],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6],[148.5,165.6]]},
    "row":{"a0":199,"a1":290,"r":82.7,"ex":[0.898,0.076],"ey":[0.005,-1.034],"piv":[[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.7,106.1],[189,105.1],[191.6,103.3],[195.5,100.9],[200.7,98.4],[207,96.2],[213.8,94.6],[220.6,93.6],[226.7,93.3],[231.6,93.3],[234.6,93.4],[235.6,93.5],[235.5,93.5],[235.7,93.5],[235.7,93.5],[235.6,93.5],[234.5,93.4],[232.5,93.3],[229.6,93.2],[226,93.3],[221.7,93.5],[217.1,94.1],[212.2,94.9],[207.5,96.1],[203,97.6],[199,99.2],[195.4,101],[192.6,102.6],[190.3,104.1],[188.8,105.2],[187.8,106],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[189.4,104.7],[193.6,101.9],[199.6,98.9],[206.6,96.3],[213.1,94.7],[217.2,94],[218.9,93.8],[219,93.8],[218.3,93.9],[215.1,94.4],[209.8,95.5],[203.6,97.4],[197.5,99.9],[192.5,102.7],[189.2,104.9],[187.6,106.1],[187.5,106.2],[187.5,106.2],[188.7,105.2],[191.3,103.3],[194.4,101.4],[197.5,99.7],[200.5,98.4],[202.6,97.6],[203.1,97.5],[203.7,97.3],[203.9,97.2],[203.8,97.3],[202.3,97.8],[198.8,99.3],[194.6,101.4],[190.8,103.8],[188.3,105.6],[187.5,106.2],[187.5,106.2],[187.6,106.1],[189.7,104.4],[191.9,102.8],[193.7,101.7],[194.4,101.2],[194.6,101.1],[194.4,101.3],[193.2,102.1],[191.2,103.5],[191,103.6],[191.2,103.5],[191.1,103.6],[191.1,103.6],[191,103.7],[190,104.4],[188.7,105.3],[187.7,106.1],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2],[187.5,106.2]]},
    "curl":{"a0":222,"a1":113,"r":99.5,"ex":[0.908,-0.063],"ey":[0.0,-1.009],"piv":[[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[180.3,164.9],[180.7,164.7],[180.8,164.6],[180.7,164.7],[180.4,164.9],[180,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[180.5,164.8],[181.3,164.2],[181.9,163.9],[182,163.8],[181.7,164],[181.1,164.4],[180.2,165],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[180,165.2],[181.3,164.3],[182.4,163.5],[183.2,163],[183.4,162.8],[183.2,163],[182.5,163.4],[181.5,164.1],[180.2,165],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2],[179.9,165.2]]}};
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
        <path class="ha-all" fill="url(#ha-h)"/><path class="ha-rim"/><path class="ha-low"/><path class="ha-now"/><path class="ha-ab"/><path class="ha-arc"/><path class="ha-lb"/><path class="ha-lim"/></svg></div>
      <div class="ha-tabs" role="tablist">${EX.map((e, i) => `<button type="button" role="tab" data-ha="${i}"><i></i><span>${e[1]}</span></button>`).join("")}</div>`;
    const $ = q => el.querySelector(q), P = {}; ["all", "rim", "low", "now", "ab", "arc", "lb", "lim"].forEach(k => P[k] = $(".ha-" + k));
    const lab = $(".ha-l"), pc = $(".ha-p"), tabs = [...el.querySelectorAll("[data-ha]")], vids = [...el.querySelectorAll("video")], total = STEPS.reduce((s, x) => s + x[2], 0);
    let cur = 0, t = 0, shown = -1;
    vids.forEach(v => { v.muted = true; });
    const draw = () => {
      const g = GEO[EX[cur][0]], s = state(t), c = pivot(g, t), top = s.half ? s.lim : 1; shown = t;
      P.all.setAttribute("d", pie(g, c, 0, 1)); P.rim.setAttribute("d", "M" + arc(g, c, 0, 1, g.r));
      P.low.setAttribute("d", s.half ? pie(g, c, 0, s.lim) : ""); P.now.setAttribute("d", s.p > .004 ? pie(g, c, 0, s.p) : "");
      const A = "M" + arc(g, c, 0, top, g.r), B = s.half ? `M${c.map(f).join(" ")}L${pt(g, c, ang(g, s.lim), g.r).map(f).join(" ")}` : "";
      P.ab.setAttribute("d", A); P.arc.setAttribute("d", A); P.lb.setAttribute("d", B); P.lim.setAttribute("d", B); // ab/lb: dunkler Rand, damit die Linien auch auf der hellen Figur zu sehen sind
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
