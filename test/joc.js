'use strict';
// „npm test”: joacă sute de jocuri întregi într-o clipă, cu un ceas inventat, și verifică regulile la fiecare pas.
// Jucătorii sunt fie de probă (îi mută jocul), fie „oameni” care apasă pe telefon exact ce le arată telefonul.
const { Joc, EroareJoc, TIMP, RAGAZ, TREBURI, asemanare } = require('../joc');
const { CARTI } = require('../carti');
const { SURORI } = require('../surori');
const continut = require('../continut'), { TOANE, PILDE, MIME, MOTIV_MIMA, INCALZIRI, TUTORIAL, PAS, PUNCTE_LA, SPUNE, SUNETE, CULORI } = continut;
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
  gandeste() { this.ceas.peste(500 + this.r() * (this.joc.s.faza === 'mima' ? 2500 : 5500), () => { if (this.legat) this.fa(); this.gandeste(); }); }
  incearca(tip, d) {
    try { this.joc.actiune(this.id, tip, d); } catch (e) { if (!(e instanceof EroareJoc)) throw e; this.erori = (this.erori || 0) + 1; this.ultima = tip + ': ' + e.message; }
  }
  fa() {
    if (this.r() < this.lenes || this.joc.s.pauza) return;
    const v = this.joc.vedereJucator(this.id), r = this.r, nr = v.nr, una = a => a[Math.floor(r() * a.length)];
    if (v.faza !== 'tabara' && !v.echipa) return;
    const am = t => v.rol && v.rol.includes(t), toana = v.scena && v.scena.toana;
    const cuvant = () => (toana && toana.maxLitere ? 'Dor' : toana && toana.litera ? toana.litera + 'ama' : una(CUVINTE));
    switch (v.faza) {
      case 'tabara': if (r() < 0.2) this.incearca('salut', {}); if (v.bresle && r() < 0.1) this.incearca('muta', { breasla: Math.floor(r() * v.bresle) }); break;
      case 'tutorial': this.incearca('vot', { nr, k: Math.floor(r() * 4) }); break;
      case 'culise':
        if (!v.peScena) return;
        if (!v.carte) { if (am('alege')) this.incearca('alege', { nr, carte: una(v.oferta) }); return; }
        for (const t of v.treburi) if (!v.dat[t] || r() < 0.1) this.incearca(t, t === 'culoare' ? { nr, c: Math.floor(r() * 8) } : t === 'sunet' ? { nr, k: Math.floor(r() * 15) } : { nr, text: cuvant() });
        break;
      case 'mima': if (am('sunet') && v.scena.dat.sunet) this.incearca('suna', { nr }); break;
      case 'momeala': if (v.momeala) this.incearca('momeala', { nr, carti: Array.from({ length: v.momeala.cate }, () => una(v.momeala.carti)) }); break;
      case 'vot': if (!v.peScena && (v.vot === null || r() < 0.15)) this.incearca('vot', { nr, k: una(v.masa.carti.map((_, k) => k).filter(k => !v.aleNoastre.includes(k))) }); break;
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
  // fiecare carte e într-un singur loc: nevăzută, văzută într-o mână, arsă ori în jocul rundei
  const inRunda = ['culise', 'indicii', 'mima', 'momeala', 'vot', 'dezvaluire'].includes(s.faza);
  const maini = inRunda && s.momeli ? [...s.momeli.casa, ...Object.values(s.momeli.echipe).flatMap(m => m.carti)] : [];
  verifica(new Set(maini).size === maini.length, 'aceeași carte în două mâini');
  const unde = [...s.pachet, ...s.vazute, ...s.arse, ...(inRunda ? new Set([...sc.oferta, ...maini, ...(s.masa ? s.masa.carti.map(x => x.carte) : [])]) : [])];
  verifica(unde.length === CARTI.length && new Set(unde).size === CARTI.length, `o carte pierdută ori de două ori în pachet (${s.faza}, tura ${s.tura})`);
  if (sc) {
    const echipa = s.echipe[sc.echipa].membri, cuRol = TREBURI.flatMap(t => sc[t]);
    verifica(sc.alege.length >= 1 && sc.culoare.length === 1 && sc.cuvant.length === 1 && sc.sunet.length <= 1, 'fiecare indiciu îl dă un singur om');
    for (const id of [...cuRol, ...sc.mima]) verifica(echipa.includes(id), 'pe scenă e cineva din altă echipă');
    verifica(sc.mima.length >= 1 && new Set(sc.mima).size === sc.mima.length, 'mimează cel puțin un om, fiecare o dată');
    if (echipa.every(id => joc.jucator(id).bot)) verifica(sc.mima.length === echipa.length, 'mimează toată echipa');
    if (s.faza === 'culise') verifica(echipa.every(id => cuRol.includes(id) || !joc.prezent(joc.jucator(id))), 'cineva din echipa de pe scenă n-are nimic de făcut');
    if (new Set(cuRol).size > 2) verifica(new Set(cuRol).size === cuRol.length, 'de la trei oameni în sus, fiecare are un singur rol');
    verifica(sc.oferta.length === 3 && new Set(sc.oferta).size === 3, 'trei cărți deosebite de ales');
    if (s.faza !== 'culise') {
      verifica(sc.oferta.includes(sc.carte), 'cartea mimată e una dintre cele trei');
      verifica(sc.dat.culoare.v >= 0 && sc.dat.culoare.v < 8 && sc.dat.cuvant.v.length > 1, 'culoarea și cuvântul sunt mereu');
      verifica(!sc.dat.sunet || SUNETE[sc.dat.sunet.v], 'sunetul dat e unul dintre cele știute');
    }
  }
  if (s.faza === 'momeala') for (const [nr, m] of Object.entries(s.momeli.echipe)) {
    verifica(sc.echipa !== Number(nr), 'echipa de pe scenă nu pune momeli');
    verifica(m.carti.length === (s.momeli.cate > 1 ? 6 : 5) && !m.carti.includes(sc.carte), 'cărțile de momeală');
  }
  if (s.masa && ['vot', 'dezvaluire'].includes(s.faza)) {
    const m = s.masa, pun = s.echipe.length - 1, cate = !joc.singuri() && pun === 2 ? 2 : 1;
    verifica(m.carti.length === 1 + Math.max(4, pun * cate), `${m.carti.length} cărți pe masă la ${s.echipe.length} echipe`);
    verifica(new Set(m.carti.map(x => x.carte)).size === m.carti.length, 'aceeași carte de două ori pe masă');
    verifica(m.carti.filter(x => x.real).length === 1 && m.carti.find(x => x.real).carte === sc.carte, 'o singură carte adevărată');
    for (const e of s.echipe) verifica(m.carti.filter(x => !x.real && x.echipa === e.nr).length === (sc.echipa === e.nr ? 0 : cate), 'fiecare echipă își pune momelile');
    for (const [id, k] of Object.entries(m.voturi)) {
      verifica(m.carti[k].real || m.carti[k].echipa !== joc.jucator(id).echipa, 'vot pentru momeala echipei lui');
      verifica(joc.jucator(id).echipa !== sc.echipa, 'cineva de pe scenă a votat');
    }
  }
}

// Nimeni din celelalte echipe nu are voie să afle înainte de vreme care e cartea adevărată ori ce indicii vin.
const are = (t, carte) => new RegExp(`"${carte}"(?!:)`).test(t); // ca valoare, nu ca nume de câmp
// unele animale, toane și mime au același id cu o carte
const curat = v => JSON.stringify(v, (k, x) => (['animal', 'toana', 'proba', 'titluri', 'gata', 'rol'].includes(k) ? undefined : x));
function verificaSecretele(joc) {
  const s = joc.s, sc = s.scena, pana = ['culise', 'indicii', 'mima', 'momeala'].includes(s.faza);
  for (const p of s.jucatori) {
    const v = joc.vedereJucator(p.id), t = curat(v);
    verifica(!t.includes(p.token), 'tokenul pleacă în stare');
    verifica(t.length < 9000, `starea unui telefon are ${t.length} de litere`);
    if (!sc) continue;
    if (p.echipa === sc.echipa) { if (sc.carte) verifica(v.carte === sc.carte, 'cineva din echipa de pe scenă nu vede cartea'); continue; }
    if (pana && sc.carte) verifica(!are(t, sc.carte), `telefonul cuiva din altă echipă vede cartea adevărată (${s.faza})`);
    if (pana && s.faza !== 'momeala') verifica(!sc.oferta.some(c => are(t, c)), 'telefonul altcuiva vede cele trei cărți');
    if (['culise', 'indicii'].includes(s.faza)) verifica(v.scena.proba === null, 'mima spusă în cuvinte se vede înainte de vreme');
    if (s.faza === 'culise') verifica(v.scena.dat === undefined && v.dat === undefined, 'indiciile se văd înainte de vreme');
    if (s.faza === 'vot') verifica(v.real === undefined && v.direct === undefined, 'telefonul cuiva care votează vede răspunsul');
  }
  const v = joc.vedereEcran(), e = curat(v);
  verifica(e.length < 24000, `starea ecranului are ${e.length} de litere`);
  if (v.momeala) { // desenele de adus dinainte: cartea adevărată e printre ele, dar nimic nu o arată
    const l = v.momeala.deAdus;
    verifica(l.length >= 11 && l.includes(sc.carte) && l.join() === l.slice().sort().join() && new Set(l).size === l.length, `cărțile de adus dinainte: ${l.length}`);
    delete v.momeala.deAdus;
  }
  if (pana && sc.carte) verifica(!are(curat(v), sc.carte), `ecranul primește cartea adevărată înainte de vreme (${s.faza})`);
  if (s.faza === 'culise') verifica(v.scena.dat === undefined, 'ecranul arată indiciile înainte de vreme');
  if (s.faza === 'vot') verifica(!e.includes('"real"') && !e.includes('"ale"') && !e.includes('"voturi"'), 'ecranul știe răspunsul înainte de vreme');
  verifica(!e.includes('"token"') && !e.includes('"limpede"'), 'ecranul primește ce nu-i trebuie');
}

// Punctele, socotite încă o dată, din regula scrisă: ca la Dixit, pe echipe.
function puncteleBune(joc) {
  const s = joc.s, m = s.masa, z = s.rezultat, scena = s.scena.echipa;
  const ale = nr => Object.entries(m.voturi).filter(([id]) => joc.jucator(id).echipa === nr).map(x => x[1]);
  const raspuns = {}, celelalte = s.echipe.filter(e => e.nr !== scena && (ale(e.nr).length || e.membri.some(id => joc.prezent(joc.jucator(id)))));
  for (const e of celelalte) {
    const l = ale(e.nr), cate = k => l.filter(x => x === k).length, max = Math.max(0, ...l.map(cate));
    raspuns[e.nr] = l.length ? l.find(k => cate(k) === max) : null; // la egalitate, cea votată prima
  }
  const auGhicit = celelalte.filter(e => raspuns[e.nr] === z.real), auVotat = celelalte.filter(e => raspuns[e.nr] !== null);
  verifica(z.gasit === auGhicit.length && z.total === celelalte.length, 'câte echipe au ghicit');
  for (const e of s.echipe) {
    let p = 0;
    if (auGhicit.length > 0 && auGhicit.length < celelalte.length) { if (e.nr === scena || auGhicit.includes(e)) p = 3; } else if (e.nr !== scena && auVotat.includes(e)) p = 2;
    p += auVotat.filter(x => raspuns[x.nr] !== z.real && m.carti[raspuns[x.nr]].echipa === e.nr).length;
    verifica(z.plus[e.nr].tot === p && e.puncte === z.inainte[e.nr] + p, `echipa ${e.nr} trebuia să ia ${p}, a luat ${z.plus[e.nr].tot}`);
  }
  verifica(JSON.stringify([].concat(...z.ordine).sort()) === JSON.stringify(m.carti.map((_, k) => k).sort()) && z.ordine[z.ordine.length - 1][0] === z.real, 'dezvăluirea arată fiecare carte o dată, iar la urmă pe cea adevărată');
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
  const st = { bune: 0, voturi: 0, runde: 0, unele: 0, toate: 0, niciuna: 0, gol: 0, scena: 0, carti: new Set(), repetate: 0, date: new Set(), intoarse: 0, chemari: 0, schimburi: 0, toane: 0 };
  // O carte dată deja în meciul acesta se întoarce numai după ce s-au terminat cele nevăzute.
  const seDau = (carti, s) => {
    const vechi = carti.filter(id => st.date.has(id));
    verifica(!vechi.length || !s.pachet.length, `s-a întors „${vechi[0]}”, deși mai erau ${s.pachet.length} cărți nevăzute`);
    st.intoarse += vechi.length;
    for (const id of carti) st.date.add(id);
  };
  let nrVechi = 0, pasi = 0;
  while (joc.s.faza !== 'final') {
    verifica(pasi++ < 90000, 'jocul nu se termină');
    verifica(ceas.urmatorul(), 'jocul s-a oprit în faza ' + joc.s.faza);
    const s = joc.s;
    if (s.nr === nrVechi) continue;
    nrVechi = s.nr;
    verificaStarea(joc);
    verificaSecretele(joc);
    if (s.faza === 'culise') seDau(s.scena.oferta, s);
    if (s.faza === 'momeala') seDau([...s.momeli.casa, ...Object.values(s.momeli.echipe).flatMap(m => m.carti)], s);
    if (s.faza === 'mima') {
      if (s.scena.toana) st.toane++;
      verifica(!!s.scena.proba === s.scena.mima.every(id => joc.jucator(id).bot), 'în cuvinte se spune doar mima jucătorilor de probă; oamenii mimează pe viu');
    }
    if (s.faza === 'dezvaluire') {
      const z = s.rezultat, m = s.masa;
      puncteleBune(joc);
      st.runde++; st[z.cum]++; st.scena += z.plus[s.scena.echipa].tot;
      for (const k of Object.values(m.voturi)) { st.voturi++; if (k === z.real) st.bune++; }
      for (const x of m.carti) { if (st.carti.has(x.carte)) st.repetate++; st.carti.add(x.carte); }
    }
    if (s.faza === 'chemare') { if (s.chemare.pas === 'alege') st.chemari++; if (s.chemare.pleaca) st.schimburi++; }
    if (pauze && r() < 0.2 && s.faza !== 'final') {
      const { nr } = s, ramas = s.pana - ceas.t, trecut = ceas.t - s.la;
      joc.comanda('pauza');
      ceas.t += 90000;
      joc.comanda('pauza');
      verifica(joc.s.nr === nr && joc.s.pana - ceas.t === ramas && ceas.t - joc.s.la === trecut, 'pauza mută toată faza');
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
    for (const o of lista) if (r() < pleaca) {
      if (o.legat) joc.deconectat(o.id); else joc.conectat(o.id);
      o.legat = !o.legat;
    }
  }
  const fin = joc.vedereEcran();
  verifica(fin.titluri && fin.echipe.length >= 3 && fin.scene.length === st.runde, 'încheierea');
  verifica(pleaca ? st.runde <= ture * joc.s.echipe.length : st.runde === ture * joc.s.echipe.length, 'fiecare echipă urcă pe scenă o dată în fiecare tură');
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
    verifica(!!MIME[k.mima], 'mima nu e spusă în cuvinte: ' + k.id);
  }
  verifica(Object.values(MOTIV_MIMA).every(x => MIME[x]), 'mimele potrivite cu motivele');
  verifica(new Set(TOANE.map(t => t.id)).size === TOANE.length && TOANE.every(t => ['mima', 'cuvant'].includes(t.la)), 'toanele');
  for (const p of PILDE) {
    verifica([p.carte, ...p.momeli].every(x => ids.has(x)) && new Set([p.carte, ...p.momeli]).size === 4, 'exemplul din tutorial: ' + p.carte);
    verifica(CULORI[p.culoare] !== undefined && CARTI.find(k => k.id === p.carte).culori.includes(p.culoare) && !!p.mima, 'indiciile din tutorial: ' + p.carte);
  }
  verifica(sunete.length === 15 && Object.keys(CULORI).length === 8, 'opt culori și cincisprezece sunete');
  for (const l of [SPUNE.echipe, SPUNE.singuri]) verifica(l.length === TUTORIAL.length && l[PAS.puncte].length === PUNCTE_LA.length, 'textele tutorialului');
  verifica(TUTORIAL.length === Object.keys(PAS).length && PUNCTE_LA[PUNCTE_LA.length - 1] + 3000 < TUTORIAL[PAS.puncte] && INCALZIRI.length >= 10, 'pașii tutorialului');
  verifica(TUTORIAL.reduce((a, b) => a + b, 0) <= 80000, 'tutorialul ține mai mult de 80 de secunde');
}

// 1. orice număr de oameni, cu jucători de probă
for (let n = 3; n <= 32; n++) for (let k = 0; k < 3; k++) J({ samanta: n * 100 + k, boti: Math.min(28, n), oameni: Math.max(0, n - 28) });
// 2. oameni care apasă ce le arată telefonul, cu plecări, pauze și reluări
{
  let erori = 0, runde = 0, toane = 0, schimburi = 0;
  for (let k = 0; k < 60; k++) {
    const x = J({ samanta: 9000 + k, oameni: 3 + (k % 22), boti: k % 4, pleaca: k % 3 ? 0.04 : 0, pauze: k % 2 === 0, reia: k % 5 === 0 });
    erori += x.lista.reduce((a, o) => a + (o.erori || 0), 0);
    runde += x.runde; toane += x.toane; schimburi += x.schimburi;
  }
  verifica(toane > runde * 0.4 && schimburi > 10, 'toanele și Chemarea');
  if (process.argv.includes('-v')) console.log({ erori, runde, toane, schimburi });
}
// 3. toate felurile de împărțire
for (const cate of [1, 3, 4, 5, 6]) for (const n of [5, 6, 9, 12, 20]) for (const ture of [1, 2, 3]) J({ samanta: cate * 1000 + n * 10 + ture, boti: n, cate, ture });

// 4. toanele, vestitorul, exemplele și încălzirile ies toate, fără repetare, până se termină lista
{
  const cu = boti => { const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(5) }); for (let k = boti; k > 0; k -= 8) joc.adaugaBoti(Math.min(8, k)); joc.comanda('porneste'); return joc; };
  const mai = cu(16), iesite = Array.from({ length: TOANE.length }, () => mai.toanaNoua(mai.s.echipe[0]).id);
  verifica(new Set(iesite).size === TOANE.length, 'toanele se repetă prea devreme');
  const unul = cu(4);
  verifica(unul.singuri() && Array.from({ length: 200 }, () => unul.toanaNoua(unul.s.echipe[0]).id).every(id => !TOANE.find(t => t.id === id).coleg), 'cine mimează singur nu primește o poruncă pentru mai mulți');
}
// câte echipe: până la șapte oameni joacă fiecare singur, apoi cel puțin patru echipe. Ce alege gazda are întâietate
for (const [n, cate, asteptat] of [[3, 0, 0], [7, 0, 0], [8, 0, 4], [17, 0, 4], [18, 0, 5], [20, 0, 5], [22, 0, 5], [23, 0, 6], [28, 0, 6], [7, 3, 3], [5, 3, 0], [20, 4, 4], [20, 1, 5]]) {
  const joc = new Joc({ ceas: new CeasInventat(), aleator: zar(n) });
  for (let k = n; k > 0; k -= 8) joc.adaugaBoti(Math.min(8, k));
  joc.comanda('cate', { n: cate });
  verifica(joc.vedereEcran().bresle === asteptat && joc.vedereEcran().ture === 2, `la ${n} oameni se fac ${joc.vedereEcran().bresle} echipe`);
  joc.comanda('porneste');
  verifica(joc.s.echipe.length === (asteptat || n), 'câte echipe joacă');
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
// 5a. „Acasă” și „Jucăm iar”: gazda încheie jocul oricând, ori pornește îndată altul, cu aceiași oameni
{
  const ceas = new CeasInventat();
  const joc = new Joc({ ceas, aleator: zar(51) });
  joc.adaugaBoti(8); joc.adaugaBoti(4);
  const oameni = joc.s.jucatori.map(p => p.id).join();
  const panaLa = faza => { for (let i = 0; joc.s.faza !== faza; i++) if (i > 5000 || !ceas.urmatorul()) throw new Error('jocul n-a ajuns la ' + faza); };
  for (const oprit of ['tutorial', 'culise', 'indicii', 'mima', 'momeala', 'vot', 'dezvaluire', 'clasament', 'final']) {
    joc.comanda('porneste');
    panaLa(oprit);
    if (oprit === 'vot') joc.comanda('pauza'); // și din pauză se poate pleca acasă
    joc.comanda('nou');
    const s = joc.s;
    verifica(s.faza === 'tabara' && !s.pauza && !s.echipe.length && !s.scena && !s.masa && !s.momeli && !s.rezultat, 'acasă din ' + oprit);
    verifica(s.jucatori.map(p => p.id).join() === oameni && s.jucatori.every(p => p.gasite === 0), 'cine era în joc rămâne în tabără, după ' + oprit);
  }
  joc.comanda('porneste');
  panaLa('final');
  const jocuri = joc.s.jocuri;
  joc.comanda('iar');
  verifica(joc.s.faza === 'tutorial' && joc.s.jocuri === jocuri + 1 && joc.s.echipe.every(e => e.puncte === 0) && joc.s.jucatori.map(p => p.id).join() === oameni, '„Jucăm iar” pornește îndată alt joc, cu aceiași oameni și fără puncte');
  panaLa('final');
  for (const p of joc.s.jucatori.slice(2)) joc.comanda('scoate', { id: p.id }); // au rămas doi
  let zis = '';
  try { joc.comanda('iar'); } catch (e) { zis = e.message; }
  verifica(zis.includes('trei jucători') && joc.s.faza === 'tabara', 'cu prea puțini oameni, „Jucăm iar” duce în tabără și spune de ce: ' + zis);
}
// 6. ce refuză motorul și cum merge o rundă jucată de un singur om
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
  const urmatoarea = () => { do joc.comanda('continua'); while (joc.s.faza !== 'culise'); };
  while (joc.s.scena.mima[0] !== p.id) urmatoarea(); // sari până când e rândul Anei
  verifica([...TREBURI.slice(0, 3), 'mima'].every(t => joc.s.scena[t].join() === p.id) && !joc.s.scena.sunet.length, 'cine joacă singur alege cartea și dă și culoarea, și cuvântul, și mima');
  refuza(() => joc.actiune(p.id, 'culoare', { c: 1 }), 'Întâi se alege cartea');
  refuza(() => joc.actiune(p.id, 'alege', { carte: 'nu-exista' }), 'trei cărți');
  refuza(() => joc.actiune(p.id, 'constructor', {}), 'Nu știu');
  joc.actiune(p.id, 'alege', { nr: joc.s.nr, carte: joc.vedereJucator(p.id).oferta[0] });
  refuza(() => joc.actiune(p.id, 'alege', { carte: joc.s.scena.oferta[1] }), 'aleasă deja');
  joc.s.scena.toana = null;
  refuza(() => joc.actiune(p.id, 'culoare', { c: 8 }), 'una dintre culori');
  refuza(() => joc.actiune(p.id, 'sunet', { k: 2 }), 'altcineva');
  for (const [t, m] of [['', 'Scrie un cuvânt'], ['doi pași', 'Un singur cuvânt'], ['Moise', 'nume proprii'], ['abc1', 'doar litere'], ['x'.repeat(17), 'prea lung']]) refuza(() => joc.actiune(p.id, 'cuvant', { text: t }), m);
  joc.actiune(p.id, 'culoare', { nr: joc.s.nr, c: 4 });
  joc.actiune(p.id, 'culoare', { nr: joc.s.nr, c: 2 });
  joc.actiune(p.id, 'cuvant', { text: '„liniŞte”!' });
  verifica(joc.s.pana - ceas.acum() === RAGAZ.culise && joc.vedereJucator(p.id).dat.cuvant.v === 'Liniște' && joc.vedereEcran().scena.dat === undefined && joc.vedereEcran().scena.gata.length === 2, 'când sunt date toate indiciile, faza se scurtează, dar indiciile rămân ascunse');
  while (joc.s.faza === 'culise') ceas.urmatorul();
  const v = joc.vedereEcran().scena;
  verifica(joc.s.faza === 'indicii' && v.dat.culoare.v === 2 && v.dat.cuvant.v === 'Liniște' && v.dat.cuvant.de === p.id && v.apar.culoare < v.apar.cuvant, 'indiciile apar pe ecran, întâi culoarea');
  while (joc.s.faza === 'indicii') ceas.urmatorul();
  verifica(joc.s.faza === 'mima' && joc.vedereEcran().scena.proba === null, 'omul mimează pe viu: ecranul nu spune nimic în locul lui');
  refuza(() => joc.actiune(p.id, 'suna', {}), 'altcineva');
  joc.comanda('continua'); joc.comanda('continua');
  refuza(() => joc.actiune(p.id, 'vot', { k: 0 }), 'nu votează');
  refuza(() => joc.actiune(p.id, 'vot', { nr: 1, k: 0 }), 'Prea târziu');
  // de pe telefon nu se poate nici grăbi, nici opri jocul: asta face doar gazda, la calculator
  const { nr, pana } = joc.s;
  for (const ce of ['continua', 'pauza', 'timp', 'nou', 'iar', 'porneste', 'scoate']) for (const tip of ['gazda', 'comanda', ce]) refuza(() => joc.actiune(p.id, tip, { ce, id: p.id }), 'Nu știu');
  verifica(joc.s.nr === nr && joc.s.pana === pana && !joc.s.pauza && !/gazda|reglaje/.test(JSON.stringify(joc.vedereJucator(p.id))), 'un telefon a mișcat jocul ori primește butoanele gazdei');
}
// 7. o echipă de oameni: rolurile, sunetul repetat, indiciile unui coleg plecat, votul echipei
{
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(8) }), nume = 'abcdefghijklmnop';
  for (const c of nume) joc.conectat(joc.adaugaJucator({ nume: 'Om ' + c }).id);
  joc.comanda('porneste'); joc.comanda('continua');
  const s = joc.s, sc = s.scena, unul = t => sc[t][0], refuzat = f => { try { f(); return false; } catch (e) { return e instanceof EroareJoc; } };
  verifica(s.echipe.length === 4 && TREBURI.every(t => sc[t].length === 1), 'în echipe de patru, fiecare are un singur rol');
  verifica(sc.mima.length === 4 && joc.vedereEcran().scena.mima.length === 4, 'de mimat, mimează toată echipa');
  verifica(refuzat(() => joc.actiune(unul('cuvant'), 'alege', { carte: sc.oferta[0] })), 'cartea o alege cine a ieșit la sorți');
  // nimeni n-alege: la sfârșitul timpului alege jocul, iar colegii mai au timp pentru indicii
  while (!sc.carte) ceas.urmatorul();
  verifica(s.faza === 'culise' && s.pana - ceas.acum() === TIMP.culise + TIMP.impreuna && sc.oferta.includes(sc.carte), 'cartea o alege jocul, dacă n-o alege echipa');
  verifica(joc.vedereJucator(unul('cuvant')).treburi.join() === 'cuvant' && !joc.vedereJucator(unul('alege')).treburi.length, 'fiecare are doar treaba lui');
  joc.deconectat(unul('cuvant'));
  verifica(joc.vedereJucator(unul('culoare')).treburi.join() === 'culoare,cuvant', 'treaba celui plecat o poate face un coleg');
  joc.conectat(unul('cuvant'));
  joc.actiune(unul('sunet'), 'sunet', { k: 4 });
  while (s.faza === 'culise') ceas.urmatorul();
  verifica(sc.dat.culoare.de === null && sc.dat.cuvant.de === null && sc.dat.sunet.de === unul('sunet'), 'ce n-a dat echipa pune jocul');
  while (s.faza === 'indicii') ceas.urmatorul();
  let auzite = 0, stari = 0;
  joc.on('sunet', k => { auzite += k === 4; });
  joc.on('schimbare', () => { stari++; });
  joc.actiune(unul('sunet'), 'suna', {});
  ceas.t = s.la + sc.start + 500;
  for (let i = 0; i < 6; i++) { joc.actiune(unul('sunet'), 'suna', {}); ceas.t += 200; }
  verifica(auzite === 3 && stari === 0 && refuzat(() => joc.actiune(unul('alege'), 'suna', {})), `sunetul se repetă pe drumul scurt, abia după „3, 2, 1” (${auzite})`);
  joc.comanda('continua'); joc.comanda('continua');
  // votul: hotărăsc cei mai mulți; la egalitate, cartea votată prima
  const real = s.masa.carti.findIndex(x => x.real), alta = nr => s.masa.carti.findIndex(x => !x.real && x.echipa !== nr);
  const [a, b, c] = s.echipe.filter(e => e.nr !== sc.echipa), voteaza = (e, i, k) => joc.actiune(e.membri[i], 'vot', { k });
  voteaza(a, 0, alta(a.nr)); voteaza(a, 1, real);
  verifica(joc.raspunsul(a.nr) === alta(a.nr) && joc.vedereJucator(a.membri[3]).egal, 'la egalitate, cartea votată prima');
  voteaza(a, 0, real); voteaza(a, 0, alta(a.nr));
  verifica(joc.raspunsul(a.nr) === real, 'votul schimbat trece la coadă');
  voteaza(a, 2, alta(a.nr));
  verifica(joc.raspunsul(a.nr) === alta(a.nr) && !joc.vedereJucator(a.membri[3]).egal && Object.keys(joc.vedereJucator(a.membri[3]).voturi).length === 3, 'hotărăsc cei mai mulți, iar colegii își văd voturile');
  voteaza(a, 3, real); voteaza(a, 2, real);
  for (const i of [0, 1, 2, 3]) voteaza(b, i, alta(b.nr));
  const inainte = s.pana;
  for (const i of [0, 1, 2, 3]) voteaza(c, i, alta(c.nr));
  verifica(s.pana - ceas.acum() === RAGAZ.sfat && s.pana < inainte, 'când au votat toți, echipa care nu e de o părere mai are câteva secunde de sfat');
  voteaza(a, 0, real);
  verifica(s.pana - ceas.acum() === RAGAZ.vot, 'când fiecare echipă e de o părere, votul se încheie');
  joc.comanda('continua');
  verifica(s.rezultat.cum === 'unele' && s.echipe[sc.echipa].puncte === 3 && a.puncte >= 3 && a.gasite === 1 && b.gasite === 0, 'a ghicit o echipă din trei: 3 puncte ea, 3 puncte scena');
}
// 7a. cât repetă echipa, cine lipsește de la mimă și un joc salvat de pe vremea când mima unul singur
{
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(12) });
  for (const c of 'abcdefghijklmnop') joc.conectat(joc.adaugaJucator({ nume: 'Om ' + c }).id);
  joc.comanda('porneste'); joc.comanda('continua');
  const s = joc.s, sc = s.scena, unul = t => sc[t][0];
  joc.actiune(unul('alege'), 'alege', { carte: sc.oferta[0] });
  joc.actiune(unul('culoare'), 'culoare', { c: 1 });
  joc.actiune(unul('sunet'), 'sunet', { k: 1 });
  verifica(s.pana - ceas.acum() === TIMP.culise + TIMP.impreuna, 'cât mai e un indiciu de dat, timpul nu se scurtează');
  joc.actiune(unul('cuvant'), 'cuvant', { text: 'liniște' });
  verifica(s.pana - ceas.acum() === RAGAZ.repetitie, 'după ultimul indiciu, echipa are timp să repete');
  const vechi = JSON.parse(JSON.stringify(joc.instantaneu()));
  joc.deconectat(unul('cuvant'));
  while (s.faza === 'culise') ceas.urmatorul();
  verifica(s.faza === 'indicii' && sc.mima.length === 3 && !sc.mima.includes(unul('cuvant')), 'cine a plecat nu e pus să mimeze');
  const x = vechi.s.scena, unulSingur = x.alege;
  delete x.alege;
  x.mima = unulSingur;
  for (const p of vechi.s.jucatori) { p.roluri.mima = p.roluri.alege; delete p.roluri.alege; }
  const reluat = new Joc({ ceas: new CeasInventat(), aleator: zar(12) });
  reluat.reia(vechi);
  verifica(reluat.s.scena.alege.join() === unulSingur.join() && reluat.s.scena.mima.length === 4 && reluat.s.jucatori.every(p => Number.isInteger(p.roluri.alege)), 'un joc salvat înainte de mima în echipă merge mai departe');
}
// 7b. tabelul punctelor: cinci echipe, ghicesc 0, 1, 2, 3 ori 4 dintre cele patru
for (const cate of [0, 1, 2, 3, 4]) {
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(40 + cate) });
  for (const n of [8, 8, 4]) joc.adaugaBoti(n);
  joc.comanda('porneste'); joc.comanda('continua');
  while (joc.s.faza !== 'vot') joc.comanda('continua');
  const s = joc.s, m = s.masa, real = m.carti.findIndex(x => x.real), alte = s.echipe.filter(e => e.nr !== s.scena.echipa);
  // toate echipele greșite votează momeala aceleiași echipe, iar ea, pe a alteia
  const pune = nr => m.carti.findIndex(x => x.echipa === nr && !x.real), pacaleste = alte[3].nr;
  alte.forEach((e, i) => { for (const id of e.membri) m.voturi[id] = i < cate ? real : e.nr === pacaleste ? pune(alte[0].nr) : pune(pacaleste); });
  joc.comanda('continua');
  const luat = s.rezultat.plus.map(x => x.tot), scena = luat[s.scena.echipa], ceilalti = alte.map(e => luat[e.nr]);
  const asteptat = { 0: [0, [2 + 1, 2, 2, 2 + 3]], 1: [3, [3 + 1, 0, 0, 2]], 2: [3, [3 + 1, 3, 0, 1]], 3: [3, [3 + 1, 3, 3, 0]], 4: [0, [2, 2, 2, 2]] }[cate];
  verifica(scena === asteptat[0] && ceilalti.join() === asteptat[1].join(), `la ${cate} echipe care ghicesc: scena ${scena}, celelalte ${ceilalti}`);
}
// 8. într-un meci, nicio carte nu ajunge de două ori pe ecranul mare; iar dacă sunt destule, nici măcar în mâinile echipelor
for (const [n, ture] of [[3, 2], [5, 2], [7, 2], [12, 3], [20, 1], [20, 2], [20, 3], [24, 2], [32, 2]]) for (let k = 0; k < 3; k++) {
  const a = J({ samanta: 700 + n + k, boti: n, ture, istoric: k ? new Istoric(null) : null });
  const pun = a.joc.s.echipe.length - 1, mana = !a.joc.singuri() && pun === 2 ? 12 : 5 * pun, casa = Math.max(0, 4 - (mana === 12 ? 4 : pun));
  const ecran = a.runde * (mana === 12 ? 5 : 1 + Math.max(4, pun)), toate = a.runde * (3 + mana + casa);
  verifica(a.repetate === 0 || CARTI.length < ecran + mana + 3, `${a.repetate} cărți de două ori pe ecran într-un joc de ${n} (${ecran} de cărți pe ecran)`);
  verifica(a.intoarse === 0 || CARTI.length < toate, `${a.intoarse} cărți date de două ori într-un joc de ${n} (e nevoie de ${toate})`);
}
// un joc salvat înainte să existe `vazute` merge mai departe
{
  const ceas = new CeasInventat(), a = new Joc({ ceas, aleator: zar(77) });
  a.adaugaBoti(8); a.comanda('porneste');
  while (a.s.faza !== 'momeala') ceas.urmatorul();
  const vechi = JSON.parse(JSON.stringify(a.instantaneu()));
  vechi.s.pachet.push(...Object.values(vechi.s.momeli.echipe).flatMap(m => m.carti)); // așa era: cărțile din mână rămâneau și în pachet
  delete vechi.s.vazute; delete vechi.s.cine;
  a.opreste();
  const b = new Joc({ ceas, aleator: zar(78) });
  b.reia(vechi);
  while (b.s.faza !== 'final') { verificaStarea(b); ceas.urmatorul(); }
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

// 10. engleza: orice text are pereche, iar în varianta engleză nu scapă nimic românesc
{
  const RO = /[ăâîșțşţĂÂÎȘȚŞŢ„]/, fs = require('fs'), path = require('path');
  const toate = (x, unde, f, vazute = new Set()) => { // toate textele dintr-o listă, oricât de adânc; „culoare” și „culori” sunt chei, nu texte
    if (typeof x === 'string') f(x, unde);
    else if (x && typeof x === 'object' && !vazute.has(x)) { vazute.add(x); for (const k of Object.keys(x)) if (!['ro', 'culoare', 'culori'].includes(k)) toate(x[k], unde + '.' + k, f, vazute); }
  };
  const { LIMBI, ...restul } = continut;
  for (const [nume, x] of [['continut', restul], ['carti', { CARTI }]]) {
    const ro = [], en = [];
    continut.inLimba('ro', () => toate(x, nume, (t, unde) => ro.push(unde)));
    continut.inLimba('en', () => toate(x, nume, (t, unde) => { en.push(unde); verifica(t.trim() !== '' && !RO.test(t), `text românesc ori gol în engleză, la ${unde}: ${t}`); }));
    verifica(ro.length > 100, 'n-am găsit textele din ' + nume);
  }
  verifica(CARTI.every(c => continut.inLimba('ro', () => c.titlu + c.poveste) !== continut.inLimba('en', () => c.titlu + c.poveste)), 'o carte are același text în ambele limbi');
  // în cod: fiecare L(…), D(…) și EroareJoc(…) are două părți, iar a doua nu e în română
  const parti = (t, i) => { // părțile dintre parantezele care se deschid la i
    const out = []; let de = i + 1, adanc = 0;
    const sir = (j, g) => { for (j++; t[j] !== g; j++) { if (t[j] === '\\') j++; else if (g === '`' && t[j] === '$' && t[j + 1] === '{') j = acolada(j + 2); } return j; };
    const acolada = j => { for (let n = 1; ; j++) { if (t[j] === '{') n++; else if (t[j] === '}' && !--n) return j; else if ('\'"`'.includes(t[j])) j = sir(j, t[j]); } };
    for (let j = i + 1; j < t.length; j++) {
      const c = t[j];
      if ('\'"`'.includes(c)) j = sir(j, c);
      else if ('([{'.includes(c)) adanc++;
      else if (c === ')' && !adanc) { out.push(t.slice(de, j).trim()); return out.filter(Boolean); } else if (')]}'.includes(c)) adanc--;
      else if (c === ',' && !adanc) { out.push(t.slice(de, j).trim()); de = j + 1; }
    }
    throw new Error('paranteză fără pereche');
  };
  const acasa = path.join(__dirname, '..'); let perechi = 0;
  for (const f of ['continut.js', 'joc.js', ...['comun', 'pana', 'scena', 'ecran', 'jucator', 'legatura-locala', 'legatura-online'].map(x => `public/${x}.js`)]) {
    const t = fs.readFileSync(path.join(acasa, f), 'utf8'), re = /(?:(?<![\w.$])[LD]|new EroareJoc|\beroarea)\(/g; let m;
    while ((m = re.exec(t))) {
      const inceputul = t.lastIndexOf('\n', m.index) + 1, rand = t.slice(0, m.index).split('\n').length;
      if (/\/\//.test(t.slice(inceputul, m.index).replace(/(['"`]).*?\1/g, ''))) continue; // în comentarii
      const p = parti(t, m.index + m[0].length - 1);
      if (p.length === 2) perechi++;
      verifica(p.length === 2 || /^[a-z.]+$/i.test(p[0]), `${f}:${rand} are un text fără pereche: ${p[0]}`);
      verifica(!p[1] || !RO.test(p[1].replace(/\$\{[^}]*\}/g, '')), `${f}:${rand} are română în partea engleză: ${p[1]}`);
    }
  }
  verifica(perechi > 600, `doar ${perechi} de texte în două limbi`);
  // un joc întreg în engleză
  continut.inLimba('en', () => {
    const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(4242) });
    joc.comanda('limba', { l: 'en' }); joc.adaugaBoti(8); joc.adaugaBoti(8); joc.comanda('porneste');
    while (joc.s.faza !== 'final') {
      ceas.urmatorul();
      for (const v of [joc.vedereEcran(), joc.vedereJucator(joc.s.jucatori[0].id)]) { const t = JSON.stringify(v); verifica(v.limba === 'en' && !RO.test(t), 'română într-un joc în engleză: ' + (t.match(/.{60}[ăâîșțĂÂÎȘȚ„].{40}/) || [t.slice(0, 80)])[0]); }
    }
  });
}

