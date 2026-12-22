'use strict';
// „npm test”: joacă sute de jocuri întregi într-o clipă, cu un ceas inventat, și verifică regulile la fiecare pas.
// Jucătorii sunt fie de probă (îi mută jocul), fie „oameni” care apasă pe telefon exact ce le arată telefonul.
const { Joc, EroareJoc, TREBURI, asemanare } = require('../joc');
const { CARTI } = require('../carti');
const { SURORI } = require('../surori');
const { film } = require('../actor');
const { TOANE, PILDE, INCALZIRI, TUTORIAL, SPUNE, SUNETE, CULORI, PETALE, petale } = require('../continut');
const { Istoric } = require('../istoric');
const { zar, CeasInventat } = require('../unelte/ceas');

let probe = 0;
function verifica(bun, text) { probe++; if (!bun) throw new Error('Regulă încălcată: ' + text); }

const CUVINTE = ['Potop', 'Dor', 'necaz', 'LINIȘTE', 'Șoaptă', 'pas-cu-pas', 'Ger'];

// Un om care se uită pe telefon și face, după câteva secunde, ce i se cere.
class Om {
  constructor(joc, ceas, r, nume, { lenes = 0 } = {}) {
    this.joc = joc; this.ceas = ceas; this.r = r; this.lenes = lenes;
    const p = joc.adaugaJucator({ nume });
    this.id = p.id; this.token = p.token;
    joc.conectat(this.id);
    this.legat = true;
    this.gandeste();
  }
  gandeste() { this.ceas.peste(500 + this.r() * (this.joc.s.faza === 'spectacol' ? 2500 : 5500), () => { if (this.legat) this.fa(); this.gandeste(); }); }
  incearca(tip, d) {
    try { this.joc.actiune(this.id, tip, d); } catch (e) { if (!(e instanceof EroareJoc)) throw e; this.erori = (this.erori || 0) + 1; this.ultima = tip + ': ' + e.message; }
  }
  fa() {
    if (this.r() < this.lenes || this.joc.s.pauza) return;
    const v = this.joc.vedereJucator(this.id), r = this.r, nr = v.nr, una = a => a[Math.floor(r() * a.length)];
    if (v.faza !== 'tabara' && !v.echipa) return;
    const am = t => v.rol && v.rol.includes(t), toana = v.scena && v.scena.toana;
    const cuvant = () => this.incearca('cuvant', { nr, text: toana && toana.ex !== undefined ? 'Dor' : toana && toana.maxLitere ? 'Dor' : toana && toana.litera ? toana.t.match(/litera (.)/)[1] + 'ama' : una(CUVINTE) });
    switch (v.faza) {
      case 'tabara': if (r() < 0.2) this.incearca('salut', {}); if (v.bresle && r() < 0.1) this.incearca('muta', { breasla: Math.floor(r() * v.bresle) }); break;
      case 'tutorial': this.incearca('vot', { nr, k: Math.floor(r() * 4) }); break;
      case 'culise':
        if (!am('mima')) return;
        if (!v.vazut) {
          const altii = v.colegi.filter(x => !v.scena.mima.includes(x.id));
          if (r() < 0.15 && altii.length) this.incearca('schimba', { nr, cu: una(altii).id }); else this.incearca('urc', { nr });
        } else if (!v.carte) this.incearca('alege', { nr, carte: una(v.oferta) });
        else this.incearca('gata', { nr });
        break;
      case 'spectacol':
        if (am('lumini')) this.incearca('lumina', { nr, c: Math.floor(r() * 8) });
        if (am('sunete')) this.incearca('sunet', { nr, k: v.unSunet !== undefined && toana && toana.unSunet ? v.unSunet : Math.floor(r() * 15) });
        if (am('cuvant') && r() < 0.15) cuvant();
        break;
      case 'cuvant': if (v.potSpune) cuvant(); break;
      case 'momeala': if (v.momeala) this.incearca('momeala', { nr, carti: Array.from({ length: v.momeala.cate }, () => una(v.momeala.carti)) }); break;
      case 'vot': if (!v.direct) this.incearca('vot', { nr, k: una(v.masa.carti.map((_, k) => k).filter(k => !v.aleNoastre.includes(k))) }); break;
      case 'dezvaluire': if (r() < 0.6) this.incearca('aplauze', { n: 1 + Math.floor(r() * 3) }); break;
      case 'chemare':
        if (v.echipa.nr !== v.chemare.echipa) return;
        if (v.chemare.pas === 'alege') { if (v.oameni.length) this.incearca(v.potAlege && r() < 0.6 ? 'cheama' : 'propune', { nr, jucator: una(v.oameni).id }); }
        else if (v.chemare.pas === 'oferta' && r() < 0.3) this.incearca('merg', { nr });
        break;
      default:
    }
  }
}

