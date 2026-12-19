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
  hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/><path d="M16 3v3M14.5 4.5h3M20 8v2M19 9h2"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M9 17h6v4H9z"/></svg>'
};
const WD = ["So","Mo","Di","Mi","Do","Fr","Sa"];
const RIR = {
  intro:  {C:[3,3,2], I:[2,2,1]},
  mid:    {C:[1,1,1], I:[1,1,0]}, // wenig Volumen: außer Einstieg und Deload jeder Satz RIR 1 oder 0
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
  if (week(w).r === "intro" && Array.isArray(e.qi)) return e.qi.slice(-n); // eigene RIR nur für die Einstiegswoche
  const b = RIR[week(w).r][e.t], q = n <= b.length ? b.slice(-n) : Array(n - b.length).fill(b[0]).concat(b); // mehr als 3 Sätze: vorne mit dem ersten Wert auffüllen
  if (tech(w, e) || (P.last0 && week(w).r === "mid")) q[q.length - 1] = 0; // Technik im letzten Satz heißt: erst bis nichts mehr geht. P.last0 (Rudi): auch Grundübungen schon in den normalen Wochen
  return q;
};
const restSec = p => { if (!p || p === "0") return 0; const n = p.replace(/[^\d.\-]/g, "").split("-").map(Number); return Math.round(n.reduce((a, b) => a + b, 0) / n.length * 60); };
const wuLabel = e => e.wu && e.wu !== "0" ? `<i class="dot"> · </i><span class="wu">${dash(e.wu)} ${e.wu === "1" ? "Aufwärmsatz" : "Aufwärmsätze"}</span>` : "";
const restLabel = p => p === "0" ? "direkt" : p.replace(" min", "′").replace("-", "–");
const topRep = r => Number(String(r).split("-").pop());
const dash = s => String(s).replace("-", "–");
/* Lauf- und WOD-Einheiten: e.m = "run" | "wod", Inhalt je Woche in e.wk[w-1]
   ({n: Name, f: Format, d: [Ablauf-Zeilen], z: Ziel, r: Ergebnis-Art, tm: {up|down}, min, h}) */
const spec = (w, e) => Object.assign({n: e.n, d: [], min: e.min || 40}, (e.wk || [])[w - 1] || {});
const isWorkoutDay = (w, d) => { const l = exs(w, d); return l.length > 0 && l.every(e => e.m); };
const dayKind = d => { for (let w = 1; w <= W; w++) { const l = exs(w, d); if (l.length) return l.every(e => e.m) ? l[0].m : "lift"; } return "lift"; };
function minutes(w, d) {
  let t = 5;
  for (const e of exs(w, d)) t += e.m ? spec(w, e).min - 5 : nSets(w, e) * (restSec(e.p) / 60 + (e.side ? 1.3 : 0.75)) + Number(String(e.wu).split("-").pop()) * 1.1 + 1;
  return Math.round(t / 5) * 5;
}
const sched = P.schedule; // [[Wochentag, Tag-ID|null], …]
const sessions = []; // chronologische Reihenfolge aller Einheiten
for (let w = 1; w <= W; w++) sched.forEach(([, d]) => { if (d) sessions.push([w, d]); });

/* ---------- Speicher ---------- */
// S["w|Tag"][Übungsname] = {s:[[kg, wdh, erledigt, tatsächliche RIR falls anders als geplant, Half-Reps (nur Aarons Plan)], …], v:"gewählte Alternative", t:[[kg, wert, art], …]}
// iv = Zeiten der einzelnen Intervalle beim Lauf ("1:28", …), der Durchschnitt steht wie bisher in s[0][0]
// t = Zusatz zum letzten Satz: Drop-Set (kg + Wdh), Half-Reps (Wdh), statisch halten (Sekunden), Myo-Reps
/* Ton ist seit 16.12.2026 auf Aarons Wunsch komplett aus (Piep, Knopf „Ton an“, Texte im Tutorial).
   Zurückholen: hier true setzen – und den Satz zum Timer auf der Startseite (index.html) anpassen. */
const SOUND = false;
/* Vibration am Pausenende. Android: navigator.vibrate, immer an. iPhone: Webseiten dürfen nicht vibrieren, nur eine Mitteilung löst es aus
   (geht nur in der App vom Home-Bildschirm und erst nach Erlaubnis). Auf Aarons Wunsch von Anfang an eingeschaltet: Die Erlaubnis fragt vibAsk() (erst eigenes Hinweisfenster, dann Apple) beim
   ersten passenden Tippen ab („Training starten“ oder erster Haken), der Knopf unten schaltet nur noch aus und wieder an.
   Seit 17.12.2026 für alle Pläne. */
const VIB = /iPhone|iPad|iPod/.test(navigator.userAgent) && !!navigator.standalone && "Notification" in window && "serviceWorker" in navigator;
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
if (ui.fin) { S._fin = Object.assign({}, ui.fin, S._fin); delete ui.fin; } // früher nur auf dem Handy
ui.i = Math.min(Math.max(0, +ui.i || 0), sched.length - 1);
/* Keine festen Wochentage: Die Einheiten laufen der Reihe nach (Tag 1, 2, 3 …), egal an welchem Wochentag.
   Beim Öffnen springt die App zur nächsten offenen Einheit. */
const dayNo = i => i + 1; // „Tag n“ in der Woche (Pausentage zählen mit)
/* Alle Tage hintereinander (Woche 1 Tag 1 … Woche 12 Tag 7). Nach einer fertigen Einheit kommen die Pausentage,
   die im Plan danach stehen – gezählt ab dem Tag, an dem sie fertig wurde (S._fin, liegt mit in der Datenbank). Danach die nächste Einheit. */
const L = sched.length, slotOf = (w, d) => (w - 1) * L + sched.findIndex(([, x]) => x === d);
const daysSince = t => Math.round((new Date(todayStr()) - new Date(t)) / 864e5);
function goNext() {
  let slot = 0;
  for (let x = sessions.length - 1; x >= 0; x--) {
    const [w, d] = sessions[x], [a, b] = progress(w, d);
    if (!a) continue;
    slot = slotOf(w, d);
    if (a >= b) {
      const nx = sessions[x + 1], gap = nx ? slotOf(nx[0], nx[1]) - slot - 1 : 0, t = (S._fin || {})[k(w, d)];
      const n = t ? daysSince(t) : gap + 1;
      slot = !nx ? slot : n <= 0 ? slot : n <= gap ? slot + n : slotOf(nx[0], nx[1]);
    }
    break;
  }
  ui.w = Math.floor(slot / L) + 1; ui.i = slot % L;
}
function markDone() { // Tag merken, an dem eine Einheit fertig wurde (für die Pausentage danach)
  const [, d] = sched[ui.i]; if (!d) return;
  const key = k(ui.w, d), [a, b] = progress(ui.w, d), f = S._fin = S._fin || {};
  if (a >= b) { if (!f[key]) f[key] = todayStr(); } else delete f[key];
  const ds = S._date = S._date || {}; 
  const any = Object.values(S[key] || {}).some(used) || (S._notes || {})[key]; // alles wieder gelöscht → auch kein Datum
  if (!any) delete ds[key]; else if (!ds[key]) ds[key] = todayStr(); // Tag des ersten Eintrags (für den Verlauf)
}

const entry = (w, d, name) => ((S[k(w, d)] || {})[name]) || null;
const cell = (w, d, name, j) => { const en = entry(w, d, name); return (en && en.s[j]) || ["", "", false]; };
/* Getauschte Übung: gilt ab dann für alle weiteren Einheiten (S._alt, liegt mit in der Datenbank).
   Einheiten, in denen schon etwas eingetragen ist, behalten die Übung, mit der sie gemacht wurden. */
const used = en => en && (en.v || (en.iv || []).some(Boolean) || (en.t || []).some(c => c && (c[0] || c[1])) || (en.s || []).some(c => c && (c[0] !== "" || c[1] !== "" || c[2] || c[3] || c[4])));
const shown = (w, d, e) => { const en = entry(w, d, e.n); return used(en) ? en.v || e.n : (S._alt || {})[e.n] || e.n; };
function progress(w, d) {
  let tot = 0, ok = 0;
  exs(w, d).forEach(e => { for (let j = 0; j < nSets(w, e); j++) { tot++; if (cell(w, d, e.n, j)[2]) ok++; } });
  return [ok, tot];
}
function lastWorkout(w, d, e, name) { // gleiches Workout (z. B. Test) in einer früheren Woche
  for (let x = w - 1; x >= 1; x--) for (const [, dd] of sched) {
    if (!dd) continue;
    for (const f of exs(x, dd)) if (f.m && spec(x, f).n === name) { const c = cell(x, dd, f.n, 0); if (c[0]) return {w: x, c}; }
  }
  return null;
}
const didSet = c => c && (c[1] !== "" || (c[2] && c[0] !== "")); // nur (vor-)eingetragenes Gewicht zählt nicht als gemachter Satz
function lastTime(w, d, label) { // letzte Einheit davor mit derselben (angezeigten) Übung
  const pos = sessions.findIndex(([a, b]) => a === w && b === d);
  for (let x = pos - 1; x >= 0; x--) {
    const [lw, ld] = sessions[x], day = S[k(lw, ld)];
    if (!day) continue;
    for (const name in day) {
      const en = day[name];
      if ((en.v || name) !== label) continue;
      const sets = (en.s || []).filter(didSet);
      if (sets.length) return {w: lw, d: ld, sets, t: en.t || []};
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
function status(t) { const el = $("status"); if (el) el.textContent = /Zugangscode|Offline|nicht möglich/.test(t) ? t : ""; } // nur Probleme anzeigen, Speichern läuft still
function upload(keepalive) {
  if (!online() || !dirty) return;
  if (upBusy) { upAgain = true; return; }
  upBusy = true; const sentM = M;
  rpc("hb_save", {p_data: {v: 2, m: M, S}}, keepalive)
    .then(() => { if (M === sentM) { dirty = false; writeLocal(); } status("Online gespeichert · " + clock()); })
    .catch(e => status(e.status === 400 || /Zugangscode/.test(e.message) ? "Zugangscode ungültig. Einträge nur auf diesem Handy." : "Offline. Wird hochgeladen, sobald du wieder Netz hast."))
    .finally(() => { upBusy = false; if (upAgain) { upAgain = false; upload(); } });
}
const uploadSoon = () => { clearTimeout(upT); upT = setTimeout(upload, 1200); };
function pull() { // neueren Stand von anderem Gerät holen bzw. eigenen hochladen
  if (!online()) return Promise.resolve();
  return rpc("hb_load", {}).then(r => {
    if (window.HB_PK && r && r.plan) { // Plan im Coach-Bereich geändert → merken und einmal neu starten
      const neu = JSON.stringify(r.plan); let alt = ""; try { alt = localStorage.getItem(window.HB_PK) || ""; } catch (e) {}
      if (neu !== alt) { try { localStorage.setItem(window.HB_PK, neu); } catch (e) {} if (window.hbRestart) window.hbRestart("hb-plan-" + [...neu].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)); }
    }
    const d = (r && r.data) || {}, rm = +d.m || 0;
    if (!dirty && (rm > M ? true : hasData(d.S) && !hasData(S))) { // anderes Gerät ist neuer – auch wenn der Plan online bewusst geleert wurde
      const fresh = !hasData(S) || !hasData(d.S); S = d.S || {}; M = rm;
      if (fresh) goNext(); // erstes Öffnen auf diesem Gerät → bei der nächsten offenen Einheit starten
      writeLocal(); render();
    }
    else if (hasData(S) && (dirty || !hasData(d.S) || rm < M)) { if (!M) M = Date.now(); dirty = true; writeLocal(); upload(); return; }
    status("Online gespeichert · " + clock());
  }).catch(e => status(/Zugangscode/.test(e.message) ? "Zugangscode ungültig. Einträge nur auf diesem Handy." : "Offline. Einträge sind auf dem Handy gespeichert."));
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { clearTimeout(upT); upload(true); }
  else pull();
});
// Kein Netz beim Training: Einträge bleiben auf dem Handy und werden nachgeladen, sobald wieder Netz da ist
window.addEventListener("online", () => { if (dirty) upload(); else pull(); });
setInterval(() => { if (dirty && navigator.onLine !== false) upload(); }, 30000);

if (S._vp) delete S._vp; // alte Messwerte zur Fehlersuche (Dez. 2026), werden beim nächsten Speichern entfernt

let saveT;
function writeLocal() {
  try { localStorage.setItem(P.key, JSON.stringify({v: 2, m: M, dirty, S, ui})); return true; } catch (e) { return false; }
}
function save(changed) {
  if (changed) { M = Date.now(); dirty = true; markDone(); }
  if (!writeLocal()) { status("Speichern nicht möglich. Ist der Speicher auf dem Handy voll?"); return; }
  if (online()) { if (changed) { status("Speichert …"); uploadSoon(); } }
  else status("Gespeichert auf diesem Gerät · " + clock());
}
const saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(() => save(true), 300); };
function setCell(name, j, f, v) {
  const [, d] = sched[ui.i], key = k(ui.w, d);
  S[key] = S[key] || {};
  const en = S[key][name] = S[key][name] || {s: []};
  if (!used(en) && (S._alt || {})[name]) en.v = S._alt[name]; // getauschte Übung festhalten
  const c = (en.s[j] || ["", "", false]).slice(); c[f] = v; en.s[j] = c;
}

function setExtra(name, j, f, v, kind) { // Zusatz zum letzten Satz (Drop-Set, Half-Reps …)
  setCell(name, 0, 2, cell(ui.w, sched[ui.i][1], name, 0)[2]); // legt den Eintrag an, falls noch keiner da ist
  const en = S[k(ui.w, sched[ui.i][1])][name], t = en.t = en.t || [];
  for (let x = 0; x < j; x++) if (!t[x]) t[x] = ["", "", kind];
  const c = (t[j] && t[j][2] === kind ? t[j] : ["", "", kind]).slice(); c[f] = v; c[2] = kind; t[j] = c;
}

if (navigator.standalone || matchMedia("(display-mode: standalone)").matches) {
  const R = document.documentElement, sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height);
  R.classList.add("app"); // vom Home-Bildschirm geöffnet
  if (navigator.standalone && sw <= 500 && sh >= 812) { // iPhone ohne Home-Button: Mindestabstand oben, falls iOS 0 meldet
    // Beginnt die Seite schon unter der Statusleiste (hbTop, update.js), darf oben kein Platz dazukommen → Klasse „below“.
    R.style.setProperty("--satmin", [812, 844, 896, 926].includes(sh) ? "47px" : "59px"); R.classList.add("notch");
    const bar = () => { if (innerWidth <= innerHeight) {
      let m = ""; if (performance.now() < 1000) try { m = localStorage.getItem("hb-top") || "0"; } catch (e) {} // direkt beim Start misst iOS falsch → gemerkter Wert
      R.classList.toggle("below", m ? +m > 0 : !!(window.hbTop && hbTop()));
    } };
    bar(); try { localStorage.removeItem("hb-statusbar"); } catch (e) {}
    addEventListener("resize", bar); addEventListener("pageshow", bar); [100, 500, 1500].forEach(t => setTimeout(bar, t));
  }
}
/* ---------- Grundgerüst ---------- */
const days = P.days;
const chev = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const boot = document.querySelector(".boot"); // großes Logo beim Öffnen, bleibt über dem Plan liegen und blendet dann aus
document.body.innerHTML = `
<header class="hd"><div class="wrap">
  <div class="hdrow"><a class="brand" href="/" aria-label="Hantelbaaron Startseite"><img src="/assets/wappen.svg" alt="" width="30" height="34"><span class="wm"><i>HANTEL</i>BAARON</span></a><h1>${esc(P.title)}</h1></div>
  <div class="wkbar"><button id="wprev" class="wa" aria-label="Eine Woche zurück">${chev("M15 5l-7 7 7 7")}</button>
    <button id="wsel" class="wsel" aria-expanded="false" aria-controls="weeks"></button>
    <button id="wnext" class="wa" aria-label="Eine Woche weiter">${chev("M9 5l7 7-7 7")}</button></div>
  <div class="wsegs" id="wsegs" aria-hidden="true"></div>
  <div class="weeks" id="weeks" role="tablist" aria-label="Alle Wochen" hidden></div>
  <div class="days" id="days" role="tablist" aria-label="Trainingstag"></div>
</div></header>
<main class="wrap">
  <div id="view"></div>
  <div class="botbtns${SOUND || VIB ? "" : " two"}"><button class="btn ghost" id="introopen">Tutorial</button><button class="btn ghost" id="histopen" aria-label="Verlauf: vergangene Einheiten">Verlauf</button>${SOUND ? '<button class="btn ghost snd" id="tsnd" aria-pressed="true"></button>' : ""}${VIB ? '<button class="btn ghost snd" id="tvib"></button>' : ""}</div>
  <div class="status" id="status"></div>
  <a class="foot" href="/"><img src="/assets/wappen.svg" alt="" width="20" height="23"><span>Ein Plan von <b>Hantelbaaron</b></span></a>
</main>
<div id="timer" role="timer" aria-live="polite"><div class="tb"><i id="tbar"></i></div><div class="wrap">
  <div class="t" id="tt">0:00<small id="tl">Pause</small></div>
  <button id="tbig" aria-label="Timer groß anzeigen">${chev("M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7")}</button><button id="tpause">Pause</button><button id="tstop">Fertig</button>
</div></div>`;

/* ---------- Ansicht ---------- */
function renderNav() {
  /* Kopf: eine Zeile für die Woche, darunter ein Strich je Woche. Antippen klappt die Übersicht aller Wochen auf. */
  const doneW = P.weeks.map((x, i) => { const w = i + 1; return sched.every(([, d]) => { if (!d) return true; const [a, b] = progress(w, d); return a === b; }); });
  $("wsel").innerHTML = `<span><b>Woche ${ui.w}</b> von ${W}</span><small>${esc(week(ui.w).l)}</small>${chev("M6 9l6 6 6-6")}`;
  $("wprev").disabled = ui.w <= 1; $("wnext").disabled = ui.w >= W;
  $("wsegs").innerHTML = P.weeks.map((x, i) => `<i class="${i + 1 === ui.w ? "on" : doneW[i] ? "done" : x.r === "deload" ? "dl" : ""}"></i>`).join("");
  $("weeks").innerHTML = P.weeks.map((x, i) => {
    const w = i + 1, all = doneW[i];
    return `<button class="wk${w === ui.w ? " on" : ""}${all ? " done" : ""}${x.r === "deload" ? " dl" : ""}" role="tab" aria-selected="${w === ui.w}" data-w="${w}"><b>${w}</b>${esc(x.l)}</button>`;
  }).join("");
  const nx = sessions.find(([w, d]) => { const [a, b] = progress(w, d); return a < b; }) || [];
  $("days").innerHTML = sched.map(([, d], i) => {
    const n = dayNo(i);
    if (!d) return `<button class="day off${i === ui.i ? " on" : ""}" role="tab" aria-selected="${i === ui.i}" data-i="${i}" aria-label="Tag ${n}: Pause"><span class="wd">Tag ${n}</span><span class="dn">Pause</span></button>`;
    const [a, b] = progress(ui.w, d), full = a === b, next = nx[0] === ui.w && nx[1] === d;
    return `<button class="day${i === ui.i ? " on" : ""}${next ? " today" : ""}${full ? " full" : ""}" role="tab" aria-selected="${i === ui.i}" data-i="${i}" aria-label="Tag ${n}: ${esc(days[d].t)}">
      <span class="wd">Tag ${n}</span><span class="dn">${esc(days[d].s || days[d].t)}</span><span class="bar"><i style="width:${Math.round(a / b * 100)}%"></i></span></button>`;
  }).join("");
}

