/* Half-Reps als Bewegung: drei kurze Filme (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife, darüber der Fächer mit dem Bewegungsradius.
   Die Filme liegen in assets/half (<übung>.mp4, dazu <übung>.webp als Standbild bis zum Start). Quelle + Anleitung: Ordner „Animation Half-Reps“.
   Ablauf: eine volle Wiederholung, dann halbe im gedehnten Teil, die immer kürzer werden, bis nichts mehr geht.
   Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist. */
(() => {
  const DIR = "/assets/half/", VER = "?v=4", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  // Lage des Fächers: a0/a1 = Winkel gedehnt/oben, r = Größe, ex/ey = Blickrichtung der Kamera, piv = Drehpunkt alle 100 ms
  const GEO = {"leg":{"a0":194,"a1":84,"r":89.1,"ex":[0.829,-0.216],"ey":[-0.005,-1.024],"piv":[[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.3],[154,160.3],[154,160.3],[154,160.2],[154,160.2],[154,160.1],[154,160.1],[154,160],[154,160],[154,159.9],[154,159.9],[154,159.9],[154,159.9],[154,160],[154,160],[154,160],[154,160],[154,160.1],[154,160.1],[154,160.1],[154,160.1],[154,160.2],[154,160.2],[154,160.2],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.2],[154,160],[154,159.9],[154,159.8],[154,159.9],[154,160],[154,160],[154,160],[154,160.1],[154,160.1],[154,160.1],[154,160.2],[154,160.2],[154,160.3],[154,160.3],[154,160.4],[154,160.4],[154,160.4],[154,160.1],[154,159.8],[154,159.5],[154,159.4],[154,159.4],[154,159.6],[154,159.9],[154,160],[154,160],[154,160.1],[154,160.1],[154,160.2],[154,160.2],[154,160.3],[154,160.3],[154,160.4],[154,160.4],[154,160.3],[154,159.8],[154,159.4],[154,159.1],[154,158.9],[154,159],[154,159.3],[154,159.7],[154,160.2],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.3],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4],[154,160.4]]},
    "row":{"a0":199,"a1":308,"r":98.8,"ex":[0.638,0.15],"ey":[-0.005,-0.993],"piv":[[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.5,125.1],[151.7,123.5],[154.4,120.8],[158.5,117.4],[164.4,114.3],[171.7,112],[180,111.1],[188.5,111.5],[196.3,113],[202.5,114.8],[206.4,116.2],[207.7,116.7],[207.6,116.7],[207.7,116.8],[207.8,116.8],[207.6,116.7],[206.3,116.2],[203.7,115.2],[200,114],[195.3,112.8],[189.9,111.7],[184,111.1],[178.1,111.1],[172.3,111.9],[167,113.3],[162.4,115.2],[158.5,117.5],[155.4,119.9],[153.1,122],[151.5,123.8],[150.6,124.9],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[152.1,123.2],[156.2,119.2],[162.7,115],[170.8,112.2],[178.8,111.1],[184.2,111.1],[186.3,111.3],[186.4,111.3],[185.6,111.2],[181.6,111],[175.1,111.4],[167.7,113],[160.7,116.1],[155.4,119.9],[151.9,123.3],[150.4,125.1],[150.3,125.3],[150.3,125.3],[151.4,124.1],[153.7,121.5],[156.7,118.8],[160,116.5],[163.4,114.7],[166,113.6],[167,113.2],[167.9,113],[168.1,112.9],[168,113],[166.1,113.6],[162.2,115.3],[157.6,118.1],[153.6,121.5],[151.1,124.3],[150.3,125.3],[150.3,125.3],[150.4,125.2],[152.2,123.2],[154.1,121.3],[155.6,119.8],[156.3,119.3],[156.5,119],[156.6,119],[155.6,119.8],[153.9,121.2],[153.8,121.3],[153.9,121.2],[153.9,121.2],[153.9,121.3],[153.7,121.4],[152.7,122.4],[151.4,123.9],[150.5,125.1],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3],[150.3,125.3]]},
    "curl":{"a0":222,"a1":113,"r":99.5,"ex":[0.908,-0.063],"ey":[0.0,-1.009],"piv":[[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[180.1,164.9],[180.5,164.7],[180.6,164.6],[180.5,164.7],[180.2,164.9],[179.8,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[180.3,164.8],[181.1,164.2],[181.7,163.9],[181.8,163.8],[181.5,164],[180.9,164.4],[180,165],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.8,165.2],[181.1,164.3],[182.2,163.5],[182.9,163],[183.2,162.9],[183,163],[182.3,163.4],[181.3,164.2],[180,165],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2],[179.7,165.2]]}};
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