function verificaStarea(joc) {
  const s = joc.s, sc = s.scena;
  if (s.faza === 'tabara') {
    const n = joc.cateBresle();
    for (const p of s.jucatori) verifica(n ? p.breasla >= 0 && p.breasla < n : p.breasla === null, 'fiecare are o echipă în tabără');
    return;
  }
  // fiecare om e într-o singură echipă
  const membri = s.echipe.flatMap(e => e.membri);
  verifica(new Set(membri).size === membri.length, 'un om în două echipe');
  for (const e of s.echipe) for (const id of e.membri) verifica(joc.jucator(id).echipa === e.nr, 'echipa omului nu e cea din listă');
  verifica(new Set([...s.pachet, ...s.arse]).size === s.pachet.length + s.arse.length, `o carte de două ori în pachet (${s.faza}, tura ${s.tura})`);
  if (sc) {
    verifica(sc.mima.length >= 1, 'nu mimează nimeni');
    for (const t of TREBURI) for (const id of sc[t]) verifica(joc.jucator(id) && sc.echipe.includes(joc.jucator(id).echipa), `${t}: cineva din altă echipă`);
    for (const id of sc.mima) verifica(!sc.lumini.includes(id) && !sc.sunete.includes(id) && !sc.cuvant.includes(id), 'cine mimează știe cartea, deci nu dă alte indicii');
    verifica(sc.oferta.length === 3 && new Set(sc.oferta).size === 3, 'trei cărți deosebite de ales');
    if (s.faza !== 'culise') verifica(sc.oferta.includes(sc.carte), 'cartea mimată e una dintre cele trei');
    if (['cuvant', 'momeala', 'vot'].includes(s.faza)) verifica(sc.petale.length === PETALE && sc.zgomote.length === PETALE && sc.petale.every(c => c >= 0 && c < 8), 'rozeta are 12 petale');
    if (['momeala', 'vot', 'dezvaluire'].includes(s.faza)) verifica(sc.spus !== undefined, 'cuvântul');
  }
  if (s.faza === 'momeala') for (const [nr, m] of Object.entries(s.momeli.echipe)) {
    verifica(!sc.echipe.includes(Number(nr)), 'echipa de pe scenă nu pune momeli');
    verifica(m.carti.length === (s.momeli.cate > 1 ? 6 : 5) && !m.carti.includes(sc.carte), 'cărțile de momeală');
  }
  if (s.masa && ['vot', 'dezvaluire'].includes(s.faza)) {
    const m = s.masa, pun = s.echipe.length - sc.echipe.length, cate = !joc.singuri() && pun === 2 ? 2 : 1;
    verifica(m.carti.length === 1 + Math.max(4, pun * cate), `${m.carti.length} cărți pe masă la ${s.echipe.length} echipe`);
    verifica(new Set(m.carti.map(x => x.carte)).size === m.carti.length, 'aceeași carte de două ori pe masă');
    verifica(m.carti.filter(x => x.real).length === 1 && m.carti.find(x => x.real).carte === sc.carte, 'o singură carte adevărată');
    for (const e of s.echipe) verifica(m.carti.filter(x => !x.real && x.echipa === e.nr).length === (sc.echipe.includes(e.nr) ? 0 : cate), 'fiecare echipă își pune momelile');
    for (const [id, k] of Object.entries(m.voturi)) {
      verifica(m.carti[k].real || m.carti[k].echipa !== joc.jucator(id).echipa, 'vot pentru momeala echipei lui');
      verifica(!sc.mima.includes(id), 'cine a mimat a votat');
    }
  }
}