function renderRest() {
  const next = sched.slice(ui.i + 1).concat(sched.slice(0, ui.i + 1)).find(([, d]) => d);
  $("view").innerHTML = `
  <div class="sess"><h2>Pause</h2></div>
  <div class="restday">${ICON.moon}
    ${next ? `<button class="btn ghost" data-go="${sched.indexOf(next)}">Nächste Einheit: ${esc(days[next[1]].t)}</button>` : ""}
  </div>`;
}

const qty = s => esc(s).replace(/^((?:ca\. )?[\d.,]+(?:\s?[–\-×x\/]\s?[\d.,]+)*(?:\s?(?:m|km|kg|Min\.?|Sek\.?|s|Runden?|×))?)(?=\s|$)/, "<b>$1</b>");
/* Ablauf in eigene Kästen teilen: jede Zeile mit „:“ am Ende (Warm-up, Hauptteil, 5 Runden …) beginnt einen neuen Kasten */
function woBlocks(d) {
  const bl = [];
  d.forEach(x => { if (/:$/.test(x) || !bl.length) bl.push({h: /:$/.test(x) ? x.slice(0, -1) : "", l: []}); if (!/:$/.test(x)) bl[bl.length - 1].l.push(x); });
  return bl.map(b => `<div class="wo-b">${b.h ? `<div class="wo-bh">${esc(b.h)}</div>` : ""}<ul class="wo-l">${b.l.map(x => x.startsWith("—")
    ? `<li class="sep">${esc(x.replace(/^—\s*/, ""))}</li>` : `<li>${qty(x)}</li>`).join("")}</ul></div>`).join("");
}
/* Ziel beim Lauf: s.zk = [[Strecke, Meter, von, bis], …] – so viele Sekunden PRO KILOMETER schneller (+) oder langsamer (−) als im 5-km-Tempo.
   Mit der Zeit vom 5-km-Test rechnet die App daraus Pace und ungefähre Zeit je Strecke. Meter 0 = Strecke ist eine Dauer (10 Min), dann nur die Pace.
   Ersetzt den Ziel-Text s.z: „5 × 1200 m · 3:45 /km · ca. 4:30“ sagt schon alles (Aarons Wunsch). */
function paceRows(w, d, e, s) {
  const l = lastWorkout(w, d, e, "5-km-Test"), m = l && /^(\d{1,2}):([0-5]\d)$/.exec(String(l.c[0]).trim()), sec = m ? +m[1] * 60 + +m[2] : 0, k = sec >= 720 && sec <= 2700 ? sec / 5 : 0; // k = Sekunden pro Kilometer
  const x = s.zk.length === 1 && typeof s.iv === "number" ? s.iv + " × " : "", t = s.zk.some(z => z[1]);
  return `<ul class="wo-p${k ? "" : " rel"}"><li class="wo-ph"><span>Ziel</span>${k ? `<span>Pace</span>${t ? "<span>Zeit</span>" : ""}` : "<span>Verglichen mit 5-km-Test</span>"}</li>${s.zk.map(([n, me, a, b]) => {
    const p = Math.round(k - (a + b) / 2);
    return `<li><b>${esc(x + n)}</b>${k ? `<i>${mmss(p)} <small>/km</small></i>${me ? `<i><small>ca.</small> ${mmss(Math.round(me / 1000 * p))}</i>` : ""}`
      : `<span>${a || b ? `${Math.abs(a)}–${Math.abs(b)} Sek/km ${a > 0 ? "schneller" : "langsamer"}` : "gleich schnell"}</span>`}</li>`; }).join("")}</ul>`;
}
/* Intervalle einzeln eintragen: s.iv = Anzahl (10) oder Liste der Strecken (Pyramide). Kleine Felder, die Nummer steht grau drin.
   Der Durchschnitt wird ausgerechnet und ins Ergebnisfeld geschrieben, dort kann man ihn auch weiter selbst eintragen. */
const ivOf = (w, d, e) => (entry(w, d, e.n) || {}).iv || [];
function ivRows(w, d, e, s) {
  if (!s.iv) return "";
  const l = Array.isArray(s.iv) ? s.iv : Array.from({length: s.iv}, (_, j) => j + 1), v = ivOf(w, d, e), n = l.length, pace = resKind(s) === "pace";
  return `<div class="wres-h iv-h" aria-hidden="true"><span>${pace ? "Pace" : "Zeit"} pro Intervall</span></div>
    <div class="wo-iv" style="--n:${n === 10 ? 5 : n === 12 ? 6 : n > 6 ? 4 : n}">${l.map((x, j) => `<span><i>${esc(x)}</i><input inputmode="text" enterkeyhint="next" autocomplete="off" data-res="zt" data-iv="${j}" data-e="${esc(e.n)}" placeholder="${esc(x)}" aria-label="Intervall ${j + 1}${Array.isArray(s.iv) ? `, ${esc(x)} Meter` : ""}" value="${esc(v[j] || "")}"></span>`).join("")}</div>`;
}
const toSec = t => /^\d+(:\d\d){0,2}$/.test(t) ? t.split(":").reduce((a, b) => a * 60 + +b, 0) : 0;
function setIv(t) {
  const d = sched[ui.i][1], name = t.dataset.e, e = exs(ui.w, d).find(x => x.n === name), s = spec(ui.w, e), out = t.closest(".ex").querySelector('.wres [data-f="0"]');
  setCell(name, 0, 2, cell(ui.w, d, name, 0)[2]); // legt den Eintrag an, falls noch keiner da ist
  const en = S[k(ui.w, d)][name], v = en.iv = Array.from({length: Array.isArray(s.iv) ? s.iv.length : s.iv}, (_, j) => (en.iv || [])[j] || ""); v[+t.dataset.iv] = t.value.trim();
  const z = v.map(toSec).filter(Boolean); if (!v.some(Boolean)) delete en.iv;
  if (out) { out.value = z.length ? hms(Math.round(z.reduce((a, b) => a + b, 0) / z.length)) + (resKind(s) === "pace" ? " /km" : "") : ""; setCell(name, 0, 0, out.value); }
}
function renderWorkout(w, d, e, i) {
  const s = spec(w, e), c = cell(w, d, e.n, 0), lw = lastWorkout(w, d, e, s.n), tm = s.tm || {};
  let tbtn = tm.down ? `<button class="wo-t" data-tdown="${tm.down * 60}" data-e="${esc(e.n)}" data-name="${esc(s.n)}">${ICON.clock}Timer ${tm.down}:00 starten</button>`
    : tm.up ? `<button class="wo-t" data-tup="${tm.cap ? tm.cap * 60 : 0}" data-e="${esc(e.n)}" data-name="${esc(s.n)}">${ICON.clock}Stoppuhr starten${tm.cap ? ` <small>Limit ${tm.cap} Min</small>` : ""}</button>` : "";
  // Gestoppte Zeit bleibt gespeichert: ab dort weiterlaufen lassen oder neu starten
  const wt = tbtn && (S._wt || {})[k(w, d)];
  if (wt && !(c[2] && c[0] === mmss(wt))) {
    const open = !c[2] && !(tm.down && wt >= tm.down * 60), fresh = tbtn.replace(/<svg[\s\S]*<\/button>$/, "Neu starten</button>");
    tbtn = `<div class="wo-2">${open ? fresh.replace(" data-name", ` data-from="${wt}" data-name`).replace("Neu starten", `${PLAY}Weiter ab ${mmss(wt)}`) : `<span class="wo-r">${ICON.check}Zeit ${mmss(wt)}</span>`}${fresh}</div>`;
  }
  // Warm-up steht vor dem Namen: der Name gehört direkt über das eigentliche Workout. Format-Schild nur, wenn es nicht schon in einer Überschrift steht. Lauf mit Hauptteil: Name weglassen, steht dort schon
  const cut = s.d[0] === "Warm-up:" ? s.d.findIndex((x, j) => j > 0 && /:$/.test(x)) : 0;
  const wu = cut > 0 ? s.d.slice(0, cut) : [];
  let main = cut > 0 ? s.d.slice(cut) : s.d, chip = s.f || "";
  // Lauf: Art (Intervalle, Schwelle …) steht neben „Hauptteil“
  if (e.m === "run" && chip && main.includes("Hauptteil:")) { main = main.map(x => x === "Hauptteil:" ? `Hauptteil · ${chip}:` : x); chip = ""; }
  const low = chip.toLowerCase();
  if (low && (main.some(x => /:$/.test(x) && x.toLowerCase().includes(low)) || (s.sub || "").toLowerCase().includes(low))) chip = "";
  return `<article class="ex wo ${e.m}${c[2] ? " fin" : ""}">
    ${wu.length ? `<div class="wo-wu">${woBlocks(wu)}</div>` : ""}
    ${chip ? `<div class="wo-hd"><span class="wo-f">${esc(chip)}</span></div>` : ""}
    ${e.m === "run" && main.some(x => x.startsWith("Hauptteil")) ? "" : `<h3 class="wo-n">${esc(s.n)}${s.sub ? ` <small>${esc(s.sub)}</small>` : ""}</h3>`}
    ${woBlocks(main)}
    ${s.zk ? paceRows(w, d, e, s) : s.z ? `<div class="wo-z"><span>Ziel</span>${esc(s.z)}</div>` : ""}
    ${tbtn}${ivRows(w, d, e, s)}
    ${s.r === "Haken" ? `<button class="chk wide${c[2] ? " on" : ""}" aria-label="${esc(s.n)} erledigt" aria-pressed="${!!c[2]}" data-e="${esc(e.n)}" data-j="0" data-i="${i}" data-wo="1">${ICON.check}Geschafft</button>` /* nichts zu messen (Deload): nur abhaken */ : `<div class="wres-h" aria-hidden="true"><span>${esc(s.r || "Ergebnis")}</span><span>Gefühl 1–10</span><span></span></div>
    <div class="wres${c[2] ? " ok" : ""}">
      <input inputmode="text" enterkeyhint="next" autocomplete="off" data-res="${resKind(s)}" placeholder="${esc(s.ph || "z. B. 24:30")}" aria-label="${esc(s.n)}, ${esc(s.r || "Ergebnis")}" data-e="${esc(e.n)}" data-j="0" data-f="0" value="${esc(c[0])}">
      <input inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="–" aria-label="${esc(s.n)}, wie hart war es von 1 bis 10" data-e="${esc(e.n)}" data-j="0" data-f="1" value="${esc(c[1])}">
      <button class="chk${c[2] ? " on" : ""}" aria-label="${esc(s.n)} erledigt" aria-pressed="${!!c[2]}" data-e="${esc(e.n)}" data-j="0" data-i="${i}" data-wo="1">${ICON.check}</button>
    </div>`}
    ${lw ? `<div class="last">Woche ${lw.w}: <b>${esc(lw.c[0])}</b>${lw.c[1] ? ` · Gefühl ${esc(lw.c[1])}` : ""}</div>` : ""}
    ${s.h || e.h ? `<details class="more"><summary>Hinweise</summary><p>${esc(s.h || e.h)}</p></details>` : ""}
  </article>`;
}

/* RIR antippen: eintragen, wie hart der Satz wirklich war. Weicht es ab, steht das Ziel klein darunter. */
const rirCol = v => { const n = parseInt(v, 10); return isNaN(n) ? "" : n <= 1 ? " r-hi" : n === 2 ? " r-mid" : " r-lo"; }; // 0 und 1 rot, 2 orange, ab 3 grün
function rirBtn(name, j, plan, real) {
  const diff = real != null && real !== "" && real !== String(plan);
  return `<button class="rir${diff ? " diff" : ""}${rirCol(diff ? real : plan)}" data-rir="${j}" data-e="${esc(name)}" data-plan="${esc(plan)}" aria-label="Satz ${j + 1}, RIR ${esc(diff ? real : plan)}${diff ? `, Ziel war ${esc(plan)}` : ""}, antippen zum Ändern">${esc(diff ? real : plan)}${diff ? `<small>Ziel ${esc(plan)}</small>` : ""}</button>`;
}
function rirSheet(b) {
  const name = b.dataset.e, j = +b.dataset.rir, plan = b.dataset.plan, w = ui.w, [, d] = sched[ui.i];
  const now = cell(w, d, name, j)[3] || plan, el = document.createElement("div");
  el.id = "rirs"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "RIR ändern");
  el.innerHTML = `<div class="rs"><h3>Satz ${j + 1}: Wie viele wären noch gegangen?</h3>
    <div class="ro">${["0", "1", "2", "3", "4+"].map(v => `<button data-v="${v}" class="${v === now ? "on" : ""}${rirCol(v)}"><b>${v}</b>${v === plan ? "<small>Ziel</small>" : ""}</button>`).join("")}</div></div>`;
  const close = () => { el.remove(); document.removeEventListener("keydown", key); };
  const key = ev => { if (ev.key === "Escape") close(); };
  el.addEventListener("click", ev => {
    const o = ev.target.closest("[data-v]");
    if (o) { setCell(name, j, 3, o.dataset.v === plan ? "" : o.dataset.v); save(true); const y = window.scrollY; render(); window.scrollTo({top: y}); }
    if (o || !ev.target.closest(".rs")) close();
  });
  document.addEventListener("keydown", key); document.body.appendChild(el);
}
/* „↑ KG“ steht neben dem Übungsnamen. Passt es nicht mehr in die Zeile, wird der Name etwas kleiner – die Karte wird nie höher. */
function fitNames() {
  document.querySelectorAll("#view .ex h3 .tag.up").forEach(t => {
    const h = t.parentNode; h.style.fontSize = ""; t.style.display = "none"; const full = h.offsetHeight; t.style.display = "";
    for (let s = 20; h.offsetHeight > full && s >= 15; s--) h.style.fontSize = s + "px";
  });
  fitTargets();
}
/* „2 × 10–12 Wdh · 1–2 Aufwärmsätze“ bleibt einzeilig: auf schmalen Handys alle Zeilen des Tages gleich etwas kleiner.
   Passt eine selbst dann nicht, stehen die Aufwärmsätze sauber darunter. */
function fitTargets() {
  const l = [...document.querySelectorAll("#view .tgt")]; let size = 14;
  l.forEach(x => { x.className = "tgt"; x.style.fontSize = "14px"; });
  const need = l.map(x => x.scrollWidth > x.clientWidth ? Math.floor(14 * x.clientWidth / x.scrollWidth * 10) / 10 : 14);
  need.forEach(n => { if (n >= 12.5) size = Math.min(size, n); });
  l.forEach((x, i) => { x.style.fontSize = size + "px"; x.classList.toggle("two", need[i] < 12.5); });
}
addEventListener("resize", fitNames);
if (document.fonts) document.fonts.ready.then(fitNames);

/* Half-Reps stehen mit im Wdh-Feld des letzten Satzes: „12 | 5“ = 12 volle, 5 halbe. Das Feld teilt sich erst, wenn man im Zahlenfeld auf
   „Half-Reps“ tippt, oder wenn schon welche drinstehen (grau = vom letzten Mal). Am PC ohne Zahlenfeld ist es immer geteilt.
   Gespeichert wie vorher in S[..].t = [["", halbe, "Half-Reps"]]. */
const HALF_ALL = P.id === "aaron"; // Aarons eigener Plan: Half-Reps bei jedem Satz möglich, gespeichert in S[..].s[satz][4]
const tHalf = t => t && t[0] && t[0][2] === "Half-Reps" ? t[0][1] || "" : "";
function halfField(w, d, e, lt, label, ok, full, j, last, plan) { // last = letzter Satz, plan = Half-Reps stehen für diesen Satz im Plan
  const val = plan ? tHalf((entry(w, d, e.n) || {}).t) : cell(w, d, e.n, j)[4] || "", pv = lt ? (lt.sets[j] || [])[4] || (last ? tHalf(lt.t) : "") : "";
  return `<div class="wh${val || (pv && !ok) || !PAD ? " split" : ""}">${full}<input class="half" inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="${esc(pv || (PAD ? "" : "Half"))}" aria-label="${esc(label)}, Satz ${j + 1}, Half-Reps" data-e="${esc(e.n)}" ${plan ? `data-x="0" data-f="1" data-kind="Half-Reps"` : `data-j="${j}" data-f="4"`} data-pv="${esc(pv)}" value="${esc(val)}"></div>`;
}
const HALF_TAG = `<button class="tag x" data-tech="Half-Reps" aria-label="Half-Reps erklären">Half-Reps</button>`;
/* Letzter Satz mit Technik: blauer Rahmen um den Satz. Half-Reps: alles in einer Zeile, sonst darunter die Zeile zum Eintragen */
const nDrops = x => Math.min(4, +(String(x).match(/^(\d+)\s*Drop/i) || [])[1] || 1);
function extraRows(w, d, e, tq, n, label, lt, ok) {
  const kind = kindOf(tq), T = TECH.find(([t]) => t === kind) || [], t = (entry(w, d, e.n) || {}).t || [];
  const tag = kind ? `<button class="tag x" data-tech="${esc(kind)}" aria-label="${esc(kind)} erklären">${esc(T[2])}</button>` : `<span class="tag x">${esc(tq)}</span>`;
  return Array.from({length: kind === "Drop-Set" ? nDrops(tq) : 1}, (_, j, m = nDrops(tq)) => {
    const c = t[j] && t[j][2] === kind ? t[j] : ["", ""], pv = lt && lt.t[j] && lt.t[j][2] === kind ? lt.t[j] : ["", ""];
    const inp = (f, ph, what, mode) => `<input inputmode="${mode}" enterkeyhint="next" autocomplete="off" placeholder="${esc(pv[f] || ph)}" aria-label="${esc(label)}, ${esc(kind || tq)}, ${what}" data-e="${esc(e.n)}" data-x="${j}" data-f="${f}" data-kind="${esc(kind)}" data-pv="${esc(pv[f] || "")}" value="${esc(c[f] || "")}">`;
    return `<div class="set sx${ok ? " ok" : ""}"><span class="n">${kind === "Drop-Set" ? `${n}.${m > 1 ? j + 1 : 5}` : "+"}</span>
      ${kind === "Drop-Set" ? inp(0, "kg", "Gewicht in kg", "decimal") + inp(1, "Wdh", "Wiederholungen", "numeric")
        : `<span class="xt do">${tag}</span>` + inp(1, T[3] || "Wdh", T[3] === "Sek" ? "Sekunden" : "Wiederholungen", kind === "Myo-Reps" ? "text" : "numeric")}
      ${kind === "Drop-Set" ? `<span class="xt">${tag}</span>` : ""}</div>`;
  }).join("");
}

