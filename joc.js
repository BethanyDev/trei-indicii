'use strict';
// Motorul jocului: bresle, roluri, pregătire, scene, momeli, voturi, balanță, Chemare și încheiere.
// Merge la fel pe calculator (serverul local, probele) și în browserul ecranului mare (site-ul de pe internet).
//
// Toată starea e în `this.s`, din date simple: așa se poate salva și relua oricând. Timpul curge dintr-un
// singur loc (`programeaza`): fiecare fază are un sfârșit (`pana`), iar jucătorii de probă au o listă de fapte.
(function () {
const NODE = typeof module === 'object' && !!module.exports;
const { ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, TOANE, NUME_BOTI, NUME_PROPRII } = NODE ? require('./continut') : TREI.continut;
const { CARTI } = NODE ? require('./carti') : TREI.carti;

const CARTE = new Map(CARTI.map(k => [k.id, k]));
const NUME_CULORI = Object.keys(CULORI);
const MAX_JUCATORI = 36;
const MANA = 6; // câte cărți are o breaslă pe telefon

// Cât ține fiecare fază, în milisecunde. Toate se pot scurta (Spațiu) ori lungi (+15 s).
const TIMP = {
  reguli: 36000,
  pregatire: [0, 130000, 112000, 92000], // după câți oameni are breasla: 1, 2, 3 ori mai mulți
  pregatireInceput: 20000, // în plus, prima dată
  anunt: 4500, // cine urcă pe scenă
  scena: 15500,
  viu: 21000, // cine mimează pe viu are 20 de secunde
  momeala: 32000,
  vot: 36000,
  dezvaluire: 2300, // cât ține fiecare momeală la balanță
  balanta: 21000, // cartea adevărată, povestea, balanța și punctele
  clasament: 11000,
  chemare: 26000,
  oferta: 20000,
  schimb: 7000,
};
const AJUTOR = 25000; // în ultimele secunde ale pregătirii, oricine din breaslă poate termina o treabă
const TARZIU = 10000; // la fel la momeală și la Chemare, unde alege unul singur

const TREBURI = ['carte', 'cuvant', 'culoare', 'mima'];
// Cine ce face, după câți sunt în breaslă. De la cinci în sus, cei în plus sunt tot păpușari.
const ROLURI = {
  1: [['carte', 'cuvant', 'culoare', 'mima']],
  2: [['carte', 'culoare'], ['cuvant', 'mima']],
  3: [['carte', 'culoare'], ['cuvant'], ['mima']],
  4: [['carte'], ['cuvant'], ['culoare'], ['mima']],
};

class EroareJoc extends Error {}

// Un emițător de evenimente mic, același pe calculator și în browser.
class Emitator {
  constructor() { this.ascultatori = {}; }
  on(eveniment, f) { (this.ascultatori[eveniment] = this.ascultatori[eveniment] || []).push(f); return this; }
  emit(eveniment, ...date) { for (const f of (this.ascultatori[eveniment] || []).slice()) f(...date); }
}

const webcrypto = globalThis.crypto && globalThis.crypto.getRandomValues ? globalThis.crypto : require('crypto').webcrypto;
const hex = octeti => Array.from(octeti, x => x.toString(16).padStart(2, '0')).join('');
const codNou = n => hex(webcrypto.getRandomValues(new Uint8Array(n)));
// Compară tokenurile în timp constant, ca să nu poată fi ghicite literă cu literă.
function egaleSigur(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

const suma = a => a.reduce((x, y) => x + y, 0);
const faraSemne = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cos = (a, b) => {
  let s = 0, x = 0, y = 0;
  for (const k in a) { s += a[k] * (b[k] || 0); x += a[k] * a[k]; }
  for (const k in b) y += b[k] * b[k];
  return x && y ? s / Math.sqrt(x * y) : 0;
};
function permutari(n) {
  if (n <= 1) return [[0]].slice(0, Math.max(1, n));
  const r = [];
  for (const p of permutari(n - 1)) for (let i = 0; i <= p.length; i++) r.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return r;
}

const CEAS = { acum: () => Date.now(), peste: (ms, f) => setTimeout(f, ms), anuleaza: t => clearTimeout(t) };

class Joc extends Emitator {
  constructor({ istoric = null, ceas = CEAS, aleator = Math.random, viteza = 1 } = {}) {
    super();
    this.istoric = istoric;
    this.ceas = ceas;
    this.rnd = aleator;
    this.viteza = viteza; // pentru probe: 10 = de zece ori mai repede
    this.legaturi = new Map(); // id jucător → câte telefoane legate (nu se salvează)
    this.timer = null;
    this.s = {
      versiune: 1, faza: 'tabara', nr: 1, la: ceas.acum(), pana: null, pauza: null,
      jucatori: [], cate: 0, ture: 2, tureAlese: 0, incalzire: true, jocuri: 0, // la „cate” și „tureAlese”, 0 = cât trebuie
      tura: 0, ordine: [], pas: 0, echipe: [], pachet: [], arse: [],
      masa: null, rezultat: null, chemare: null, titluri: null, toane: [], cuvinte: [], boti: [], fapte: { momeli: [], scene: [] },
    };
  }

  // ——— unelte ———
  acum() { return this.s.pauza || this.ceas.acum(); }
  ms(x) { return Math.max(1, Math.round(x / this.viteza)); }
  unul(a) { return a[Math.floor(this.rnd() * a.length)]; }
  amesteca(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  clopot() { return Math.sqrt(-2 * Math.log(1 - this.rnd())) * Math.cos(2 * Math.PI * this.rnd()); }
  schimbare() { this.emit('schimbare'); }

  // Un singur ceas: se trezește la următorul lucru de făcut (fapta unui jucător de probă ori sfârșitul fazei).
  programeaza() {
    if (this.timer !== null) this.ceas.anuleaza(this.timer);
    this.timer = null;
    if (this.s.pauza) return;
    const urm = Math.min(this.s.pana || Infinity, ...this.s.boti.map(b => b.la));
    if (urm === Infinity) return;
    this.timer = this.ceas.peste(Math.max(0, urm - this.ceas.acum()), () => { this.timer = null; this.bate(); });
  }
  bate() {
    if (this.s.pauza) return;
    const t = this.ceas.acum();
    const nr = this.s.nr;
    const deFacut = this.s.boti.filter(b => b.la <= t).sort((a, b) => a.la - b.la);
    this.s.boti = this.s.boti.filter(b => b.la > t);
    for (const b of deFacut) {
      if (this.s.nr !== nr) break;
      try { this.faBot(b); } catch (e) { if (!(e instanceof EroareJoc)) throw e; }
    }
    if (this.s.nr === nr && this.s.pana && this.s.pana <= t) this.incheieFaza();
    this.programeaza();
    this.schimbare();
  }
  opreste() { if (this.timer !== null) this.ceas.anuleaza(this.timer); this.timer = null; }

  trece(faza, durata) {
    const s = this.s;
    s.faza = faza;
    s.nr++;
    s.la = this.acum();
    s.pana = durata ? s.la + this.ms(durata) : null;
    s.boti = [];
  }
  scurteaza(ms) {
    const t = this.acum() + this.ms(ms);
    if (this.s.pana && this.s.pana > t) this.s.pana = t;
  }

  // ——— jucătorii ———
  jucator(id) { return this.s.jucatori.find(p => p.id === id) || null; }
  prezent(p) { return !!p && (p.bot || (this.legaturi.get(p.id) || 0) > 0); }
  gazda() { return this.s.jucatori.find(p => !p.bot && this.prezent(p)) || null; }
  inTabara() { return this.s.faza === 'tabara'; }

  adaugaJucator({ nume, animal, bot = false }) {
    nume = String(nume || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
    if (!nume) throw new EroareJoc('Scrie-ți numele.');
    if (this.s.jucatori.length >= MAX_JUCATORI) throw new EroareJoc('Tabăra e plină.');
    const mic = faraSemne(nume);
    if (this.s.jucatori.some(p => faraSemne(p.nume) === mic)) throw new EroareJoc('Numele e deja luat. Adaugă și inițiala.');
    const luate = this.s.jucatori.map(p => p.animal);
    const a = ANIMALE.find(x => x.id === animal) || this.unul(ANIMALE.filter(x => !luate.includes(x.id)).concat(luate.length >= ANIMALE.length ? ANIMALE : []));
    const p = {
      id: codNou(6), token: codNou(18), nume, animal: a.id, bot, breasla: null, ales: false, echipa: null, salut: null, plecat: bot ? null : this.ceas.acum(),
      roluri: { carte: 0, cuvant: 0, culoare: 0, mima: 0 }, gasite: 0, voturi: 0,
    };
    this.s.jucatori.push(p);
    if (this.inTabara()) this.aseaza(); else this.primeste(p);
    this.schimbare();
    return p;
  }

  adaugaBoti(cati = 4) {
    for (let i = 0; i < cati; i++) {
      const luate = new Set(this.s.jucatori.map(p => faraSemne(p.nume)));
      const liber = NUME_BOTI.find(n => !luate.has(faraSemne(n)));
      if (!liber || this.s.jucatori.length >= MAX_JUCATORI) break;
      this.adaugaJucator({ nume: liber, bot: true });
    }
  }

  scoateJucator(id) {
    if (!this.inTabara() && this.s.faza !== 'final') throw new EroareJoc('Pe cineva îl poți scoate doar înainte de joc.');
    this.s.jucatori = this.s.jucatori.filter(p => p.id !== id);
    this.legaturi.delete(id);
    if (this.inTabara()) this.aseaza();
  }

  autentifica(id, token) {
    const p = this.jucator(id);
    return p && !p.bot && egaleSigur(token, p.token) ? p : null;
  }
  conectat(id) {
    const p = this.jucator(id);
    if (!p) return;
    this.legaturi.set(id, (this.legaturi.get(id) || 0) + 1);
    p.plecat = null;
    if (!this.inTabara() && p.echipa === null) this.primeste(p);
    this.schimbare();
  }
  deconectat(id) {
    const p = this.jucator(id);
    if (!p) return;
    this.legaturi.set(id, Math.max(0, (this.legaturi.get(id) || 0) - 1));
    if (!this.legaturi.get(id)) p.plecat = this.ceas.acum();
    this.schimbare();
  }

  // Cine vine după ce a început jocul intră în echipa cea mai mică.
  primeste(p) {
    const e = this.s.echipe.slice().sort((a, b) => a.membri.length - b.membri.length)[0];
    if (!e) return;
    e.membri.push(p.id);
    p.echipa = e.nr;
  }

  // ——— tabăra: câte bresle și cine unde ———
  cateBresle() { // 0 = fiecare singur
    const n = this.s.jucatori.length;
    const c = this.s.cate;
    if (c === 1) return n <= 7 ? 0 : 4;
    if (c >= 3) return n >= 2 * c - 1 || n > 7 ? c : 0;
    return n <= 7 ? 0 : n <= 17 ? 4 : n <= 22 ? 5 : 6;
  }
  // Când joacă fiecare singur, sunt atâtea scene câți oameni: de la șase în sus, o tură ajunge.
  cateTure() { return this.s.tureAlese || (!this.cateBresle() && this.s.jucatori.length > 5 ? 1 : 2); }
  aseaza() {
    const n = this.cateBresle();
    const js = this.s.jucatori;
    if (!n) { for (const p of js) p.breasla = null; return; }
    const cati = b => js.filter(p => p.breasla === b).length;
    const dupaMarime = () => Array.from({ length: n }, (_, b) => b).sort((a, b) => cati(a) - cati(b) || a - b);
    for (const p of js) if (p.breasla === null || p.breasla >= n) { p.breasla = null; p.ales = false; }
    for (const p of js) if (p.breasla === null) p.breasla = dupaMarime()[0];
    for (let pas = 0; pas < 60; pas++) {
      const o = dupaMarime();
      const mica = o[0], mare = o[n - 1];
      if (cati(mare) - cati(mica) < 2) break;
      const dinMare = js.filter(p => p.breasla === mare);
      const muta = dinMare.filter(p => p.bot).pop() || dinMare.filter(p => !p.ales).pop();
      if (!muta) break;
      muta.breasla = mica;
    }
  }
  muta(p, b) {
    const n = this.cateBresle();
    b = Number(b);
    if (!this.inTabara() || !n) throw new EroareJoc('Acum nu se poate schimba breasla.');
    if (!(Number.isInteger(b) && b >= 0 && b < n) || b === p.breasla) return;
    const acolo = this.s.jucatori.filter(x => x.breasla === b);
    if (acolo.length >= Math.ceil(this.s.jucatori.length / n)) {
      const pleaca = acolo.filter(x => x.bot).pop() || acolo.filter(x => !x.ales).pop();
      if (!pleaca) throw new EroareJoc(`${BRESLE[b].nume} sunt deja destui. Roagă pe cineva de acolo să facă schimb cu tine.`);
      pleaca.breasla = p.breasla;
    }
    p.breasla = b;
    p.ales = true;
    this.aseaza();
  }

  // ——— comenzile gazdei: de pe ecranul mare ori de pe telefonul ei ———
  comanda(nume, d) {
    d = d || {};
    const s = this.s;
    switch (nume) {
      case 'porneste': this.porneste(); break;
      case 'continua': if (this.inTabara()) this.porneste(); else { if (s.pauza) this.pauza(); this.incheieFaza(); } break;
      case 'pauza': this.pauza(); break;
      case 'timp': if (s.pana) s.pana += this.ms(15000); break;
      case 'boti': if (this.inTabara()) this.adaugaBoti(Math.max(1, Math.min(8, Number(d.cati) || 4))); break;
      case 'faraboti': if (this.inTabara()) { s.jucatori = s.jucatori.filter(p => !p.bot); this.aseaza(); } break;
      case 'cate': if (this.inTabara()) { s.cate = [0, 1, 3, 4, 5, 6].includes(Number(d.n)) ? Number(d.n) : 0; for (const p of s.jucatori) p.ales = false; this.aseaza(); } break;
      case 'ture': if (this.inTabara()) s.tureAlese = Number(d.n) === 1 ? 1 : 2; break;
      case 'incalzire': if (this.inTabara()) s.incalzire = !!d.da; break;
      case 'scoate': this.scoateJucator(String(d.id || '')); break;
      case 'nou': this.inapoiInTabara(); break;
      default: return;
    }
    this.programeaza();
    this.schimbare();
  }
  pauza() {
    const s = this.s;
    if (this.inTabara() || s.faza === 'final') return;
    if (!s.pauza) { s.pauza = this.ceas.acum(); this.opreste(); return; }
    const d = this.ceas.acum() - s.pauza;
    s.pauza = null;
    this.mutaTimpul(d);
  }
  mutaTimpul(d) {
    const s = this.s;
    s.la += d;
    if (s.pana) s.pana += d;
    for (const b of s.boti) b.la += d;
  }
  inapoiInTabara() {
    const s = this.s;
    this.opreste();
    s.pauza = null;
    this.trece('tabara', 0);
    Object.assign(s, { tura: 0, ordine: [], pas: 0, echipe: [], masa: null, rezultat: null, chemare: null, titluri: null, pachet: [], arse: [] });
    for (const p of s.jucatori) Object.assign(p, { echipa: null, gasite: 0, voturi: 0, ales: false });
    this.aseaza();
  }

  // ——— începutul ———
  porneste() {
    const s = this.s;
    if (!this.inTabara()) throw new EroareJoc('Jocul a început deja.');
    // Cine a plecat de mai mult de două minute nu e pus în echipe; dacă revine, intră în cea mai mică.
    const aici = s.jucatori.filter(p => this.prezent(p) || (p.plecat && this.ceas.acum() - p.plecat < 120000));
    if (aici.length < 3) throw new EroareJoc('E nevoie de cel puțin trei jucători. Pentru o probă, adaugă jucători de probă.');
    const n = this.cateBresle();
    const echipa = (nr, breasla, nume, culoare, membri) => ({
      nr, breasla, nume, culoare, membri: membri.map(p => p.id), puncte: 0, gasite: 0, mana: [], sarcini: null, scena: null, sugestii: {}, randMomeala: 0, randDublu: 0, toana: null,
    });
    const grupe = n ? BRESLE.slice(0, n).map((b, i) => ({ b: i, nume: b.nume, culoare: b.culoare, oameni: aici.filter(p => p.breasla === i) })).filter(g => g.oameni.length)
      : aici.map((p, i) => ({ b: null, nume: p.nume, culoare: CULORI_SINGUR[i % CULORI_SINGUR.length], oameni: [p] }));
    if (grupe.length < 3) throw new EroareJoc('E nevoie de cel puțin trei bresle cu oameni în ele.');
    s.echipe = grupe.map((g, i) => echipa(i, g.b, g.nume, g.culoare, g.oameni));
    for (const p of s.jucatori) Object.assign(p, { echipa: null, gasite: 0, voturi: 0 });
    for (const e of s.echipe) for (const id of e.membri) this.jucator(id).echipa = e.nr;
    s.ture = this.cateTure();
    s.tura = 0;
    s.titluri = null;
    s.fapte = { momeli: [], scene: [] }; // pentru titlurile de la sfârșit
    s.cuvinte = []; // ce s-a spus în jocul acesta: jocul nu dă de două ori același cuvânt
    s.jocuri++;
    this.pachetNou();
    for (const e of s.echipe) this.umple(e);
    this.trece('reguli', TIMP.reguli);
    this.programeaza();
  }

  // Cărțile nefolosite de mult vin primele, ca aceleași oameni să nu le vadă de două ori.
  pachetNou() {
    const cand = id => (this.istoric ? Math.floor(this.istoric.ultima('carte:' + id) / 3600000) : 0);
    const amestecate = this.amesteca([...CARTE.keys()]);
    this.s.pachet = amestecate.map(id => [cand(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    this.s.arse = [];
  }
  trage() {
    const s = this.s;
    if (!s.pachet.length) { s.pachet = this.amesteca(s.arse.splice(0, Math.max(6, Math.ceil(s.arse.length / 2)))); }
    return s.pachet.shift();
  }
  umple(e) {
    while (e.mana.length < MANA) { const k = this.trage(); if (!k) break; e.mana.push(k); }
  }

  // ——— trecerea de la o fază la alta ———
  incheieFaza() {
    const s = this.s;
    switch (s.faza) {
      case 'reguli': if (s.incalzire) this.incepeIncalzirea(); else this.incepeTura(1); break;
      case 'pregatire': this.completeaza(); this.incepeScena(0); break;
      case 'scena': if (s.masa.casa) this.incepeVotul(); else this.incepeMomeala(); break;
      case 'momeala': this.completeazaMomelile(); this.incepeVotul(); break;
      case 'vot': this.incepeBalanta(); break;
      case 'balanta': this.dupaBalanta(); break;
      case 'clasament': if (s.tura < s.ture) { if (this.poateChema()) this.incepeChemarea(); else this.incepeTura(s.tura + 1); } else this.incheie(); break;
      case 'chemare': this.pasChemare(); break;
      default: return;
    }
    this.programeaza();
  }

  // ——— încălzirea: indiciile le dă jocul, iar punctele nu se pun ———
  incepeIncalzirea() {
    const s = this.s;
    const carti = [this.trage()];
    const k = CARTE.get(carti[0]);
    const cuvant = this.cuvantPentru(k, null);
    s.cuvinte.push(cuvant);
    const ind = { cuvant, culori: [this.unul(k.culori)], mime: [{ mima: k.mima }] };
    // Patru momeli care se potrivesc cât de cât, din douăsprezece trase la întâmplare.
    const trase = Array.from({ length: 12 }, () => this.trage()).filter(Boolean);
    const bune = trase.map(id => [this.potrivire(CARTE.get(id), ind) + this.clopot() * 0.4, id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    carti.push(...bune.slice(0, 4));
    s.pachet.push(...this.amesteca(bune.slice(4)));
    s.masa = { casa: true, echipa: null, indicii: ind, toana: null, carti: carti.map((id, i) => ({ carte: id, echipa: null, real: i === 0 })), momeli: {}, voturi: {}, dublu: {}, aplauze: {} };
    this.trece('scena', TIMP.anunt + TIMP.scena);
  }

  // ——— pregătirea ———
  incepeTura(t) {
    const s = this.s;
    s.tura = t;
    s.masa = null;
    s.rezultat = null;
    if (t === 1) s.ordine = this.amesteca(s.echipe.map(e => e.nr));
    else s.ordine = this.clasament().reverse().map(e => e.nr);
    for (const e of s.echipe) {
      this.umple(e);
      e.scena = { carte: null, cuvant: null, culori: null, mime: {} };
      e.sugestii = {};
      e.toana = t > 1 ? this.toanaNoua() : null;
      e.sarcini = this.imparteRolurile(e);
    }
    const mica = Math.min(...s.echipe.map(e => e.membri.length));
    this.trece('pregatire', TIMP.pregatire[Math.min(3, mica)] + (t === 1 ? TIMP.pregatireInceput : 0));
    for (const e of s.echipe) this.botiPregatire(e);
    this.trezeste(AJUTOR);
  }
  // Telefoanele află că, aproape de sfârșit, poate ajuta oricine.
  trezeste(inainte) { this.s.boti.push({ la: this.s.pana - this.ms(inainte) + 30, id: null, ce: 'trezeste' }); }

  toanaNoua() {
    const s = this.s;
    if (!s.toane.length) s.toane = this.amesteca(TOANE.map(t => t.id));
    const id = s.toane.shift();
    const t = TOANE.find(x => x.id === id);
    return t.litera ? { id: t.id, litera: this.unul('ACDFGLMPRSTV'.split('')) } : { id: t.id };
  }
  toana(e) { return e && e.toana ? TOANE.find(t => t.id === e.toana.id) : null; }

  // Fiecare primește rolul pe care l-a avut cel mai rar; cei fără telefon legat primesc ce rămâne.
  imparteRolurile(e) {
    const oameni = this.amesteca(e.membri.map(id => this.jucator(id)));
    const n = oameni.length;
    const roluri = ROLURI[Math.min(4, n)].concat(Array.from({ length: Math.max(0, n - 4) }, () => ['mima']));
    const cost = (p, r) => suma(r.map(t => p.roluri[t] * 2 + (this.prezent(p) ? 0 : 50))) + this.rnd() * 0.5;
    let ales = null, min = Infinity;
    for (const perm of permutari(Math.min(6, n))) {
      const c = suma(perm.map((k, i) => (oameni[k] ? cost(oameni[k], roluri[i]) : 0)));
      if (c < min) { min = c; ales = perm; }
    }
    const sarcini = { carte: [], cuvant: [], culoare: [], mima: [] };
    ales.forEach((k, i) => { for (const t of roluri[i]) sarcini[t].push(oameni[k].id); });
    return sarcini;
  }
  roluri(e, id) { return TREBURI.filter(t => e.sarcini[t].includes(id)); }
  gata(e, treaba, id) {
    if (!e.scena) return false;
    if (treaba === 'carte') return !!e.scena.carte;
    if (treaba === 'cuvant') return !!e.scena.cuvant;
    if (treaba === 'culoare') return !!e.scena.culori;
    return id ? !!e.scena.mime[id] : e.sarcini.mima.every(x => e.scena.mime[x]);
  }
  pregatita(e) { return TREBURI.every(t => this.gata(e, t)); }

  // O treabă o face cine o are; altcineva din breaslă doar dacă acela lipsește, e jucător de probă ori nu mai e timp.
  areVoie(e, treaba, id) {
    const cine = e.sarcini[treaba];
    if (cine.includes(id)) return true;
    if (this.s.pana && this.s.pana - this.acum() < this.ms(AJUTOR)) return true;
    return cine.some(x => !this.gata(e, treaba, x) && !this.prezent(this.jucator(x)));
  }

  completeaza() {
    const s = this.s;
    for (const e of s.echipe) {
      const sc = e.scena;
      if (!sc.carte) this.punCarte(e, this.ceaMaiPropusa(e) || this.unul(e.mana));
      const k = CARTE.get(sc.carte);
      if (!sc.cuvant) s.cuvinte.push(sc.cuvant = this.cuvantPentru(k, e));
      if (!sc.culori) sc.culori = this.culoriPentru(k, e);
      if (!Object.keys(sc.mime).length) sc.mime[e.sarcini.mima[0]] = { mima: k.mima };
      for (const t of TREBURI) for (const id of e.sarcini[t]) { const p = this.jucator(id); if (p) p.roluri[t]++; }
      this.umple(e);
    }
  }
  punCarte(e, id) {
    e.scena.carte = id;
    e.mana = e.mana.filter(x => x !== id);
    e.sugestii = {};
  }
  ceaMaiPropusa(e) {
    const nr = {};
    for (const id of Object.values(e.sugestii)) if (e.mana.includes(id)) nr[id] = (nr[id] || 0) + 1;
    return Object.keys(nr).sort((a, b) => nr[b] - nr[a])[0] || null;
  }
  verificaPregatirea() {
    if (this.s.echipe.every(e => this.pregatita(e))) this.scurteaza(2500);
  }

  // ——— scena, momeala, votul ———
  incepeScena(pas) {
    const s = this.s;
    s.pas = pas;
    s.rezultat = null;
    const e = s.echipe[s.ordine[pas]];
    for (const x of s.echipe) { this.umple(x); x.sugestii = {}; }
    const mime = Object.entries(e.scena.mime).map(([id, m]) => ({ ...m, de: id }));
    s.masa = {
      casa: false, echipa: e.nr, indicii: { cuvant: e.scena.cuvant, culori: e.scena.culori, mime }, toana: e.toana,
      carti: [{ carte: e.scena.carte, echipa: e.nr, real: true }], momeli: {}, alege: {}, voturi: {}, dublu: {}, aplauze: {},
    };
    for (const x of s.echipe) if (x !== e) { s.masa.momeli[x.nr] = []; s.masa.alege[x.nr] = this.randul(x); }
    const viu = mime.some(m => m.viu);
    this.trece('scena', TIMP.anunt + (viu ? TIMP.viu : TIMP.scena));
  }
  cateMomeli() { return this.s.echipe.length === 3 ? 2 : 1; }
  // Cine alege momeala: pe rând, dintre cei prezenți.
  randul(e) {
    const aici = e.membri.filter(id => this.prezent(this.jucator(id)));
    const lista = aici.length ? aici : e.membri;
    return lista[e.randMomeala++ % lista.length];
  }

  incepeMomeala() {
    this.trece('momeala', TIMP.momeala * (this.cateMomeli() > 1 ? 1.35 : 1));
    for (const nr of Object.keys(this.s.masa.momeli)) this.botiMomeala(this.s.echipe[nr]);
    this.trezeste(TARZIU);
  }
  // Alege cel căruia îi vine rândul; altcineva, doar dacă acela lipsește, e jucător de probă ori e pe terminate.
  poateAlege(id, cine) {
    const c = this.jucator(cine);
    return id === cine || !c || c.bot || !this.prezent(c) || this.s.pana - this.acum() < this.ms(TARZIU);
  }
  punMomeala(e, carte) {
    const m = this.s.masa;
    e.mana = e.mana.filter(x => x !== carte);
    m.momeli[e.nr].push(carte);
    e.sugestii = {};
    if (Object.values(m.momeli).every(x => x.length >= this.cateMomeli())) this.scurteaza(1400);
  }
  completeazaMomelile() {
    const m = this.s.masa;
    for (const nr of Object.keys(m.momeli)) {
      const e = this.s.echipe[nr];
      while (m.momeli[nr].length < this.cateMomeli()) this.punMomeala(e, this.ceaMaiPropusa(e) || this.momealaBuna(e));
    }
  }

  incepeVotul() {
    const s = this.s;
    const m = s.masa;
    if (!m.casa) {
      m.carti = [m.carti[0]];
      for (const [nr, l] of Object.entries(m.momeli)) for (const carte of l) m.carti.push({ carte, echipa: Number(nr), real: false, de: m.alege[nr] });
    }
    m.carti = this.amesteca(m.carti);
    m.voturi = {};
    m.dublu = {};
    if (!m.casa) {
      // Echipele cu mai puțini oameni au, pe rând, câte un vot dublu.
      const aici = e => e.membri.filter(id => this.prezent(this.jucator(id)));
      const votanti = s.echipe.filter(e => e.nr !== m.echipa);
      const max = Math.max(...s.echipe.map(e => aici(e).length));
      for (const e of votanti) {
        const l = aici(e);
        for (let i = 0; i < Math.min(l.length, max - l.length); i++) m.dublu[l[e.randDublu++ % l.length]] = true;
      }
    }
    this.trece('vot', TIMP.vot);
    for (const p of this.votanti()) if (p.bot) this.s.boti.push({ la: s.la + this.ms(3500 + this.rnd() * 15000), id: p.id, ce: 'vot' });
    if (this.istoric) for (const x of m.carti) this.istoric.noteaza('carte:' + x.carte);
  }
  votanti() {
    const m = this.s.masa;
    return this.s.jucatori.filter(p => p.echipa !== null && (m.casa || p.echipa !== m.echipa));
  }

  // ——— balanța ———
  incepeBalanta() {
    const s = this.s;
    const m = s.masa;
    const real = m.carti.findIndex(x => x.real);
    const mult = m.casa ? 0 : s.tura > 1 ? 2 : 1;
    const voturi = Object.entries(m.voturi).map(([p, la]) => ({ p, la, g: m.dublu[p] ? 2 : 1 }));
    const gasit = suma(voturi.filter(v => v.la === real).map(v => v.g));
    const total = suma(voturi.map(v => v.g));
    const plus = s.echipe.map(e => {
      const scena = !m.casa && e.nr === m.echipa ? 2 * Math.min(gasit, total - gasit) * mult : 0;
      const ai = v => this.jucator(v.p) && this.jucator(v.p).echipa === e.nr;
      const gasite = suma(voturi.filter(v => v.la === real && ai(v)).map(v => v.g)) * mult;
      const pacalit = m.casa || e.nr === m.echipa ? 0 : suma(voturi.filter(v => m.carti[v.la].echipa === e.nr).map(v => v.g)) * mult;
      return { scena, gasite, pacalit, tot: scena + gasite + pacalit };
    });
    const inainte = s.echipe.map(e => e.puncte);
    if (!m.casa) {
      for (const e of s.echipe) { e.puncte += plus[e.nr].tot; if (mult) e.gasite += plus[e.nr].gasite / mult; }
      for (const v of voturi) { const p = this.jucator(v.p); if (p) { p.voturi++; if (v.la === real) p.gasite++; } }
      m.carti.forEach((x, k) => { if (!x.real) s.fapte.momeli.push({ carte: x.carte, echipa: x.echipa, de: x.de, cati: voturi.filter(v => v.la === k).length }); });
      s.fapte.scene.push({ echipa: m.echipa, carte: m.carti[real].carte, gasit, total, cuvant: m.indicii.cuvant, mime: m.indicii.mime.map(x => x.de), aplauze: 0, public: this.votanti().length });
    }
    s.rezultat = { real, voturi, gasit, total, plus, inainte, mult };
    this.trece('balanta', TIMP.dezvaluire * (m.carti.length - 1) + TIMP.balanta);
    if (!m.casa) for (const p of this.votanti()) if (p.bot && this.rnd() < 0.7) this.s.boti.push({ la: s.la + this.ms(TIMP.dezvaluire * (m.carti.length - 1) + 3000 + this.rnd() * 8000), id: p.id, ce: 'aplauze' });
  }
  dupaBalanta() {
    const s = this.s;
    if (s.masa.casa) { s.arse.push(...s.masa.carti.map(x => x.carte)); this.incepeTura(1); return; }
    s.arse.push(...s.masa.carti.map(x => x.carte));
    if (s.pas + 1 < s.ordine.length) { this.incepeScena(s.pas + 1); return; }
    this.trece('clasament', TIMP.clasament);
  }
  clasament() { return this.s.echipe.slice().sort((a, b) => b.puncte - a.puncte || b.gasite - a.gasite || a.nr - b.nr); }

  // ——— Chemarea: ultima breaslă cheamă un om de la alta, iar în locul lui pleacă cine se oferă ———
  poateChema() {
    const s = this.s;
    return s.echipe[0].breasla !== null && s.echipe.every(e => e.membri.length > 1) && this.prezentIn(this.clasament().pop());
  }
  prezentIn(e) { return e.membri.some(id => this.prezent(this.jucator(id))); }
  incepeChemarea() {
    const e = this.clasament().pop();
    e.sugestii = {};
    this.s.chemare = { pas: 'alege', echipa: e.nr, cine: this.randul(e), chemat: null, la: null, pleaca: null };
    this.trece('chemare', TIMP.chemare);
    const cine = this.jucator(this.s.chemare.cine);
    if (cine.bot) this.s.boti.push({ la: this.s.la + this.ms(4000 + this.rnd() * 5000), id: cine.id, ce: 'cheama' });
    this.trezeste(TARZIU);
  }
  cheama(id) {
    const c = this.s.chemare;
    const p = this.jucator(id);
    if (!p || p.echipa === null || p.echipa === c.echipa) throw new EroareJoc('Alege pe cineva din altă breaslă.');
    c.chemat = p.id;
    c.la = p.echipa;
    c.pas = 'oferta';
    this.s.echipe[c.echipa].sugestii = {};
    this.trece('chemare', TIMP.oferta);
    const boti = this.s.echipe[c.echipa].membri.map(x => this.jucator(x)).filter(x => x.bot);
    if (boti.length) this.s.boti.push({ la: this.s.la + this.ms(9000 + this.rnd() * 5000), id: this.unul(boti).id, ce: 'merg' });
  }
  pasChemare() {
    const c = this.s.chemare;
    if (c.pas === 'alege') {
      const nr = {};
      for (const id of Object.values(this.s.echipe[c.echipa].sugestii)) nr[id] = (nr[id] || 0) + 1;
      const ales = Object.keys(nr).sort((a, b) => nr[b] - nr[a])[0];
      if (ales && this.jucator(ales)) { this.cheama(ales); return; }
      c.pas = 'gata';
      this.trece('chemare', TIMP.schimb * 0.6);
    } else if (c.pas === 'oferta') {
      c.pas = 'gata';
      this.trece('chemare', TIMP.schimb * 0.7);
    } else {
      this.s.chemare = null;
      this.incepeTura(this.s.tura + 1);
    }
  }
  pleaca(p) {
    const s = this.s;
    const c = s.chemare;
    const chemat = this.jucator(c.chemat);
    const acasa = s.echipe[c.echipa], acolo = s.echipe[c.la];
    acasa.membri = acasa.membri.map(id => (id === p.id ? chemat.id : id));
    acolo.membri = acolo.membri.map(id => (id === chemat.id ? p.id : id));
    p.echipa = c.la;
    chemat.echipa = c.echipa;
    c.pleaca = p.id;
    c.pas = 'gata';
    this.trece('chemare', TIMP.schimb);
  }

  // ——— încheierea ———
  incheie() {
    const s = this.s;
    const t = {};
    const ochi = s.jucatori.filter(p => p.voturi).sort((a, b) => b.gasite - a.gasite || a.voturi - b.voturi)[0];
    if (ochi && ochi.gasite) t.ochi = { p: ochi.id, gasite: ochi.gasite, din: ochi.voturi };
    const vulpe = s.fapte.momeli.slice().sort((a, b) => b.cati - a.cati)[0];
    if (vulpe && vulpe.cati) t.vulpe = { p: vulpe.de, echipa: vulpe.echipa, carte: vulpe.carte, cati: vulpe.cati };
    const scene = s.fapte.scene;
    const joc = scene.filter(x => x.aplauze).sort((a, b) => b.aplauze / b.public - a.aplauze / a.public)[0];
    if (joc) t.marioneta = { p: joc.mime, echipa: joc.echipa, aplauze: joc.aplauze };
    const drept = scene.filter(x => x.total && x.gasit && x.gasit < x.total).sort((a, b) => Math.abs(a.gasit / a.total - 0.5) - Math.abs(b.gasit / b.total - 0.5))[0];
    if (drept) t.cumpana = { echipa: drept.echipa, cuvant: drept.cuvant, gasit: drept.gasit, total: drept.total };
    s.titluri = t;
    s.masa = null;
    s.rezultat = null;
    this.trece('final', 0);
  }

  // ——— ce poate face un telefon ———
  actiune(id, tip, d) {
    const p = this.jucator(id);
    if (!p) throw new EroareJoc('Nu te mai recunosc. Reîncarcă pagina.');
    d = d && typeof d === 'object' ? d : {};
    if (!Object.prototype.hasOwnProperty.call(ACTIUNI, tip)) throw new EroareJoc('Nu știu ce vrei să faci.');
    if (tip !== 'gazda' && d.nr !== undefined && d.nr !== this.s.nr) throw new EroareJoc('Prea târziu: jocul a mers mai departe.');
    const r = ACTIUNI[tip].call(this, p, d) || {};
    this.programeaza();
    this.schimbare();
    return r;
  }
  echipaLui(p) {
    const e = p.echipa === null ? null : this.s.echipe[p.echipa];
    if (!e) throw new EroareJoc('Intri în joc de la runda următoare.');
    return e;
  }
  inFaza(...f) { if (!f.includes(this.s.faza)) throw new EroareJoc('Prea târziu: jocul a mers mai departe.'); }

  curataCuvant(text, e) {
    let t = String(text || '').normalize('NFC').replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț')
      .replace(/[\u0000-\u001f\u007f.!?,;:„”"“…()]/g, '').trim();
    if (!t) throw new EroareJoc('Scrie un cuvânt.');
    if (/\s/.test(t)) throw new EroareJoc('Un singur cuvânt, fără spații.');
    if (!/^\p{L}[\p{L}'’-]*$/u.test(t)) throw new EroareJoc('Cuvântul are doar litere.');
    if (t.length > 16) throw new EroareJoc('Cuvântul e prea lung: cel mult 16 litere.');
    if (NUME_PROPRII.includes(faraSemne(t))) throw new EroareJoc('Fără nume proprii: nu toți știu povestea.');
    const toana = this.toana(e);
    if (toana && toana.maxLitere && t.length > toana.maxLitere) throw new EroareJoc('Toana regelui: cel mult trei litere.');
    if (toana && toana.litera && faraSemne(t)[0] !== faraSemne(e.toana.litera)) throw new EroareJoc(`Toana regelui: cuvântul începe cu ${e.toana.litera}.`);
    t = t.toLocaleLowerCase('ro');
    return t[0].toLocaleUpperCase('ro') + t.slice(1);
  }

  // ——— jucătorii de probă (și jocul însuși, când cineva nu apucă) ———
  // Cât de bine se potrivește o carte cu indiciile. Cuvintele scrise de oameni nu le înțelege, așa că se uită la
  // culoare, la mimă și, dacă poate, la cum e descrisă cartea.
  potrivire(k, ind) {
    const m = CUVINTE[ind.cuvant];
    let p = m ? 2.6 * cos(m, k.m) : 0;
    if (!m && ind.cuvant.length > 3 && faraSemne(k.alt + ' ' + k.titlu + ' ' + k.poveste).includes(faraSemne(ind.cuvant).slice(0, 5))) p += 1.6;
    if (ind.culori.some(c => k.culori.includes(c))) p += 0.8;
    if (ind.mime.some(x => x.mima && x.mima === k.mima)) p += 0.5;
    return p;
  }
  cuvantPentru(k, e) {
    const t = this.toana(e);
    const noi = l => { const r = l.filter(c => !this.s.cuvinte.includes(c)); return r.length ? r : l; };
    if (t && t.ex) return this.unul(noi(t.ex));
    let toate = noi(Object.keys(CUVINTE));
    if (t && t.litera) {
      const cu = toate.filter(c => faraSemne(c)[0] === faraSemne(e.toana.litera));
      if (cu.length) toate = cu;
    }
    const s = toate.map(c => [c, cos(CUVINTE[c], k.m)]).sort((a, b) => b[1] - a[1]);
    if (t && t.id === 'opus') return s[s.length - 1 - Math.floor(this.rnd() * Math.min(8, s.length))][0];
    const bune = s.filter(x => x[1] > 0.42 && x[1] < 0.86).slice(0, 8);
    return (bune.length ? this.unul(bune) : s[0])[0];
  }
  culoriPentru(k, e) {
    const t = this.toana(e);
    if (t && t.straina) return [this.unul(NUME_CULORI.filter(c => !k.culori.includes(c)))];
    return this.amesteca(k.culori).slice(0, t && t.culori ? t.culori : 1);
  }
  momealaBuna(e) {
    const ind = this.s.masa.indicii;
    return e.mana.map(id => [this.potrivire(CARTE.get(id), ind) + this.clopot() * 0.45, id]).sort((a, b) => b[0] - a[0])[0][1];
  }

  bot(e, treaba, dupaMin, dupaMax, extra) {
    for (const id of e.sarcini[treaba]) {
      if (this.jucator(id).bot) this.s.boti.push({ la: this.acum() + this.ms(dupaMin + this.rnd() * (dupaMax - dupaMin)), id, ce: treaba, ...extra });
    }
  }
  botiPregatire(e) {
    const omul = e.sarcini.carte.some(id => !this.jucator(id).bot);
    this.bot(e, 'carte', 3000, 9000);
    // Dacă un om alege cartea, jucătorii de probă din breasla lui îi arată ce ar alege ei.
    if (omul) for (const id of e.membri) if (this.jucator(id).bot && this.rnd() < 0.7) this.s.boti.push({ la: this.acum() + this.ms(2500 + this.rnd() * 9000), id, ce: 'propune' });
  }
  botiDupaCarte(e) {
    this.bot(e, 'cuvant', 4000, 14000);
    this.bot(e, 'culoare', 3000, 9000);
    this.bot(e, 'mima', 7000, 20000);
  }
  botiMomeala(e) {
    const m = this.s.masa;
    const cine = this.jucator(m.alege[e.nr]);
    if (cine.bot) for (let i = 0; i < this.cateMomeli(); i++) this.s.boti.push({ la: this.s.la + this.ms(4000 + i * 4000 + this.rnd() * 9000), id: cine.id, ce: 'momeala' });
    else for (const id of e.membri) if (this.jucator(id).bot) this.s.boti.push({ la: this.s.la + this.ms(2500 + this.rnd() * 7000), id, ce: 'propune' });
  }
  faBot({ id, ce }) {
    const p = this.jucator(id);
    if (!p || p.echipa === null) return;
    const e = this.s.echipe[p.echipa];
    const m = this.s.masa;
    const k = e.scena && e.scena.carte ? CARTE.get(e.scena.carte) : null;
    switch (ce) {
      case 'carte': if (!e.scena.carte) ACTIUNI.carte.call(this, p, { carte: this.unul(e.mana) }); break;
      case 'cuvant': if (k && !e.scena.cuvant) ACTIUNI.cuvant.call(this, p, { text: this.cuvantPentru(k, e) }); break;
      case 'culoare': if (k && !e.scena.culori) ACTIUNI.culoare.call(this, p, { culori: this.culoriPentru(k, e) }); break;
      case 'mima': if (k && !e.scena.mime[id]) { e.scena.mime[id] = { mima: k.mima }; this.verificaPregatirea(); } break;
      case 'propune': if (e.mana.length) e.sugestii[id] = this.s.faza === 'momeala' ? this.momealaBuna(e) : this.unul(e.mana); break;
      case 'momeala': if (m.momeli[e.nr].length < this.cateMomeli()) this.punMomeala(e, this.momealaBuna(e)); break;
      case 'vot': {
        const note = m.carti.map(x => (x.echipa === p.echipa && !m.casa ? -99 : this.potrivire(CARTE.get(x.carte), m.indicii) - (x.real && CUVINTE[m.indicii.cuvant] ? 0.35 : 0) + this.clopot() * 1.05));
        ACTIUNI.vot.call(this, p, { k: note.indexOf(Math.max(...note)) });
        break;
      }
      case 'aplauze': ACTIUNI.aplauze.call(this, p, { n: 1 + Math.floor(this.rnd() * 5) }); break;
      case 'cheama': this.cheama(this.unul(this.s.jucatori.filter(x => x.echipa !== null && x.echipa !== p.echipa)).id); break;
      case 'merg': if (this.s.chemare.pas === 'oferta') this.pleaca(p); break;
      default:
    }
  }

  // ——— ce văd ecranul mare și telefoanele ———
  timpi() { const s = this.s; return { acum: this.ceas.acum(), faza: s.faza, nr: s.nr, la: s.la, pana: s.pana, pauza: s.pauza }; }
  echipePublic() {
    return this.s.echipe.map(e => ({ nr: e.nr, nume: e.nume, breasla: e.breasla, culoare: e.culoare, membri: e.membri, puncte: e.puncte }));
  }
  textToana(t) {
    if (!t) return null;
    const x = TOANE.find(y => y.id === t.id);
    return { ...x, ex: undefined, t: x.t.replace('{L}', t.litera || '') };
  }

  vedereEcran() {
    const s = this.s;
    const v = {
      ...this.timpi(), ture: this.inTabara() ? this.cateTure() : s.ture, tura: s.tura, incalzire: s.incalzire, cate: s.cate, bresle: this.cateBresle(),
      jucatori: s.jucatori.map(p => ({ id: p.id, nume: p.nume, animal: p.animal, bot: p.bot, breasla: p.breasla, echipa: p.echipa, aici: this.prezent(p), salut: this.inTabara() ? p.salut : undefined })),
      echipe: this.echipePublic(), ordine: s.ordine, pas: s.pas, gazda: (this.gazda() || {}).id || null,
    };
    if (s.faza === 'pregatire') {
      v.pregatire = s.echipe.map(e => ({ nr: e.nr, toana: this.textToana(e.toana), gata: TREBURI.map(t => this.gata(e, t)) }));
    }
    if (s.masa && ['scena', 'momeala', 'vot', 'balanta'].includes(s.faza)) {
      const m = s.masa;
      v.masa = { casa: m.casa, echipa: m.echipa, cuvant: m.indicii.cuvant, culori: m.indicii.culori, mime: m.indicii.mime, toana: this.textToana(m.toana) };
      if (s.faza === 'scena' && !m.casa) v.masa.sarcini = s.echipe[m.echipa].sarcini;
      if (s.faza === 'momeala') v.masa.gata = Object.entries(m.momeli).map(([nr, l]) => ({ nr: Number(nr), gata: l.length >= this.cateMomeli() }));
      if (s.faza === 'vot') {
        v.masa.carti = m.carti.map(x => x.carte);
        v.masa.auVotat = Object.keys(m.voturi);
        v.masa.votanti = this.votanti().filter(p => this.prezent(p) || m.voturi[p.id] !== undefined).map(p => p.id);
      }
      if (s.faza === 'balanta') {
        v.masa.carti = m.carti.map(x => x.carte);
        v.masa.ale = m.carti.map(x => x.echipa);
        v.rezultat = s.rezultat;
        v.masa.aplauze = suma(Object.values(m.aplauze));
      }
    }
    if (s.faza === 'chemare') v.chemare = { ...s.chemare };
    if (s.faza === 'final') { v.titluri = s.titluri; v.scene = s.fapte.scene; v.mime = this.mimeInvingatori(); }
    return v;
  }
  mimeInvingatori() {
    const e = this.clasament()[0];
    return e && e.scena ? Object.entries(e.scena.mime).map(([de, m]) => ({ ...m, de })) : [];
  }

  vedereJucator(id) {
    const s = this.s;
    const p = this.jucator(id);
    if (!p) return null;
    const om = x => { const o = this.jucator(x); return o ? { id: o.id, nume: o.nume, animal: o.animal, echipa: o.echipa, bot: o.bot || undefined, lipsa: this.prezent(o) ? undefined : true } : null; };
    const g = this.gazda();
    const v = { ...this.timpi(), eu: { id: p.id, nume: p.nume, animal: p.animal, echipa: p.echipa, breasla: p.breasla }, gazda: !!g && g.id === p.id, ture: this.inTabara() ? this.cateTure() : s.ture, tura: s.tura };
    if (this.inTabara()) {
      const n = this.cateBresle();
      v.total = s.jucatori.length;
      v.bresle = n;
      v.marimi = Array.from({ length: n }, (_, b) => s.jucatori.filter(x => x.breasla === b).length);
      v.colegi = n ? s.jucatori.filter(x => x.breasla === p.breasla && x !== p).map(x => om(x.id)) : [];
      v.salut = !!p.salut;
      if (v.gazda) v.reglaje = { cate: s.cate, incalzire: s.incalzire, boti: s.jucatori.filter(x => x.bot).length };
      return v;
    }
    const e = p.echipa === null ? null : s.echipe[p.echipa];
    if (!e) return v;
    v.echipa = { nr: e.nr, nume: e.nume, breasla: e.breasla, culoare: e.culoare, puncte: e.puncte };
    v.colegi = e.membri.map(om).filter(Boolean);
    v.echipe = s.echipe.map(x => ({ nr: x.nr, nume: x.nume, breasla: x.breasla, culoare: x.culoare, puncte: x.puncte }));
    const m = s.masa;
    switch (s.faza) {
      case 'pregatire': {
        const sc = e.scena;
        v.toana = this.textToana(e.toana);
        v.litera = e.toana && e.toana.litera;
        v.sarcini = e.sarcini;
        v.mana = sc.carte ? [] : e.mana;
        v.sugestii = sc.carte ? {} : e.sugestii;
        v.scena = { carte: sc.carte, cuvant: sc.cuvant, culori: sc.culori, mime: Object.keys(sc.mime) };
        v.potFi = TREBURI.filter(t => !this.gata(e, t, e.sarcini[t].includes(p.id) ? p.id : undefined) && this.areVoie(e, t, p.id));
        v.ajutorLa = s.pana - this.ms(AJUTOR);
        break;
      }
      case 'scena':
        v.masa = { casa: m.casa, echipa: m.echipa, viu: m.indicii.mime.filter(x => x.viu).map(x => x.de) };
        if (!m.casa && e.nr === m.echipa) v.masa.carte = e.scena.carte;
        break;
      case 'momeala':
        v.masa = { casa: false, echipa: m.echipa, cuvant: m.indicii.cuvant, culori: m.indicii.culori };
        if (e.nr !== m.echipa) {
          v.mana = e.mana;
          v.sugestii = e.sugestii;
          v.momeli = m.momeli[e.nr];
          v.cate = this.cateMomeli();
          v.alege = m.alege[e.nr];
          v.potAlege = this.poateAlege(id, m.alege[e.nr]);
        } else v.masa.carte = e.scena.carte;
        break;
      case 'vot':
        v.masa = { casa: m.casa, echipa: m.echipa, cuvant: m.indicii.cuvant, culori: m.indicii.culori, carti: m.carti.map(x => x.carte) };
        if (!m.casa && e.nr === m.echipa) {
          v.direct = m.carti.map((_, k) => Object.values(m.voturi).filter(x => x === k).length);
          v.real = m.carti.findIndex(x => x.real);
        } else {
          v.aleNoastre = m.casa ? [] : m.carti.map((x, k) => (x.echipa === e.nr ? k : -1)).filter(k => k >= 0);
          v.vot = m.voturi[id] === undefined ? null : m.voturi[id];
          v.dublu = !!m.dublu[id];
        }
        break;
      case 'balanta': {
        const r = s.rezultat;
        const vot = m.voturi[id];
        v.masa = { casa: m.casa, echipa: m.echipa, cuvant: m.indicii.cuvant, culori: m.indicii.culori, carti: m.carti.map(x => x.carte), ale: m.carti.map(x => x.echipa) };
        v.rezultat = { real: r.real, gasit: r.gasit, total: r.total, plus: r.plus[e.nr], mult: r.mult };
        v.vot = vot === undefined ? null : vot;
        v.dezvaluit = s.la + this.ms(TIMP.dezvaluire * (m.carti.length - 1) + 2500); // până atunci telefonul tace, ca surpriza să fie pe ecran
        v.aplauze = m.aplauze[id] || 0;
        break;
      }
      case 'chemare': {
        const c = s.chemare;
        v.chemare = { pas: c.pas, echipa: c.echipa, cine: c.cine, chemat: om(c.chemat), la: c.la, pleaca: om(c.pleaca) };
        if (e.nr === c.echipa && c.pas === 'alege') {
          v.oameni = s.jucatori.filter(x => x.echipa !== null && x.echipa !== e.nr).map(x => om(x.id));
          v.sugestii = e.sugestii;
          v.potAlege = this.poateAlege(id, c.cine);
        }
        break;
      }
      case 'final': {
        const l = this.clasament();
        v.loc = l.findIndex(x => x.nr === e.nr) + 1;
        v.din = l.length;
        const t = s.titluri || {};
        v.titluri = [t.ochi && t.ochi.p === id ? 'ochi' : null, t.vulpe && t.vulpe.p === id ? 'vulpe' : null, t.marioneta && t.marioneta.p.includes(id) ? 'marioneta' : null].filter(Boolean);
        v.gasite = p.gasite;
        v.voturi = p.voturi;
        break;
      }
      default:
    }
    return v;
  }

  // ——— salvare și reluare ———
  instantaneu() { return { la: this.ceas.acum(), s: this.s }; }
  reia(salvat) {
    if (!salvat || !salvat.s || salvat.s.versiune !== 1 || !Array.isArray(salvat.s.jucatori)) throw new Error('Jocul salvat nu se potrivește.');
    const s = JSON.parse(JSON.stringify(salvat.s));
    const carti = [...s.pachet, ...s.arse, ...[].concat(...s.echipe.map(e => [...e.mana, ...(e.scena && e.scena.carte ? [e.scena.carte] : [])])), ...(s.masa ? s.masa.carti.map(x => x.carte) : [])];
    if (carti.some(id => !CARTE.has(id))) throw new Error('Cărțile s-au schimbat între timp.');
    this.s = s;
    const acum = this.ceas.acum();
    for (const p of s.jucatori) if (!p.bot && !p.plecat) p.plecat = acum;
    if (!s.pauza) this.mutaTimpul(Math.max(0, acum - salvat.la));
    if (s.pana && !s.pauza && s.pana - acum < 6000) s.pana = acum + 6000; // răgaz cât se leagă telefoanele din nou
    this.programeaza();
  }
}

// ——— faptele jucătorilor ———
const CLIP = /^[A-Za-z0-9_-]{30,4200}$/;
const ACTIUNI = {
  muta(p, d) { this.muta(p, d.breasla); },
  salut(p, d) {
    if (!this.inTabara()) return;
    if (!CLIP.test(d.clip)) throw new EroareJoc('Marioneta nu s-a înregistrat bine. Mai încearcă o dată.');
    p.salut = d.clip;
  },
  gazda(p, d) {
    const g = this.gazda();
    if (!g || g.id !== p.id) throw new EroareJoc('Doar gazda poate face asta.');
    if (d.ce === 'scoate') return;
    this.comanda(String(d.ce || ''), d);
  },
  propune(p, d) {
    const e = this.echipaLui(p);
    if (this.s.faza === 'chemare') {
      const x = this.jucator(d.jucator);
      if (this.s.chemare.pas === 'alege' && e.nr === this.s.chemare.echipa && x && x.echipa !== e.nr) e.sugestii[p.id] = x.id;
      return;
    }
    this.inFaza('pregatire', 'momeala');
    if (e.mana.includes(d.carte)) e.sugestii[p.id] = d.carte;
  },
  carte(p, d) {
    this.inFaza('pregatire');
    const e = this.echipaLui(p);
    if (e.scena.carte) throw new EroareJoc('Cartea e deja aleasă.');
    if (!this.areVoie(e, 'carte', p.id)) throw new EroareJoc('Cartea o alege Căpitanul.');
    if (!e.mana.includes(d.carte)) throw new EroareJoc('Cartea aceasta nu mai e la voi.');
    this.punCarte(e, d.carte);
    this.botiDupaCarte(e);
    this.verificaPregatirea();
  },
  cuvant(p, d) {
    this.inFaza('pregatire');
    const e = this.echipaLui(p);
    if (!e.scena.carte) throw new EroareJoc('Întâi se alege cartea.');
    if (!this.areVoie(e, 'cuvant', p.id)) throw new EroareJoc('Cuvântul îl scrie Cronicarul.');
    e.scena.cuvant = this.curataCuvant(d.text, e);
    this.s.cuvinte.push(e.scena.cuvant);
    this.verificaPregatirea();
  },
  culoare(p, d) {
    this.inFaza('pregatire');
    const e = this.echipaLui(p);
    if (!e.scena.carte) throw new EroareJoc('Întâi se alege cartea.');
    if (!this.areVoie(e, 'culoare', p.id)) throw new EroareJoc('Culoarea o alege Zugravul.');
    const t = this.toana(e);
    const cate = t && t.culori ? t.culori : 1;
    const alese = [...new Set((Array.isArray(d.culori) ? d.culori : []).filter(c => NUME_CULORI.includes(c)))];
    if (alese.length !== cate) throw new EroareJoc(cate > 1 ? 'Alege două culori.' : 'Alege o culoare.');
    if (t && t.straina && CARTE.get(e.scena.carte).culori.includes(alese[0])) throw new EroareJoc('Toana regelui: o culoare care nu se vede bine pe carte.');
    e.scena.culori = alese;
    this.verificaPregatirea();
  },
  mima(p, d) {
    this.inFaza('pregatire');
    const e = this.echipaLui(p);
    if (!e.scena.carte) throw new EroareJoc('Întâi se alege cartea.');
    if (!this.areVoie(e, 'mima', p.id)) throw new EroareJoc('Mima o face Păpușarul.');
    const t = this.toana(e);
    // Cine ajută pune mima în locul celui care n-a apucat.
    const loc = e.sarcini.mima.includes(p.id) ? p.id : e.sarcini.mima.find(x => !e.scena.mime[x]) || p.id;
    if (loc !== p.id) e.sarcini.mima = e.sarcini.mima.map(x => (x === loc ? p.id : x));
    if (d.viu) {
      if (t && t.viu === false) throw new EroareJoc('Cu toana aceasta se poate doar cu marioneta.');
      e.scena.mime[p.id] = { viu: true };
    } else {
      if (!CLIP.test(d.clip)) throw new EroareJoc('Marioneta nu s-a înregistrat bine. Mai încearcă o dată.');
      e.scena.mime[p.id] = { clip: d.clip };
    }
    this.verificaPregatirea();
  },
  // „Dau rolul altcuiva” ori „iau rolul” unui jucător de probă sau al cuiva care nu mai e aici.
  schimba(p, d) {
    this.inFaza('pregatire');
    const e = this.echipaLui(p);
    const x = this.jucator(d.cu);
    if (!x || x === p || !e.membri.includes(x.id)) throw new EroareJoc('Alege pe cineva din breasla ta.');
    const aleMele = this.roluri(e, p.id), aleLui = this.roluri(e, x.id);
    const facute = [...aleMele.filter(t => this.gata(e, t, p.id)), ...aleLui.filter(t => this.gata(e, t, x.id))];
    if (facute.length) throw new EroareJoc('Cineva dintre voi și-a terminat deja treaba.');
    if (d.iau && !x.bot && this.prezent(x)) throw new EroareJoc(`Rolul ți-l poate da doar ${x.nume}, de pe telefonul propriu.`);
    for (const t of TREBURI) e.sarcini[t] = e.sarcini[t].map(id => (id === p.id ? x.id : id === x.id ? p.id : id));
    this.s.boti = this.s.boti.filter(b => b.id !== x.id && b.id !== p.id);
    if (!e.scena.carte) this.botiPregatire(e); else if (x.bot) for (const t of aleMele) this.bot({ sarcini: { [t]: [x.id] } }, t, 3000, 9000);
  },
  momeala(p, d) {
    this.inFaza('momeala');
    const e = this.echipaLui(p);
    const m = this.s.masa;
    if (e.nr === m.echipa) throw new EroareJoc('Breasla de pe scenă nu pune momeală.');
    if (m.momeli[e.nr].length >= this.cateMomeli()) throw new EroareJoc('Momeala e deja pusă.');
    if (!this.poateAlege(p.id, m.alege[e.nr])) throw new EroareJoc(`Runda aceasta alege ${this.jucator(m.alege[e.nr]).nume}.`);
    if (!e.mana.includes(d.carte)) throw new EroareJoc('Cartea aceasta nu mai e la voi.');
    m.alege[e.nr] = p.id;
    this.punMomeala(e, d.carte);
  },
  vot(p, d) {
    this.inFaza('vot');
    const m = this.s.masa;
    const e = this.echipaLui(p);
    const k = Number(d.k);
    if (!Number.isInteger(k) || !m.carti[k]) throw new EroareJoc('Alege una dintre cărți.');
    if (!m.casa && e.nr === m.echipa) throw new EroareJoc('Breasla de pe scenă nu votează.');
    if (!m.casa && m.carti[k].echipa === e.nr) throw new EroareJoc('Cartea aceasta e a voastră.');
    m.voturi[p.id] = k;
    if (this.votanti().every(x => m.voturi[x.id] !== undefined || !this.prezent(x))) this.scurteaza(2600);
  },
  aplauze(p, d) {
    if (this.s.faza !== 'balanta') return;
    const m = this.s.masa;
    if (m.casa || p.echipa === m.echipa) return;
    const n = Math.max(0, Math.min(10 - (m.aplauze[p.id] || 0), Math.round(Number(d.n)) || 0));
    if (!n) return;
    m.aplauze[p.id] = (m.aplauze[p.id] || 0) + n;
    this.s.fapte.scene[this.s.fapte.scene.length - 1].aplauze += n;
    this.emit('aplauze', n);
  },
  cheama(p, d) {
    this.inFaza('chemare');
    const c = this.s.chemare;
    if (c.pas !== 'alege' || p.echipa !== c.echipa) throw new EroareJoc('Acum nu chemi tu.');
    if (!this.poateAlege(p.id, c.cine)) throw new EroareJoc(`Acum cheamă ${this.jucator(c.cine).nume}.`);
    this.cheama(d.jucator);
  },
  merg(p) {
    this.inFaza('chemare');
    const c = this.s.chemare;
    if (c.pas !== 'oferta' || p.echipa !== c.echipa) throw new EroareJoc('A plecat deja altcineva.');
    this.pleaca(p);
  },
};

const api = { Joc, EroareJoc, TIMP, TREBURI };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).joc = api;
})();