// Nimeni, în afară de cine mimează, nu are voie să afle înainte de vreme care e cartea adevărată.
const are = (t, carte) => new RegExp(`"${carte}"(?!:)`).test(t); // ca valoare, nu ca nume de câmp
// unele animale, toane și poze au același id cu o carte
const curat = v => JSON.stringify(v, (k, x) => (['animal', 'poze', 'toana', 'titluri'].includes(k) ? undefined : x));
function verificaSecretele(joc) {
  const s = joc.s, sc = s.scena, pana = ['culise', 'spectacol', 'bis', 'cuvant', 'momeala'].includes(s.faza);
  for (const p of s.jucatori) {
    const v = joc.vedereJucator(p.id), t = curat(v);
    verifica(!t.includes(p.token), 'tokenul pleacă în stare');
    verifica(t.length < 9000, `starea unui telefon are ${t.length} de litere`);
    if (!sc || sc.mima.includes(p.id)) continue;
    if (pana && sc.carte) verifica(!are(t, sc.carte), `telefonul cuiva care ghicește vede cartea adevărată (${s.faza})`);
    if (pana && s.faza !== 'momeala') verifica(!sc.oferta.some(c => are(t, c)), 'telefonul altcuiva vede cele trei cărți');
    if (s.faza === 'vot') verifica(v.real === undefined && v.direct === undefined, 'telefonul cuiva care votează vede voturile');
    if (s.faza === 'spectacol' && sc.spus && !sc.cuvant.includes(p.id)) verifica(!are(t, sc.spus), 'cuvântul se vede înainte de vreme');
  }
  const v = joc.vedereEcran(), e = curat(v);
  verifica(e.length < 24000, `starea ecranului are ${e.length} de litere`);
  if (pana && sc.carte) verifica(!are(e, sc.carte), `ecranul primește cartea adevărată înainte de vreme (${s.faza})`);
  if (s.faza === 'vot') verifica(!e.includes('"real"') && !e.includes('"ale"'), 'ecranul știe răspunsul înainte de vreme');
  if (s.faza === 'spectacol' && sc.spus) verifica(!are(e, sc.spus), 'ecranul arată cuvântul înainte de vreme');
  verifica(!e.includes('"token"'), 'ecranul primește tokenuri');
}