function renderSession() {
  const w = ui.w, [wd, d] = sched[ui.i], list = exs(w, d), [ok, tot] = progress(w, d), wk = week(w);
  const wo = isWorkoutDay(w, d);
  let h = `<div class="sess">
    <div class="sess-t"><div><h2>${esc(days[d].t)}</h2>
    <div class="meta">${wo ? esc(days[d].f || "") : `${list.length} Übungen · ≈ ${minutes(w, d)} Min`}</div></div>
    ${wo ? `<span class="dur" aria-label="Dauer etwa ${minutes(w, d)} Minuten">${ICON.clock}≈ ${minutes(w, d)} Min</span>` : runBtn(k(w, d), ok === tot)}</div>
    <div class="pg${ok === tot ? " full" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${ok}" aria-label="Erledigt"><i style="width:${tot ? ok / tot * 100 : 0}%"></i></div></div>`;

  h += list.map((e, i) => {
    if (e.m) return renderWorkout(w, d, e, i);
    const n = nSets(w, e), r = rirFor(w, e, n), tq = tech(w, e), label = shown(w, d, e), lt = lastTime(w, d, label);
    const ss = e.ss ? (list[i + 1] && list[i + 1].ss === e.ss ? 1 : 2) : 0;
    const rs = restSec(e.p);
    let fin = true; const half = kindOf(tq) === "Half-Reps";
    const zt = e.zeit; // reine Zeit-Übung (z. B. Dead Hang): Zeitfeld statt kg + Wdh, RIR bleibt (Aaron: muss RIR 0 sein, max geben); Zeit steht in s[satz][1]
    const rowL = Array.from({length: n}, (_, j) => {
      const c = cell(w, d, e.n, j), prev = lt && lt.sets[j]; if (!c[2]) fin = false;
      if (zt) return `<div class="set zt${c[2] ? " ok" : ""}"><span class="n">${j + 1}</span>
        <input inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="${prev && prev[1] ? esc(prev[1]) : "Zeit"}" aria-label="${esc(label)}, Satz ${j + 1}, Zeit" data-e="${esc(e.n)}" data-j="${j}" data-f="1" data-res="zt" value="${esc(c[1])}">
        ${rirBtn(e.n, j, r[j], c[3])}
        <button class="chk${c[2] ? " on" : ""}" aria-label="Satz ${j + 1} erledigt" aria-pressed="${!!c[2]}" data-e="${esc(e.n)}" data-j="${j}" data-i="${i}">${ICON.check}</button></div>`;
      const reps = `<input inputmode="numeric" enterkeyhint="next" autocomplete="off" placeholder="${prev && prev[1] ? esc(prev[1]) : "Wdh"}" aria-label="${esc(label)}, Satz ${j + 1}, Wiederholungen" data-e="${esc(e.n)}" data-j="${j}" data-f="1" value="${esc(c[1])}">`;
      return `<div class="set${c[2] ? " ok" : ""}"><span class="n">${j + 1}</span>
        <input inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="${prev && prev[0] ? esc(prev[0]) : "kg"}" aria-label="${esc(label)}, Satz ${j + 1}, Gewicht in kg" data-e="${esc(e.n)}" data-j="${j}" data-f="0" value="${esc(c[0])}">
        ${HALF_ALL || (half && j === n - 1) ? halfField(w, d, e, lt, label, c[2], reps, j, j === n - 1, half && j === n - 1) : reps}
        ${rirBtn(e.n, j, r[j], c[3])}
        <button class="chk${c[2] ? " on" : ""}" aria-label="Satz ${j + 1} erledigt" aria-pressed="${!!c[2]}" data-e="${esc(e.n)}" data-j="${j}" data-i="${i}">${ICON.check}</button></div>`;
    });
    if (zt) {} else if (half) rowL.push(`<div class="lset hr">${rowL.pop()}${HALF_TAG}</div>`);
    else if (tq) rowL.push(`<div class="lset">${rowL.pop()}${extraRows(w, d, e, tq, n, label, lt, cell(w, d, e.n, n - 1)[2])}</div>`);
    const rows = rowL.join("");
    const up = !zt && lt && lt.sets.length >= n && lt.sets.slice(0, n).every(c => Number(String(c[1]).replace(",", ".")) >= topRep(e.r));
    const tags = [
      ss ? `<span class="tag ss">Supersatz</span>` : "",
    ].join("");
    return `<article class="ex${fin ? " fin" : ""}${ss === 1 ? " ss1" : ss === 2 ? " ss2" : ""}">
      <div class="top"><span class="num">${i + 1}</span><div class="tt">
        <h3>${esc(label)}${up && wk.r !== "deload" ? ` <span class="tag up" aria-label="Gewicht erhöhen">↑ KG</span>` : ""}${label !== e.n ? `<small>statt ${esc(e.n)}</small>` : ""}</h3>
        <div class="tgt"><b>${zt ? `${n} × so lange wie möglich` : `${n} × ${dash(e.r)} Wdh`}</b>${e.side ? " pro Seite" : ""}${zt ? "" : wuLabel(e)}</div>
        ${tags ? `<div class="tags">${tags}</div>` : ""}</div>
        ${rs ? `<button class="rest" data-rest="${rs}" data-name="${esc(label)}" aria-label="Pausen-Timer starten">${ICON.clock}${restLabel(e.p)}</button>` : ""}</div>
      <div class="sets"><div class="sh${zt ? " zt" : ""}" aria-hidden="true">${zt ? "<span>Satz</span><span>Zeit</span><span>RIR</span><span></span>" : "<span>Satz</span><span>kg</span><span>Wdh</span><span>RIR</span><span></span>"}</div>${rows}</div>
      <details class="more"><summary>Hinweise &amp; Alternativen</summary>
        <p>${esc(e.h)}</p>
        <div class="alts">
          ${[e.n].concat(e.a).map(a => `<button class="alt${a === label ? " on" : ""}" data-e="${esc(e.n)}" data-v="${esc(a)}">${esc(a)}</button>`).join("")}
        </div></details>
    </article>`;
  }).join("");
  const note = (S._notes || {})[k(w, d)] || ""; // Notizen zum Tag (S._notes, liegt mit in der Datenbank)
  h += `<div class="daynote"><label for="note">Notizen</label><textarea id="note" data-note="1" rows="3" placeholder="z. B. ${{run: "Gegenwind, letzte 2 km schwer", wod: list.some(e => e.m && spec(w, e).r === "Haken") ? "lief gut" : "ab Runde 3 skaliert"}[dayKind(d)] || "Sitz auf Stufe 4, Griff enger"}">${esc(note)}</textarea></div>`;
  $("view").innerHTML = h; fitNames();
}

function render() {
  closePad();
  renderNav();
  sched[ui.i][1] ? renderSession() : renderRest();
  if (PAD) $("view").querySelectorAll('input[inputmode="decimal"],input[inputmode="numeric"]').forEach(x => { x.dataset.pad = x.inputMode === "decimal" ? "kg" : "n"; x.readOnly = true; x.inputMode = "none"; });
  if (PAD) $("view").querySelectorAll(".wres input[data-res],.wo-iv input,.set.zt input[data-res]").forEach(x => { if (x.dataset.res) { x.dataset.pad = x.dataset.res; x.readOnly = true; x.inputMode = "none"; } });
}

