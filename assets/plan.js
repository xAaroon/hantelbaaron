/* Hantelbaaron – Trainingsplan-App
   Jede Person hat eine eigene Seite (/<name>/index.html), die nur window.PLAN festlegt.
   Dieses Skript baut daraus die komplette App. Einträge liegen im Browser (localStorage)
   und – wenn assets/hb-config.js ausgefüllt ist – zusätzlich online in Supabase.
   Private Pläne (PLAN.remote) stehen nicht im Seitenquelltext, sondern werden mit dem
   persönlichen Code aus der Datenbank geladen. */
"use strict";
function hbMain() {
const P = window.PLAN;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M16 3v3M14.5 4.5h3M20 8v2M19 9h2"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M9 17h6v4H9z"/></svg>'
};
const WD = ["So","Mo","Di","Mi","Do","Fr","Sa"];
const RIR = {
  intro:  {C:[3,3,2], I:[2,2,1]},
  mid:    {C:[2,1,1], I:[1,1,0]},
  hard:   {C:[1,1,0], I:[1,0,0]},
  deload: {C:[3,3,3], I:[3,3,3]}
};
const todayStr = () => new Date().toLocaleDateString("sv-SE"); // JJJJ-MM-TT in Ortszeit

/* ---------- Plan-Helfer ---------- */
const W = P.weeks.length;
const week = w => P.weeks[w - 1];
const exs = (w, d) => (P.blocks[week(w).b] || {})[d] || [];
const nSets = (w, e) => week(w).r === "deload" ? Math.min(e.s, 2) : e.s;
const tech = (w, e) => week(w).x && e.x ? e.x : "";
const rirFor = (w, e, n) => {
  if (Array.isArray(e.q)) return e.q.filter(x => x != null && x !== "").concat(Array(n).fill("–")).slice(0, n); // RIR pro Satz fest vorgegeben
  const b = RIR[week(w).r][e.t]; return n < 3 ? b.slice(-n) : b;
};
const restSec = p => { if (!p || p === "0") return 0; const n = p.replace(/[^\d.\-]/g, "").split("-").map(Number); return Math.round(n.reduce((a, b) => a + b, 0) / n.length * 60); };
const restLabel = p => p === "0" ? "direkt" : p.replace(" min", "′").replace("-", "–");
const topRep = r => Number(String(r).split("-").pop());
const dash = s => String(s).replace("-", "–");
function minutes(w, d) {
  let t = 5;
  for (const e of exs(w, d)) t += nSets(w, e) * (restSec(e.p) / 60 + (e.side ? 1.3 : 0.75)) + Number(String(e.wu).split("-").pop()) * 1.1 + 1;
  return Math.round(t / 5) * 5;
}
const sched = P.schedule; // [[Wochentag, Tag-ID|null], …]
const sessions = []; // chronologische Reihenfolge aller Einheiten
for (let w = 1; w <= W; w++) sched.forEach(([, d]) => { if (d) sessions.push([w, d]); });

/* ---------- Speicher ---------- */
// S["w|Tag"][Übungsname] = {s:[[kg, wdh, erledigt], …], v:"gewählte Alternative"}
let S = {}, ui = {w: 1, i: 0, date: ""};
const k = (w, d) => w + "|" + d;
function fromV1(old) { // altes Format: Einträge nach Position statt Name (Plan bis Dez. 2026)
  const out = {};
  for (const key in old) {
    const [w, d] = key.split("|"); const list = exs(+w, d);
    for (const i in old[key]) {
      const e = list[+i]; if (!e || !Array.isArray(old[key][i])) continue;
      (out[key] = out[key] || {})[e.n] = {s: old[key][i].map(c => c ? [c[0] || "", c[1] || "", !!c[2]] : ["", "", false])};
    }
  }
  return out;
}
try {
  const raw = localStorage.getItem(P.key);
  if (raw) { const o = JSON.parse(raw); S = o.S || {}; Object.assign(ui, o.ui || {}); }
  else if (P.migrateFrom) {
    const old = localStorage.getItem(P.migrateFrom);
    if (old) { const o = JSON.parse(old); S = fromV1(o.S || {}); if (o.ui && o.ui.w) ui.w = o.ui.w; }
  }
} catch (e) {}
ui.w = Math.min(Math.max(1, +ui.w || 1), W);
if (ui.date !== todayStr()) { // neuer Tag → heutigen Wochentag vorwählen
  const t = sched.findIndex(([wd]) => wd === WD[new Date().getDay()]);
  if (t >= 0) ui.i = t;
  ui.date = todayStr();
}
ui.i = Math.min(Math.max(0, +ui.i || 0), sched.length - 1);