function joaca({ samanta, boti = 0, oameni = 0, cate = 0, ture = 2, pleaca = 0, reia = false, pauze = false, istoric = null }) {
  const r = zar(samanta);
  const ceas = new CeasInventat();
  let joc = new Joc({ ceas, aleator: r, istoric });
  const lista = Array.from({ length: oameni }, (_, i) => new Om(joc, ceas, r, 'Om ' + (i + 1), { lenes: r() * 0.5 }));
  for (let n = boti; n > 0; n -= 8) joc.adaugaBoti(Math.min(8, n));
  joc.comanda('cate', { n: cate });
  joc.comanda('ture', { n: ture });
  const start = ceas.acum();
  joc.comanda('porneste');
  const st = { gasit: 0, total: 0, runde: 0, pacaliti: 0, impartite: 0, carti: new Set(), repetate: 0, chemari: 0, schimburi: 0, desenate: 0, toane: 0 };
  const lumini = []; // ce a văzut ecranul: luminile, pe rând
  const asculta = j => j.on('lumina', c => lumini.push(c));
  asculta(joc);
  let nrVechi = 0, pasi = 0;
  while (joc.s.faza !== 'final') {
    verifica(pasi++ < 90000, 'jocul nu se termină');
    verifica(ceas.urmatorul(), 'jocul s-a oprit în faza ' + joc.s.faza);
    const s = joc.s;
    if (s.nr === nrVechi) continue;
    nrVechi = s.nr;
    verificaStarea(joc);
    verificaSecretele(joc);
    if (s.faza === 'spectacol') { lumini.length = 0; if (s.scena.poze) st.desenate++; if (s.scena.toana) st.toane++; }
    if (s.faza === 'cuvant') verifica(JSON.stringify(lumini) === JSON.stringify(s.scena.film.l.map(x => x[1])), 'ecranul a văzut alte lumini decât cele păstrate');
    if (s.faza === 'dezvaluire') {
      const z = s.rezultat, m = s.masa, sc = s.scena;
      st.runde++; st.gasit += z.gasit; st.total += z.total;
      const pacaliti = z.voturi.filter(v => v.la !== z.real && m.carti[v.la].echipa !== null).reduce((a, v) => a + v.g, 0);
      if (z.voturi.some(v => v.la !== z.real && m.carti[v.la].echipa !== null)) st.pacaliti++;
      if (z.total && z.gasit / z.total < 0.75) st.impartite++;
      const puncte = z.plus.reduce((a, x) => a + x.tot, 0);
      verifica(puncte === z.mult * (z.gasit * (1 + sc.echipe.length) + pacaliti), `fiecare vot e un punct (${puncte} puncte)`);
      verifica(z.plus.every((x, i) => x.scena === (sc.echipe.includes(i) ? z.gasit * z.mult : 0)), 'scena ia câte un punct de fiecare om care a găsit cartea');
      verifica(s.echipe.every((e, i) => e.puncte === z.inainte[i] + z.plus[i].tot), 'punctele se adună');
      verifica(z.mult === (s.ture > 1 && s.tura === s.ture ? 2 : 1), 'puncte duble doar în ultima tură');
      for (const x of m.carti) { if (st.carti.has(x.carte)) st.repetate++; st.carti.add(x.carte); }
    }
    if (s.faza === 'chemare') { if (s.chemare.pas === 'alege') st.chemari++; if (s.chemare.pleaca) st.schimburi++; }
    if (pauze && r() < 0.2 && s.faza !== 'final') {
      const { nr } = s, ramas = s.pana - ceas.t, pana3 = s.scena && s.scena.start - ceas.t;
      joc.comanda('pauza');
      ceas.t += 90000;
      joc.comanda('pauza');
      verifica(joc.s.nr === nr && joc.s.pana - ceas.t === ramas, 'pauza mută sfârșitul fazei');
      if (s.faza === 'spectacol') verifica(joc.s.scena.start - ceas.t === pana3, 'pauza mută începutul spectacolului');
    }
    if (reia && r() < 0.25) {
      const salvat = JSON.parse(JSON.stringify(joc.instantaneu()));
      joc.opreste();
      ceas.t += 20000;
      const nou = new Joc({ ceas, aleator: r, istoric });
      nou.reia(salvat);
      joc = nou;
      asculta(joc);
      for (const o of lista) { o.joc = joc; if (o.legat) joc.conectat(o.id); }
    }
    for (const o of lista) if (r() < pleaca) {
      if (o.legat) joc.deconectat(o.id); else joc.conectat(o.id);
      o.legat = !o.legat;
    }
  }
  const fin = joc.vedereEcran();
  verifica(fin.titluri && fin.echipe.length >= 3 && fin.scene.length === st.runde, 'încheierea');
  verifica(st.runde === ture * joc.s.echipe.length, 'fiecare echipă urcă pe scenă o dată în fiecare tură');
  st.minute = (ceas.acum() - start) / 60000;
  st.joc = joc;
  st.lista = lista;
  return st;
}

// ——— probele ———
const inceput = Date.now();
let jocuri = 0;
const J = o => { jocuri++; return joaca(o); };

// 0. conținutul: ce scrie e întreg și se potrivește
{
  const ids = new Set(CARTI.map(k => k.id)), sunete = SUNETE.map(x => x.id);
  for (const k of CARTI) {
    verifica(Array.isArray(SURORI[k.id]) && SURORI[k.id].length >= 6 && SURORI[k.id].every(x => ids.has(x) && x !== k.id), 'cărțile care seamănă cu ' + k.id);
    verifica(!!film(k.mima, {}), 'actorul nu știe să mimeze ' + k.id);
  }
  verifica(new Set(TOANE.map(t => t.id)).size === TOANE.length, 'două toane cu același id');
  for (const p of PILDE) {
    verifica([p.carte, ...p.momeli].every(x => ids.has(x)) && new Set([p.carte, ...p.momeli]).size === 4, 'exemplul din tutorial: ' + p.carte);
    verifica(CULORI[p.lumina] !== undefined && sunete.includes(p.sunet) && !!film(p.poze, {}), 'indiciile din tutorial: ' + p.carte);
  }
  verifica(SPUNE.echipe.length === TUTORIAL.length && SPUNE.singuri.length === TUTORIAL.length && INCALZIRI.length >= 10, 'pașii tutorialului');
  verifica(TUTORIAL.reduce((a, b) => a + b, 0) <= 60000, 'tutorialul trece de un minut');
  verifica(JSON.stringify(petale([[0, 0], [6000, 1]], 12000)) === JSON.stringify([0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]), 'petalele iau culoarea care a ținut mai mult');
}