/* ---------- Trainingszeit (Krafttage) ----------
   S._run = {k: "w|Tag", t: Startzeit, p: angehalten seit} läuft weiter, auch wenn die App zu ist. S._dur["w|Tag"] = Sekunden des fertigen Trainings.
   Endet von selbst mit dem letzten Haken. Vergessen und nach 4 Stunden noch offen → wird verworfen. */
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>';
const runSec = () => S._run ? Math.max(0, Math.floor(((S._run.p || Date.now()) - S._run.t) / 1000)) : 0;
const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.3"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.3"/></svg>';
const hms = s => { const h = Math.floor(s / 3600), p = x => String(x).padStart(2, "0"); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
const durMin = s => Math.max(1, Math.round(s / 60)) + " Min";
function runBtn(key, full) {
  if (S._run && S._run.k === key) return ""; // Zeit steht unten in der Leiste
  const t = (S._dur || {})[key];
  if (t) return `<button class="dur fin" data-run="fin" aria-label="Trainingszeit ${durMin(t)}">${ICON.check}${durMin(t)}</button>`;
  return full ? "" : `<button class="dur go" data-run="start" >${PLAY}Training starten</button>`;
}
function reRender() { const y = window.scrollY; render(); window.scrollTo({top: y}); runFloat(); }
function runStart(sec) {
  if (S._run) runEnd(); // läuft noch ein anderes Training → beenden und Zeit merken
  const key = k(ui.w, sched[ui.i][1]);
  if (S._dur) delete S._dur[key];
  S._run = {k: key, t: Date.now() - (sec || 0) * 1000}; save(true); reRender();
}
function runEnd() { const x = runSec(); (S._dur = S._dur || {})[S._run.k] = Math.max(1, x); delete S._run; save(true); return x; }
function runHold() { // Training anhalten / weiterlaufen lassen
  const x = S._run; if (!x) return;
  if (x.p) { x.t += Date.now() - x.p; delete x.p; }
  else { x.p = Date.now(); if (!tUp && $("timer").classList.contains("show")) timerClose(); } // laufende Satzpause geht mit aus
  save(true); runFloat();
}
const runTitle = () => { const d = S._run.k.split("|")[1]; return `Training Tag ${sched.findIndex(([, x]) => x === d) + 1} · ${esc((days[d] || {}).t || d)}${S._run.p ? "<small>Angehalten</small>" : ""}`; };
function runSheet(kind) {
  const key = k(ui.w, sched[ui.i][1]), el = document.createElement("div"), live = kind === "open";
  el.id = "rirs"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Trainingszeit");
  el.innerHTML = `<div class="rs"><h3>${live ? runTitle() : kind === "end" ? "Training geschafft" : "Trainingszeit"}</h3>
    <div class="rbig${live ? " rt" : ""}">${live ? hms(runSec()) : durMin((S._dur || {})[key] || 0)}</div>
    <div class="rb">${live ? `<button data-a="go">Weiter</button><button class="red" data-a="stop">Training beenden</button><button class="gh" data-a="drop">Verwerfen</button>`
      : kind === "end" ? '<button data-a="ok">Fertig</button>' : '<button data-a="more">Weiterlaufen lassen</button><button class="gh" data-a="drop">Zeit löschen</button>'}</div></div>`;
  const close = () => { el.remove(); document.removeEventListener("keydown", key_); };
  const key_ = ev => { if (ev.key === "Escape") close(); };
  el.addEventListener("click", ev => {
    const b = ev.target.closest("[data-a]"), a = b && b.dataset.a;
    if (!b && ev.target.closest(".rs")) return;
    close();
    if (a === "stop" && S._run) { runEnd(); reRender(); }
    else if (a === "drop") { if (live) delete S._run; else if (S._dur) delete S._dur[key]; save(true); reRender(); }
    else if (a === "go" && S._run && S._run.p) runHold(); // „Weiter“ lässt ein angehaltenes Training weiterlaufen
    else if (a === "more") runStart((S._dur || {})[key]);
  });
  document.addEventListener("keydown", key_); document.body.appendChild(el);
}
/* Leiste unten, solange das Training läuft. Kommt eine Satzpause dazu, sitzt die Pausenuhr direkt darüber und diese Zeile wird schmal. */
const runBar_ = document.createElement("div"); runBar_.id = "run"; runBar_.hidden = true; runBar_.setAttribute("role", "timer"); runBar_.setAttribute("aria-label", "Training läuft");
runBar_.innerHTML = `<div class="wrap"><div class="t"><div class="tr"><i></i><span class="rt"></span></div><small></small></div><button class="hold"></button><button class="quit" aria-label="Training beenden">${chev("M6 6l12 12M18 6L6 18")}</button></div>`; document.body.appendChild(runBar_);
runBar_.addEventListener("click", ev => { if (!S._run) return; if (ev.target.closest(".hold")) runHold(); else if (ev.target.closest(".quit")) runSheet("open"); }); // nur die Knöpfe reagieren, nicht die ganze Leiste
let runSig = "";
/* Schmal ↔ groß ohne Sprung: Leiste ändert ihre Höhe (wächst nach oben), die Zeit wächst bzw. schrumpft an ihren neuen Platz,
   „Training · …“ gleitet mit, die Knöpfe blenden beim Großwerden ein. Alles relativ zur Oberkante der Leiste gerechnet. */
const runParts = () => [runBar_, runBar_.querySelector(".tr"), runBar_.querySelector("small")];
const runRects = () => runParts().map(e => e.getBoundingClientRect());
function runMorph(a, grow) {
  const b = runRects(), [bar, tr, sm] = runParts(), o = {duration: 480, easing: "cubic-bezier(.25,.8,.3,1)"};
  bar.animate([{height: a[0].height + "px"}, {height: b[0].height + "px"}], o).onfinish = () => { runSig = ""; runFloat(); }; // danach sicherheitshalber neu messen
  const mv = (el, ra, rb, sc) => el.animate([{transform: `translate(${(ra.left - a[0].left) - (rb.left - b[0].left)}px,${(ra.top - a[0].top) - (rb.top - b[0].top)}px)` + (sc ? ` scale(${ra.height / rb.height})` : "")}, {transform: "none"}], o);
  mv(tr, a[1], b[1], true); mv(sm, a[2], b[2]);
  if (grow) bar.querySelectorAll("button").forEach(x => x.animate([{opacity: 0, transform: "scale(.85)"}, {opacity: 1, transform: "none"}], Object.assign({}, o, {delay: 160, fill: "backwards"})));
}
function runFloat() {
  const on = !!S._run, mini = $("timer").classList.contains("show");
  const morph = on && !runBar_.hidden && runBar_.classList.contains("mini") !== mini && runBar_.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const before = morph ? runRects() : null; // Lage vorher merken, dann umschalten und fließend dorthin verwandeln
  runBar_.hidden = !on; runBar_.classList.toggle("mini", mini);
  const rh = on ? runBar_.offsetHeight : 0; // Endhöhe VOR der Verwandlung messen (währenddessen liefert offsetHeight die animierte Höhe → Spalt unter der Pausenleiste)
  if (before) runMorph(before, !mini);
  if (on) { const put = (q, t) => { const n = runBar_.querySelector(q); if (n.textContent !== t) n.textContent = t; };
    put(".rt", hms(runSec())); put("small", (S._run.p ? "Angehalten · " : "Training · ") + (days[S._run.k.split("|")[1]] || {}).t); }
  const held = !!(on && S._run.p), hb = runBar_.querySelector(".hold");
  runBar_.classList.toggle("held", held);
  if (hb.dataset.p !== String(held)) { hb.dataset.p = held; hb.innerHTML = held ? PLAY : PAUSE; hb.setAttribute("aria-label", held ? "Training fortsetzen" : "Training anhalten"); }
  const sig = [on, $("timer").className, innerWidth, innerHeight].join("|"); if (sig === runSig) return; runSig = sig; // sonst würde jede Sekunde die ganze Seite neu berechnet
  document.documentElement.classList.toggle("running", on);
  document.documentElement.style.setProperty("--runh", rh + "px");
  document.documentElement.style.setProperty("--barh", rh + ($("timer").classList.contains("show") ? $("timer").offsetHeight : 0) + "px"); // Platz unter dem Inhalt
}
function runTick() {
  if (S._run && S._run.p && Date.now() - S._run.p > 4 * 36e5) { runEnd(); if (!pad.el) reRender(); } // angehalten und vergessen → Zeit bis dahin zählt
  if (S._run && runSec() > 4 * 3600) { delete S._run; save(true); if (!pad.el) reRender(); }
  if (S._run) { const t = hms(runSec()); document.querySelectorAll(".rt").forEach(x => { if (x.textContent !== t) x.textContent = t; }); }
  runFloat();
}
setInterval(runTick, 1000); addEventListener("resize", runFloat);
new MutationObserver(runFloat).observe($("timer"), {attributes: true, attributeFilter: ["class"]}); // Pausenuhr auf/zu

/* ---------- Eigenes Zahlenfeld (nur Touch-Geräte) ----------
   Die iPhone-Tastatur lässt sich nicht umgestalten. Deshalb sind die Zahlenfelder dort schreibgeschützt (iOS zeigt dann keine Tastatur)
   und wir blenden ein eigenes Feld ein. Freitext (WOD-/Lauf-Ergebnis, Notizen) behält die normale Tastatur. */
const PAD = matchMedia("(pointer:coarse)").matches;
/* Ergebnis bei Lauf und WOD: Art der Eingabe → Sondertaste im Zahlenfeld. Leer = Freitext (z. B. „lief gut“), dafür bleibt die normale Tastatur */
const SEP = {rw: "+", km: ","}; // rd = nur Runden oder Wdh (z. B. Klimmzug-Test): reine Zahl. Skalierung gehört in die Notizen
function resKind(s) {
  const a = s.r || "Zeit", b = s.ph || "24:30";
  return /Notiz/.test(a) ? "" : /Runden \+/.test(a) ? "rw" : /Runden|^Wdh/.test(a) ? "rd" : /\d:\d\d \/km/.test(b) ? "pace" : /\d:\d\d/.test(b) ? "zt" : /\d km/.test(b) ? "km" : "";
}
/* Zeiten tippt man ohne Doppelpunkt: 123 → 1:23, 5534 → 55:34, 10234 → 1:02:34 */
const TIME = {zt: 6, pace: 4}; // so viele Ziffern höchstens
const asTime = z => z.length > 4 ? z.slice(0, -4) + ":" + z.slice(-4, -2) + ":" + z.slice(-2) : z.length > 2 ? z.slice(0, -2) + ":" + z.slice(-2) : z;
const pad = {el: null, inp: null, fresh: false}; // fresh = Wert ist markiert, die erste Ziffer ersetzt ihn
const padScope = x => x.dataset.iv ? x.closest(".wo-iv") : x.closest(".lset") && x.closest(".lset").querySelector(".chk") ? x.closest(".lset") : x.closest(".set,.wres");
const isHalf = x => x.classList.contains("half");
const padNext = x => { if (x.dataset.iv) { const c = x.closest(".ex"); return c.querySelector(`[data-iv="${+x.dataset.iv + 1}"]`) || c.querySelector('.wres [data-f="1"]'); } // nach dem letzten Intervall kommt das Gefühl, der Schnitt steht schon da
  if (isHalf(x)) x = x.closest(".wh").querySelector("input:not(.half)"); const l = [...padScope(x).querySelectorAll("[data-pad]:not(.half)")]; return l[l.indexOf(x) + 1]; }; // zu den Half-Reps geht es nur über den Knopf
/* Geteiltes Wdh-Feld (volle | halbe): Rahmen um das ganze Feld, die Hälfte, in die man schreibt, ist heller. Ohne Half-Reps geht es wieder zu. */
function padWh(x, on) {
  const b = x && x.closest(".wh"); if (!b) return;
  const h = b.querySelector(".half"), act = on && isHalf(x);
  b.classList.toggle("act", on); b.classList.toggle("h", act);
  b.classList.toggle("split", act || h.value !== "" || (h.dataset.pv !== "" && !b.closest(".set").classList.contains("ok")));
}
/* Kurzer Hinweis über dem Zahlenfeld, welche Wiederholungen man gerade einträgt. Verdeckt nie die Zeile, in die man schreibt. */
let noteT;
function padNote(t) {
  const el = document.createElement("div"); el.className = "pnote"; el.setAttribute("role", "status"); el.textContent = t; pad.el.appendChild(el);
  const r = padScope(pad.inp).getBoundingClientRect(), gap = innerHeight - pad.el.offsetHeight - (r.bottom - pad.dy);
  if (gap < el.offsetHeight + 18) el.style.bottom = `calc(100% + ${Math.round(gap + r.height + 8)}px)`;
  clearTimeout(noteT); noteT = setTimeout(() => el.remove(), 1600);
}
const padChk = x => { const b = (x.dataset.iv ? x.closest(".ex") : padScope(x)).querySelector(".chk"); return b && !b.classList.contains("on") ? b : null; };
/* RIR-Reihe über den Ziffern: nur beim Wdh-Feld eines normalen Satzes */
const padRir = x => x.dataset.pad === "kg" ? null : x.closest(".set") && x.closest(".set").querySelector("[data-rir]");
function padRirMark() {
  const b = pad.inp && padRir(pad.inp); if (!b) return;
  const now = cell(ui.w, sched[ui.i][1], b.dataset.e, +b.dataset.rir)[3] || b.dataset.plan;
  pad.el.querySelectorAll("[data-r]").forEach(o => { o.classList.toggle("on", o.dataset.r === now); o.setAttribute("aria-pressed", o.dataset.r === now); });
}
function padRirSet(v) {
  const b = padRir(pad.inp); if (!b) return;
  const name = b.dataset.e, j = +b.dataset.rir, plan = b.dataset.plan;
  setCell(name, j, 3, v === plan ? "" : v); save(true);
  b.outerHTML = rirBtn(name, j, plan, v === plan ? "" : v); padRirMark(); // nur den Knopf tauschen, das Zahlenfeld bleibt offen
}
/* Die ganze Übung (Name bis letzter Satz) steht knapp über dem Zahlenfeld, egal wo man sie angetippt hat.
   Ist der Bildschirm dafür zu klein, zählt die Zeile, in die man gerade schreibt.
   Eigene Bewegung statt scrollBy("smooth"): iOS bricht die sonst ab, wenn sich die Seitenhöhe gerade ändert. */
let padMove = 0, padVel = 0; // padVel = Tempo der laufenden Bewegung in px/s
/* Weich zum Ziel gleiten wie eine gedämpfte Feder: sanft anfahren, sanft bremsen. Kommt mittendrin ein neues Ziel, läuft sie ohne Stopp weiter.
   Verpasst das Handy ein Bild (z. B. weil gerade die Seite neu aufgebaut wird), springt sie nicht hinterher. w = Tempo, größer ist schneller */
function glide(to, w, end) {
  const id = ++padMove; let x = window.scrollY, v = padVel, t = 0;
  if (Math.abs(to - x) < 2) { padVel = 0; if (end) end(); return; }
  const step = now => {
    if (id !== padMove) return;
    if (t) {
      const dt = Math.min(now - t, 34) / 1000, d = x - to, c = v + w * d, e = Math.exp(-w * dt);
      x = to + (d + c * dt) * e; padVel = v = (v - w * c * dt) * e;
      if (Math.abs(x - to) < .5 && Math.abs(v) < 30) { padVel = 0; window.scrollTo(0, to); if (end) end(); return; }
      window.scrollTo(0, x);
    }
    t = now; requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* Der Platz fürs Zahlenfeld unter der Seite geht erst weg, wenn er nicht mehr zu sehen ist. Sonst springt die Seite bei den letzten Übungen. */
const padExtra = () => parseFloat(document.body.style.paddingBottom) || 0;
const pageEnd = () => Math.max(0, document.documentElement.scrollHeight - innerHeight - (pad.el ? 0 : padExtra()));
function padFree() {
  if (pad.el || !padExtra()) return;
  const max = pageEnd(), off = () => { if (!pad.el) document.body.style.paddingBottom = ""; };
  window.scrollY <= max + 1 ? off() : glide(max, 14, off);
}
function padH() { // Höhe des Zahlenfelds beim Gewicht, auch wenn es gerade zu ist
  const t = document.createElement("div"); t.id = "pad"; t.style.visibility = "hidden"; t.innerHTML = `<div class="pk">${"<button></button>".repeat(16)}</div>`;
  document.body.appendChild(t); const h = t.offsetHeight; t.remove(); return h;
}
function padScroll(inp) { // inp = Übung nur schon passend hinschieben (nach dem letzten Haken der vorigen), das Zahlenfeld bleibt zu
  const h = inp ? padH() : pad.el.offsetHeight, sc = padScope(inp || pad.inp), same = !inp && pad.card === sc.closest(".ex"); if (!inp) pad.card = sc.closest(".ex");
  if (!inp) document.body.style.paddingBottom = h + 72 + "px"; // etwas Reserve, damit auch die letzte Übung hoch genug rutschen kann
  const from = window.scrollY, max = pageEnd();
  const lim = innerHeight - h - 8, // Karten haben 12 px Abstand: so ist die nächste Übung ganz hinter dem Zahlenfeld, auch wenn die RIR-Reihe dazukommt oder wegfällt
    top = Math.max(8, parseFloat(getComputedStyle(document.querySelector(".hd")).paddingTop) - 8); // top = unter der Statusleiste
  const ex = sc.closest(".ex:not(.wo)"), row_ = sc.getBoundingClientRect(); let by = row_.bottom - lim;
  if (ex) {
    const a = ex.getBoundingClientRect(), sets = ex.querySelector(".sets").getBoundingClientRect().bottom + 8, room = lim - top;
    if (a.height <= room) by = a.bottom - lim; // ganze Karte passt
    else if (sets - a.top <= room) by = a.top - top; // ohne „Hinweise“
    else by = Math.max(a.top - top, row_.bottom - lim); // oben anfangen, aber die Zeile muss zu sehen sein
  }
  else { // Lauf/WOD: ganze Karte samt „Hinweise“ über dem Zahlenfeld. Sind die lang aufgeklappt, bleiben Feld und Überschrift trotzdem im Bild
    const wo = sc.closest(".ex.wo"), air = wo && wo.nextElementSibling && wo.nextElementSibling.matches(".ex") ? 0 : 10; // Luft unter der letzten Karte
    if (wo) by = Math.max(by, Math.min(wo.getBoundingClientRect().bottom + air - lim, row_.top - 44 - top));
  }
  const to = Math.max(0, Math.min(max, from + by)); pad.dy = to - from;
  glide(to, inp ? 12 : same ? 20 : 17, padFree);
}
["touchstart", "wheel"].forEach(t => document.addEventListener(t, ev => { if (!ev.target.closest || !ev.target.closest("#pad")) { padMove++; padVel = 0; if (!pad.el && padExtra()) setTimeout(padFree, 700); } }, {passive: true})); // selbst scrollen geht vor
/* Beim Verlassen des Feldes sauber machen: 1730 → 17:30, „22 + “ → 22, Einheit anhängen */
function padTidy() {
  const x = pad.inp, k = x && x.dataset.res; if (!x || !x.value || (!k && !/,$/.test(x.value))) return; // Gewicht „102,“ → 102
  let v = x.value.replace(/\s*\+\s*$/, "").replace(/[:,]$/, "");
  if (k === "km" && /^[\d,]+$/.test(v)) v += " km";
  if (k === "pace" && /^\d+:\d\d$/.test(v)) v += " /km";
  if (v !== x.value) { x.value = v; x.dispatchEvent(new Event("input", {bubbles: true})); }
}
function closePad() {
  if (!pad.el) return;
  padTidy();
  if (pad.inp) { pad.inp.classList.remove("pf", "fresh"); padWh(pad.inp, false); }
  pad.el.remove(); pad.el = pad.inp = pad.card = null; padMove++; padVel = 0; padFree();
}
function openPad(x) {
  if (pad.inp === x) return;
  const act = document.activeElement; if (act && act !== x && /^(INPUT|TEXTAREA)$/.test(act.tagName)) act.blur(); // sonst sind zwei Felder gleichzeitig aktiv und die iPhone-Tastatur bleibt offen
  padTidy();
  const was = pad.inp; if (was) { was.classList.remove("pf", "fresh"); padWh(was, false); }
  if (!pad.el) {
    pad.el = document.createElement("div"); pad.el.id = "pad"; pad.el.setAttribute("role", "group"); pad.el.setAttribute("aria-label", "Zahlenfeld");
    pad.el.addEventListener("pointerdown", ev => { const b = ev.target.closest("[data-k]"); if (b) { ev.preventDefault(); b.dataset.t = "1"; padKey(b.dataset.k); } });
    pad.el.addEventListener("mousedown", ev => ev.preventDefault());
    pad.el.addEventListener("touchstart", () => {}, {passive: true}); // sonst zeigt iOS das Drücken der Tasten nicht
    pad.el.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.r) return padRirSet(b.dataset.r);
      if (b.dataset.a === "half") { const i = pad.inp; return openPad(i.closest(".wh").querySelector(isHalf(i) ? "input:not(.half)" : ".half")); }
      if (b.dataset.a === "rir") return intro("rirs"); // Erklärung öffnen, Zahlenfeld bleibt dahinter offen
      if (b.dataset.k) { if (!b.dataset.t) padKey(b.dataset.k); delete b.dataset.t; return; } // ohne Zeigergerät (Vorlesefunktion)
      b.dataset.a === "go" ? padGo() : closePad();
    });
    document.body.appendChild(pad.el);
  }
  fol = {inp: null, list: []};
  pad.inp = x; pad.fresh = x.value !== ""; x.classList.add("pf"); x.classList.toggle("fresh", pad.fresh); padWh(x, true);
  const kg = x.dataset.pad === "kg", nx = padNext(x), ck = !nx && padChk(x), sep = SEP[x.dataset.res], hf = isHalf(x);
  const n = v => `<button data-k="${v}">${v}</button>`, ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  // Rechte Spalte von oben: schließen, löschen, Sondertaste (Komma, plus oder Half-Reps), weiter. Ohne Sondertaste ist „löschen“ doppelt so hoch
  const key = v => `<button class="fn c3 sep" data-k="${v}" aria-label="${v === "+" ? "plus" : "Komma"}">${v}</button>`;
  const mid = x.closest(".wh") ? `<button class="c3 hb${hf ? " on" : ""}" data-a="half" aria-pressed="${hf}">Half-Reps</button>` : kg ? key(",") : sep ? key(sep) : "";
  pad.el.innerHTML = `${padRir(x) ? `<div class="pr">${["0", "1", "2", "3", "4+"].map(v => `<button data-r="${v}" class="${rirCol(v).trim()}" aria-label="RIR ${v}"><i>${v}</i></button>`).join("")}<button class="q" data-a="rir" aria-label="Was bedeutet RIR?"><i>?</i></button></div>` : ""}<div class="pk">
    ${n(1)}${n(2)}${n(3)}<button class="fn c1" data-a="close" aria-label="Zahlenfeld schließen">${ic("M4 3.5h16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 13V5A1.5 1.5 0 0 1 4 3.5zM6.5 7.2h.01M10.2 7.2h.01M13.8 7.2h.01M17.5 7.2h.01M8 10.9h8M9 18.2l3 3 3-3")}</button>
    ${n(4)}${n(5)}${n(6)}<button class="fn c2${mid ? "" : " lang"}" data-k="del" aria-label="Löschen">${ic("M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7zM12 9.5l5 5M17 9.5l-5 5")}</button>
    ${n(7)}${n(8)}${n(9)}${mid}
    ${n(0)}<button class="go" data-a="go"${nx ? ">Weiter" : ` aria-label="${ck ? "Fertig und abhaken" : "Fertig"}">${ICON.check}`}</button></div>`;
  padRirMark();
  padScroll();
  if (isHalf(x)) padNote("Jetzt Half-Reps eintragen");
  else if (was && isHalf(was) && was.closest(".wh") === x.closest(".wh")) padNote("Jetzt volle Wiederholungen eintragen");
}
function padKey(key) {
  const x = pad.inp; if (!x) return;
  const at = x.getBoundingClientRect(); if (at.top < 0 || at.bottom > pad.el.getBoundingClientRect().top) padScroll(); // weggescrollt und weitergetippt → zurück zum Feld
  const kg = x.dataset.pad === "kg", ten = !!x.closest(".wres") && !x.dataset.res; let v = x.value;
  const res = x.dataset.res === "rd" ? "" : x.dataset.res;
  if (key === "del") v = pad.fresh ? "" : TIME[res] ? asTime(v.replace(/\D/g, "").slice(0, -1)) : res ? v.replace(/( \+ | \/km| km|.)$/, "") : v.slice(0, -1);
  else if (TIME[res]) { const z = pad.fresh ? "" : v.replace(/\D/g, ""); if (!/^\d$/.test(key) || z.length >= TIME[res]) return; v = asTime(z + key); }
  else if (res) {
    const sep = SEP[res]; if (pad.fresh) v = "";
    if (key === sep) { if (!v || /[:,+] ?$/.test(v) || (v.split(sep).length > (sep === ":" ? 2 : 1))) return; v += sep === "+" ? " + " : sep; }
    else v += key;
    if (v.length > 14) return;
  }
  else {
    if (pad.fresh) v = "";
    if (key === ",") v = /[.,]/.test(v) ? v : (v || "0") + ",";
    else v = v === "0" ? key : v + key;
    if (ten && +v > 10) v = key;
    if (v.length > (kg ? 6 : 3)) return;
  }
  pad.fresh = false; x.classList.remove("fresh");
  if (v !== x.value) { x.value = v; x.dispatchEvent(new Event("input", {bubbles: true})); }
}
function padGo() { const x = pad.inp, n = padNext(x), c = padChk(x); if (n) return openPad(n); closePad(); if (c) c.click(); }
if (PAD) {
  $("view").addEventListener("mousedown", ev => { if (ev.target.closest("[data-pad]")) ev.preventDefault(); }); // kein Fokus, also auch keine iOS-Leiste
  $("view").addEventListener("focusin", ev => { if (ev.target.dataset.pad) { const x = ev.target; openPad(x); x.blur(); } });
  // Offenes Zahlenfeld: Tippen daneben schließt nur und löst sonst nichts aus. Ausnahme: ein anderes Zahlenfeld, dahin wird gewechselt.
  const outside = t => pad.el && t.closest && !t.closest("#pad,[data-pad],#intro");
  document.addEventListener("mousedown", ev => { if (outside(ev.target)) ev.preventDefault(); }, true); // Textfelder bekommen so keinen Fokus
  document.addEventListener("click", ev => {
    if (outside(ev.target) && ev.target.closest("#view .chk")) { closePad(); return; } // Haken geht auch bei offenem Zahlenfeld und schließt es
    if (outside(ev.target)) { ev.preventDefault(); ev.stopImmediatePropagation(); closePad(); runFloat(); } }, true);
  document.addEventListener("click", ev => { const x = ev.target.closest && ev.target.closest("[data-pad]"); if (x) openPad(x); });
  document.addEventListener("keydown", ev => { // angeschlossene Tastatur (iPad)
    if (!pad.el || ev.metaKey || ev.ctrlKey) return;
    const m = {Backspace: "del", ".": ","}[ev.key] || ev.key;
    if (/^\d$/.test(m) || m === "del" || (m === "," && pad.inp.dataset.pad === "kg") || (m.length === 1 && m === SEP[pad.inp.dataset.res])) padKey(m);
    else if (m === "Enter") padGo(); else if (m === "Escape") closePad(); else return;
    ev.preventDefault(); ev.stopPropagation();
  }, true);
}

/* ---------- Bedienung ---------- */
const weekList = open => { $("weeks").hidden = !open; $("wsel").setAttribute("aria-expanded", open); };
$("wsel").addEventListener("click", () => weekList($("weeks").hidden));
$("wprev").addEventListener("click", () => { if (ui.w > 1) { ui.w--; save(); render(); } });
$("wnext").addEventListener("click", () => { if (ui.w < W) { ui.w++; save(); render(); } });
$("weeks").addEventListener("click", ev => {
  const b = ev.target.closest("[data-w]"); if (!b) return;
  ui.w = +b.dataset.w; weekList(false); save(); render();
});
$("days").addEventListener("click", ev => {
  const b = ev.target.closest("[data-i]"); if (!b) return;
  ui.i = +b.dataset.i; save(); render();
});
$("view").addEventListener("input", ev => {
  const t = ev.target;
  if (t.dataset.note) { const nk = k(ui.w, sched[ui.i][1]), n = S._notes = S._notes || {};
    if (t.value.trim()) n[nk] = t.value; else delete n[nk]; saveSoon(); return; }
  if (t.dataset.iv) { setIv(t); saveSoon(); return; }
  if (t.dataset.f == null) return;
  if (t.dataset.x != null) setExtra(t.dataset.e, +t.dataset.x, +t.dataset.f, t.value.trim(), t.dataset.kind);
  else {
    const v = t.value.trim(), fol = t.dataset.f === "0" && !t.closest(".wres") ? followers(t) : [];
    setCell(t.dataset.e, +t.dataset.j, +t.dataset.f, v);
    fol.forEach(x => { x.value = v; setCell(x.dataset.e, +x.dataset.j, 0, v); });
  }
  saveSoon();
});
$("view").addEventListener("change", ev => { const t = ev.target; if (t.dataset.res === "zt" && /^\d{3,6}$/.test(t.value)) { t.value = asTime(t.value); t.dispatchEvent(new Event("input", {bubbles: true})); } }); // am PC auch ohne Doppelpunkt
/* Gewicht gilt auch für die folgenden Sätze: für alle direkt danach, die noch offen sind und leer waren oder dasselbe Gewicht hatten.
   Wird einmal beim ersten Tippen in ein Feld festgelegt, damit Zwischenstände („8“ auf dem Weg zu „80“) nichts durcheinanderbringen. */