function prevRun(w, d, name) { // Werte aus einem früheren Durchgang des Plans (S._prev)
  const en = ((S._prev || {})[k(w, d)] || {})[name];
  const sets = en && (en.s || []).filter(c => c && (c[0] !== "" || c[1] !== ""));
  return sets && sets.length ? {v: en.v, sets} : null;
}
const entry = (w, d, name) => ((S[k(w, d)] || {})[name]) || null;
const cell = (w, d, name, j) => { const en = entry(w, d, name); return (en && en.s[j]) || ["", "", false]; };
const shown = (w, d, e) => { const en = entry(w, d, e.n); return (en && en.v) || e.n; };
function progress(w, d) {
  let tot = 0, ok = 0;
  exs(w, d).forEach(e => { for (let j = 0; j < nSets(w, e); j++) { tot++; if (cell(w, d, e.n, j)[2]) ok++; } });
  return [ok, tot];
}
function lastTime(w, d, label) { // letzte Einheit davor mit derselben (angezeigten) Übung
  const pos = sessions.findIndex(([a, b]) => a === w && b === d);
  for (let x = pos - 1; x >= 0; x--) {
    const [lw, ld] = sessions[x], day = S[k(lw, ld)];
    if (!day) continue;
    for (const name in day) {
      const en = day[name];
      if ((en.v || name) !== label) continue;
      const sets = (en.s || []).filter(c => c && (c[0] !== "" || c[1] !== ""));
      if (sets.length) return {w: lw, d: ld, sets};
    }
  }
  return null;
}

/* ---------- Online-Speicherung (Supabase) ----------
   Persönlicher Link: /<name>/#k=CODE → Code wird auf dem Gerät gemerkt.
   M = Zeitpunkt der letzten Änderung; beim Laden gewinnt der neuere Stand. */