// 1. orice număr de oameni, cu jucători de probă
for (let n = 3; n <= 32; n++) for (let k = 0; k < 3; k++) J({ samanta: n * 100 + k, boti: Math.min(28, n), oameni: Math.max(0, n - 28) });
// 2. oameni care apasă ce le arată telefonul, cu plecări, pauze și reluări
{
  let erori = 0, desenate = 0, runde = 0, toane = 0, schimburi = 0;
  for (let k = 0; k < 60; k++) {
    const x = J({ samanta: 9000 + k, oameni: 3 + (k % 22), boti: k % 4, pleaca: k % 3 ? 0.04 : 0, pauze: k % 2 === 0, reia: k % 5 === 0 });
    erori += x.lista.reduce((a, o) => a + (o.erori || 0), 0);
    desenate += x.desenate; runde += x.runde; toane += x.toane; schimburi += x.schimburi;
  }
  verifica(desenate < runde * 0.25, `actorul desenat a jucat în ${desenate} scene din ${runde}, deși erau oameni`);
  verifica(toane > runde * 0.4 && schimburi > 10, 'toanele și Chemarea');
  if (process.argv.includes('-v')) console.log({ erori, desenate, runde, toane, schimburi });
}
// 3. toate felurile de împărțire
for (const cate of [1, 3, 4, 5, 6]) for (const n of [5, 6, 9, 12, 20]) for (const ture of [1, 2, 3]) J({ samanta: cate * 1000 + n * 10 + ture, boti: n, cate, ture });