let fol = {inp: null, list: []};
function followers(t) {
  if (fol.inp === t) return fol.list;
  const [, d] = sched[ui.i], name = t.dataset.e, old = cell(ui.w, d, name, +t.dataset.j)[0], list = [];
  const all = [...t.closest(".sets").querySelectorAll('input[data-f="0"][data-j]')].filter(x => +x.dataset.j > +t.dataset.j);
  for (const x of all) { const c = cell(ui.w, d, name, +x.dataset.j); if (c[2] || (c[0] !== "" && c[0] !== old)) break; list.push(x); }
  fol = {inp: t, list}; return list;
}
$("view").addEventListener("focusin", () => { fol = {inp: null, list: []}; });
$("view").addEventListener("keydown", ev => { // „Weiter“ auf der Tastatur springt ins nächste Feld
  if (ev.key !== "Enter" || ev.target.tagName !== "INPUT") return;
  ev.preventDefault();
  const all = [...$("view").querySelectorAll(".set input, .wo-iv input, .wres input")], i = all.indexOf(ev.target);
  if (all[i + 1]) all[i + 1].focus(); else ev.target.blur();
});
$("view").addEventListener("click", ev => {
  const go = ev.target.closest("[data-go]");
  if (go) { ui.i = +go.dataset.go; save(); render(); window.scrollTo({top: 0}); return; }

  const rb = ev.target.closest("[data-rir]"); if (rb) return rirSheet(rb);
  const ru = ev.target.closest("[data-run]"); if (ru) return ru.dataset.run === "start" ? runStart() : runSheet(ru.dataset.run);
  const c = ev.target.closest(".chk");
  if (c) {
    const name = c.dataset.e, j = +c.dataset.j, [, d] = sched[ui.i], now = !cell(ui.w, d, name, j)[2];
    if (now && !c.dataset.wo) { // leere Felder mit den Werten vom letzten Mal füllen
      const row = c.closest(".set"), zt = row.classList.contains("zt"), ins = row.querySelectorAll("input"), kg = zt ? null : ins[0], rp = zt ? ins[0] : ins[1]; // Zeit-Übung: nur ein Feld
      const ph = zt ? "Zeit" : "Wdh", noHalf = rp.value !== "" || rp.placeholder === ph;
      if (kg && !kg.value && kg.placeholder !== "kg") setCell(name, j, 0, kg.placeholder);
      if (!rp.value && rp.placeholder !== ph) setCell(name, j, 1, rp.placeholder);
      const hf = row.querySelector(".half[data-j]"); if (hf && !hf.value && hf.dataset.pv && !noHalf) setCell(name, j, 4, hf.dataset.pv);
      const box = c.closest(".lset"); // Zusatz zum letzten Satz genauso. Half-Reps nur, wenn auch die vollen Wdh vom letzten Mal kommen: selbst eingetragen heißt, es gab keine
      if (box) box.querySelectorAll("[data-x]").forEach(x => { if (!x.value && x.dataset.pv && !(noHalf && isHalf(x))) setExtra(name, +x.dataset.x, +x.dataset.f, x.dataset.pv, x.dataset.kind); });
    }
    setCell(name, j, 2, now); save(true);
    const pr = progress(ui.w, d), key = k(ui.w, d);
    // Erster Haken des Tages startet die Trainingszeit von selbst (a = von selbst gestartet)
    const auto = now && !c.dataset.wo && pr[0] === 1 && pr[1] > 1 && !S._run && !(S._dur || {})[key];
    if (auto) { S._run = {k: key, t: Date.now(), a: 1}; save(true); }
    let end = now && S._run && S._run.k === key && pr[0] === pr[1]; // letzter Haken beendet sie
    if (end && S._run.a && runSec() < 300) { delete S._run; save(true); end = false; timerClose(); } // nur nachgetragen, nicht trainiert → keine Zeit speichern
    if (end) runEnd();
    const y = window.scrollY; render(); window.scrollTo({top: y}); runFloat();
    if (end) { timerClose(); runFloat(); runSheet("end"); } // alles abgehakt: Trainingszeit und laufende Pause sofort aus
    if (now && !c.dataset.wo) {
      const card = $("view").querySelectorAll(".ex")[+c.dataset.i], r = card && card.querySelector(".rest");
      const [ok, tot] = progress(ui.w, d);
      const at = {w: ui.w, i: ui.i, x: +c.dataset.i}, nx = ok < tot && nextSet(at);
      if (r && ok < tot) startTimer(+r.dataset.rest, r.dataset.name, "", 0, at);
      if (PAD && nx && nx.x !== at.x) { const t = $("view").querySelectorAll(".ex")[nx.x], inp = t && t.querySelector(`[data-f="0"][data-j="${nx.j}"]`); if (inp) padScroll(inp); } // Übung fertig → nächste steht schon richtig
    }
    if (!now) restNew();
    return;
  }
  const alt = ev.target.closest(".alt");
  if (alt) {
    const [, d] = sched[ui.i], key = k(ui.w, d), name = alt.dataset.e, v = alt.dataset.v;
    S[key] = S[key] || {}; const en = S[key][name] = S[key][name] || {s: []};
    if (v === name) delete en.v; else en.v = v;
    S._alt = S._alt || {}; if (v === name) delete S._alt[name]; else S._alt[name] = v; // auch für alle weiteren Einheiten
    save(true); const y = window.scrollY; render(); window.scrollTo({top: y}); restNew();
    return;
  }
  const r = ev.target.closest(".rest"); if (r) startTimer(+r.dataset.rest, r.dataset.name, "", 0, {w: ui.w, i: ui.i, x: [...$("view").querySelectorAll(".ex")].indexOf(r.closest(".ex"))});
  const wt = ev.target.closest(".wo-t");
  if (wt) { // WOD: erst 10 Sek Countdown, beim Fortsetzen geht es sofort weiter
    const d = wt.dataset, o = {key: k(ui.w, sched[ui.i][1]), e: d.e, name: d.name, down: +d.tdown || 0, cap: +d.tup || 0};
    d.from ? woStart(o, +d.from) : preCount(d.name, () => woStart(o, 0));
  }
});

/* ---------- Pausen-Timer ---------- */
let tEnd = 0, tLen = 1, tInt, actx, tUp = null; // tUp = laufende Stoppuhr {start, cap, e, name}
/* Ton am Pausenende: an/aus gilt für alle Pläne auf dem Gerät. Audio-Sitzung „ambient“ =
   Ton wird über laufende Musik (Spotify usw.) gelegt, statt sie anzuhalten. */
/* Ton standardmäßig an. iPhone (Test 15.12.2026): Audio-Sitzung „ambient“ → Piep über laufender Musik,
   Spotify läuft weiter; im Stummmodus kommt kein Piep (Apple-Regel) – dann zeigt die grüne Leiste das Ende. */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const SND_KEY = "hb-sound2";
let soundOn = SOUND; if (SOUND) try { const v = localStorage.getItem(SND_KEY); if (v) soundOn = v === "1"; } catch (e) {}
const SND_ICON = on => on
  ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11"/></svg>'
  : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
function showSound() { const b = $("tsnd"); b.innerHTML = SND_ICON(soundOn) + (soundOn ? "Ton an" : "Ton aus"); b.setAttribute("aria-pressed", soundOn); b.setAttribute("aria-label", soundOn ? "Ton an – antippen zum Stummschalten" : "Ton aus – antippen zum Einschalten"); b.classList.toggle("off", !soundOn); }
if (SOUND) $("tsnd").addEventListener("click", () => {
  soundOn = !soundOn; try { localStorage.setItem(SND_KEY, soundOn ? "1" : "0"); } catch (e) {} showSound();
  if (soundOn) { unlockAudio(); try { tones(actx.currentTime + .05); } catch (e) {} if (timerRunning() && !tUp) planBeep((tEnd - Date.now()) / 1000); } // Probeton
  else cancelPlanned();
});
if (SOUND) showSound();
/* Ton (iPhone-fest):
   - Audio wird beim Antippen freigeschaltet (stiller Mini-Ton), sonst blockiert Safari jeden Ton.
   - Der Piep wird beim Start der Pause im Voraus eingeplant: Die Audio-Engine spielt ihn pünktlich,
     auch wenn Safari die Skripte drosselt.
   - Bildschirm bleibt während der Pause an (Wake Lock) – bei gesperrtem Handy darf eine Webseite keinen Ton spielen. */
const ACtx = window.AudioContext || window.webkitAudioContext;
let planned = null; // {at: Audio-Zeit, nodes: [...]}
function unlockAudio() {
  if (!soundOn || !ACtx) return;
  try { if (navigator.audioSession && navigator.audioSession.type !== "ambient") navigator.audioSession.type = "ambient"; } catch (e) {} // Musik läuft weiter
  try {
    if (!actx || actx.state === "closed") actx = new ACtx();
    if (actx.state !== "running") actx.resume();
    const src = actx.createBufferSource(); src.buffer = actx.createBuffer(1, 1, 22050); src.connect(actx.destination); src.start(0); // stiller Freischalt-Ton
  } catch (e) {}
}
function tones(at) { // drei Pieptöne ab Audio-Zeit „at“
  const nodes = [];
  [0, .28, .56].forEach((t, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = "square"; o.frequency.value = i === 2 ? 1175 : 880; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(.0001, at + t);
    g.gain.exponentialRampToValueAtTime(.9, at + t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, at + t + .2);
    o.start(at + t); o.stop(at + t + .22); nodes.push(o);
  });
  return nodes;
}
function cancelPlanned() { planBeep.t = null; if (planned) { planned.nodes.forEach(o => { try { o.stop(); } catch (e) {} }); planned = null; } }
function planBeep(sec) {
  cancelPlanned();
  if (!soundOn || !actx || sec <= 0) return;
  const due = Date.now() + sec * 1000, token = {};
  planBeep.t = token;
  const go = () => { if (planBeep.t !== token || actx.state !== "running") return; const left = (due - Date.now()) / 1000; if (left <= 0) return;
    try { const at = actx.currentTime + left; planned = {at, nodes: tones(at)}; } catch (e) {} };
  if (actx.state === "running") go(); else { try { actx.resume().then(go, () => {}); } catch (e) {} } // Freischalten dauert beim ersten Mal einen Moment
}
/* Zwei Wege: (1) Web-Push über unseren kleinen Server (Trainingspläne/Mitteilungen): wird beim Start der Pause bestellt und kommt auch bei gesperrtem
   Handy oder wenn eine andere App offen ist. (2) Klappt das Bestellen nicht (kein Netz), meldet sich die offene App selbst. */
const VIB_KEY = "hb-vib", VIB_TAG = "hb-pause";
const vibNo = () => { try { return localStorage.getItem(VIB_KEY) === "0"; } catch (e) { return false; } }; // selbst ausgeschaltet
let vibOn = VIB && !vibNo() && Notification.permission === "granted", vibAsked = false; // vibOn = darf wirklich vibrieren
const vibShow = () => vibOn || (VIB && !vibNo() && Notification.permission === "default"); // steht auf „an“, die Erlaubnis fehlt vielleicht noch
/* Vor der Apple-Abfrage erklärt ein eigenes Fenster, was die Mitteilung macht (Apples Text ist fest und spricht von Tönen).
   „Weiter“ ist selbst ein Tippen, deshalb darf iOS danach fragen. Daneben tippen = diesmal nicht, beim nächsten Öffnen der App wieder. */
function vibAsk() {
  if (!VIB || vibOn || vibAsked || vibNo() || Notification.permission !== "default" || $("vibask")) return;
  vibAsked = true;
  const el = document.createElement("div");
  el.id = "vibask"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Mitteilungen");
  el.innerHTML = `<div class="rs"><h3>Mitteilungen</h3><p>Ist die Pause vorbei, meldet sich dein Handy mit einer Mitteilung. Im Stummmodus nur per Vibration.</p>
    <div class="rb"><button data-a="ok">Weiter</button></div></div>`;
  el.addEventListener("click", async ev => {
    const ok = ev.target.closest('[data-a="ok"]');
    if (!ok && ev.target.closest(".rs")) return;
    el.remove(); if (!ok) return;
    let p = "default"; try { p = await Notification.requestPermission(); } catch (e) {}
    if (p === "granted") { vibOn = true; pushStart(); pushAgain(); } // pushAgain: die Pause, die schon läuft
    showVib();
  });
  setTimeout(() => document.body.appendChild(el), 0); // erst nach dem Tippen auf Start/Haken, sonst schließt derselbe Klick es gleich wieder
}
const pushStart = () => { pushReady = pushInit().catch(() => { document.addEventListener("click", () => { pushReady = pushInit().catch(() => {}); }, {once: true}); }); };
const vibClear = () => navigator.serviceWorker.ready.then(r => r.getNotifications({tag: VIB_TAG})).then(l => l.forEach(n => n.close())).catch(() => {});
function buzz(title, body) { // alte Mitteilung erst weg, sonst wird sie nur still ersetzt. Nach 6 Sekunden räumt sie sich selbst auf
  return vibClear().then(() => navigator.serviceWorker.ready).then(r => r.showNotification(title, {body, tag: VIB_TAG, renotify: true, silent: false, icon: "/assets/icon-192.png"})).then(() => { setTimeout(vibClear, 6000); });
}
let pushSub = null, pushReady = Promise.resolve(), pushN = 0, pushId = 0, pushOk = false, pushOut = false, pushGot = 0, pushMsg = null; // pushMsg = {at, t, b}: worauf gerade gewartet wird
async function pushInit() {
  if (!CFG.push || !CFG.pushKey) return;
  const r = await navigator.serviceWorker.ready, k64 = CFG.pushKey.replace(/-/g, "+").replace(/_/g, "/");
  pushSub = await r.pushManager.getSubscription() || await r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(k64 + "=".repeat((4 - k64.length % 4) % 4)), c => c.charCodeAt(0))});
}
function pushSend(path, o) {
  if (!pushSub) return Promise.reject(new Error("kein Abo"));
  pushN = Math.max(Date.now(), pushN + 1);
  return fetch(CFG.push + path, {method: "POST", keepalive: true, headers: {"Content-Type": "text/plain"}, body: JSON.stringify(Object.assign({s: pushSub.toJSON(), n: pushN}, o))}).then(r => { if (!r.ok) throw new Error(r.status); });
}
function pushAgain(k = 0) { // k = wievielter neuer Versuch (schlechtes Netz im Gym)
  const id = ++pushId, m = pushMsg; pushOk = false; if (!VIB || !vibOn || !m) return;
  if (!pushSub) pushReady = pushReady.then(() => pushSub ? null : pushInit()).catch(() => {}); // beim Öffnen kein Netz gehabt → jetzt nachholen
  pushReady.then(() => { const sec = (m.at - Date.now()) / 1000; if (id !== pushId || sec < .5) return; pushOut = true; return pushSend("/plan", {in: sec, t: m.t, b: m.b}).then(() => { if (id === pushId) pushOk = true; }); }).catch(() => { if (k < 5) setTimeout(() => { if (id === pushId) pushAgain(k + 1); }, 2000 * (k + 1)); });
}
function pushPlan(at, t, b) { pushMsg = {at, t, b}; pushAgain(); }
function pushOff() { pushId++; pushMsg = null; pushOk = false; if (pushOut) { pushOut = false; pushSend("/cancel", {}).catch(() => {}); } }
function showVib() { const b = $("tvib"); const on = vibShow(); b.textContent = on ? "Mitteilungen an" : "Mitteilungen aus"; b.setAttribute("aria-label", "Mitteilung, wenn die Pause vorbei ist: " + (on ? "an" : "aus")); b.setAttribute("aria-pressed", on); b.classList.toggle("off", !on); }
if (VIB) {
  showVib();
  if (vibOn) pushStart();
  document.addEventListener("click", ev => { if (ev.target.closest('[data-run="start"],button.chk')) vibAsk(); }, true);
  navigator.serviceWorker.addEventListener("message", ev => { if (ev.data === "hb-push") { pushGot = Date.now(); setTimeout(() => { if (document.visibilityState === "visible") vibClear(); }, 6000); } });
  document.addEventListener("visibilitychange", () => { if (vibOn && document.visibilityState === "visible") setTimeout(vibClear, 1500); }); // zurück in der App → Mitteilung hat ihren Zweck erfüllt
  $("tvib").addEventListener("click", async () => {
    const set = v => { vibOn = v; try { localStorage.setItem(VIB_KEY, v ? "1" : "0"); } catch (e) {} showVib(); }, say = t => { $("status").textContent = t; };
    if (vibShow()) { const m = pushMsg; pushOff(); pushMsg = m; return set(false); }
    let p = Notification.permission; if (p !== "granted") try { p = await Notification.requestPermission(); } catch (e) {}
    if (p !== "granted") return say("Mitteilungen sind gesperrt. Erlaube sie in den iPhone-Einstellungen unter Mitteilungen.");
    say(""); set(true);
    const t = "Mitteilungen sind an", b = "So meldet sich dein Handy, wenn die Pause vorbei ist.";
    try { pushReady = pushInit(); await pushReady; await pushSend("/plan", {in: 1, t, b}); setTimeout(pushAgain, 3500); } // Probe über den Server, danach die laufende Pause neu bestellen
    catch (e) { pushReady = Promise.resolve(); say("Die Mitteilungen gehen gerade nur bei offener App. Schalte sie mit Internet nochmal aus und an."); buzz(t, "So meldet sich dein Handy, wenn die Pause vorbei ist.").catch(() => { set(false); say("Mitteilungen gehen auf diesem Handy nicht."); }); }
  });
}
function pushEnd() { // Zeit ist um und die App ist offen: kommt vom Server nichts an, selbst melden
  if (!VIB || !vibOn || !pushMsg) return;
  const m = pushMsg, t0 = Date.now(), self_ = () => buzz(m.t, m.b).catch(() => {});
  if (!pushOk) self_(); else setTimeout(() => { if (Date.now() - pushGot > 8000 && Date.now() - t0 < 4500) self_(); }, 2500);
  pushMsg = null; pushOut = false; pushOk = false;
}
function beep() { // am Ende: eingeplanter Ton lief schon? sonst jetzt spielen
  try { navigator.vibrate && navigator.vibrate([300, 120, 300]); } catch (e) {}
  pushEnd();
  if (!soundOn || !actx) return;
  const ok = planned && actx.state === "running" && actx.currentTime >= planned.at - .3;
  if (ok) { planned = null; return; }
  cancelPlanned();
  try { if (actx.state !== "running") actx.resume(); tones(actx.currentTime + .05); } catch (e) {}
}
let wake = null;
/* Bildschirm bleibt an, solange die App offen und sichtbar ist. Das Handy hebt die Sperre beim Verlassen der App auf,
   deshalb beim Zurückkommen und bei jeder Berührung neu anfordern (manche Handys erlauben es erst nach einer Berührung). */