const CFG = window.HB_CONFIG || {};
const CODE_KEY = "hb-" + P.id + "-code";
let M = 0, dirty = false;
try { const o = JSON.parse(localStorage.getItem(P.key) || "{}"); M = +o.m || 0; dirty = !!o.dirty; } catch (e) {}
(() => {
  const m = location.hash.match(/[#&]k=([\w-]+)/);
  if (m) { try { localStorage.setItem(CODE_KEY, m[1]); } catch (e) {} }
  else { let c = ""; try { c = localStorage.getItem(CODE_KEY) || ""; } catch (e) {}
    if (c) history.replaceState(null, "", location.pathname + location.search + "#k=" + c); } // Link bleibt vollständig → „Zum Home-Bildschirm“ speichert ihn mit
})();
const code = () => { try { return localStorage.getItem(CODE_KEY) || ""; } catch (e) { return ""; } };
const online = () => !!(CFG.url && CFG.key && code());
function rpc(fn, body, keepalive) {
  return fetch(CFG.url.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
    method: "POST", keepalive: !!keepalive,
    headers: {"apikey": CFG.key, "Content-Type": "application/json"},
    body: JSON.stringify(Object.assign({p_plan: P.id, p_code: code()}, body))
  }).then(r => r.ok ? r.json() : r.json().catch(() => ({})).then(j => { throw Object.assign(new Error(j.message || r.status), {status: r.status}); }));
}
const hasData = o => o && Object.keys(o).length > 0;
const clock = () => new Date().toLocaleTimeString("de-DE", {hour: "2-digit", minute: "2-digit"});
let upT, upBusy = false, upAgain = false;
function status(t) { const el = $("status"); if (el) el.textContent = t; }
function upload(keepalive) {
  if (!online() || !dirty) return;
  if (upBusy) { upAgain = true; return; }
  upBusy = true; const sentM = M;
  rpc("hb_save", {p_data: {v: 2, m: M, S}}, keepalive)
    .then(() => { if (M === sentM) { dirty = false; writeLocal(); } status("Online gespeichert · " + clock()); })
    .catch(e => status(e.status === 400 || /Zugangscode/.test(e.message) ? "Zugangscode ungültig – Einträge nur auf diesem Gerät." : "Offline – auf diesem Gerät gespeichert, wird später hochgeladen."))
    .finally(() => { upBusy = false; if (upAgain) { upAgain = false; upload(); } });
}
const uploadSoon = () => { clearTimeout(upT); upT = setTimeout(upload, 1200); };
function pull() { // neueren Stand von anderem Gerät holen bzw. eigenen hochladen
  if (!online()) return Promise.resolve();
  return rpc("hb_load", {}).then(r => {
    const d = (r && r.data) || {}, rm = +d.m || 0;
    if (hasData(d.S) && !dirty && (rm > M || !hasData(S))) { // anderes Gerät ist neuer
      const fresh = !hasData(S); S = d.S; M = rm;
      if (fresh) { // erstes Öffnen auf diesem Gerät → bei der aktuellen Woche starten
        let last = 1;
        for (let w = 1; w <= W; w++) if (sched.some(([, x]) => x && hasData(S[k(w, x)]))) last = w;
        ui.w = last < W && sched.every(([, x]) => { if (!x) return true; const [a, b] = progress(last, x); return a === b; }) ? last + 1 : last;
      }
      writeLocal(); render();
    }
    else if (hasData(S) && (dirty || !hasData(d.S) || rm < M)) { if (!M) M = Date.now(); dirty = true; writeLocal(); upload(); return; }
    status("Online gespeichert · " + clock());
  }).catch(e => status(/Zugangscode/.test(e.message) ? "Zugangscode ungültig – Einträge nur auf diesem Gerät." : "Offline – Einträge auf diesem Gerät gespeichert."));
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { clearTimeout(upT); upload(true); }
  else pull();
});

let saveT;
function writeLocal() {
  try { localStorage.setItem(P.key, JSON.stringify({v: 2, m: M, dirty, S, ui})); return true; } catch (e) { return false; }
}
function save(changed) {
  if (changed) { M = Date.now(); dirty = true; }
  if (!writeLocal()) { status("Speichern nicht möglich – bitte Backup kopieren."); return; }
  if (online()) { if (changed) { status("Speichert …"); uploadSoon(); } }
  else status("Gespeichert auf diesem Gerät · " + clock());
}
const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => save(true), 300); };
function setCell(name, j, f, v) {
  const [, d] = sched[ui.i], key = k(ui.w, d);
  S[key] = S[key] || {};
  const en = S[key][name] = S[key][name] || {s: []};
  const c = (en.s[j] || ["", "", false]).slice(); c[f] = v; en.s[j] = c;
}

