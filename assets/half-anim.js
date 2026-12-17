/* Half-Reps als Bewegung: drei Übungen (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife mit eigener 3D-Figur.
   Die Figur liegt als Einzelbilder in assets/half: *-fest.webp = was sich nicht bewegt, *.webp = 49 Stellungen von gedehnt (0 %) bis ganz oben (100 %).
   Erst eine volle Wiederholung, dann halbe im gedehnten Teil, die immer kürzer werden (HALF), bis nichts mehr geht.
   Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist. */
(() => {
  const N = 49, DIR = "/assets/half/", VER = "?v=1", EX = [["leg", "Beinbeugen"], ["row", "Rudern"], ["curl", "Bizeps-Curls"]];
  // Lage der Bilder und des Fächers: piv = Drehpunkt, a0/a1 = Winkel gedehnt/oben, r = Größe, ex/ey = Blickrichtung der Kamera
  const GEO = {"leg":{"x":54,"y":90,"w":516,"h":380,"c":6,"a0":194,"a1":84,"r":72.308,"ex":[0.97,-0.071],"ey":[0,-0.956],"piv":[[120.7,137.8]]},
    "row":{"x":118,"y":40,"w":486,"h":326,"c":6,"a0":198,"a1":310,"r":73.929,"ex":[0.839,0.104],"ey":[0,-0.982],"piv":[[186.6,91.3],[189.8,89.3],[193.1,87.6],[196.6,86.2],[200.2,85],[203.9,84.2],[207.7,83.8],[211.6,83.6],[215.6,83.7],[219.5,84.1],[223.5,84.9],[227.5,86],[231.4,87.4]]},
    "curl":{"x":196,"y":66,"w":274,"h":418,"c":9,"a0":221,"a1":96,"r":72.692,"ex":[0.914,-0.071],"ey":[0,-0.985],"piv":[[197.6,117.6]]}};
  const HALF = [.7, .55, .4, .25, .1];
  // Ablauf einer Übung: [von, bis, Dauer, halbe?, so weit kommt man in dieser Wiederholung]
  const STEPS = [[0, 0, 450], [0, 1, 1000], [1, 1, 220], [1, 0, 1250], [0, 0, 350, 1, HALF[0]]];
  HALF.forEach((h, i) => STEPS.push([0, h, 680, 1, h], [h, h, 120, 1, h], [h, 0, 360 + 640 * h, 1, h], [0, 0, i < HALF.length - 1 ? 180 : 900, 1, HALF[i + 1] || h]));
  const TOTAL = STEPS.reduce((s, x) => s + x[2], 0);
  const state = t => { let lim = HALF[0];
    for (const s of STEPS) { const to = s[4] || lim; if (t < s[2]) { const k = (1 - Math.cos(Math.PI * t / s[2])) / 2; return {p: s[0] + (s[1] - s[0]) * k, half: !!s[3], lim: lim + (to - lim) * k}; } t -= s[2]; lim = to; }
    return {p: 0, half: true, lim}; };

  const f = n => n.toFixed(1);
  const pivot = (g, p) => { const l = g.piv, x = p * (l.length - 1), i = Math.min(l.length - 1, Math.floor(x)), j = Math.min(l.length - 1, i + 1), k = x - i; return [l[i][0] + (l[j][0] - l[i][0]) * k, l[i][1] + (l[j][1] - l[i][1]) * k]; };
  const pt = (g, c, a, r) => { const w = a * Math.PI / 180, x = Math.cos(w) * r, y = Math.sin(w) * r; return [c[0] + x * g.ex[0] + y * g.ey[0], c[1] + x * g.ex[1] + y * g.ey[1]]; };
  const ang = (g, p) => g.a0 + (g.a1 - g.a0) * p;
  const arc = (g, c, p, q, r) => { const n = Math.max(2, Math.ceil(Math.abs(q - p) * 30)); return Array.from({length: n + 1}, (_, i) => pt(g, c, ang(g, p + (q - p) * i / n), r).map(f).join(" ")).join("L"); };
  const pie = (g, c, p, q) => `M${c.map(f).join(" ")}L${arc(g, c, p, q, g.r)}Z`;

  const pics = {};
  const load = id => pics[id] = pics[id] || Promise.all(["-fest", ""].map(x => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = DIR + id + x + ".webp" + VER; }))).catch(e => { delete pics[id]; throw e; });

  window.halfAnim = (el, opt = {}) => {
    el.classList.add("ha");
    el.innerHTML = `<div class="ha-top"><span class="ha-l"></span><b class="ha-p"></b></div>
      <div class="ha-st" role="img" aria-label="Erst eine volle Wiederholung, dann halbe Wiederholungen im gedehnten Teil, die immer kürzer werden"><canvas width="720" height="484"></canvas>
      <svg viewBox="0 0 360 242" aria-hidden="true"><defs><pattern id="ha-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="rgba(255,255,255,.10)"/><line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,.34)" stroke-width="1.4"/></pattern></defs>
        <path class="ha-all" fill="url(#ha-h)"/><path class="ha-rim"/><path class="ha-low"/><path class="ha-now"/><path class="ha-arc"/><path class="ha-lim"/></svg></div>
      <div class="ha-tabs" role="tablist">${EX.map((e, i) => `<button type="button" role="tab" data-ha="${i}"><i></i><span>${e[1]}</span></button>`).join("")}</div>`;
    const $ = q => el.querySelector(q), cx = $("canvas").getContext("2d"), P = {}; ["all", "rim", "low", "now", "arc", "lim"].forEach(k => P[k] = $(".ha-" + k));
    const lab = $(".ha-l"), pc = $(".ha-p"), tabs = [...el.querySelectorAll("[data-ha]")];
    let cur = 0, t = 0, last = 0, im = null;
    const draw = () => {
      const g = GEO[EX[cur][0]], s = state(t), c = pivot(g, s.p), top = s.half ? s.lim : 1;
      if (im) {
        const x = s.p * (N - 1), i = Math.floor(x), k = x - i, put = n => cx.drawImage(im[1], (n % g.c) * g.w, Math.floor(n / g.c) * g.h, g.w, g.h, g.x, g.y, g.w, g.h);
        cx.clearRect(0, 0, 720, 484); cx.drawImage(im[0], 0, 0); put(i);
        if (k > .02 && i < N - 1) { cx.globalAlpha = k; put(i + 1); cx.globalAlpha = 1; } // zwischen zwei Bildern weich überblenden
      }
      P.all.setAttribute("d", pie(g, c, 0, 1)); P.rim.setAttribute("d", "M" + arc(g, c, 0, 1, g.r));
      P.low.setAttribute("d", s.half ? pie(g, c, 0, s.lim) : ""); P.now.setAttribute("d", s.p > .004 ? pie(g, c, 0, s.p) : "");
      P.arc.setAttribute("d", "M" + arc(g, c, 0, top, g.r)); P.lim.setAttribute("d", s.half ? `M${c.map(f).join(" ")}L${pt(g, c, ang(g, s.lim), g.r).map(f).join(" ")}` : "");
      pc.textContent = Math.round(s.p * 100) + " %";
      const l = s.half ? "Half-Reps" : "Volle Wiederholung"; if (lab.textContent !== l) { lab.textContent = l; el.classList.toggle("half", s.half); }
      tabs[cur].firstElementChild.style.transform = `scaleX(${Math.min(1, t / TOTAL).toFixed(3)})`;
    };
    const open = i => {
      cur = i; t = 0; const id = EX[i][0]; im = null; el.classList.add("ha-w");
      tabs.forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.firstElementChild.style.transform = "scaleX(0)"; });
      return load(id).then(x => { if (cur !== i) return; im = x; last = 0; el.classList.remove("ha-w"); draw(); load(EX[(i + 1) % EX.length][0]).catch(() => {}); }).catch(() => {});
    };
    const step = now => {
      if (!el.isConnected) return;
      if (im) { if (last) t += Math.min(60, now - last); last = now; if (t >= TOTAL) open((cur + 1) % EX.length); else draw(); }
      requestAnimationFrame(step);
    };
    el.addEventListener("click", ev => { const b = ev.target.closest("[data-ha]"); if (b) open(+b.dataset.ha); });
    el.haSet = (i, ms) => open(i).then(() => { t = ms; last = 0; draw(); }); // nur zum Prüfen
    open(0); if (!opt.still) requestAnimationFrame(step);
  };
})();