// ——— câteva numere, ca să se vadă dacă jocul arată bine ———
const tabel = [], la = x => Math.round(100 * x) + '%';
for (const [n, cate] of [[3, 0], [5, 0], [7, 1], [8, 0], [12, 0], [16, 0], [20, 0], [24, 0], [28, 0]]) {
  const t = { min: 0, bune: 0, voturi: 0, rep: 0, int: 0, dif: 0, runde: 0, unele: 0, toate: 0, niciuna: 0, scena: 0 };
  let k = 0, e = 0;
  for (; k < 12; k++) {
    const x = J({ samanta: 50000 + n * 50 + k, boti: n, cate });
    t.min += x.minute; t.rep += x.repetate; t.int += x.intoarse; t.dif += x.carti.size; e = x.joc.singuri() ? 0 : x.joc.s.echipe.length;
    for (const c of ['bune', 'voturi', 'runde', 'unele', 'toate', 'niciuna', 'scena']) t[c] += x[c];
  }
  tabel.push({ oameni: n, echipe: e || 'singuri', minute: (t.min / k).toFixed(1), 'voturi bune': la(t.bune / t.voturi), 'ghicesc unele': la(t.unele / t.runde), toate: la(t.toate / t.runde), niciuna: la(t.niciuna / t.runde), 'ia scena': (t.scena / t.runde).toFixed(1), 'cărți pe ecran': Math.round(t.dif / k), 'de două ori pe ecran': (t.rep / k).toFixed(1), 'întoarse în mâini': (t.int / k).toFixed(1) });
}
console.table(tabel);
console.log(`${jocuri} jocuri întregi, ${probe} verificări, toate bune (${((Date.now() - inceput) / 1000).toFixed(1)} s, ${CARTI.length} de cărți).`);
