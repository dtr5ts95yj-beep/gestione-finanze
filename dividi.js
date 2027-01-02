/* DIVIDI SPESE — modulo di Gestione Rate. Dati solo su questo telefono (IndexedDB). */
"use strict";
const BASE_DIVIDI = (document.currentScript && document.currentScript.src) || location.href;
window.creaDividi = (A, MODO) => {
const BASE = BASE_DIVIDI; // MODO: "dividi" (solo su questo telefono), "familiari" (nell'app completa), "famiglia" (app di Alessia)
const esc = A.esc;

/* ---------- utilità ---------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const oggi = () => iso(new Date());
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
const fmtD = s => { const d = parse(s); return `${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const giorniDa = s => Math.floor((parse(oggi()) - parse(s)) / 864e5);
function soldi(n, cur){
  try { return (+n || 0).toLocaleString("it-IT", {style:"currency", currency: cur || "EUR", minimumFractionDigits:2, maximumFractionDigits:2, useGrouping:"always"}); }
  catch(e){ return (+n || 0).toFixed(2).replace(".", ",") + " " + (cur || "EUR"); }
}
const fc = (c, cur) => soldi(c / 100, cur);
const num = v => { let s = String(v ?? "").trim().replace(/\s|€/g, ""); if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); const n = Number(s); return isFinite(n) ? n : NaN; };
const numTxt = n => n === "" || n == null || isNaN(n) ? "" : String(+(+n).toFixed(4)).replace(".", ",");
const VALUTE = ["EUR","USD","GBP","CHF","CZK","PLN","HUF","HRK","RON","BGN","SEK","NOK","DKK","TRY","JPY","CNY","AUD","CAD","MAD","EGP","THB"];
const CI = { // icone per le categorie
  cibo:'<path d="M7 2v9M4 2v5a3 3 0 0 0 6 0V2M7 11v11"/><path d="M18 2c-2 0-3.5 2-3.5 6s1.5 5 3.5 5v9"/>',
  spesa:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.5a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6"/>',
  trasporti:'<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 21l1.5-4M16 21l-1.5-4M8 14h.01M16 14h.01"/>',
  auto:'<path d="M5 16l1.5-5h11L19 16"/><rect x="3" y="16" width="18" height="4" rx="1"/><circle cx="7.5" cy="20" r="1.5"/><circle cx="16.5" cy="20" r="1.5"/>',
  benzina:'<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/>',
  casa:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  letto:'<path d="M2 19V6M2 15h20v4M22 15v-3a3 3 0 0 0-3-3h-8v6"/><circle cx="6.5" cy="11" r="2"/>',
  vacanze:'<path d="M12 22V10"/><path d="M12 10C9 6 5 6 3 8c3 0 6 .5 9 2zM12 10c3-4 7-4 9-2-3 0-6 .5-9 2zM12 10c-1.5-4-.5-7 2-8 .5 3 0 6-2 8z"/><path d="M5 22c2-2 12-2 14 0"/>',
  aereo:'<path d="M10.5 3.5l2 7.5h5.5a2 2 0 0 1 0 4h-5.5l-2 7.5H8l1.5-7.5H5l-1.5 2H2L3 13 2 9h1.5L5 11h4.5L8 3.5z"/>',
  svago:'<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/><path d="M13 5v2M13 11v2M13 17v2"/>',
  bere:'<path d="M6 3h12l-2 18H8z"/><path d="M6.5 8h11"/>',
  caffe:'<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
  bollette:'<path d="M5 2v20l2.5-1.5L10 22l2-1.5 2 1.5 2.5-1.5L19 22V2l-2.5 1.5L14 2l-2 1.5L10 2 7.5 3.5z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  salute:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  regali:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8C10 4 6 4 7 7c.4 1 2 1 5 1zM12 8c2-4 6-4 5-1-.4 1-2 1-5 1z"/>',
  sport:'<path d="M6.5 6.5v11M17.5 6.5v11M6.5 12h11M3.5 9v6M20.5 9v6"/>',
  vestiti:'<path d="M8 3l4 2 4-2 5 4-3 4-2-1.5V21H8V9.5L6 11 3 7z"/>',
  animali:'<circle cx="5" cy="10" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="19" cy="10" r="2"/><path d="M12 11c-3 0-6 4-6 7 0 2 1.5 3 3 3 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.5 0 3-1 3-3 0-3-3-7-6-7z"/>',
  bambini:'<path d="M3 11h13a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><path d="M16 11V7a4 4 0 0 0-4-4v8M16 7l3-2"/><circle cx="7" cy="19" r="2"/><circle cx="14" cy="19" r="2"/>',
  tecnologia:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  musica:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  soldi:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
  altro:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>'
};
const CAT_BASE = [
  {id:"cibo", n:"Cibo", c:"#ffb36b", i:"cibo"}, {id:"spesa", n:"Spesa", c:"#6ee7b7", i:"spesa"}, {id:"casa", n:"Casa", c:"#b44dff", i:"casa"},
  {id:"auto", n:"Auto", c:"#7cc4ff", i:"auto"}, {id:"trasporti", n:"Trasporti", c:"#5eead4", i:"trasporti"}, {id:"vacanze", n:"Vacanze", c:"#ffd166", i:"vacanze"},
  {id:"svago", n:"Svago", c:"#ff6fb5", i:"svago"}, {id:"bollette", n:"Bollette", c:"#ff8a8a", i:"bollette"}, {id:"salute", n:"Salute", c:"#7c5cff", i:"salute"},
  {id:"regali", n:"Regali", c:"#c9b6ff", i:"regali"}, {id:"altro", n:"Altro", c:"#b9addb", i:"altro"}
];
const CAT_NO = {n:"Senza categoria", c:"#9a90b8", i:CI.soldi};
const cat = k => { const x = D && D.meta.cats.find(c => c.id === k); return x ? {n: x.n, c: x.c, i: CI[x.i] || CI.altro} : CAT_NO; };
const svg = (p, cls = "ico") => `<svg class="${cls}" viewBox="0 0 24 24">${p}</svg>`;
const ICO_RIMB = '<path d="M7 7h13l-4-4M17 17H4l4 4"/>';
const COL_G = ["#ff6fb5","#b44dff","#7cc4ff","#6ee7b7","#ffb36b","#ffd166","#7c5cff","#ff8a8a","#5eead4","#c9b6ff"];
const COL_P = ["#4da3ff","#ff6fb5","#ffd166","#6ee7b7","#ffb36b","#c9b6ff"]; // famiglia: un colore per persona (Andrea blu, Alessia rosa)
const colP = (g, id) => { const k = g.people.findIndex(p => p.id === id); return COL_P[(k < 0 ? 0 : k) % COL_P.length]; };
const pallino = c => `<i class="fm-dot" style="--c:${c}"></i>`;
const inizialeColore = (s, k) => `<span class="dv-av" style="--c:${COL_G[k % COL_G.length]}">${esc((s || "?").trim().charAt(0).toUpperCase())}</span>`;

/* ---------- archivio (IndexedDB) ---------- */
const FAM = MODO === "famiglia", FAMIL = MODO !== "dividi", VISTA = MODO === "dividi" ? "dividi" : "familiari";
const GID = "famiglia", OWNER = "andrea"; // il gruppo di famiglia ha gli stessi codici su tutti i telefoni, così si unisce da solo
const DBN = FAM ? "dividi-famiglia" : FAMIL ? "spese-familiari" : "dividi-spese", ST = "dati", FALLBACK = DBN + "-copia";
let D = null, dbp = null;
const vuoto = () => ({v:1, groups:[], meta:{lastBackup:null, firstUse: oggi(), myName:"Io"}});
function apri(){ if (!dbp) dbp = new Promise((ok, ko) => { const r = indexedDB.open(DBN, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); return dbp; }
async function leggi(){ const db = await apri(); return new Promise((ok, ko) => { const q = db.transaction(ST).objectStore(ST).get("stato"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); }
async function scrivi(o){ const db = await apri(); return new Promise((ok, ko) => { const t = db.transaction(ST, "readwrite"); t.objectStore(ST).put(o, "stato"); t.oncomplete = ok; t.onerror = () => ko(t.error); }); }
function sistema(o){
  o = o && typeof o === "object" ? o : vuoto();
  o.groups = Array.isArray(o.groups) ? o.groups : []; o.meta = Object.assign({lastBackup:null, firstUse: oggi(), myName:"Io"}, o.meta || {});
  if (!Array.isArray(o.meta.cats) || !o.meta.cats.length) o.meta.cats = CAT_BASE.map(c => ({...c}));
  o.meta.caricati ||= {}; if (o.meta.caricoRata === undefined) o.meta.caricoRata = null; o.meta.ricariche ||= []; o.meta.tombR ||= {}; if (o.meta.azzerato === undefined) o.meta.azzerato = null;
  for (const [k, v] of Object.entries(o.meta.caricati)) if (k.length === 7){ // vecchio formato: un valore per mese
    if (v && v.mano && v.a > 0) o.meta.ricariche.push({id: "m" + k, date: k + "-01", a: v.a, n: "", ts: v.mod || 1, mod: v.mod || 1});
    delete o.meta.caricati[k]; }
  o.meta.io ||= {}; o.meta.tombG ||= {}; o.meta.tombC ||= {}; if (o.meta.sync === undefined) o.meta.sync = null;
  o.groups.forEach(g => { if (!(g.id in o.meta.io)){ const me = (g.people || []).find(p => p.me); if (me) o.meta.io[g.id] = me.id; } g.shared = FAMIL; });
  if (FAMIL){
    if (!o.groups.some(g => g.id === GID)) o.groups.unshift({id: GID, name: "Spese mensili", currency: "EUR", created: oggi(), archived: false, shared: true, owner: OWNER, mod: 0,
      people: [{id: OWNER, name: "Andrea", mod: 0}, {id: "alessia", name: "Alessia", mod: 0}], items: []});
    if (!FAM){ o.meta.io[GID] = o.meta.io[GID] || OWNER; const m = o.groups.find(g => g.id === GID); if (m && m.name === "Spese familiari"){ m.name = "Spese mensili"; m.mod = Date.now(); } }
    o.groups.forEach(g => { g.owner ||= OWNER; });
  } else o.meta.sync = null;
  o.groups.forEach(g => { g.items && g.items.forEach(e => { if (e.cat === "alloggio") e.cat = "casa"; }); g.people ||= []; g.items ||= []; g.currency ||= "EUR"; g.created ||= oggi(); g.archived = !!g.archived; });
  return o;
}
function salva(senzaSync){
  if (!senzaSync) programmaSync();
  const copia = JSON.parse(JSON.stringify(D));
  scrivi(copia).catch(() => { try { localStorage.setItem(FALLBACK, JSON.stringify(copia)); } catch(e){ A.avviso("Impossibile salvare i dati di Dividi spese"); } });
}
const pronto = (async () => {
  try { D = sistema(await leggi()); }
  catch(e){ try { D = sistema(JSON.parse(localStorage.getItem(FALLBACK))); } catch(_){ D = vuoto(); } }
  if (MODO === "familiari" && !D.meta.migrato){ // la chiave e i soldi caricati prima stavano in Dividi spese: li porto qui una volta sola
    D.meta.migrato = true;
    try { const vecchio = await new Promise((ok) => { const r = indexedDB.open("dividi-spese", 1); r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => { try { const q = r.result.transaction(ST).objectStore(ST).get("stato"); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch(e){ ok(null); } }; r.onerror = () => ok(null); });
      if (vecchio && vecchio.meta){ if (!D.meta.sync && vecchio.meta.sync && vecchio.meta.sync.t) D.meta.sync = {...vecchio.meta.sync, last: null, err: null};
        if (vecchio.meta.caricati) D.meta.caricati = {...vecchio.meta.caricati, ...D.meta.caricati};
        if (vecchio.meta.caricoRata != null && D.meta.caricoRata == null) D.meta.caricoRata = vecchio.meta.caricoRata;
        if (Array.isArray(vecchio.meta.cats) && vecchio.meta.cats.length) D.meta.cats = vecchio.meta.cats; }
    } catch(e){}
    salva(true);
  }
  if (FAM && location.hash.includes("SPESE1:")){ const c = leggiCodice(decodeURIComponent(location.hash)); if (c && !D.meta.sync){ D.meta.sync = c; salva(true); } history.replaceState(null, "", location.pathname); }
  if (aggiornaCaricati()) salva(true);
  if (seminaFisse() | generaFisse()) salva();
  setTimeout(() => { if (D.groups.length) caricaPdf().catch(() => {}); }, 4000);
  ridisegna();
  sincronizza(false);
})();
let ultimoMese = (d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"))(new Date());
document.addEventListener("visibilitychange", () => { if (document.hidden) return;
  if (FAMIL && ultimoMese !== meseOra()){ ultimoMese = meseOra(); ui.mese = null; try { ridisegna(); } catch (e) {} } // è cambiato il mese: si riparte dal mese nuovo
  sincronizza(false); });
window.addEventListener("online", () => sincronizza(false));
setInterval(() => { if (!document.hidden) sincronizza(false); }, 60000);

/* ---------- calcoli (tutto in centesimi della valuta del gruppo) ---------- */
// Divide un totale in centesimi secondo dei pesi. I centesimi che avanzano vanno a chi ha il resto più alto, a pari resto a chi viene prima nell'elenco.
function ripartisci(tot, pesi){
  const W = pesi.reduce((a, p) => a + p.w, 0), out = {};
  if (!(W > 0) || !pesi.length) return out;
  const base = pesi.map((p, i) => { const ex = tot * p.w / W, f = Math.floor(ex + 1e-9); return {id: p.id, c: f, r: ex - f, i}; });
  let resto = tot - base.reduce((a, b) => a + b.c, 0);
  const ord = [...base].sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; resto > 0; k = (k + 1) % ord.length){ ord[k].c++; resto--; }
  base.forEach(b => out[b.id] = (out[b.id] || 0) + b.c);
  return out;
}
const ordine = (g, lista, key) => { const pos = Object.fromEntries(g.people.map((p, i) => [p.id, i])); return [...lista].sort((a, b) => (pos[a[key]] ?? 99) - (pos[b[key]] ?? 99)); };
function calcola(g, e){
  if (e.type === "rimborso"){ const c = Math.round(+e.amount * 100); return {tot: c, pag: {[e.from]: c}, quote: {[e.to]: c}}; }
  const rate = e.currency && e.currency !== g.currency ? +e.rate : 1;
  const tot = Math.round(+e.amount * rate * 100);
  const pag = ripartisci(tot, ordine(g, e.payers, "pid").map(p => ({id: p.pid, w: +p.amount})));
  const parts = ordine(g, e.split.parts, "pid");
  const quote = ripartisci(tot, parts.map(p => ({id: p.pid, w: e.split.mode === "uguale" ? 1 : +p.v})));
  return {tot, pag, quote};
}
function saldi(g){
  const b = Object.fromEntries(g.people.map(p => [p.id, 0]));
  g.items.forEach(e => { const r = calcola(g, e);
    for (const [k, c] of Object.entries(r.pag)) b[k] = (b[k] || 0) + c;
    for (const [k, c] of Object.entries(r.quote)) b[k] = (b[k] || 0) - c; });
  return b;
}
// Chi paga chi: prima abbina chi ha esattamente lo stesso importo, poi il debito più grande con il credito più grande.
function semplifica(g, b){
  const pos = Object.fromEntries(g.people.map((p, i) => [p.id, i]));
  const cr = [], db = [];
  for (const [id, v] of Object.entries(b)){ if (v > 0) cr.push({id, v}); else if (v < 0) db.push({id, v: -v}); }
  const out = [];
  for (const d of db){ const c = cr.find(x => x.v > 0 && x.v === d.v); if (c){ out.push({da: d.id, a: c.id, c: d.v}); c.v = 0; d.v = 0; } }
  const mag = (L) => L.filter(x => x.v > 0).sort((x, y) => y.v - x.v || pos[x.id] - pos[y.id])[0];
  for (let n = 0; n < 500; n++){ const c = mag(cr), d = mag(db); if (!c || !d) break;
    const m = Math.min(c.v, d.v); out.push({da: d.id, a: c.id, c: m}); c.v -= m; d.v -= m; }
  return out;
}
const spese = g => g.items.filter(e => e.type !== "rimborso");
const totaleGruppo = g => spese(g).reduce((a, e) => a + calcola(g, e).tot, 0);
const io = g => g.people.find(p => p.me);
const nome = (g, id) => (g.people.find(p => p.id === id) || {name: "?"}).name;
const collegata = (g, pid) => g.items.some(e => e.type === "rimborso" ? (e.from === pid || e.to === pid) : (e.payers.some(p => p.pid === pid) || e.split.parts.some(p => p.pid === pid)));
const getG = id => D.groups.find(g => g.id === id);
const tu = p => esc(p.name) + (p.me && p.name.trim().toLowerCase() !== "io" ? " (io)" : "");

/* ---------- filtri ---------- */
const ui = {g: null, tab: "spese", fP: "", fT: "tutto", fDa: "", fA: "", arch: false, mod: false};
function intervallo(){
  const t = parse(oggi());
  if (ui.fT === "mese") return [iso(new Date(t.getFullYear(), t.getMonth(), 1)), iso(new Date(t.getFullYear(), t.getMonth() + 1, 0))];
  if (ui.fT === "mesePrec") return [iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), iso(new Date(t.getFullYear(), t.getMonth(), 0))];
  if (ui.fT === "30") { const d = new Date(t); d.setDate(d.getDate() - 29); return [iso(d), oggi()]; }
  if (ui.fT === "anno") return [`${t.getFullYear()}-01-01`, `${t.getFullYear()}-12-31`];
  if (ui.fT === "date") return [ui.fDa || "0000-01-01", ui.fA || "9999-12-31"];
  return ["0000-01-01", "9999-12-31"];
}
function filtrate(g){
  const [da, a] = intervallo();
  return g.items.filter(e => e.date >= da && e.date <= a && (!ui.fP ||
    (e.type === "rimborso" ? (e.from === ui.fP || e.to === ui.fP) : (e.payers.some(p => p.pid === ui.fP) || e.split.parts.some(p => p.pid === ui.fP)))));
}
const filtroAttivo = () => ui.fP || ui.fT !== "tutto";
function barraFiltri(g){
  return `<div class="dv-filtri">
    <select id="dvFP" aria-label="Persona"><option value="">Tutte le persone</option>${g.people.map(p => `<option value="${p.id}"${ui.fP === p.id ? " selected" : ""}>${tu(p)}</option>`).join("")}</select>
    <select id="dvFT" aria-label="Periodo">${[["tutto","Sempre"],["mese","Questo mese"],["mesePrec","Mese scorso"],["30","Ultimi 30 giorni"],["anno","Quest'anno"],["date","Scegli le date"]].map(([v, t]) => `<option value="${v}"${ui.fT === v ? " selected" : ""}>${t}</option>`).join("")}</select></div>
    ${ui.fT === "date" ? `<div class="griglia2"><div class="campo"><label>Dal</label><input type="date" id="dvFDa" value="${ui.fDa}"></div><div class="campo"><label>Al</label><input type="date" id="dvFA" value="${ui.fA}"></div></div>` : ""}`;
}

/* ---------- schermate ---------- */
let EL = null;
function render(el){
  EL = el;
  if (!D){ el.innerHTML = `<div class="riga-titolo"><div><div class="sopra">Spese di gruppo</div><h1>Dividi spese</h1></div></div><div class="vuoto-msg">Carico…</div>`; return; }
  if (FAMIL){ if (FAM && !D.meta.sync){ el.innerHTML = vCollega(); lega(el); return; } scegliIo(); }
  const g = ui.g && getG(ui.g);
  if (!g) ui.g = null;
  if (FAMIL){ const gf = (ui.g && getG(ui.g)) || getG(GID); ui.g = gf ? gf.id : null; el.innerHTML = gf ? vFamiglia(gf) : ""; lega(el); return; }
  el.innerHTML = g ? vGruppo(g) : vElenco();
  lega(el);
}
function ridisegna(){ if (EL && EL.isConnected && A.vista() === VISTA) render(EL); }

function promemoriaBackup(){
  if (FAMIL || !D.groups.length) return "";
  const lb = D.meta.lastBackup;
  if (lb && giorniDa(lb) < 30) return "";
  return `<div class="carta avviso-carta"><b>${lb ? `Ultimo backup ${giorniDa(lb)} giorni fa` : "Non hai ancora fatto un backup"}</b>
    <span class="tenue">I dati sono solo su questo telefono. Un backup salva rate e spese di gruppo in un file (es. su iCloud Drive).</span>
    <button class="btn secondario" data-d="backup">Fai il backup ora</button></div>`;
}
function vElenco(){
  if (FAM && !D.meta.sync) return vCollega();
  if (FAMIL) D.groups.sort((a, b) => (b.id === GID) - (a.id === GID));
  const att = D.groups.filter(g => !g.archived), arc = D.groups.filter(g => g.archived);
  const riga = (g, k) => { const me = io(g), b = saldi(g), mio = me ? b[me.id] : 0, n = spese(g).length;
    if (ui.mod && !(FAMIL && g.id === GID)) return `<div class="voce">${inizialeColore(g.name, k)}<span class="corpo"><b class="taglia">${esc(g.name)}</b><small>${g.people.length} persone · ${n} ${n === 1 ? "spesa" : "spese"}</small></span>
      <button class="btn pericolo piccolo" data-d="delGruppo" data-a="${g.id}">Elimina</button></div>`;
    return `<button class="voce" data-d="apri" data-a="${g.id}">${inizialeColore(g.name, k)}
      <span class="corpo"><b class="taglia">${esc(g.name)}</b><small>${FAMIL && g.id === GID ? "ogni mese · " : ""}${g.people.length} persone · ${n} ${n === 1 ? "spesa" : "spese"}</small>
      ${mio > 0 ? `<span class="pill verde">Ricevi ${fc(mio, g.currency)}</span>` : mio < 0 ? `<span class="pill rosso">Devi ${fc(-mio, g.currency)}</span>` : `<span class="pill rosa">In pari</span>`}</span>
      <span class="imp">${fc(totaleGruppo(g), g.currency)}</span></button>`; };
  const main = FAMIL && getG(GID);
  return `<div class="riga-titolo"><div><div class="sopra">${FAMIL ? esc(main ? main.people.map(p => p.name).join(" e ").replace(/ e (?=.* e )/g, ", ") : "") : "Spese di gruppo"}</div><h1>${FAMIL ? "Spese familiari" : "Dividi spese"}</h1></div>
      <button class="btn piccolo" data-d="nuovoGruppo">+ Gruppo</button></div>
    ${promemoriaBackup()}
    ${FAMIL ? statoSync() : ""}
    ${FAMIL && !FAM && !D.meta.sync ? `<div class="carta"><b>Condividi con Alessia</b><span class="tenue">Collega le Spese familiari a GitHub: Alessia le vede e le aggiunge dalla sua app.</span><button class="btn secondario" data-d="condividi">Collega e condividi</button></div>` : ""}
    <div class="affianca">${D.groups.length > (FAMIL ? 1 : 0) ? `<button class="btn ${ui.mod ? "" : "vuoto "}piccolo" data-d="mod">${ui.mod ? "Fine" : "Modifica elenco"}</button>` : ""}<button class="btn vuoto piccolo" data-d="categorie">Categorie</button>${FAMIL && !FAM ? `<button class="btn vuoto piccolo" data-d="condividi">Condivisione</button>` : ""}</div>
    ${ui.mod ? `<span class="tenue">Tocca “Elimina” per togliere un gruppo, poi “Fine” per tornare all'elenco.</span>` : ""}
    ${att.length ? `<div class="lista">${att.map(riga).join("")}</div>`
      : `<div class="carta"><b>Nessun gruppo</b><span class="tenue">Crea un gruppo per un viaggio, una cena o le spese di casa. Aggiungi le persone, poi le spese: l'app calcola chi deve dare quanto a chi.</span>
        <button class="btn" data-d="nuovoGruppo">Crea il primo gruppo</button></div>`}
    ${arc.length ? `<button class="btn vuoto piccolo" data-d="arch">${ui.arch ? "Nascondi" : "Mostra"} archiviati (${arc.length})</button>
      ${ui.arch ? `<div class="lista">${arc.map((g, k) => riga(g, k + att.length)).join("")}</div>` : ""}` : ""}`;
}
function vGruppo(g){
  const me = io(g), b = saldi(g), mio = me ? b[me.id] : 0;
  const seg = [["spese","Spese"],["saldi","Saldi"],["riep","Riepilogo"]];
  const cand = g.people.filter(p => !(FAM && p.id === (g.owner || OWNER)));
  const main = FAMIL && g.id === GID;
  return `<button class="dv-indietro" data-d="indietro"><svg class="ico" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>${FAMIL ? "Spese familiari" : "Gruppi"}</button>
    <div class="riga-titolo"><div style="min-width:0"><div class="sopra">${FAMIL ? esc(g.people.map(p => p.name).join(" e ").replace(/ e (?=.* e )/g, ", ")) : `${g.people.length} persone · ${g.currency}${g.archived ? " · archiviato" : ""}`}</div><h1 class="dv-tit">${esc(g.name)}</h1></div>
      <button class="btn piccolo vuoto" data-d="impGruppo" aria-label="Impostazioni">${FAMIL ? "Opzioni" : "Modifica"}</button></div>
    ${main ? cartaMese(g) : ""}
    ${g.people.length && !io(g) ? `<div class="carta avviso-carta"><b>Chi sei tu?</b><span class="tenue">Serve per mostrarti il tuo saldo e per segnare a tuo nome le spese che aggiungi. Vale solo su questo telefono.</span>
      <div class="dv-chips">${cand.map(p => `<button type="button" class="chip-g" data-d="sonoIo" data-a="${p.id}">${esc(p.name)}</button>`).join("")}</div></div>` : ""}
    <div class="dv-testa"><div><span>Totale speso</span><b>${fc(totaleGruppo(g), g.currency)}</b></div>
      <div class="${mio > 0 ? "pos" : mio < 0 ? "neg" : ""}"><span>${me ? "Il mio saldo" : "Saldo"}</span><b>${mio > 0 ? "+" : ""}${fc(mio, g.currency)}</b><small>${mio > 0 ? "devi ricevere" : mio < 0 ? "devi dare" : "in pari"}</small></div></div>
    <div class="segmenti dv-seg3">${seg.map(([k, t]) => `<button data-d="tab" data-a="${k}" aria-pressed="${ui.tab === k}">${t}</button>`).join("")}</div>
    ${ui.tab === "saldi" ? tabSaldi(g, b) : ui.tab === "riep" ? tabRiep(g) : tabSpese(g)}
    <div style="height:64px" aria-hidden="true"></div>
    <button class="dv-fab" data-d="nuovaSpesa" aria-label="Aggiungi spesa"><svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`;
}
function rigaVoce(g, e){
  const r = calcola(g, e);
  if (e.type === "rimborso") return `<button class="voce dv-rimb" data-d="apriVoce" data-a="${e.id}"><span class="dv-cat" style="--c:#ffd166">${svg(ICO_RIMB)}</span>
    <span class="corpo"><b class="taglia">${esc(nome(g, e.from))} ha dato a ${esc(nome(g, e.to))}</b><small>Rimborso${e.note ? " · " + esc(e.note) : ""}</small></span>
    <span class="imp">${fc(r.tot, g.currency)}</span></button>`;
  const me = io(g), mia = me ? r.quote[me.id] || 0 : 0, c = cat(e.cat);
  const chi = Object.keys(r.pag).length > 1 ? `${Object.keys(r.pag).length} persone` : esc(nome(g, e.payers[0] && e.payers[0].pid));
  const estera = e.currency && e.currency !== g.currency ? ` · ${soldi(+e.amount, e.currency)}` : "";
  return `<button class="voce" data-d="apriVoce" data-a="${e.id}"><span class="dv-cat" style="--c:${c.c}">${svg(c.i)}</span>
    <span class="corpo"><b class="taglia">${esc(e.desc)}</b><small>${FAMIL ? chi : `Pagato da ${chi}`}${estera}</small>${mia && !FAMIL ? `<small>La mia parte ${fc(mia, g.currency)}</small>` : ""}</span>
    <span class="imp">${fc(r.tot, g.currency)}</span></button>`;
}
function tabSpese(g){
  const L = filtrate(g).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const gruppi = []; L.forEach(e => { const u = gruppi[gruppi.length - 1]; if (u && u.d === e.date) u.l.push(e); else gruppi.push({d: e.date, l: [e]}); });
  return `${g.items.length ? barraFiltri(g) : ""}
    <div class="affianca"><button class="btn secondario piccolo" data-d="nuovaSpesa">+ Spesa</button><button class="btn vuoto piccolo" data-d="nuovoRimb">+ Rimborso</button></div>
    ${!g.people.length ? `<div class="carta"><b>Aggiungi le persone</b><span class="tenue">Prima di inserire le spese, aggiungi chi fa parte del gruppo.</span><button class="btn" data-d="impGruppo">Aggiungi persone</button></div>` : ""}
    ${gruppi.length ? gruppi.map(x => `<h2><span>${fmtD(x.d)}</span></h2><div class="lista">${x.l.map(e => rigaVoce(g, e)).join("")}</div>`).join("")
      : `<div class="vuoto-msg">${g.items.length ? "Nessun movimento con questi filtri" : "Nessuna spesa. Tocca + per aggiungere la prima."}</div>`}
    ${FAMIL && g.id === GID ? cartaTotale(g) : ""}`;
}
function tabSaldi(g, b){
  const pag = semplifica(g, b);
  const riga = p => { const v = b[p.id] || 0;
    return `<div class="voce">${inizialeColore(p.name, g.people.indexOf(p))}<span class="corpo"><b class="taglia">${tu(p)}</b>
      <small>${v > 0 ? "deve ricevere" : v < 0 ? "deve dare" : "in pari"}</small></span>
      <span class="imp ${v > 0 ? "dv-pos" : v < 0 ? "dv-neg" : ""}">${v > 0 ? "+" : ""}${fc(v, g.currency)}</span></div>`; };
  return `<h2><span>Saldi</span></h2><div class="lista">${g.people.map(riga).join("") || `<div class="vuoto-msg">Nessuna persona</div>`}</div>
    <h2><span>Chi paga chi</span><span>${pag.length ? pag.length + (pag.length === 1 ? " passaggio" : " passaggi") : ""}</span></h2>
    ${pag.length ? `<div class="lista">${pag.map((x, k) => `<div class="voce"><span class="corpo"><b>${esc(nome(g, x.da))} → ${esc(nome(g, x.a))}</b><small>${fc(x.c, g.currency)}</small></span>
        <button class="btn verde piccolo" data-d="fatto" data-a="${k}">Fatto</button></div>`).join("")}</div>
      <span class="tenue">Tocca “Fatto” quando il pagamento è avvenuto: viene registrato come rimborso. I saldi contano tutte le spese, senza filtri.</span>`
      : `<div class="carta"><b>Tutti in pari 🎉</b><span class="tenue">Nessuno deve niente a nessuno.</span></div>`}`;
}
function tabRiep(g){
  const L = filtrate(g), S = L.filter(e => e.type !== "rimborso");
  const pagato = {}, quota = {}, perCat = {}; let tot = 0;
  S.forEach(e => { const r = calcola(g, e); tot += r.tot; perCat[e.cat || ""] = (perCat[e.cat || ""] || 0) + r.tot;
    for (const [k, c] of Object.entries(r.pag)) pagato[k] = (pagato[k] || 0) + c;
    for (const [k, c] of Object.entries(r.quote)) quota[k] = (quota[k] || 0) + c; });
  const cats = Object.entries(perCat).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...cats.map(c => c[1]));
  const persone = ui.fP ? g.people.filter(p => p.id === ui.fP) : g.people;
  return `${barraFiltri(g)}
    <div class="tre"><div><span>Totale speso</span><strong>${fc(tot, g.currency)}</strong></div><div><span>Spese</span><strong>${S.length}</strong></div>
      <div><span>Media</span><strong>${fc(S.length ? Math.round(tot / S.length) : 0, g.currency)}</strong></div></div>
    ${ui.fP ? `<span class="tenue">Contano solo le spese in cui c'è ${esc(nome(g, ui.fP))}.</span>` : ""}
    <h2><span>Per persona</span><span>pagato · quota</span></h2>
    <div class="lista">${persone.map(p => `<div class="voce">${inizialeColore(p.name, g.people.indexOf(p))}<span class="corpo"><b class="taglia">${tu(p)}</b>
      <small>Ha pagato ${fc(pagato[p.id] || 0, g.currency)}</small></span><span class="imp">${fc(quota[p.id] || 0, g.currency)}</span></div>`).join("") || `<div class="vuoto-msg">Nessuna persona</div>`}</div>
    <h2><span>Per categoria</span></h2>
    ${cats.length ? `<div class="carta dv-barre">${cats.map(([k, c]) => { const x = cat(k);
      return `<div class="dv-bar"><div class="dv-bar-t"><span><i style="background:${x.c}"></i>${x.n}</span><b>${fc(c, g.currency)}</b></div>
        <div class="dv-bar-b"><div style="width:${Math.max(2, c / max * 100)}%;background:${x.c}"></div></div><small>${tot ? Math.round(c / tot * 100) : 0}%</small></div>`; }).join("")}</div>`
      : `<div class="vuoto-msg">Nessuna spesa${filtroAttivo() ? " con questi filtri" : ""}</div>`}
    <div class="affianca"><button class="btn secondario piccolo" data-d="pdf">Esporta PDF</button><button class="btn vuoto piccolo" data-d="csv">Esporta CSV</button></div>`;
}

/* ---------- azioni ---------- */
function lega(root){
  root.querySelectorAll("[data-d]").forEach(b => b.onclick = e => { e.stopPropagation(); AZ[b.dataset.d] && AZ[b.dataset.d](b.dataset.a); });
  const fP = root.querySelector("#dvFP"), fT = root.querySelector("#dvFT"), fDa = root.querySelector("#dvFDa"), fA = root.querySelector("#dvFA");
  if (fP) fP.onchange = () => { ui.fP = fP.value; ridisegna(); };
  if (fT) fT.onchange = () => { ui.fT = fT.value; ridisegna(); };
  if (fDa) fDa.onchange = () => { ui.fDa = fDa.value; ridisegna(); };
  if (fA) fA.onchange = () => { ui.fA = fA.value; ridisegna(); };
}
const AZ = {
  vaiMese: k => { ui.mese = k === meseOra() ? null : k; A.close(); ridisegna(); window.scrollTo(0, 0); },
  scegliMese: () => formMesi(),
  anno: y => formAnno(+y),
  riepilogo: () => formRiepilogo(),
  apriF: id => { ui.g = id; ridisegna(); window.scrollTo(0, 0); },
  apri: id => { ui.g = id; ui.tab = "spese"; ui.fP = ""; ui.fT = "tutto"; ridisegna(); window.scrollTo(0, 0); },
  indietro: () => { ui.g = null; ridisegna(); window.scrollTo(0, 0); },
  tab: t => { ui.tab = t; ridisegna(); },
  arch: () => { ui.arch = !ui.arch; ridisegna(); },
  mod: () => { ui.mod = !ui.mod; ridisegna(); },
  delGruppo: id => { const g = getG(id); if (!g) return; const n = g.items.length;
    if (!A.ask(`Elimino il gruppo “${g.name}”${n ? ` con ${n} movimenti` : ""}? Non si può annullare.`)) return;
    if (g.shared) D.meta.tombG[id] = Date.now();
    D.groups = D.groups.filter(x => x.id !== id); if (!D.groups.length) ui.mod = false; salva(); ridisegna(); A.avviso("Gruppo eliminato"); },
  categorie: () => formCategorie(),
  carico: () => formCarico(),
  mese: d => { const k = ui.mese || meseOra(); const [y, m] = k.split("-").map(Number); const n = iso(new Date(y, m - 1 + (+d), 1)).slice(0, 7); ui.mese = n > meseOra() ? meseOra() : n; ridisegna(); if (FAMIL && !document.getElementById("foglio").hidden && document.querySelector("#foglio .dv-mese-nav")) formRiepilogo(); },
  azzera: () => { if (!A.ask("Azzero il totale? Da adesso riparte da zero. Le spese restano nell'elenco.")) return;
    D.meta.azzerato = {ts: Date.now(), mod: Date.now()}; salva(); ridisegna(); if (FAMIL && !document.getElementById("foglio").hidden) formRiepilogo(); A.avviso("Totale azzerato ✓"); },
  condividi: () => formCondividi(),
  sincronizza: () => sincronizza(true),
  sonoIo: pid => { const g = getG(ui.g); D.meta.io[g.id] = pid; if (FAM && !D.meta.ioFam) D.meta.ioFam = pid; g.people.forEach(p => p.me = p.id === pid); salva(true); ridisegna(); },
  collega: () => { const t = document.querySelector("#kCod"); collegaCodice(t ? t.value : ""); },
  collegaChiave: async () => { const v = s => (document.querySelector(s) || {}).value || "";
    const c = {o: v("#kO").trim(), r: v("#kR").trim(), t: v("#kT").replace(/\s+/g, ""), p: "spese.json", last: null, err: null};
    if (!c.o || !c.r || !c.t) return A.avviso("Compila tutti i campi");
    try { await provaAccesso(c); } catch(e){ return A.avviso(e.message); }
    D.meta.sync = c; salva(true); ridisegna(); await sincronizza(true); },
  backup: () => A.backup(),
  nuovoGruppo: () => formGruppo(),
  impGruppo: () => formGruppo(getG(ui.g)),
  nuovaSpesa: () => { const g = getG(ui.g); if (!g.people.length) return formGruppo(g); formSpesa(g); },
  nuovoRimb: () => { const g = getG(ui.g); if (g.people.length < 2) return A.avviso("Servono almeno due persone nel gruppo"); formRimborso(g); },
  apriVoce: id => { const g = getG(ui.g), e = g.items.find(x => x.id === id); if (!e) return; e.type === "rimborso" ? formRimborso(g, e) : formSpesa(g, e); },
  fatto: k => { const g = getG(ui.g), x = semplifica(g, saldi(g))[+k]; if (!x) return;
    if (!A.ask(`Segno che ${nome(g, x.da)} ha dato ${fc(x.c, g.currency)} a ${nome(g, x.a)}?`)) return;
    g.items.push({id: uid(), type:"rimborso", from: x.da, to: x.a, amount: x.c / 100, date: oggi(), note:"Pagamento suggerito", ts: Date.now(), mod: Date.now()});
    salva(); ridisegna(); A.avviso("Rimborso registrato ✓"); },
  pdf: () => esportaPdf(getG(ui.g)),
  csv: () => esportaCsv(getG(ui.g))
};

/* ---------- foglio: gruppo e persone ---------- */
const opzValute = sel => VALUTE.concat(VALUTE.includes(sel) ? [] : [sel]).map(v => `<option${v === sel ? " selected" : ""}>${v}</option>`).join("");
function formGruppo(g){
  const nuovo = !g;
  const base = FAMIL && getG(GID);
  const pers = g ? g.people.map(p => ({...p})) : base ? base.people.map(p => ({id: p.id, name: p.name, me: !!p.me})) : [{id: uid(), name: D.meta.myName || "Io", me: true}];
  const haSpese = g && g.items.length > 0;
  const html = () => `<div class="campo"><label>Nome del gruppo</label><input id="gNome" maxlength="60" placeholder="${FAMIL ? "es. Regali, Vacanze" : "es. Weekend al Garda"}" value="${esc(g ? g.name : "")}"></div>
    <div class="campo" ${FAMIL ? "hidden" : ""}><label>Valuta del gruppo</label><select id="gVal" ${haSpese ? "disabled" : ""}>${opzValute(g ? g.currency : "EUR")}</select>
      ${haSpese ? `<span class="tenue">Non si cambia quando ci sono già spese. Le spese in altre valute le inserisci con il loro cambio.</span>` : ""}</div>
    ${FAM ? `<h2><span>Persone</span></h2><div class="lista">${pers.map(p => `<div class="voce"><span class="corpo"><b>${esc(p.name)}</b></span>${p.me ? `<span class="pill rosa">tu</span>` : ""}</div>`).join("")}</div>
      <span class="tenue">Le persone le decide Andrea dalla sua app.</span>` : ""}
    ${FAMIL && nuovo ? `<span class="tenue">Ci saranno ${esc(pers.map(p => p.name).join(" e "))}, come nelle spese mensili.</span>` : ""}
    <div ${FAM || (FAMIL && nuovo) ? "hidden" : ""}>
    <h2><span>Persone</span><span>${FAMIL ? "tocca un nome per cambiarlo" : "tocca ● per dire chi sei tu"}</span></h2>
    <div class="lista" id="gPers">${pers.map((p, k) => `<div class="voce dv-pers"><button type="button" class="dv-io${p.me ? " on" : ""}" data-k="${k}" aria-label="Sono io">${p.me ? "io" : ""}</button>
      <input value="${esc(p.name)}" data-n="${k}" maxlength="40" placeholder="Nome">
      ${g && collegata(g, p.id) ? `<span class="tenue dv-lock" title="Ha spese collegate">🔒</span>` : `<button type="button" class="dv-x" data-x="${k}" aria-label="Togli">✕</button>`}</div>`).join("")}</div>
    <div class="affianca"><input id="gNuova" class="dv-input" placeholder="Nome di una persona" maxlength="40"><button type="button" class="btn secondario piccolo" id="gAdd" style="flex:0 0 auto">Aggiungi</button></div>
    </div>
    ${g && !FAM ? `<span class="tenue">Chi ha spese o rimborsi collegati non si può togliere (🔒): puoi solo cambiargli il nome.</span>` : ""}
    
    <button class="btn grad" id="gSalva">${nuovo ? "Crea il gruppo" : "Salva"}</button>
    ${g ? `<h2><span>Esporta</span></h2><div class="affianca"><button class="btn secondario" id="gPdf">PDF</button><button class="btn vuoto" id="gCsv">CSV / Excel</button></div>` : ""}
    ${FAMIL && g && g.id === GID ? `<h2><span>Spese fisse ogni mese</span></h2><div class="lista">${fisse().map(x => `<button type="button" class="voce" data-fx="${x.id}"><span class="corpo"><b>${esc(x.desc)}</b>
      <small>${x.tipo === "rata" ? "quando segni pagata la rata" : `${fc(Math.round(x.amount * 100))} · il ${+x.day === 31 ? "fine mese" : x.day}`} · paga ${esc(nome(g, x.payer))}${x.off ? " · spenta" : ""}</small></span></button>`).join("") || `<div class="vuoto-msg">Nessuna</div>`}</div>
      <button type="button" class="btn vuoto" id="gFx">+ Spesa fissa</button>` : ""}
    ${FAMIL && g ? `<h2><span>Altro</span></h2>${g ? `<button class="btn secondario" id="gNew">+ Nuovo gruppo (es. Regali, Vacanze)</button>` : ""}<div class="affianca"><button class="btn vuoto" id="gCat">Categorie</button>${FAM ? "" : `<button class="btn vuoto" id="gCond">Condivisione</button>`}</div>` : ""}
    ${g && !(FAMIL && g.id === GID) ? `<h2><span>Gruppo</span></h2>${A.sposta && !FAMIL ? `<button class="btn secondario" id="gSposta">Sposta in Spese familiari</button>` : ""}<button class="btn vuoto" id="gArch">${g.archived ? "Riporta tra i gruppi attivi" : "Archivia il gruppo"}</button>
      <button class="btn pericolo" id="gDel">Elimina il gruppo</button>` : ""}`;
  const leggiNomi = f => f.querySelectorAll("[data-n]").forEach(i => pers[+i.dataset.n].name = i.value);
  const disegna = () => { A.sheet(nuovo ? "Nuovo gruppo" : (FAMIL ? "Impostazioni" : "Modifica gruppo"), html(), f => {
    f.querySelectorAll(".dv-io").forEach(b => b.onclick = () => { leggiNomi(f); pers.forEach((p, k) => p.me = k === +b.dataset.k); salvaTemp(f); disegna(); });
    f.querySelectorAll("[data-x]").forEach(b => b.onclick = () => { leggiNomi(f); const k = +b.dataset.x; const era = pers[k].me; pers.splice(k, 1); if (era && pers[0]) pers[0].me = true; salvaTemp(f); disegna(); });
    const add = () => { leggiNomi(f); const v = f.querySelector("#gNuova").value.trim(); if (!v) return;
      if (pers.some(p => p.name.trim().toLowerCase() === v.toLowerCase())) return A.avviso("C'è già una persona con questo nome");
      pers.push({id: uid(), name: v, me: !pers.length}); salvaTemp(f); disegna(); setTimeout(() => { const i = document.querySelector("#gNuova"); i && i.focus(); }, 50); };
    f.querySelector("#gAdd").onclick = add; f.querySelector("#gNuova").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); add(); } };
    f.querySelector("#gSalva").onclick = () => { leggiNomi(f);
      const n = f.querySelector("#gNome").value.trim(); if (!n) return A.avviso("Scrivi il nome del gruppo");
      const nomi = pers.map(p => p.name.trim()); if (nomi.some(x => !x)) return A.avviso("Ogni persona deve avere un nome");
      if (new Set(nomi.map(x => x.toLowerCase())).size !== nomi.length) return A.avviso("Due persone hanno lo stesso nome");
      if (!pers.length) return A.avviso("Aggiungi almeno una persona");
      if (!pers.some(p => p.me)) pers[0].me = true;
      pers.forEach(p => p.name = p.name.trim());
      const me = pers.find(p => p.me); if (me) D.meta.myName = me.name;
      const ora = Date.now(); pers.forEach(p => { const v = g && g.people.find(q => q.id === p.id); if (!v || v.name !== p.name) p.mod = ora; });
      const cond = FAMIL;
      if (nuovo){ const ng = {id: uid(), name: n, currency: f.querySelector("#gVal").value, created: oggi(), archived:false, people: pers, items: [], shared: cond, mod: ora};
        if (me) D.meta.io[ng.id] = me.id;
        D.groups.unshift(ng); ui.g = ng.id; ui.tab = "spese"; ui.fP = ""; ui.fT = "tutto"; }
      else { g.name = n; if (!haSpese) g.currency = f.querySelector("#gVal").value;
        const tolte = g.people.filter(p => !pers.some(q => q.id === p.id));
        if (tolte.some(p => collegata(g, p.id))) return A.avviso("Una persona tolta ha spese collegate");
        g.tombP ||= {}; tolte.forEach(p => g.tombP[p.id] = ora);
        g.people = pers; g.mod = ora; g.shared = cond; if (me) D.meta.io[g.id] = me.id; if (ui.fP && !pers.some(p => p.id === ui.fP)) ui.fP = ""; }
      salva(); A.close(); ridisegna(); A.avviso(nuovo ? "Gruppo creato ✓" : "Salvato ✓"); };
    if (g){
      f.querySelector("#gPdf").onclick = () => esportaPdf(g);
      f.querySelector("#gCsv").onclick = () => esportaCsv(g);
      if (FAMIL && g.id === GID){ f.querySelectorAll("[data-fx]").forEach(b => b.onclick = () => formFissa(fisse().find(x => x.id === b.dataset.fx))); f.querySelector("#gFx").onclick = () => formFissa(); }
      if (FAMIL && f.querySelector("#gNew")) f.querySelector("#gNew").onclick = () => formGruppo();
      if (FAMIL){ f.querySelector("#gCat").onclick = () => formCategorie(); if (!FAM) f.querySelector("#gCond").onclick = () => formCondividi(); }
      if (!FAMIL && A.sposta) f.querySelector("#gSposta").onclick = () => A.sposta(JSON.parse(JSON.stringify(g)), () => { D.groups = D.groups.filter(x => x.id !== g.id); ui.g = null; salva(); ridisegna(); });
      if (!(FAMIL && g.id === GID)) f.querySelector("#gArch").onclick = () => { g.archived = !g.archived; g.mod = Date.now(); salva(); A.close(); if (g.archived) ui.g = null; ridisegna(); A.avviso(g.archived ? "Gruppo archiviato" : "Gruppo riportato tra gli attivi"); };
      if (!(FAMIL && g.id === GID)) f.querySelector("#gDel").onclick = () => { if (!A.ask(`Elimino il gruppo “${g.name}” con tutte le sue spese? Non si può annullare.`)) return;
        if (g.shared) D.meta.tombG[g.id] = Date.now();
        D.groups = D.groups.filter(x => x.id !== g.id); ui.g = null; salva(); A.close(); ridisegna(); A.avviso("Gruppo eliminato"); };
    }
    if (tmp.nome != null) f.querySelector("#gNome").value = tmp.nome;
    if (tmp.val && !haSpese) f.querySelector("#gVal").value = tmp.val;
  }); };
  const tmp = {}; const salvaTemp = f => { tmp.nome = f.querySelector("#gNome").value; tmp.val = f.querySelector("#gVal").value; };
  disegna();
}

/* ---------- condivisione in famiglia (GitHub, repository privato) ---------- */
const b64e = t => btoa(unescape(encodeURIComponent(t)));
const b64d = t => decodeURIComponent(escape(atob(String(t).replace(/\s/g, ""))));
let syncT = null, syncInCorso = false, syncDiNuovo = false;
const haCondivisi = () => FAMIL;
function programmaSync(){ if (!FAMIL || !D || !D.meta.sync || !haCondivisi()) return; clearTimeout(syncT); syncT = setTimeout(() => sincronizza(false), 1200); }
function unisciTomb(a = {}, b = {}){ const o = {...a}; for (const [k, v] of Object.entries(b || {})) o[k] = Math.max(o[k] || 0, v); return o; }
function unisciLista(a = [], b = [], tomb = {}){
  const m = new Map();
  for (const x of [...(a || []), ...(b || [])]){ if (!x || !x.id) continue; if (tomb[x.id] && tomb[x.id] >= (x.mod || 0)) continue;
    const y = m.get(x.id); if (!y || (x.mod || 0) > (y.mod || 0)) m.set(x.id, x); }
  return [...m.values()];
}
function scegliIo(){ // Andrea è sempre Andrea; nell'app di Alessia, se oltre ad Andrea c'è una sola persona, è lei (in tutti i gruppi)
  const main = getG(GID);
  if (FAM && !D.meta.ioFam && main){ const c = main.people.filter(p => p.id !== (main.owner || OWNER)); if (c.length === 1) D.meta.ioFam = c[0].id; }
  D.groups.forEach(g => {
    if (!FAM){ if (!D.meta.io[g.id] && g.people.some(p => p.id === OWNER)) D.meta.io[g.id] = OWNER; }
    else if (!D.meta.io[g.id] && D.meta.ioFam && g.people.some(p => p.id === D.meta.ioFam)) D.meta.io[g.id] = D.meta.ioFam;
    const me = D.meta.io[g.id]; if (me) g.people.forEach(p => p.me = p.id === me);
  });
}
const stabile = o => JSON.stringify(o, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
const perRemoto = g => { const c = JSON.parse(JSON.stringify(g)); c.people.forEach(p => delete p.me); delete c.shared; return c; };
function unisciGruppo(l, r){
  if (!r) return perRemoto(l); if (!l) return JSON.parse(JSON.stringify(r));
  const lc = perRemoto(l), base = (lc.mod || 0) >= (r.mod || 0) ? lc : r;
  const tomb = unisciTomb(lc.tomb, r.tomb), tombP = unisciTomb(lc.tombP, r.tombP);
  return {...base, owner: base.owner || r.owner || lc.owner || OWNER, tomb, tombP, people: unisciLista(lc.people, r.people, tombP), items: unisciLista(lc.items, r.items, tomb).sort((x, y) => x.date.localeCompare(y.date) || (x.ts || 0) - (y.ts || 0))};
}
function unisci(rem){
  rem = rem && typeof rem === "object" ? rem : {};
  const tombG = unisciTomb(D.meta.tombG, rem.tombG);
  const tombC = unisciTomb(D.meta.tombC, rem.tombC);
  const solo = new Set(D.groups.filter(g => !g.shared).map(g => g.id)); // gruppi tolti dalla condivisione su questo telefono: restano su GitHub come sono
  const loc = D.groups.filter(g => g.shared), ids = new Set([...loc.map(g => g.id), ...(rem.groups || []).map(g => g.id)]);
  const gruppi = [];
  ids.forEach(id => { const l = loc.find(g => g.id === id), r = (rem.groups || []).find(g => g.id === id);
    if (solo.has(id)){ if (r) gruppi.push(r); return; }
    const t = tombG[id], mod = Math.max(l ? l.mod || 0 : 0, r ? r.mod || 0 : 0); if (t && t >= mod) return; gruppi.push(unisciGruppo(l, r)); });
  const cats = unisciLista(D.meta.cats, rem.cats, tombC);
  const caricati = {}; for (const [k, v] of Object.entries(rem.caricati || {})) if (k.length === 10) caricati[k] = v;
  for (const [k, v] of Object.entries(D.meta.caricati || {})) if (!caricati[k] || (v.mod || 0) > (caricati[k].mod || 0)) caricati[k] = v;
  const tombF = unisciTomb(D.meta.tombF, rem.tombF), fisseU = unisciLista(D.meta.fisse, rem.fisse, tombF);
  const tombR = unisciTomb(D.meta.tombR, rem.tombR), ricariche = unisciLista(D.meta.ricariche, rem.ricariche, tombR);
  const a1 = D.meta.azzerato, a2 = rem.azzerato, azzerato = !a1 ? (a2 || null) : !a2 ? a1 : (a1.mod || 0) >= (a2.mod || 0) ? a1 : a2;
  return {v:1, groups: gruppi, cats, tombG, tombC, caricati, ricariche, tombR, azzerato, fisse: fisseU, tombF};
}
function applica(m){
  D.meta.tombG = m.tombG; D.meta.tombC = m.tombC; D.meta.caricati = JSON.parse(JSON.stringify(m.caricati || {})); D.meta.ricariche = JSON.parse(JSON.stringify(m.ricariche || [])); D.meta.tombR = m.tombR || {}; D.meta.azzerato = m.azzerato || null; D.meta.fisse = JSON.parse(JSON.stringify(m.fisse || [])); D.meta.tombF = m.tombF || {}; D.meta.cats = JSON.parse(JSON.stringify(m.cats));
  D.groups.forEach(g => { if (g.shared && D.meta.tombG[g.id]) g._via = true; }); D.groups = D.groups.filter(g => !g._via);
  m.groups.forEach(r => { const l0 = D.groups.find(g => g.id === r.id); if (l0 && !l0.shared) return; const nuovo = JSON.parse(JSON.stringify(r)); nuovo.shared = true;
    const meId = D.meta.io[nuovo.id]; nuovo.people.forEach(p => { if (meId) p.me = p.id === meId; });
    const l = D.groups.find(g => g.id === nuovo.id);
    if (l){ Object.keys(l).forEach(k => delete l[k]); Object.assign(l, nuovo); } else D.groups.unshift(nuovo); });
  if (ui.g && !getG(ui.g)) ui.g = null;
}
async function api(metodo, corpo){
  const c = D.meta.sync, url = `https://api.github.com/repos/${c.o}/${c.r}/contents/${c.p}`;
  const r = await fetch(url + (metodo === "GET" ? `?t=${Date.now()}` : ""), {method: metodo, cache: "no-store",
    headers: {"Authorization": "Bearer " + c.t, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}, body: corpo ? JSON.stringify(corpo) : undefined});
  return r;
}
async function sincronizza(aMano){
  if (!FAMIL || !D || !D.meta.sync) return; if (!haCondivisi() && !aMano) return;
  if (syncInCorso){ syncDiNuovo = true; return; }
  syncInCorso = true; clearTimeout(syncT);
  try {
    for (let tentativo = 0; tentativo < 4; tentativo++){
      const g = await api("GET");
      if (g.status === 401 || g.status === 403) throw new Error("La chiave non è valida o non ha il permesso su questo repository");
      if (g.status === 404 && tentativo === 0){ const t = await fetch(`https://api.github.com/repos/${D.meta.sync.o}/${D.meta.sync.r}`, {headers: {"Authorization": "Bearer " + D.meta.sync.t}, cache: "no-store"});
        if (!t.ok) throw new Error("Repository non trovato: controlla il nome e la chiave"); }
      let rem = null, sha = undefined;
      if (g.ok){ const j = await g.json(); sha = j.sha; try { rem = JSON.parse(b64d(j.content)); } catch(e){ rem = null; } }
      else if (g.status !== 404) throw new Error("GitHub non risponde (" + g.status + ")");
      const m = unisci(rem), cambiato = !rem || stabile({v:1, groups: rem.groups || [], cats: rem.cats || [], tombG: rem.tombG || {}, tombC: rem.tombC || {}, caricati: rem.caricati || {}, ricariche: rem.ricariche || [], tombR: rem.tombR || {}, azzerato: rem.azzerato || null, fisse: rem.fisse || [], tombF: rem.tombF || {}}) !== stabile(m);
      applica(m); scegliIo(); if (generaFisse()){ salva(true); continue; }
      if (cambiato){
        const p = await api("PUT", {message: "Aggiorna spese famiglia", content: b64e(JSON.stringify(m, null, 1)), sha});
        if (p.status === 409 || p.status === 422) continue;
        if (!p.ok) throw new Error("Non riesco a salvare su GitHub (" + p.status + ")");
      }
      D.meta.sync.last = new Date().toISOString(); D.meta.sync.err = null; salva(true); ridisegna();
      if (aMano) A.avviso("Spese aggiornate ✓");
      return;
    }
    throw new Error("Troppe modifiche nello stesso momento, riprova");
  } catch(e){
    D.meta.sync.err = navigator.onLine === false ? "Sei offline: aggiorno appena torna internet" : (e.message || "Errore di rete"); salva(true); ridisegna();
    if (aMano) A.avviso(D.meta.sync.err);
  } finally {
    syncInCorso = false; if (syncDiNuovo){ syncDiNuovo = false; programmaSync(); }
  }
}
/* ---------- soldi caricati sul conto e totale azzerabile (li modifica solo chi ha l'app completa) ---------- */
const meseDi = s => s.slice(0, 7), meseOra = () => meseDi(oggi());
const nomeMese = k => { const [y, m] = k.split("-").map(Number); return MESI[m - 1].charAt(0).toUpperCase() + MESI[m - 1].slice(1) + " " + y; };
function rataCarico(){
  if (FAM || !A.rate) return null; const L = A.rate();
  return L.find(d => d.id === D.meta.caricoRata) || (D.meta.caricoRata === "" ? null : L.find(d => d.endless && /famil/i.test(d.name)) || L.find(d => d.endless)) || null;
}
function aggiornaCaricati(){ // una voce automatica per ogni rata pagata (con la sua data)
  if (FAM || !FAMIL || !D) return false; const r = rataCarico(); if (!r) return false;
  const auto = {}; r.inst.filter(i => i.status === "pagata").forEach(i => { const d = (i.paidOn || i.due).slice(0, 10); auto[d] = Math.round(((auto[d] || 0) + i.amount * 100)) / 100; });
  let cambiato = false; const ora = Date.now();
  for (const k of new Set([...Object.keys(auto), ...Object.keys(D.meta.caricati)])){ const v = D.meta.caricati[k], a = auto[k] || 0;
    if (!v ? a > 0 : v.a !== a){ D.meta.caricati[k] = {a, mod: ora, ts: (v && v.ts) || ora}; cambiato = true; } }
  return cambiato;
}
const ricariche = () => (D.meta.ricariche || []).filter(r => !(D.meta.tombR || {})[r.id]);
function caricatoMese(k){ let c = 0;
  for (const [d, v] of Object.entries(D.meta.caricati)) if (meseDi(d) === k) c += Math.round(v.a * 100);
  ricariche().forEach(r => { if (meseDi(r.date) === k) c += Math.round(r.a * 100); }); return c; }
function cartaCaricati(){
  if (!FAMIL || (FAM && !D.meta.sync)) return "";
  const k = meseOra(), v = caricatoMese(k), mesi = new Set([...Object.keys(D.meta.caricati).map(meseDi), ...ricariche().map(r => meseDi(r.date))]);
  const prec = [...mesi].filter(x => x < k && caricatoMese(x) > 0).sort().reverse().slice(0, 4), r = rataCarico();
  return `<div class="carta dv-carico"><div class="dv-carico-t"><span>Soldi caricati sul conto</span>${FAM ? "" : `<button class="dv-link" data-d="carico">Aggiungi / modifica</button>`}</div>
    <b>${fc(v)}</b><small>${nomeMese(k)}${v > 0 ? "" : " · non ancora caricati"}${!FAM && r ? " · rata “" + esc(r.name) + "” + ricariche a mano" : ""}</small>
    ${prec.length ? `<div class="dv-carico-mesi">${prec.map(x => `<span>${nomeMese(x)}</span><span>${fc(caricatoMese(x))}</span>`).join("")}</div>` : ""}</div>`;
}
function totaliDalReset(g){
  const R = D.meta.azzerato ? D.meta.azzerato.ts : 0, dopo = (date, ts) => !R || (ts ? ts > R : parse(date).getTime() + 864e5 > R);
  let car = 0, sp = 0;
  for (const [d, v] of Object.entries(D.meta.caricati)) if (dopo(d, v.ts)) car += Math.round(v.a * 100);
  ricariche().forEach(r => { if (dopo(r.date, r.ts)) car += Math.round(r.a * 100); });
  spese(g).forEach(e => { if (dopo(e.date, e.ts)) sp += calcola(g, e).tot; });
  return {car, sp, R};
}
/* ---------- spese fisse di ogni mese nelle Spese mensili ---------- */
const fisse = () => (D.meta.fisse || []).filter(f => !(D.meta.tombF || {})[f.id]);
function seminaFisse(){ // la prima volta: Revolut (dalla rata) e affitto
  if (FAM || !FAMIL || D.meta.fisseSeed) return false; D.meta.fisseSeed = true; const ora = Date.now();
  D.meta.fisse ||= [];
  if (!D.meta.fisse.some(f => f.id === "revolut")) D.meta.fisse.push({id: "revolut", tipo: "rata", desc: "Ricarica Revolut", payer: OWNER, cat: "spesa", from: meseOra(), mod: ora});
  if (!D.meta.fisse.some(f => f.id === "affitto")) D.meta.fisse.push({id: "affitto", tipo: "giorno", desc: "Affitto", amount: 450, payer: "alessia", day: 1, cat: "casa", from: meseOra(), mod: ora});
  return true;
}
function generaFisse(){ // crea le spese del mese con codici fissi, così sui due telefoni non si doppiano
  if (!FAMIL || !D) return false; const g = getG(GID); if (!g || !g.people.length) return false;
  const tomb = g.tomb || {}, ci = new Set(g.items.map(e => e.id)), oggiS = oggi(); let n = 0;
  const crea = (id, f, date, amount) => { if (ci.has(id) || tomb[id] || !(amount > 0) || !g.people.some(p => p.id === f.payer)) return;
    g.items.push({id, type: "spesa", desc: f.desc, amount: Math.round(amount * 100) / 100, currency: g.currency, rate: 1, date, cat: f.cat || "", fid: f.id,
      payers: [{pid: f.payer, amount: Math.round(amount * 100) / 100}], split: {mode: "uguale", parts: g.people.map(p => ({pid: p.id, v: 1}))}, ts: parse(date).getTime(), mod: 1});
    ci.add(id); n++; };
  fisse().forEach(f => {
    if (f.off) return;
    if (f.tipo === "rata"){ if (FAM) return; const r = rataCarico(); if (!r) return;
      r.inst.filter(i => i.status === "pagata" && meseDi(i.due) >= (f.from || "0000")).forEach(i => crea(`fx-${f.id}-${i.due}`, f, (i.paidOn || i.due).slice(0, 10), i.amount)); }
    else { let [y, m] = (f.from || meseOra()).split("-").map(Number);
      for (let k = 0; k < 120; k++){ const ultimo = new Date(y, m, 0).getDate(), d = iso(new Date(y, m - 1, Math.min(+f.day || 1, ultimo)));
        if (d > oggiS) break; crea(`fx-${f.id}-${d.slice(0, 7)}`, f, d, +f.amount); m++; if (m > 12){ m = 1; y++; } } }
  });
  if (n){ g.items.sort((a, b) => a.date.localeCompare(b.date)); g.mod = Date.now(); }
  return n > 0;
}
function formFissa(f){
  const g = getG(GID), nuova = !f; f = f ? {...f} : {id: uid(), tipo: "giorno", desc: "", amount: "", payer: io(g) ? io(g).id : OWNER, day: 1, cat: "", from: meseOra()};
  A.sheet(nuova ? "Nuova spesa fissa" : "Spesa fissa", `<span class="tenue">Ogni mese l'app la aggiunge da sola nelle Spese mensili, divisa in parti uguali.</span>
    <div class="campo"><label>Descrizione</label><input id="fDesc" maxlength="60" value="${esc(f.desc)}" placeholder="es. Affitto"></div>
    ${f.tipo === "rata" ? `<span class="tenue">L'importo e la data li prende dalla rata “${esc((rataCarico() || {name: "?"}).name)}”: si aggiunge quando la segni “Pagata”.</span>` :
    `<div class="griglia2"><div class="campo"><label>Importo</label><input id="fImp" inputmode="decimal" value="${numTxt(f.amount)}"></div>
      <div class="campo"><label>Giorno del mese</label><select id="fDay">${Array.from({length: 28}, (_, k) => `<option value="${k + 1}"${+f.day === k + 1 ? " selected" : ""}>${k + 1}</option>`).join("")}<option value="31"${+f.day === 31 ? " selected" : ""}>Fine mese</option></select></div></div>`}
    <div class="campo"><label>Chi paga</label><select id="fPag">${g.people.map(p => `<option value="${p.id}"${p.id === f.payer ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
    <label class="carta interr"><span><b>Attiva</b><br><span class="tenue">Spenta: non aggiunge più niente</span></span><input type="checkbox" id="fOn" ${f.off ? "" : "checked"}></label>
    <button class="btn grad" id="fOk">Salva</button>${nuova || f.tipo === "rata" ? "" : `<button class="btn pericolo" id="fDel">Togli questa spesa fissa</button>`}`, fo => {
    const q = s => fo.querySelector(s);
    q("#fOk").onclick = () => { const desc = q("#fDesc").value.trim(); if (!desc) return A.avviso("Scrivi la descrizione");
      const out = {...f, desc, payer: q("#fPag").value, off: !q("#fOn").checked, mod: Date.now()};
      if (f.tipo !== "rata"){ const a = num(q("#fImp").value); if (!(a > 0)) return A.avviso("Scrivi l'importo"); out.amount = a; out.day = +q("#fDay").value; }
      D.meta.fisse ||= []; const k = D.meta.fisse.findIndex(x => x.id === f.id); if (k >= 0) D.meta.fisse[k] = out; else D.meta.fisse.push(out);
      generaFisse(); salva(); A.close(); ridisegna(); A.avviso("Salvato ✓"); };
    if (q("#fDel")) q("#fDel").onclick = () => { if (!A.ask("Tolgo questa spesa fissa? Le spese già aggiunte restano.")) return;
      D.meta.tombF ||= {}; D.meta.tombF[f.id] = Date.now(); D.meta.fisse = D.meta.fisse.filter(x => x.id !== f.id); salva(); A.close(); ridisegna(); };
  });
}
function pagatoNel(g, filtro){ // quanto ha pagato ognuno (solo spese, niente rimborsi)
  const pag = Object.fromEntries(g.people.map(p => [p.id, 0])); let tot = 0;
  spese(g).filter(filtro).forEach(e => { const r = calcola(g, e); tot += r.tot; for (const [k, c] of Object.entries(r.pag)) pag[k] = (pag[k] || 0) + c; });
  return {tot, pag};
}
function righePagato(g, x){
  const L = g.people.map(p => ({p, c: x.pag[p.id] || 0})).sort((a, b) => b.c - a.c);
  const max = L[0], sec = L[1];
  const verdetto = !x.tot ? "Nessuna spesa" : !sec || max.c === sec.c ? "Avete pagato uguale" : `<b>${esc(max.p.name)}</b> ha pagato ${fc(max.c - sec.c)} più di ${esc(sec.p.name)}`;
  return `<div class="dv-carico-mesi">${L.map(r => `<span>${FAMIL ? pallino(colP(g, r.p.id)) : ""}${esc(r.p.name)} ha pagato</span><span>${fc(r.c)}</span>`).join("")}</div>
    <div class="dv-verdetto">${verdetto}</div>`;
}
function pareggio(g, filtro){ // chi deve dare quanto a chi, per essere pari (spese divise + rimborsi del periodo)
  const b = Object.fromEntries(g.people.map(p => [p.id, 0]));
  g.items.filter(filtro).forEach(e => { const r = calcola(g, e);
    for (const [k, c] of Object.entries(r.pag)) b[k] = (b[k] || 0) + c;
    for (const [k, c] of Object.entries(r.quote)) b[k] = (b[k] || 0) - c; });
  const L = g.people.map(p => ({p, v: b[p.id] || 0})).sort((x, y) => x.v - y.v);
  if (L.length < 2 || Math.abs(L[0].v) < 1) return "Siete pari 👍";
  if (L.length === 2) return `Per essere pari, ${pallino(colP(g, L[0].p.id))}<b>${esc(L[0].p.name)}</b> dà <b>${fc(-L[0].v)}</b> ${/^[aeiouAEIOU]/.test(L[1].p.name) ? "ad" : "a"} ${pallino(colP(g, L[1].p.id))}${esc(L[1].p.name)}`;
  return L.filter(r => r.v <= -1).map(r => `${esc(r.p.name)} deve ${fc(-r.v)}`).join(" · ");
}
function elencoChi(g, filtro){ // per ognuno: le spese che ha pagato lui
  const S = spese(g).filter(filtro).sort((a, b) => b.date.localeCompare(a.date));
  return g.people.map(p => { const mie = S.map(e => ({e, c: calcola(g, e).pag[p.id] || 0})).filter(x => x.c > 0), tot = mie.reduce((t, x) => t + x.c, 0);
    return `<h2><span>${pallino(colP(g, p.id))}Ha pagato ${esc(p.name)}</span><span>${fc(tot)}</span></h2>${mie.length ? `<div class="lista">${mie.map(x => `<div class="voce fm-col" style="--p:${colP(g, p.id)}"><span class="corpo"><b>${esc(x.e.desc)}</b><small>${fmtD(x.e.date).replace(/ \d{4}$/, "")}</small></span><span class="imp">${fc(x.c)}</span></div>`).join("")}</div>` : `<span class="tenue">Niente in questo periodo.</span>`}`; }).join("");
}
/* ---------- Spese familiari: una schermata sola, semplice ---------- */
function vFamiglia(g){ // stile pulito: un riquadro grande col mese, i pulsanti a portata di dito, l'elenco
  const main = g.id === GID, gruppi = D.groups.filter(x => !x.archived || x.id === g.id).sort((a, b) => (b.id === GID) - (a.id === GID));
  const k = ui.mese || meseOra();
  const L = g.items.filter(e => !main || meseDi(e.date) === k).sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const cand = g.people.filter(p => !(FAM && p.id === (g.owner || OWNER)));
  const x = pagatoNel(g, e => !main || meseDi(e.date) === k);
  const P = g.people.map((p, i) => ({p, i, c: x.pag[p.id] || 0})), ord = [...P].sort((a, b) => b.c - a.c);
  const frase = !x.tot ? "Ancora nessuna spesa" : ord.length < 2 || ord[0].c === ord[1].c ? "Avete pagato uguale 👍" : `Ha pagato di più <span style="color:${colP(g, ord[0].p.id)}">${esc(ord[0].p.name)}</span>`;
  const ic = (d, t) => `<svg class="ico" viewBox="0 0 24 24">${d}</svg><span>${t}</span>`;
  return `<div class="fm-top"><h1 class="dv-fam-tit">Spese familiari</h1>${D.meta.sync ? `<button class="fm-sync${D.meta.sync.err ? " ko" : ""}" data-d="sincronizza" aria-label="Aggiorna">${D.meta.sync.err ? "⚠︎" : "☁︎"}</button>` : ""}</div>
    ${D.meta.sync && D.meta.sync.err ? `<div class="dv-sync ko"><span>⚠︎ ${esc(D.meta.sync.err)}</span></div>` : ""}
    ${!FAM && !D.meta.sync ? `<button class="fm-banner" data-d="condividi"><b>Collega il telefono di Alessia</b><span>Così vedete le stesse spese</span></button>` : ""}
    <div class="fm-seg">${gruppi.map(y => `<button type="button" class="${y.id === g.id ? "on" : ""}" data-d="apriF" data-a="${y.id}">${y.id === GID ? "Mensili" : esc(y.name)}</button>`).join("")}<button type="button" class="fm-piu" data-d="nuovoGruppo" aria-label="Nuovo gruppo">＋ Gruppo</button></div>
    ${g.people.length && !io(g) ? `<div class="carta avviso-carta"><b>Chi sei tu?</b><div class="dv-chips">${cand.map(p => `<button type="button" class="chip-g" data-d="sonoIo" data-a="${p.id}">${esc(p.name)}</button>`).join("")}</div></div>` : ""}
    <div class="fm-hero">
      ${main ? `<div class="fm-mese"><button data-d="mese" data-a="-1" aria-label="Mese prima">‹</button><span role="button" data-d="scegliMese" class="fm-mese-nome">${nomeMese(k)} <small>▾</small></span><button data-d="mese" data-a="1" aria-label="Mese dopo"${k >= meseOra() ? " disabled" : ""}>›</button></div>` : `<div class="fm-mese"><span>${esc(g.name)}</span><button data-d="impGruppo" aria-label="Rinomina">✎</button></div>`}
      <div class="fm-etich">${main ? "Speso in famiglia" : "Speso in tutto"}</div>
      <div class="fm-cifra">${fc(x.tot)}</div>
      <div class="fm-chi">${P.map(r => `<div style="--c:${colP(g, r.p.id)}"><i style="--c:${colP(g, r.p.id)}">${esc(r.p.name.charAt(0).toUpperCase())}</i><span>${esc(r.p.name)} ha pagato</span><b>${fc(r.c)}</b></div>`).join("")}</div>
      <div class="fm-frase">${frase}</div>
    </div>
    <div class="fm-azioni">
      <button data-d="nuovaSpesa" class="prima">${ic('<path d="M12 5v14M5 12h14"/>', "Aggiungi")}</button>
      <button data-d="riepilogo">${ic('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', "Riepilogo")}</button>
      <button data-d="nuovoRimb">${ic('<path d="M7 7h13l-4-4M17 17H4l4 4"/>', "Pareggia")}</button>
      <button data-d="impGruppo">${ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>', "Impostazioni")}</button>
    </div>
    ${L.length ? `<h2><span>${main ? "Spese di " + nomeMese(k).replace(/ \d{4}$/, "").toLowerCase() : "Spese"}</span><span>${L.length}</span></h2><div class="fm-lista">${L.map(e => { const r = calcola(g, e), c = e.type === "rimborso" ? {c: "#ffd166", i: ICO_RIMB} : cat(e.cat);
        const chi = e.type === "rimborso" ? `${esc(nome(g, e.from))} → ${esc(nome(g, e.to))}` : Object.keys(r.pag).map(id => esc(nome(g, id))).join(", ");
        const chiPaga = e.type === "rimborso" ? e.from : Object.keys(r.pag)[0], multi = e.type !== "rimborso" && Object.keys(r.pag).length > 1;
        return `<button class="fm-voce fm-col${e.type === "rimborso" ? " rimb" : ""}" style="--p:${multi ? "var(--tenue)" : colP(g, chiPaga)}" data-d="apriVoce" data-a="${e.id}"><span class="fm-ic" style="--c:${c.c}">${svg(c.i)}</span>
          <span class="fm-testo"><b>${esc(e.type === "rimborso" ? "Soldi restituiti" : e.desc)}</b><small>${multi ? "" : pallino(colP(g, chiPaga))}${chi} · ${fmtD(e.date).replace(/ \d{4}$/, "")}</small></span><span class="fm-imp">${fc(r.tot)}</span></button>`; }).join("")}</div>`
      : `<div class="fm-vuoto"><b>Tutto pulito ✨</b><span>${main ? "Nessuna spesa in questo mese." : "Nessuna spesa."} Tocca “Aggiungi” per inserirne una.</span></div>`}
    <div style="height:24px" aria-hidden="true"></div>`;
}
function formRiepilogo(){
  const g = getG(ui.g) || getG(GID), main = g.id === GID, tutto = pagatoNel(g, () => true);
  const k = ui.mese || meseOra(), filtro = main ? (e => meseDi(e.date) === k) : (() => true);
  A.sheet(main ? "Riepilogo" : esc(g.name), `${main ? cartaMese(g) : `<div class="carta dv-totale"><div class="dv-tot-riga" style="border:0;padding:0"><span>Speso in tutto</span><b>${fc(tutto.tot)}</b></div>${righePagato(g, tutto)}</div>`}
    <div class="carta" style="padding:14px 16px;font-size:15px;line-height:1.4"><span>${pareggio(g, filtro)}</span></div>
    ${elencoChi(g, filtro)}
    ${main ? cartaTotale(g) : ""}
    ${main ? `<button class="btn vuoto" data-d="anno" data-a="${k.slice(0, 4)}">Riepilogo dell'anno ${k.slice(0, 4)}</button>` : ""}
    <div class="affianca"><button class="btn vuoto piccolo" data-d="nuovoRimb">Pareggia i conti</button><button class="btn vuoto piccolo" data-d="pdf">Esporta PDF</button></div>
    ${statoSync()}`, f => lega(f));
}
function cartaMese(g){
  const k = ui.mese || meseOra(), x = pagatoNel(g, e => meseDi(e.date) === k);
  return `<div class="carta dv-totale"><div class="dv-mese-nav"><button class="dv-link" data-d="mese" data-a="-1" aria-label="Mese prima">‹</button><span>${nomeMese(k)}</span><button class="dv-link" data-d="mese" data-a="1" aria-label="Mese dopo"${k >= meseOra() ? " disabled" : ""}>›</button></div>
    <div class="dv-tot-riga"><span>Speso in famiglia</span><b>${fc(x.tot)}</b></div>${righePagato(g, x)}</div>`;
}
function totaliDalReset(g){
  const R = D.meta.azzerato ? D.meta.azzerato.ts : 0, dopo = e => !R || (e.ts ? e.ts > R : parse(e.date).getTime() + 864e5 > R);
  return {...pagatoNel(g, dopo), R};
}
function mesiDi(g){ // tutti i mesi con spese, più quello di adesso
  return [...new Set([meseOra(), ...spese(g).map(e => meseDi(e.date))])].filter(k => k <= meseOra()).sort().reverse();
}
const rigaMese = (g, k) => { const x = pagatoNel(g, e => meseDi(e.date) === k);
  return `<button type="button" class="dv-mese-riga${k === (ui.mese || meseOra()) ? " on" : ""}" data-d="vaiMese" data-a="${k}"><span><b>${nomeMese(k).replace(/ \d{4}$/, "")}${k === meseOra() ? " · adesso" : ""}</b><small>${g.people.map(p => `${pallino(colP(g, p.id))}${esc(p.name)} ${fc(x.pag[p.id] || 0)}`).join(" &nbsp; ")}</small></span><b>${fc(x.tot)}</b></button>`; };
function formMesi(){
  const g = getG(GID); if (!g) return;
  const anni = {}; mesiDi(g).forEach(k => (anni[k.slice(0, 4)] ||= []).push(k));
  A.sheet("Scegli il mese", Object.keys(anni).sort().reverse().map(y => { const x = pagatoNel(g, e => e.date.slice(0, 4) === y);
    return `<h2><span>${y}</span><span>${fc(x.tot)}</span></h2><div class="dv-mesi">${anni[y].map(k => rigaMese(g, k)).join("")}</div>
      <button class="btn vuoto piccolo" data-d="anno" data-a="${y}">Riepilogo dell'anno ${y}</button>`; }).join(""), f => lega(f), "Tocca un mese per vederlo");
}
function formAnno(y){
  const g = getG(GID); if (!g) return;
  const filtro = e => e.date.slice(0, 4) === String(y), x = pagatoNel(g, filtro), mesi = mesiDi(g).filter(k => k.slice(0, 4) === String(y));
  const nMesi = mesi.filter(k => pagatoNel(g, e => meseDi(e.date) === k).tot > 0).length;
  A.sheet("Anno " + y, `<div class="carta dv-totale"><div class="dv-mese-nav"><button class="dv-link" data-d="anno" data-a="${y - 1}" aria-label="Anno prima">‹</button><span>${y}</span><button class="dv-link" data-d="anno" data-a="${y + 1}" aria-label="Anno dopo"${y >= +meseOra().slice(0, 4) ? " disabled" : ""}>›</button></div>
      <div class="dv-tot-riga"><span>Speso in famiglia</span><b>${fc(x.tot)}</b></div>${righePagato(g, x)}
      ${nMesi ? `<div class="dv-tot-riga" style="border:0;padding-top:0"><span>In media al mese</span><b>${fc(Math.round(x.tot / nMesi))}</b></div>` : ""}</div>
    <div class="carta" style="padding:14px 16px;font-size:15px;line-height:1.4"><span>${pareggio(g, filtro)}</span></div>
    <h2><span>Mese per mese</span></h2>${mesi.length ? `<div class="dv-mesi">${mesi.map(k => rigaMese(g, k)).join("")}</div>` : `<span class="tenue">Nessuna spesa in quest'anno.</span>`}`, f => lega(f), "Tutto l'anno in un colpo d'occhio");
}
function cartaTotale(g){
  const t = totaliDalReset(g), R = t.R, dopo = e => !R || (e.ts ? e.ts > R : parse(e.date).getTime() + 864e5 > R);
  const mesi = [...new Set(spese(g).filter(dopo).map(e => meseDi(e.date)))].sort().reverse();
  const righe = mesi.map(k => { const x = pagatoNel(g, e => dopo(e) && meseDi(e.date) === k);
    return `<button type="button" class="dv-mese-riga" data-d="vaiMese" data-a="${k}"><span><b>${nomeMese(k)}</b><small>${g.people.map(p => `${esc(p.name)} ${fc(x.pag[p.id] || 0)}`).join(" · ")}</small></span><b>${fc(x.tot)}</b></button>`; }).join("");
  return `<div class="carta dv-totale"><div class="dv-carico-t"><span>Tutti i mesi${R ? " (dal " + new Date(R).toLocaleDateString("it-IT", {day: "numeric", month: "long"}) + ")" : ""}</span>${FAM ? "" : `<button class="dv-link" data-d="azzera">Azzera</button>`}</div>
    ${righe ? `<div class="dv-mesi">${righe}</div>` : `<span class="tenue">Nessuna spesa.</span>`}
    <div class="dv-tot-riga"><span>Totale</span><b>${fc(t.tot)}</b></div>${righePagato(g, t)}</div>`;
}
function formCarico(){
  const L = A.rate ? A.rate() : [], r = rataCarico();
  const disegna = () => { const lista = ricariche().slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15);
    A.sheet("Soldi caricati sul conto", `<span class="tenue">Alessia vede queste cifre nella sua app, ma non può cambiarle.</span>
    <h2><span>Aggiungi a mano</span></h2>
    <div class="griglia2"><div class="campo"><label>Importo</label><input id="cImp" inputmode="decimal" placeholder="0,00"></div><div class="campo"><label>Data</label><input type="date" id="cData" value="${oggi()}"></div></div>
    <div class="campo"><label>Nota (facoltativa)</label><input id="cNota" maxlength="60" placeholder="es. ricarica extra"></div>
    <button class="btn grad" id="cOk">Aggiungi</button>
    <h2><span>Caricati a mano</span><span>${lista.length}</span></h2>
    <div class="lista">${lista.map(x => `<div class="voce"><span class="corpo"><b>${fc(Math.round(x.a * 100))}</b><small>${fmtD(x.date)}${x.n ? " · " + esc(x.n) : ""}</small></span><button type="button" class="dv-x" data-cdel="${x.id}" aria-label="Togli">✕</button></div>`).join("") || `<div class="vuoto-msg">Nessuna</div>`}</div>
    <h2><span>Automatico</span></h2>
    <div class="campo"><label>Prendi le cifre dalla rata</label><select id="cRata"><option value="">Nessuna</option>${L.map(d => `<option value="${d.id}"${r && r.id === d.id ? " selected" : ""}>${esc(d.name)}</option>`).join("")}</select>
      <span class="tenue">Quando segni “Pagata” una rata, la sua cifra si aggiunge da sola.</span></div>`, f => {
      const q = s => f.querySelector(s);
      q("#cOk").onclick = () => { const a = num(q("#cImp").value); if (!(a > 0)) return A.avviso("Scrivi l'importo");
        D.meta.ricariche ||= []; D.meta.ricariche.push({id: uid(), date: q("#cData").value || oggi(), a: Math.round(a * 100) / 100, n: q("#cNota").value.trim(), ts: Date.now(), mod: Date.now()});
        salva(); ridisegna(); A.avviso("Aggiunto ✓"); disegna(); };
      f.querySelectorAll("[data-cdel]").forEach(b => b.onclick = () => { if (!A.ask("Tolgo questa cifra?")) return; D.meta.tombR ||= {}; D.meta.tombR[b.dataset.cdel] = Date.now();
        D.meta.ricariche = D.meta.ricariche.filter(x => x.id !== b.dataset.cdel); salva(); ridisegna(); disegna(); });
      q("#cRata").onchange = () => { D.meta.caricoRata = q("#cRata").value;
        if (!q("#cRata").value){ const ora = Date.now(); Object.keys(D.meta.caricati).forEach(k => D.meta.caricati[k] = {a: 0, mod: ora}); } else aggiornaCaricati();
        salva(); ridisegna(); };
    }); };
  disegna();
}
function statoSync(){
  const c = D.meta.sync; if (!c || !haCondivisi()) return "";
  const ora = c.last ? new Date(c.last).toLocaleTimeString("it-IT", {hour: "2-digit", minute: "2-digit"}) : null;
  return `<div class="dv-sync${c.err ? " ko" : ""}"><span>${c.err ? "⚠︎ " + esc(c.err) : ora ? `☁︎ Aggiornato alle ${ora}` : "☁︎ Mai aggiornato"}</span><button class="dv-link" data-d="sincronizza">Aggiorna</button></div>`;
}
const codiceDa = c => "SPESE1:" + b64e(JSON.stringify({o: c.o, r: c.r, t: c.t, p: c.p}));
function leggiCodice(t){ // se il codice è stato incollato due volte o insieme ad altro testo, prova ogni pezzo
  const pezzi = String(t || "").split(/spese1\s*:\s*/i); // iPhone a volte lo scrive in minuscolo perché lo scambia per un link
  for (const p of (pezzi.length > 1 ? pezzi.slice(1) : pezzi).concat([String(t || "")])){ const c = leggiPezzo(p); if (c) return c; }
  return null;
}
function leggiPezzo(t){ // accetta il codice spezzato, con spazi, senza "SPESE1:" e anche se manca un pezzo in fondo
  t = String(t || "").replace(/[\s\u200b\u00a0\u2028\u2029\ufeff]+/g, "");
  const i = t.toUpperCase().indexOf("SPESE1:"); let c = (i >= 0 ? t.slice(i + 7) : t).split(/[#&]/)[0].replace(/-/g, "+").replace(/_/g, "/").replace(/[^A-Za-z0-9+/=]/g, "");
  c = c.replace(/=+$/, ""); let testo = "";
  for (let taglio = 0; taglio <= 12; taglio++){ let x = c.slice(0, c.length - taglio), d = ""; while (x.length % 4) x += "=";
    try { d = atob(x); } catch(e){ continue; } try { d = decodeURIComponent(escape(d)); } catch(e){}
    if (!testo) testo = d;
    try { const o = JSON.parse(d); if (o.o && o.r && o.t) return {o: o.o, r: o.r, t: o.t, p: o.p || "spese.json", last: null, err: null}; } catch(e){} }
  const pr = k => { const m = testo.match(new RegExp('"' + k + '"\\s*:\\s*"([^"]+)"')); return m ? m[1] : ""; };
  const o = pr("o"), r = pr("r"), tk = pr("t");
  return o && r && /^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(tk) ? {o, r, t: tk, p: "spese.json", last: null, err: null} : null;
}
async function provaAccesso(c){
  const r = await fetch(`https://api.github.com/repos/${c.o}/${c.r}`, {headers: {"Authorization": "Bearer " + c.t, "Accept": "application/vnd.github+json"}, cache: "no-store"});
  if (r.status === 401) throw new Error("La chiave non è valida"); if (!r.ok) throw new Error("Repository non trovato o chiave senza accesso");
  const j = await r.json(); if (j.permissions && !j.permissions.push) throw new Error("La chiave può solo leggere: serve “Contents: Read and write”");
  return j;
}
async function collegaCodice(t){
  const pulito = String(t || "").replace(/\s+/g, ""); if (!pulito) return A.avviso("Incolla prima il codice");
  const c = leggiCodice(t); if (!c) return A.avviso(`Codice non valido (${pulito.length} caratteri, ${/^spese1:/i.test(pulito) ? "inizia giusto" : "non inizia con SPESE1:"}). Prova con la chiave qui sotto.`);
  try { await provaAccesso(c); } catch(e){ return A.avviso(e.message); }
  D.meta.sync = c; salva(true); ridisegna(); await sincronizza(true);
}
function vCollega(){
  return `<div class="riga-titolo"><div><div class="sopra">Andrea e Alessia</div><h1>Spese familiari</h1></div></div>
    <div class="carta"><b>Collega l'app</b><span class="tenue">Incolla qui il codice di collegamento che ti hanno mandato (inizia con <b>SPESE1:</b>). Va fatto una volta sola, aprendo l'app dall'icona sulla schermata Home.</span>
      <textarea id="kCod" class="dv-input" rows="4" placeholder="SPESE1:…" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
      <button class="btn grad" data-d="collega">Collega</button></div>
    <div class="carta"><b>Oppure con la chiave</b><span class="tenue">Se il codice non va, incolla direttamente la chiave GitHub (inizia con <b>github_pat_</b>).</span>
      <div class="griglia2"><div class="campo"><label>Utente GitHub</label><input id="kO" value="dtr5ts95yj-beep" autocapitalize="off" autocorrect="off"></div><div class="campo"><label>Repository</label><input id="kR" value="spese-famiglia" autocapitalize="off" autocorrect="off"></div></div>
      <div class="campo"><label>Chiave</label><input id="kT" placeholder="github_pat_…" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></div>
      <button class="btn secondario" data-d="collegaChiave">Collega con la chiave</button></div>`;
}
function formCondividi(){
  const c = D.meta.sync;
  const link = new URL("famiglia/", location.href.replace(/[^/]*$/, "")).href;
  const body = c ? `<div class="carta"><b>Collegato a ${esc(c.o)}/${esc(c.r)}</b>${statoSync()}</div>
      <h2><span>Per Alessia</span></h2>
      <div class="carta"><span class="tenue"><b>1.</b> Sul suo iPhone apre questo link in Safari e lo aggiunge alla schermata Home (Condividi → Aggiungi alla schermata Home).</span>
        <div class="dv-codice">${esc(link)}</div><button class="btn secondario" id="kLink">Copia il link</button>
        <span class="tenue"><b>2.</b> Apre l'app “Spese familiari” dall'icona sulla Home e incolla il codice di collegamento. Mandaglielo con AirDrop o scrivilo tu sul suo telefono: contiene la chiave, non pubblicarlo.</span>
        <button class="btn grad" id="kCopia">Copia il codice di collegamento</button></div>
      <button class="btn pericolo" id="kVia">Scollega da GitHub</button>`
    : `<span class="tenue">Le spese dei gruppi condivisi vengono salvate in un repository <b>privato</b> su GitHub, così le vedete tutti e due. Serve una chiave che apre solo quel repository.</span>
      <div class="carta"><span class="tenue"><b>1.</b> Su GitHub crea un repository <b>privato</b> chiamato <b>spese-famiglia</b> (spunta “Add a README file”).</span>
        <span class="tenue"><b>2.</b> Settings → Developer settings → Fine-grained tokens → Generate new token: “Only select repositories” → spese-famiglia, permesso <b>Contents: Read and write</b>, scadenza lunga.</span>
        <span class="tenue"><b>3.</b> Incolla qui sotto la chiave.</span></div>
      <div class="griglia2"><div class="campo"><label>Utente GitHub</label><input id="kO" value="dtr5ts95yj-beep" autocapitalize="off"></div><div class="campo"><label>Repository</label><input id="kR" value="spese-famiglia" autocapitalize="off"></div></div>
      <div class="campo"><label>Chiave (token)</label><input id="kT" placeholder="github_pat_…" autocapitalize="off" autocomplete="off" spellcheck="false"></div>
      <button class="btn grad" id="kOk">Collega</button>`;
  A.sheet("Condivisione con Alessia", body, f => {
    const q = s => f.querySelector(s);
    const copia = async (t, msg) => { try { await navigator.clipboard.writeText(t); A.avviso(msg); } catch(e){ window.prompt("Copia da qui:", t); } };
    if (c){
      q("#kLink").onclick = () => copia(link, "Link copiato ✓");
      q("#kCopia").onclick = () => copia(codiceDa(c), "Codice copiato ✓");
      q("#kVia").onclick = () => { if (!A.ask("Scollego? I gruppi restano sul telefono ma non si aggiornano più.")) return; D.meta.sync = null; salva(true); A.close(); ridisegna(); };
    } else q("#kOk").onclick = async () => {
      const n = {o: q("#kO").value.trim(), r: q("#kR").value.trim(), t: q("#kT").value.trim(), p: "spese.json", last: null, err: null};
      if (!n.o || !n.r || !n.t) return A.avviso("Compila tutti i campi");
      q("#kOk").disabled = true; q("#kOk").textContent = "Controllo…";
      try { const j = await provaAccesso(n); if (j.private === false && !A.ask("Attenzione: il repository è PUBBLICO, le spese sarebbero visibili a tutti. Continuo lo stesso?")) throw new Error("Rendi privato il repository");
        D.meta.sync = n; salva(true); A.close(); ridisegna(); A.avviso("Collegato ✓"); }
      catch(e){ A.avviso(e.message); q("#kOk").disabled = false; q("#kOk").textContent = "Collega"; }
    };
  });
}

/* ---------- foglio: categorie ---------- */
function formCategorie(){
  const L = D.meta.cats.map(c => ({...c})); let scelta = null;
  const usata = id => D.groups.some(g => g.items.some(e => e.cat === id));
  const disegna = () => A.sheet("Categorie", `<span class="tenue">Tocca l'icona per cambiarla, scrivi per rinominare. Se togli una categoria, le sue spese restano “Senza categoria”.</span>
    <div class="lista">${L.map((c, k) => `<div class="voce dv-pers"><button type="button" class="dv-cat dv-cat-btn${scelta === k ? " on" : ""}" data-ic="${k}" style="--c:${c.c}" aria-label="Cambia icona">${svg(CI[c.i] || CI.altro)}</button>
      <input value="${esc(c.n)}" data-cn="${k}" maxlength="30" placeholder="Nome"><button type="button" class="dv-x" data-cx="${k}" aria-label="Togli">✕</button></div>`).join("")}</div>
    ${scelta != null && L[scelta] ? `<div class="carta"><b>Icona e colore per “${esc(L[scelta].n)}”</b>
      <div class="icone-scelta">${Object.keys(CI).map(i => `<button type="button" class="ic${L[scelta].i === i ? " on" : ""}" data-pi="${i}">${svg(CI[i])}</button>`).join("")}</div>
      <div class="colori">${COL_G.concat(["#9a90b8"]).map(c => `<button type="button" class="col${L[scelta].c === c ? " on" : ""}" data-pc="${c}" style="background:${c}" aria-label="Colore"></button>`).join("")}</div></div>` : ""}
    <div class="affianca"><input id="cNuova" class="dv-input" placeholder="Nuova categoria" maxlength="30"><button type="button" class="btn secondario piccolo" id="cAdd" style="flex:0 0 auto">Aggiungi</button></div>
    <button class="btn grad" id="cSalva">Salva</button>`, f => {
    const leggi = () => f.querySelectorAll("[data-cn]").forEach(i => L[+i.dataset.cn].n = i.value);
    f.querySelectorAll("[data-ic]").forEach(b => b.onclick = () => { leggi(); scelta = scelta === +b.dataset.ic ? null : +b.dataset.ic; disegna(); });
    f.querySelectorAll("[data-pi]").forEach(b => b.onclick = () => { leggi(); L[scelta].i = b.dataset.pi; disegna(); });
    f.querySelectorAll("[data-pc]").forEach(b => b.onclick = () => { leggi(); L[scelta].c = b.dataset.pc; disegna(); });
    f.querySelectorAll("[data-cx]").forEach(b => b.onclick = () => { leggi(); const k = +b.dataset.cx;
      if (usata(L[k].id) && !A.ask(`“${L[k].n}” è usata da alcune spese: diventeranno “Senza categoria”. La tolgo?`)) return;
      L.splice(k, 1); scelta = null; disegna(); });
    const add = () => { leggi(); const v = f.querySelector("#cNuova").value.trim(); if (!v) return;
      if (L.some(c => c.n.trim().toLowerCase() === v.toLowerCase())) return A.avviso("C'è già questa categoria");
      L.push({id: uid(), n: v, c: COL_G[L.length % COL_G.length], i: "altro"}); scelta = L.length - 1; disegna(); };
    f.querySelector("#cAdd").onclick = add; f.querySelector("#cNuova").onkeydown = e => { if (e.key === "Enter"){ e.preventDefault(); add(); } };
    f.querySelector("#cSalva").onclick = () => { leggi(); if (L.some(c => !c.n.trim())) return A.avviso("Ogni categoria deve avere un nome");
      L.forEach(c => c.n = c.n.trim()); const ids = new Set(L.map(c => c.id));
      D.groups.forEach(g => g.items.forEach(e => { if (e.cat && !ids.has(e.cat)) e.cat = ""; }));
      const ora = Date.now(), prima = Object.fromEntries(D.meta.cats.map(c => [c.id, c]));
      L.forEach(c => { const v = prima[c.id]; if (!v || v.n !== c.n || v.i !== c.i || v.c !== c.c) c.mod = ora; });
      D.meta.cats.forEach(c => { if (!L.some(x => x.id === c.id)) D.meta.tombC[c.id] = ora; });
      D.meta.cats = L; salva(); A.close(); ridisegna(); A.avviso("Categorie salvate ✓"); };
  });
  disegna();
}

/* ---------- foglio: spesa ---------- */
function formSpesa(g, e){
  const nuova = !e, me = io(g) || g.people[0];
  const st = e ? JSON.parse(JSON.stringify(e)) : {id: uid(), type:"spesa", desc:"", amount:"", currency: g.currency, rate:"", date: oggi(), cat:"",
    payers:[{pid: me.id, amount: ""}], split:{mode:"uguale", parts: g.people.map(p => ({pid: p.id, v: ""}))}};
  let multi = st.payers.length > 1;
  const sel = Object.fromEntries(st.split.parts.map(p => [p.pid, p.v]));
  const pagMap = Object.fromEntries(st.payers.map(p => [p.pid, p.amount]));
  const singolo = st.payers[0] ? st.payers[0].pid : me.id;
  const modi = [["uguale","Uguale"],["esatti","Importi"],["percentuali","%"],["quote","Quote"]];
  const body = `<div class="dv-form" id="sForm"><div class="campo"><label>Descrizione</label><input id="sDesc" maxlength="80" placeholder="es. Cena al ristorante" value="${esc(st.desc)}"></div>
    <div class="griglia2"><div class="campo"><label>Importo</label><input id="sImp" inputmode="decimal" placeholder="0,00" value="${numTxt(st.amount)}"></div>
      <div class="campo"><label>Valuta</label><select id="sVal">${opzValute(st.currency || g.currency)}</select></div></div>
    <div class="campo" id="sCambioBox" hidden><label id="sCambioLab"></label><input id="sCambio" inputmode="decimal" placeholder="es. 0,92" value="${numTxt(st.rate)}"><span class="tenue" id="sConv"></span></div>
    <div class="campo"><label>Data</label><input type="date" id="sData" value="${st.date}"></div>
    <div class="campo"><label>Categoria</label><div class="dv-chips" id="sCat">${[["", "Nessuna"]].concat(D.meta.cats.map(c => [c.id, c.n])).map(([k, t]) => `<button type="button" class="chip-g${(st.cat || "") === k ? " on" : ""}" data-c="${k}">${esc(t)}</button>`).join("")}<button type="button" class="chip-g dv-nuova" id="sCatNuova">+ Nuova</button></div></div>
    <h2><span>Chi ha pagato</span></h2>
    <div class="segmenti"><button type="button" data-m="1" aria-pressed="${!multi}">Una persona</button><button type="button" data-m="2" aria-pressed="${multi}">Più persone</button></div>
    <div id="pUno" ${multi ? "hidden" : ""}><select id="sPag" class="dv-input">${g.people.map(p => `<option value="${p.id}"${p.id === singolo ? " selected" : ""}>${tu(p)}</option>`).join("")}</select></div>
    <div id="pPiu" ${multi ? "" : "hidden"}><div class="lista">${g.people.map(p => `<div class="voce dv-riga"><span class="corpo"><b class="taglia">${esc(p.name)}</b></span>
      <input class="dv-num" data-pp="${p.id}" inputmode="decimal" placeholder="0,00" value="${numTxt(pagMap[p.id])}"></div>`).join("")}</div><div class="dv-stato" id="pStato"></div></div>
    <h2><span>${FAMIL ? "Divisa tra" : "Per chi"}</span><span><button type="button" class="dv-link" id="sTutti">Tutti</button> · <button type="button" class="dv-link" id="sNessuno">Nessuno</button></span></h2>
    <div class="segmenti dv-seg4">${modi.map(([k, t]) => `<button type="button" data-s="${k}" aria-pressed="${st.split.mode === k}">${t}</button>`).join("")}</div>
    <div class="lista">${g.people.map(p => `<label class="voce dv-riga"><input type="checkbox" class="dv-chk" data-ck="${p.id}" ${p.id in sel ? "checked" : ""}>
      <span class="corpo"><b class="taglia">${esc(p.name)}</b><small data-qt="${p.id}"></small></span>
      <input class="dv-num" data-sv="${p.id}" inputmode="decimal" value="${numTxt(sel[p.id])}"></label>`).join("")}</div>
    <div class="dv-stato" id="sStato"></div>
    ${FAMIL && D.groups.filter(x => !x.archived).length > 1 ? `<div class="campo"><label>Gruppo</label><select id="sGrp">${D.groups.filter(x => !x.archived || x.id === g.id).map(x => `<option value="${x.id}"${x.id === g.id ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
      <span class="tenue">Per spostare la spesa in un altro gruppo (es. dalle spese mensili ai regali).</span></div>` : ""}
    <button class="btn grad" id="sSalva">${nuova ? "Aggiungi la spesa" : "Salva"}</button>
    ${nuova ? "" : `<button class="btn pericolo" id="sDel">Elimina la spesa</button>`}</div>`;
  A.sheet(nuova ? "Nuova spesa" : "Modifica spesa", body, f => {
    const q = s => f.querySelector(s), qa = s => [...f.querySelectorAll(s)];
    let modo = st.split.mode, catSel = st.cat || "";
    const leggi = () => {
      const amount = num(q("#sImp").value), cur = q("#sVal").value, rate = cur === g.currency ? 1 : num(q("#sCambio").value);
      const payers = multi ? qa("[data-pp]").map(i => ({pid: i.dataset.pp, amount: num(i.value)})).filter(p => p.amount > 0) : [{pid: q("#sPag").value, amount}];
      const parts = qa("[data-ck]").filter(c => c.checked).map(c => ({pid: c.dataset.ck, v: modo === "uguale" ? "" : num(q(`[data-sv="${c.dataset.ck}"]`).value)}));
      return {amount, cur, rate, payers, parts};
    };
    const controlla = () => {
      const x = leggi(), err = [];
      const cambioOk = x.cur === g.currency || x.rate > 0;
      q("#sCambioBox").hidden = x.cur === g.currency;
      q("#sCambioLab").textContent = `Cambio: 1 ${x.cur} = quanti ${g.currency}?`;
      q("#sConv").textContent = x.cur !== g.currency && x.amount > 0 && x.rate > 0 ? `${soldi(x.amount, x.cur)} = ${soldi(x.amount * x.rate, g.currency)}` : "";
      if (!(x.amount > 0)) err.push("Scrivi l'importo");
      if (!cambioOk) err.push("Scrivi il cambio");
      // pagato
      const pc = q("#pStato");
      if (multi){ const s = x.payers.reduce((a, p) => a + p.amount, 0), d = Math.round((x.amount - s) * 100);
        pc.className = "dv-stato " + (x.amount > 0 && d === 0 ? "ok" : "ko");
        pc.textContent = !(x.amount > 0) ? "" : d === 0 ? "Pagato: i conti tornano ✓" : d > 0 ? `Mancano ${soldi(d / 100, x.cur)} da assegnare` : `Ci sono ${soldi(-d / 100, x.cur)} in più`;
        if (d !== 0) err.push("Controlla chi ha pagato"); if (!x.payers.length) err.push("Indica chi ha pagato"); }
      // divisione
      qa("[data-sv]").forEach(i => { const on = q(`[data-ck="${i.dataset.sv}"]`).checked; i.hidden = modo === "uguale"; i.disabled = !on;
        i.placeholder = modo === "esatti" ? "0,00" : modo === "percentuali" ? "%" : "quote"; });
      const sc = q("#sStato"); let ok = true, msg = "";
      if (!x.parts.length){ ok = false; msg = "Scegli almeno una persona"; }
      else if (modo === "esatti"){ const s = x.parts.reduce((a, p) => a + (p.v > 0 ? p.v : 0), 0), d = Math.round((x.amount - s) * 100);
        ok = x.amount > 0 && d === 0 && x.parts.every(p => p.v >= 0 && !isNaN(p.v)); msg = !(x.amount > 0) ? "" : d === 0 ? "Gli importi tornano ✓" : d > 0 ? `Mancano ${soldi(d / 100, x.cur)}` : `Ci sono ${soldi(-d / 100, x.cur)} in più`; }
      else if (modo === "percentuali"){ const s = x.parts.reduce((a, p) => a + (p.v > 0 ? p.v : 0), 0);
        ok = Math.abs(s - 100) < 0.001 && x.parts.every(p => p.v >= 0 && !isNaN(p.v)); msg = ok ? "Le percentuali fanno 100% ✓" : `Le percentuali fanno ${numTxt(+s.toFixed(2))}%, devono fare 100%`; }
      else if (modo === "quote"){ ok = x.parts.every(p => p.v > 0); msg = ok ? `${numTxt(x.parts.reduce((a, p) => a + p.v, 0))} quote in tutto ✓` : "Ogni persona scelta deve avere almeno una quota (es. 1)"; }
      else msg = `Diviso in ${x.parts.length} ${x.parts.length === 1 ? "parte" : "parti uguali"} ✓`;
      if (!ok) err.push("Controlla la divisione");
      sc.className = "dv-stato " + (ok ? "ok" : "ko"); sc.textContent = msg;
      // anteprima quote
      qa("[data-qt]").forEach(s => s.textContent = "");
      if (ok && x.amount > 0 && cambioOk){
        const prova = {type:"spesa", amount: x.amount, currency: x.cur, rate: x.rate, payers: [{pid: x.parts[0].pid, amount: 1}], split: {mode: modo, parts: x.parts}};
        const r = calcola(g, prova); for (const [k, c] of Object.entries(r.quote)){ const s = q(`[data-qt="${k}"]`); if (s) s.textContent = fc(c, g.currency); }
      }
      return {x, err};
    };
    const fm = q("#sForm"); fm.addEventListener("input", controlla); fm.addEventListener("change", controlla);
    qa("[data-m]").forEach(b => b.onclick = () => { multi = b.dataset.m === "2"; qa("[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b));
      q("#pUno").hidden = multi; q("#pPiu").hidden = !multi;
      if (multi && !qa("[data-pp]").some(i => i.value)){ const i = q(`[data-pp="${q("#sPag").value}"]`); if (i) i.value = q("#sImp").value; }
      controlla(); });
    qa("[data-s]").forEach(b => b.onclick = () => { modo = b.dataset.s; qa("[data-s]").forEach(x => x.setAttribute("aria-pressed", x === b));
      if (modo === "quote") qa("[data-sv]").forEach(i => { if (!i.value) i.value = "1"; });
      controlla(); });
    const legaCat = () => qa("[data-c]").forEach(b => b.onclick = () => { catSel = b.dataset.c; qa("[data-c]").forEach(x => x.classList.toggle("on", x === b)); });
    legaCat();
    q("#sCatNuova").onclick = () => { let n = ""; try { n = (window.prompt("Nome della nuova categoria") || "").trim(); } catch(_){} if (!n) return;
      let c = D.meta.cats.find(x => x.n.toLowerCase() === n.toLowerCase());
      if (!c){ c = {id: uid(), n: n.slice(0, 30), c: COL_G[D.meta.cats.length % COL_G.length], i: "altro", mod: Date.now()}; D.meta.cats.push(c); salva(); }
      catSel = c.id; const old = q(`[data-c="${c.id}"]`);
      if (!old) q("#sCatNuova").insertAdjacentHTML("beforebegin", `<button type="button" class="chip-g" data-c="${c.id}">${esc(c.n)}</button>`);
      legaCat(); qa("[data-c]").forEach(x => x.classList.toggle("on", x.dataset.c === c.id)); };
    q("#sTutti").onclick = () => { qa("[data-ck]").forEach(c => c.checked = true); controlla(); };
    q("#sNessuno").onclick = () => { qa("[data-ck]").forEach(c => c.checked = false); controlla(); };
    q("#sSalva").onclick = () => {
      const desc = q("#sDesc").value.trim(); if (!desc) return A.avviso("Scrivi una descrizione");
      const {x, err} = controlla(); if (err.length) return A.avviso(err[0]);
      const data = q("#sData").value || oggi();
      const out = {id: st.id, type:"spesa", desc, amount: x.amount, currency: x.cur, rate: x.cur === g.currency ? 1 : x.rate, date: data, cat: catSel,
        payers: x.payers.map(p => ({pid: p.pid, amount: p.amount})), split: {mode: modo, parts: x.parts.map(p => ({pid: p.pid, v: modo === "uguale" ? 1 : p.v}))}, ts: st.ts || Date.now(), mod: Date.now()};
      const dest = q("#sGrp") ? getG(q("#sGrp").value) : g;
      if (dest && dest !== g){ // sposta in un altro gruppo di famiglia: chi manca viene aggiunto
        [...out.payers.map(p => p.pid), ...out.split.parts.map(p => p.pid)].forEach(pid => { if (!dest.people.some(p => p.id === pid)){ const pp = g.people.find(p => p.id === pid); if (pp) dest.people.push({id: pp.id, name: pp.name, mod: Date.now()}); } });
        if (g.items.some(i => i.id === st.id)){ g.tomb ||= {}; g.tomb[st.id] = Date.now(); g.items = g.items.filter(i => i.id !== st.id); }
        out.id = uid(); dest.items.push(out); dest.mod = g.mod = Date.now(); scegliIo();
        salva(); A.close(); ridisegna(); A.avviso(`Spesa in “${dest.name}” ✓`); return; }
      const k = g.items.findIndex(i => i.id === st.id); if (k >= 0) g.items[k] = out; else g.items.push(out);
      salva(); A.close(); ridisegna(); A.avviso(nuova ? "Spesa aggiunta ✓" : "Spesa salvata ✓"); };
    if (!nuova) q("#sDel").onclick = () => { if (!A.ask(`Elimino la spesa “${st.desc}”?`)) return;
      g.tomb ||= {}; g.tomb[st.id] = Date.now(); g.items = g.items.filter(i => i.id !== st.id); salva(); A.close(); ridisegna(); A.avviso("Spesa eliminata"); };
    if (FAMIL) semplificaFormSpesa(f, g, nuova);
    controlla();
    if (nuova) setTimeout(() => { const i = q(FAMIL ? "#sImp" : "#sDesc"); try { i.focus({preventScroll: true}); } catch(_){} }, 300);
  });
}

function semplificaFormSpesa(f, g, nuova){ // famiglia: importo grande, chi ha pagato con un tocco, il resto in "Altre opzioni"
  const q = s => f.querySelector(s), fm = q("#sForm"), campo = el => el && el.closest(".campo");
  const imp = campo(q("#sImp")), grid = imp.parentElement, val = campo(q("#sVal"));
  imp.classList.add("fm-importo"); q("#sImp").placeholder = "0,00 €"; fm.prepend(imp);
  const desc = campo(q("#sDesc")); desc.querySelector("label").textContent = "Cosa"; q("#sDesc").placeholder = "es. Spesa Conad";
  imp.after(desc);
  const me = io(g) || g.people[0], sel = q("#sPag");
  const pag = document.createElement("div"); pag.className = "campo";
  pag.innerHTML = `<label>Chi ha pagato</label><div class="fm-pag">${g.people.map(p => `<button type="button" data-qp="${p.id}" class="${p.id === sel.value ? "on" : ""}" style="--c:${colP(g, p.id)}">${pallino(colP(g, p.id))}${esc(p.name)}</button>`).join("")}</div>`;
  desc.after(pag);
  pag.querySelectorAll("[data-qp]").forEach(b => b.onclick = () => { const m1 = q('[data-m="1"]'); if (m1.getAttribute("aria-pressed") !== "true") m1.click();
    sel.value = b.dataset.qp; sel.dispatchEvent(new Event("change", {bubbles: true})); pag.querySelectorAll("[data-qp]").forEach(x => x.classList.toggle("on", x === b)); });
  const cat = campo(q("#sCat")); pag.after(cat);
  const data = campo(q("#sData")); cat.after(data);
  const det = document.createElement("details"); det.className = "fm-altro";
  det.innerHTML = `<summary>Dividi in modo diverso <small>di base è metà per uno</small></summary><div class="fm-altro-in"></div>`;
  const dentro = det.querySelector(".fm-altro-in");
  const salva = q("#sSalva"); salva.before(det);
  [val, q("#sCambioBox")].forEach(x => x && dentro.append(x));
  if (val && q("#sVal").value === g.currency) val.hidden = true; // in famiglia si usa l'euro: la valuta resta nascosta
  if (grid && !grid.children.length) grid.remove();
  // tutto ciò che sta tra "Chi ha pagato" (vecchio) e il pulsante Salva va dentro
  let n = [...fm.children].find(x => x.tagName === "H2"); const fine = det;
  while (n && n !== fine){ const nx = n.nextElementSibling; dentro.append(n); n = nx; }
  if (!nuova && (q('[data-m="2"]').getAttribute("aria-pressed") === "true" || q('[data-s="uguale"]').getAttribute("aria-pressed") !== "true")) det.open = true;
}

/* ---------- foglio: rimborso ---------- */
function formRimborso(g, e){
  const nuovo = !e, me = io(g) || g.people[0];
  const st = e || {from: me.id, to: (g.people.find(p => p.id !== me.id) || me).id, amount: "", date: oggi(), note: ""};
  const opz = s => g.people.map(p => `<option value="${p.id}"${p.id === s ? " selected" : ""}>${tu(p)}</option>`).join("");
  A.sheet(nuovo ? (FAMIL ? "Pareggia i conti" : "Nuovo rimborso") : "Modifica rimborso", `<span class="tenue">${FAMIL ? "Quando uno dà dei soldi all'altro per essere pari." : "Soldi dati da una persona a un'altra per pareggiare i conti."}</span>
    <div class="griglia2"><div class="campo"><label>Chi ha dato</label><select id="rDa">${opz(st.from)}</select></div><div class="campo"><label>A chi</label><select id="rA">${opz(st.to)}</select></div></div>
    <div class="griglia2"><div class="campo"><label>Importo (${g.currency})</label><input id="rImp" inputmode="decimal" placeholder="0,00" value="${numTxt(st.amount)}"></div>
      <div class="campo"><label>Data</label><input type="date" id="rData" value="${st.date}"></div></div>
    <div class="campo"><label>Nota (facoltativa)</label><input id="rNota" maxlength="80" value="${esc(st.note || "")}"></div>
    <button class="btn grad" id="rSalva">${nuovo ? "Registra il rimborso" : "Salva"}</button>${nuovo ? "" : `<button class="btn pericolo" id="rDel">Elimina il rimborso</button>`}`, f => {
    const q = s => f.querySelector(s);
    q("#rSalva").onclick = () => { const a = num(q("#rImp").value), da = q("#rDa").value, to = q("#rA").value;
      if (da === to) return A.avviso("Scegli due persone diverse"); if (!(a > 0)) return A.avviso("Scrivi l'importo");
      const out = {id: e ? e.id : uid(), type:"rimborso", from: da, to, amount: Math.round(a * 100) / 100, date: q("#rData").value || oggi(), note: q("#rNota").value.trim(), ts: e && e.ts || Date.now(), mod: Date.now()};
      const k = g.items.findIndex(i => i.id === out.id); if (k >= 0) g.items[k] = out; else g.items.push(out);
      salva(); A.close(); ridisegna(); A.avviso("Rimborso salvato ✓"); };
    if (!nuovo) q("#rDel").onclick = () => { if (!A.ask("Elimino questo rimborso?")) return; g.tomb ||= {}; g.tomb[e.id] = Date.now(); g.items = g.items.filter(i => i.id !== e.id); salva(); A.close(); ridisegna(); A.avviso("Rimborso eliminato"); };
  });
}

/* ---------- export ---------- */
const nomeFile = s => (s || "gruppo").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 _-]+/g, "").trim().replace(/\s+/g, "-") || "gruppo";
async function condividi(blob, nome, tipo){ // su iPhone la condivisione va fatta con un tocco "fresco": mostro il file pronto con i pulsanti
  const file = new File([blob], nome, {type: tipo}), url = URL.createObjectURL(file);
  const puoi = !!(navigator.canShare && navigator.canShare({files: [file]}));
  A.sheet("File pronto", `<div class="carta"><b>${esc(nome)}</b><span class="tenue">${tipo === "application/pdf" ? "Da Condividi puoi mandarlo su WhatsApp, salvarlo in File o stamparlo (Stampa)." : "Da Condividi puoi mandarlo o salvarlo in File, poi aprirlo con Excel."}</span></div>
    ${puoi ? `<button class="btn grad" id="xCond">Condividi, salva o stampa</button>` : ""}
    <button class="btn ${puoi ? "vuoto" : "grad"}" id="xApri">Apri ${tipo === "application/pdf" ? "il PDF" : "il file"}</button>`, f => {
    if (puoi) f.querySelector("#xCond").onclick = async () => { try { await navigator.share({files: [file], title: nome}); A.close(); } catch(e){ if (e.name !== "AbortError") A.avviso("Non riesco a condividere: usa “Apri”"); } };
    f.querySelector("#xApri").onclick = () => { const w = window.open(url, "_blank"); if (!w){ const a = document.createElement("a"); a.href = url; a.download = nome; a.target = "_blank"; document.body.appendChild(a); a.click(); a.remove(); } };
  });
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60000);
}
const LIB_PDF = new URL("lib/jspdf.umd.min.js", BASE).href;
const csvN = c => (c / 100).toFixed(2).replace(".", ",");
const csvT = s => { s = String(s ?? ""); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function esportaCsv(g){
  const P = g.people, righe = [];
  righe.push(["Data","Tipo","Descrizione","Categoria","Importo","Valuta","Cambio",`Importo ${g.currency}`,"Pagato da",...P.map(p => "Quota " + p.name)]);
  [...g.items].sort((a, b) => a.date.localeCompare(b.date)).forEach(e => { const r = calcola(g, e);
    if (e.type === "rimborso") righe.push([e.date, "Rimborso", `${nome(g, e.from)} ha dato a ${nome(g, e.to)}${e.note ? " (" + e.note + ")" : ""}`, "", (+e.amount).toFixed(2).replace(".", ","), g.currency, "1", csvN(r.tot), nome(g, e.from), ...P.map(() => "")]);
    else righe.push([e.date, "Spesa", e.desc, e.cat ? cat(e.cat).n : "", (+e.amount).toFixed(2).replace(".", ","), e.currency || g.currency, String(e.rate || 1).replace(".", ","), csvN(r.tot),
      Object.entries(r.pag).map(([k, c]) => `${nome(g, k)} ${csvN(c)}`).join(" + "), ...P.map(p => r.quote[p.id] ? csvN(r.quote[p.id]) : "")]); });
  const b = saldi(g); righe.push([]); righe.push(["Saldi"]); P.forEach(p => righe.push([p.name, csvN(b[p.id] || 0)]));
  righe.push([]); righe.push(["Chi paga chi"]); semplifica(g, b).forEach(x => righe.push([nome(g, x.da), "paga a", nome(g, x.a), csvN(x.c)]));
  const txt = "\ufeff" + righe.map(r => r.map(csvT).join(";")).join("\r\n");
  condividi(new Blob([txt], {type: "text/csv;charset=utf-8"}), `${nomeFile(g.name)}-${oggi()}.csv`, "text/csv");
}
function caricaPdf(){
  if (window.jspdf) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = LIB_PDF; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
}
async function esportaPdf(g){
  try { await caricaPdf(); } catch(e){ return A.avviso("Non riesco a preparare il PDF. Riprova con la connessione attiva una volta."); }
  const {jsPDF} = window.jspdf, doc = new jsPDF({unit: "mm", format: "a4"});
  const T = s => String(s ?? "").replace(/[\u00a0 ]/g, " ").replace(/→/g, "->");
  const m = 15, W = 210 - 2 * m; let y = 18;
  const nuovaPag = h => { if (y + h > 282){ doc.addPage(); y = 18; } };
  const riga = (cols, opt = {}) => { // cols: [testo, x, larghezza, allineamento]
    const pezzi = cols.map(([t, x, w]) => doc.splitTextToSize(T(t), w)); const h = Math.max(...pezzi.map(p => p.length)) * 4.6 + 1.6;
    nuovaPag(h); if (opt.fondo){ doc.setFillColor(...opt.fondo); doc.rect(m, y - 3.8, W, h, "F"); }
    cols.forEach(([t, x, w, al], k) => doc.text(pezzi[k], al === "r" ? x + w : x, y, {align: al === "r" ? "right" : "left"})); y += h; };
  const titolo = t => { nuovaPag(14); y += 3; doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(60, 30, 110); doc.text(T(t), m, y); y += 2;
    doc.setDrawColor(200, 190, 225); doc.line(m, y, m + W, y); y += 5.5; doc.setTextColor(25, 20, 35); doc.setFont("helvetica", "normal"); doc.setFontSize(10); };
  const b = saldi(g), pag = semplifica(g, b), tot = totaleGruppo(g);
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(130, 110, 170); doc.text(FAMIL ? "SPESE FAMILIARI" : "DIVIDI SPESE", m, y); y += 7;
  doc.setFontSize(20); doc.setTextColor(25, 20, 35); doc.text(doc.splitTextToSize(T(g.name), W), m, y); y += 7;
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(90, 80, 110);
  doc.text(T(`${g.people.length} persone: ${g.people.map(p => p.name).join(", ")}`), m, y, {maxWidth: W}); y += 5;
  doc.text(T(`Creato il ${fmtD(g.created)} · aggiornato al ${fmtD(oggi())} · valuta ${g.currency}`), m, y); y += 9;
  doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(25, 20, 35); doc.text(T(`Totale speso: ${fc(tot, g.currency)}`), m, y); y += 4;
  doc.setFontSize(10); doc.setFont("helvetica", "normal");
  titolo("Pagamenti da fare");
  if (pag.length) pag.forEach(x => riga([[`${nome(g, x.da)} paga a ${nome(g, x.a)}`, m, 140], [fc(x.c, g.currency), m + 140, W - 140, "r"]]));
  else riga([["Tutti in pari: nessun pagamento da fare.", m, W]]);
  titolo("Saldi");
  g.people.forEach(p => { const v = b[p.id] || 0; doc.setTextColor(...(v > 0 ? [20, 120, 70] : v < 0 ? [190, 40, 60] : [25, 20, 35]));
    riga([[`${p.name}${v > 0 ? " - deve ricevere" : v < 0 ? " - deve dare" : " - in pari"}`, m, 140], [`${v > 0 ? "+" : ""}${fc(v, g.currency)}`, m + 140, W - 140, "r"]]); });
  doc.setTextColor(25, 20, 35);
  titolo("Spese e rimborsi");
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(90, 80, 110);
  riga([["Data", m, 20], ["Descrizione", m + 22, 72], ["Pagato da", m + 96, 50], ["Importo", m + 148, W - 148, "r"]]);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(25, 20, 35);
  [...g.items].sort((a, b2) => a.date.localeCompare(b2.date)).forEach((e, k) => { const r = calcola(g, e); const d = parse(e.date);
    const data = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
    if (e.type === "rimborso") riga([[data, m, 20], [`Rimborso a ${nome(g, e.to)}${e.note ? " (" + e.note + ")" : ""}`, m + 22, 72], [nome(g, e.from), m + 96, 50], [fc(r.tot, g.currency), m + 148, W - 148, "r"]], {fondo: [255, 246, 222]});
    else { const desc = e.desc + (e.currency && e.currency !== g.currency ? ` (${soldi(+e.amount, e.currency)})` : "") + `\nper: ${e.split.parts.length === g.people.length ? "tutti" : e.split.parts.map(p => nome(g, p.pid)).join(", ")}`;
      riga([[data, m, 20], [desc, m + 22, 72], [Object.keys(r.pag).map(k2 => nome(g, k2)).join(", "), m + 96, 50], [fc(r.tot, g.currency), m + 148, W - 148, "r"]], k % 2 ? {} : {fondo: [246, 243, 252]}); } });
  if (!g.items.length) riga([["Nessuna spesa.", m, W]]);
  const np = doc.getNumberOfPages(); for (let i = 1; i <= np; i++){ doc.setPage(i); doc.setFontSize(8); doc.setTextColor(150, 140, 170); doc.text(`Pagina ${i} di ${np}`, 210 - m, 292, {align: "right"}); }
  await condividi(doc.output("blob"), `${nomeFile(g.name)}-${oggi()}.pdf`, "application/pdf");
}

/* ---------- ponte con il resto dell'app ---------- */
return {
  render, pronto,
  dump: () => { if (!D) return null; const c = JSON.parse(JSON.stringify(D)); if (c.meta.sync) c.meta.sync = {...c.meta.sync, t: ""}; return c; },
  backupDone: () => { if (!D) return; D.meta.lastBackup = oggi(); salva(); ridisegna(); },
  restore: o => { const s0 = D && D.meta.sync; D = sistema(JSON.parse(JSON.stringify(o))); if (s0) D.meta.sync = s0; else if (D.meta.sync && !D.meta.sync.t) D.meta.sync = null; ui.g = null; salva(); ridisegna(); },
  sincronizza: () => sincronizza(true),
  rateCambiate: () => { if (!D) return; const a = aggiornaCaricati(), b = generaFisse(); if (a || b){ salva(); ridisegna(); } },
  _leggi: t => leggiCodice(t),
  famiglia: () => D && getG(GID) ? JSON.parse(JSON.stringify(getG(GID).people)) : [],
  gruppi: () => D ? D.groups.filter(g => !g.archived).map(g => ({id: g.id, name: g.name})) : [],
  importa: (src, mappa, togliOrigine, dove) => { // porta le spese di un gruppo di Dividi spese nelle Spese familiari
    const ora = Date.now(); let g = dove ? getG(dove) : null;
    if (!g){ const m = getG(GID); g = {id: uid(), name: src.name, currency: "EUR", created: oggi(), archived: false, shared: true, owner: OWNER, mod: ora, items: [],
      people: (m ? m.people : []).map(p => ({id: p.id, name: p.name, mod: ora}))}; D.groups.push(g); }
    for (const [vecchio, nuovo] of Object.entries(mappa)) if (nuovo === "+"){ const pp = src.people.find(p => p.id === vecchio); const id = uid();
      g.people.push({id, name: pp.name, mod: ora}); mappa[vecchio] = id; }
    Object.values(mappa).forEach(id => { if (!g.people.some(p => p.id === id)){ const m = getG(GID), pp = m && m.people.find(p => p.id === id); if (pp) g.people.push({id, name: pp.name, mod: ora}); } });
    const m = id => mappa[id] || id, cambio = src.currency !== g.currency;
    src.items.forEach(e => { const n = JSON.parse(JSON.stringify(e)); n.id = uid(); n.mod = ora;
      if (n.type === "rimborso"){ n.from = m(n.from); n.to = m(n.to); }
      else { n.payers.forEach(p => p.pid = m(p.pid)); n.split.parts.forEach(p => p.pid = m(p.pid)); if (!n.cat) n.cat = "regali";
        if (!n.currency || n.currency === src.currency){ n.currency = src.currency; } if (cambio && (!n.rate || n.currency === src.currency)) n.rate = n.rate && n.currency !== src.currency ? n.rate : 1; }
      g.items.push(n); });
    g.mod = ora; scegliIo(); ui.g = g.id; salva(); ridisegna(); togliOrigine && togliOrigine(); return true;
  },
  _test: {unisci, ripartisci, calcola, saldi, semplifica, get D(){ return D; }}
};
};