/* ---------- Grundgerüst ---------- */
const days = P.days;
document.body.innerHTML = `
<header class="hd"><div class="wrap">
  <a class="brand" href="/" aria-label="Hantelbaaron Startseite"><img src="/assets/wappen.svg" alt="" width="30" height="34"><span class="wm"><i>HANTEL</i>BAARON</span></a>
  <h1>${esc(P.title)}</h1>
  <ul class="chips">${P.chips.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
  <div class="weeks" id="weeks" role="tablist" aria-label="Woche"></div>
  <div class="days" id="days" role="tablist" aria-label="Wochentag"></div>
</div></header>
<main class="wrap">
  <div id="view"></div>
  <details class="info"><summary>Dein Wochenplan</summary>
    <div class="wkplan">${sched.map(([wd, d]) => `<b>${wd}</b><span>${d ? esc(days[d].t + " – " + days[d].f) : "Pause"}</span>`).join("")}</div>
    <p>${esc(P.scheduleNote)}</p>
  </details>
  <button class="btn ghost intro-open" id="introopen">Einführung &amp; Erklärungen ansehen</button>
  <div class="status" id="status">Gespeichert auf diesem Gerät</div>
  <a class="foot" href="/"><img src="/assets/wappen.svg" alt="" width="20" height="23"><span>Ein Plan von <b>Hantelbaaron</b></span></a>
</main>
<div id="timer" role="timer" aria-live="polite"><div class="tb"><i id="tbar"></i></div><div class="wrap">
  <div class="t" id="tt">0:00<small id="tl">Pause</small></div>
  <button id="tminus" aria-label="15 Sekunden weniger">−15</button><button id="tplus" aria-label="15 Sekunden mehr">+15</button><button id="tstop">Fertig</button>
</div></div>`;

/* ---------- Ansicht ---------- */
function renderNav() {
  $("weeks").innerHTML = P.weeks.map((x, i) => {
    const w = i + 1, all = sched.every(([, d]) => { if (!d) return true; const [a, b] = progress(w, d); return a === b; });
    return `<button class="wk${w === ui.w ? " on" : ""}${all ? " done" : ""}${x.r === "deload" ? " dl" : ""}" role="tab" aria-selected="${w === ui.w}" data-w="${w}"><b>${w}</b>${esc(x.l)}</button>`;
  }).join("");
  const today = WD[new Date().getDay()];
  $("days").innerHTML = sched.map(([wd, d], i) => {
    let bar = "", full = false;
    if (d) { const [a, b] = progress(ui.w, d); full = a === b; bar = `<span class="bar"><i style="width:${Math.round(a / b * 100)}%"></i></span>`; }
    return `<button class="day${i === ui.i ? " on" : ""}${d ? "" : " off"}${wd === today ? " today" : ""}${full ? " full" : ""}" role="tab" aria-selected="${i === ui.i}" data-i="${i}" aria-label="${wd} ${d ? esc(days[d].t) : "Pause"}">
      <span class="wd">${wd}</span><span class="dn">${d ? esc(days[d].s || days[d].t) : "Pause"}</span>${bar}</button>`;
  }).join("");
  const on = $("weeks").querySelector(".on");
  if (on) on.scrollIntoView({block: "nearest", inline: "center"});
}

function renderRest() {
  const [wd] = sched[ui.i];
  const next = sched.slice(ui.i + 1).concat(sched.slice(0, ui.i + 1)).find(([, d]) => d);
  $("view").innerHTML = `
  <div class="sess"><div class="ey">Woche ${ui.w} · ${wd}</div><h2>Pause</h2></div>
  <div class="restday">${ICON.moon}<h3>Heute wird regeneriert</h3>
    <p>Muskeln wachsen in der Pause, nicht im Training. Gönn dir den Tag.</p>
    <ul>${P.restTips.map(t => `<li>${t}</li>`).join("")}</ul>
    ${next ? `<button class="btn ghost" data-go="${sched.indexOf(next)}">Nächste Einheit ansehen: ${esc(days[next[1]].t)}</button>` : ""}
  </div>`;
}

