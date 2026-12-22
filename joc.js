'use strict';
// Motorul jocului: echipe, roluri, tutorial, scene, momeli, voturi, puncte, Chemare și încheiere.
// Merge la fel pe calculator (serverul local, probele) și în browserul ecranului mare (site-ul de pe internet).
//
// O rundă: culise (cine mimează își alege cartea) → spectacol (mima pe viu, cu lumini și sunete de pe telefoane)
// → cuvânt → momeală → vot → dezvăluire. Doar cine mimează știe cartea; toți ceilalți ghicesc.
//
// Toată starea e în `this.s`, din date simple: așa se poate salva și relua oricând. Timpul curge dintr-un
// singur loc (`programeaza`): fiecare fază are un sfârșit (`pana`), iar jucătorii de probă au o listă de fapte.
(function () {
const NODE = typeof module === 'object' && !!module.exports;
const { ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, SUNETE, MOTIV_SUNET, MOTIV_POZA, TOANE, STRIGARI, TUTORIAL, PILDE, INCALZIRI, PETALE, petale, NUME_BOTI, NUME_PROPRII } = NODE ? require('./continut') : TREI.continut;
const { CARTI } = NODE ? require('./carti') : TREI.carti;
const { SURORI } = NODE ? require('./surori') : TREI.surori;

const CARTE = new Map(CARTI.map(k => [k.id, k]));
const NUME_CULORI = Object.keys(CULORI);
const MAX_JUCATORI = 36;

// Cât ține fiecare fază, în milisecunde. Toate se pot scurta (Spațiu) ori lungi (+15 s).
const TIMP = {
  culise: 38000, // cine mimează își alege cartea și urcă pe scenă; „Sunt gata” scurtează
  start: 3800, // 3, 2, 1
  spectacol: 25000,
  pauzaBis: 2800,
  bis: 12500,
  cuvant: 13000,
  cuvantSpus: 4400, // cât rămâne cuvântul singur pe ecran
  momeala: 32000,
  vot: 32000,
  dezvaluire: 2200, // cât ține fiecare momeală
  poveste: 18000, // cartea adevărată, povestea și punctele
  clasament: 9500,
  chemare: 26000,
  oferta: 20000,
  schimb: 6500,
};
const TARZIU = 10000; // la Chemare alege unul singur, iar în ultimele secunde oricine din echipă

// Cine ce face pe scenă, după câți sunt în echipă. Cei în plus mimează și ei, apoi se dublează ajutoarele.
const TREBURI = ['mima', 'lumini', 'sunete', 'cuvant'];
const ROLURI = {
  1: [['mima']],
  2: [['mima'], ['lumini', 'sunete', 'cuvant']],
  3: [['mima'], ['lumini', 'cuvant'], ['sunete']],
  4: [['mima'], ['lumini'], ['sunete'], ['cuvant']],
};
const IN_PLUS = [['mima'], ['mima'], ['sunete'], ['lumini'], ['cuvant']];
const roluriPentru = n => ROLURI[Math.min(4, n)].concat(Array.from({ length: Math.max(0, n - 4) }, (_, i) => IN_PLUS[Math.min(i, IN_PLUS.length - 1)]));

// Desene fără oameni, animale ori mișcare: cel mult una din cele trei cărți oferite celui care mimează.
const GRELE = new Set('lampa toiag lana ulcioare topor norul roti prag mere lacrimi stalp steaua usa nunta abur cetatea curcubeu funia zapada paineape treifire inima cetatemunte poarta tunica candele scanteia ancora trepte snopi'.split(' '));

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
      versiune: 2, faza: 'tabara', nr: 1, la: ceas.acum(), pana: null, pauza: null,
      jucatori: [], cate: 0, ture: 2, tureAlese: 0, jocuri: 0, // la „cate” și „tureAlese”, 0 = cât trebuie
      tura: 0, ordine: [], pas: 0, echipe: [], pachet: [], arse: [],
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
      id: codNou(6), token: codNou(18), nume, animal: a.id, bot, breasla: null, ales: false, echipa: null, plecat: bot ? null : this.ceas.acum(),
      roluri: { mima: 0, lumini: 0, sunete: 0, cuvant: 0 }, gasite: 0, voturi: 0,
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

  // ——— tabăra: câte echipe și cine unde ———
  cateBresle() { // 0 = fiecare singur
    const n = this.s.jucatori.length, c = this.s.cate;
    if (c === 1 && n <= 7) return 0;
    if (c >= 3) { const m = Math.min(c, Math.floor(n / 2)); return m >= 3 ? m : 0; }
    return n <= 5 ? 0 : n <= 11 ? 3 : n <= 17 ? 4 : n <= 22 ? 5 : 6;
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
    if (!this.inTabara() || !n) throw new EroareJoc('Acum nu se poate schimba echipa.');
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
      case 'ture': if (this.inTabara()) s.tureAlese = [1, 2, 3].includes(Number(d.n)) ? Number(d.n) : 0; break;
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
    if (s.scena && s.scena.start && s.faza === 'spectacol') s.scena.start += d;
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
    if (!this.inTabara()) throw new EroareJoc('Jocul a început deja.');
    // Cine a plecat de mai mult de două minute nu e pus în echipe; dacă revine, intră în cea mai mică.
    const aici = s.jucatori.filter(p => this.prezent(p) || (p.plecat && this.ceas.acum() - p.plecat < 120000));
    if (aici.length < 3) throw new EroareJoc('E nevoie de cel puțin trei jucători. Pentru o probă, adaugă jucători de probă.');
    const n = this.cateBresle();
    const echipa = (nr, breasla, nume, culoare, membri) => ({ nr, breasla, nume, culoare, membri: membri.map(p => p.id), puncte: 0, gasite: 0, randDublu: 0, randChemare: 0 });
    const grupe = n ? BRESLE.slice(0, n).map((b, i) => ({ b: i, nume: b.nume, culoare: b.culoare, oameni: aici.filter(p => p.breasla === i) })).filter(g => g.oameni.length)
      : aici.map((p, i) => ({ b: null, nume: p.nume, culoare: CULORI_SINGUR[i % CULORI_SINGUR.length], oameni: [p] }));
    if (grupe.length < 3) throw new EroareJoc('E nevoie de cel puțin trei echipe cu oameni în ele.');
    s.echipe = grupe.map((g, i) => echipa(i, g.b, g.nume, g.culoare, g.oameni));
    for (const p of s.jucatori) Object.assign(p, { echipa: null, gasite: 0, voturi: 0 });
    for (const e of s.echipe) for (const id of e.membri) this.jucator(id).echipa = e.nr;
    s.ture = this.cateTure();
    s.tura = 0;
    s.titluri = null;
    s.fapte = { momeli: [], scene: [] }; // pentru titlurile și rozetele de la sfârșit
    s.jocuri++;
    this.pachetNou();
    this.incepeTutorialul();
  }
  singuri() { return this.s.echipe.length > 0 && this.s.echipe[0].breasla === null; }

  // Cărțile nefolosite de mult vin primele, ca aceiași oameni să nu le vadă de două ori.
  ultima(id) { return this.istoric ? this.istoric.ultima('carte:' + id) : 0; }
  pachetNou() {
    const cand = id => Math.floor(this.ultima(id) / 3600000);
    this.s.pachet = this.amesteca([...CARTE.keys()]).map(id => [cand(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    this.s.arse = [];
  }
  ajungCartile(cate) { // când pachetul se subțiază, se întorc în el cele folosite demult
    const s = this.s;
    if (s.pachet.length < cate) s.pachet.push(...s.arse.splice(0, cate - s.pachet.length));
  }

  // ——— trecerea de la o fază la alta ———
  incheieFaza() {
    const s = this.s;
    switch (s.faza) {
      case 'tutorial': this.incepeTura(1); break;
      case 'culise': this.incepeSpectacolul(); break;
      case 'spectacol': this.incheieSpectacolul(); break;
      case 'bis': this.incepeCuvantul(); break;
      case 'cuvant': this.incepeMomeala(); break;
      case 'momeala': this.incepeVotul(); break;
      case 'vot': this.dezvaluie(); break;
      case 'dezvaluire': this.dupaRunda(); break;
      case 'clasament': if (s.tura >= s.ture) this.incheie(); else if (s.tura === 1 && this.poateChema()) this.incepeChemarea(); else this.incepeTura(s.tura + 1); break;
      case 'chemare': this.pasChemare(); break;
      default: return;
    }
    this.programeaza();
  }

  // ——— tutorialul: un spectacol de probă, cu un vot adevărat, la începutul fiecărui meci ———
  incepeTutorialul() {
    const pilda = this.peRand('pilde', PILDE.length), p = PILDE[pilda];
    this.s.tutorial = { pilda, carti: this.amesteca([p.carte, ...p.momeli]), voturi: {}, incalzire: this.peRand('incalziri', INCALZIRI.length) };
    this.trece('tutorial', suma(TUTORIAL));
    const vot = suma(TUTORIAL.slice(0, 3));
    for (const x of this.s.jucatori) if (x.bot) this.s.boti.push({ la: this.s.la + this.ms(vot + 2000 + this.rnd() * 6500), id: x.id, ce: 'votProba' });
    this.programeaza();
  }
  votProba(p, k) {
    const s = this.s, t = s.tutorial, de = s.la + this.ms(suma(TUTORIAL.slice(0, 3))), pana = de + this.ms(TUTORIAL[3]);
    if (this.acum() < de || this.acum() > pana) throw new EroareJoc('Votul de probă nu e deschis acum.');
    if (!Number.isInteger(k) || !t.carti[k]) throw new EroareJoc('Alege una dintre cărți.');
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
    this.incepeRunda(0);
  }
  incepeRunda(pas) {
    const s = this.s;
    s.pas = pas;
    s.tutorial = s.momeli = s.masa = s.rezultat = null;
    s.scena = {
      ...this.imparteRolurile(s.echipe[s.ordine[pas]]), vazut: false, oferta: this.oferta(), carte: null, poze: null, toana: s.tura > 1 ? this.toanaNoua() : null,
      strigare: this.peRand('strigari', STRIGARI.length), start: null, durata: 0, film: { l: [], s: [] }, petale: null, zgomote: null, spus: null, spusLa: null, deCine: null,
    };
    this.trece('culise', TIMP.culise);
    if (this.jucator(s.scena.mima[0]).bot) for (const [ms, ce] of [[2600, 'urc'], [6200, 'alege'], [9800, 'gata']]) s.boti.push({ la: s.la + this.ms(ms), id: s.scena.mima[0], ce });
    this.programeaza();
  }
  toanaNoua() {
    const t = TOANE[this.peRand('toane', TOANE.length)];
    return t.litera ? { id: t.id, litera: this.unul('ACDFGLMPRSTV'.split('')) } : { id: t.id };
  }
  toana() { const t = this.s.scena && this.s.scena.toana; return t ? TOANE.find(x => x.id === t.id) : null; }

  // Fiecare primește rolul pe care l-a avut cel mai rar, dintre cei prezenți acum.
  // Când joacă fiecare singur, cine mimează are un ajutor: de fiecare dată altul.
  imparteRolurile(e) {
    const s = this.s, aici = e.membri.filter(id => this.prezent(this.jucator(id)));
    const r = { echipa: e.nr, echipe: [e.nr], mima: [], lumini: [], sunete: [], cuvant: [] };
    if (this.singuri()) {
      r.mima = [e.membri[0]];
      const n = s.ordine.length, de = 1 + ((s.tura - 1) % (n - 1));
      const altii = Array.from({ length: n - 1 }, (_, i) => s.echipe[s.ordine[(s.pas + 1 + ((de - 1 + i) % (n - 1))) % n]]);
      const a = altii.find(x => this.prezent(this.jucator(x.membri[0]))) || altii[0];
      r.echipe.push(a.nr);
      r.lumini = [a.membri[0]]; r.sunete = [a.membri[0]]; r.cuvant = [a.membri[0]];
      return r;
    }
    const oameni = this.amesteca(aici.length ? aici : e.membri).map(id => this.jucator(id));
    const roluri = roluriPentru(oameni.length);
    const cost = (p, l) => suma(l.map(t => p.roluri[t] * (t === 'mima' ? 3 : 2))) + this.rnd() * 0.5;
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

  // Trei cărți pentru cine mimează: deosebite între ele și cel mult una fără oameni, animale ori mișcare.
  oferta() {
    const s = this.s, l = [];
    this.ajungCartile(60);
    for (const cat of [0.5, 9]) {
      for (const id of s.pachet) {
        if (l.length === 3) break;
        if (l.includes(id) || l.some(x => asemanare(x, id) >= cat) || (cat < 1 && GRELE.has(id) && l.some(x => GRELE.has(x)))) continue;
        l.push(id);
      }
    }
    s.pachet = s.pachet.filter(id => !l.includes(id)).concat(l); // cele nealese mai vin, dar mai târziu
    return this.amesteca(l);
  }

  // ——— spectacolul ———
  incepeSpectacolul() {
    const s = this.s, sc = s.scena;
    if (!sc.carte) sc.carte = this.unul(sc.oferta);
    for (const t of TREBURI) for (const id of sc[t]) this.jucator(id).roluri[t]++;
    // Dacă mimează un jucător de probă ori n-a mai rămas nimeni din echipă, joacă un actor desenat.
    const k = CARTE.get(sc.carte);
    if (sc.mima.every(id => { const p = this.jucator(id); return p.bot || !this.prezent(p); })) {
      const motive = Object.keys(k.m).sort((a, b) => k.m[b] - k.m[a]).map(m => MOTIV_POZA[m]).filter(x => x !== k.mima);
      sc.poze = [k.mima, motive[0] || k.mima];
    }
    this.trece('spectacol', TIMP.start + TIMP.spectacol);
    sc.start = s.la + this.ms(TIMP.start);
    this.botiSpectacol(k);
    this.programeaza();
  }
  incheieSpectacolul() {
    const s = this.s, sc = s.scena, t = this.toana();
    sc.durata = Math.max(1000, Math.min(this.acum(), s.pana) - sc.start);
    sc.petale = petale(sc.film.l, sc.durata);
    sc.zgomote = Array(PETALE).fill(null);
    for (const [ms, k] of sc.film.s) sc.zgomote[Math.min(PETALE - 1, Math.floor(ms / sc.durata * PETALE))] = k;
    if (t && t.bis && sc.durata > this.ms(8000)) this.trece('bis', TIMP.pauzaBis + sc.durata * this.viteza / 2);
    else this.incepeCuvantul();
  }
  incepeCuvantul() {
    const s = this.s, sc = s.scena;
    this.trece('cuvant', sc.spus ? TIMP.cuvantSpus : TIMP.cuvant);
    if (sc.spus) sc.spusLa = s.la + this.ms(700);
    else this.botiCuvant(1500, 5000);
  }

  // ——— momelile: celelalte echipe primesc cărți care seamănă și pun una (când sunt doar două, câte două) ———
  incepeMomeala() {
    const s = this.s, sc = s.scena;
    const pun = s.echipe.filter(e => !sc.echipe.includes(e.nr));
    const cate = !this.singuri() && pun.length === 2 ? 2 : 1, aproape = cate > 1 ? 4 : 3, mana = cate > 1 ? 6 : 5;
    const casa = Math.max(0, 4 - pun.length * cate); // pe masă sunt mereu cel puțin cinci cărți; ce lipsește pune jocul
    this.ajungCartile(pun.length * mana + casa + 1);
    const acum = this.ceas.acum(), nota = id => asemanare(sc.carte, id) + this.rnd() * 0.15 - (acum - this.ultima(id) < 3 * 3600000 ? 0.35 : 0);
    const l = s.pachet.filter(id => id !== sc.carte).map(id => [nota(id), id]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const n = pun.length * aproape + casa, sus = this.amesteca(l.slice(0, n)), rest = this.amesteca(l.slice(n));
    s.momeli = { cate, casa: sus.slice(0, casa), echipe: {} };
    pun.forEach((e, i) => {
      const a = casa + i * aproape, b = i * (mana - aproape);
      s.momeli.echipe[e.nr] = { carti: this.amesteca([...sus.slice(a, a + aproape), ...rest.slice(b, b + mana - aproape)]), alese: {} };
    });
    this.trece('momeala', TIMP.momeala + (cate > 1 ? 6000 : 0));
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
  auAles(nr) { // câți din echipă au ales și din câți
    const e = this.s.echipe[nr], m = this.s.momeli.echipe[nr], aici = e.membri.filter(id => this.prezent(this.jucator(id)));
    return { cati: aici.filter(id => (m.alese[id] || []).length >= this.s.momeli.cate).length, din: aici.length };
  }

  // ——— votul ———
  incepeVotul() {
    const s = this.s, sc = s.scena;
    const carti = [{ carte: sc.carte, echipa: sc.echipa, real: true, cine: sc.mima }];
    for (const [nr, m] of Object.entries(s.momeli.echipe)) for (const x of this.momelile(m)) carti.push({ carte: x.carte, echipa: Number(nr), real: false, cine: x.cine });
    for (const carte of s.momeli.casa) carti.push({ carte, echipa: null, real: false, cine: [] });
    s.masa = { carti: this.amesteca(carti), voturi: {}, dublu: {}, aplauze: {} };
    s.momeli = null;
    // Echipele cu mai puțini oameni au, pe rând, câte un vot dublu. Pe scenă nu votează cine mimează, așa că
    // acolo se socotesc doar ajutoarele: câte are echipa și câte are cea mai plină.
    const aici = e => e.membri.filter(id => this.prezent(this.jucator(id))), ajutoare = n => (n ? roluriPentru(n).filter(r => r[0] !== 'mima').length : 0);
    for (const e of s.echipe) {
      const peScena = sc.echipe.includes(e.nr), l = aici(e).filter(id => !sc.mima.includes(id));
      const cat = Math.max(...s.echipe.map(x => (peScena ? ajutoare(aici(x).length) : aici(x).length)));
      for (let i = 0; i < Math.min(l.length, cat - l.length); i++) s.masa.dublu[l[e.randDublu++ % l.length]] = true;
    }
    this.trece('vot', TIMP.vot);
    for (const p of this.votanti()) if (p.bot) s.boti.push({ la: s.la + this.ms(3500 + this.rnd() * 13000), id: p.id, ce: 'vot' });
    if (this.istoric) for (const x of s.masa.carti) this.istoric.noteaza('carte:' + x.carte);
  }
  votanti() { return this.s.jucatori.filter(p => p.echipa !== null && !this.s.scena.mima.includes(p.id)); }

  // ——— dezvăluirea: fiecare vot e un punct ———
  //   ai găsit cartea → un punct la echipa ta și unul la scenă; te-a păcălit o momeală → un punct la cine a pus-o
  dezvaluie() {
    const s = this.s, sc = s.scena, m = s.masa;
    const real = m.carti.findIndex(x => x.real);
    const mult = s.ture > 1 && s.tura === s.ture ? 2 : 1;
    const voturi = Object.entries(m.voturi).map(([p, la]) => ({ p, la, g: m.dublu[p] ? 2 : 1 }));
    const gasit = suma(voturi.filter(v => v.la === real).map(v => v.g)), total = suma(voturi.map(v => v.g));
    const plus = s.echipe.map(e => {
      const alLor = v => this.jucator(v.p) && this.jucator(v.p).echipa === e.nr;
      const scena = sc.echipe.includes(e.nr) ? gasit * mult : 0;
      const gasite = suma(voturi.filter(v => v.la === real && alLor(v)).map(v => v.g)) * mult;
      const pacalit = suma(voturi.filter(v => v.la !== real && m.carti[v.la].echipa === e.nr).map(v => v.g)) * mult;
      return { scena, gasite, pacalit, tot: scena + gasite + pacalit };
    });
    const inainte = s.echipe.map(e => e.puncte);
    for (const e of s.echipe) { e.puncte += plus[e.nr].tot; e.gasite += plus[e.nr].gasite / mult; }
    for (const v of voturi) { const p = this.jucator(v.p); if (p) { p.voturi++; if (v.la === real) p.gasite++; } }
    m.carti.forEach((x, k) => { if (!x.real && x.echipa !== null) s.fapte.momeli.push({ carte: x.carte, echipa: x.echipa, cine: x.cine, cati: voturi.filter(v => v.la === k).length }); });
    s.fapte.scene.push({ echipa: sc.echipa, echipe: sc.echipe, carte: sc.carte, gasit, total, cuvant: sc.spus, mima: sc.mima, cineSuna: sc.sunete, sunete: sc.film.s.length, petale: sc.petale, zgomote: sc.zgomote, aplauze: 0, public: this.votanti().length });
    s.rezultat = { real, voturi, gasit, total, plus, inainte, mult };
    const spune = TIMP.dezvaluire * (m.carti.length - 1);
    this.trece('dezvaluire', spune + TIMP.poveste);
    for (const p of this.votanti()) if (p.bot && !sc.echipe.includes(p.echipa) && this.rnd() < 0.7) s.boti.push({ la: s.la + this.ms(spune + 3000 + this.rnd() * 8000), id: p.id, ce: 'aplauze' });
  }
  dupaRunda() {
    const s = this.s, folosite = s.masa.carti.map(x => x.carte);
    s.arse.push(...folosite);
    s.pachet = s.pachet.filter(id => !folosite.includes(id));
    if (s.pas + 1 < s.ordine.length) { this.incepeRunda(s.pas + 1); return; }
    this.trece('clasament', TIMP.clasament);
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
    if (!p || p.echipa === null || p.echipa === c.echipa) throw new EroareJoc('Alege pe cineva din altă echipă.');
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
    const vulpe = s.fapte.momeli.slice().sort((a, b) => b.cati - a.cati)[0];
    if (vulpe && vulpe.cati) t.vulpe = { cine: vulpe.cine, echipa: vulpe.echipa, carte: vulpe.carte, cati: vulpe.cati };
    const mima = scene.filter(x => x.aplauze || x.gasit).sort((a, b) => b.aplauze / b.public - a.aplauze / a.public || b.gasit / (b.total || 1) - a.gasit / (a.total || 1))[0];
    if (mima) t.mima = { cine: mima.mima, echipa: mima.echipa, carte: mima.carte, aplauze: mima.aplauze };
    const zgomot = scene.filter(x => x.sunete > 4 && x.cineSuna.length).sort((a, b) => b.sunete - a.sunete)[0];
    if (zgomot) t.orchestra = { cine: zgomot.cineSuna, echipa: zgomot.echipa, cate: zgomot.sunete };
    s.titluri = t;
    s.scena = s.masa = s.rezultat = null;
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
    if (RAPIDE.has(tip)) return r; // luminile și sunetele pleacă pe drumul lor scurt, fără să trimită iar toată starea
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

  curataCuvant(text) {
    let t = String(text || '').normalize('NFC').replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț')
      .replace(/[\u0000-\u001f\u007f.!?,;:„”"“…()]/g, '').trim();
    if (!t) throw new EroareJoc('Scrie un cuvânt.');
    if (/\s/.test(t)) throw new EroareJoc('Un singur cuvânt, fără spații.');
    if (!/^\p{L}[\p{L}'’-]*$/u.test(t)) throw new EroareJoc('Cuvântul are doar litere.');
    if (t.length > 16) throw new EroareJoc('Cuvântul e prea lung: cel mult 16 litere.');
    if (NUME_PROPRII.includes(faraSemne(t))) throw new EroareJoc('Fără nume proprii: nu toți știu povestea.');
    const toana = this.toana();
    if (toana && toana.maxLitere && t.length > toana.maxLitere) throw new EroareJoc('Toana regelui: cel mult trei litere.');
    if (toana && toana.litera && faraSemne(t)[0] !== faraSemne(this.s.scena.toana.litera)) throw new EroareJoc(`Toana regelui: cuvântul începe cu ${this.s.scena.toana.litera}.`);
    t = t.toLocaleLowerCase('ro');
    return t[0].toLocaleUpperCase('ro') + t.slice(1);
  }

  // ——— jucătorii de probă ———
  // Ei nu văd mima, așa că se prefac: știu cât de mult seamănă cărțile și greșesc cam ca oamenii.
  cuvantPentru(k) {
    const t = this.toana();
    const noi = l => { const r = l.filter(c => !this.s.cuvinte.includes(c)); return r.length ? r : l; };
    if (t && t.ex) return this.unul(noi(t.ex));
    let toate = noi(Object.keys(CUVINTE));
    if (t && t.litera) {
      const cu = toate.filter(c => faraSemne(c)[0] === faraSemne(this.s.scena.toana.litera));
      if (cu.length) toate = cu;
    }
    return this.unul(toate.map(c => [c, cos(CUVINTE[c], k.m)]).sort((a, b) => b[1] - a[1]).slice(0, 5))[0];
  }
  // Luminile și sunetele puse de jucătorii de probă; tot așa face și jocul, când echipa a rămas fără ajutoare.
  botiSpectacol(k) {
    const s = this.s, sc = s.scena, t = this.toana(), pun = (ms, id, ce, d) => s.boti.push({ la: sc.start + this.ms(ms), id, ce, d });
    const face = l => (!l.length ? null : this.jucator(l[0]).bot ? l[0] : undefined); // undefined: treaba o are un om
    const lumini = face(sc.lumini), sunete = face(sc.sunete);
    if (lumini !== undefined) for (let ms = 900 + this.rnd() * 1800; ms < TIMP.spectacol - 1500; ms += 4200 + this.rnd() * 4200) pun(ms, lumini, 'lumina', this.rnd() < 0.72 ? this.unul(k.culori) : this.unul(NUME_CULORI));
    if (sunete !== undefined && !(t && t.sala)) {
      const bune = [].concat(...Object.keys(k.m).map(m => [].concat(...Array(k.m[m]).fill(MOTIV_SUNET[m]))));
      const unul = () => (this.rnd() < 0.78 ? this.unul(bune) : this.unul(SUNETE).id), mereu = unul();
      for (let ms = 1800 + this.rnd() * 2500; ms < TIMP.spectacol - 1800; ms += 2600 + this.rnd() * 3800) pun(ms, sunete, 'sunet', t && t.unSunet ? mereu : unul());
    }
    this.botiCuvant(TIMP.start + 14000, TIMP.start + 22000);
  }
  botiCuvant(de, pana) {
    const s = this.s, sc = s.scena, id = sc.cuvant.length ? sc.cuvant[0] : null;
    if (id === null || this.jucator(id).bot) s.boti.push({ la: s.la + this.ms(de + this.rnd() * (pana - de)), id, ce: 'cuvant' });
  }
  faBot({ id, ce, d }) {
    const s = this.s, sc = s.scena, p = id ? this.jucator(id) : null;
    if (id && (!p || p.echipa === null)) return;
    switch (ce) {
      case 'votProba': this.votProba(p, this.rnd() < 0.6 ? s.tutorial.carti.indexOf(PILDE[s.tutorial.pilda].carte) : Math.floor(this.rnd() * s.tutorial.carti.length)); break;
      case 'urc': sc.vazut = true; break;
      case 'alege': if (!sc.carte) sc.carte = this.unul(sc.oferta); break;
      case 'gata': if (sc.carte) this.incheieFaza(); break;
      case 'lumina': this.puneLumina(NUME_CULORI.indexOf(d)); break;
      case 'sunet': this.puneSunet(SUNETE.findIndex(x => x.id === d), id); break;
      case 'cuvant': {
        if (sc.spus) break;
        const k = this.rnd() < 0.62 ? sc.carte : this.unul(SURORI[sc.carte].slice(0, 6));
        this.spune(this.cuvantPentru(CARTE.get(k)), id);
        break;
      }
      case 'momeala': {
        const m = s.momeli.echipe[p.echipa];
        m.alese[id] = m.carti.map(c => [asemanare(sc.carte, c) + this.clopot() * 0.22, c]).sort((a, b) => b[0] - a[0]).slice(0, s.momeli.cate).map(x => x[1]);
        this.verificaMomelile();
        break;
      }
      case 'vot': {
        const note = s.masa.carti.map(x => (!x.real && x.echipa === p.echipa ? -99 : (x.real ? 1.3 : asemanare(sc.carte, x.carte)) + this.clopot() * 0.34));
        ACTIUNI.vot.call(this, p, { k: note.indexOf(Math.max(...note)) });
        break;
      }
      case 'aplauze': ACTIUNI.aplauze.call(this, p, { n: 1 + Math.floor(this.rnd() * 5) }); break;
      case 'cheama': this.cheama(this.unul(s.jucatori.filter(x => x.echipa !== null && x.echipa !== p.echipa)).id); break;
      case 'merg': if (s.chemare.pas === 'oferta') this.pleaca(p); break;
      default:
    }
  }

  // ——— ce se schimbă pe scenă în timpul mimei ———
  clipa() { // câte milisecunde au trecut din spectacol; null înainte de a începe
    const t = this.acum() - this.s.scena.start;
    return t < 0 ? null : t;
  }
  puneLumina(c) {
    const f = this.s.scena.film.l, t = this.clipa(), u = f[f.length - 1];
    if (t === null || !(c >= 0 && c < NUME_CULORI.length) || (u && (u[1] === c || t - u[0] < 90)) || f.length > 150) return;
    f.push([t, c]);
    this.emit('lumina', c);
  }
  puneSunet(k, id) {
    const f = this.s.scena.film.s, t = this.clipa(), u = f[f.length - 1];
    if (t === null || !SUNETE[k] || (u && t - u[0] < 70) || f.length > 200) return;
    f.push([t, k]);
    this.emit('sunet', k, id);
  }
  spune(cuvant, id) {
    const s = this.s, sc = s.scena;
    sc.spus = cuvant;
    sc.deCine = id;
    s.cuvinte = s.cuvinte.concat(cuvant).slice(-60);
    if (s.faza === 'cuvant') { sc.spusLa = this.acum(); s.pana = sc.spusLa + this.ms(TIMP.cuvantSpus); }
  }
  verificaMomelile() {
    if (Object.keys(this.s.momeli.echipe).every(nr => { const a = this.auAles(nr); return a.cati === a.din; })) this.scurteaza(2400);
  }

  // ——— ce văd ecranul mare și telefoanele ———
  timpi() { const s = this.s; return { acum: this.ceas.acum(), faza: s.faza, nr: s.nr, la: s.la, pana: s.pana, pauza: s.pauza }; }
  echipePublic() {
    return this.s.echipe.map(e => ({ nr: e.nr, nume: e.nume, breasla: e.breasla, culoare: e.culoare, membri: e.membri, puncte: e.puncte, gasite: e.gasite }));
  }
  textToana(t) {
    if (!t) return null;
    const x = TOANE.find(y => y.id === t.id);
    return { ...x, ex: undefined, t: x.t.replace('{L}', t.litera || '') };
  }
  tutorialPublic() { const t = this.s.tutorial; return { pilda: t.pilda, carti: t.carti, incalzire: t.incalzire, pasi: TUTORIAL.map(x => this.ms(x)) }; }
  // Ce poate vedea oricine din scenă. Cartea și cele trei oferite nu sunt aici niciodată.
  scenaPublica() {
    const s = this.s, sc = s.scena, dupa = !['culise', 'spectacol', 'bis'].includes(s.faza);
    const v = { echipa: sc.echipa, echipe: sc.echipe, mima: sc.mima, lumini: sc.lumini, sunete: sc.sunete, cuvant: sc.cuvant, toana: this.textToana(sc.toana), start: sc.start, desenat: !!sc.poze };
    if (dupa) Object.assign(v, { petale: sc.petale, zgomote: sc.zgomote, spus: sc.spus, deCine: sc.deCine, spusLa: sc.spusLa });
    return v;
  }

  vedereEcran() {
    const s = this.s, sc = s.scena, m = s.masa;
    const v = {
      ...this.timpi(), ture: this.inTabara() ? this.cateTure() : s.ture, tura: s.tura, cate: s.cate, bresle: this.cateBresle(),
      jucatori: s.jucatori.map(p => ({ id: p.id, nume: p.nume, animal: p.animal, bot: p.bot, breasla: p.breasla, echipa: p.echipa, aici: this.prezent(p) })),
      echipe: this.echipePublic(), ordine: s.ordine, pas: s.pas, gazda: (this.gazda() || {}).id || null,
    };
    if (s.faza === 'tutorial') v.tutorial = { ...this.tutorialPublic(), voturi: s.tutorial.voturi };
    if (sc) {
      v.scena = { ...this.scenaPublica(), strigare: sc.strigare, aleasa: !!sc.carte, vazut: sc.vazut };
      if (s.faza === 'spectacol' || s.faza === 'bis') Object.assign(v.scena, { film: sc.film, durata: sc.durata, poze: sc.poze, cuvantGata: !!sc.spus });
    }
    if (s.faza === 'momeala') v.momeala = { cate: s.momeli.cate, echipe: Object.keys(s.momeli.echipe).map(nr => ({ nr: Number(nr), ...this.auAles(nr) })) };
    if (m) {
      v.masa = { carti: m.carti.map(x => x.carte) };
      if (s.faza === 'vot') {
        v.masa.auVotat = Object.keys(m.voturi);
        v.masa.votanti = this.votanti().filter(p => this.prezent(p) || m.voturi[p.id] !== undefined).map(p => p.id);
      } else if (s.faza === 'dezvaluire') {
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
    const g = this.gazda();
    const v = { ...this.timpi(), eu: { id: p.id, nume: p.nume, animal: p.animal, echipa: p.echipa, breasla: p.breasla }, gazda: !!g && g.id === p.id, ture: this.inTabara() ? this.cateTure() : s.ture, tura: s.tura };
    if (this.inTabara()) {
      const n = this.cateBresle();
      v.total = s.jucatori.length;
      v.bresle = n;
      v.marimi = Array.from({ length: n }, (_, b) => s.jucatori.filter(x => x.breasla === b).length);
      v.colegi = n ? s.jucatori.filter(x => x.breasla === p.breasla && x !== p).map(x => om(x.id)) : [];
      if (v.gazda) v.reglaje = { cate: s.cate, boti: s.jucatori.filter(x => x.bot).length };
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
      v.scena.oameni = [...new Set([...sc.mima, ...sc.lumini, ...sc.sunete, ...sc.cuvant])].map(om).filter(Boolean);
      v.rol = TREBURI.filter(t => sc[t].includes(id));
      v.peScena = sc.echipe.includes(e.nr);
      v.runda = { a: (s.tura - 1) * s.ordine.length + s.pas + 1, din: s.ture * s.ordine.length };
    }
    const mimez = sc && sc.mima.includes(id);
    if (mimez && s.faza !== 'culise') v.carte = sc.carte;
    switch (s.faza) {
      case 'culise':
        if (mimez) { v.vazut = sc.vazut; v.oferta = sc.vazut ? sc.oferta : null; v.carte = sc.carte; }
        break;
      case 'spectacol':
        v.lumina = sc.film.l.length ? sc.film.l[sc.film.l.length - 1][1] : null;
        if (sc.cuvant.includes(id)) v.cuvantulMeu = sc.spus;
        if (sc.sunete.includes(id) && sc.film.s.length) v.unSunet = sc.film.s[0][1];
        break;
      case 'bis': v.film = sc.film.l; v.durata = sc.durata; break;
      case 'cuvant': v.potSpune = !sc.spus && this.poateSpune(id); break;
      case 'momeala':
        if (s.momeli.echipe[e.nr]) v.momeala = { ...s.momeli.echipe[e.nr], cate: s.momeli.cate };
        break;
      case 'vot':
        v.masa = { carti: m.carti.map(x => x.carte) };
        if (mimez) {
          v.direct = m.carti.map((_, k) => Object.values(m.voturi).filter(x => x === k).length);
          v.real = m.carti.findIndex(x => x.real);
        } else {
          v.aleNoastre = m.carti.map((x, k) => (!x.real && x.echipa === e.nr ? k : -1)).filter(k => k >= 0);
          v.vot = m.voturi[id] === undefined ? null : m.voturi[id];
          v.dublu = !!m.dublu[id];
        }
        break;
      case 'dezvaluire': {
        const r = s.rezultat;
        v.masa = { carti: m.carti.map(x => x.carte), ale: m.carti.map(x => x.echipa) };
        v.rezultat = { real: r.real, gasit: r.gasit, total: r.total, plus: r.plus[e.nr], mult: r.mult };
        v.vot = m.voturi[id] === undefined ? null : m.voturi[id];
        v.dezvaluit = s.la + this.ms(TIMP.dezvaluire * (m.carti.length - 1) + 2500); // până atunci telefonul tace, ca surpriza să fie pe ecran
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
        v.titluri = ['mima', 'ochi', 'vulpe', 'orchestra'].filter(x => t[x] && t[x].cine.includes(id));
        v.gasite = p.gasite;
        v.voturi = p.voturi;
        break;
      }
      default:
    }
    return v;
  }
  // Cuvântul îl spune cine are rolul; altcineva din echipă, doar dacă acela a plecat.
  poateSpune(id) {
    const sc = this.s.scena, p = this.jucator(id);
    if (sc.cuvant.includes(id)) return true;
    return !sc.mima.includes(id) && sc.echipe.includes(p.echipa) && !sc.cuvant.some(x => this.prezent(this.jucator(x)));
  }

  // ——— salvare și reluare ———
  instantaneu() { return { la: this.ceas.acum(), s: this.s }; }
  reia(salvat) {
    if (!salvat || !salvat.s || salvat.s.versiune !== 2 || !Array.isArray(salvat.s.jucatori)) throw new Error('Jocul salvat nu se potrivește.');
    const s = JSON.parse(JSON.stringify(salvat.s));
    const carti = [...s.pachet, ...s.arse, ...(s.scena ? s.scena.oferta : []), ...(s.masa ? s.masa.carti.map(x => x.carte) : [])];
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
const RAPIDE = new Set(['lumina', 'sunet', 'salut']); // nu schimbă ce văd ceilalți în stare, deci nu o retrimit
const ACTIUNI = {
  muta(p, d) { this.muta(p, d.breasla); },
  salut(p) { // un bună ziua din tabără: animalul tău sare pe ecranul mare
    const t = this.ceas.acum();
    if (!this.inTabara() || t - (this.saluturi.get(p.id) || 0) < 450) return;
    this.saluturi.set(p.id, t);
    this.emit('salut', p.id);
  },
  gazda(p, d) {
    const g = this.gazda();
    if (!g || g.id !== p.id) throw new EroareJoc('Doar gazda poate face asta.');
    if (d.ce === 'scoate') return;
    this.comanda(String(d.ce || ''), d);
  },
  // În culise: cine mimează își vede cele trei cărți doar după ce spune că urcă; până atunci poate da rolul altcuiva.
  urc(p) {
    this.inFaza('culise');
    if (!this.s.scena.mima.includes(p.id)) throw new EroareJoc('Runda aceasta mimează altcineva.');
    this.s.scena.vazut = true;
  },
  schimba(p, d) {
    this.inFaza('culise');
    const sc = this.s.scena, x = this.jucator(d.cu);
    if (!sc.mima.includes(p.id) || sc.vazut) throw new EroareJoc('Rolul se poate da doar înainte de a vedea cărțile.');
    if (!x || sc.mima.includes(x.id) || x.echipa !== p.echipa) throw new EroareJoc('Alege pe cineva din echipa ta.');
    for (const t of TREBURI) sc[t] = sc[t].map(id => (id === p.id ? x.id : id === x.id ? p.id : id));
    if (!sc.mima.includes(x.id)) sc.mima = sc.mima.map(id => (id === p.id ? x.id : id));
    if (x.bot && sc.mima[0] === x.id) for (const [ms, ce] of [[2000, 'urc'], [5000, 'alege'], [8000, 'gata']]) this.s.boti.push({ la: this.acum() + this.ms(ms), id: x.id, ce });
  },
  alege(p, d) {
    this.inFaza('culise');
    const sc = this.s.scena;
    if (!sc.mima.includes(p.id) || !sc.vazut) throw new EroareJoc('Cartea o alege cine mimează.');
    if (!sc.oferta.includes(d.carte)) throw new EroareJoc('Alege una dintre cele trei cărți.');
    sc.carte = d.carte;
  },
  gata(p) {
    this.inFaza('culise');
    if (!this.s.scena.mima.includes(p.id) || !this.s.scena.carte) throw new EroareJoc('Întâi alege o carte.');
    this.incheieFaza();
  },
  lumina(p, d) {
    this.inFaza('spectacol');
    if (!this.s.scena.lumini.includes(p.id)) throw new EroareJoc('Luminile le are altcineva.');
    this.puneLumina(Number(d.c));
  },
  sunet(p, d) {
    this.inFaza('spectacol');
    const sc = this.s.scena, t = this.toana(), k = Number(d.k);
    if (!sc.sunete.includes(p.id)) throw new EroareJoc('Sunetele le are altcineva.');
    if (t && t.sala) throw new EroareJoc('Acum sunetele le face sala.');
    if (t && t.unSunet && sc.film.s.length && sc.film.s[0][1] !== k) throw new EroareJoc('Toana regelui: un singur fel de sunet.');
    this.puneSunet(k, p.id);
  },
  cuvant(p, d) {
    this.inFaza('spectacol', 'cuvant');
    if (!this.poateSpune(p.id)) throw new EroareJoc('Cuvântul îl spune altcineva.');
    if (this.s.faza === 'cuvant' && this.s.scena.spus) throw new EroareJoc('Cuvântul s-a spus deja.');
    this.spune(this.curataCuvant(d.text), p.id);
  },
  momeala(p, d) {
    this.inFaza('momeala');
    const m = this.s.momeli.echipe[this.echipaLui(p).nr];
    if (!m) throw new EroareJoc('Cine e pe scenă nu pune momeală.');
    m.alese[p.id] = [...new Set((Array.isArray(d.carti) ? d.carti : []).filter(c => m.carti.includes(c)))].slice(0, this.s.momeli.cate);
    this.verificaMomelile();
  },
  vot(p, d) {
    const k = Number(d.k);
    if (this.s.faza === 'tutorial') { this.votProba(p, k); return; }
    this.inFaza('vot');
    const m = this.s.masa, e = this.echipaLui(p);
    if (!Number.isInteger(k) || !m.carti[k]) throw new EroareJoc('Alege una dintre cărți.');
    if (this.s.scena.mima.includes(p.id)) throw new EroareJoc('Cine a mimat știe cartea, deci nu votează.');
    if (!m.carti[k].real && m.carti[k].echipa === e.nr) throw new EroareJoc('Momeala aceasta e a voastră.');
    m.voturi[p.id] = k;
    if (this.votanti().every(x => m.voturi[x.id] !== undefined || !this.prezent(x))) this.scurteaza(2600);
  },
  aplauze(p, d) {
    if (this.s.faza !== 'dezvaluire') return;
    const m = this.s.masa;
    if (this.s.scena.mima.includes(p.id)) return;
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
    if (c.pas !== 'alege' || p.echipa !== c.echipa) throw new EroareJoc('Acum nu chemi tu.');
    if (!this.poateChemaEl(p.id)) throw new EroareJoc(`Acum cheamă ${this.jucator(c.cine).nume}.`);
    this.cheama(d.jucator);
  },
  merg(p) {
    this.inFaza('chemare');
    const c = this.s.chemare;
    if (c.pas !== 'oferta' || p.echipa !== c.echipa) throw new EroareJoc('A plecat deja altcineva.');
    this.pleaca(p);
  },
};

const api = { Joc, EroareJoc, TIMP, TREBURI, asemanare };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).joc = api;
})();
