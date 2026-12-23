'use strict';
// Ecranul mare (televizor ori videoproiector). Merge singur de la o fază la alta. Doar gazda, la calculatorul acesta, îl
// poate grăbi, opri ori lungi: din butoane sau din tastatură (Spațiu, P, +).
//
// Totul e așezat pe o planșă de 100 × 56,25 rem, care se întinde cât ecranul: un rem e o sutime din lățime.
// Ce se citește stă pe suluri de pergament și e scris de o pană (pana.js). Butoanele gazdei stau în soclul altarului.
(() => {
if (LEGATURA.rol() !== 'ecran') return;
const app = document.getElementById('aplicatie');
document.body.className = 'ecran';
let info = null;
let v = null; // starea de acum
let f = null; // faza de pe ecran: { el, schimba(v), cadru(t) }
let cheia = '';
let intrat = false; // a ales cineva limba la poartă?
alegeLimba(tine.ia('trei-limba') || limbaDeAcum());

// Telefoanele de probă stau în aceeași pagină, lângă planșă ori, într-o fereastră îngustă, sub ea:
// acolo unde planșa rămâne mai mare.
let raft = null; // memoria filei acesteia; unele browsere n-o dau
try { raft = sessionStorage; } catch (e) { raft = null; }
const probe = tine.ia('trei-probe', raft) || [];
const rafturi = h('aside', { class: 'telefoane' });
// Pe monitoarele mari, ce umple ecranul vine în mărimea mare. Când fereastra nu e exact 16:9, altarul merge mai departe:
// în părți, cu vitralii; sus, cu turnuri; jos, cu trepte. Bucățile se aduc doar când se văd.
const mari = () => (Math.max(innerWidth, innerHeight * 1.78) * (window.devicePixelRatio || 1) > 3000 ? 'mari/' : '');
const imprejur = h('div', { class: 'imprejur' }, ['stanga', 'dreapta', 'coama', 'poala'].map(x => h('i', { class: x })));
document.body.insertBefore(imprejur, app);
function asezare(cate) {
  const lat = innerWidth, inalt = innerHeight, tel = Math.max(290, Math.min(390, Math.round(lat * 0.27)));
  const langa = { tel, jos: 0, scara: Math.min((lat - cate * tel) / 100, inalt / 56.25) };
  if (!cate) return langa;
  const jos = Math.max(480, Math.round(inalt - lat * 0.5625));
  const sub = { tel: Math.floor(lat / cate), jos, scara: Math.min(lat / 100, (inalt - jos) / 56.25) };
  return sub.tel >= 290 && sub.scara > langa.scara ? sub : langa;
}
function potriveste() {
  const a = asezare(probe.length), radacina = document.documentElement.style;
  radacina.setProperty('--tel', a.tel + 'px');
  radacina.setProperty('--dock', (a.jos ? 0 : probe.length * a.tel) + 'px');
  radacina.setProperty('--jos', a.jos + 'px');
  radacina.fontSize = a.scara + 'px';
  rafturi.className = 'telefoane' + (a.jos ? ' jos' : '');
  const inParti = innerWidth - (a.jos ? 0 : probe.length * a.tel) > a.scara * 100 + 1, susJos = innerHeight - a.jos > a.scara * 56.25 + 1;
  for (const x of imprejur.querySelectorAll('i')) if (['stanga', 'dreapta'].includes(x.className) ? inParti : susJos) x.style.backgroundImage = `url(${ARTA}${mari()}imprejur-${x.className}.webp)`;
}
addEventListener('resize', potriveste);
potriveste();

// ——— pornirea ———
async function porneste() {
  try { info = await LEGATURA.pregateste('ecran'); } catch (e) { pune(app, h('p', { class: 'incarca' }, e.message)); return; }
  LEGATURA.deschideEcran({
    stare: laStare,
    aplauze: laAplauze,
    sunet: k => { if (f && f.sunet) f.sunet(k); },
    salut: id => { if (f && f.salut) f.salut(id); },
    legat: da => anunta('legatura', !da, L('Fără legătură cu telefoanele. Reîncerc…', 'Lost touch with the phones. Trying again…')),
    mutat: () => {
      anunta('legatura', false);
      f = null;
      muzica(null);
      pune(app, fundal(), sul('mutat', h('p', {}, L('Jocul s-a mutat în altă filă a browserului. Poți închide fila aceasta.', 'The game has moved to another browser tab. You can close this one.'))));
    },
  });
  if (probe.length) arataProbele(); // telefoanele de probă rămân și după o reîncărcare
  requestAnimationFrame(bucla);
}
async function comanda(nume, date) {
  SUNET.ac();
  try { await LEGATURA.comanda(nume, date); } catch (e) { arataMesaj(e.message); }
}

// ——— timpul: toată lumea vede aceeași lumânare; la pauză, stă ———
const ora = () => (v && v.pauza) || acum();
const trecut = () => ora() - v.la;
const ramas = () => (v.pana ? Math.max(0, v.pana - ora()) : 0);
const iute = () => info.viteza || 1; // la probele grăbite

let secunda = null;
function bucla() {
  const t = performance.now();
  mutaAura();
  if (f && f.cadru) f.cadru(t);
  if (v && v.pana && !v.pauza) { // ultimele secunde se aud, când se alege și se votează
    const s = Math.ceil(ramas() / 1000);
    if (s !== secunda && s <= 5 && s > 0 && (v.faza === 'vot' || v.faza === 'momeala')) SUNET.tic();
    secunda = s;
  }
  requestAnimationFrame(bucla);
}

// Lumina din sală, în culoarea potrivită fiecărei faze.
const aura = { c: [122, 85, 173], spre: [122, 85, 173], o: 0.3, oSpre: 0.3 };
function lumineaza(culoare, o) { aura.spre = SCENA.dinHex(culoare); aura.oSpre = o === undefined ? 0.36 : o; }
const CER = '#7f9bea';
function luminaEchipei(e, o) { if (e.culoare === BRESLE[4].culoare) lumineaza(CER, 0.18); else lumineaza(e.culoare, o); } // auriul Semănătorilor, peste peretele albastru, ar da gri
function mutaAura() {
  const d = aura.spre.reduce((s, x, i) => s + Math.abs(x - aura.c[i]), 0) + Math.abs(aura.oSpre - aura.o) * 100;
  if (d < 0.8 && aura.gata) return;
  aura.gata = d < 0.8;
  aura.c = SCENA.amestec(aura.c, aura.spre, 0.045);
  aura.o += (aura.oSpre - aura.o) * 0.045;
  // Lumina scade lin de la mijloc spre margini, până la zero, ca să nu i se vadă nicăieri capătul.
  ['', '-2', '-3', '-4'].forEach((x, i) => document.body.style.setProperty('--aura' + x, SCENA.css(aura.c, aura.o * [1, 0.8, 0.42, 0.12][i])));
}

// ——— muzica: fiecare fază cu piesa ei; la pauză rămâne, dar încet ———
const MUZICA = { tabara: ['tabara', 0.55], tutorial: ['tabara', 0.2], culise: ['culise', 0.5], momeala: ['momeala', 0.5], vot: ['vot', 0.55], dezvaluire: ['vot', 0.2], clasament: ['final', 0.42], chemare: ['momeala', 0.42] };
let cantecul = null; // [piesa, tăria]
function muzica(...ce) {
  if (ce.length) cantecul = ce[0] ? ce : null;
  if (cantecul) SUNET.muzica(cantecul[0], cantecul[1] * (v && v.pauza ? 0.35 : 1)); else SUNET.muzica(null);
}
// Browserele lasă sunetul să pornească abia după primul clic. Până atunci, medalionul cu nota bate ușor.
SUNET.cand(da => { document.body.classList.toggle('cu-sunet', da); vremeaSunetului(); if (da) { muzica(); arataSunetul(); } });
PANA.cand(cat => SUNET.pana(cat));

function vremeaSunetului() { anunta('sunet', !!v && !!f && !f.poarta && v.faza !== 'tabara' && !SUNET.merge(), L('Apasă o dată pe ecran, ca să pornească sunetul.', 'Click once on the screen to turn the sound on.')); }

// ——— starea nouă ———
function laStare(nou) {
  const inainte = v;
  v = nou;
  if (v.echipe) numeleEchipelor(v.echipe);
  seteazaCeas(v.acum);
  // La început, cât nu e nimeni în tabără, ecranul întreabă de limbă.
  const poarta = v.faza === 'tabara' && !v.jucatori.length && !intrat;
  const k = poarta ? 'poarta' : v.faza === 'tabara' ? 'tabara' + (v.bresle || (v.jucatori.length ? 's' : 'g')) : v.faza + v.nr;
  if (k !== cheia) {
    const vechi = cheia.replace(/(\d+|s|g)$/, '');
    cheia = k;
    imprejur.classList.remove('umbrit');
    if (!inainte || inainte.faza !== v.faza) muzica(...(MUZICA[v.faza] || [null])); // unele faze o schimbă și ele, pe drum
    f = FAZE[poarta ? 'poarta' : v.faza](v, vechi);
    pune(app, fundal(f.altar), f.el, soclul());
    if (f.dupa) f.dupa();
    incapToate();
    if (!inainte) setTimeout(() => adu(['sala-b', 'sala-rama-b', 'altar-5-b'].map(x => mari() + x).concat(['foc', 'ceara-b', 'sfesnic-b', 'sigla/semn', 'sigla/litere', 'odaia-1', 'odaia-2', 'odaia-3', 'rama', 'carti/dos', 'ferestre/stins', 'sul/pana', 'sul/foaie', 'sul/capat-stanga', 'sul/capat-dreapta', 'sul/panglica', 'sul/pecete'], SCENA.FERESTRE.map(c => 'ferestre/' + c))), 1500);
    if (v.momeala) adu(v.momeala.deAdus.map(id => 'carti/' + id)); // cărțile din care ies cele de pe altar
  }
  if (['tabara', 'final'].includes(v.faza)) inchideIntrebarea();
  if (f.schimba) f.schimba(v, inainte && inainte.nr === v.nr ? inainte : null);
  if (inainte && !!inainte.pauza !== !!v.pauza) { muzica(); refaSoclul(); }
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  document.body.classList.toggle('in-tabara', v.faza === 'tabara');
  anunta('pauza', !!v.pauza, L('Pauză', 'Paused'), { singur: false });
  vremeaSunetului();
}
// Limba ecranului: jucătorii de probă și telefoanele care n-au ales încă alta o iau de aici.
function inLimbaAceasta(l) {
  alegeLimba(l);
  tine.pune('trei-limba', limbaDeAcum());
  if (v.limba !== limbaDeAcum()) comanda('limba', { l: limbaDeAcum() }); else SUNET.ac();
  cheia = '';
  laStare(v);
}
function intra(l) { intrat = true; inLimbaAceasta(l); }
const omul = id => v.jucatori.find(p => p.id === id) || { nume: '…', animal: null, echipa: null };
const numele = id => omul(id).nume;
const echipa = nr => v.echipe[nr];
const singuri = () => v.echipe.length > 0 && v.echipe[0].breasla === null;
const pavazaE = (e, clasa) => pavaza({ ...e, animal: e.breasla === null ? omul(e.membri[0]).animal : null }, clasa);
const token = (id, clasa) => { const p = omul(id), e = p.echipa === null || p.echipa === undefined ? null : echipa(p.echipa); return om(p, e ? e.culoare : null, clasa); };

// ——— bucăți folosite în mai multe faze ———
// Fundalul: sala de aur, cu bolta înstelată, ori altarul cu câte o nișă pentru fiecare carte.
const fundal = altar => h('div', { class: 'fundal', style: `background-image:url(${ARTA}${mari()}${altar ? 'altar-' + altar : 'sala'}-b.webp)` });
// Flacăra (atelier/foc.py): 96 de cadre calculate, 4 secunde care se reiau fără cusătură. „dupa” o pornește din alt loc, ca
// două lumânări vecine să nu se legene la fel. Lumina ei cade pe tot ce e în jur și pâlpâie odată cu ea.
const foc = dupa => ({ class: 'foc', style: `--f:${(-dupa).toFixed(2)}s` });
const luminaFocului = (dupa = 0) => [h('div', { class: 'pe-zid' }, h('i', { class: 'raza', style: `--f:${(-dupa).toFixed(2)}s` })), h('div', { class: 'pe-zid halou' }, h('i', { class: 'raza', style: `--f:${(-dupa).toFixed(2)}s` }))];
// Lumânarea arde cât ține timpul: ceara, flacăra și lumina ei coboară împreună în sfeșnic.
function lumanare(clasa) {
  const lumini = luminaFocului(), arde = h('div', { class: 'arde' }, h('i', foc(0)), imagine('ceara-b', 'ceara'));
  const cifra = h('b'), el = h('div', { class: 'lumanare ' + (clasa || '') }, lumini, h('div', { class: 'taie' }, arde), imagine('sfesnic-b', 'sfesnic'), cifra);
  let unde = '';
  return {
    el,
    cadru() {
      const tot = v.pana - v.la, r = ramas(), s = Math.ceil(r / 1000), jos = ((1 - (tot > 0 ? Math.min(1, r / tot) : 0)) * 64).toFixed(2);
      if (jos !== unde) { unde = jos; for (const x of [arde, ...lumini]) x.style.transform = `translateY(${jos}%)`; }
      const text = s <= 10 && v.pana ? String(s) : '';
      if (cifra.textContent !== text) cifra.textContent = text;
      el.classList.toggle('gata', r <= 0);
    },
  };
}
// Porunca regelui, cu pecetea lui de ceară.
const pecetea = () => imagine('sul/pecete', 'pecete');
const poruncaScrisa = t => h('p', { class: 'porunca' }, h('b', {}, L('Porunca regelui: ', 'The king’s order: ')), porunca(t));
// Titlul unei faze: o panglică sub cheia bolții.
const titlul = text => banda('titlul', text);
const { NUME, PILDE, INCALZIRI, STRIGARI, PAS, PUNCTE_LA } = TREI.continut;
const HEXURI = SCENA.HEXURI, CHEI_CULORI = Object.keys(CULORI);
// Pe sulul de jos, un text mai lung se scrie puțin mai mic, ca să încapă pe un rând; dacă tot nu încape, stă pe două.
const marimea = (text, lat) => { const m = lat / (text.length * 0.385); return `font-size:${(m < 2 ? 2.25 : Math.min(2.7, m)).toFixed(2)}rem`; };
const DESFACE = 620; // cât îi trebuie unui sul ca să se desfacă (vezi stil.css); abia apoi începe pana

// Lumina din sală: peretele se face în culoarea aleasă de echipă, iar arcul și coloanele de aur rămân deasupra ei.
function reflector() {
  const lumina = h('i'), el = h('div', { class: 'reflector' }, lumina, imagine(mari() + 'sala-rama-b', 'arcada'));
  return { el, pune(c) { imprejur.classList.toggle('umbrit', c !== null); if (c !== null) lumina.style.backgroundColor = HEXURI[c]; el.className = 'reflector' + (c === null ? '' : ' aprins') + (CHEI_CULORI[c] === 'negru' ? ' bezna' : c !== null && c < 3 ? ' cald' : ''); } };
}
// Cine ce are de dat, om cu om: „Ana: cartea”, „Mihai: culoarea și cuvântul”. De mimat, mimează toată echipa, așa că mima e pe
// listă doar la cine joacă pentru sine și la cine a intrat în echipă după ce s-a tras la sorți.
function trupa(sc) {
  const l = [];
  for (const t of singuri() ? ['mima', 'culoare', 'cuvant', 'sunet'] : ['alege', 'culoare', 'cuvant', 'sunet']) for (const id of sc[t]) {
    const x = l.find(y => y.id === id);
    if (x) x.t.push(t); else l.push({ id, t: [t] });
  }
  for (const id of sc.mima) if (!l.some(x => x.id === id)) l.push({ id, t: ['mima'] });
  return l;
}
// Indiciile echipei, cât sunt pe altar și lângă poveste: vitraliul în culoarea aleasă, cuvântul și, dacă e, sunetul.
const medalion = k => h('span', { class: 'medalion' }, desenSunet(k), h('em', {}, SUNETE[k].nume));
const geam = c => h('div', { class: 'geam' }, SCENA.vitraliu(c));
const literele = t => `--n:${Math.max(7, Array.from(t).length)}`; // după câte litere are, cuvântul se scrie mai mare ori mai mic
// Literele late cer mai mult loc decât spune numărul lor: ce tot nu încape se micșorează cât trebuie.
function incape(el) {
  const are = el.parentNode.getBoundingClientRect().width, cere = el.getBoundingClientRect().width;
  if (cere > are && are) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * are / cere / parseFloat(document.documentElement.style.fontSize)).toFixed(2) + 'rem';
}
const incapToate = () => { for (const x of app.querySelectorAll('.cuvant')) incape(x); };
const mimaSpusa = t => h('p', { class: 'mima-spusa' }, semn('mima'), h('span', {}, t)); // doar pentru jucătorii de probă și în tutorial
// cum: 'mari' = cuvântul are sulul lui (altfel, totul stă deja pe unul); 'scurt' = fără ce a mimat un jucător de probă
function indicii(sc, cum) {
  const cuvant = h('h2', { class: 'cuvant', style: literele(sc.dat.cuvant.v) }, sc.dat.cuvant.v), sunet = sc.dat.sunet ? medalion(sc.dat.sunet.v) : null, mima = sc.proba && cum !== 'scurt' ? mimaSpusa(mimaInCuvinte(sc.proba)) : null;
  return h('div', { class: 'indicii ' + (cum || '') + (sunet ? ' cu-sunetul' : '') + (mima ? ' cu-mima' : '') }, geam(sc.dat.culoare.v), h('div', {}, cum === 'mari' ? sul('gata', cuvant) : cuvant, sunet, mima));
}
// Pupitrul de sub cărți: în stânga indiciile, în dreapta ce e de făcut ori ce s-a întâmplat.
const pupitru = (sc, clasa, ...dreapta) => sul('pupitru gata ' + clasa, indicii(sc), h('aside', {}, dreapta));
// Mută ceva în locul nou fără să sară: pornește de unde era și alunecă.
function aluneca(el, deUnde) {
  if (!deUnde || !deUnde.width) return;
  const a = el.getBoundingClientRect();
  if (!a.width) return;
  el.style.transition = 'none';
  el.style.transformOrigin = '0 0';
  el.style.transform = `translate(${deUnde.left - a.left}px, ${deUnde.top - a.top}px) scale(${deUnde.width / a.width})`;
  void el.offsetWidth;
  el.style.transition = 'transform .9s cubic-bezier(.4, 0, .15, 1)';
  el.style.transform = 'none';
}
const undeE = ce => { const x = app.querySelector(ce); return x ? x.getBoundingClientRect() : null; };
const inviat = x => { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; };
const tura = n => ['', L('prima tură', 'first round'), L('a doua tură', 'second round'), L('a treia tură', 'third round')][n];

// Cât nu e nimeni în tabără: cele trei indicii ale unei cărți, iar dedesubt jocul în patru semne.
function intampinare() {
  const fereastra = SCENA.vitraliu(null), cuvant = h('h2', { class: 'cuvant' }), sala = h('div', { class: 'loc-odaie' });
  const pasi = [['ochi', L('O echipă vede o carte', 'One team sees a card')], ['mima', L('Dă o culoare, un cuvânt și o mimă pe viu', 'They give a color, a word and a live mime')], ['momeala', L('Ceilalți pun cărți false', 'The others add false cards')], ['vot', L('Votați cartea adevărată', 'Vote for the real card')]];
  let k = Math.floor(Math.random() * PILDE.length), cand = -1e9;
  return {
    el: h('div', { class: 'vitrina' }, h('div', { class: 'trei-odata' }, fereastra, sul('cuvantel', cuvant), sala), sul('pasii', h('ol', {}, pasi.map(([s, x]) => h('li', {}, semn(s), h('span', {}, x)))))),
    cadru(t) {
      if (t - cand < 7000) return;
      const prima = cand < 0, p = PILDE[k++ % PILDE.length];
      cand = t;
      SCENA.aprinde(fereastra, CHEI_CULORI.indexOf(p.culoare));
      pune(sala, SCENA.odaia(k));
      PANA.lasa(cuvant);
      pune(cuvant, p.cuvant);
      cuvant.style.cssText = literele(p.cuvant);
      PANA.cuvant(cuvant, { dupa: prima ? 900 : 300, tacut: true });
    },
  };
}

// ——— fazele ———
const FAZE = {
  // Poarta: numele jocului și limba. Apăsarea dă drumul și sunetului.
  poarta() {
    lumineaza(CER, 0.2);
    const intreaba = h('p', {}, 'Alege limba · Choose your language');
    const usa = l => h('button', { type: 'button', class: 'mare' + (l === limbaDeAcum() ? ' de-obicei' : ''), lang: l, onclick: () => intra(l) }, LIMBI[l]);
    PANA.scrie(intreaba, { dupa: 1500 });
    return { poarta: true, el: h('section', { class: 'faza poarta' }, sigla(mari() + 'logo'), sul('intrebarea', intreaba), h('div', { class: 'limbi' }, Object.keys(LIMBI).map(usa))) };
  },

  // Tabăra: codul QR, echipele și reglajele gazdei. Cine apasă pe telefon își face animalul să sară.
  tabara(v0, dinainte) {
    lumineaza(CER, 0.14);
    const n = v0.bresle, locuri = [], iar = dinainte === 'tabara'; // iar: doar s-au schimbat echipele, deci sulul rămâne desfăcut
    const numar = banda('cati');
    const coloane = Array.from({ length: n || 1 }, (_, b) => {
      const nume = h('div', { class: 'oameni' });
      locuri.push({ nume, cine: '' });
      return h('div', { class: 'breasla' }, n ? h('div', { class: 'stindard' }, stema(b), h('h3', {}, BRESLE[b].nume)) : null, nume);
    });
    const vitrina = v0.jucatori.length ? null : intampinare();
    const stiuti = new Set(), glasuri = {}; // stiuti: cine era deja la echipa aceasta, ca numele lui să nu mai intre în scenă
    const scaneaza = h('p', { class: 'scaneaza' }, L('Scanați codul cu telefonul', 'Scan it with your phone'));
    const adresa = h('p', { class: 'adresa' }, L('ori deschideți ', 'or open '), h('b', {}, info.adresa), info.cod ? [L(' și scrieți ', ' and type '), h('b', { class: 'cod' }, info.cod)] : null);
    if (!iar) PANA.scrie([scaneaza, adresa], { dupa: 900 });
    const el = h('section', { class: 'faza tabara' },
        sigla('semn', 'litere'),
        h('p', { class: 'sub-titlu' }, L('o culoare, un cuvânt și o mimă pe viu', 'a color, a word and a live mime')),
        sul('intrare' + (iar ? ' gata' : ''), h('div', { class: 'qr' }, h('img', { src: LEGATURA.codQR(limbaDeAcum()), alt: L('Codul QR pentru telefoane', 'The QR code for phones') })), scaneaza, adresa),
        h('div', { class: 'dreapta n' + n }, numar, vitrina ? vitrina.el : h('div', { class: 'bresle' }, coloane)),
        reglaje(), meniuProba());
    return {
      el,
      schimba(nou) {
        const js = nou.jucatori;
        locuri.forEach((x, b) => {
          const ai = n ? js.filter(p => p.breasla === b) : js, cine = JSON.stringify(ai.map(p => [p.id, p.aici]));
          if (cine === x.cine) return;
          x.cine = cine;
          const doua = n ? n === 3 && ai.length > 6 : true, randuri = doua ? Math.ceil(ai.length / 2) : ai.length; // pe două coloane când echipele sunt puține și mari
          x.nume.classList.toggle('doua', doua);
          x.nume.style.setProperty('--pas', Math.min(n ? 3.4 : 5.6, (n ? 15.5 : 25) / Math.max(1, randuri)).toFixed(2) + 'rem');
          pune(x.nume, ai.map(p => h('button', { type: 'button', 'data-id': p.id, class: 'nume' + (p.bot ? ' bot' : '') + (p.aici ? '' : ' lipsa') + (stiuti.has(p.id + b) ? '' : ' nou'), title: L('Apasă de două ori ca să scoți din joc', 'Click twice to remove from the game'), onclick: e => scoate(e.currentTarget, p) }, om(p, n ? BRESLE[b].culoare : null), h('span', { style: `font-size:${Math.min(1, [22, 0, 0, 15, 11.5, 9.3, 7.6][n] / Math.max(...p.nume.split(/[ -]/).map(x => x.length))).toFixed(2)}em` }, p.nume))));
          for (const p of ai) stiuti.add(p.id + b);
        });
        if (stiuti.gata && js.some(p => !stiuti.gata.has(p.id))) SUNET.intra();
        stiuti.gata = new Set(js.map(p => p.id));
        const oameni = js.length, boti = js.filter(p => p.bot).length, toti = boti === oameni;
        const minute = Math.round(2 + nou.ture * ((n || Math.max(3, oameni)) * 2.9 + 0.8));
        pune(numar, !oameni ? L('Tabăra e deschisă. Intrați!', 'The camp is open. Come on in!')
          : oameni < 3 ? L(`${cuDe(oameni, 'om e', 'oameni sunt')} în tabără. Jocul merge de la trei în sus.`, `${oameni} ${oameni === 1 ? 'person is' : 'people are'} in the camp. The game needs at least three.`)
            : `${cati(oameni, 'om', 'oameni', 'person', 'people')}${boti ? L(` (${toti ? 'toți' : boti} de probă)`, ` (${toti ? 'all' : boti} trial)`) : ''} · ${n ? cati(n, 'echipă', 'echipe', 'team', 'teams') : L('fiecare pentru sine', 'everyone for themselves')} · ${L('cam ', 'about ')}${cati(minute, 'minut', 'minute', 'minute', 'minutes')}`);
        actualizeazaReglajele(nou);
      },
      cadru(t) { if (vitrina) vitrina.cadru(t); },
      salut(id) {
        const x = Array.from(app.querySelectorAll('.nume')).find(y => y.dataset.id === id);
        if (!x) return;
        const p = omul(id), g = (ANIMAL[p.animal] || { glas: [] }).glas, altfel = Math.random() < 0.22, loc = x.querySelector('.om').getBoundingClientRect();
        x.classList.remove('sare');
        void x.offsetWidth;
        x.classList.add('sare');
        if (Date.now() - (glasuri[id] || 0) < 700) return; // cine apasă repede sare de fiecare dată, dar glasul lui nu se calcă pe sine
        glasuri[id] = Date.now();
        SUNET.glas(p.animal, altfel, Math.max(-0.7, Math.min(0.7, (loc.left + loc.width / 2) / innerWidth * 1.6 - 0.8)));
        const scara = parseFloat(document.documentElement.style.fontSize), plansa = app.getBoundingClientRect(), stanga = (loc.left + loc.width / 2 - plansa.left) / scara;
        // bula se deschide spre mijlocul ecranului: nu acoperă codul QR și nu iese pe margine
        const b = h('b', { class: 'vorba-lui' + (stanga > 60 ? ' spre-stanga' : ''), style: `left:${stanga.toFixed(2)}rem;top:${((loc.top - plansa.top) / scara).toFixed(2)}rem` }, g[altfel ? 1 : 0]);
        el.appendChild(b);
        setTimeout(() => b.remove(), altfel ? 2300 : 1500);
      },
    };
  },

  // Tutorialul: o rundă de probă în puțin peste un minut, cu un vot adevărat pe telefoane. Sala nu vede cartea decât la
  // sfârșit, așa că ghicește de-a binelea. Pașii vecini stau pe același desen, care doar se schimbă.
  tutorial(v0) {
    const tu = v0.tutorial, p = PILDE[tu.pilda], solo = singuri(), spune = SPUNE[solo ? 'singuri' : 'echipe'];
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    const pe = v0.echipe[0], celelalte = v0.echipe.slice(1), alCui = [1, 2, 3].map(i => v0.echipe[i] || v0.echipe[1 + (i % 2)]);
    const oameni = pe.membri.map(omul).concat(ANIMALE_DE_PROBA).slice(0, solo ? 1 : 3), culoare = CHEI_CULORI.indexOf(p.culoare);
    const lum = reflector();
    const desen = h('div', { class: 'desen' }), vorbe = h('div', { class: 'vorbe' }), pasi = h('div', { class: 'puncte-pasi' }, tu.pasi.map(() => h('i')));
    let nou = v0, pas = -1, bataie = -1, unde = '', viu = null, facute = new Set();
    const odata = (ce, da, face) => { if (da && !facute.has(ce)) { facute.add(ce); face(); } };
    // Sulul de jos rămâne; la fiecare pas, pana scrie pe el altceva.
    const zi = (mare, mic, dupa = 0) => {
      const strigare = pas === PAS.incalzire, a = h('p', strigare ? {} : { style: marimea(mare, 78) }, mare), b = mic ? h('p', { class: 'mic' }, mic) : null, primul = !vorbe.firstChild;
      vorbe.classList.toggle('strigare', strigare); // la încălzire, mare e chiar ce mimează sala
      Array.from(vorbe.children).forEach(PANA.lasa);
      pune(vorbe, a, b);
      PANA.scrie(a, { dupa: primul ? DESFACE + 200 : 60 });
      if (b) PANA.scrie(b, { dupa: (primul ? DESFACE + 300 : 100) + dupa });
    };
    const plus = n => h('b', { class: 'plus' + (n ? '' : ' zero') }, n ? '+' + n : '0');
    const fasie = () => h('div', { class: 'fasie' }, SCENA.vitraliu(culoare), sul('gata', h('h2', { class: 'cuvant' }, p.cuvant), mimaSpusa(p.mima)));
    const DESENE = {
      vad() { // echipa vede cartea, sala îi vede doar dosul
        return { el: [h('div', { class: 'vad' }, h('span', {}, solo ? om(oameni[0], pe.culoare) : pavazaE(pe), imagine('semne/ochi-mari', 'ochii')), solo ? null : h('div', { class: 'oamenii' }, oameni.map(o => om(o, pe.culoare))), h('p', {}, solo ? L(`${numele(pe.membri[0])} vede cartea`, `${numele(pe.membri[0])} sees the card`) : L('Echipa de pe scenă', 'The team on stage'))), h('div', { class: 'carte-mare' }, spate()),
          h('div', { class: 'nu-vad' }, h('div', { class: 'oamenii' }, celelalte.slice(0, 5).map((e, i) => h('span', { style: `animation-delay:${0.5 + i * 0.12}s` }, pavazaE(e), imagine('semne/ochi-inchisi', 'ochii')))), h('p', {}, solo ? L('Ceilalți', 'Everyone else') : L('Celelalte echipe', 'The other teams'))) ],
        cadru(k, ms) { odata('carte', ms > 200, () => SUNET.pagina()); } };
      },
      trei() { // cele trei indicii, unul câte unul
        const geamul = SCENA.vitraliu(null), scrisul = h('h2', { class: 'cuvant', style: literele(p.cuvant) }, p.cuvant), bula = h('div', { class: 'bula' }), od = SCENA.odaia(tu.pilda);
        const col = [['culoare', geamul], ['cuvant', bula], ['mima', od]].map(([t, x], i) => h('div', { class: 'col c' + (i + 1) }, h('div', { class: 'ce' }, x), banda('', i < 2 ? om(oameni[solo ? 0 : i], pe.culoare) : oameni.map(o => om(o, pe.culoare)), semn(t), h('span', {}, [L('o culoare', 'a color'), L('un cuvânt', 'a word'), L('o mimă pe viu', 'a live mime')][i]))));
        return { el: [h('div', { class: 'cartea-lor' }, spate()), h('div', { class: 'trei' }, col)],
          cadru(k, ms) {
            col.forEach((c, i) => { const da = k > i + 1 || (k === i + 1 && ms > 500); c.classList.toggle('da', da); odata('col' + i, da, () => [() => { SCENA.aprinde(geamul, culoare); lum.pune(culoare); SUNET.aprinde(); }, () => { SUNET.sulul(); pune(bula, sul('', scrisul)); PANA.cuvant(scrisul, { dupa: DESFACE - 80, gata: () => SUNET.cuvant() }); }, () => SUNET.numara()][i]()); });
          } };
      },
      masa() { // cărțile false vin lângă cea adevărată, se amestecă, se întorc, apoi votează toți
        const ids = [p.carte, ...p.momeli], real = tu.carti.indexOf(p.carte), sec = h('span', { class: 'ceas' }), cate = h('p', { class: 'au-votat' });
        const flori = ids.map((_, i) => floare(i + 1)); // numărul e al locului: cărțile se mută, florile rămân
        flori.forEach((x, i) => { x.style.left = `${(i * PAS_MASA + 6).toFixed(1)}rem`; });
        const cartile = ids.map((id, i) => h('div', { class: 'loc' + (i ? ' falsa' : ' adevarata da') }, h('div', { class: 'fete' }, carte(id), spate()), h('p', {}, i ? [pavazaE(alCui[i - 1]), h('span', {}, L('carte falsă', 'false card'))] : [pavazaE(pe), h('span', {}, L('cartea adevărată', 'the real card'))]), h('div', { class: 'jetoane' })));
        let stare = '';
        lum.pune(null);
        return { el: [fasie(), h('div', { class: 'masa-mica' }, cartile, flori), sec, cate],
          cadru(k, ms) {
            const x = k > PAS.momeli ? 1e9 : ms, acumStare = [700, 1400, 2100, 3900, 4000, 5200, 5350, 5500, 5650].filter(y => x > y).length + ' ' + k;
            if (acumStare !== stare) {
              stare = acumStare;
              cartile.forEach((c, i) => {
                const loc = tu.carti.indexOf(ids[i]), vine = i && x > i * 700;
                c.style.transform = `translateX(${(x > 4000 ? loc : i) * PAS_MASA}rem)`;
                c.classList.toggle('fara-nume', x > 3900);
                if (vine) c.classList.add('da');
                flori[i].classList.toggle('da', !i || !!vine);
                c.classList.toggle('fata', x > 5200 + loc * 150);
                odata('vine' + i, vine && x < 1e9, () => SUNET.piesa());
              });
              odata('amesteca', x > 4000 && x < 1e9, () => SUNET.amesteca());
              odata('clopotel', k === PAS.vot, () => SUNET.clopotel());
              odata('raspuns', k === PAS.puncte, () => {
                desen.classList.add('stiut');
                cartile[0].classList.add('real');
                for (const id of Object.keys(nou.tutorial.voturi)) cartile[ids.indexOf(tu.carti[nou.tutorial.voturi[id]])].lastChild.appendChild(h('span', { class: 'cade' }, token(id)));
                SUNET.adevarata();
              });
            }
            const r = k === PAS.vot ? Math.max(0, Math.ceil((tu.pasi[k] * iute() - ms) / 1000)) : '', n = Object.keys(nou.tutorial.voturi).length;
            if (sec.textContent !== String(r)) { sec.textContent = r; if (r && r <= 4) SUNET.tic(); }
            const text = k !== PAS.vot ? '' : n ? L(`${n === 1 ? 'A votat un om' : 'Au votat ' + cuDe(n, 'om', 'oameni')} din ${v.jucatori.length}`, `${n} of ${v.jucatori.length} ${n === 1 ? 'has' : 'have'} voted`) : L('E doar de probă: atingeți o carte pe telefon!', 'Just for practice: tap a card on your phone!');
            if (cate.textContent !== text) cate.textContent = text;
          } };
      },
      puncte() { // cine câte puncte ia: unele, toate ori niciuna; apoi cine a fost păcălit
        const ec = celelalte.slice(0, 6).map(e => h('div', { class: 'ec' }, pavazaE(e), h('i'), h('span'))), scena = h('span'), zis = h('p', { class: 'zis' });
        const tabel = h('div', { class: 'tabel' }, h('div', { class: 'ec scena' }, pavazaE(pe), h('i', {}, L('pe scenă', 'on stage')), scena), h('div', { class: 'celelalte' }, ec), zis);
        const pus = alCui[0], pacalit = v0.echipe.find(e => e.nr !== pe.nr && e.nr !== pus.nr) || pe;
        const pacaleala = h('div', { class: 'pacaleala' }, h('div', { class: 'ec' }, pavazaE(pacalit), h('p', {}, solo ? L('cine s-a păcălit', 'who got fooled') : L('echipa păcălită', 'the fooled team'))), semn('sageata'), h('div', { class: 'cu-carte' }, carte(p.momeli[0]), h('p', {}, L('cartea falsă', 'the false card'))), semn('sageata'), h('div', { class: 'ec' }, pavazaE(pus), h('p', {}, solo ? L('cine a pus-o', 'who played it') : L('echipa care a pus-o', 'the team that played it')), plus(1)));
        const loc = h('div', {});
        const arata = (text, ghicesc, alScenei, alCelor) => {
          pune(scena, plus(alScenei));
          pune(zis, text);
          ec.forEach((x, i) => { const da = ghicesc(i); x.className = 'ec ' + (da ? 'da' : 'nu'); pune(x.children[1], da ? '✓' : '✗'); pune(x.lastChild, plus(alCelor(da))); });
          inviat(tabel);
        };
        const jumatate = Math.ceil(ec.length / 2);
        return { el: [loc], cadru(k, ms) {
          const b = ms < PUNCTE_LA[2] ? 1 : ms < (PUNCTE_LA[2] + PUNCTE_LA[3]) / 2 ? 2 : ms < PUNCTE_LA[3] ? 3 : 4;
          odata('b' + b, true, () => {
            pune(loc, b < 4 ? tabel : pacaleala);
            if (b === 1) arata(solo ? L('ghicesc doar unii', 'only some guess it') : L('ghicesc doar unele', 'only some guess it'), i => i < jumatate, 3, da => (da ? 3 : 0));
            if (b === 2) arata(L(`ghicesc ${solo ? 'toți' : 'toate'}: prea ușor!`, 'they all guess it: too easy!'), () => true, 0, () => 2);
            if (b === 3) arata(L(`nu ghicește ${solo ? 'nimeni' : 'niciuna'}: prea greu!`, 'no one guesses it: too hard!'), () => false, 0, () => 2);
            if (b === 4) SUNET.pacalit(); else if (b === 1) SUNET.punct(3); else SUNET.piesa();
          });
        } };
      },
      incalzire() { // toată sala mimează: pe ecran sar doar animalele voastre
        let c = -1;
        const toti = v0.jucatori.filter(x => x.echipa !== null).slice(0, 12);
        SUNET.vestitor();
        return { el: [h('div', { class: 'toti' + (toti.length > 6 ? ' doua' : '') }, toti.map((x, i) => h('span', { style: `animation-delay:${(i % 3) * 0.2}s` }, token(x.id))))], cadru(k, ms) {
          const b = Math.floor(ms / 800);
          if (ms > 1500 && b !== c) { c = b; lum.pune(b % 7); if (b % 2) SUNET.numara(); }
        } };
      },
    };
    lumineaza(CER, 0.14);
    return {
      el: h('section', { class: 'faza tutorial' }, lum.el, titlul(L('Cum se joacă', 'How to play')), pasi, desen, sul('spusul', vorbe)),
      schimba(x) { nou = x; },
      cadru() {
        const tt = trecut();
        let k = 0;
        while (k < de.length - 1 && tt >= de[k + 1]) k++;
        const ms = (tt - de[k]) * iute(), b = k === PAS.puncte ? PUNCTE_LA.filter(x => ms >= x).length - 1 : 0;
        const care = k === PAS.carte ? 'vad' : k < PAS.momeli ? 'trei' : k < PAS.puncte || (k === PAS.puncte && !b) ? 'masa' : k === PAS.puncte ? 'puncte' : 'incalzire';
        if (care !== unde) {
          unde = care;
          facute = new Set();
          if (care !== 'trei') lum.pune(null);
          desen.className = 'desen d-' + care;
          viu = DESENE[care]();
          pune(desen, viu.el);
          inviat(desen);
        }
        if (k !== pas || b !== bataie) {
          pas = k;
          bataie = b;
          if (k === PAS.puncte) zi(spune[k][b], b === 2 ? SPUNE.morala : null, 3600); else if (k === PAS.incalzire) zi(spune[k][0], INCALZIRI[tu.incalzire] + '!'); else zi(...spune[k]); // morala vine abia după ce s-a văzut și „toate”, și „niciuna”
          Array.from(pasi.children).forEach((x, i) => x.classList.toggle('da', i <= k));
        }
        viu.cadru(k, ms);
      },
    };
  },

  // Culisele: ce echipă urcă pe scenă și cine ce face. Semnele se învârt în dreptul fiecăruia și se opresc pe rând.
  culise(v0) {
    const sc = v0.scena, e = v0.echipe[sc.echipa], ceas = lumanare('de-jos'), solo = singuri(), ordine = trupa(sc), ROLURI = [solo ? 'mima' : 'alege', 'culoare', 'cuvant', 'sunet'];
    luminaEchipei(e, 0.3);
    // Pe marginea desenului: cine va sta acolo, în fața tuturor. În echipe, abia după ce s-au oprit sorții, ca să se vadă că mimează toți.
    const iese = h('div', { class: 'cine-iese' }), toti = sc.mima.length > 1, IESE = sc.sorti + 450;
    let iesit = false;
    const mimeaza = () => { iesit = true; pune(iese, banda(sc.mima.length > 4 ? 'inghesuiti' : '', sc.mima.slice(0, 8).map(id => token(id)), toti ? h('b', {}, L('Mimează toată echipa!', 'The whole team mimes!')) : [h('b', {}, numele(sc.mima[0])), L('mimează, în fața tuturor', 'mimes in front of everyone')])); };
    if (solo || trecut() > IESE) mimeaza();
    const spus = h('p', { class: 'mare-spus' }), ordin = sc.toana ? poruncaScrisa(sc.toana) : null, nume = solo ? numele(e.membri[0]) : e.nume;
    // oamenii stau în ordinea din echipă, ca locul să nu spună rolul; cine alege cartea iese la urmă
    const randuri = (solo ? ['culoare', 'cuvant', 'mima'].map(t => ({ id: e.membri[0], t: [t] })) : e.membri.map(id => ordine.find(x => x.id === id)).filter(Boolean)).map(x => {
      const ce = h('span', { class: 'ce' }), el = h('li', { class: x.t[0] }, solo ? null : token(x.id), solo ? null : h('b', {}, numele(x.id)), ce, h('i', { class: 'bifa' }, '✓'));
      return { ...x, el, ce, arata() {
        const spune = t => (solo ? { culoare: L('alege o culoare', 'picks a color'), cuvant: L('spune un cuvânt', 'says a word'), mima: L('mimează în față', 'mimes out front') }[t] : face(t));
        pune(ce, x.t.map(t => h('span', {}, semn(t), spune(t)))); // în echipele mici, cine are mai multe de făcut le are unul sub altul
      } };
    });
    const oprire = randuri.slice().sort((a, b) => (a.t[0] === 'alege') - (b.t[0] === 'alege'));
    oprire.forEach((x, i) => { x.la = solo ? 0 : sc.sorti * (0.34 + 0.66 * (i + 1) / oprire.length); if (trecut() >= x.la) { x.gata = true; x.arata(); } else x.el.classList.add('trage'); });
    let rotit = 0, vorba = '';
    if (sc.toana) SUNET.vestitor(); else SUNET.bastonul();
    if (ordin) PANA.scrie(ordin, { dupa: DESFACE + 150 });
    // Pe sulul de jos vestitorul strigă echipa, apoi pana scrie ce se întâmplă. Porunca regelui rămâne tot timpul deasupra.
    const zicere = () => {
      const s = v.scena, multi = s.alege.length === 2, cine = lista(s.alege.map(numele));
      if (trecut() < sc.sorti + 700 && !sc.toana) return L('Vestitorul: ', 'The herald: ') + STRIGARI[sc.strigare];
      if (s.ales === null) return (s.alege.length > 2 ? L('Echipa alege cartea. ', 'The team is choosing the card. ') : L(`${cine} ${multi ? 'aleg' : 'alege'} cartea. `, `${cine} ${multi ? 'are' : 'is'} choosing the card. `)) + (solo ? L('Nimeni altcineva n-o vede.', 'No one else can see it.') : L('O\u00a0vede doar echipa.', 'Only the team can see it.'));
      return s.gata.length < ['culoare', 'cuvant', 'sunet'].filter(x => s[x].length).length ? L('Cartea e aleasă. Acum, indiciile!', 'The card is chosen. Now for the clues!')
        : toti ? L('Indiciile sunt gata. Echipa repetă mima pe furiș!', 'The clues are ready. The team is rehearsing in secret!') : L('Gata! Liniște în sală!', 'Ready! Quiet, everyone!');
    };
    return {
      el: h('section', { class: 'faza culise' },
        h('div', { class: 'loc-odaie' }, SCENA.odaia(v0.tura * 7 + v0.pas), iese),
        h('div', { class: 'cine' + (randuri.length === 5 || randuri.length === 6 ? ' strans' : '') }, h('div', { class: 'cap' }, pavazaE(e), h('div', {}, h('p', { class: 'mic' }, L(`Scena ${v0.pas + 1} din ${v0.ordine.length} · `, `Scene ${v0.pas + 1} of ${v0.ordine.length} · `) + tura(v0.tura)), h('h2', { style: `--n:${Math.max(8, nume.length)}` }, nume), h('p', { class: 'urca' }, L('urcă pe scenă!', solo ? 'takes the stage!' : 'take the stage!')))),
          sul('lista-lor' + (randuri.length > 6 ? ' multi gloata' : randuri.length > 5 ? ' multi' : randuri.length < 5 ? ' putini n' + (solo ? 3 : randuri.length) : ' cinci'), h('h3', {}, solo ? L('Ce are de făcut', 'What to do') : L('Cine ce face, la sorți', 'Who does what, by lot')), h('ul', {}, randuri.map(x => x.el)))),
        sul('spusul cu-lumanare' + (ordin ? ' cu-pecete' : ''), ordin ? pecetea() : null, h('div', {}, ordin, spus)), ceas.el),
      cadru(t) {
        ceas.cadru();
        const tt = trecut(), s = v.scena, dat = x => (x === 'mima' || x === 'alege' ? s.ales !== null : s.gata.includes(x));
        if (t - rotit > 90) {
          rotit = t;
          randuri.forEach((x, i) => { if (!x.gata) pune(x.ce, semn(ROLURI[Math.floor(t / 90 + i * 1.7) % ROLURI.length])); });
        }
        for (const x of oprire) if (!x.gata && tt >= x.la) { x.gata = true; x.el.classList.remove('trage'); x.arata(); SUNET.ales(); }
        if (!iesit && tt > IESE) { mimeaza(); SUNET.incepe(); }
        randuri.forEach(x => x.el.classList.toggle('gata', !!x.gata && x.t.every(dat)));
        const zice = zicere();
        if (zice !== vorba) { spus.style.cssText = ordin ? '' : marimea(zice, 70); PANA.rescrie(spus, zice, { dupa: vorba ? 0 : DESFACE + 150 }); vorba = zice; }
      },
    };
  },

  // Indiciile apar pe rând, apoi vine mima. E aceeași scenă, deci ecranul nu se schimbă între ele.
  indicii(v0) { return scenaVie(v0); },
  mima(v0) { return scenaVie(v0); },

  // Cărțile false: fiecare om din celelalte echipe alege pe telefon; boabele de aur se umplu pe rând.
  momeala(v0) {
    const sc = v0.scena, lum = lumanare('de-jos'), solo = singuri(), doua = v0.momeala.cate > 1, de = undeE('.scena-vie .vitraliu'), ind = indicii(sc, 'mari');
    lumineaza('#8b49b8', 0.22);
    SUNET.pagina();
    const cine = v0.momeala.echipe.map(x => { const e = v0.echipe[x.nr]; return h('li', {}, pavazaE(e), h('b', {}, e.nume), h('span', { class: 'boabe' })); });
    const titlu = h('h2', {}, solo ? L('Ceilalți pun cărți false', 'The others add false cards') : L('Celelalte echipe pun cărți false', 'The other teams add false cards'));
    const spus = h('p', {}, L(`${solo ? 'Fiecare alege' : 'Fiecare echipă alege'} pe telefon ${doua ? 'două cărți care se potrivesc' : 'o carte care se potrivește'} cu indiciile, ca să-i păcălească pe ceilalți.`,
      `On the phone, ${solo ? 'everyone' : 'each team'} picks ${doua ? 'two cards that fit' : 'one card that fits'} the clues, to fool the others.`));
    PANA.scrie([titlu, spus], { dupa: DESFACE + 100 });
    return {
      el: h('section', { class: 'faza momeala' }, h('div', { class: 'loc-indicii' }, ind),
        sul('cine-pune', titlu, spus, h('ul', { class: 'n' + cine.length }, cine), sc.toana ? h('div', { class: 'cu-pecete' }, pecetea(), poruncaScrisa(sc.toana)) : null), lum.el),
      dupa() { aluneca(ind.querySelector('.vitraliu'), de); },
      schimba(nou, vechi) { nou.momeala.echipe.forEach((x, i) => boabele(cine[i], x, vechi)); },
      cadru() { lum.cadru(); },
    };
  },

  // Votul: cărțile pe altar, câte una în fiecare nișă; jos indiciile, lumânarea și câte o luminiță de fiecare om care a votat.
  vot(v0) {
    const m = v0.masa, sc = v0.scena, de = undeE('.indicii .vitraliu'), lum = lumanare('de-jos');
    const echipe = m.echipe.map(x => { const e = v0.echipe[x.nr]; return h('li', { title: e.nume }, pavazaE(e), h('span', { class: 'boabe' })); });
    const intreb = h('h3', {}, L('Care e cartea adevărată?', 'Which card is the real one?')), cum = h('p', {}, singuri() ? L('Votați pe telefon.', 'Vote on your phone.') : L('Votați pe telefon. În fiecare echipă contează majoritatea.', 'Vote on your phone. In each team, the majority decides.'));
    const bob = Math.min(1.2, ((37 / echipe.length) - (echipe.length > 4 ? 3 : 3.9)) / Math.max(...m.echipe.map(x => x.din)) / 1.27).toFixed(2); // luminițele stau pe un rând, oricâte ar fi
    const jos = pupitru(sc, 'cu-lumanare', intreb, cum, h('ul', { class: 'votanti' + (echipe.length > 4 ? ' multe' : ''), style: `--b:${bob}rem` }, echipe));
    lumineaza('#f5c842', 0.1);
    SUNET.clopotel();
    SUNET.amesteca();
    PANA.scrie([intreb, cum], { dupa: 900 });
    return {
      altar: m.carti.length,
      el: h('section', { class: 'faza vot' }, altarul(m.carti, true), jos, lum.el),
      dupa() { aluneca(jos.querySelector('.vitraliu'), de); },
      schimba(nou, vechi) { nou.masa.echipe.forEach((x, i) => boabele(echipe[i], x, vechi)); },
      cadru() { lum.cadru(); },
    };
  },

  // Dezvăluirea: ce a ales fiecare echipă, apoi cărțile false, cea adevărată, povestea și punctele.
  dezvaluire(v0) {
    const m = v0.masa, r = v0.rezultat, sc = v0.scena, k = CARTE[m.carti[r.real]], e = v0.echipe[sc.echipa], solo = singuri(), votat = r.raspunsuri.filter(x => x.la !== null);
    const mare = h('h3', {}, solo ? L('Ce a votat fiecare?', 'What did everyone vote?') : L('Ce a ales fiecare echipă?', 'What did each team choose?')), mic = h('p', {}, solo ? L('Scutul lui stă deasupra cărții alese.', 'Each shield hangs above the chosen card.') : L('Scutul echipei stă deasupra cărții alese.', 'Each team’s shield hangs above the card it chose.'));
    const rand = altarul(m.carti, false), locuri = Array.from(rand.querySelectorAll('.loc')), jos = pupitru(sc, '', mare, mic), act = h('div', { class: 'act' }, rand, jos);
    const el = h('section', { class: 'faza dezvaluire' }, act, h('div', { class: 'palme-zbor' }));
    lumineaza('#a3262a', 0.12);
    PANA.scrie([mare, mic], { dupa: 250 });
    const cade = Math.min(420, 1500 / Math.max(1, votat.length)); // la câte milisecunde cade fiecare scut
    let cazute = 0, pas = 0, doi = false, duruie = false;
    function intoarce(i) {
      const l = locuri[i], real = i === r.real, alCui = m.ale[i], pacaliti = votat.filter(x => x.la === i).length;
      l.classList.add(real ? 'real' : 'fals');
      pune(l.querySelector('.verdict'), real ? banda('', L('Cartea adevărată!', 'The real card!')) : [alCui === null ? null : pavazaE(echipa(alCui)), h('span', {}, L('falsă, de la\u00a0', 'false, from '), h('b', {}, alCui === null ? L('joc', 'the game') : laEi(echipa(alCui)))), pacaliti && alCui !== null ? h('em', {}, '+' + pacaliti) : null]);
      return pacaliti;
    }
    function urmatoarea() { // o carte falsă, toate cele pe care nu le-a ales nimeni ori, la urmă, cartea adevărată
      const l = r.ordine[pas++], pacaliti = l.map(intoarce).reduce((a, b) => a + b, 0);
      if (l[0] !== r.real) { if (pacaliti) SUNET.pacalit(); else SUNET.piesa(); return; }
      rand.classList.add('gasita');
      lumineaza('#f5c842', 0.34);
      SUNET.adevarata();
      const [a, b] = verdict(r, e, solo);
      jos.classList.add('verdictul');
      PANA.lasa(mic);
      pune(mic);
      PANA.rescrie(mare, a, { dupa: 500, gata: () => PANA.rescrie(mic, b, {}) });
    }
    function povestea() {
      const l = inOrdine(v0.echipe).slice(0, 7), de = locuri[r.real].querySelector('.carte').getBoundingClientRect(), imag = carte(k.id);
      const nume = h('h2', {}, k.titlu), spusa = h('p', { class: 'spusa' + (k.poveste.length < 86 ? ' scurta' : '') }, k.poveste), loc = h('p', { class: 'loc' }, k.loc);
      app.replaceChild(fundal(), app.firstElementChild);
      pune(act, h('div', { class: 'poveste' }, h('div', { class: 'carte-mare' }, imag),
        sul('istoria', h('div', { class: 'text' }, nume, spusa, loc, h('div', { class: 'credite' }, h('b', {}, solo ? L('Aplauze!', 'Applause!') : L('Aplauze pentru echipă!', 'Applause for the team!')), h('div', {}, trupa(sc).map(x => h('span', {}, x.t.map(t => semn(t)), numele(x.id)))))),
          h('div', { class: 'cat' }, indicii(sc, 'scurt'), h('p', { class: 'au-gasit' }, L([h('span', {}, 'Au ghicit '), h('b', {}, r.gasit), ` din ${r.total}`], [h('b', {}, r.gasit), ` of ${r.total} guessed it`])))),
        sul('puncte n' + l.length, h('ul', {}, l.map((y, i) => { const p = r.plus[y.nr]; return h('li', { class: sc.echipa === y.nr ? 'pe-scena' : '', style: `animation-delay:${0.6 + i * 0.12}s` }, pavazaE(y), h('div', {}, h('b', {}, p.tot ? '+' + p.tot : '0'), h('em', {}, L('total ', 'total ') + y.puncte)), h('p', {}, y.nume)); })))));
      incapToate();
      aluneca(imag, de);
      luminaEchipei(e, 0.26);
      muzica('povestea', 0.6);
      PANA.scrie([nume, spusa, loc], { dupa: 1100, cel_mult: 3200 });
      l.forEach((y, i) => { if (r.plus[y.nr].tot) setTimeout(() => { if (v && v.faza === 'dezvaluire') SUNET.punct(i); }, 700 + i * 120); });
    }
    return {
      altar: m.carti.length,
      el,
      cadru() {
        const t = trecut();
        if (doi) return;
        while (cazute < votat.length && t * iute() > 500 + cazute * cade) { const x = votat[cazute++]; locuri[x.la].querySelector('.scuturi').appendChild(h('span', { class: 'cade' }, pavazaE(echipa(x.e)))); SUNET.piesa(); }
        if (!duruie && pas === r.ordine.length - 1 && t >= r.cand[pas] - 2260) { duruie = true; if (t < r.cand[pas] - 1500) SUNET.duruit(); } // darabana se oprește exact la cartea adevărată
        while (pas < r.ordine.length && t >= r.cand[pas]) urmatoarea();
        if (t >= r.poveste) { doi = true; povestea(); }
      },
      aplauze(n) {
        const p = el.querySelector('.palme-zbor');
        for (let i = 0; i < Math.min(6, n); i++) { const s = h('span', { style: `left:${6 + Math.random() * 88}%;animation-duration:${1.6 + Math.random()}s` }, imagine('semne/palme')); p.appendChild(s); setTimeout(() => s.remove(), 2700); }
      },
    };
  },

  // Clasamentul: câte o lumânare de fiecare echipă, cu atât mai înaltă cu cât are mai multe puncte.
  clasament(v0) {
    if (v0.tura === v0.ture) adu([mari() + 'sala-slava']); // urmează câștigătorii
    lumineaza(CER, 0.14);
    SUNET.clopotel();
    const zice = v0.tura === v0.ture ? L('Acum aflăm cine a luat titlurile serii.', 'Now we find out who won the titles of the evening.') : v0.tura === 1 ? L('În tura a doua, regele își face de cap: fiecare scenă primește o poruncă ciudată.', 'In the second round, the king gets carried away: every scene receives a strange order.') : L('În ultima tură, regele dă porunci noi. Încă poate câștiga oricine!', 'In the last round, the king gives new orders. Anyone can still win!');
    const spus = h('p', { class: 'mare-spus', style: marimea(zice, 78) }, zice);
    PANA.scrie(spus, { dupa: 1700 });
    return { el: h('section', { class: 'faza clasament' }, titlul(L('După ', 'After the ') + tura(v0.tura)), lumanari(v0), sul('spusul', spus)) };
  },

  // Chemarea: ultima echipă cheamă un om de la alta, iar în locul lui pleacă cine se oferă.
  chemare(v0) {
    lumineaza('#d93a34', 0.26);
    const c = v0.chemare, a = v0.echipe[c.echipa], b = c.la === null || c.la === undefined ? null : v0.echipe[c.la], lum = lumanare('de-jos'), B = (...x) => h('b', {}, x);
    let sus = null, mare, mic;
    if (c.pas === 'alege') {
      sus = pavazaE(a, 'uriasa');
      mare = L([B(a.nume), ' sunt pe ultimul loc, așa că pot chema la ei pe cineva din altă echipă.'], ['The ', B(a.nume), ' are in last place, so they may call someone over from another team.']);
      mic = L(`Alege ${numele(c.cine)}, pe telefon. Ceilalți pot da idei.`, `${numele(c.cine)} chooses, on the phone. The others can give ideas.`);
    } else if (c.pas === 'oferta') {
      sus = h('div', { class: 'schimb' }, pavazaE(a, 'uriasa'), h('i', {}, '←'), token(c.chemat, 'urias'));
      mare = L([B(numele(c.chemat)), ', te cheamă ', B(a.nume), '!'], [B(numele(c.chemat)), ', the ', B(a.nume), ' are calling you!']);
      mic = L(`Cine de la ${laEi(a)} pleacă la schimb, la\u00a0${laEi(b)}? Cine vrea apasă pe telefon.`, `Who will leave the ${a.nume} and join the ${b.nume} in exchange? If you want to, tap your phone.`);
    } else if (c.pleaca) {
      sus = h('div', { class: 'schimb gata' }, token(c.chemat, 'urias'), h('i', {}, '⇄'), token(c.pleaca, 'urias'));
      mare = L([B(numele(c.chemat)), ` joacă acum la\u00a0${laEi(a)}, iar `, B(numele(c.pleaca)), ` la\u00a0${laEi(b)}.`], [B(numele(c.chemat)), ` now plays for the ${a.nume}, and `, B(numele(c.pleaca)), ` for the ${b.nume}.`]);
      mic = L('Punctele rămân la echipe.', 'The points stay with the teams.');
    } else {
      sus = pavazaE(a, 'uriasa');
      mare = L('Rămâne fiecare în echipa sa.', 'Everyone stays in their own team.');
      mic = L('De data aceasta nu s-a făcut niciun schimb.', 'This time, no one changed places.');
    }
    if (c.pas === 'oferta' || c.pleaca) SUNET.vestitor(); else SUNET.clopotel();
    const p1 = h('p', { class: 'vorba' }, mare), p2 = h('p', {}, mic), iar = !!app.querySelector('.chemare'); // iar: sulul e deja desfăcut de la pasul dinainte
    PANA.scrie([p1, p2], { dupa: iar ? 500 : DESFACE + 200 });
    return { el: h('section', { class: 'faza chemare' }, titlul(L('Chemarea', 'The call')), sul('chemat' + (iar ? ' gata' : ''), sus, p1, p2), c.pas === 'gata' ? null : lum.el), cadru() { if (c.pas !== 'gata') lum.cadru(); } };
  },

  // Încheierea: echipa câștigătoare pe scenă, titlurile serii și toate vitraliile.
  final(v0) {
    const l = inOrdine(v0.echipe), e = l[0], t = v0.titluri || {}, intai = l.filter(x => laEgal(x, e)), solo = e.breasla === null;
    const [spune, nume] = !e.puncte ? [L('Fără puncte de data aceasta', 'No points this time'), L('Mai jucăm?', 'Play again?')] : intai.length > 1 ? [L('Egalitate! Au câștigat', 'It’s a tie! The winners are'), lista(intai.map(x => x.nume))]
      : [l[1] && l[1].puncte === e.puncte ? L(`La puncte egale, ${solo ? 'a' : 'au'} găsit mai multe cărți`, 'Level on points, but they found more cards') : solo ? L('A câștigat', 'The winner is') : L('Au câștigat', 'The winners are'), e.nume];
    // stemele învingătorilor, numele lor pe o panglică mare, iar dedesubt oamenii din echipă
    const sus = e.puncte ? intai : [];
    const slava = h('div', { class: 'slava n' + sus.length }, h('p', { class: 'banda spune', style: `--h:${Math.min(3.3, 30 / (spune.length * 0.2 + 1.64)).toFixed(2)}rem` }, spune), h('div', { class: 'steme', style: `font-size:${[7, 5.2, 4.4, 3.6, 2.9, 2.45, 2.1][sus.length - 1] || 7}rem` }, sus.map(x => pavazaE(x))), h('p', { class: 'banda numele-lor', style: `--h:${Math.min(7, 32 / (nume.length * 0.2 + 1.64)).toFixed(2)}rem` }, nume),
      sus.length === 1 && !solo ? sul('ei', e.membri.slice(0, 8).map(id => h('span', {}, token(id), h('b', {}, numele(id))))) : null);
    luminaEchipei(e, sus.length ? 0.14 : 0.36); // când e un câștigător, sala o luminează soarele
    setTimeout(() => { if (v && v.faza === 'final') SUNET.fanfara(); }, 900);
    setTimeout(() => { if (v && v.faza === 'final') muzica('final', 0.6); }, 5600);
    const titlu = (s, nume, cine, dece) => h('li', {}, semn(s), h('div', {}, h('h3', {}, nume), h('p', { class: 'cine' }, cine), h('p', {}, dece)));
    const nr = cati, cartea = id => L(`„${CARTE[id].titlu}”`, `“${CARTE[id].titlu}”`);
    const titluri = [
      t.cuvant && titlu('cuvant', titlulSerii('cuvant'), L(`„${t.cuvant.cuvant}”`, `“${t.cuvant.cuvant}”`), L(`${numele(t.cuvant.cine[0])}: au ghicit ${t.cuvant.gasit} din ${t.cuvant.total}`, `${numele(t.cuvant.cine[0])}: ${t.cuvant.gasit} of ${t.cuvant.total} guessed it`)),
      t.mima && titlu('mima', titlulSerii('mima'), solo ? numele(t.mima.cine[0]) : echipa(t.mima.echipa).nume, cartea(t.mima.carte) + (t.mima.aplauze ? ', ' + nr(t.mima.aplauze, 'aplauză', 'aplauze', 'clap', 'claps') : '')),
      t.ochi && titlu('ochi', titlulSerii('ochi'), lista(t.ochi.cine.map(numele)), L(`a găsit ${t.ochi.gasite === 1 ? 'o carte' : cuDe(t.ochi.gasite, 'carte', 'cărți')} din ${t.ochi.din}`, `found ${t.ochi.gasite} of ${t.ochi.din} cards`)),
      t.vulpe && titlu('momeala', titlulSerii('vulpe'), echipa(t.vulpe.echipa).nume, L(`${solo ? 'a păcălit ' + (t.vulpe.cate === 1 ? 'un om' : cuDe(t.vulpe.cate, 'om', 'oameni')) : 'au păcălit ' + (t.vulpe.cate === 1 ? 'o echipă' : cuDe(t.vulpe.cate, 'echipă', 'echipe'))} cu `, `fooled ${solo ? nr(t.vulpe.cate, '', '', 'person', 'people') : nr(t.vulpe.cate, '', '', 'team', 'teams')} with `) + cartea(t.vulpe.carte)),
    ].filter(Boolean);
    const scene = (v0.scene || []).slice(-14);
    // pana scrie titlurile pe rând, după ce s-a văzut cine a câștigat
    titluri.forEach((x, i) => PANA.scrie(Array.from(x.lastChild.children), { dupa: i ? 250 : 3000 }));
    const lor = titluri.length ? h('ul', { class: 'n' + titluri.length }, titluri) : null;
    return {
      dupa() { // cu nume și titluri de cărți foarte lungi, scrisul se micșorează până încape pe sul
        if (lor) for (let m = 1, loc = lor.parentNode.parentNode.clientHeight * 0.87; m > 0.6 && lor.scrollHeight > loc; ) lor.style.fontSize = (m -= 0.04).toFixed(2) + 'rem';
      },
      el: h('section', { class: 'faza final' }, sus.length ? soarele() : null, slava,
        sul('diploma' + (titluri.length ? '' : ' fara-titluri'), h('ol', { class: l.length > 5 ? 'multe' : '' }, l.slice(0, 7).map(x => h('li', {}, pavazaE(x), h('span', {}, x.nume), h('b', {}, x.puncte)))), lor),
        h('div', { class: 'galerie' + (scene.length > 8 ? ' multe' : '') }, h('p', {}, L('Vitraliile serii, câte unul de fiecare scenă', 'The windows of the evening, one for each scene')), scene.map((s, i) => h('figure', { style: `--b:${echipa(s.echipa).culoare};animation-delay:${4.6 + i * 0.12}s` }, SCENA.vitraliu(s.culoare, '', true), h('figcaption', {}, s.cuvant))))),
    };
  },
};
const ANIMALE_DE_PROBA = ANIMALE.slice(0, 12).map(a => ({ nume: '', animal: a.id }));
const PAS_MASA = 18.6; // la câți rem stă o carte de alta, pe masa din tutorial

// Ce s-a întâmplat la vot, pe scurt, și ce puncte aduce.
function verdict(r, e, solo) {
  const toti = r.raspunsuri.every(x => x.la !== null), ceilalti = toti ? (solo ? L('Ceilalți', 'The others') : L('Celelalte echipe', 'The other teams')) : L('Cei care au votat', 'Those who voted');
  if (r.cum === 'gol') return [L('N-a votat nimeni', 'No one voted'), L('Nimeni nu ia puncte.', 'No one gets any points.')];
  if (r.cum === 'unele') return [L(solo ? `${r.gasit === 1 ? 'A ghicit unul' : 'Au ghicit ' + r.gasit} din ${r.total}!` : `${r.gasit === 1 ? 'A ghicit o echipă' : `Au ghicit ${r.gasit} echipe`} din ${r.total}!`, `${r.gasit} of ${r.total}${solo ? '' : ' teams'} guessed it!`), L(`Câte 3 puncte pentru cine a ghicit și 3 pentru\u00a0${laEi(e)}.`, `3 points for ${solo ? 'everyone who' : 'each team that'} guessed it, and 3 for ${laEi(e)}.`)];
  return [r.cum === 'toate' ? (solo ? L('Au ghicit toți: prea ușor!', 'Everyone guessed it: too easy!') : L('Au ghicit toate: prea ușor!', 'They all guessed it: too easy!')) : L(`N-a ghicit ${solo ? 'nimeni' : 'nicio echipă'}: prea greu!`, `No ${solo ? 'one' : 'team'} guessed it: too hard!`), L(`${e.nume} nu ${solo ? 'ia' : 'iau'} nimic. ${ceilalti} iau câte 2 puncte.`, `${solo ? e.nume + ' gets' : 'The ' + e.nume + ' get'} nothing. ${ceilalti} get 2 points each.`)];
}
// Câte o luminiță de fiecare om din echipă; se aprinde când și-a făcut treaba.
function boabele(li, x, vechi) {
  const loc = li.querySelector('.boabe');
  if (loc.children.length !== x.din) pune(loc, Array.from({ length: x.din }, () => h('i')));
  Array.from(loc.children).forEach((b, k) => { if (k < x.cati && !b.classList.contains('da') && vechi) SUNET.gata(); b.classList.toggle('da', k < x.cati); });
  li.classList.toggle('gata', x.cati >= x.din);
}

// Scena: se aprinde vitraliul, se aude sunetul, pana scrie cuvântul; apoi 3, 2, 1 și toată echipa mimează pe viu, în fața
// tuturor. Pe ecran nu mimează nimeni: rămân indiciile, iar o mână arată spre locul din fața ecranului.
function scenaVie(v0) {
  const sc = v0.scena, e = v0.echipe[sc.echipa], inMima = v0.faza === 'mima', toti = sc.mima.length > 1, solo = singuri(), { culoare, cuvant, sunet } = sc.dat;
  const lum = reflector(), ceas = lumanare('de-jos'), numar = h('div', { class: 'numar' }), cine = h('b', {}, toti ? e.nume : numele(sc.mima[0]));
  const boti = sc.mima.every(id => omul(id).bot), lipsa = !boti && sc.mima.every(id => !omul(id).aici), mimaLor = mimaInCuvinte(sc.proba || []);
  const spus = h('h3', {}, inMima ? L(['Mimează ', cine, '!'], [toti ? 'The ' : null, cine, toti ? ' are miming!' : ' is miming!']) : L([cine, toti ? ' vin în față!' : ' vine în față!'], [toti ? 'The ' : null, cine, toti ? ' come to the front!' : ' comes to the front!']));
  const lamurire = h('p', {}, !inMima ? (toti ? L('Toată echipa mimează pe viu, aici, nu pe ecran.', 'The whole team mimes live, right here, not on the screen.') : L('Mima e pe viu, aici, nu pe ecran.', 'The mime is live, right here, not on the screen.'))
    : boti ? (toti ? L(`De probă. O echipă adevărată ar face așa: ${mimaLor}.`, `Just a trial team. A real team would do this: ${mimaLor}.`) : L(`De probă. Un om ar face așa: ${mimaLor}.`, `Just a trial player. A person would do this: ${mimaLor}.`))
      : lipsa ? L(toti ? 'Dacă au plecat, runda merge mai departe fără mimă.' : 'Dacă a plecat, runda merge mai departe fără mimă.', 'If they have left, the round goes on without a mime.') : L('Priviți în față, nu la ecran!', 'Look to the front, not at the screen!'));
  const jos = sul('in-fata' + (boti && inMima ? ' proba' : '') + (inMima ? ' gata' : ''), SCENA.mana(), h('div', {}, spus, lamurire));
  // cine a dat indiciul; când fiecare joacă singur, sunt toate de la același om
  const dela = t => (solo ? null : h('small', {}, L(' de la ', ' from ') + (sc.dat[t].de ? numele(sc.dat[t].de) : L('joc', 'the game'))));
  const marele = h('h2', { class: 'cuvant', style: literele(cuvant.v) }, cuvant.v), semnatura = solo || !cuvant.de ? null : h('p', { class: 'semnatura' }, token(cuvant.de), h('span', {}, numele(cuvant.de)));
  const fereastra = SCENA.vitraliu(null), LOC = {
    culoare: h('div', { class: 'loc-geam' }, fereastra, banda('', NUME_CULORI[culoare.v], dela('culoare'))),
    sunet: sunet ? h('div', { class: 'loc-sunet' }, h('span', { class: 'medalion' }, imagine('butoane/gol-albastru', 'rotund'), desenSunet(sunet.v)), banda('', SUNETE[sunet.v].nume, dela('sunet'))) : null,
    cuvant: h('div', { class: 'loc-cuvant' }), // sulul vine când îi e rândul
  };
  const sulCuvant = gata => pune(LOC.cuvant, sul(gata ? 'gata' : '', marele, semnatura));
  const el = h('section', { class: 'faza scena-vie' + (inMima ? ' in-mima' : '') + (sc.toana ? ' cu-porunca' : sunet ? '' : ' doar-doua') }, lum.el, LOC.culoare,
    banda('ale-cui', pavazaE(e), L('Indiciile de la ', 'Clues from ') + laEi(e)), LOC.cuvant,
    h('div', { class: 'sub-cuvant' }, LOC.sunet, sc.toana ? sul('gata cu-pecete', pecetea(), poruncaScrisa(sc.toana)) : null), h('div', { class: 'loc-mima' }, jos), inMima ? ceas.el : null, numar);
  const arata = (t, acumApare) => {
    LOC[t].classList.add('da');
    if (acumApare) LOC[t].classList.add('nou');
    if (t === 'culoare') { SCENA.aprinde(fereastra, culoare.v); lum.pune(culoare.v); if (acumApare) SUNET.aprinde(); }
    if (t === 'sunet' && acumApare) SUNET.scena(SUNETE[sunet.v].id);
    if (t === 'cuvant') {
      sulCuvant(!acumApare);
      if (!acumApare) return;
      SUNET.sulul();
      if (semnatura) semnatura.classList.add('nescris');
      PANA.cuvant(marele, { dupa: DESFACE - 60, gata: () => { SUNET.cuvant(); if (semnatura) PANA.scrie(semnatura, { dupa: 80, cel_mult: 450 }); } });
    }
  };
  const deAratat = Object.keys(sc.apar).map(t => [sc.apar[t], t]).sort((a, b) => a[0] - b[0]);
  if (inMima) while (deAratat.length) arata(deAratat.shift()[1], false);
  lumineaza('#17121c', 0);
  if (inMima) PANA.scrie([spus, lamurire], { dupa: 150, cel_mult: 700 });
  let anunt = null, urmeaza = false;
  return {
    el,
    dupa() { if (!inMima) { sulCuvant(true); incape(marele); PANA.pregateste(marele); } }, // încă nevăzut: pana învață dinainte drumul literelor
    sunet(n) { SUNET.scena(SUNETE[n].id); const m = el.querySelector('.medalion'); if (m) { m.classList.remove('bate'); void m.offsetWidth; m.classList.add('bate'); } },
    cadru() {
      if (!inMima) {
        while (deAratat.length && trecut() >= deAratat[0][0]) arata(deAratat.shift()[1], true);
        if (!deAratat.length && !urmeaza && ramas() * iute() < 2600) { urmeaza = true; jos.parentNode.classList.add('da'); inviat(jos); PANA.scrie([spus, lamurire], { dupa: DESFACE, cel_mult: 700 }); SUNET.duruit(); }
        return;
      }
      ceas.cadru();
      const ms = trecut() - sc.start;
      if (ms < 0) {
        const n = Math.ceil(-ms * iute() / 1000);
        if (n !== anunt) { anunt = n; numar.className = 'numar'; void numar.offsetWidth; if (n <= 3) { numar.className = 'numar da'; pune(numar, n); } SUNET.numara(); }
        return;
      }
      if (anunt !== 0) { // începe
        anunt = 0;
        numar.className = 'numar';
        pune(numar);
        el.classList.add('inceput');
        if (ms < 1500) SUNET.incepe();
        muzica('mima', 0.42);
      }
    },
  };
}
// O bucată de pagină care se reface doar când i se schimbă cheia.
function bloc(construieste) {
  const el = h('div', { class: 'bloc' });
  let k = null;
  return { el, arata(cheie, ...a) { if (cheie === k) return; k = cheie; pune(el, construieste(...a)); } };
}
// Altarul: locul fiecărei nișe, în rem (centrul, lățimea cărții cu ramă și marginea de sus). Vezi atelier/altar.py. Florile cu
// numere stau pe axul nișelor, peste marginea de jos a cărților; niciodată sub ele, nici când cartea luminează.
const NISE = { 5: { cx: [12.08, 31.04, 50, 68.96, 87.92], lat: 15.48, sus: 12.43 }, 6: { cx: [10, 26, 42, 58, 74, 90], lat: 12.88, sus: 16.33 }, 7: { cx: [8.6, 22.4, 36.2, 50, 63.8, 77.6, 91.4], lat: 11, sus: 19.15 } };
function altarul(carti, vin) {
  const a = NISE[carti.length];
  return h('div', { class: 'nise n' + carti.length + (vin ? ' vin' : '') }, carti.map((id, i) => h('div', { class: 'loc', style: `left:${(a.cx[i] - a.lat / 2).toFixed(2)}rem;top:${a.sus}rem;width:${a.lat}rem;animation-delay:${(0.15 + i * 0.12).toFixed(2)}s` },
    h('div', { class: 'scuturi' }), carte(id), h('div', { class: 'verdict' }))), a.cx.map((x, i) => { const n = floare(i + 1); n.style.left = x + 'rem'; return n; }));
}
const spate = () => carte('dos');
// Pentru câștigători: aceeași sală, în care intră soarele printr-o fereastră gotică înaltă (atelier/sala.py, „slava”). Vine peste
// sala obișnuită abia după ce s-a adus toată imaginea, încet, apoi lumina crește și scade, ca atunci când trec norii.
function soarele() {
  const el = h('div', { class: 'soarele' }, h('i')), adresa = ARTA + mari() + 'sala-slava.webp', poza = new Image();
  poza.onload = () => { el.firstChild.style.backgroundImage = `url(${adresa})`; el.classList.add('rasarit'); };
  poza.src = adresa;
  return el;
}
function lumanari(v0) {
  const l = v0.echipe.slice().sort((a, b) => a.nr - b.nr), max = Math.max(1, ...l.map(e => e.puncte)), prim = Math.max(...l.map(e => e.puncte));
  return h('div', { class: 'lumanari n' + l.length }, l.map((e, i) => h('div', { class: 'coloana' + (e.puncte === prim ? ' prima' : ''), style: `--p:${(0.1 + 0.9 * Math.max(0, e.puncte) / max).toFixed(3)};--d:${i * 0.12}s` },
    h('b', {}, e.puncte), h('div', { class: 'fus' }, luminaFocului(i * 1.37 % 4), h('i', foc(i * 1.37 % 4)), imagine('ceara-b')), h('div', { class: 'picior' }, imagine('sfesnic-b')), pavazaE(e), h('span', {}, e.nume))));
}

// ——— reglajele gazdei, în tabără ———
let deScos = null;
function scoate(b, p) {
  if (deScos === b) { deScos = null; comanda('scoate', { id: p.id }); return; }
  if (deScos) deScos.classList.remove('scot');
  deScos = b;
  b.classList.add('scot');
  setTimeout(() => { if (deScos === b) { deScos = null; b.classList.remove('scot'); } }, 2500);
}
// Ce alege gazda înainte de joc stă tot în soclu, de o parte și de alta a butoanelor. Fiecare alegere are deja una bună.
function reglaje() {
  const alege = (nume, n, text) => h('button', { type: 'button', class: 'dala', 'data-r': nume, 'data-n': n, onclick: () => comanda(nume, { n }) }, text || n);
  return h('div', { class: 'reglaje' },
    h('div', { class: 'grup g-echipe' }, h('div', {}, alege('cate', 0, L('automat', 'auto')), alege('cate', 1, L('fără', 'none')), [3, 4, 5, 6].map(n => alege('cate', n))), h('span', {}, L('Câte echipe', 'How many teams'))),
    h('div', { class: 'grup g-ture' }, h('div', {}, [1, 2, 3].map(n => alege('ture', n))), h('span', {}, L('Câte ture', 'How many rounds'))));
}
function actualizeazaReglajele(nou) {
  for (const b of app.querySelectorAll('.reglaje [data-r]')) b.classList.toggle('ales', nou[b.dataset.r] === +b.dataset.n);
  const cate = nou.jucatori.length, start = app.querySelector('.soclu .mare'), fara = app.querySelector('.proba-fara');
  if (!start) return;
  fara.disabled = !nou.jucatori.some(p => p.bot);
  start.disabled = cate < 3;
  pune(start, [L('Așteptăm oamenii', 'Waiting for players'), L('Mai trebuie doi', 'Two more needed'), L('Mai trebuie unul', 'One more needed')][cate] || L('Pornește jocul', 'Start the game'));
}
// Ce ajută când probezi jocul singur stă ascuns sub un medalion, ca să nu încurce seara jocului.
let probaDeschisa = false;
function meniuProba() {
  const b = (text, f1, clasa) => h('button', { type: 'button', class: 'dala ' + (clasa || ''), onclick: f1 }, text);
  return h('div', { class: 'meniu-proba', hidden: !probaDeschisa }, sul('', h('h3', {}, L('Probezi singur?', 'Trying it on your own?')), h('p', {}, L('Jucătorii de probă joacă singuri, iar tu joci pe telefonul de lângă ecran.', 'Trial players play by themselves, and you play on the phone next to the screen.')),
    b(L('15 jucători și un telefon', '15 players and a phone'), probaRapida), b(L('Încă 4 jucători', '4 more players'), () => comanda('boti', { cati: 4 })), b(L('Încă un telefon', 'Another phone'), telefonDeProba), b(L('Scoate jucătorii de probă', 'Remove the trial players'), () => comanda('faraboti'), 'proba-fara')));
}
function arataProba(da) { probaDeschisa = da; const m = app.querySelector('.meniu-proba'); if (m) m.hidden = !da; }
// O apăsare: destui jucători de probă ca să se facă echipe și un telefon pe care joci tu.
async function probaRapida() {
  arataProba(false); // panoul își face loc, ca să se vadă cine a venit
  if (!probe.length) telefonDeProba();
  const lipsa = 16 - Math.max(1, v.jucatori.length);
  if (lipsa > 0) await comanda('boti', { cati: Math.min(8, lipsa) });
  if (lipsa > 8) await comanda('boti', { cati: lipsa - 8 });
}
// Un telefon adevărat, dar deschis lângă ecran: așa poți proba jocul singur, într-o singură fereastră.
function telefonDeProba() {
  SUNET.ac();
  const nr = [1, 2, 3].find(x => !probe.includes(x));
  if (!nr || (probe.length && asezare(probe.length + 1).scara < 4.8)) { arataMesaj(L('Nu mai e loc pentru încă un telefon.', 'There is no room for another phone.')); return; }
  probe.push(nr);
  arataProbele();
}
function arataProbele() {
  tine.pune('trei-probe', probe, raft);
  if (!rafturi.parentNode) document.body.appendChild(rafturi);
  for (const el of Array.from(rafturi.children)) if (!probe.includes(+el.dataset.nr)) el.remove();
  for (const nr of probe) {
    if (rafturi.querySelector(`[data-nr="${nr}"]`)) continue;
    const nume = L('Telefon de probă', 'Trial phone') + (probe.length > 1 ? ' ' + nr : '');
    rafturi.appendChild(h('div', { 'data-nr': nr }, h('p', {}, h('b', {}, nume), nastur('inchide', null, L('Închide telefonul de probă', 'Close the trial phone'), () => inchideProba(nr))),
      h('iframe', { src: LEGATURA.adresaProba(nr), title: nume })));
  }
  potriveste();
}
function inchideProba(nr) {
  const cheie = 'trei-sesiune-' + nr, s = tine.ia(cheie, raft);
  tine.pune(cheie, null, raft);
  probe.splice(probe.indexOf(nr), 1);
  arataProbele();
  if (s && v && v.faza === 'tabara') comanda('scoate', { id: s.id });
}

// ——— butoanele gazdei: în soclul altarului, fiecare la locul lui, același pe toate ecranele ———
// l1 și l2 stau în stânga plăcii roșii, l3 și l4 în dreapta. Unde nu e niciun buton, în firidă se vede floarea sculptată.
const inTotEcranul = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function soclul() {
  const tab = v.faza === 'tabara', inJoc = !tab && v.faza !== 'final', alta = Object.keys(LIMBI).find(l => l !== limbaDeAcum());
  const placa = (text, titlu, f1, clasa) => h('button', { type: 'button', class: 'mare ' + (clasa || ''), title: titlu, onclick: f1 }, text);
  return h('div', { class: 'soclu' },
    tab ? null : nastur('acasa', L('Acasă', 'Home'), L('Acasă: încheie jocul (H)', 'Home: end the game (H)'), acasa, 'l0'),
    nastur(inTotEcranul() ? 'ecran-mic' : 'ecran', L('Tot ecranul', 'Full screen'), L('Tot ecranul (F)', 'Full screen (F)'), totEcranul, 'l1 b-ecran'),
    nastur(SUNET.mut || !SUNET.merge() ? 'fara-sunet' : 'sunet', L('Sunet', 'Sound'), L('Sunetul (M)', 'Sound (M)'), sunet, 'l2 b-sunet'),
    f.poarta ? null : tab ? [
      placa('', L('Pornește jocul (Spațiu)', 'Start the game (Space)'), () => { comanda('porneste'); SUNET.porneste(); }, 'pornire'),
      nastur('proba', L('Probă', 'Try it out'), L('Probezi singur? Jucători și telefoane de probă', 'Trying it on your own? Trial players and phones'), () => arataProba(!probaDeschisa), 'l3 b-proba'),
      h('button', { type: 'button', class: 'nastur l4 b-limba', lang: alta, title: LIMBI[alta], onclick: () => inLimbaAceasta(alta) }, imagine('butoane/gol-albastru'), h('b', {}, alta.toUpperCase()), h('span', {}, LIMBI[alta])),
    ] : inJoc ? [
      placa(v.faza === 'tutorial' ? L('Sari peste', 'Skip') : L('Mai departe', 'Next'), L('Mai departe (Spațiu)', 'Next (Space)'), () => comanda('continua')),
      nastur(v.pauza ? 'reia' : 'pauza', v.pauza ? L('Reia', 'Resume') : L('Pauză', 'Pause'), L('Pauză (P)', 'Pause (P)'), () => comanda('pauza'), 'l3 b-pauza'),
      nastur('timp', L('15 secunde', '15 seconds'), L('Încă 15 secunde (+)', '15 more seconds (+)'), () => comanda('timp'), 'l4'),
    ] : placa(L('Jucăm iar', 'Play again'), L('Încă un joc, cu aceiași oameni', 'Another game, with the same people'), () => { comanda('iar'); SUNET.porneste(); }));
}
// Acasă, în tabără: doar de aici, de la calculator. În timpul jocului, ecranul întreabă întâi, ca să nu se încheie din greșeală.
let intrebarea = null;
function inchideIntrebarea() { if (intrebarea) { intrebarea.remove(); intrebarea = null; } }
function acasa() {
  if (intrebarea) { inchideIntrebarea(); return; }
  if (!v || v.faza === 'tabara') return;
  if (v.faza === 'final') { comanda('nou'); return; }
  const placa = (text, clasa, f1) => h('button', { type: 'button', class: 'mare ' + clasa, onclick: () => { inchideIntrebarea(); if (f1) f1(); } }, text);
  const scrise = [h('h2', {}, L('Încheiem jocul?', 'End the game?')), h('p', {}, L('Ne întoarcem la început.', 'We go back to the start.'), h('br'), L('Punctele de până acum se pierd.', 'The points so far are lost.'))];
  intrebarea = h('div', { class: 'intreaba', role: 'dialog' }, h('div', {}, sul('', scrise), h('div', { class: 'raspunsuri' }, placa(L('Da, acasă', 'Yes, go home'), 'da', () => comanda('nou')), placa(L('Nu, mai jucăm', 'No, keep playing'), 'nu'))));
  document.body.appendChild(intrebarea);
  PANA.scrie(scrise, { dupa: 380, iute: 70, cel_mult: 900 });
}
function refaSoclul() { const b = app.querySelector('.soclu'); if (b) app.replaceChild(soclul(), b); }
const schimbaNastur = (b, semnul) => { b.firstChild.src = ARTA + 'butoane/' + semnul + '.webp'; };
function arataSunetul() { for (const b of app.querySelectorAll('.b-sunet')) schimbaNastur(b, SUNET.mut ? 'fara-sunet' : 'sunet'); }
let mergeaSunetul = false; // înainte de apăsarea de acum: primul clic doar pornește sunetul, nu-l și oprește
function sunet() {
  if (!mergeaSunetul && !SUNET.mut) { SUNET.ac(); return; }
  const m = SUNET.comuta();
  arataSunetul();
  arataMesaj(m ? L('Sunetul e oprit', 'The sound is off') : L('Sunetul e pornit', 'The sound is on'), 1400);
}
function totEcranul() {
  const d = document, r = d.documentElement;
  if (inTotEcranul()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const c = r.requestFullscreen || r.webkitRequestFullscreen; if (c) { const p = c.call(r); if (p && p.catch) p.catch(() => {}); } }
}
for (const x of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(x, () => { for (const b of app.querySelectorAll('.b-ecran')) schimbaNastur(b, inTotEcranul() ? 'ecran-mic' : 'ecran'); });
let miscat = null;
function trezeste() {
  document.body.classList.add('miscat');
  clearTimeout(miscat);
  miscat = setTimeout(() => document.body.classList.remove('miscat'), 2600);
}
addEventListener('mousemove', trezeste);
function atinge() { mergeaSunetul = SUNET.merge(); SUNET.ac(); }
addEventListener('pointerdown', () => { trezeste(); atinge(); });
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !v) return;
  atinge();
  if (intrebarea && !['m', 'M', 'f', 'F'].includes(e.key)) { if (['Escape', 'h', 'H'].includes(e.key)) inchideIntrebarea(); return; } // cât întreabă, Spațiul și telecomanda nu mișcă jocul
  if ([' ', 'Enter', 'ArrowRight', 'PageDown', 'MediaPlayPause'].includes(e.key)) { e.preventDefault(); if (f && f.poarta) intra(limbaDeAcum()); else if (v.faza !== 'final') comanda('continua'); }
  else if (e.key === 'p' || e.key === 'P') comanda('pauza');
  else if (e.key === '+' || e.key === '=') comanda('timp');
  else if (e.key === 'm' || e.key === 'M') sunet();
  else if (e.key === 'f' || e.key === 'F') totEcranul();
  else if (e.key === 'h' || e.key === 'H') acasa();
});
// După un clic, butonul nu mai ține focusul: altfel Spațiul l-ar apăsa din nou.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button');
  if (b) { b.blur(); if (!b.classList.contains('nume')) SUNET.buton(); }
  if (probaDeschisa && !(e.target.closest && e.target.closest('.meniu-proba, .soclu, .telefoane'))) arataProba(false);
});

let palme = 0, timerPalme = null;
function laAplauze(n) {
  palme += n;
  if (f && f.aplauze) f.aplauze(n);
  if (!timerPalme) timerPalme = setTimeout(() => { SUNET.aplauze(palme); palme = 0; timerPalme = null; }, 220);
}

porneste();
})();