function renderSession() {
  const w = ui.w, [wd, d] = sched[ui.i], list = exs(w, d), [ok, tot] = progress(w, d), wk = week(w);
  const nSetsTot = list.reduce((a, e) => a + nSets(w, e), 0);
  let h = `<div class="sess"><div class="ey">Woche ${w} · ${wd} · ${esc(wk.l)}</div>
    <h2>${esc(days[d].t)}</h2>
    <div class="meta">${esc(days[d].f)} · ${list.length} Übungen · ${nSetsTot} Sätze · ≈ ${minutes(w, d)} Min</div>
    <div class="pg${ok === tot ? " full" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${ok}" aria-label="Erledigte Sätze"><i style="width:${tot ? ok / tot * 100 : 0}%"></i></div></div>`;
  if (wk.n) h += `<div class="note${wk.r === "deload" ? " gold" : ""}">${wk.n}</div>`;
  if (ok === tot && tot) h += `<div class="doneb">${ICON.trophy}<span>Einheit geschafft – stark! Eintragen hat sich gelohnt.</span></div>`;

  h += list.map((e, i) => {
    const n = nSets(w, e), r = rirFor(w, e, n), tq = tech(w, e), label = shown(w, d, e), lt = lastTime(w, d, label);
    const ss = e.ss ? (list[i + 1] && list[i + 1].ss === e.ss ? 1 : 2) : 0;
    const rs = restSec(e.p);
    let fin = true;
    const pv = prevRun(w, d, e.n);
    const rows = Array.from({length: n}, (_, j) => {
      const c = cell(w, d, e.n, j), prev = lt && lt.sets[j]; if (!c[2]) fin = false;
      return `<div class="set${c[2] ? " ok" : ""}"><span class="n">${j + 1}</span>
        <input inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="${prev && prev[0] ? esc(prev[0]) : "kg"}" aria-label="${esc(label)}, Satz ${j + 1}, Gewicht in kg" data-e="${esc(e.n)}" data-j="${j}" data-f="0" value="${esc(c[0])}">
        <input inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="${prev && prev[1] ? esc(prev[1]) : "Wdh"}" aria-label="${esc(label)}, Satz ${j + 1}, Wiederholungen" data-e="${esc(e.n)}" data-j="${j}" data-f="1" value="${esc(c[1])}">
        <span class="rir" aria-label="RIR ${r[j]}">${r[j]}</span>
        <button class="chk${c[2] ? " on" : ""}" aria-label="Satz ${j + 1} erledigt" aria-pressed="${!!c[2]}" data-e="${esc(e.n)}" data-j="${j}" data-i="${i}">${ICON.check}</button></div>`;
    }).join("");
    const up = lt && lt.sets.length >= n && lt.sets.slice(0, n).every(c => Number(String(c[1]).replace(",", ".")) >= topRep(e.r));
    const tags = [
      `<span class="tag">${e.t === "C" ? "Grundübung" : "Isolation"}</span>`,
      ss ? `<span class="tag ss">Supersatz ${ss === 1 ? "· direkt weiter zur nächsten" : "· mit der vorherigen"}</span>` : "",
      tq ? `<span class="tag x">Letzter Satz: ${esc(tq)}</span>` : "",
      up && wk.r !== "deload" ? `<span class="tag up">↑ Gewicht steigern</span>` : ""
    ].join("");
    return `<article class="ex${fin ? " fin" : ""}${ss === 1 ? " ss1" : ss === 2 ? " ss2" : ""}">
      <div class="top"><span class="num">${i + 1}</span><div class="tt">
        <h3>${esc(label)}${label !== e.n ? `<small>statt ${esc(e.n)}</small>` : ""}</h3>
        <div class="tgt"><b>${n} × ${dash(e.r)}</b> Wdh${e.side ? " pro Seite" : ""} · Aufwärmen ${dash(e.wu)}${rs ? " · Pause " + restLabel(e.p) : ""}</div>
        <div class="tags">${tags}</div></div>
        ${rs ? `<button class="rest" data-rest="${rs}" data-name="${esc(label)}" aria-label="Pausen-Timer starten">${ICON.clock}${restLabel(e.p)}</button>` : ""}</div>
      <div class="sets"><div class="sh" aria-hidden="true"><span>Satz</span><span>kg</span><span>Wdh</span><span>RIR</span><span>✓</span></div>${rows}</div>
      ${lt ? `<div class="last">${lt.w === w ? days[lt.d].t : "Woche " + lt.w}: <b>${esc(lt.sets.map(c => (c[0] || "–") + " kg × " + (c[1] || "–")).join(" · "))}</b></div>` : ""}
      ${pv ? `<div class="last prev">${esc(P.prevLabel || "Letzter Durchgang")}${pv.v && pv.v !== label ? " (" + esc(pv.v) + ")" : ""}: <b>${esc(pv.sets.map(c => (c[0] || "–") + " kg × " + (c[1] || "–")).join(" · "))}</b></div>` : ""}
      <details class="more"><summary>Ausführung &amp; Alternativen</summary>
        <p>${esc(e.h)}</p>
        <div class="alts"><span>Gerät besetzt oder passt nicht? Für diese Einheit tauschen:</span>
          ${[e.n].concat(e.a).map(a => `<button class="alt${a === label ? " on" : ""}" data-e="${esc(e.n)}" data-v="${esc(a)}">${esc(a)}</button>`).join("")}
        </div></details>
    </article>`;
  }).join("");
  $("view").innerHTML = h;
}