let wakeAsk = false;
function keepAwake() {
  if (wake || wakeAsk || !navigator.wakeLock || document.visibilityState !== "visible") return;
  wakeAsk = true;
  navigator.wakeLock.request("screen").then(l => { wake = l; l.addEventListener("release", () => { if (wake === l) wake = null; }); }).catch(() => {}).then(() => { wakeAsk = false; });
}
keepAwake();
["touchend", "click"].forEach(t => document.addEventListener(t, keepAwake, true));
const timerRunning = () => $("timer").classList.contains("show") && !$("timer").classList.contains("end");
document.addEventListener("visibilitychange", () => {
  // Im Hintergrund hält das iPhone den Ton an und spielt ihn sonst erst beim Zurückkommen, also viel zu spät.
  // Deshalb beim Verlassen abbestellen und beim Zurückkommen nur neu einplanen, wenn noch Zeit übrig ist.
  if (document.visibilityState !== "visible") { if (IOS) { cancelPlanned(); if (pre) pre.nodes.splice(0).forEach(o => { try { o.stop(); } catch (e) {} }); } return; }
  keepAwake();
  try { if (SOUND && navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (e) {} // Stummschalter gilt auch nach der Rückkehr
  const left = paused || !timerRunning() || pre ? 0 : tUp ? (tUp.cap && !tUp.capped ? tUp.cap - (Date.now() - tUp.start) / 1000 : 0) : (tEnd - Date.now()) / 1000;
  if (left > 0) { if (IOS) planBeep(left); } else if (actx && actx.state !== "running") { try { actx.resume(); } catch (e) {} }
});
// Erste Berührung irgendwo schaltet den Ton schon frei
["touchend", "click"].forEach(t => document.addEventListener(t, function first() { unlockAudio(); document.removeEventListener(t, first, true); }, true));
const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
/* WOD-Start: 10 Sekunden Countdown, Piep bei 3-2-1 und langer Ton beim Start (im Voraus eingeplant wie der Pausen-Piep) */
let pre = null, tName = ""; // tName = Workout, für die große Anzeige
/* Fortschrittsbalken der Pausenuhr (die Ziffern laufen im 1/4-Sekunden-Takt) */
let barA = null;
function barFrac() {
  const now = Date.now();
  if (pre) return 1 - (pre.end - now) / 10000;
  if (tUp) return tUp.cap ? (now - tUp.start) / (tUp.cap * 1000) : 0;
  return 1 - (tEnd - now) / (tLen * 1000);
}
function runBar() { // einmal starten, das Handy bewegt den Balken dann von selbst (kostet beim Scrollen nichts)
  const el = $("tbar"), t = $("timer").classList; if (barA) { barA.cancel(); barA = null; }
  if (!t.contains("show")) return;
  const f = t.contains("end") ? 1 : Math.min(1, Math.max(0, barFrac()));
  const left = (pre ? pre.end : tUp ? (tUp.cap ? tUp.start + tUp.cap * 1000 : 0) : tEnd) - Date.now();
  el.style.transform = `scaleX(${f})`;
  if (!paused && !t.contains("end") && left > 0 && el.animate) barA = el.animate([{transform: `scaleX(${f})`}, {transform: "scaleX(1)"}], {duration: left, easing: "linear", fill: "forwards"});
}
function pip(at, f, len) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = "square"; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.9, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + len);
  o.start(at); o.stop(at + len + .02); return o;
}
function preCount(name, then) {
  woStop();
  unlockAudio(); cancelPlanned(); pushOff(); tUp = null; clearInterval(tInt);
  pre = {end: Date.now() + 10000, then, nodes: []};
  $("tstop").textContent = "Abbrechen"; $("tl").textContent = "Gleich geht's los"; tName = name;
  $("timer").className = "show pre"; runBar();
  const plan = () => { if (!pre || !soundOn || !actx || actx.state !== "running") return;
    try { const base = actx.currentTime + (pre.end - Date.now()) / 1000;
      [3, 2, 1].forEach(k => pre.nodes.push(pip(base - k, 880, .15))); pre.nodes.push(pip(base, 1175, .5)); } catch (e) {} };
  if (actx && actx.state === "running") plan(); else { try { actx && actx.resume().then(plan, () => {}); } catch (e) {} }
  const tickPre = () => {
    if (!pre) return;
    const ms = pre.end - Date.now();
    if (ms <= 0) { const f = pre.then; pre = null; f(); return; }
    $("tt").firstChild.nodeValue = String(Math.ceil(ms / 1000));
  };
  tickPre(); tInt = setInterval(tickPre, 100);
}
function stopPre() { if (!pre) return; pre.nodes.forEach(o => { try { o.stop(); } catch (e) {} }); pre = null; }
/* Laufendes Workout: wo = {key: "w|Tag", e, name, down: Sekunden, cap}. Beim Stoppen bleibt die Zeit in S._wt["w|Tag"] gespeichert.
   Zusätzlich merkt sich das Gerät den Stand, damit nichts weg ist, wenn die App mittendrin geschlossen oder neu geladen wird. */
let wo = null;
const WO_KEY = "hb-" + P.id + "-wo";
const woMs = () => { const at = paused ? paused.at : Date.now(); return tUp ? at - tUp.start : tLen * 1000 - Math.max(0, tEnd - at); };
function woKeep() { try { wo ? localStorage.setItem(WO_KEY, JSON.stringify({o: wo, t: Date.now() - woMs(), p: paused ? woMs() : 0})) : localStorage.removeItem(WO_KEY); } catch (e) {} }
function woStart(o, from) {
  if (o.down) startTimer(o.down, o.name, "WOD", from); else startWatch(o.cap, o.name, o.e, from);
  wo = o; woKeep();
}
function woSave(o, sec) {
  if (sec < 5) return;
  const old = (S._wt || {})[o.key], en = (S[o.key] = S[o.key] || {}), x = (en[o.e] = en[o.e] || {s: []}), z = x.s[0] || ["", "", false];
  (S._wt = S._wt || {})[o.key] = sec;
  // Stoppuhr: Zeit als Ergebnis eintragen, wenn das Feld leer ist oder noch die vorige gestoppte Zeit drinsteht
  if (!o.down && sec >= 30 && (!z[0] || (old && z[0] === mmss(old)))) { z[0] = o.cap && sec >= o.cap ? "Limit (" + mmss(o.cap) + ")" : mmss(sec); x.s[0] = z; }
  save(true);
}
function woStop() { if (!wo) return; const o = wo, sec = Math.floor(woMs() / 1000); wo = null; woKeep(); woSave(o, sec); }
function woRestore() { // nach dem Neuladen: läuft weiter, angehaltene oder abgelaufene Uhr wird gespeichert
  let x = null; try { x = JSON.parse(localStorage.getItem(WO_KEY) || "null"); } catch (e) {}
  if (!x || !x.o) return;
  const sec = Math.floor((x.p || Date.now() - x.t) / 1000), max = x.o.down || 4 * 3600;
  if (!x.p && sec < max) return woStart(x.o, sec);
  woKeep(); if (x.p || x.o.down) { woSave(x.o, Math.min(sec, max)); reRender(); }
}
let restName = "", restAt = null; // restAt = {w, i, x}: Woche, Tag und Übung, zu der die Pause gehört
/* Welcher Satz kommt als Nächstes? Erst die Übung selbst (Supersatz: im Wechsel mit dem Partner), dann die nächste mit offenen Sätzen */
function nextSet(r) {
  const d = sched[r.i] && sched[r.i][1], l = d ? exs(r.w, d) : [], e = l[r.x]; if (!e) return null;
  const open = x => { for (let j = 0; !l[x].m && j < nSets(r.w, l[x]); j++) if (!cell(r.w, d, l[x].n, j)[2]) return j; return -1; };
  const pair = !e.ss ? [r.x] : [r.x - 1, r.x, r.x + 1].filter(x => l[x] && l[x].ss === e.ss), o = pair.filter(x => open(x) >= 0).sort((a, b) => open(a) - open(b) || a - b);
  for (let k = 1; !o.length && k < l.length; k++) { const x = (r.x + k) % l.length; if (open(x) >= 0) o.push(x); }
  return o.length ? {x: o[0], j: open(o[0]), of: nSets(r.w, l[o[0]]), n: shown(r.w, d, l[o[0]])} : null;
}
function restShow() { // neben der Uhr: was als Nächstes kommt
  const n = restAt && nextSet(restAt), end = $("timer").classList.contains("end"); $("timer").classList.toggle("nx", !!n);
  if (n) $("tl").innerHTML = `<i>${end ? "Jetzt" : "Als Nächstes"} · Satz ${n.j + 1} von ${n.of}</i><b>${esc(n.n)}</b>`; else $("tl").textContent = end ? "Weiter!" : "Pause · " + restName;
}
function restPush() { const n = restAt && nextSet(restAt); pushPlan(tEnd, "Pause vorbei", n ? `${n.n} · Satz ${n.j + 1} von ${n.of}` : "Weiter geht's."); } // Die Zeile „from <Name der App>“ dazwischen setzt iOS immer selbst
function restNew() { if (restAt && !tUp && !pre && timerRunning()) { restShow(); restPush(); } } // Alternative gewählt oder Haken entfernt, während die Pause läuft
function startTimer(sec, name, what, from, at) {
  if (what !== "WOD") woStop();
  restName = name; unlockAudio(); tUp = null; $("tstop").textContent = "Fertig";
  tLen = sec; tEnd = Date.now() + (sec - (from || 0)) * 1000; restAt = what === "WOD" ? null : at || null; $("tl").textContent = name; tName = what === "WOD" ? name : "";
  paused = null; $("tpause").textContent = "Pause";
  $("timer").className = what === "WOD" ? "show wod" : "show"; if (what !== "WOD") restShow(); runBar(); clearInterval(tInt); tick(); tInt = setInterval(tick, 250);
  planBeep(sec - (from || 0));
  what === "WOD" ? pushPlan(tEnd, "Zeit ist um", name) : restPush();
}
function startWatch(cap, name, e, from) {
  unlockAudio(); tUp = {start: Date.now() - (from || 0) * 1000, cap, e, name, capped: !!cap && from >= cap}; $("tstop").textContent = "Stopp";
  tName = name; $("tl").textContent = name + (cap ? " · Limit " + cap / 60 + " Min" : "");
  paused = null; $("tpause").textContent = "Pause";
  $("timer").className = "show up wod"; runBar(); clearInterval(tInt); tickUp(); tInt = setInterval(tickUp, 250);
  cancelPlanned(); if (cap && !tUp.capped) { planBeep(cap - (from || 0)); pushPlan(tUp.start + cap * 1000, "Zeitlimit erreicht", name); } else pushOff();
}
function tickUp() {
  const s = Math.floor((Date.now() - tUp.start) / 1000);
  const v = mmss(s), n = $("tt").firstChild; if (n.nodeValue !== v) n.nodeValue = v;
  if (tUp.cap && s >= tUp.cap && !tUp.capped) { tUp.capped = true; $("tl").textContent = "Zeitlimit erreicht · " + tUp.name; if (Date.now() - tUp.start - tUp.cap * 1000 < 2000) beep(); else cancelPlanned(); }
}
function tick() {
  const ms = Math.max(0, tEnd - Date.now()), s = Math.ceil(ms / 1000);
  const v = mmss(s), n = $("tt").firstChild; if (n.nodeValue !== v) n.nodeValue = v;
  if (s === 0) { clearInterval(tInt); $("timer").className = "show end"; runBar(); if (tName) $("tl").textContent = "Zeit ist um"; else restShow(); if (Date.now() - tEnd < 2000) beep(); else cancelPlanned(); // längst vorbei (App war im Hintergrund) → kein Ton mehr
    if (!tName) { const end = tEnd; setTimeout(() => { if (tEnd === end && $("timer").classList.contains("end")) timerClose(); }, 4000); } } // Satzpause: „Weiter!“ steht 4 Sekunden da, dann geht die Leiste von selbst zu. Beim Workout bleibt sie stehen
}
/* WOD-Uhr anhalten und weiterlaufen lassen, ohne sie zu schließen */
let paused = null;
$("tpause").addEventListener("click", () => {
  const t = $("timer");
  if (!paused) {
    paused = {at: Date.now()}; clearInterval(tInt); cancelPlanned(); { const m = pushMsg; pushOff(); pushMsg = m; } t.classList.add("paused"); $("tpause").textContent = "Weiter"; runBar();
  } else {
    const gap = Date.now() - paused.at; paused = null; t.classList.remove("paused"); $("tpause").textContent = "Pause"; unlockAudio(); if (pushMsg) pushPlan(pushMsg.at + gap, pushMsg.t, pushMsg.b);
    if (tUp) { tUp.start += gap; tInt = setInterval(tickUp, 250); tickUp(); if (tUp.cap && !tUp.capped) planBeep(tUp.cap - (Date.now() - tUp.start) / 1000); }
    else { tEnd += gap; tInt = setInterval(tick, 250); tick(); planBeep((tEnd - Date.now()) / 1000); }
    runBar();
  }
  woKeep();
});
let tOut = 0;
$("tstop").addEventListener("click", () => timerClose());
/* Uhr zu. Die App ruft das direkt auf, nie per tstop.click(): bei offenem Zahlenfeld fängt der „Tippen daneben“-Wächter den Klick ab
   → Zahlenfeld ging zu, die grüne Pause blieb stehen (Aaron, 19.12., v232) */
function timerClose() {
  const was = !!wo; woStop(); // Workout-Zeit speichern, bevor die Uhr zugeht
  paused = null; tUp = null; stopPre(); clearInterval(tInt); cancelPlanned(); pushOff();
  const t = $("timer"); clearTimeout(tOut);
  if (t.classList.contains("show") && t.classList.contains("end") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Abgelaufene Pause: bleibt grün und gleitet sanft nach unten weg, erst danach wird sie zurückgesetzt
    if (!t.classList.contains("out")) { t.classList.add("out"); tOut = setTimeout(() => { if (t.classList.contains("out")) t.className = ""; }, 700); }
  } else t.className = "";
  if (was) reRender();
}

/* ---------- Workout-Timer bildschirmfüllend ----------
   Spiegelt nur die Leiste unten (Ziffern, Zustand, Knöpfe). Dreht man das Handy, richtet sich die Anzeige danach. */
function bigTimer() {
  if ($("big")) return;
  const el = document.createElement("div"); el.id = "big"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Timer groß");
  el.innerHTML = `<div class="bi"><div class="bh"><div><b></b><small></small></div><button data-b="min" aria-label="Timer verkleinern">${chev("M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6")}</button></div>
    <div class="bt"><span></span></div><div class="bp"><i></i></div>
    <div class="bb"><button data-b="pause"></button><button data-b="stop"></button></div></div>`;
  document.body.appendChild(el);
  const q = x => el.querySelector(x), bi = q(".bi"), num = q(".bt span");
  let len = 0, seen = "";
  const txt = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const size = () => { // Ziffern so groß, wie es Breite und Höhe erlauben
    const box = q(".bt"); num.style.fontSize = "100px";
    num.style.fontSize = Math.floor(Math.min(box.clientWidth / num.offsetWidth * 100, box.clientHeight / 80 * 100, 560)) + "px";
  };
  const layout = () => {
    const w = el.clientWidth, h = el.clientHeight; seen = w + "x" + h;
    el.classList.toggle("land", w > h);
    size();
  };
  const close = () => { el.remove(); removeEventListener("resize", layout); document.removeEventListener("keydown", key); document.documentElement.style.overflow = ""; };
  const key = ev => { if (ev.key === "Escape") close(); };
  const loop = () => {
    if (!el.isConnected) return;
    const t = $("timer").classList; if (!t.contains("show")) return close();
    if (el.clientWidth + "x" + el.clientHeight !== seen) layout(); // iPhone meldet das Drehen, bevor die neuen Maße gelten – deshalb laufend prüfen
    const v = $("tt").firstChild.nodeValue, lb = $("tl").textContent;
    txt(num, v); if (v.length !== len) { len = v.length; size(); }
    txt(q(".bh b"), tName); txt(q(".bh small"), lb.startsWith(tName) ? lb.slice(tName.length).replace(/^ · /, "") : lb.replace(" · " + tName, ""));
    bi.classList.toggle("end", t.contains("end")); bi.classList.toggle("held", t.contains("paused")); bi.classList.toggle("pre", t.contains("pre"));
    el.classList.toggle("gruen", t.contains("end"));
    q(".bp i").style.transform = paused || t.contains("end") ? $("tbar").style.transform : `scaleX(${Math.min(1, Math.max(0, barFrac()))})`;
    txt(q('[data-b="pause"]'), $("tpause").textContent); q('[data-b="pause"]').hidden = !t.contains("wod"); txt(q('[data-b="stop"]'), $("tstop").textContent);
    requestAnimationFrame(loop);
  };
  el.addEventListener("click", ev => {
    const b = ev.target.closest("[data-b]"); if (!b) return;
    if (b.dataset.b === "min") close(); else if (b.dataset.b === "pause") $("tpause").click(); else { close(); timerClose(); }
  });
  el.addEventListener("touchmove", ev => ev.preventDefault(), {passive: false});
  addEventListener("resize", layout); document.addEventListener("keydown", key); document.documentElement.style.overflow = "hidden";
  layout(); loop(); if (document.fonts) document.fonts.ready.then(() => el.isConnected && size());
}
$("tbig").addEventListener("click", bigTimer);

