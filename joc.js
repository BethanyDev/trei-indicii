'use strict';
// Motorul jocului: echipe, roluri, tutorial, scene, momeli, voturi, puncte, Chemare și încheiere.
// Merge la fel pe calculator (serverul local, probele) și în browserul ecranului mare (site-ul de pe internet).
//
// O rundă: culise (jocul trage la sorți cine ce face: unul alege cartea, altul o culoare, altul un cuvânt) → indicii (apar pe
// ecranul mare) → mima (pe viu, cu toată echipa) → momeală → vot → dezvăluire. Toată echipa de pe scenă știe cartea;
// celelalte echipe pun lângă ea cărți false și o caută. Punctele se dau ca la Dixit, pe echipe.
//
// Toată starea e în `this.s`, din date simple: așa se poate salva și relua oricând. Timpul curge dintr-un
// singur loc (`programeaza`): fiecare fază are un sfârșit (`pana`), iar jucătorii de probă au o listă de fapte.
(function () {
const NODE = typeof module === 'object' && !!module.exports;
const { LIMBI, inLimba, ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, SUNETE, MOTIV_SUNET, MOTIV_MIMA, TOANE, STRIGARI, TUTORIAL, PAS, PILDE, INCALZIRI, NUME_BOTI, NUME_PROPRII } = NODE ? require('./continut') : TREI.continut;
const { CARTI } = NODE ? require('./carti') : TREI.carti;
const { SURORI } = NODE ? require('./surori') : TREI.surori;

const CARTE = new Map(CARTI.map(k => [k.id, k]));
const CHEI_CULORI = Object.keys(CULORI); // așa cum sunt scrise în carti.js
const MAX_JUCATORI = 36;

// Cât ține fiecare fază, în milisecunde. Gazda, la calculator, le poate scurta (Spațiu) ori lungi (+15 s). Unde se alege
// ceva, timpul e larg: faza se încheie singură îndată ce au ales toți, deci nu-l așteaptă nimeni degeaba.
const TIMP = {
  sorti: 3400, // cine ce face: rolurile ies pe rând, pe ecranul mare
  carte: 22000, // unul din echipă alege cartea
  culise: 42000, // colegii dau culoarea, cuvântul și sunetul
  impreuna: 8000, // în plus la culise, când mimează mai mulți: au de împărțit cine ce joacă
  indiciu: 3800, // cât stă fiecare indiciu singur pe ecran
  start: 3800, // 3, 2, 1
  mima: 30000,
  momeala: 42000,
  vot: 42000,
  alegeri: 3200, // ce a votat fiecare echipă
  dezvaluire: 2800, // cât ține fiecare momeală
  raspuns: 6400, // cartea adevărată și cine a ghicit
  poveste: 17000, // povestea ei și punctele
  clasament: 11000,
  chemare: 32000,
  oferta: 25000,
  schimb: 7500,
};
// Cât mai rămâne după ce au ales toți, ca să se poată răzgândi cineva.
const RAGAZ = { culise: 5000, repetitie: 13000, momeala: 4000, vot: 4000, sfat: 12000 }; // repetitie: în culise, când mimează mai mulți; sfat: când într-o echipă voturile sunt împărțite
const TARZIU = 10000; // la Chemare alege unul singur, iar în ultimele secunde oricine din echipă

// Cine ce are de dat, după câți oameni are echipa. Cei în plus aleg cartea împreună. De mimat, mimează toți.
const TREBURI = ['alege', 'culoare', 'cuvant', 'sunet'];
const INDICII = ['culoare', 'sunet', 'cuvant']; // în ordinea în care apar pe ecranul mare, înainte de mimă
const ROLURI = {
  1: [['alege', 'culoare', 'cuvant']],
  2: [['alege'], ['culoare', 'cuvant']],
  3: [['alege'], ['culoare'], ['cuvant']],
  4: [['alege'], ['culoare'], ['cuvant'], ['sunet']],
};
const roluriPentru = n => ROLURI[Math.min(4, n)].concat(Array.from({ length: Math.max(0, n - 4) }, () => ['alege']));

// Desene la care e greu de găsit ce să mimezi: cel mult unul din cele trei cărți oferite echipei.
const GRELE = new Set('roti cetatemunte straja randunica picaturagaleata harpesalcii curcubeu norul steaua zeunecunoscut'.split(' '));

// Ce nu se poate, spus omului: în română și în engleză. Fiecare telefon o arată în limba lui.
class EroareJoc extends Error {
  constructor(ro, en) { super(ro); this.en = en; }
}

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

const numeBreasla = (l, b) => inLimba(l, () => BRESLE[b].nume);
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

// Cât de ușor se confundă două cărți: 1 = foarte ușor (vezi surori.js), 0 = deloc.
const SORA = new Map();
for (const [a, l] of Object.entries(SURORI)) l.forEach((b, i) => SORA.set(a + ' ' + b, 1 - i / 20));
const asemanare = (a, b) => Math.max(SORA.get(a + ' ' + b) || 0, 0.9 * (SORA.get(b + ' ' + a) || 0), 0.35 * cos(CARTE.get(a).m, CARTE.get(b).m));

const CEAS = { acum: () => Date.now(), peste: (ms, f) => setTimeout(f, ms), anuleaza: t => clearTimeout(t) };

class Joc extends Emitator {
  constructor({ istoric = null, ceas = CEAS, aleator = Math.random, viteza = 1 } = {}) {
    super();
    this.istoric = istoric;
    this.ceas = ceas;
    this.rnd = aleator;
    this.viteza = viteza; // pentru probe: 10 = de zece ori mai repede
    this.legaturi = new Map(); // id jucător → câte telefoane legate (nu se salvează)
    this.saluturi = new Map(); // când a salutat fiecare ultima oară
    this.timer = null;
    this.s = {
      versiune: 3, faza: 'tabara', nr: 1, la: ceas.acum(), pana: null, pauza: null,
      limba: 'ro', // a ecranului mare: în ea vorbesc jucătorii de probă, iar telefoanele o iau de aici până își aleg alta
      jucatori: [], cate: 0, ture: 2, jocuri: 0, // la „cate”, 0 = câte echipe trebuie
      tura: 0, ordine: [], pas: 0, echipe: [], pachet: [], vazute: [], arse: [], cine: {},
      tutorial: null, scena: null, momeli: null, masa: null, rezultat: null, chemare: null, titluri: null,
      toane: [], strigari: [], pilde: [], incalziri: [], cuvinte: [], boti: [], fapte: { momeli: [], scene: [] },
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
  // Câte unul din `n`, fără repetare până se termină lista.
  peRand(lista, n) {
    const s = this.s;
    if (!s[lista].length) s[lista] = this.amesteca(Array.from({ length: n }, (_, i) => i));
    return s[lista].shift();
  }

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
    if (this.s.nr === nr && this.s.pana && this.s.pana <= t) this.incheieFaza(true);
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
  inTabara() { return this.s.faza === 'tabara'; }

  adaugaJucator({ nume, animal, bot = false }) {
    nume = String(nume || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
    if (!nume) throw new EroareJoc('Scrie-ți numele.', 'Write your name.');
    if (this.s.jucatori.length >= MAX_JUCATORI) throw new EroareJoc('Tabăra e plină.', 'The camp is full.');
    const mic = faraSemne(nume);
    if (this.s.jucatori.some(p => faraSemne(p.nume) === mic)) throw new EroareJoc('Numele e deja luat. Adaugă și inițiala.', 'That name is taken. Add an initial.');
    const luate = this.s.jucatori.map(p => p.animal);
    const a = ANIMALE.find(x => x.id === animal) || this.unul(ANIMALE.filter(x => !luate.includes(x.id)).concat(luate.length >= ANIMALE.length ? ANIMALE : []));
    const p = {
      id: codNou(6), token: codNou(18), nume, animal: a.id, bot, breasla: null, ales: false, echipa: null, plecat: bot ? null : this.ceas.acum(),
      roluri: { alege: 0, culoare: 0, cuvant: 0, sunet: 0 }, gasite: 0, voturi: 0,
    };
    this.s.jucatori.push(p);
    if (this.inTabara()) this.aseaza(); else this.primeste(p);
    this.schimbare();
    return p;
  }

  adaugaBoti(cati = 4) {
    for (let i = 0; i < cati; i++) {
      const luate = new Set(this.s.jucatori.map(p => faraSemne(p.nume)));
      const liber = NUME_BOTI[this.s.limba].find(n => !luate.has(faraSemne(n)));
      if (!liber || this.s.jucatori.length >= MAX_JUCATORI) break;
      this.adaugaJucator({ nume: liber, bot: true });
    }
  }

  scoateJucator(id) {
    if (!this.inTabara() && this.s.faza !== 'final') throw new EroareJoc('Pe cineva îl poți scoate doar înainte de joc.', 'You can only remove someone before the game.');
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

  // ——— tabăra: câte echipe și cine unde ———
  cateBresle() { // 0 = fiecare singur
    const n = this.s.jucatori.length, c = this.s.cate;
    if (c === 1 && n <= 7) return 0;
    if (c >= 3) { const m = Math.min(c, Math.floor(n / 2)); return m >= 3 ? m : 0; }
    // Scena ia puncte doar dacă ghicesc unele echipe și altele nu, deci trebuie cel puțin trei care să ghicească.
    return n <= 7 ? 0 : n <= 17 ? 4 : n <= 22 ? 5 : 6;
  }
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
    if (!this.inTabara() || !n) throw new EroareJoc('Acum nu se poate schimba echipa.', 'You can’t switch teams right now.');
    if (!(Number.isInteger(b) && b >= 0 && b < n) || b === p.breasla) return;
    const acolo = this.s.jucatori.filter(x => x.breasla === b);
    if (acolo.length >= Math.ceil(this.s.jucatori.length / n)) {
      const pleaca = acolo.filter(x => x.bot).pop() || acolo.filter(x => !x.ales).pop();
      if (!pleaca) throw new EroareJoc(`${numeBreasla('ro', b)} sunt deja destui. Roagă pe cineva de acolo să facă schimb cu tine.`, `There are enough ${numeBreasla('en', b)} already. Ask one of them to swap with you.`);
      pleaca.breasla = p.breasla;
    }
    p.breasla = b;
    p.ales = true;
    this.aseaza();
  }

  // ——— comenzile gazdei: doar de la calculatorul cu ecranul mare. Telefoanele nu pot grăbi jocul ———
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
      case 'ture': if (this.inTabara()) s.ture = [1, 2, 3].includes(Number(d.n)) ? Number(d.n) : 2; break;
      case 'scoate': this.scoateJucator(String(d.id || '')); break;
      case 'limba': if (Object.prototype.hasOwnProperty.call(LIMBI, d.l)) s.limba = d.l; break;
      case 'nou': this.inapoiInTabara(); break;
      case 'iar': // încă un joc, cu aceiași oameni. Dacă au plecat prea mulți, gazda rămâne în tabără și vede de ce
        this.inapoiInTabara();
        try { this.porneste(); } catch (e) { this.programeaza(); this.schimbare(); throw e; }
        break;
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
    Object.assign(s, { tura: 0, ordine: [], pas: 0, echipe: [], tutorial: null, scena: null, momeli: null, masa: null, rezultat: null, chemare: null, titluri: null, pachet: [], arse: [] });
    for (const p of s.jucatori) Object.assign(p, { echipa: null, gasite: 0, voturi: 0, ales: false });
    this.aseaza();
  }

  // ——— începutul ———
  porneste() {
    const s = this.s;
    if (!this.inTabara()) throw new EroareJoc('Jocul a început deja.', 'The game has already started.');
    // Cine a plecat de mai mult de două minute nu e pus în echipe; dacă revine, intră în cea mai mică.
    const aici = s.jucatori.filter(p => this.prezent(p) || (p.plecat && this.ceas.acum() - p.plecat < 120000));
    if (aici.length < 3) throw new EroareJoc('E nevoie de cel puțin trei jucători. Pentru o probă, adaugă jucători de probă.', 'You need at least three players. To try it out, add trial players.');
    const n = this.cateBresle();
    const echipa = (nr, breasla, nume, culoare, membri) => ({ nr, breasla, nume, culoare, membri: membri.map(p => p.id), puncte: 0, gasite: 0, randChemare: 0 });
    const grupe = n ? BRESLE.slice(0, n).map((b, i) => ({ b: i, nume: numeBreasla(s.limba, i), culoare: b.culoare, oameni: aici.filter(p => p.breasla === i) })).filter(g => g.oameni.length)
      : aici.map((p, i) => ({ b: null, nume: p.nume, culoare: CULORI_SINGUR[i % CULORI_SINGUR.length], oameni: [p] }));
    if (grupe.length < 3) throw new EroareJoc('E nevoie de cel puțin trei echipe cu oameni în ele.', 'You need at least three teams with people in them.');
    s.echipe = grupe.map((g, i) => echipa(i, g.b, g.nume, g.culoare, g.oameni));
    for (const p of s.jucatori) Object.assign(p, { echipa: null, gasite: 0, voturi: 0 });
    for (const e of s.echipe) for (const id of e.membri) this.jucator(id).echipa = e.nr;
    s.tura = 0;
    s.titluri = null;
    s.fapte = { momeli: [], scene: [] }; // pentru titlurile și vitraliile de la sfârșit
    s.jocuri++;
    this.pachetNou();
    this.incepeTutorialul();
  }
  singuri() { return this.s.echipe.length > 0 && this.s.echipe[0].breasla === null; }

  // ——— pachetul: o carte văzută nu se mai întoarce în același meci ———
  //   pachet  n-a văzut-o nimeni; nefolosite de mult vin primele, ca aceiași oameni să nu le vadă nici în alt meci
  //   vazute  a stat în mâna unor echipe (`cine`), dar n-a ajuns pe ecranul mare
  //   arse    a fost pe ecranul mare
  // Abia când pachetul nu mai ajunge se întorc cărți, tot în ordinea aceasta, întâi cele văzute mai demult.
  ultima(id) { return this.istoric ? this.istoric.ultima('carte:' + id) : 0; }
  pachetNou() {
    const cand = id => Math.floor(this.ultima(id) / 3600000);
    this.s.pachet = this.amesteca([...CARTE.keys()]).map(id => [cand(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    this.s.vazute = [];
    this.s.arse = [];
    this.s.cine = {};
  }
  vazuta(nr, id) { return (this.s.cine[id] || []).includes(nr); }
  // Echipa `nr` a avut cărțile în mână, dar n-au ajuns pe masă.
  puneLaVazute(nr, carti) {
    const s = this.s;
    for (const id of carti) { s.vazute.push(id); if (!this.vazuta(nr, id)) s.cine[id] = (s.cine[id] || []).concat(nr); }
  }
  // Scoate cele mai potrivite `cate` cărți. (Nu punem deoparte cărți noi pentru scenă: cine ar recunoaște o carte ar ști că e falsă.)
  scoate(cate, nota) {
    const s = this.s, l = [];
    for (const de of ['pachet', 'vazute', 'arse']) {
      const vechi = de === 'pachet' ? 0 : 0.3; // la cele care se întorc, întâi cele văzute mai demult
      const alese = s[de].map((id, i) => [nota(id) - vechi * i / s[de].length, id]).sort((a, b) => b[0] - a[0]).slice(0, cate - l.length).map(x => x[1]);
      s[de] = s[de].filter(id => !alese.includes(id));
      l.push(...alese);
    }
    return l;
  }

  // ——— trecerea de la o fază la alta ———
  // `singura`: s-a terminat timpul, n-a apăsat nimeni „Mai departe”.
  incheieFaza(singura) {
    const s = this.s;
    switch (s.faza) {
      case 'tutorial': this.incepeTura(1); break;
      case 'culise': if (singura && !s.scena.carte) this.alegeCartea(this.unul(s.scena.oferta)); else this.incepeIndiciile(); break;
      case 'indicii': this.incepeMima(); break;
      case 'mima': this.incepeMomeala(); break;
      case 'momeala': this.incepeVotul(); break;
      case 'vot': this.dezvaluie(); break;
      case 'dezvaluire': this.dupaRunda(); break;
      case 'clasament': if (s.tura >= s.ture) this.incheie(); else if (s.tura === 1 && this.poateChema()) this.incepeChemarea(); else this.incepeTura(s.tura + 1); break;
      case 'chemare': this.pasChemare(); break;
      default: return;
    }
    this.programeaza();
  }

  // ——— tutorialul: o rundă de probă, cu un vot adevărat, la începutul fiecărui meci ———
  incepeTutorialul() {
    const pilda = this.peRand('pilde', PILDE.length), p = PILDE[pilda];
    this.s.tutorial = { pilda, carti: this.amesteca([p.carte, ...p.momeli]), voturi: {}, incalzire: this.peRand('incalziri', INCALZIRI.length) };
    this.trece('tutorial', suma(TUTORIAL));
    const vot = suma(TUTORIAL.slice(0, PAS.vot));
    for (const x of this.s.jucatori) if (x.bot) this.s.boti.push({ la: this.s.la + this.ms(vot + 2000 + this.rnd() * 6500), id: x.id, ce: 'votProba' });
    this.programeaza();
  }
  votProba(p, k) {
    const s = this.s, t = s.tutorial, de = s.la + this.ms(suma(TUTORIAL.slice(0, PAS.vot))), pana = de + this.ms(TUTORIAL[PAS.vot]);
    if (this.acum() < de || this.acum() > pana) throw new EroareJoc('Votul de probă nu e deschis acum.', 'The trial vote isn’t open right now.');
    if (!Number.isInteger(k) || !t.carti[k]) throw new EroareJoc('Alege una dintre cărți.', 'Pick one of the cards.');
    t.voturi[p.id] = k;
    // Au votat toți: tutorialul sare la răspuns.
    if (s.jucatori.every(x => t.voturi[x.id] !== undefined || !this.prezent(x))) this.mutaTimpul(-Math.max(0, pana - this.acum() - this.ms(1500)));
  }

  // ——— turele și rundele ———
  incepeTura(t) {
    const s = this.s;
    s.tura = t;
    // Prima tură, la întâmplare; apoi începe cine are mai puține puncte, iar fruntașii joacă la urmă.
    s.ordine = t === 1 ? this.amesteca(s.echipe.map(e => e.nr)) : this.clasament().reverse().map(e => e.nr);
    this.incepeRunda(Math.max(0, s.ordine.findIndex(nr => !this.plecata(nr))));
  }
  // Echipa din care au plecat toți de cel puțin o jumătate de minut își pierde rândul pe scenă.
  plecata(nr) {
    return this.s.echipe[nr].membri.every(id => { const p = this.jucator(id); return !this.prezent(p) && p.plecat && this.ceas.acum() - p.plecat > 30000; });
  }
  incepeRunda(pas) {
    const s = this.s, e = s.echipe[s.ordine[pas]];
    s.pas = pas;
    s.tutorial = s.momeli = s.masa = s.rezultat = null;
    s.scena = {
      echipa: e.nr, ...this.imparteRolurile(e), mima: this.ceiDeFata(e), oferta: this.oferta(e.nr), carte: null, ales: null, dat: {}, apar: null, start: null, proba: null,
      toana: s.tura > 1 ? this.toanaNoua(e) : null, strigare: this.peRand('strigari', STRIGARI.length),
      limpede: 0.8 + this.rnd() * 0.8, // cât de ușor o găsesc jucătorii de probă, care nu văd mima
    };
    this.trece('culise', TIMP.sorti + TIMP.carte);
    if (s.scena.alege.every(id => this.jucator(id).bot)) s.boti.push({ la: s.la + this.ms(TIMP.sorti + 2200 + this.rnd() * 2600), id: s.scena.alege[0], ce: 'alege' });
    this.programeaza();
  }
  // Mimează toată echipa: cei care sunt de față (ori, dacă au plecat toți, cei care ar trebui să fie).
  ceiDeFata(e) { const aici = e.membri.filter(id => this.prezent(this.jucator(id))); return aici.length ? aici : e.membri.slice(); }
  toanaNoua(e) {
    let t = TOANE[this.peRand('toane', TOANE.length)];
    while (t.coleg && this.ceiDeFata(e).length < 2) t = TOANE[this.peRand('toane', TOANE.length)]; // unele porunci cer mai mulți oameni pe scenă
    return t.litera ? { id: t.id, litera: this.unul('ACDFGLMPRSTV'.split('')) } : { id: t.id };
  }
  toana() { const t = this.s.scena && this.s.scena.toana; return t ? TOANE.find(x => x.id === t.id) : null; }

  // Rolurile se trag la sorți între cei prezenți, dar nimeni nu primește din nou același rol până n-a fost de toate.
  imparteRolurile(e) {
    const r = { alege: [], culoare: [], cuvant: [], sunet: [] };
    const oameni = this.amesteca(this.ceiDeFata(e)).map(id => this.jucator(id));
    const roluri = roluriPentru(oameni.length);
    const cost = (p, l) => suma(l.map(t => p.roluri[t] * 2)) + this.rnd() * 0.5;
    let ales = null, min = Infinity;
    if (oameni.length <= 6) {
      for (const perm of permutari(oameni.length)) {
        const c = suma(perm.map((k, i) => cost(oameni[k], roluri[i])));
        if (c < min) { min = c; ales = perm; }
      }
    } else {
      const liberi = oameni.map((_, i) => i);
      ales = roluri.map(l => { const k = liberi.map(i => [cost(oameni[i], l), i]).sort((a, b) => a[0] - b[0])[0][1]; liberi.splice(liberi.indexOf(k), 1); return k; });
    }
    ales.forEach((k, i) => { for (const t of roluri[i]) r[t].push(oameni[k].id); });
    return r;
  }

  // Trei cărți din care echipa alege una: deosebite între ele și cel mult una fără oameni, animale ori mișcare.
  oferta(nr) {
    const s = this.s, l = [];
    for (const lista of [s.pachet, s.vazute.filter(id => !this.vazuta(nr, id)), s.vazute, s.arse]) for (const cat of [0.5, 9]) {
      for (const id of lista) {
        if (l.length === 3) break;
        if (l.includes(id) || l.some(x => asemanare(x, id) >= cat) || (cat < 1 && GRELE.has(id) && l.some(x => GRELE.has(x)))) continue;
        l.push(id);
      }
    }
    for (const de of ['pachet', 'vazute', 'arse']) s[de] = s[de].filter(id => !l.includes(id));
    return this.amesteca(l);
  }

  // ——— culisele: echipa alege cartea și dă indiciile ———
  alegeCartea(carte) { // de aici curge timpul pentru culoare, cuvânt și sunet
    const s = this.s, sc = s.scena, t = this.acum();
    sc.carte = carte;
    sc.ales = t - s.la;
    s.pana = t + this.ms(TIMP.culise + (sc.mima.length > 1 ? TIMP.impreuna : 0));
    for (const [ce, de, cat] of [['culoare', 1800, 4000], ['sunet', 2600, 5000], ['cuvant', 3500, 6000]]) {
      if (sc[ce].length && this.jucator(sc[ce][0]).bot) s.boti.push({ la: t + this.ms(de + this.rnd() * cat), id: sc[ce][0], ce });
    }
  }
  // Ce are de dat telefonul acesta: ce i-a căzut la sorți; ori treaba unui coleg care a plecat.
  treburile(id) {
    const s = this.s, sc = s.scena;
    if (!sc.carte || !s.echipe[sc.echipa].membri.includes(id)) return [];
    return ['culoare', 'cuvant', 'sunet'].filter(t => sc[t].length && (sc[t].includes(id) || !sc[t].some(x => this.prezent(this.jucator(x)))));
  }
  da(ce, v, id) { // se poate schimba cât mai e timp
    const sc = this.s.scena;
    sc.dat[ce] = { v, de: id };
    if (INDICII.every(t => sc.dat[t] || !sc[t].length)) this.scurteaza(sc.mima.length > 1 ? RAGAZ.repetitie : RAGAZ.culise);
  }

  // ——— indiciile, unul după altul pe ecranul mare, apoi mima ———
  incepeIndiciile() {
    const s = this.s, sc = s.scena;
    if (!sc.carte) sc.carte = this.unul(sc.oferta);
    sc.mima = this.ceiDeFata(s.echipe[sc.echipa]); // poate că între timp a venit ori a plecat cineva
    const k = CARTE.get(sc.carte);
    // Culoarea și cuvântul sunt mereu: ce n-a apucat să dea echipa pune jocul.
    if (!sc.dat.culoare) sc.dat.culoare = { v: CHEI_CULORI.indexOf(this.unul(k.culori)), de: null };
    if (!sc.dat.cuvant) sc.dat.cuvant = { v: this.cuvantPentru(k), de: null };
    s.cuvinte = s.cuvinte.concat(sc.dat.cuvant.v).slice(-60);
    for (const t of TREBURI) for (const id of sc[t]) this.jucator(id).roluri[t]++;
    const l = INDICII.filter(t => sc.dat[t]);
    sc.apar = {};
    l.forEach((t, i) => { sc.apar[t] = this.ms(700 + i * TIMP.indiciu); });
    this.trece('indicii', 1300 + l.length * TIMP.indiciu);
  }
  incepeMima() {
    const s = this.s, sc = s.scena, k = CARTE.get(sc.carte);
    // Jucătorii de probă n-au cum să iasă în față: ce ar face niște oameni în locul lor scrie pe ecran (cheile din MIME).
    if (sc.mima.every(id => this.jucator(id).bot)) {
      const motiv = Object.keys(k.m).sort((a, b) => k.m[b] - k.m[a]).map(m => MOTIV_MIMA[m]).find(x => x !== k.mima);
      sc.proba = [k.mima].concat(motiv || []);
    }
    this.trece('mima', TIMP.start + TIMP.mima);
    sc.start = this.ms(TIMP.start);
    if (sc.dat.sunet && this.jucator(sc.sunet[0]).bot) for (const ms of [4000, 14000, 24000]) s.boti.push({ la: s.la + sc.start + this.ms(ms + this.rnd() * 2500), id: sc.sunet[0], ce: 'suna' });
  }

  // ——— momelile: celelalte echipe primesc cărți care seamănă și pun una (când sunt doar două, câte două) ———
  incepeMomeala() {
    const s = this.s, sc = s.scena;
    const pun = s.echipe.filter(e => e.nr !== sc.echipa);
    const cate = !this.singuri() && pun.length === 2 ? 2 : 1, aproape = cate > 1 ? 4 : 3, mana = cate > 1 ? 6 : 5;
    const casa = Math.max(0, 4 - pun.length * cate); // pe masă sunt mereu cel puțin cinci cărți; ce lipsește pune jocul
    const acum = this.ceas.acum(), nota = id => asemanare(sc.carte, id) + this.rnd() * 0.15 - (acum - this.ultima(id) < 3 * 3600000 ? 0.35 : 0);
    const sus = this.scoate(pun.length * aproape + casa, nota), rest = this.scoate(pun.length * (mana - aproape), () => this.rnd());
    const maini = pun.map(() => []), dinCasa = this.amesteca(sus).sort((a, b) => (s.cine[a] || []).length - (s.cine[b] || []).length).slice(0, casa);
    // Dacă s-au întors cărți deja văzute, merg la echipele care nu le-au avut în mână.
    const imparte = (carti, plin) => {
      for (const id of this.amesteca(carti).sort((a, b) => (s.cine[b] || []).length - (s.cine[a] || []).length)) {
        const loc = pun.map((_, i) => i).filter(i => maini[i].length < plin), noi = loc.filter(i => !this.vazuta(pun[i].nr, id));
        maini[this.unul(noi.length ? noi : loc)].push(id);
      }
    };
    imparte(sus.filter(id => !dinCasa.includes(id)), aproape);
    imparte(rest, mana);
    s.momeli = { cate, casa: dinCasa, echipe: {} };
    pun.forEach((e, i) => { s.momeli.echipe[e.nr] = { carti: this.amesteca(maini[i]), alese: {} }; });
    this.trece('momeala', TIMP.momeala + (cate > 1 ? 8000 : 0));
    for (const e of pun) for (const id of e.membri) if (this.jucator(id).bot) s.boti.push({ la: s.la + this.ms(4000 + this.rnd() * 11000), id, ce: 'momeala' });
  }
  // Ce momeli are o echipă: cele mai atinse; la egalitate, cea atinsă prima. Ce lipsește alege jocul.
  momelile(m) {
    const nr = new Map();
    for (const [id, l] of Object.entries(m.alese)) for (const c of l) nr.set(c, (nr.get(c) || []).concat(id));
    const puse = [...nr].sort((a, b) => b[1].length - a[1].length).slice(0, this.s.momeli.cate).map(([carte, cine]) => ({ carte, cine }));
    const alte = m.carti.filter(c => !nr.has(c)).sort((a, b) => asemanare(this.s.scena.carte, b) - asemanare(this.s.scena.carte, a));
    while (puse.length < this.s.momeli.cate) puse.push({ carte: alte.shift(), cine: [] });
    return puse;
  }
  // Câți oameni din echipă și-au făcut treaba și câți sunt de față.
  catiDin(nr, gata) {
    const aici = this.s.echipe[nr].membri.filter(id => this.prezent(this.jucator(id)));
    return { cati: aici.filter(gata).length, din: aici.length };
  }
  auAles(nr) { const m = this.s.momeli.echipe[nr]; return this.catiDin(nr, id => (m.alese[id] || []).length >= this.s.momeli.cate); }
  auVotat(nr) { return this.catiDin(nr, id => this.s.masa.voturi[id] !== undefined); }

  // ——— votul: fiecare om votează, iar echipa răspunde cu cartea cea mai votată ———
  incepeVotul() {
    const s = this.s, sc = s.scena;
    const carti = [{ carte: sc.carte, echipa: sc.echipa, real: true }];
    for (const [nr, m] of Object.entries(s.momeli.echipe)) {
      const puse = this.momelile(m);
      for (const x of puse) carti.push({ carte: x.carte, echipa: Number(nr), real: false, cine: x.cine });
      this.puneLaVazute(Number(nr), m.carti.filter(id => !puse.some(x => x.carte === id)));
    }
    for (const carte of s.momeli.casa) carti.push({ carte, echipa: null, real: false, cine: [] });
    s.masa = { carti: this.amesteca(carti), voturi: {}, aplauze: {} };
    s.momeli = null;
    this.trece('vot', TIMP.vot);
    for (const p of this.votanti()) if (p.bot) s.boti.push({ la: s.la + this.ms(3500 + this.rnd() * 13000), id: p.id, ce: 'vot' });
    if (this.istoric) for (const x of s.masa.carti) this.istoric.noteaza('carte:' + x.carte);
  }
  celelalte() { return this.s.echipe.filter(e => e.nr !== this.s.scena.echipa); }
  votanti() { return this.s.jucatori.filter(p => p.echipa !== null && p.echipa !== this.s.scena.echipa); }
  // Voturile unei echipe, pe cărți. Voturile stau în ordinea în care au venit, deci și cărțile.
  numara(nr) {
    const cate = new Map();
    for (const [id, k] of Object.entries(this.s.masa.voturi)) if (this.s.echipe[nr].membri.includes(id)) cate.set(k, (cate.get(k) || 0) + 1);
    return cate;
  }
  raspunsul(nr) { // cartea cea mai votată; la egalitate, cea votată prima
    const cate = this.numara(nr);
    let ales = null;
    for (const [k, n] of cate) if (ales === null || n > cate.get(ales)) ales = k;
    return ales;
  }
  verificaVoturile() {
    if (!this.votanti().every(x => this.s.masa.voturi[x.id] !== undefined || !this.prezent(x))) return;
    // Au votat toți. Unde echipa nu e de o părere, mai au câteva secunde să se sfătuiască.
    this.scurteaza(this.celelalte().every(e => this.numara(e.nr).size < 2) ? RAGAZ.vot : RAGAZ.sfat);
  }

  // ——— dezvăluirea și punctele, ca la Dixit ———
  //   au ghicit unele echipe, dar nu toate → câte 3 puncte pentru ele și 3 pentru echipa de pe scenă
  //   au ghicit toate ori niciuna → scena nu ia nimic, iar celelalte iau câte 2
  //   în plus, fiecare echipă ia câte un punct de la fiecare echipă păcălită de momeala ei
  dezvaluie() {
    const s = this.s, sc = s.scena, m = s.masa;
    const real = m.carti.findIndex(x => x.real);
    // O echipă care n-a votat n-a ghicit și nu ia nimic; una din care n-a mai rămas nimeni nu se pune la socoteală.
    const raspunsuri = this.celelalte().map(e => ({ e: e.nr, la: this.raspunsul(e.nr) })).filter(x => x.la !== null || this.catiDin(x.e, () => true).din);
    const gasit = raspunsuri.filter(x => x.la === real).length, total = raspunsuri.length, votat = raspunsuri.filter(x => x.la !== null);
    const cum = !votat.length ? 'gol' : !gasit ? 'niciuna' : gasit === total ? 'toate' : 'unele';
    const plus = s.echipe.map(e => {
      const r = votat.find(x => x.e === e.nr), carte = cum === 'unele' ? (e.nr === sc.echipa || (r && r.la === real) ? 3 : 0) : r ? 2 : 0;
      const momeli = votat.filter(x => x.la !== real && m.carti[x.la].echipa === e.nr).length;
      return { carte, momeli, tot: carte + momeli };
    });
    const inainte = s.echipe.map(e => e.puncte);
    for (const e of s.echipe) e.puncte += plus[e.nr].tot;
    for (const x of votat) if (x.la === real) s.echipe[x.e].gasite++;
    const oameni = m.carti.map(() => 0);
    for (const [id, k] of Object.entries(m.voturi)) { const p = this.jucator(id); oameni[k]++; if (p) { p.voturi++; if (k === real) p.gasite++; } }
    m.carti.forEach((x, k) => { if (!x.real && x.echipa !== null) s.fapte.momeli.push({ carte: x.carte, echipa: x.echipa, cine: x.cine, echipe: votat.filter(y => y.la === k).length, oameni: oameni[k] }); });
    const { culoare, cuvant } = sc.dat;
    s.fapte.scene.push({ echipa: sc.echipa, carte: sc.carte, gasit, total, cum, cuvant: cuvant.v, deCuvant: cuvant.de, culoare: culoare.v, mima: sc.mima, aplauze: 0, public: this.votanti().length });
    // Momelile pe care nu le-a crezut nimeni cad toate odată; apoi vin pe rând cele care au păcălit, iar la urmă cartea adevărată.
    const alese = k => votat.filter(x => x.la === k).length, restul = m.carti.map((_, k) => k).filter(k => k !== real);
    const ordine = [restul.filter(k => !alese(k))].filter(l => l.length).concat(restul.filter(alese).sort((a, b) => alese(a) - alese(b)).map(k => [k]), [[real]]);
    const cand = ordine.map((_, i) => this.ms(TIMP.alegeri + i * TIMP.dezvaluire)), ultima = TIMP.alegeri + (ordine.length - 1) * TIMP.dezvaluire;
    s.rezultat = { real, raspunsuri, gasit, total, cum, plus, inainte, ordine, cand, poveste: this.ms(ultima + TIMP.raspuns) };
    this.trece('dezvaluire', ultima + TIMP.raspuns + TIMP.poveste);
    for (const p of this.votanti()) if (p.bot && this.rnd() < 0.7) s.boti.push({ la: s.la + this.ms(ultima + 3000 + this.rnd() * 8000), id: p.id, ce: 'aplauze' });
  }
  dupaRunda() {
    const s = this.s, sc = s.scena;
    s.arse.push(...s.masa.carti.map(x => x.carte));
    this.puneLaVazute(sc.echipa, sc.oferta.filter(id => id !== sc.carte));
    const urm = s.ordine.findIndex((nr, i) => i > s.pas && !this.plecata(nr));
    if (urm > 0) this.incepeRunda(urm); else this.trece('clasament', TIMP.clasament);
  }
  clasament() { return this.s.echipe.slice().sort((a, b) => b.puncte - a.puncte || b.gasite - a.gasite || a.nr - b.nr); }

  // ——— Chemarea: ultima echipă cheamă un om de la alta, iar în locul lui pleacă cine se oferă ———
  poateChema() {
    return !this.singuri() && this.s.echipe.every(e => e.membri.length > 1) && this.clasament().pop().membri.some(id => this.prezent(this.jucator(id)));
  }
  // Cine cheamă: pe rând, dintre cei prezenți.
  randul(e) {
    const aici = e.membri.filter(id => this.prezent(this.jucator(id))), lista = aici.length ? aici : e.membri;
    return lista[e.randChemare++ % lista.length];
  }
  incepeChemarea() {
    const e = this.clasament().pop();
    this.s.scena = this.s.masa = this.s.rezultat = null;
    this.s.chemare = { pas: 'alege', echipa: e.nr, cine: this.randul(e), sugestii: {}, chemat: null, la: null, pleaca: null };
    this.trece('chemare', TIMP.chemare);
    const cine = this.jucator(this.s.chemare.cine);
    if (cine.bot) this.s.boti.push({ la: this.s.la + this.ms(4000 + this.rnd() * 5000), id: cine.id, ce: 'cheama' });
    this.s.boti.push({ la: this.s.pana - this.ms(TARZIU) + 30, id: null, ce: 'trezeste' }); // telefoanele află că poate chema oricine
  }
  poateChemaEl(id) {
    const c = this.jucator(this.s.chemare.cine);
    return id === this.s.chemare.cine || !c || c.bot || !this.prezent(c) || this.s.pana - this.acum() < this.ms(TARZIU);
  }
  cheama(id) {
    const c = this.s.chemare;
    const p = this.jucator(id);
    if (!p || p.echipa === null || p.echipa === c.echipa) throw new EroareJoc('Alege pe cineva din altă echipă.', 'Pick someone from another team.');
    c.chemat = p.id;
    c.la = p.echipa;
    c.pas = 'oferta';
    this.trece('chemare', TIMP.oferta);
    const boti = this.s.echipe[c.echipa].membri.map(x => this.jucator(x)).filter(x => x.bot);
    if (boti.length) this.s.boti.push({ la: this.s.la + this.ms(9000 + this.rnd() * 5000), id: this.unul(boti).id, ce: 'merg' });
  }
  pasChemare() {
    const c = this.s.chemare;
    if (c.pas === 'alege') {
      const nr = {};
      for (const id of Object.values(c.sugestii)) nr[id] = (nr[id] || 0) + 1;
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
    const s = this.s, t = {}, scene = s.fapte.scene;
    const ochi = s.jucatori.filter(p => p.voturi).sort((a, b) => b.gasite - a.gasite || a.voturi - b.voturi)[0];
    if (ochi && ochi.gasite) t.ochi = { cine: [ochi.id], gasite: ochi.gasite, din: ochi.voturi };
    const vulpe = s.fapte.momeli.slice().sort((a, b) => b.echipe - a.echipe || b.oameni - a.oameni)[0];
    if (vulpe && vulpe.echipe) t.vulpe = { cine: vulpe.cine, echipa: vulpe.echipa, carte: vulpe.carte, cate: vulpe.echipe };
    const mima = scene.filter(x => x.aplauze).sort((a, b) => b.aplauze / b.public - a.aplauze / a.public)[0];
    if (mima) t.mima = { cine: mima.mima, echipa: mima.echipa, carte: mima.carte, aplauze: mima.aplauze };
    // Cuvântul serii: din scena care a împărțit sala cel mai aproape de jumătate.
    const jumatate = x => Math.abs(x.gasit / x.total - 0.5);
    const cuvant = scene.filter(x => x.cum === 'unele' && x.deCuvant).sort((a, b) => jumatate(a) - jumatate(b))[0];
    if (cuvant) t.cuvant = { cine: [cuvant.deCuvant], cuvant: cuvant.cuvant, gasit: cuvant.gasit, total: cuvant.total };
    s.titluri = t;
    s.scena = s.masa = s.rezultat = null;
    this.trece('final', 0);
  }

  // ——— ce poate face un telefon ———
  actiune(id, tip, d) {
    const p = this.jucator(id);
    if (!p) throw new EroareJoc('Nu te mai recunosc. Reîncarcă pagina.', 'I don’t recognize you anymore. Reload the page.');
    d = d && typeof d === 'object' ? d : {};
    if (!Object.prototype.hasOwnProperty.call(ACTIUNI, tip)) throw new EroareJoc('Nu știu ce vrei să faci.', 'I don’t know what you’re trying to do.');
    if (d.nr !== undefined && d.nr !== this.s.nr) throw new EroareJoc('Prea târziu: jocul a mers mai departe.', 'Too late: the game has moved on.');
    const r = ACTIUNI[tip].call(this, p, d) || {};
    if (RAPIDE.has(tip)) return r; // sunetele și saluturile pleacă pe drumul lor scurt, fără să trimită iar toată starea
    this.programeaza();
    this.schimbare();
    return r;
  }
  echipaLui(p) {
    const e = p.echipa === null ? null : this.s.echipe[p.echipa];
    if (!e) throw new EroareJoc('Intri în joc de la runda următoare.', 'You’ll join the game from the next round.');
    return e;
  }
  inFaza(f) { if (f !== this.s.faza) throw new EroareJoc('Prea târziu: jocul a mers mai departe.', 'Too late: the game has moved on.'); }
  culise(p, ce) { // are voie telefonul acesta să dea indiciul?
    this.inFaza('culise');
    if (!this.s.scena.carte) throw new EroareJoc('Întâi se alege cartea.', 'The card has to be picked first.');
    if (!this.treburile(p.id).includes(ce)) throw new EroareJoc('Indiciul acesta îl dă altcineva.', 'Someone else gives this clue.');
  }

  curataCuvant(text) {
    let t = String(text || '').normalize('NFC').replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț')
      .replace(/[\u0000-\u001f\u007f.!?,;:„”"“…()]/g, '').trim();
    if (!t) throw new EroareJoc('Scrie un cuvânt.', 'Write a word.');
    if (/\s/.test(t)) throw new EroareJoc('Un singur cuvânt, fără spații.', 'Just one word, no spaces.');
    if (!/^\p{L}[\p{L}'’-]*$/u.test(t)) throw new EroareJoc('Cuvântul are doar litere.', 'The word can only have letters.');
    if (t.length > 16) throw new EroareJoc('Cuvântul e prea lung: cel mult 16 litere.', 'The word is too long: 16 letters at most.');
    if (NUME_PROPRII.includes(faraSemne(t))) throw new EroareJoc('Fără nume proprii: nu toți știu povestea.', 'No proper names: not everyone knows the story.');
    const toana = this.toana();
    if (toana && toana.maxLitere && t.length > toana.maxLitere) throw new EroareJoc('Porunca regelui: cel mult trei litere.', 'The king’s order: three letters at most.');
    if (toana && toana.litera && faraSemne(t)[0] !== faraSemne(this.s.scena.toana.litera)) throw new EroareJoc(`Porunca regelui: cuvântul începe cu ${this.s.scena.toana.litera}.`, `The king’s order: the word starts with ${this.s.scena.toana.litera}.`);
    t = t.toLocaleLowerCase('ro');
    return t[0].toLocaleUpperCase('ro') + t.slice(1);
  }

  // ——— jucătorii de probă ———
  // Ei nu văd mima, așa că se prefac: știu cât de mult seamănă cărțile și greșesc cam ca oamenii.
  cuvantPentru(k) {
    const t = this.toana(), l = this.s.limba;
    const noi = (a, scris) => { const r = a.filter(c => !this.s.cuvinte.includes(scris(c))); return r.length ? r : a; };
    if (t && t.ex) return this.unul(noi(inLimba(l, () => t.ex), c => c));
    let toate = noi(CUVINTE, c => c[l]);
    if (t && t.litera) {
      const cu = toate.filter(c => faraSemne(c[l])[0] === faraSemne(this.s.scena.toana.litera));
      if (cu.length) toate = cu;
    }
    return this.unul(toate.map(c => [c[l], cos(c.m, k.m)]).sort((a, b) => b[1] - a[1]).slice(0, 5))[0];
  }
  sunetPentru(k) {
    const id = this.unul([].concat(...Object.keys(k.m).map(m => [].concat(...Array(k.m[m]).fill(MOTIV_SUNET[m])))));
    return SUNETE.findIndex(x => x.id === id);
  }
  faBot({ id, ce }) {
    const s = this.s, sc = s.scena, p = id ? this.jucator(id) : null;
    if (id && (!p || p.echipa === null)) return;
    switch (ce) {
      case 'votProba': this.votProba(p, this.rnd() < 0.6 ? s.tutorial.carti.indexOf(PILDE[s.tutorial.pilda].carte) : Math.floor(this.rnd() * s.tutorial.carti.length)); break;
      case 'alege': if (!sc.carte) this.alegeCartea(this.unul(sc.oferta)); break;
      case 'culoare': case 'cuvant': case 'sunet': { // cei mai mulți se gândesc la cartea lor; unii o iau pe departe
        if (sc.dat[ce]) break;
        const k = CARTE.get(this.rnd() < 0.8 ? sc.carte : this.unul(SURORI[sc.carte].slice(0, 6)));
        this.da(ce, ce === 'culoare' ? CHEI_CULORI.indexOf(this.unul(k.culori)) : ce === 'cuvant' ? this.cuvantPentru(k) : this.sunetPentru(k), id);
        break;
      }
      case 'suna': this.emit('sunet', sc.dat.sunet.v); break;
      case 'momeala': {
        const m = s.momeli.echipe[p.echipa];
        m.alese[id] = m.carti.map(c => [asemanare(sc.carte, c) + this.clopot() * 0.22, c]).sort((a, b) => b[0] - a[0]).slice(0, s.momeli.cate).map(x => x[1]);
        this.verificaMomelile();
        break;
      }
      case 'vot': {
        const note = s.masa.carti.map(x => (!x.real && x.echipa === p.echipa ? -99 : (x.real ? sc.limpede : asemanare(sc.carte, x.carte)) + this.clopot() * 0.34));
        ACTIUNI.vot.call(this, p, { k: note.indexOf(Math.max(...note)) });
        break;
      }
      case 'aplauze': ACTIUNI.aplauze.call(this, p, { n: 1 + Math.floor(this.rnd() * 5) }); break;
      case 'cheama': this.cheama(this.unul(s.jucatori.filter(x => x.echipa !== null && x.echipa !== p.echipa)).id); break;
      case 'merg': if (s.chemare.pas === 'oferta') this.pleaca(p); break;
      default:
    }
  }
  verificaMomelile() {
    if (Object.keys(this.s.momeli.echipe).every(nr => { const a = this.auAles(nr); return a.cati === a.din; })) this.scurteaza(RAGAZ.momeala);
  }

  // ——— ce văd ecranul mare și telefoanele ———
  timpi() { const s = this.s; return { acum: this.ceas.acum(), faza: s.faza, nr: s.nr, la: s.la, pana: s.pana, pauza: s.pauza }; }
  echipePublic() {
    return this.s.echipe.map(e => ({ nr: e.nr, nume: e.nume, breasla: e.breasla, culoare: e.culoare, membri: e.membri, puncte: e.puncte, gasite: e.gasite }));
  }
  // Porunca regelui pleacă fără text: fiecare telefon o scrie în limba lui (`porunca`, în comun.js).
  toanaPublica(t) {
    if (!t) return null;
    const x = TOANE.find(y => y.id === t.id);
    return { id: x.id, la: x.la, litera: t.litera, maxLitere: x.maxLitere };
  }
  tutorialPublic() { const t = this.s.tutorial; return { pilda: t.pilda, carti: t.carti, incalzire: t.incalzire, pasi: TUTORIAL.map(x => this.ms(x)) }; }
  // Ce poate vedea oricine din scenă. Cartea nu e aici niciodată, iar indiciile abia când e rândul lor.
  scenaPublica() {
    const s = this.s, sc = s.scena;
    const v = { echipa: sc.echipa, mima: sc.mima, alege: sc.alege, culoare: sc.culoare, cuvant: sc.cuvant, sunet: sc.sunet, toana: this.toanaPublica(sc.toana), sorti: this.ms(TIMP.sorti), ales: sc.ales, apar: sc.apar, start: sc.start, proba: sc.proba };
    if (s.faza === 'culise') v.gata = INDICII.filter(t => sc.dat[t]); else v.dat = sc.dat;
    return v;
  }

  vedereEcran() {
    const s = this.s, sc = s.scena, m = s.masa;
    const v = {
      ...this.timpi(), limba: s.limba, ture: s.ture, tura: s.tura, cate: s.cate, bresle: this.cateBresle(),
      jucatori: s.jucatori.map(p => ({ id: p.id, nume: p.nume, animal: p.animal, bot: p.bot, breasla: p.breasla, echipa: p.echipa, aici: this.prezent(p) })),
      echipe: this.echipePublic(), ordine: s.ordine, pas: s.pas,
    };
    if (s.faza === 'tutorial') v.tutorial = { ...this.tutorialPublic(), voturi: s.tutorial.voturi };
    if (sc) v.scena = { ...this.scenaPublica(), strigare: sc.strigare };
    if (s.faza === 'momeala') v.momeala = { cate: s.momeli.cate, echipe: Object.keys(s.momeli.echipe).map(nr => ({ nr: Number(nr), ...this.auAles(nr) })),
      // toate cărțile dintre care vor ieși cele de la vot, în ordine alfabetică: ecranul aduce desenele dinainte, fără să știe care e cea adevărată
      deAdus: [sc.carte, ...s.momeli.casa, ...[].concat(...Object.values(s.momeli.echipe).map(m => m.carti))].sort() };
    if (m) {
      v.masa = { carti: m.carti.map(x => x.carte) };
      if (s.faza === 'vot') v.masa.echipe = this.celelalte().map(e => ({ nr: e.nr, ...this.auVotat(e.nr) }));
      else if (s.faza === 'dezvaluire') {
        v.masa.ale = m.carti.map(x => x.echipa);
        v.rezultat = s.rezultat;
      }
    }
    if (s.faza === 'chemare') v.chemare = { ...s.chemare, sugestii: undefined };
    if (s.faza === 'final') { v.titluri = s.titluri; v.scene = s.fapte.scene; }
    return v;
  }

  vedereJucator(id) {
    const s = this.s, sc = s.scena, m = s.masa;
    const p = this.jucator(id);
    if (!p) return null;
    const om = x => { const o = this.jucator(x); return o ? { id: o.id, nume: o.nume, animal: o.animal, echipa: o.echipa, bot: o.bot || undefined, lipsa: this.prezent(o) ? undefined : true } : null; };
    const v = { ...this.timpi(), eu: { id: p.id, nume: p.nume, animal: p.animal, echipa: p.echipa, breasla: p.breasla }, limba: s.limba, ture: s.ture, tura: s.tura };
    if (this.inTabara()) {
      const n = this.cateBresle();
      v.total = s.jucatori.length;
      v.bresle = n;
      v.marimi = Array.from({ length: n }, (_, b) => s.jucatori.filter(x => x.breasla === b).length);
      v.colegi = n ? s.jucatori.filter(x => x.breasla === p.breasla && x !== p).map(x => om(x.id)) : [];
      return v;
    }
    const e = p.echipa === null ? null : s.echipe[p.echipa];
    if (!e) return v;
    v.echipa = { nr: e.nr, nume: e.nume, breasla: e.breasla, culoare: e.culoare, puncte: e.puncte };
    v.colegi = e.membri.map(om).filter(Boolean);
    v.echipe = s.echipe.map(x => ({ nr: x.nr, nume: x.nume, breasla: x.breasla, culoare: x.culoare, puncte: x.puncte, gasite: x.gasite }));
    if (s.faza === 'tutorial') { v.tutorial = this.tutorialPublic(); v.vot = s.tutorial.voturi[id] === undefined ? null : s.tutorial.voturi[id]; return v; }
    if (sc) {
      v.scena = this.scenaPublica();
      v.scena.oameni = [...new Set([].concat(sc.mima, ...TREBURI.map(t => sc[t])))].map(om).filter(Boolean);
      v.rol = TREBURI.filter(t => sc[t].includes(id));
      v.peScena = sc.echipa === e.nr;
    }
    if (v.peScena) v.carte = sc.carte; // toată echipa de pe scenă știe cartea
    switch (s.faza) {
      case 'culise':
        if (v.peScena) Object.assign(v, { oferta: sc.oferta, dat: sc.dat, treburi: this.treburile(id) });
        break;
      case 'momeala':
        if (s.momeli.echipe[e.nr]) v.momeala = { ...s.momeli.echipe[e.nr], cate: s.momeli.cate };
        break;
      case 'vot':
        v.masa = { carti: m.carti.map(x => x.carte) };
        if (v.peScena) {
          v.direct = m.carti.map((_, k) => Object.values(m.voturi).filter(x => x === k).length);
          v.real = m.carti.findIndex(x => x.real);
        } else {
          v.aleNoastre = m.carti.map((x, k) => (!x.real && x.echipa === e.nr ? k : -1)).filter(k => k >= 0);
          v.vot = m.voturi[id] === undefined ? null : m.voturi[id];
          const cate = this.numara(e.nr), max = Math.max(...cate.values());
          v.voturi = {}; // ale colegilor, ca echipa să se poată sfătui
          for (const x of e.membri) if (m.voturi[x] !== undefined) v.voturi[x] = m.voturi[x];
          v.raspuns = this.raspunsul(e.nr);
          v.egal = [...cate.values()].filter(n => n === max).length > 1;
        }
        break;
      case 'dezvaluire': {
        const r = s.rezultat, al = r.raspunsuri.find(x => x.e === e.nr);
        v.masa = { carti: m.carti.map(x => x.carte), ale: m.carti.map(x => x.echipa) };
        v.rezultat = { real: r.real, gasit: r.gasit, total: r.total, cum: r.cum, plus: r.plus[e.nr], raspuns: al ? al.la : null };
        v.vot = m.voturi[id] === undefined ? null : m.voturi[id];
        v.dezvaluit = s.la + r.cand[r.cand.length - 1] + this.ms(1200); // până atunci telefonul tace, ca surpriza să fie pe ecran
        v.aplauze = m.aplauze[id] || 0;
        break;
      }
      case 'chemare': {
        const c = s.chemare;
        v.chemare = { pas: c.pas, echipa: c.echipa, cine: c.cine, chemat: om(c.chemat), la: c.la, pleaca: om(c.pleaca) };
        if (e.nr === c.echipa && c.pas === 'alege') {
          v.oameni = s.jucatori.filter(x => x.echipa !== null && x.echipa !== e.nr).map(x => om(x.id));
          v.sugestii = c.sugestii;
          v.potAlege = this.poateChemaEl(id);
        }
        break;
      }
      case 'final': {
        const l = this.clasament(), t = s.titluri || {};
        v.loc = 1 + l.filter(x => x.puncte > e.puncte || (x.puncte === e.puncte && x.gasite > e.gasite)).length; // la egalitate deplină, același loc
        v.din = l.length;
        v.titluri = ['mima', 'cuvant', 'ochi', 'vulpe'].filter(x => t[x] && t[x].cine.includes(id));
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
    if (!salvat || !salvat.s || salvat.s.versiune !== 3 || !Array.isArray(salvat.s.jucatori)) throw new Error('Jocul salvat nu se potrivește.');
    const s = JSON.parse(JSON.stringify(salvat.s));
    const inJoc = [...(s.scena ? s.scena.oferta : []), ...(s.momeli ? [...s.momeli.casa, ...Object.values(s.momeli.echipe).flatMap(m => m.carti)] : []), ...(s.masa ? s.masa.carti.map(x => x.carte) : [])];
    if ([...s.pachet, ...(s.vazute || []), ...s.arse, ...inJoc].some(id => !CARTE.has(id))) throw new Error('Cărțile s-au schimbat între timp.');
    // jocuri salvate înainte de 23 decembrie 2026
    if (!s.vazute) Object.assign(s, { vazute: [], cine: {}, pachet: s.pachet.filter(id => !inJoc.includes(id)) });
    for (const p of s.jucatori) if (p.roluri.alege === undefined) p.roluri.alege = p.roluri.mima || 0; // pe atunci mima unul singur, care alegea și cartea
    if (s.scena && !s.scena.alege) Object.assign(s.scena, { alege: s.scena.mima, mima: s.echipe[s.scena.echipa].membri.slice() });
    if (!LIMBI[s.limba]) s.limba = 'ro';
    if (s.scena && typeof s.scena.proba === 'string') s.scena.proba = null;
    this.s = s;
    const acum = this.ceas.acum();
    for (const p of s.jucatori) if (!p.bot && !p.plecat) p.plecat = acum;
    if (!s.pauza) this.mutaTimpul(Math.max(0, acum - salvat.la));
    if (s.pana && !s.pauza && s.pana - acum < 6000) s.pana = acum + 6000; // răgaz cât se leagă telefoanele din nou
    this.programeaza();
  }
}

// ——— faptele jucătorilor ———
const RAPIDE = new Set(['suna', 'salut']); // nu schimbă ce văd ceilalți în stare, deci nu o retrimit
const ACTIUNI = {
  muta(p, d) { this.muta(p, d.breasla); },
  salut(p) { // un bună ziua din tabără: animalul tău sare pe ecranul mare
    const t = this.ceas.acum();
    if (!this.inTabara() || t - (this.saluturi.get(p.id) || 0) < 450) return;
    this.saluturi.set(p.id, t);
    this.emit('salut', p.id);
  },
  // În culise: unul alege cartea echipei, apoi fiecare dă indiciul care i-a căzut la sorți.
  alege(p, d) {
    this.inFaza('culise');
    const sc = this.s.scena;
    if (!sc.alege.includes(p.id)) throw new EroareJoc('Cartea o alege altcineva din echipă.', 'Someone else on your team picks the card.');
    if (sc.carte) throw new EroareJoc('Cartea e aleasă deja.', 'The card has already been picked.');
    if (!sc.oferta.includes(d.carte)) throw new EroareJoc('Alege una dintre cele trei cărți.', 'Pick one of the three cards.');
    this.alegeCartea(d.carte);
  },
  culoare(p, d) {
    const c = Number(d.c);
    this.culise(p, 'culoare');
    if (!CHEI_CULORI[c]) throw new EroareJoc('Alege una dintre culori.', 'Pick one of the colors.');
    this.da('culoare', c, p.id);
  },
  cuvant(p, d) {
    this.culise(p, 'cuvant');
    this.da('cuvant', this.curataCuvant(d.text), p.id);
  },
  sunet(p, d) {
    const k = Number(d.k);
    this.culise(p, 'sunet');
    if (!SUNETE[k]) throw new EroareJoc('Alege unul dintre sunete.', 'Pick one of the sounds.');
    this.da('sunet', k, p.id);
  },
  suna(p) { // în timpul mimei, sunetul echipei se poate repeta
    this.inFaza('mima');
    const s = this.s, sc = s.scena, t = this.ceas.acum();
    if (!sc.dat.sunet || !sc.sunet.includes(p.id)) throw new EroareJoc('Sunetul îl are altcineva.', 'Someone else has the sound.');
    if (this.acum() < s.la + sc.start || t - (this.saluturi.get(p.id) || 0) < 350) return;
    this.saluturi.set(p.id, t);
    this.emit('sunet', sc.dat.sunet.v);
  },
  momeala(p, d) {
    this.inFaza('momeala');
    const m = this.s.momeli.echipe[this.echipaLui(p).nr];
    if (!m) throw new EroareJoc('Cine e pe scenă nu pune carte falsă.', 'The team on stage doesn’t add a false card.');
    m.alese[p.id] = [...new Set((Array.isArray(d.carti) ? d.carti : []).filter(c => m.carti.includes(c)))].slice(0, this.s.momeli.cate);
    this.verificaMomelile();
  },
  vot(p, d) {
    const k = Number(d.k);
    if (this.s.faza === 'tutorial') { this.votProba(p, k); return; }
    this.inFaza('vot');
    const m = this.s.masa, e = this.echipaLui(p);
    if (!Number.isInteger(k) || !m.carti[k]) throw new EroareJoc('Alege una dintre cărți.', 'Pick one of the cards.');
    if (e.nr === this.s.scena.echipa) throw new EroareJoc('Echipa de pe scenă știe cartea, deci nu votează.', 'The team on stage knows the card, so it doesn’t vote.');
    if (!m.carti[k].real && m.carti[k].echipa === e.nr) throw new EroareJoc('Cartea aceasta ați pus-o voi.', 'That one is your own card.');
    if (m.voturi[p.id] === k) return;
    delete m.voturi[p.id]; // votul schimbat trece la coadă: la egalitate contează ordinea
    m.voturi[p.id] = k;
    this.verificaVoturile();
  },
  aplauze(p, d) {
    if (this.s.faza !== 'dezvaluire') return;
    const m = this.s.masa;
    if (p.echipa === this.s.scena.echipa) return;
    const n = Math.max(0, Math.min(10 - (m.aplauze[p.id] || 0), Math.round(Number(d.n)) || 0));
    if (!n) return;
    m.aplauze[p.id] = (m.aplauze[p.id] || 0) + n;
    this.s.fapte.scene[this.s.fapte.scene.length - 1].aplauze += n;
    this.emit('aplauze', n);
  },
  propune(p, d) {
    this.inFaza('chemare');
    const c = this.s.chemare, x = this.jucator(d.jucator);
    if (c.pas === 'alege' && p.echipa === c.echipa && x && x.echipa !== p.echipa) c.sugestii[p.id] = x.id;
  },
  cheama(p, d) {
    this.inFaza('chemare');
    const c = this.s.chemare;
    if (c.pas !== 'alege' || p.echipa !== c.echipa) throw new EroareJoc('Acum nu chemi tu.', 'It’s not your turn to call someone.');
    if (!this.poateChemaEl(p.id)) throw new EroareJoc(`Acum cheamă ${this.jucator(c.cine).nume}.`, `Right now ${this.jucator(c.cine).nume} is calling.`);
    this.cheama(d.jucator);
  },
  merg(p) {
    this.inFaza('chemare');
    const c = this.s.chemare;
    if (c.pas !== 'oferta' || p.echipa !== c.echipa) throw new EroareJoc('A plecat deja altcineva.', 'Someone else has already gone.');
    this.pleaca(p);
  },
};

const api = { Joc, EroareJoc, TIMP, RAGAZ, TREBURI, asemanare };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).joc = api;
})();