function render() {
  renderNav();
  sched[ui.i][1] ? renderSession() : renderRest();
}

/* ---------- Bedienung ---------- */
$("weeks").addEventListener("click", ev => {
  const b = ev.target.closest("[data-w]"); if (!b) return;
  ui.w = +b.dataset.w; save(); render();
});
$("days").addEventListener("click", ev => {
  const b = ev.target.closest("[data-i]"); if (!b) return;
  ui.i = +b.dataset.i; save(); render();
});
$("view").addEventListener("input", ev => {
  const t = ev.target; if (t.dataset.f == null) return;
  setCell(t.dataset.e, +t.dataset.j, +t.dataset.f, t.value.trim()); saveSoon();
});
$("view").addEventListener("keydown", ev => { // „Weiter“ auf der Tastatur springt ins nächste Feld
  if (ev.key !== "Enter" || ev.target.tagName !== "INPUT") return;
  ev.preventDefault();
  const all = [...$("view").querySelectorAll(".set input")], i = all.indexOf(ev.target);
  if (all[i + 1]) all[i + 1].focus(); else ev.target.blur();
});
$("view").addEventListener("click", ev => {
  const go = ev.target.closest("[data-go]");
  if (go) { ui.i = +go.dataset.go; save(); render(); window.scrollTo({top: 0}); return; }

  const c = ev.target.closest(".chk");
  if (c) {
    const name = c.dataset.e, j = +c.dataset.j, [, d] = sched[ui.i], now = !cell(ui.w, d, name, j)[2];
    if (now) { // leere Felder mit den Werten vom letzten Mal füllen
      const row = c.closest(".set"), [kg, rp] = row.querySelectorAll("input");
      if (!kg.value && kg.placeholder !== "kg") setCell(name, j, 0, kg.placeholder);
      if (!rp.value && rp.placeholder !== "Wdh") setCell(name, j, 1, rp.placeholder);
    }
    setCell(name, j, 2, now); save(true);
    const y = window.scrollY; render(); window.scrollTo({top: y});
    if (now) {
      const card = $("view").querySelectorAll(".ex")[+c.dataset.i], r = card && card.querySelector(".rest");
      const [ok, tot] = progress(ui.w, d);
      if (r && ok < tot) startTimer(+r.dataset.rest, r.dataset.name);
    }
    return;
  }
  const alt = ev.target.closest(".alt");
  if (alt) {
    const [, d] = sched[ui.i], key = k(ui.w, d), name = alt.dataset.e, v = alt.dataset.v;
    S[key] = S[key] || {}; const en = S[key][name] = S[key][name] || {s: []};
    if (v === name) delete en.v; else en.v = v;
    save(true); const y = window.scrollY; render(); window.scrollTo({top: y});
    return;
  }
  const r = ev.target.closest(".rest"); if (r) startTimer(+r.dataset.rest, r.dataset.name);
});

/* ---------- Pausen-Timer ---------- */
let tEnd = 0, tLen = 1, tInt, actx;
function beep() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    [0, .28, .56].forEach((t, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = i === 2 ? 1175 : 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(.0001, actx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(.25, actx.currentTime + t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + t + .22);
      o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .25);
    });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