// 4. toanele, vestitorul, exemplele și încălzirile ies toate, fără repetare, până se termină lista
{
  const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(5) });
  const iesite = Array.from({ length: TOANE.length }, () => joc.toanaNoua().id);
  verifica(new Set(iesite).size === TOANE.length, 'toanele se repetă prea devreme');
}
// câte ture: singuri, de la șase oameni în sus, una; altfel două. Ce alege gazda are întâietate
for (const [n, cate, alese, asteptat] of [[3, 0, 0, 2], [5, 0, 0, 2], [6, 0, 0, 2], [6, 1, 0, 1], [7, 1, 0, 1], [7, 1, 2, 2], [8, 0, 0, 2], [20, 0, 1, 1], [20, 0, 3, 3]]) {
  const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(n) });
  for (let k = n; k > 0; k -= 8) joc.adaugaBoti(Math.min(8, k));
  joc.comanda('cate', { n: cate });
  if (alese) joc.comanda('ture', { n: alese });
  verifica(joc.vedereEcran().ture === asteptat, `la ${n} oameni se arată ${joc.vedereEcran().ture} ture`);
  joc.comanda('porneste');
  verifica(joc.s.ture === asteptat, `la ${n} oameni se joacă ${joc.s.ture} ture`);
}
// 5. rolurile: în echipe de patru, după patru ture, aproape fiecare a fost de toate
{
  const ceas = new CeasInventat();
  const joc = new Joc({ ceas, aleator: zar(77) });
  joc.adaugaBoti(8); joc.adaugaBoti(8);
  joc.comanda('cate', { n: 4 });
  for (let j = 0; j < 2; j++) {
    joc.comanda('porneste');
    while (joc.s.faza !== 'final') ceas.urmatorul();
    joc.comanda('nou');
  }
  const cate = joc.s.jucatori.map(p => TREBURI.filter(t => p.roluri[t]).length);
  verifica(cate.reduce((a, b) => a + b, 0) / cate.length > 3.2, 'rolurile nu se rotesc: ' + cate);
}
// 6. ce refuză motorul și ce se întâmplă pe drumul scurt al luminilor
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
  let salutari = 0;
  joc.on('salut', () => { salutari++; });
  for (let i = 0; i < 5; i++) joc.actiune(p.id, 'salut', {});
  verifica(salutari === 1, 'salutul se aude o dată, nu la fiecare apăsare');
  joc.adaugaBoti(3);
  verifica(joc.cateBresle() === 0, 'la patru oameni joacă fiecare singur');
  joc.comanda('porneste');
  refuza(() => joc.actiune(p.id, 'vot', { nr: joc.s.nr, k: 1 }), 'nu e deschis');
  joc.comanda('continua');
  verifica(joc.s.faza === 'culise', 'tutorialul se poate sări cu o apăsare');
  // sari până când Ana mimează
  while (joc.s.scena.mima[0] !== p.id) { joc.comanda('continua'); while (joc.s.faza !== 'culise') joc.comanda('continua'); }
  refuza(() => joc.actiune(p.id, 'alege', { carte: 'leu' }), 'Cartea o alege');
  refuza(() => joc.actiune(p.id, 'gata', {}), 'Întâi alege');
  joc.actiune(p.id, 'urc', {});
  refuza(() => joc.actiune(p.id, 'alege', { carte: 'nu-exista' }), 'trei cărți');
  refuza(() => joc.actiune(p.id, 'constructor', {}), 'Nu știu');
  joc.actiune(p.id, 'alege', { nr: joc.s.nr, carte: joc.vedereJucator(p.id).oferta[0] });
  joc.actiune(p.id, 'gata', { nr: joc.s.nr });
  verifica(joc.s.faza === 'spectacol' && joc.s.scena.poze === null, 'omul mimează pe viu, fără actor desenat');
  refuza(() => joc.actiune(p.id, 'lumina', { c: 1 }), 'altcineva');
  refuza(() => joc.actiune(p.id, 'cuvant', { text: 'Ceva' }), 'altcineva');
  // rândul în care Ana ajută: luminile, sunetele și cuvântul sunt ale ei
  do { joc.comanda('continua'); while (joc.s.faza !== 'culise') joc.comanda('continua'); } while (!joc.s.scena.lumini.includes(p.id));
  joc.comanda('continua');
  joc.actiune(p.id, 'lumina', { c: 2 });
  verifica(joc.s.scena.film.l.length === 0, 'lumina nu merge înainte de „3, 2, 1”');
  ceas.t = joc.s.scena.start + 1000;
  joc.s.boti = [];
  let stari = 0, vazute = [];
  joc.on('schimbare', () => { stari++; });
  joc.on('lumina', c => vazute.push(c));
  for (const c of [2, 2, 5, 99, -1, 3]) { joc.actiune(p.id, 'lumina', { nr: joc.s.nr, c }); ceas.t += 200; }
  joc.actiune(p.id, 'sunet', { nr: joc.s.nr, k: 4 });
  verifica(vazute.join() === '2,5,3' && joc.s.scena.film.s.length === 1 && stari === 0, 'luminile și sunetele merg pe drumul scurt: ' + vazute);
  for (const [t, m] of [['', 'Scrie un cuvânt'], ['doi pași', 'Un singur cuvânt'], ['Moise', 'nume proprii'], ['abc1', 'doar litere'], ['x'.repeat(17), 'prea lung']]) refuza(() => joc.actiune(p.id, 'cuvant', { text: t }), m);
  joc.s.scena.toana = null;
  joc.actiune(p.id, 'cuvant', { text: '„liniŞte”!' });
  verifica(joc.s.scena.spus === 'Liniște' && joc.vedereJucator(p.id).cuvantulMeu === 'Liniște' && joc.vedereEcran().scena.spus === undefined, 'cuvântul curățat, ascuns până la rândul lui');
  refuza(() => joc.actiune(p.id, 'vot', { nr: 1, k: 0 }), 'Prea târziu');
  verifica(joc.vedereJucator(p.id).gazda === true, 'primul om legat e gazda');
}
// 7. rolul de a mima se poate da altcuiva, dar numai înainte de a vedea cărțile
{
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(8) });
  const om = Array.from({ length: 9 }, (_, i) => { const p = joc.adaugaJucator({ nume: 'Om ' + 'abcdefghi'[i] }); joc.conectat(p.id); return p; });
  joc.comanda('porneste'); joc.comanda('continua');
  const sc = joc.s.scena, eu = sc.mima[0], altul = joc.s.echipe[sc.echipa].membri.find(id => id !== eu), rol = TREBURI.filter(t => sc[t].includes(altul));
  joc.actiune(eu, 'schimba', { cu: altul });
  verifica(sc.mima[0] === altul && TREBURI.filter(t => sc[t].includes(eu)).join() === rol.join(), 'schimbul de roluri');
  joc.actiune(altul, 'urc', {});
  let refuzat = false;
  try { joc.actiune(altul, 'schimba', { cu: eu }); } catch (e) { refuzat = true; }
  verifica(refuzat && om.length === 9, 'după ce a văzut cărțile, rolul nu se mai dă');
}
// 7b. echipa cu un om mai puțin cântărește la vot cât celelalte, și în sală, și pe scenă
{
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(19) });
  for (const n of [8, 8, 3]) joc.adaugaBoti(n);
  joc.comanda('porneste');
  let nr = 0, vazute = 0;
  while (joc.s.faza !== 'final') {
    ceas.urmatorul();
    const s = joc.s;
    if (s.faza !== 'vot' || s.nr === nr) continue;
    nr = s.nr; vazute++;
    for (const e of s.echipe) {
      const v = e.membri.filter(id => !s.scena.mima.includes(id)), cat = v.length + v.filter(id => s.masa.dublu[id]).length;
      verifica(cat === (s.scena.echipe.includes(e.nr) ? 3 : 4), `echipa de ${e.membri.length} cântărește ${cat}`);
    }
  }
  verifica(vazute === 10, 'zece runde la 19 oameni');
}
// 8. cartea jucată de curând vine ultima
{
  const a = J({ samanta: 1, boti: 20, istoric: new Istoric(null) });
  verifica(a.repetate === 0 || CARTI.length < 84, `${a.repetate} cărți repetate într-un joc de 20 (${a.carti.size} diferite)`);
}
// 9. momelile seamănă cu adevărat cu ce s-a mimat
{
  let bune = 0, cate = 0;
  for (let k = 0; k < 12; k++) {
    const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(600 + k) });
    joc.adaugaBoti(8); joc.adaugaBoti(8);
    joc.comanda('porneste');
    while (joc.s.faza !== 'vot') ceas.urmatorul();
    for (const x of joc.s.masa.carti) if (!x.real) { cate++; if (asemanare(joc.s.scena.carte, x.carte) > 0.55) bune++; }
  }
  verifica(bune / cate > 0.7, `doar ${bune} din ${cate} momeli seamănă`);
}