/* ---------- Einführung (erscheint beim ersten Öffnen, danach über „Tutorial“) ---------- */
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const KIND = {
  lift: {l: "Kraft", i: svg('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>')},
  run:  {l: "Lauf",  i: svg('<circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="5.5" r="2"/><path d="M8 18.5h7.5a3.25 3.25 0 0 0 0-6.5h-7a3.25 3.25 0 0 1 0-6.5H16"/>')},
  wod:  {l: "WOD",   i: svg('<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z"/>')},
  off:  {l: "Pause", i: svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')}
};
// [Name, Erklärung, kurze Markierung am Satz, Einheit zum Eintragen]
const TECH = [
  ["Drop-Set", "Sofort etwa ein Viertel Gewicht runter und weiter, bis nichts mehr geht.", "Drop-Set", "Wdh"],
  ["Myo-Reps", "Fünf Atemzüge Pause, dann 3–5 Wiederholungen. Weiter, bis keine 3 mehr gehen.", "Myo-Reps", "Wdh"],
  ["Half-Reps", "Geht keine volle Wiederholung mehr, direkt mit halben weiter, bis nichts mehr geht.", "Half-Reps", "Wdh"],
  ["Statisch halten", "Das Gewicht in der härtesten Position 20–30 Sekunden halten.", "Halten", "Sek"]
];
const hasTech = (x, k) => x.toLowerCase().includes(k.toLowerCase()); // auch „2 Drop-Sets …“, „30 Sek. statisch halten“
/* Half-Reps ausführlich (Tutorial und Seite „Der letzte Satz“). Bewusst ohne Nummern: 1, 2, 3 würde man mit RIR verwechseln */
// Aarons Reihenfolge: erst die kurze Erklärung, dann wann man sie macht
const HALF_DO = `Halbe Wiederholungen, nur im gedehnten Teil der Übung. Geht im letzten Satz keine volle mehr, machst du direkt damit weiter, wenn nötig mit etwas Schwung, bis gar nichts mehr geht.`;
const HALF_LOG = (n, dort = "") => `Tippe ${dort}im Zahlenfeld auf <span class="nb">„Half-Reps“</span>. <span class="nb">„${n} | 5“</span> heißt ${n} volle und 5 halbe Wiederholungen.`;
const halfText = n => `<div class="htext"><p><b>Was ist das?</b> ${HALF_DO}</p><p><b>So trägst du sie ein:</b> ${HALF_LOG(n)}</p></div>`;
const HEAVY = "<b>Ausnahme schwere Grundübungen:</b> Bis zum Versagen nur, wenn du einen Spotter dabeihast.";
const kindOf = x => (TECH.find(([t]) => hasTech(x, t)) || [""])[0];
/* Beispielzeilen (Tutorial und Seite „Der letzte Satz“): letzter Satz + Zusatz darunter */
function exampleRows(kind, n, kg, wdh, rir, tag) {
  const T = TECH.find(([t]) => t === kind), fi = (v, u) => `<span class="fi">${v}${u && !tag ? `<small>${u}</small>` : ""}</span>`; // Einheiten nur dort, wo keine Spaltenköpfe stehen
  if (kind === "Half-Reps") return `<div class="lset hr"><div class="set"><span class="n">${n}</span>${fi(kg, "kg")}<span class="fi wf"><i>${wdh}</i><i>5</i></span><span class="rir${rirCol(rir)}">${rir}</span><span class="chk on">${ICON.check}</span></div>${tag ? `<span class="tag x">${T[2]}</span>` : ""}</div>`;
  const val = {"Statisch halten": 25, "Myo-Reps": "4+4+3"}[kind];
  return `<div class="lset"><div class="set"><span class="n">${n}</span>${fi(kg, "kg")}${fi(wdh, "Wdh")}<span class="rir${rirCol(rir)}">${rir}</span><span class="chk on">${ICON.check}</span></div>
    <div class="set sx"><span class="n">${kind === "Drop-Set" ? n + ".5" : "+"}</span>${kind === "Drop-Set" ? fi(Math.round(kg * .75), "kg") + fi(Math.round(wdh * .6), "Wdh") : `<span class="xt do"><span class="tag x">${T[2]}</span></span>${fi(val, T[3])}`}${kind === "Drop-Set" && tag ? `<span class="xt"><span class="tag x">${T[2]}</span></span>` : ""}</div></div>`;
}
const INTRO_KEY = "hb-" + P.id + "-intro2";
/* only = nur diese eine Seite zeigen (z. B. "rirs" über das Fragezeichen im Zahlenfeld) */
function intro(only) {
  const name = P.name || (P.title.match(/^(\S+?)s? Plan$/) || [])[1] || "";
  const all = [], techs = new Set(); let ss = false, firstTech = 0, techEx = null;
  for (let w = 1; w <= W; w++) sched.forEach(([, d]) => { if (d) exs(w, d).forEach(e => {
    all.push([w, e]); if (e.ss) ss = true;
    const t = tech(w, e); if (t) { techs.add(t); if (!firstTech) firstTech = w; if (!techEx && !e.m && TECH.some(([k]) => hasTech(t, k))) techEx = [w, e, t, exs(w, d).indexOf(e) + 1]; }
  }); });
  const techList = TECH.filter(([t]) => [...techs].some(x => hasTech(x, t)));
  const workouts = all.filter(([, e]) => e.m), names = {};
  workouts.forEach(([w, e]) => { const n = spec(w, e).n; (names[n] = names[n] || new Set()).add(w); });
  const reps = Object.entries(names).map(([n, ws]) => [n, [...ws].sort((a, b) => a - b)]).filter(([, ws]) => ws.length === 2); // nur echte Vergleiche; was fast jede Woche kommt (z. B. lockerer Lauf), gehört nicht in die Liste
  const liftDay = sched.map(([, d]) => d).find(d => d && !isWorkoutDay(1, d));
  const ex0 = liftDay && exs(1, liftDay).find(e => !e.m);
  const deload = P.weeks.findIndex(x => x.r === "deload") + 1;
  const perWeek = sched.reduce((n, [, d]) => n + (!d ? 0 : isWorkoutDay(1, d) ? 1 : 1 + exs(1, d).filter(e => e.m).length), 0); // Doppeltag (Kraft + Lauf) zählt als zwei Einheiten

  const slides = [];
  slides.push(`<div class="k">${esc(P.title)}</div>
    <h2>${name ? `Hi ${esc(name)},<br>` : ""}<em>dein Plan steht.</em></h2>
    <p class="lead">${W} Wochen, ${perWeek} Einheiten pro Woche.</p>
    <div class="strip" style="grid-template-columns:repeat(${sched.length},minmax(0,1fr))">${sched.map(([, d], j) => { const k = d ? dayKind(d) : "off";
      return `<div class="sd ${k}"><span class="wd">Tag ${j + 1}</span>${KIND[k].i}<span class="dn">${d ? esc(days[d].s || days[d].t) : KIND.off.l}</span></div>`; }).join("")}</div>
    <p class="fine">${esc(P.scheduleNote || "Du machst die Tage der Reihe nach, wann es dir passt. Pausentage legst du dazwischen.")}</p>
    <div class="facts"><div><b>Woche 1</b><span>Gewichte finden</span></div>${deload ? `<div><b>Woche ${deload}</b><span>Deload, leichter</span></div>` : ""}<div><b>Woche ${W}</b><span>${esc(P.weeks[W - 1].sum || "Letzte Woche")}</span></div></div>`);

  if (ex0) {
    const n = Math.min(3, nSets(1, ex0)), r = rirFor(2, ex0, n), top = topRep(ex0.r);
    const row = (j, kg, wdh, on, ph) => `<div class="set${on ? " ok" : ""}${ph ? " cur" : ""}"><span class="n">${j}</span>
      <span class="fi${kg ? "" : " ph"}">${kg || "60"}</span><span class="fi${wdh ? "" : " ph"}">${wdh || top}</span>
      <span class="rir${on ? " diff" : ""}${rirCol(on ? +r[j - 1] + 1 : r[j - 1])}">${on ? `${+r[j - 1] + 1}<small>Ziel ${r[j - 1]}</small>` : r[j - 1]}</span><span class="chk${on ? " on" : ""}">${ICON.check}</span></div>`;
    // Erst RIR erklären, dann die Karte, auf der es vorkommt
    slides.push(`<div class="k">RIR</div><div class="rirs">
      <h2>Wie schwer?</h2>
      <p class="lead">Der Plan hat wenig Volumen, dafür zählt jeder Satz. Geh jeden mit vollem Fokus an.</p>
      <p class="lead">Bei jedem Satz steht eine Zahl, die Reps in Reserve&nbsp;(RIR). Sie sagt, wie viele Wiederholungen am Ende noch gegangen wären.</p>
      <div class="scale">${[
        [3, "Locker", "Zum Gewichte finden und im Deload."],
        [2, "Fordernd", "Zwei saubere Wiederholungen wären noch drin."],
        [1, "Sehr hart", "Du hörst eine Wiederholung vor dem Versagen auf."],
        [0, "Bis zum Versagen", "Du versuchst noch eine, obwohl du weißt, dass du sie nicht mehr schaffst." + (HALF_ALL ? " Dann direkt <u style=\"white-space:nowrap;text-decoration:none\">Half-Reps</u>." : "")]
      ].map(([v, t, d]) => `<div class="sc v${v}"><span class="sv">${v}</span><div><b>${t}</b><span>${d}</span></div><span class="m">${[0, 1, 2, 3].map(x => `<i class="${x < 4 - v ? "on" : ""}"></i>`).join("")}</span></div>`).join("")}</div>
      <p class="vol">${HEAVY}</p></div>`);
    slides.push(`<div class="k">Training eintragen</div>
      <h2>Satz für Satz.</h2>
      <div class="mock ex"><div class="top"><span class="num">1</span><div class="tt"><h3>${esc(ex0.n)} <span class="tag up">↑ KG</span> <i class="mk">1</i></h3>
        <div class="tgt"><b>${nSets(2, ex0)} × ${dash(ex0.r)} Wdh</b>${wuLabel(ex0)}</div></div></div>
        <div class="sets"><div class="sh"><span>Satz</span><span>kg</span><span>Wdh</span><span style="white-space:nowrap">RIR <i class="mk">2</i></span><span></span></div>
        ${row(1, "60", String(top), true)}${row(2, "60", "", false, true)}${n > 2 ? row(3, "", "", false) : ""}</div></div>
      <div class="qa"><b><i class="mk">1</i> <span class="tag up">↑ KG</span> heißt mehr Gewicht</b>
        <p>Bei Oberkörper 1–2,5&nbsp;kg und bei Beinen 2,5–5&nbsp;kg.</p></div>
      <div class="qa"><b><i class="mk">2</i> RIR ist das Ziel für den Satz</b>
        <p>War der Satz leichter oder härter, ändere die Zahl.</p></div>`);
  }

  const halfOnly = techList.length === 1 && techList[0][0] === "Half-Reps" && !ss;
  if (halfOnly) { // Seite mit Bewegung (half-anim.js), gestartet in show()
    const [w, e] = techEx || [], n = e ? Math.min(3, nSets(w, e)) : 2, top = e ? topRep(e.r) : 12;
    if (window.halfAnim) halfAnim.pre();
    slides.push(`<div class="halfp"><div class="k">Half-Reps</div>
    <h2>Der letzte Satz.</h2>
    <div class="ha"></div>
    <div class="qa"><b>Was sind Half-Reps?</b><p>${HALF_DO}</p></div>
    <div class="qa"><b>Half-Reps eintragen</b><p>${firstTech > 1 ? `Ab ${{2: "der zweiten Woche", 3: "der dritten Woche", 4: "der vierten Woche"}[firstTech] || "Woche " + firstTech} musst du im letzten Satz meistens` : "Im letzten Satz musst du meistens"} <span class="nb">Half-Reps</span> machen. ${HALF_LOG(top, "dort ")}</p>
      <div class="sets">${exampleRows("Half-Reps", n, 20, top, 0, false).replace("<small>kg</small>", "")}</div></div></div>`);
  } else if (techList.length || ss) slides.push(`<div class="k">${techList.length === 1 && !ss ? esc(techList[0][0]) : "Intensitätstechniken"}</div>
    <h2>Der letzte Satz.</h2>
    <p class="lead">${firstTech > 1 ? `Ab Woche ${firstTech} ist` : "Hier ist"} bei den meisten Übungen der letzte Satz blau umrahmt. Dort trägst du auch ein, was du danach noch geschafft hast.</p>
    ${techEx ? (() => { const [w, e, t, no] = techEx, n = Math.min(3, nSets(w, e)), r = rirFor(w, e, n), top = topRep(e.r);
      return `<div class="mock ex tmock"><div class="top"><span class="num">${no}</span><div class="tt"><h3>${esc(e.n)}</h3>
        <div class="tgt"><b>${nSets(w, e)} × ${dash(e.r)} Wdh</b></div></div></div>
        <div class="sets">${Array.from({length: n - 1}, (_, j) => `<div class="set ok"><span class="n">${j + 1}</span>
          <span class="fi">20</span><span class="fi">${top}</span><span class="rir${rirCol(r[j])}">${r[j]}</span><span class="chk on">${ICON.check}</span></div>`).join("")}${exampleRows(kindOf(t), n, 20, top, r[n - 1], true)}</div></div>`; })() : ""}
    <div class="techs">${techList.map(([t, d]) => `<div class="tc"><span class="tag x">${t}</span><p>${d}</p></div>`).join("")}
    ${ss ? `<div class="tc"><span class="tag ss">Supersatz</span><p>Zwei Übungen direkt hintereinander, erst danach Pause.</p></div>` : ""}</div>`);

  if (workouts.length) {
    const kinds = new Set(workouts.map(([, e]) => e.m));
    const lbl = kinds.has("run") && kinds.has("wod") ? "Lauf &amp; WOD" : kinds.has("run") ? "Lauf" : "WOD";
    slides.push(`<div class="k">Die anderen Tage</div>
      <h2>${kinds.has("run") && kinds.has("wod") ? "Lauf &amp; <em>WOD.</em>" : kinds.has("run") ? "<em>Lauf.</em>" : "<em>WOD.</em>"}</h2>
      <p class="lead">Du machst, was auf dem Plan steht, und trägst dann noch zwei Sachen ein:</p>
      <div class="pair"><div><b>Ergebnis</b><span>Zeit, Runden oder Pace, je nach Plan.</span></div>
        <div><b>Gefühl 1–10</b><span>1 = easy, 10 = am Limit.</span></div></div>
      ${reps.length ? `<div class="hint gold">${ICON.trophy}<div><p>${reps.length > 1 ? "Diese Workouts kommen zweimal:" : "Dieses Workout kommt zweimal:"}</p>
        <ul class="cmp">${reps.map(([n, ws]) => `<li><b>${esc(n)}</b><span>Woche ${ws.join(" → ")}</span></li>`).join("")}</ul></div></div>` : ""}`);
  }

  slides.push(`<div class="k">Geschafft</div>
    <h2>Noch Fragen?</h2>
    <div class="qa"><b>Beachte die Hinweise</b>
      <p>${workouts.length ? "Sie stehen unter jeder Übung und jedem Workout. Bei Übungen findest du dort auch Alternativen." : "Sie stehen unter jeder Übung, zusammen mit den Alternativen."}</p></div>
    <div class="qa"><b>Tutorial nochmal ansehen</b>
      <p>Du findest es jederzeit ganz unten auf der Seite.</p>
      <div class="qb${SOUND ? "" : " two"}" aria-hidden="true"><span class="on">Tutorial</span><span>Verlauf</span>${SOUND ? "<span>Ton an</span>" : ""}</div></div>
    ${P.id === "aaron" ? "" : `<div class="qa"><b>Schreib mir</b>
      <p>Wenn etwas unklar ist oder nicht passt. Auch, wenn dir Bugs oder Verbesserungen für die App auffallen.</p></div>`}`);

  if (only) { const one = slides.find(x => x.includes(`class="${only}"`)); if (!one) return; slides.splice(0, slides.length, one); }
  let i = 0;
  const box = document.createElement("div");
  box.id = "intro"; if (only) box.className = "one"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "So funktioniert dein Plan");
  box.innerHTML = `<div class="in">
    <div class="bar"><div class="segs">${slides.map(() => "<i></i>").join("")}</div></div>
    <div class="sl" aria-live="polite"></div>
    <div class="nv"><button class="btn ghost" data-nav="-1">Zurück</button><button class="btn go" data-nav="1"></button></div></div>`;
  document.body.appendChild(box); document.body.classList.add("noscroll");
  const sl = box.querySelector(".sl");
  const close = () => { try { localStorage.setItem(INTRO_KEY, "1"); } catch (e) {} box.classList.add("out"); document.body.classList.remove("noscroll"); setTimeout(() => box.remove(), 220); };
  /* Jede Seite füllt genau den Bildschirm: Inhalt größer oder kleiner skalieren, bis er gerade so passt */
  const fit = () => {
    const fz = sl.querySelector(".fz"); if (!fz) return; fz.parentNode.style.height = "";
    const cs = getComputedStyle(sl), room = sl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const tall = z => { fz.style.width = 100 / z + "%"; return fz.offsetHeight * z; };
    let lo = 0.64, hi = 1.3;
    if (tall(hi) > room) { for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (tall(m) <= room) lo = m; else hi = m; } hi = lo; }
    tall(hi); // Tagesnamen im Wochenstreifen (z. B. „Beine A“): passt einer nicht, werden alle gleich etwas kleiner statt abgeschnitten
    const dn = [...fz.querySelectorAll(".strip .dn")]; dn.forEach(x => x.style.fontSize = "");
    for (let f = dn.length ? parseFloat(getComputedStyle(dn[0]).fontSize) : 0; f > 8 && dn.some(x => x.scrollWidth > x.clientWidth + .5); ) { f -= .5; dn.forEach(x => x.style.fontSize = f + "px"); }
    const h = tall(hi) / hi;
    fz.style.transform = `scale(${hi})`; fz.parentNode.style.height = h * hi + "px";
  };
  addEventListener("resize", () => box.isConnected && fit());
  if (document.fonts) { document.fonts.ready.then(() => box.isConnected && fit()); document.fonts.addEventListener("loadingdone", () => box.isConnected && fit()); }
  if (window.ResizeObserver) new ResizeObserver(() => box.isConnected && fit()).observe(sl); // beim ersten Start ist das Fenster kurz zu klein
  const show = dir => {
    sl.innerHTML = `<div class="pane${dir ? (dir > 0 ? " fwd" : " back") : ""}"><div class="fz">${slides[i]}</div></div>`; sl.scrollTop = 0;
    const ha = sl.querySelector(".ha"); if (ha && window.halfAnim) halfAnim(ha);
    fit();
    box.querySelectorAll(".segs i").forEach((s, j) => s.className = j < i ? "done" : j === i ? "on" : "");
    box.querySelector('[data-nav="-1"]').style.visibility = i ? "visible" : "hidden";
    box.querySelector(".go").textContent = only ? "Alles klar" : i === slides.length - 1 ? "Plan öffnen" : "Weiter";
  };
  const nav = d => { if (i + d >= slides.length) return close(); if (i + d < 0) return; i += d; show(d); };
  box.addEventListener("click", ev => { const b = ev.target.closest("[data-nav]"); if (b) nav(+b.dataset.nav); });
  let x0 = null, y0 = 0;
  sl.addEventListener("touchstart", ev => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, {passive: true});
  sl.addEventListener("touchend", ev => {
    if (x0 == null) return; const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) { if (i < slides.length - 1) nav(1); } else nav(-1); }
  });
  box.addEventListener("keydown", ev => { if (ev.key === "ArrowRight") nav(1); else if (ev.key === "ArrowLeft") nav(-1); else if (ev.key === "Escape") close(); });
  show(0);
}
$("introopen").addEventListener("click", () => intro());
document.addEventListener("click", ev => { const t = ev.target.closest("[data-tech]"); if (t) { ev.preventDefault(); techPage(t.dataset.tech); } });

/* ---------- Verlauf: alle Einheiten mit Einträgen, neueste zuerst ---------- */
const extraText = en => (en.t || []).filter(c => c && (c[0] || c[1])).map(c => c[2] === "Drop-Set" ? `Drop-Set ${esc(c[0] || "–")}&nbsp;kg × ${esc(c[1] || "–")}`
  : c[2] === "Statisch halten" ? `${esc(c[1])} Sek. gehalten` : `${esc(c[1])} ${esc(c[2] || "Wdh")}`);