function startTimer(sec, name) {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) {} // iPhone: Ton nur nach Antippen erlaubt
  tLen = sec; tEnd = Date.now() + sec * 1000; $("tl").textContent = "Pause · " + name;
  $("timer").className = "show"; clearInterval(tInt); tick(); tInt = setInterval(tick, 250);
}
function tick() {
  const ms = Math.max(0, tEnd - Date.now()), s = Math.ceil(ms / 1000);
  $("tt").firstChild.nodeValue = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  $("tbar").style.width = (100 - ms / (tLen * 1000) * 100) + "%";
  if (s === 0) { clearInterval(tInt); $("timer").className = "show end"; $("tl").textContent = "Weiter – nächster Satz!"; beep(); }
}
function adjust(sec) {
  if ($("timer").classList.contains("end")) { if (sec < 0) return; tEnd = Date.now(); tLen = sec; $("timer").className = "show"; clearInterval(tInt); tInt = setInterval(tick, 250); }
  else tLen = Math.max(1, tLen + sec);
  tEnd += sec * 1000; tick();
}
$("tplus").addEventListener("click", () => adjust(15));
$("tminus").addEventListener("click", () => adjust(-15));
$("tstop").addEventListener("click", () => { clearInterval(tInt); $("timer").className = ""; });

/* ---------- Einführung (erscheint beim ersten Öffnen, danach über den Button) ---------- */
const TECH = [
  ["Drop-Satz", "Direkt nach dem letzten Satz ca. 25 % Gewicht runter und ohne Pause weiter bis zum Versagen. Bei „2 Drop-Sätzen“ das Ganze ein zweites Mal."],
  ["Myo-Reps", "Nach dem letzten Satz 3–5 tiefe Atemzüge Pause, dann mit demselben Gewicht nochmal 3–5 Wdh. So oft wiederholen, bis keine 3 Wdh mehr gehen (max. 3–4 Runden)."],
  ["Teilwiederholungen gedehnt", "Wenn keine ganze Wdh mehr geht, mit halben Wdh im gedehnten (unteren) Teil der Bewegung weitermachen, bis nichts mehr geht."],
  ["Statisch halten", "Nach der letzten Wdh das Gewicht halten – in der Dehnung bzw. der angegebenen Position, z. B. 30 Sekunden."],
  ["Supersatz", "Zwei Übungen direkt nacheinander, erst danach die Pause. Steht als „Supersatz“ auf der Karte."]
];
const INTRO_KEY = "hb-" + P.id + "-intro";
function intro() {
  const slides = [
    `<div class="ey">Willkommen</div><h2>${esc(P.title)}</h2>
     <p>${P.chips.map(esc).join(" · ")}</p>
     <div class="wkplan">${sched.map(([wd, d]) => `<b>${wd}</b><span>${d ? esc(days[d].t) + (days[d].f ? ` <small>${esc(days[d].f)}</small>` : "") : "Pause"}</span>`).join("")}</div>
     ${P.scheduleNote ? `<p class="mut">${esc(P.scheduleNote)}</p>` : ""}`,
    `<div class="ey">So funktioniert's</div><h2>Dein Plan in Kürze</h2><ul>${P.howto.map(x => `<li>${x}</li>`).join("")}</ul>`,
    `<div class="ey">Intensitätstechniken</div><h2>Mehr aus dem letzten Satz</h2>
     <p>Nur im <b>letzten Satz</b> einer Übung – und nur, wenn die Karte es anzeigt (<span class="tag x">Letzter Satz: …</span>). Zusätzliche Wdh trägst du mit „+“ ein, z. B. <b>8 +4</b>.</p>
     <dl>${TECH.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join("")}</dl>`,
    `<div class="ey">Fast geschafft</div><h2>Leg dir den Plan aufs Handy</h2>
     <p>Mit einem Tipp öffnest du ihn dann wie eine App – ohne App-Store. Wie das geht, steht hier: <a href="/howto/" target="_blank" rel="noopener">Anleitung für iPhone &amp; Android</a></p>
     <p>Alles, was du einträgst, wird automatisch gespeichert – auch wenn du das Handy wechselst. Die Einführung findest du jederzeit wieder unten im Plan.</p>`
  ];
  let i = 0;
  const box = document.createElement("div");
  box.id = "intro"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Einführung");
  document.body.appendChild(box); document.body.classList.add("noscroll");
  const show = () => {
    box.innerHTML = `<div class="in"><div class="dots">${slides.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</div>
      <div class="sl">${slides[i]}</div>
      <div class="nv">${i ? '<button class="btn ghost" data-nav="-1">Zurück</button>' : "<span></span>"}
      <button class="btn" data-nav="1">${i === slides.length - 1 ? "Los geht's" : "Weiter"}</button></div></div>`;
    box.querySelector(".sl").scrollTop = 0;
  };
  box.addEventListener("click", ev => {
    const b = ev.target.closest("[data-nav]"); if (!b) return;
    i += +b.dataset.nav;
    if (i >= slides.length) { try { localStorage.setItem(INTRO_KEY, "1"); } catch (e) {} box.remove(); document.body.classList.remove("noscroll"); return; }
    show();
  });
  show();
}
$("introopen").addEventListener("click", intro);
let introSeen = false; try { introSeen = !!localStorage.getItem(INTRO_KEY); } catch (e) {}
if (!introSeen) intro();