// ——— câteva numere, ca să se vadă dacă jocul arată bine ———
const tabel = [];
for (const [n, cate] of [[3, 0], [5, 0], [7, 1], [8, 0], [12, 0], [16, 0], [20, 0], [24, 0], [28, 0]]) {
  let min = 0, g = 0, t = 0, rep = 0, dif = 0, k = 0, runde = 0, imp = 0, pac = 0, e = 0;
  for (; k < 12; k++) { const x = J({ samanta: 50000 + n * 50 + k, boti: n, cate }); min += x.minute; g += x.gasit; t += x.total; rep += x.repetate; dif += x.carti.size; runde += x.runde; imp += x.impartite; pac += x.pacaliti; e = x.joc.singuri() ? 0 : x.joc.s.echipe.length; }
  tabel.push({ oameni: n, echipe: e || 'singuri', minute: (min / k).toFixed(1), 'găsesc': Math.round(100 * g / t) + '%', 'runde cu sala împărțită': Math.round(100 * imp / runde) + '%', 'runde cu păcăliți': Math.round(100 * pac / runde) + '%', 'cărți pe masă': Math.round(dif / k), repetate: (rep / k).toFixed(1) });
}
console.table(tabel);
console.log(`${jocuri} jocuri întregi, ${probe} verificări, toate bune (${((Date.now() - inceput) / 1000).toFixed(1)} s, ${CARTI.length} de cărți).`);
