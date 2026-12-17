/* Half-Reps als Bewegung: drei selbst gezeichnete Übungen (Beinbeugen, Rudern, Bizeps-Curls) in Dauerschleife.
   Erst eine volle Wiederholung, dann halbe im gedehnten Teil, die immer kürzer werden (HALF), bis nichts mehr geht. Aufruf: halfAnim(element). Läuft nur, solange das Element auf der Seite ist. */
(() => {
  const C = {skin: "#c9d6f2", far: "#6f86bd", line: "#0c1c42", cloth: "#2f62d0", cloth2: "#234a9f", mus: "#f2c14e", hair: "#33426b", pad: "#22376b", padhi: "#30498a", steel: "#4a5f94", dark: "#16274f"};
  const rad = a => a * Math.PI / 180, at = (p, a, l) => [p[0] + Math.cos(rad(a)) * l, p[1] + Math.sin(rad(a)) * l], f = n => n.toFixed(1);
  // Weiche geschlossene Form durch Punkte (Catmull-Rom)
  const blob = p => { const n = p.length, g = i => p[(i + n) % n]; let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < n; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }
    return d + "Z"; };
  // Körperteil entlang der x-Achse: o = Breite oben, u = Breite unten, gleichmäßig verteilt von 0 bis l
  const limb = (l, o, u) => blob([[-o[0] * .8, 0], ...o.map((w, i) => [l * i / (o.length - 1), -w]), [l + o[o.length - 1] * .8, 0], ...u.map((w, i) => [l * i / (u.length - 1), w]).reverse()]);
  const P = (d, fill, x = "") => `<path d="${d}" fill="${fill}" stroke="${C.line}" stroke-width="1.6" stroke-linejoin="round" ${x}/>`;
  const G = (id, inner, x = "") => `<g data-g="${id}" ${x}>${inner}</g>`;
  const rot = (p, a) => `translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})`;
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const bone = (a, b, o, u, fill, extra = "") => `<g transform="${rot(a, ang(a, b))}">${P(limb(len(a, b), o, u), fill)}${extra}</g>`;
  const bar = (a, b, w, c) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  // Kopf im Profil, Blick nach links, Mitte 0/0
  const head = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${P("M-2 10C-1 16 -2 20 -4 25L15 27C13 20 13 14 14 8Z", C.skin)}${P("M-15 -4C-16 -14 -8 -21 2 -21C12 -21 18 -13 17 -3C16 5 12 10 6 12L-3 17C-8 19 -13 17 -13 12L-14 7L-18 3C-18.5 1.5 -16 -1 -15 -4Z", C.skin)}${P("M-15 -8C-15 -18 -6 -24 4 -23C15 -22 20 -13 18 -3C17 2 15 5 12 6L9 -1C8 -6 5 -9 0 -9C-5 -9 -11 -8 -15 -8Z", C.hair)}</g>`;
  const SHOE = "M72 7C78 10 86 9 87 3L89 -20C89 -26 82 -27 80 -22L73 -8Z"; // Zehen zeigen im Liegen zum Boden
  const floor = `<line x1="14" y1="222" x2="346" y2="222" stroke="#27407f" stroke-width="2" stroke-linecap="round"/>`;
  const disc = (r) => `<circle r="${r}" fill="${C.dark}" stroke="#5f78b5" stroke-width="2"/><circle r="${r * .62}" fill="none" stroke="#3a5292" stroke-width="1.5"/><circle r="4" fill="#aebfe6"/>`;

  /* piv = Drehpunkt des Fächers, a0 = gedehnt, a1 = ganz oben, r = Größe */
  const EX = [
    {n: "Beinbeugen", piv: [138, 132], a0: 167, a1: 284, r: 84,
      draw() {
        const K = [138, 132], H = [216, 116], S = [298, 140];
        return floor
          + bar([222, 150], [222, 220], 9, C.steel) + bar([150, 221], [300, 221], 6, C.steel) + bar([150, 158], [222, 172], 6, C.steel)
          + `<g transform="${rot([150, 150], -11)}"><rect x="0" y="-5" width="66" height="13" rx="6" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/></g><g transform="${rot([216, 137], 14)}"><rect x="0" y="-4" width="100" height="13" rx="6" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/></g>`
          + bone([292, 150], [276, 196], [8, 8, 6], [8, 8, 6], C.far) + bone([276, 196], [246, 184], [6, 6, 4], [6, 6, 4], C.far)
          + G("sf", P(limb(74, [9, 8, 6, 6], [11, 14, 8, 6]), C.far) + P(SHOE, C.cloth2))
          + `<g transform="translate(325 138) rotate(84) scale(-1 1)">${head(0, 0, 0)}</g>`
          + bone(H, S, [19, 15, 17, 14], [15, 15, 18, 13], C.cloth)
          + bone(H, K, [15, 17, 15, 11], [23, 21, 17, 12], C.skin, G("m", P(blob([[14, 6], [20, 19], [40, 18.5], [62, 13], [75, 7], [58, 3], [34, 1]]), C.mus)))
          + P(blob([[238, 98], [218, 94], [200, 98], [186, 103], [190, 120], [193, 137], [214, 134], [232, 133], [240, 116]]), C.cloth2)
          + "@FAN@" + G("s", `<line x1="0" y1="0" x2="62" y2="18" stroke="${C.steel}" stroke-width="5" stroke-linecap="round"/>` + P(limb(76, [10, 9, 7, 6.5], [12, 16, 9, 6.5]), C.skin) + P(SHOE, C.cloth) + `<circle cx="62" cy="18" r="10.5" fill="${C.dark}" stroke="#5f78b5" stroke-width="2"/>`)
          + `<circle cx="138" cy="132" r="4" fill="${C.steel}"/>`;
      },
      move(g, p, a) { g("s").setAttribute("transform", rot([138, 132], a)); g("sf").setAttribute("transform", rot([133, 128], a)); bulge(g("m"), p, 42, 6); }},

    {n: "Rudern", piv: [222, 84], a0: 166, a1: 44, r: 78,
      draw() {
        const H = [238, 182], K = [170, 152], F = [118, 196];
        return floor
          + `<g transform="translate(-8 0)"><rect x="22" y="26" width="46" height="194" rx="5" fill="none" stroke="${C.steel}" stroke-width="5"/>` + bar([45, 32], [45, 216], 2, "#33497f")
          + G("w", [0, 1, 2, 3].map(i => `<rect x="30" y="${150 + i * 10}" width="30" height="8" rx="2" fill="#5f78b5"/>`).join(""))
          + [4, 5].map(i => `<rect x="30" y="${150 + i * 10}" width="30" height="8" rx="2" fill="#33497f"/>`).join("") + "</g>"
          + `<g transform="rotate(14 104 196)"><rect x="98" y="168" width="9" height="46" rx="4" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/></g>` + bar([70, 216], [264, 216], 6, C.steel) + bar([242, 206], [242, 216], 10, C.steel)
          + `<rect x="200" y="196" width="74" height="12" rx="6" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/>`
          + `<line data-g="c" y2="118" x2="61" y1="118" stroke="#9db0dc" stroke-width="2"/><circle cx="61" cy="118" r="7" fill="${C.dark}" stroke="#5f78b5" stroke-width="2"/>`
          + G("uf", P(limb(60, [12, 11, 8], [12, 11, 8]), C.far)) + G("ff", P(limb(60, [8, 9, 5], [8, 8, 5]), C.far))
          + bone([232, 180], [164, 148], [16, 15, 11], [16, 13, 11], C.far) + bone([164, 148], [112, 192], [11, 9, 6], [10, 13, 6], C.far)
          + G("hd", head(0, 0, 0))
          + G("t", P("", C.cloth, 'data-g="tp"') + P("", C.mus, 'data-g="mp"'))
          + bone(H, K, [19, 17, 12], [18, 15, 12], C.skin) + P(blob([[254, 174], [236, 164], [214, 156], [204, 153], [198, 166], [196, 180], [218, 192], [240, 201], [256, 198]]), C.cloth2)
          + bone(K, F, [12, 10, 7], [10, 14, 6.5], C.skin) + `<g transform="${rot(F, 0)}">${P("M8 6C6 12 0 14 -5 10L-16 -12C-18 -17 -11 -20 -8 -16L6 -2Z", C.cloth)}</g>`
          + "@FAN@" + G("f", P(limb(62, [10, 11, 6], [9, 9, 5.5]), C.skin)) + G("u", P(limb(62, [15, 14, 9], [15, 13, 9]), C.skin) + P(blob([[-13, 0], [-8, -14], [6, -16.5], [20, -15], [22, 0], [20, 14], [6, 16], [-8, 13]]), C.cloth))
          + G("h", `<rect x="-4" y="-11" width="8" height="22" rx="4" fill="#aebfe6" stroke="${C.line}" stroke-width="1.6"/>` + P(blob([[-7, -6], [2, -8], [8, -4], [8, 5], [1, 8], [-7, 6]]), C.skin));
      },
      move(g, p, a) {
        const H = [238, 182], lean = -13 + 19 * p, turn = (x, y) => { const w = rad(lean), X = x - H[0], Y = y - H[1]; return [H[0] + X * Math.cos(w) - Y * Math.sin(w), H[1] + X * Math.sin(w) + Y * Math.cos(w)]; };
        const S = turn(217 + 7 * p, 84), E = at(S, a, 62), hy = 118, dy = hy - E[1], X = [E[0] - Math.sqrt(62 * 62 - dy * dy), hy], fa = ang(E, X);
        const b = 7 - 11 * p, c = 3 - 8 * p; // b = Rücken rund oder gerade, c = Brust eingefallen oder raus
        g("t").setAttribute("transform", `rotate(${f(lean)} ${H[0]} ${H[1]})`);
        g("tp").setAttribute("d", blob([[206 + c / 2, 76], [214, 66], [230 + b / 3, 64], [246 + b * .7, 72], [254 + b, 92], [255 + b, 120], [252 + b * .5, 150], [256, 176], [250, 194], [228, 196], [214, 186], [212, 160], [204 + c * .7, 130], [200 + c, 100]]));
        g("mp").setAttribute("d", blob([[236 + b * .5 - 2 * p, 78], [247 + b * .7, 86], [252 + b, 104], [251 + b, 126], [246 + b * .5, 148], [238 - 2 * p, 134], [231 + b * .4 - 4 * p, 114], [230 + b * .4 - 4 * p, 92]]));
        const hd = turn(217, 42); g("hd").setAttribute("transform", `translate(${f(hd[0])} ${f(hd[1])}) rotate(${f(4 + lean * .6)})`);
        g("fan").setAttribute("transform", `translate(${f(S[0] - 222)} ${f(S[1] - 84)})`);
        g("u").setAttribute("transform", rot(S, a)); g("f").setAttribute("transform", rot(E, fa)); g("h").setAttribute("transform", `translate(${f(X[0])} ${hy})`);
        g("uf").setAttribute("transform", rot([S[0] - 5, S[1] - 3], a)); g("ff").setAttribute("transform", rot([E[0] - 5, E[1] - 3], fa));
        g("c").setAttribute("x1", f(X[0])); g("w").setAttribute("transform", `translate(0 ${f(-92 * p)})`);
      }},

    {n: "Bizeps-Curls", piv: [158, 138], a0: 141, a1: 268, r: 88,
      draw() {
        const S = [222, 88], E = [158, 138], H = [270, 190];
        return floor
          + bar([196, 150], [196, 220], 9, C.steel) + bar([150, 221], [300, 221], 6, C.steel) + bar([276, 212], [276, 220], 10, C.steel) + bone([222, 194], [258, 214], [10, 10, 6], [10, 11, 6], C.skin) + P("M252 208L262 204C266 212 268 218 264 221L246 221C242 220 243 216 248 215Z", C.cloth) + `<rect x="244" y="204" width="72" height="12" rx="6" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/>`
          + G("ff", P(limb(70, [10, 12, 7, 6], [9, 10, 6, 6]), C.far))
          + `<g transform="translate(206 48) rotate(-12)">${head(0, 0, 0)}</g>`
          + P(blob([[202, 84], [212, 70], [230, 66], [252, 76], [270, 100], [282, 134], [288, 166], [292, 192], [282, 206], [256, 206], [244, 190], [238, 164], [222, 134], [206, 108]]), C.cloth)
          + P(blob([[292, 186], [276, 178], [250, 178], [226, 180], [214, 190], [222, 203], [250, 206], [284, 208]]), C.cloth2)
          + `<g transform="${rot([236, 110], 142)}"><rect x="-4" y="-17" width="104" height="17" rx="8" fill="${C.padhi}" stroke="${C.line}" stroke-width="1.6"/></g>`
          + "@FAN@" + G("f", P(limb(70, [11, 13.5, 8, 6], [10, 11, 7, 6]), C.skin))
          + bone(S, E, [17, 16, 15, 11], [17, 18, 15, 10], C.skin, G("m", P(blob([[20, 4], [26, 15], [42, 17.5], [60, 14], [72, 7], [60, 3], [40, 1]]), C.mus)))
          + `<g transform="${rot(S, 142)}">${P(blob([[-15, 0], [-10, -15], [6, -18.5], [24, -17], [27, 0], [25, 17], [8, 19], [-9, 15]]), C.cloth)}</g>`
          + G("h", disc(21) + P(blob([[-6, -8], [4, -9], [9, -3], [8, 6], [0, 9], [-7, 6]]), C.skin));
      },
      move(g, p, a) { const E = [158, 138]; g("f").setAttribute("transform", rot(E, a)); g("ff").setAttribute("transform", rot([153, 134], a));
        const X = at(E, a, 76); g("h").setAttribute("transform", `translate(${f(X[0])} ${f(X[1])})`); bulge(g("m"), p, 44, 8); }}
  ];
  const bulge = (m, p, x, y) => m.setAttribute("transform", `translate(${x} ${y}) scale(${f(1 - .08 * p)} ${(1 + .16 * p).toFixed(3)}) translate(${-x} ${-y})`); // gedehnt = lang und flach, oben = kurz und dick

  // Ablauf einer Übung: [von, bis, Dauer, halbe?, so weit kommt man in dieser Wiederholung]
  const HALF = [.7, .55, .4, .25, .1];
  const STEPS = [[0, 0, 350], [0, 1, 950], [1, 1, 200], [1, 0, 1150], [0, 0, 300, 1, HALF[0]]];
  HALF.forEach((h, i) => STEPS.push([0, h, 620, 1, h], [h, h, 120, 1, h], [h, 0, 320 + 620 * h, 1, h], [0, 0, i < HALF.length - 1 ? 160 : 900, 1, HALF[i + 1] || h]));
  const TOTAL = STEPS.reduce((s, x) => s + x[2], 0);
  const state = t => { let lim = HALF[0];
    for (const s of STEPS) { const to = s[4] || lim; if (t < s[2]) { const k = (1 - Math.cos(Math.PI * t / s[2])) / 2; return {p: s[0] + (s[1] - s[0]) * k, half: !!s[3], lim: lim + (to - lim) * k}; } t -= s[2]; lim = to; }
    return {p: 0, half: true, lim}; };

  const pie = (c, r, a, b) => { const A = at(c, a, r), B = at(c, b, r); return `M${f(c[0])} ${f(c[1])}L${f(A[0])} ${f(A[1])}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${f(B[0])} ${f(B[1])}Z`; };

  window.halfAnim = (el, opt = {}) => {
    el.classList.add("ha");
    el.innerHTML = `<div class="ha-top"><span class="ha-l"></span><b class="ha-p"></b></div><svg viewBox="0 -14 360 242" role="img" aria-label="Erst eine volle Wiederholung, dann halbe Wiederholungen im gedehnten Teil"></svg>
      <div class="ha-tabs" role="tablist">${EX.map((e, i) => `<button type="button" role="tab" data-ha="${i}"><i></i><span>${e.n}</span></button>`).join("")}</div>`;
    const svg = el.querySelector("svg"), lab = el.querySelector(".ha-l"), pc = el.querySelector(".ha-p"), tabs = [...el.querySelectorAll("[data-ha]")];
    let cur = 0, t = 0, last = 0, g, fan;
    const open = i => {
      cur = i; t = 0; const e = EX[i];
      svg.innerHTML = `<defs><pattern id="ha-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="rgba(255,255,255,.10)"/><line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,.28)" stroke-width="1.4"/></pattern></defs>
        ${e.draw().replace("@FAN@", `<g data-g="fan"><path data-g="all" d="${pie(e.piv, e.r, e.a0, e.a1)}" fill="url(#ha-h)"/><path data-g="low" fill="rgba(79,141,255,.34)"/><path data-g="now"/>
        <line data-g="lim" x1="${f(e.piv[0])}" y1="${f(e.piv[1])}" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 4" stroke-linecap="round"/></g>`)}`;
      const map = {}; svg.querySelectorAll("[data-g]").forEach(x => map[x.dataset.g] = x); g = k => map[k];
      tabs.forEach((b, j) => { b.setAttribute("aria-selected", j === i); b.firstElementChild.style.transform = "scaleX(0)"; });
      draw();
    };
    const draw = () => {
      const e = EX[cur], s = state(t), a = e.a0 + (e.a1 - e.a0) * s.p;
      e.move(g, s.p, a);
      const la = e.a0 + (e.a1 - e.a0) * s.lim, lp = at(e.piv, la, e.r);
      g("low").setAttribute("d", pie(e.piv, e.r, e.a0, la)); g("lim").setAttribute("x2", f(lp[0])); g("lim").setAttribute("y2", f(lp[1]));
      g("now").setAttribute("d", s.p > .004 ? pie(e.piv, e.r, e.a0, a) : ""); g("now").setAttribute("fill", s.half ? "rgba(79,141,255,.80)" : "rgba(255,255,255,.62)");
      g("low").style.opacity = g("lim").style.opacity = s.half ? 1 : 0; g("all").style.opacity = s.half ? .45 : 1;
      pc.textContent = Math.round(s.p * 100) + " %";
      const l = s.half ? "Half-Reps" : "Volle Wiederholung";
      if (lab.textContent !== l) { lab.textContent = l; el.classList.toggle("half", s.half); }
      tabs[cur].firstElementChild.style.transform = `scaleX(${Math.min(1, t / TOTAL).toFixed(3)})`;
    };
    const step = now => {
      if (!el.isConnected) return;
      if (last) t += Math.min(60, now - last); last = now;
      if (t >= TOTAL) open((cur + 1) % EX.length); else draw();
      requestAnimationFrame(step);
    };
    el.addEventListener("click", ev => { const b = ev.target.closest("[data-ha]"); if (b) open(+b.dataset.ha); });
    el.haSet = (i, ms) => { open(i); t = ms; last = 0; draw(); }; // nur zum Prüfen
    open(0); if (!opt.still) requestAnimationFrame(step);
  };
})();
