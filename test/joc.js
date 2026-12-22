'use strict';
// „npm test”: joacă sute de jocuri întregi într-o clipă, cu un ceas inventat, și verifică regulile la fiecare pas.
// Jucătorii sunt fie de probă (îi mută jocul), fie „oameni” care apasă pe telefon exact ce le arată telefonul.
const { Joc, EroareJoc, TREBURI } = require('../joc');
const { CARTI } = require('../carti');
const { TOANE, CULORI } = require('../continut');
const { Istoric } = require('../istoric');

let probe = 0;
function verifica(bun, text) { probe++; if (!bun) throw new Error('Regulă încălcată: ' + text); }

// Numere la întâmplare, aceleași la fiecare rulare.
function zar(samanta) {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class CeasInventat {
  constructor() { this.t = 1.8e12; this.lista = []; this.n = 0; }
  acum() { return this.t; }
  peste(ms, f) { const x = { la: this.t + ms, f, id: ++this.n }; this.lista.push(x); return x.id; }
  anuleaza(id) { this.lista = this.lista.filter(x => x.id !== id); }
  // Merge până la următorul lucru programat (al jocului ori al unui „om”).
  urmatorul() {
    if (!this.lista.length) return false;
    const x = this.lista.reduce((a, b) => (b.la < a.la || (b.la === a.la && b.id < a.id) ? b : a));
    this.lista = this.lista.filter(y => y !== x);
    this.t = Math.max(this.t, x.la);
    x.f();
    return true;
  }
}

const CLIP = 'A'.repeat(29 * 12);
const CUVINTE = ['Potop', 'Dor', 'necaz', 'LINIȘTE', 'Șoaptă', 'pas-cu-pas', 'Ger'];

// Un om care se uită pe telefon și face, după câteva secunde, ce i se cere.
class Om {
  constructor(joc, ceas, r, nume, { lenes = 0 } = {}) {
    this.joc = joc; this.ceas = ceas; this.r = r; this.lenes = lenes;
    const p = joc.adaugaJucator({ nume });
    this.id = p.id; this.token = p.token;
    joc.conectat(this.id);
    this.legat = true;
    this.nrFacut = '';
    this.gandeste();
  }
  gandeste() { this.ceas.peste(700 + this.r() * 6000, () => { if (this.legat) this.fa(); this.gandeste(); }); }
  incearca(tip, d) {
    try { this.joc.actiune(this.id, tip, d); } catch (e) { if (!(e instanceof EroareJoc)) throw e; this.erori = (this.erori || 0) + 1; this.ultima = tip + ': ' + e.message; }
  }
  fa() {
    if (this.r() < this.lenes) return;
    const v = this.joc.vedereJucator(this.id);
    const r = this.r;
    const una = a => a[Math.floor(r() * a.length)];
    if (this.joc.s.pauza) return;
    switch (v.faza) {
      case 'tabara': if (r() < 0.05) this.incearca('salut', { clip: CLIP }); if (v.bresle && r() < 0.1) this.incearca('muta', { breasla: Math.floor(r() * v.bresle) }); break;
      case 'pregatire': {
        if (!v.echipa) return;
        if (!v.scena.carte) {
          if (v.potFi.includes('carte') && r() < 0.6) this.incearca('carte', { nr: v.nr, carte: una(v.mana) });
          else this.incearca('propune', { nr: v.nr, carte: una(v.mana) });
          if (r() < 0.05) { const c = v.colegi.filter(x => x.id !== this.id); if (c.length) this.incearca('schimba', { nr: v.nr, cu: una(c).id }); }
          return;
        }
        const t = v.potFi.filter(x => x !== 'carte')[0];
        if (t === 'cuvant') this.incearca('cuvant', { nr: v.nr, text: v.toana && v.toana.maxLitere ? 'Dor' : v.litera ? v.litera + 'ama' : una(CUVINTE) });
        if (t === 'culoare') {
          const k = CARTI.find(x => x.id === v.scena.carte);
          const lista = Object.keys(CULORI).filter(c => !(v.toana && v.toana.straina) || !k.culori.includes(c));
          this.incearca('culoare', { nr: v.nr, culori: v.toana && v.toana.culori ? lista.slice(0, 2) : [una(lista)] });
        }
        if (t === 'mima') this.incearca('mima', r() < 0.3 && !(v.toana && v.toana.viu === false) ? { nr: v.nr, viu: true } : { nr: v.nr, clip: CLIP });
        break;
      }
      case 'momeala':
        if (!v.mana || v.momeli.length >= v.cate) return;
        this.incearca(v.potAlege && r() < 0.7 ? 'momeala' : 'propune', { nr: v.nr, carte: una(v.mana) });
        break;
      case 'vot':
        if (v.direct) return;
        this.incearca('vot', { nr: v.nr, k: una(v.masa.carti.map((_, k) => k).filter(k => !v.aleNoastre.includes(k))) });
        break;
      case 'balanta': if (r() < 0.6) this.incearca('aplauze', { n: 1 + Math.floor(r() * 3) }); break;
      case 'chemare':
        if (!v.echipa || v.echipa.nr !== v.chemare.echipa) return;
        if (v.chemare.pas === 'alege') this.incearca(v.potAlege && r() < 0.6 ? 'cheama' : 'propune', { nr: v.nr, jucator: una(v.oameni).id });
        else if (v.chemare.pas === 'oferta' && r() < 0.3) this.incearca('merg', { nr: v.nr });
        break;
      default:
    }
  }
}

function verificaStarea(joc) {
  const s = joc.s;
  if (s.faza === 'tabara') {
    const n = joc.cateBresle();
    for (const p of s.jucatori) verifica(n ? p.breasla >= 0 && p.breasla < n : p.breasla === null, 'fiecare are o breaslă în tabără');
    return;
  }
  // fiecare om e într-o singură echipă
  const membri = s.echipe.flatMap(e => e.membri);
  verifica(new Set(membri).size === membri.length, 'un om în două echipe');
  for (const e of s.echipe) for (const id of e.membri) verifica(joc.jucator(id).echipa === e.nr, 'echipa omului nu e cea a breslei');
  // nicio carte în două locuri
  const maini = s.echipe.flatMap(e => e.mana);
  const scene = s.faza === 'pregatire' || s.tura ? s.echipe.filter(e => e.scena && e.scena.carte && s.ordine.indexOf(e.nr) > s.pas - (s.faza === 'pregatire' ? 99 : 0)).map(e => e.scena.carte) : [];
  const masa = s.masa && ['vot', 'balanta'].includes(s.faza) ? s.masa.carti.map(x => x.carte) : [];
  const toate = [...maini, ...masa, ...scene.filter(x => !masa.includes(x))];
  verifica(new Set(toate).size === toate.length, `o carte în două locuri (${s.faza}, tura ${s.tura})`);
  verifica(s.echipe.every(e => e.mana.length <= 6), 'cel mult șase cărți în mână');
  if (s.masa && ['vot', 'balanta'].includes(s.faza)) {
    const cate = s.masa.casa ? 5 : s.echipe.length === 3 ? 5 : s.echipe.length;
    verifica(s.masa.carti.length === cate, `${s.masa.carti.length} cărți pe masă, nu ${cate}`);
    verifica(s.masa.carti.filter(x => x.real).length === 1, 'o singură carte adevărată');
    verifica(!!s.masa.indicii.cuvant && s.masa.indicii.culori.length && s.masa.indicii.mime.length, 'lipsesc indicii');
    for (const [id, k] of Object.entries(s.masa.voturi)) verifica(s.masa.casa || s.masa.carti[k].echipa !== joc.jucator(id).echipa, 'vot pentru cartea breslei lui');
  }
}

// Telefoanele nu au voie să afle înainte de vreme care e cartea adevărată ori ce au pus ceilalți.
const are = (t, carte) => new RegExp(`"${carte}"(?!:)`).test(t); // ca valoare, nu ca nume de câmp
function verificaSecretele(joc) {
  const s = joc.s;
  for (const p of s.jucatori) {
    const v = joc.vedereJucator(p.id);
    const t = JSON.stringify(v).replace(/"animal":"[a-z]+"/g, ''); // unele animale au același id cu o carte
    verifica(!t.includes(p.token), 'tokenul pleacă în stare');
    verifica(t.length < 9000, `starea unui telefon are ${t.length} de litere`);
    if (['scena', 'momeala', 'vot'].includes(s.faza) && !s.masa.casa && p.echipa !== s.masa.echipa) {
      verifica(v.real === undefined && v.direct === undefined, 'telefonul altei bresle vede voturile');
      if (s.faza !== 'vot') verifica(!are(t, s.masa.carti[0].carte), `telefonul altei bresle vede cartea adevărată (${s.faza})`);
    }
    if (s.faza === 'pregatire') for (const e of s.echipe) if (e.nr !== p.echipa && e.scena.carte) verifica(!are(t, e.scena.carte), 'telefonul vede cartea altei bresle');
  }
  const e = JSON.stringify(joc.vedereEcran());
  if (['scena', 'momeala', 'vot'].includes(s.faza)) verifica(!e.includes('"real"') && !e.includes('"ale"'), 'ecranul primește cartea adevărată înainte de vreme');
  verifica(!e.includes('"token"'), 'ecranul primește tokenuri');
}

function joaca({ samanta, boti = 0, oameni = 0, cate = 0, ture = 2, incalzire = true, pleaca = 0, reia = false, pauze = false, istoric = null, verbos = false }) {
  const r = zar(samanta);
  const ceas = new CeasInventat();
  let joc = new Joc({ ceas, aleator: r, istoric });
  const lista = Array.from({ length: oameni }, (_, i) => new Om(joc, ceas, r, 'Om ' + (i + 1), { lenes: r() * 0.5 }));
  joc.adaugaBoti(boti);
  joc.comanda('cate', { n: cate });
  joc.comanda('ture', { n: ture });
  joc.comanda('incalzire', { da: incalzire });
  const start = ceas.acum();
  joc.comanda('porneste');
  const st = { gasit: 0, total: 0, runde: 0, carti: new Set(), repetate: 0, chemari: 0, schimburi: 0, faze: {} };
  let nrVechi = 0, inceput = ceas.t, fazaVeche = 'tabara';
  let pasi = 0;
  while (joc.s.faza !== 'final') {
    verifica(pasi++ < 60000, 'jocul nu se termină');
    verifica(ceas.urmatorul(), 'jocul s-a oprit în faza ' + joc.s.faza);
    const s = joc.s;
    if (s.nr !== nrVechi) {
      st.faze[fazaVeche] = (st.faze[fazaVeche] || 0) + ceas.t - inceput;
      inceput = ceas.t; fazaVeche = s.faza;
      nrVechi = s.nr;
      verificaStarea(joc);
      verificaSecretele(joc);
      if (s.faza === 'balanta') {
        const z = s.rezultat, m = s.masa;
        if (!m.casa) {
          st.runde++; st.gasit += z.gasit; st.total += z.total;
          const votate = z.plus.reduce((a, x) => a + x.gasite + x.pacalit, 0);
          verifica(votate === z.total * z.mult, `fiecare vot e un punct (${votate} puncte la ${z.total} voturi)`);
          verifica(z.plus[m.echipa].tot === 2 * Math.min(z.gasit, z.total - z.gasit) * z.mult, 'balanța');
          verifica(s.echipe.every((e, i) => e.puncte === z.inainte[i] + z.plus[i].tot), 'punctele se adună');
        } else verifica(z.plus.every(x => x.tot === 0) && s.echipe.every(e => e.puncte === 0), 'încălzirea nu dă puncte');
        for (const x of m.carti) { if (st.carti.has(x.carte)) st.repetate++; st.carti.add(x.carte); }
      }
      if (s.faza === 'chemare') { if (s.chemare.pas === 'alege') st.chemari++; if (s.chemare.pleaca) st.schimburi++; }
      if (pauze && r() < 0.2 && s.faza !== 'final') {
        joc.comanda('pauza');
        const t = ceas.t, nr = s.nr;
        ceas.t += 90000;
        joc.comanda('pauza');
        verifica(joc.s.nr === nr && joc.s.pana - ceas.t > 0 && ceas.t - joc.s.la < 90000 + (ceas.t - t), 'pauza mută timpul');
      }
      if (reia && r() < 0.25) {
        const salvat = JSON.parse(JSON.stringify(joc.instantaneu()));
        joc.opreste();
        ceas.t += 20000;
        const nou = new Joc({ ceas, aleator: r, istoric });
        nou.reia(salvat);
        joc = nou;
        for (const o of lista) { o.joc = joc; if (o.legat) joc.conectat(o.id); }
      }
      for (const o of lista) {
        if (r() < pleaca) {
          if (o.legat) joc.deconectat(o.id); else joc.conectat(o.id);
          o.legat = !o.legat;
        }
      }
    }
  }
  const fin = joc.vedereEcran();
  verifica(fin.titluri && fin.echipe.length >= 3, 'încheierea');
  if (ture === 2) verifica(st.runde === 2 * joc.s.echipe.length, 'fiecare breaslă urcă pe scenă de două ori');
  st.minute = (ceas.acum() - start) / 60000;
  st.joc = joc;
  st.lista = lista;
  if (verbos) console.log(st);
  return st;
}

// ——— probele ———
const inceput = Date.now();
let jocuri = 0;
const J = o => { jocuri++; return joaca(o); };

// 1. orice număr de oameni, cu jucători de probă
for (let n = 3; n <= 32; n++) for (let k = 0; k < 3; k++) J({ samanta: n * 100 + k, boti: Math.min(28, n), oameni: Math.max(0, n - 28) });
// 2. oameni care apasă ce le arată telefonul, cu plecări, pauze și reluări
for (let k = 0; k < 60; k++) J({ samanta: 9000 + k, oameni: 3 + (k % 22), boti: k % 4, pleaca: k % 3 ? 0.04 : 0, pauze: k % 2 === 0, reia: k % 5 === 0, incalzire: k % 7 !== 0 });
// 3. toate felurile de împărțire
for (const cate of [1, 3, 4, 5, 6]) for (const n of [5, 6, 9, 12, 20]) J({ samanta: cate * 1000 + n, boti: n, cate, ture: n === 9 ? 1 : 2 });

// 4. toanele ies toate, fără repetare, până se termină lista
{
  const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(5) });
  const iesite = Array.from({ length: TOANE.length }, () => joc.toanaNoua().id);
  verifica(new Set(iesite).size === TOANE.length, 'toanele se repetă prea devreme');
}
// câte ture: singuri, de la șase oameni în sus, una; altfel două. Ce alege gazda are întâietate
for (const [n, cate, alese, asteptat] of [[3, 0, 0, 2], [5, 0, 0, 2], [6, 0, 0, 1], [7, 0, 0, 1], [7, 0, 2, 2], [8, 0, 0, 2], [20, 0, 1, 1]]) {
  const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(n) });
  joc.adaugaBoti(Math.min(8, n));
  for (let k = n - 8; k > 0; k -= 8) joc.adaugaBoti(Math.min(8, k));
  joc.comanda('cate', { n: cate });
  if (alese) joc.comanda('ture', { n: alese });
  verifica(joc.vedereEcran().ture === asteptat, `la ${n} oameni se arată ${joc.vedereEcran().ture} ture`);
  joc.comanda('porneste');
  verifica(joc.s.ture === asteptat, `la ${n} oameni se joacă ${joc.s.ture} ture`);
}
// 5. rolurile: în bresle de patru, după patru ture, fiecare a fost de toate
{
  const ceas = new CeasInventat();
  const joc = new Joc({ ceas, aleator: zar(77) });
  joc.adaugaBoti(16);
  joc.comanda('cate', { n: 4 });
  for (let j = 0; j < 2; j++) {
    joc.comanda('porneste');
    while (joc.s.faza !== 'final') ceas.urmatorul();
    joc.comanda('nou');
  }
  const cate = joc.s.jucatori.map(p => TREBURI.filter(t => p.roluri[t]).length);
  verifica(cate.reduce((a, b) => a + b, 0) / cate.length > 3.4, 'rolurile nu se rotesc: ' + cate);
}
// 6. ce refuză motorul
{
  const ceas = new CeasInventat();
  const joc = new Joc({ ceas, aleator: zar(3) });
  const refuza = (f, bucata) => { try { f(); } catch (e) { verifica(e instanceof EroareJoc && e.message.includes(bucata), `mesajul „${e.message}” nu spune „${bucata}”`); return; } verifica(false, `trebuia refuzat: ${bucata}`); };
  refuza(() => joc.comanda('porneste'), 'trei jucători');
  const p = joc.adaugaJucator({ nume: '  Ana   Maria ', animal: 'leu' });
  verifica(p.nume === 'Ana Maria' && p.animal === 'leu', 'numele curățat');
  refuza(() => joc.adaugaJucator({ nume: 'ana maria' }), 'deja luat');
  refuza(() => joc.adaugaJucator({ nume: ' <> ' }), 'Scrie-ți numele');
  verifica(joc.autentifica(p.id, p.token) === p && !joc.autentifica(p.id, 'x') && !joc.autentifica('y', p.token), 'autentificarea');
  joc.conectat(p.id);
  joc.adaugaBoti(3);
  joc.comanda('incalzire', { da: false });
  joc.comanda('porneste');
  joc.comanda('continua');
  verifica(joc.s.faza === 'pregatire', 'fără încălzire se trece la pregătire');
  refuza(() => joc.actiune(p.id, 'cuvant', { text: 'Ceva' }), 'Întâi se alege cartea');
  refuza(() => joc.actiune(p.id, 'carte', { carte: 'nu-exista' }), 'nu mai e la voi');
  refuza(() => joc.actiune(p.id, 'constructor', {}), 'Nu știu');
  joc.actiune(p.id, 'carte', { nr: joc.s.nr, carte: joc.vedereJucator(p.id).mana[0] });
  for (const [t, m] of [['', 'Scrie un cuvânt'], ['doi pași', 'Un singur cuvânt'], ['Moise', 'nume propriu'.slice(0, 4)], ['abc1', 'doar litere'], ['x'.repeat(17), 'prea lung']]) refuza(() => joc.actiune(p.id, 'cuvant', { text: t }), m);
  joc.actiune(p.id, 'cuvant', { text: '„liniŞte”!' });
  verifica(joc.vedereJucator(p.id).scena.cuvant === 'Liniște', 'cuvântul curățat: ' + joc.vedereJucator(p.id).scena.cuvant);
  refuza(() => joc.actiune(p.id, 'culoare', { culori: ['mov'] }), 'Alege o culoare');
  refuza(() => joc.actiune(p.id, 'mima', { clip: '<script>' }), 'nu s-a înregistrat');
  refuza(() => joc.actiune(p.id, 'vot', { nr: 1, k: 0 }), 'Prea târziu');
  verifica(joc.vedereJucator(p.id).gazda === true, 'primul om legat e gazda');
}
// 7. cartea jucată de curând vine ultima
{
  const istoric = new Istoric(null);
  const a = J({ samanta: 1, boti: 20, istoric });
  verifica(a.repetate === 0 || CARTI.length < 84, `${a.repetate} cărți repetate într-un joc de 20 (${a.carti.size} diferite)`);
}

// ——— câteva numere, ca să se vadă dacă jocul arată bine ———
const tabel = [];
for (const [n, cate] of [[3, 0], [5, 0], [7, 0], [8, 0], [12, 0], [16, 0], [20, 0], [24, 0], [28, 0]]) {
  let min = 0, g = 0, t = 0, rep = 0, dif = 0, k = 0;
  for (; k < 12; k++) { const x = J({ samanta: 50000 + n * 50 + k, boti: n, cate }); min += x.minute; g += x.gasit; t += x.total; rep += x.repetate; dif += x.carti.size; }
  tabel.push({ oameni: n, echipe: n < 8 ? 'singuri' : n < 18 ? 4 : n < 23 ? 5 : 6, minute: (min / k).toFixed(1), 'găsesc': Math.round(100 * g / t) + '%', 'cărți pe masă': Math.round(dif / k), repetate: (rep / k).toFixed(1) });
}
console.table(tabel);
console.log(`${jocuri} jocuri întregi, ${probe} verificări, toate bune (${((Date.now() - inceput) / 1000).toFixed(1)} s, ${CARTI.length} de cărți).`);