save(); render(); pull();
}

/* ---------- Start: Plan vorbereiten (ggf. privat aus der Datenbank laden) ---------- */
(() => {
  if (!window.PLAN) return; // z. B. 404-Seite ohne Plan
  const P0 = window.PLAN;
  // Kompaktformat: P.base = Übungen je Tag, P.weeks[i].q / .t = RIR bzw. Technik je Woche
  const expand = P => {
    if (!P.base) return P;
    P.blocks = {};
    P.weeks.forEach((wk, i) => {
      const b = "w" + (i + 1); wk.b = b; wk.x = true; P.blocks[b] = {};
      for (const d in P.base) P.blocks[b][d] = P.base[d].map((e, j) => Object.assign({}, e, {q: ((wk.q || {})[d] || [])[j], x: ((wk.t || {})[d] || {})[j] || ""}));
    });
    return P;
  };
  if (!P0.remote) { window.PLAN = expand(P0); hbMain(); return; }
  const CK = "hb-" + P0.id + "-code", PK = "hb-" + P0.id + "-plan", C = window.HB_CONFIG || {};
  const m = location.hash.match(/[#&]k=([\w-]+)/);
  if (m) try { localStorage.setItem(CK, m[1]); } catch (e) {}
  let code = ""; try { code = localStorage.getItem(CK) || ""; } catch (e) {}
  const cached = () => { try { return JSON.parse(localStorage.getItem(PK) || "null"); } catch (e) { return null; } };
  const go = plan => { window.PLAN = expand(Object.assign({}, plan, {id: P0.id})); hbMain(); };
  const msg = t => { document.body.innerHTML = `<main class="wrap" style="padding:48px 18px;text-align:center"><img src="/assets/wappen.svg" alt="" width="48" height="55"><p style="margin-top:16px">${t}</p></main>`; };
  if (!code || !C.url || !C.key) { const c = cached(); return c ? go(c) : msg("Dieser Plan ist privat. Bitte öffne ihn über deinen persönlichen Link."); }
  msg("Plan wird geladen …");
  fetch(C.url.replace(/\/$/, "") + "/rest/v1/rpc/hb_load", {method: "POST", headers: {"apikey": C.key, "Content-Type": "application/json"}, body: JSON.stringify({p_plan: P0.id, p_code: code})})
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => { if (!j || !j.plan) throw 0; try { localStorage.setItem(PK, JSON.stringify(j.plan)); } catch (e) {} go(j.plan); })
    .catch(st => { const c = st === 403 ? null : cached(); c ? go(c) : msg(st === 403 ? "Zugangscode ungültig. Bitte öffne den Plan über deinen persönlichen Link." : "Plan konnte nicht geladen werden – bist du online? Sonst den persönlichen Link nochmal öffnen."); });
})();