function showHistory() {
  const fmtDate = t => { const [y, m, d] = t.split("-"); return `${+d}.${+m}.`; };
  const cards = [];
  for (let x = sessions.length - 1; x >= 0; x--) {
    const [w, d] = sessions[x], day = S[k(w, d)] || {}, rows = [];
    for (const e of exs(w, d)) {
      const en = day[e.n];
      if (e.m) {
        const c = (en && en.s && en.s[0]) || [];
        const iv = ivOf(w, d, e).filter(Boolean), sp = spec(w, e);
        if (c[0] || c[1] || c[2] || iv.length) rows.push(`<li><b>${esc(sp.n)}</b><span>${c[0] ? (iv.length ? "Ø " : "") + esc(c[0]) : c[2] ? "erledigt" : "offen"}${c[1] ? ` · Gefühl ${esc(c[1])}/10` : ""}${iv.length ? `<br>${iv.map(x => `<span class="nb">${esc(x)}</span>`).join(" · ")}` : ""}</span></li>`);
        continue;
      }
      if (!en) continue;
      const sets = (en.s || []).filter(didSet);
      if (!sets.length) continue;
      rows.push(`<li><b>${esc(en.v || e.n)}</b><span>${sets.map(c => (e.zeit ? `${esc(c[1])}${/:/.test(c[1]) ? "" : "&nbsp;Sek."}` : c[0] ? `${esc(c[0])}&nbsp;kg × ${esc(c[1] || "–")}` : `${esc(c[1])} Wdh`) + (c[4] ? ` +&nbsp;${esc(c[4])}&nbsp;Half-Reps` : "") + (c[3] ? ` (RIR&nbsp;${esc(c[3])})` : "")).concat(extraText(en)).join(" · ")}</span></li>`);
    }
    const note = ((S._notes || {})[k(w, d)] || "").trim();
    if (!rows.length && !note) continue;
    const i = sched.findIndex(([, y]) => y === d), t = (S._fin || {})[k(w, d)] || (S._date || {})[k(w, d)], [a, b] = progress(w, d);
    cards.push(`<article class="hc"><div class="hc-hd"><div><div class="ey">Woche ${w} · Tag ${i + 1}${t ? " · " + fmtDate(t) : ""}${(S._dur || {})[k(w, d)] ? " · " + durMin(S._dur[k(w, d)]) : ""}</div>
      <h3>${esc(days[d].t)}</h3></div>${a >= b ? `<span class="ok">fertig</span>` : ""}</div>
      ${rows.length ? `<ul>${rows.join("")}</ul>` : ""}${note ? `<p class="hnote">${esc(note)}</p>` : ""}<button class="hc-go" data-hw="${w}" data-hi="${i}">Einheit öffnen</button></article>`);
  }
  const el = document.createElement("div"); el.id = "hist"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Verlauf");
  el.innerHTML = `<div class="hwrap"><div class="hhd"><h2>Verlauf</h2><button class="hx" aria-label="Schließen">✕</button></div>
    ${cards.length ? cards.join("") : `<p class="hempty">Noch keine Einträge.</p>`}<button class="btn ghost hclose">Schließen</button></div>`;
  const close = () => { el.remove(); document.documentElement.style.overflow = ""; document.removeEventListener("keydown", esc_); };
  const esc_ = ev => { if (ev.key === "Escape") close(); };
  el.addEventListener("click", ev => {
    if (ev.target.closest(".hx, .hclose")) return close();
    const g = ev.target.closest(".hc-go");
    if (g) { ui.w = +g.dataset.hw; ui.i = +g.dataset.hi; close(); save(); render(); window.scrollTo({top: 0}); }
  });
  document.addEventListener("keydown", esc_);
  document.documentElement.style.overflow = "hidden";
  document.body.appendChild(el);
}
$("histopen").addEventListener("click", showHistory);
/* Eigene Seite zu den Intensitätstechniken (beim Antippen einer blauen Markierung). Alles passt immer ohne Scrollen auf einen Bildschirm (fitTech verkleinert bei Bedarf). */
function techPage(tapped) {
  const used = new Set();
  for (let w = 1; w <= W; w++) sched.forEach(([, d]) => { if (d) exs(w, d).forEach(e => { const t = tech(w, e); if (t) used.add(t); }); });
  const list = TECH.filter(([t]) => [...used].some(x => hasTech(x, t)));
  const hit = ([t]) => hasTech(tapped, t);
  list.sort((a, b) => hit(b) - hit(a)); // die angetippte zuerst
  const el = document.createElement("div"); el.id = "hist"; el.className = "techp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Der letzte Satz");
  el.innerHTML = `<div class="hwrap"><div class="hhd"><h2>Der letzte Satz</h2><button class="hx" aria-label="Schließen">✕</button></div>
    <div class="tpb"><div class="tpi">${list.map(x => { const big = hit(x) || list.length === 1; // ausführlich nur die angetippte Technik
      return `<article class="hc${big && list.length > 1 ? " on" : ""}"><h3>${esc(x[0])}</h3>${big && x[0] === "Half-Reps" ? halfText(12) : `<p>${esc(x[1])}</p>`}${big ? `<div class="sets">${exampleRows(x[0], 3, 20, 12, 0, false)}</div>` : ""}</article>`; }).join("")}
    ${list.length === 1 ? `<article class="hc"><h3>RIR</h3><div class="rr"><b>1</b><span>Du hörst eine Wiederholung vor dem Versagen auf.</span><b>0</b><span>Du versuchst noch eine, obwohl du weißt, dass du sie nicht mehr schaffst. Dann direkt <u style="white-space:nowrap;text-decoration:none">Half-Reps</u>.</span></div><p>${HEAVY}</p></article>` : ""}</div></div></div>`;
  const fitTech = () => { // so weit verkleinern, bis alles auf den Bildschirm passt
    const box = el.querySelector(".tpb"), inn = el.querySelector(".tpi");
    for (let z = 1; z >= .55; z -= .02) {
      inn.style.width = 100 / z + "%"; inn.style.minHeight = box.clientHeight / z + "px"; inn.style.transform = `scale(${z})`;
      if (inn.offsetHeight * z <= box.clientHeight + 1) break;
    }
  };
  const close = () => { el.remove(); document.documentElement.style.overflow = ""; document.removeEventListener("keydown", esc_); removeEventListener("resize", fitTech); };
  const esc_ = ev => { if (ev.key === "Escape") close(); };
  el.addEventListener("click", close); // Tippen irgendwo schließt
  document.addEventListener("keydown", esc_);
  document.documentElement.style.overflow = "hidden";
  document.body.appendChild(el); fitTech(); addEventListener("resize", fitTech);
  if (document.fonts) document.fonts.ready.then(() => el.isConnected && fitTech());
}
let introSeen = false; try { introSeen = !!localStorage.getItem(INTRO_KEY); } catch (e) {}
if (!introSeen) intro();

/* Logo: nur zeigen, wenn die App länger nicht offen war. Nicht bei laufendem Training, nicht kurz nach dem letzten Mal, nicht beim Selbst-Neuladen. */
function bootOut() {
  let again = false; try { again = !!sessionStorage.getItem("hb-boot"); sessionStorage.setItem("hb-boot", "1"); } catch (e) {}
  if (!boot) return;
  if (again) return boot.remove();
  if (!S._run && Date.now() - lastT > LOGO) return hbBoot(boot);
  const t0 = Date.now(), full = () => Math.max(screen.width, screen.height) - innerHeight < 20; // gleich weiter, sobald das Fenster seine volle Höhe hat (sonst zuckt es)
  (function go() { if (!navigator.standalone || full() || Date.now() - t0 > 400) { boot.classList.add("out"); setTimeout(() => boot.remove(), 450); } else setTimeout(go, 30); })();
}
/* iPhone beendet Apps im Hintergrund gern. Deshalb beim Verlassen merken, wo man war, und beim Öffnen genau dort weitermachen:
   gleicher Tag, gleiche Stelle, laufende Satzpause. Gilt 15 Minuten, bei laufendem Training 4 Stunden. Danach: Tag der nächsten Einheit, ganz oben.
   Das Logo kommt erst, wenn die App über 1 Stunde nicht offen war. */
const LOGO = 60 * 6e4;
const KEEP = () => (S._run ? 240 : 15) * 6e4;
let gone = 0, lastT = 0;
const LAST_KEY = "hb-" + P.id + "-last";
function leave() {
  if (gone < 0) return; // Neustart nach langer Pause: alte Stelle nicht wieder merken
  const rest = timerRunning() && !tUp && !pre && !wo && tEnd > Date.now() ? {end: tEnd, len: tLen, name: restName, at: restAt} : null;
  try { localStorage.setItem(LAST_KEY, JSON.stringify({t: Date.now(), w: ui.w, i: ui.i, y: window.scrollY, rest})); } catch (e) {}
}
addEventListener("pagehide", leave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") { gone = Date.now(); return leave(); }
  if (navigator.standalone && gone > 0 && Date.now() - gone > KEEP() && !(timerRunning() && !tUp)) { // lag lange im Hintergrund → wie frisch geöffnet
    if (Date.now() - gone < LOGO) { if (!document.querySelector("#pad,#intro,#hist,#big,#rirs")) { goNext(); save(); render(); window.scrollTo(0, 0); } }
    else { gone = -1; try { localStorage.removeItem(LAST_KEY); sessionStorage.removeItem("hb-boot"); } catch (e) {}
    return location.reload(); }
  }
  runBar();
  document.body.style.opacity = ".999"; requestAnimationFrame(() => requestAnimationFrame(() => { document.body.style.opacity = ""; })); // Bild sicher neu zeichnen, sonst bleibt es auf dem iPhone manchmal schwarz
});
let last = null; try { last = JSON.parse(localStorage.getItem(LAST_KEY) || "null"); } catch (e) {}
lastT = (last && last.t) || 0;
if (last && !(Date.now() - last.t < KEEP() && last.w >= 1 && last.w <= W && sched[last.i])) last = null;
goNext(); if (last) { ui.w = last.w; ui.i = last.i; }
save(); render(); woRestore();
if (last && last.rest && last.rest.end > Date.now() + 1000 && !wo) startTimer(last.rest.len, last.rest.name, "", last.rest.len - (last.rest.end - Date.now()) / 1000, last.rest.at);
runFloat();
try { history.scrollRestoration = "manual"; } catch (e) {} // sonst springt der Browser selbst an die alte Stelle
const y0 = (last && last.y) || 0; window.scrollTo(0, y0); requestAnimationFrame(() => window.scrollTo(0, y0));
bootOut(); pull();
}

function hbBoot(boot, ms = 1300) { // Logo noch kurz stehen lassen, dann ausblenden
  setTimeout(() => { boot.classList.add("out"); setTimeout(() => boot.remove(), 450); }, Math.max(400, ms - performance.now()));
}

/* ---------- Im Handy-Browser: nur die Anleitung für den Home-Bildschirm ----------
   Der Plan selbst läuft am Handy nur als App. Ausnahmen: PC und „Öffnen“ im Coach-Bereich (?ansicht=1). */
const HB_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const HB_AND = /Android/.test(navigator.userAgent);
let hbPrompt = null; // Android: Installation direkt per Knopf
addEventListener("beforeinstallprompt", e => { e.preventDefault(); hbPrompt = e; const b = document.querySelector("#intro.inst"); if (b) b.classList.add("can"); });
addEventListener("appinstalled", () => { const b = document.getElementById("inst"); if (b) { b.textContent = "Installiert ✓"; b.disabled = true; } });
function hbNeedsInstall() {
  const app = navigator.standalone || ["standalone", "fullscreen", "minimal-ui"].some(m => matchMedia(`(display-mode: ${m})`).matches);
  return (HB_IOS || HB_AND) && !app && !/[?&]ansicht=1/.test(location.search);
}
function hbInstall(plan, start) {
  const boot = document.querySelector(".boot"), svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const plus = svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8.5v7M8.5 12h7"/>'), ok = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>');
  const open = ["<b>App öffnen</b>, dort geht es weiter", '<img src="/assets/wappen.svg" alt="" width="26" height="29">'];
  const dots = v => svg([5, 12, 19].map(x => `<circle cx="${v ? 12 : x}" cy="${v ? x : 12}" r="1.6" fill="currentColor"/>`).join("")), bars = svg('<path d="M5 7h14M5 12h14M5 17h14"/>'), down = svg('<path d="M5 9l7 7 7-7"/>'), menu = svg('<path d="M4 6h16M4 12h16M4 18h10"/>'); // menu = so sieht das Zeichen in Safari aus
  const share = svg('<path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>');
  /* Jeder Browser hat das Menü woanders, deshalb eigene Schritte. Geöffnet aus Instagram, Facebook usw. geht es gar nicht → Link kopieren. */
  const ua = navigator.userAgent, inApp = /Instagram|FBAN|FBAV|GSA\/|Snapchat|TikTok|musical_ly|LinkedInApp|; wv\)/.test(ua) || (HB_IOS && !/Safari\//.test(ua));
  const kind = inApp ? "inapp" : HB_IOS ? (/CriOS/.test(ua) ? "ios-chrome" : /FxiOS|EdgiOS|OPT\/|DuckDuckGo|Brave/.test(ua) ? "ios-other" : "safari") : /SamsungBrowser/.test(ua) ? "samsung" : "android";
  const add = ["Oben rechts <b>„Hinzufügen“</b>", ok];
  const main = HB_IOS ? "Safari" : "Chrome", addIos = [["<b>„Zum Home-Bildschirm“</b><small>Nicht da? Erst auf <b>Mehr</b></small>", plus], add, open];
  const steps = {
    safari: [[`Unten rechts auf <b>•••</b> tippen<small>Nicht da? Dann unten links auf <b class="ic">${menu}</b></small>`, dots()], [`<b>Teilen</b>, dann <b class="ic">Mehr anzeigen ${down}</b>`, share], ["<b>„Zum Home-Bildschirm“</b>", plus], add, open],
    "ios-chrome": [["In der Adressleiste auf <b>Teilen</b>", share], ["<b>Mehr anzeigen</b>", down], ["<b>„Zum Home-Bildschirm“</b>", plus], add, open],
    "ios-other": [["Im Menü auf <b>Teilen</b>", share], ...addIos],
    android: [["Oben rechts auf <b>⋮</b> tippen", dots(1)], ["<b>„Zum Startbildschirm hinzufügen“</b><small>Heißt manchmal auch <b>„Installieren“</b></small>", plus], ["<b>„Installieren“</b> bestätigen", ok], open],
    samsung: [["Unten rechts auf <b>☰</b> tippen", bars], ["<b>„Seite hinzufügen zu“</b>", plus], ["<b>„Startbildschirm“</b>, dann <b>„Hinzufügen“</b>", ok], open],
    inapp: [[`<b>${main}</b> öffnen`, svg('<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>')], ["Link in die <b>Adressleiste</b> einfügen", ok]]
  }[kind];
  const note = {safari: "Siehst du unten direkt das Teilen-Symbol? Dann fällt Schritt 1 weg.", "ios-chrome": "Klappt es nicht? Öffne den Link in <b>Safari</b>.", "ios-other": "Klappt es nicht? Öffne den Link in <b>Safari</b>.", android: "", samsung: "", inapp: "In diesem Fenster lässt sich die App nicht hinzufügen."}[kind];
  document.body.innerHTML = `<div id="intro" class="inst${hbPrompt ? " can" : ""}"><div class="in"><div class="sl">
    <div class="k"></div><h2>Ab auf den<br><em>${HB_IOS ? "Home-Bildschirm." : "Startbildschirm."}</em></h2>
    <p class="lead">Dein Plan läuft als App. Leg sie dir zuerst auf ${HB_IOS ? "den Home-Bildschirm" : "den Startbildschirm"}.</p>
    <button class="btn go" id="inst">App installieren</button>${inApp ? '<button class="btn go" id="cplink">Link kopieren</button>' : ""}
    <ol class="steps">${steps.map(([t, i], j) => `<li><span class="si">${i}</span><span class="sn">${j + 1}</span><p>${t}</p></li>`).join("")}</ol>
    ${note ? `<p class="fine">${note}</p>` : ""}${HB_AND && !("onbeforeinstallprompt" in window) ? '<button class="btn ghost" id="noinst">Klappt nicht? Im Browser öffnen</button>' : ""}</div></div></div>`;
  document.querySelector(".inst .k").textContent = plan.title || "Dein Plan";
  document.getElementById("inst").onclick = () => { if (hbPrompt) hbPrompt.prompt(); };
  const cp = document.getElementById("cplink");
  if (cp) cp.onclick = () => {
    const done = () => { cp.textContent = "Kopiert ✓"; }, old = () => { const t = document.createElement("textarea"); t.value = location.href; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) {} t.remove(); done(); };
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(location.href).then(done, old) : old();
  };
  const no = document.getElementById("noinst"); if (no) no.onclick = start; // nur Browser, die keine Apps installieren können
  if (boot) hbBoot(boot, 2000); // Aarons Wunsch: hier 2 Sekunden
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
  if (!P0.remote) { window.PLAN = expand(P0); hbMain(); return; } // (zurzeit liegen alle Pläne in der Datenbank)
  const CK = "hb-" + P0.id + "-code", PK = "hb-" + P0.id + "-plan", C = window.HB_CONFIG || {};
  const m = location.hash.match(/[#&]k=([\w-]+)/);
  if (m) try { localStorage.setItem(CK, m[1]); } catch (e) {}
  let code = ""; try { code = localStorage.getItem(CK) || ""; } catch (e) {}
  const cached = () => { try { return JSON.parse(localStorage.getItem(PK) || "null"); } catch (e) { return null; } };
  const go = (plan, data) => {
    const start = () => { window.PLAN = expand(Object.assign({}, plan, {id: P0.id})); hbMain(); };
    if (!hbNeedsInstall()) return start();
    hbInstall(plan, start); rescue(plan, data);
  };
  /* Wer vorher im Browser trainiert hat: noch nicht hochgeladene Einträge retten, bevor es in der App weitergeht */
  const rescue = (plan, data) => {
    let o = null; try { o = JSON.parse(localStorage.getItem(plan.key) || "null"); } catch (e) {}
    if (!o || !o.dirty || !o.S || !Object.keys(o.S).length) return;
    const call = (fn, b) => fetch(C.url.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {method: "POST", headers: {"apikey": C.key, "Content-Type": "application/json"}, body: JSON.stringify(Object.assign({p_plan: P0.id, p_code: code}, b))}).then(r => r.ok ? r : Promise.reject(r.status));
    (data ? Promise.resolve({data}) : call("hb_load", {}).then(r => r.json())).then(j => {
      if ((+((j && j.data) || {}).m || 0) >= (+o.m || 0)) return;
      return call("hb_save", {p_data: {v: 2, m: o.m, S: o.S}}).then(() => { o.dirty = false; localStorage.setItem(plan.key, JSON.stringify(o)); });
    }).catch(() => {});
  };
  const msg = t => { const b = document.querySelector(".boot"); if (b) b.remove(); document.body.innerHTML = `<main class="wrap" style="padding:48px 18px;text-align:center"><img src="/assets/wappen.svg" alt="" width="48" height="55" style="display:block;margin:0 auto"><p style="margin-top:16px">${t}</p></main>`; };
  const ask = t => { // falls ein Browser den Code beim Hinzufügen zum Home-Bildschirm verliert
    msg(t); const m = document.querySelector("main");
    m.insertAdjacentHTML("beforeend", '<input id="lk" class="lk" inputmode="url" autocomplete="off" autocapitalize="off" placeholder="https://hantelbaaron.de/…" aria-label="Persönlicher Link"><button class="btn lkb" id="lkb">Plan öffnen</button>');
    document.getElementById("lkb").onclick = () => {
      const v = document.getElementById("lk").value.trim(), k = v.match(/[#&]k=([\w-]+)/), p = v.match(/[?&]p=([a-z0-9-]+)/) || v.match(/hantelbaaron\.de\/(?!plan\/)([a-z0-9-]+)\//);
      if (!k) { m.querySelector("p").textContent = "Das ist nicht der ganze Link. Kopier ihn nochmal komplett."; return; }
      const id = p ? p[1] : P0.id; try { localStorage.setItem("hb-" + id + "-code", k[1]); } catch (e) {}
      if (id === P0.id) { history.replaceState(null, "", location.pathname + location.search + "#k=" + k[1]); location.reload(); }
      else location.href = (/^(aaron|rudi)$/.test(id) ? "/" + id + "/" : "/plan/?p=" + id) + "#k=" + k[1];
    };
  };
  if (!code || !C.url || !C.key) { const c = cached(); return c ? go(c) : ask("Füg einmal den Link ein, den du von mir bekommen hast."); }
  window.HB_PK = PK;
  const have = cached(); if (have) return go(have); // schon mal geöffnet → sofort zeigen, Änderungen holt pull() im Hintergrund
  // erstes Öffnen: Das Logo steht schon da (class="boot"), bis der Plan geladen ist
  fetch(C.url.replace(/\/$/, "") + "/rest/v1/rpc/hb_load", {method: "POST", headers: {"apikey": C.key, "Content-Type": "application/json"}, body: JSON.stringify({p_plan: P0.id, p_code: code})})
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => { if (!j || !j.plan) throw 0; try { localStorage.setItem(PK, JSON.stringify(j.plan)); } catch (e) {} go(j.plan, j.data); })
    .catch(st => { const c = st === 403 ? null : cached(); c ? go(c) : msg(st === 403 ? "Zugangscode ungültig. Bitte öffne den Plan über deinen persönlichen Link." : "Plan konnte nicht geladen werden – bist du online? Sonst den persönlichen Link nochmal öffnen."); });
})();

/* Kein Zoom per Zwei-Finger-Geste (iPhone ignoriert user-scalable=no in Safari) */
["gesturestart", "gesturechange"].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));
// (kein touchmove-Blocker: der bremst auf dem iPhone jedes Scrollen; Rest regelt touch-action in base.css)
