'use strict';
// Ecranul mare (televizor ori videoproiector). Merge singur de la o fază la alta; gazda îl poate grăbi,
// opri ori lungi din tastatură (Spațiu, P, +) sau de pe telefonul ei.
//
// Totul e așezat pe o planșă de 100 × 56,25 rem, care se întinde cât ecranul: un rem e o sutime din lățime.
(() => {
if (LEGATURA.rol() !== 'ecran') return;
const app = document.getElementById('aplicatie');
document.body.className = 'ecran';
let info = null;
let v = null; // starea de acum
let f = null; // faza de pe ecran: { el, schimba(v), cadru(t) }
let cheia = '';

// Telefoanele de probă stau în aceeași pagină, lângă planșă ori, într-o fereastră îngustă, sub ea:
// acolo unde planșa rămâne mai mare.
let raft = null; // memoria filei acesteia; unele browsere n-o dau
try { raft = sessionStorage; } catch (e) { raft = null; }
const probe = tine.ia('trei-probe', raft) || [];
const rafturi = h('aside', { class: 'telefoane' });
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
}
addEventListener('resize', potriveste);
potriveste();

// ——— pornirea ———
async function porneste() {
  try { info = await LEGATURA.pregateste('ecran'); } catch (e) { pune(app, h('p', { class: 'incarca' }, e.message)); return; }
  LEGATURA.deschideEcran({
    stare: laStare,
    aplauze: laAplauze,
    lumina: c => { if (f && f.lumina) f.lumina(c); },
    sunet: k => { if (f && f.sunet) f.sunet(k); },
    salut: id => { if (f && f.salut) f.salut(id); },
    legat: da => document.body.classList.toggle('deconectat', !da),
    mutat: () => {
      document.body.classList.remove('deconectat');
      f = null;
      SUNET.muzica(0);
      pune(app, h('p', { class: 'incarca' }, 'Jocul s-a mutat în altă filă a browserului. Poți închide fila aceasta.'));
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
function mutaAura() {
  const d = aura.spre.reduce((s, x, i) => s + Math.abs(x - aura.c[i]), 0) + Math.abs(aura.oSpre - aura.o) * 100;
  if (d < 0.8 && aura.gata) return;
  aura.gata = d < 0.8;
  aura.c = SCENA.amestec(aura.c, aura.spre, 0.045);
  aura.o += (aura.oSpre - aura.o) * 0.045;
  document.body.style.setProperty('--aura', SCENA.css(aura.c, aura.o));
}

// ——— starea nouă ———
const MUZICA = { tabara: 0.5, tutorial: 0.2, culise: 0.42, momeala: 0.3, vot: 0.26, clasament: 0.4, chemare: 0.32 };
function laStare(nou) {
  const inainte = v;
  v = nou;
  seteazaCeas(v.acum);
  const k = v.faza === 'tabara' ? 'tabara' + (v.bresle || (v.jucatori.length ? 's' : 'g')) : v.faza + v.nr;
  if (k !== cheia) {
    cheia = k;
    f = FAZE[v.faza](v, inainte);
    pune(app, sala(), f.el, bara());
    if (f.dupa) f.dupa();
    if (!inainte || inainte.faza !== v.faza || !v.pauza) SUNET.muzica(v.pauza ? 0 : MUZICA[v.faza] || 0);
  }
  if (f.schimba) f.schimba(v, inainte && inainte.nr === v.nr ? inainte : null);
  if (inainte && !!inainte.pauza !== !!v.pauza) { SUNET.muzica(v.pauza ? 0 : MUZICA[v.faza] || 0); }
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  document.body.classList.toggle('in-tabara', v.faza === 'tabara');
}
const omul = id => v.jucatori.find(p => p.id === id) || { nume: '…', animal: null, echipa: null };
const numele = id => omul(id).nume;
const echipa = nr => v.echipe[nr];
const singuri = () => v.echipe.length > 0 && v.echipe[0].breasla === null;
const pavazaE = (e, clasa) => pavaza({ ...e, animal: e.breasla === null ? omul(e.membri[0]).animal : null }, clasa);
const token = (id, clasa) => { const p = omul(id), e = p.echipa === null || p.echipa === undefined ? null : echipa(p.echipa); return om(p, e ? e.culoare : null, clasa); };

// ——— bucăți folosite în mai multe faze ———
// Sala: coloane și nervuri de boltă, abia luminate.
function sala() {
  const s = document.createElement('div');
  s.className = 'sala';
  s.innerHTML = '<svg viewBox="0 0 320 180" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="1.6"><path d="M-6 190V84Q8 20 160 -34M10 190V92Q30 34 160 -6M326 190V84Q312 20 160 -34M310 190V92Q290 34 160 -6M-6 84Q90 60 160 -34M326 84Q230 60 160 -34"/></g><g fill="#0d0a11" fill-opacity=".34"><path d="M-6 190V60Q0 40 12 22L15 30Q8 60 8 190ZM326 190V60Q320 40 308 22L305 30Q312 60 312 190Z"/></g></svg>';
  return s;
}
function lumanare(clasa) {
  const ceara = h('i', { class: 'ceara' }), cifra = h('b'), el = h('div', { class: 'lumanare ' + (clasa || '') }, h('i', { class: 'flacara' }), ceara, h('i', { class: 'sfesnic' }), cifra);
  return {
    el,
    cadru() {
      const tot = v.pana - v.la, r = ramas(), s = Math.ceil(r / 1000);
      el.style.setProperty('--f', tot > 0 ? Math.min(1, r / tot).toFixed(4) : 0);
      const text = s <= 10 && v.pana ? String(s) : '';
      if (cifra.textContent !== text) cifra.textContent = text;
      el.classList.toggle('gata', r <= 0);
    },
  };
}
const panglica = t => (t ? h('p', { class: 'panglica' }, h('b', {}, 'Toana regelui: '), t.t) : null);
const { PILDE, INCALZIRI, STRIGARI, petale } = TREI.continut;
const HEXURI = SCENA.HEXURI, ALB = TREI.continut.ALB;

// Lumina scenei: tot ecranul se face în culoarea aprinsă de pe telefon.
function reflector() {
  const el = h('div', { class: 'reflector' });
  return { el, pune(c) { el.style.backgroundColor = c === null ? '#2f2540' : HEXURI[c]; el.className = 'reflector' + (c === null ? '' : ' aprins') + (c === ALB + 1 ? ' bezna' : ''); } };
}
// Un sunet se vede și el: semnul lui sare din mijlocul scenei.
function pocneste(unde, k, x, y) {
  const s = h('span', { class: 'pocnet emo', style: `left:${x}rem;top:${y}rem;--x:${(Math.random() * 14 - 7).toFixed(1)}rem;--r:${(Math.random() * 50 - 25).toFixed(0)}deg` }, SUNETE[k].e);
  unde.appendChild(s);
  setTimeout(() => s.remove(), 1500);
}
// Cine ce face pe scenă, om cu om: „Ana mimează”, „Mihai: luminile și cuvântul”. Ce n-are cine face face jocul.
function trupa(sc) {
  const l = [];
  for (const t of ['mima', 'lumini', 'sunete', 'cuvant']) for (const id of sc[t].length ? sc[t] : [null]) {
    const x = l.find(y => y.id === id);
    if (x) x.t.push(t); else l.push({ id, t: [t] });
  }
  return l;
}
const ceFace = x => (x.t[0] === 'mima' ? 'mimează' : lista(x.t.map(t => FACE[t])));
// Cei patru pași ai unei runde; cel de acum e aprins.
const PASI = [['mima', 'mima'], ['momeala', 'momelile'], ['vot', 'votul'], ['raspuns', 'răspunsul']];
const pasii = k => h('ol', { class: 'pasii' }, PASI.map(([s, t], i) => h('li', { class: i === k ? 'acum' : i < k ? 'gata' : '' }, semn(s), h('span', {}, t))));
// Indiciile rundei, după spectacol: rozeta cu luminile și sunetele, plus cuvântul.
const indicii = (sc, clasa) => h('div', { class: 'indicii ' + (clasa || '') }, SCENA.rozeta(sc.petale, sc.zgomote), h('h2', { style: sc.spus ? `--n:${Math.max(4, sc.spus.length)}` : '' }, sc.spus || 'fără cuvinte'));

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
const TURE = ['', 'prima tură', 'a doua tură', 'a treia tură'];

// Cât nu e nimeni în tabără: căruța cu actorul care tot încearcă, iar dedesubt jocul în patru semne.
function intampinare() {
  const car = new SCENA.Caruta({ culoare: '#2f7dc4' });
  let k = Math.floor(Math.random() * PILDE.length), cand = -1e9;
  return {
    el: h('div', { class: 'vitrina' }, h('div', { class: 'loc-car' }, car.el), h('ol', {}, [['mima', 'Cineva mimează, pe viu'], ['lumini', 'Colegii dau lumini, sunete și un cuvânt'], ['momeala', 'Ceilalți pun momeli'], ['vot', 'Votați cartea adevărată']].map(([s, x]) => h('li', {}, semn(s), h('span', {}, x))))),
    cadru(t) {
      if (t - cand > 7000) { cand = t; const p = PILDE[k++ % PILDE.length]; car.joaca(p.poze); car.lumina(Object.keys(CULORI).indexOf(p.lumina)); }
      car.cadru(t);
    },
  };
}

// ——— fazele ———
const FAZE = {
  // Tabăra: codul QR, echipele și reglajele gazdei. Cine apasă pe telefon își face animalul să sară.
  tabara(v0) {
    lumineaza('#7a55ad', 0.34);
    const n = v0.bresle, locuri = [];
    const numar = h('p', { class: 'cati' });
    const coloane = Array.from({ length: n || 1 }, (_, b) => {
      const nume = h('div', { class: 'oameni' });
      locuri.push({ nume, cine: '' });
      return h('div', { class: 'breasla', style: `--b:${n ? BRESLE[b].culoare : '#a97a10'}` }, n ? h('div', { class: 'stindard' }, stema(b), h('h3', {}, BRESLE[b].nume)) : null, nume);
    });
    const vitrina = v0.jucatori.length ? null : intampinare();
    const stiuti = new Set(); // cine era deja la echipa aceasta: numele lui nu mai intră în scenă
    return {
      el: h('section', { class: 'faza tabara' },
        h('div', { class: 'intrare' },
          h('h1', {}, 'Trei indicii'),
          h('p', { class: 'sub-titlu' }, 'o mimă pe viu, lumini, sunete și un cuvânt'),
          h('div', { class: 'qr' }, h('img', { src: info.qr, alt: 'Codul QR pentru telefoane' })),
          h('p', { class: 'scaneaza' }, 'Scanați codul cu telefonul'),
          h('p', { class: 'adresa' }, info.cod ? ['ori deschideți ', h('b', {}, info.adresa), ' și scrieți ', h('b', { class: 'cod' }, info.cod)] : ['ori deschideți ', h('b', {}, info.adresa)])),
        h('div', { class: 'dreapta n' + n }, numar, vitrina ? vitrina.el : h('div', { class: 'bresle' }, coloane)),
        reglaje()),
      schimba(nou) {
        const js = nou.jucatori;
        locuri.forEach((x, b) => {
          const ai = n ? js.filter(p => p.breasla === b) : js, cine = JSON.stringify(ai.map(p => [p.id, p.aici]));
          if (cine === x.cine) return;
          x.cine = cine;
          x.nume.classList.toggle('multi', ai.length > (n ? 5 : 8));
          pune(x.nume, ai.map(p => h('button', { type: 'button', 'data-id': p.id, class: 'nume' + (p.bot ? ' bot' : '') + (p.aici ? '' : ' lipsa') + (stiuti.has(p.id + b) ? '' : ' nou'), title: 'Apasă de două ori ca să scoți din joc', onclick: e => scoate(e.currentTarget, p) }, om(p, n ? BRESLE[b].culoare : null), h('span', { style: `font-size:${Math.min(1, [22, 0, 0, 15, 11.5, 9.3, 7.6][n] / Math.max(...p.nume.split(/[ -]/).map(x => x.length))).toFixed(2)}em` }, p.nume))));
          for (const p of ai) stiuti.add(p.id + b);
        });
        const oameni = js.length, boti = js.filter(p => p.bot).length;
        const minute = 1.5 + nou.ture * ((n || Math.max(3, oameni)) * 2.3 + 0.7);
        pune(numar, oameni < 3 ? (oameni ? `${cuDe(oameni, 'om e', 'oameni sunt')} în tabără. Jocul merge de la trei în sus.` : 'Tabăra e deschisă. Intrați!')
          : `${cuDe(oameni, 'om', 'oameni')}${boti ? ` (${boti === oameni ? 'toți' : boti} de probă)` : ''} · ${n ? cuDe(n, 'echipă', 'echipe') : 'fiecare pentru sine'} · cam ${cuDe(Math.round(minute), 'minut', 'minute')}`);
        actualizeazaReglajele(nou);
      },
      cadru(t) { if (vitrina) vitrina.cadru(t); },
      salut(id) {
        const x = Array.from(app.querySelectorAll('.nume')).find(y => y.dataset.id === id);
        if (!x) return;
        x.classList.remove('sare');
        void x.offsetWidth;
        x.classList.add('sare');
        SUNET.harpa();
      },
    };
  },

  // Tutorialul: o rundă de probă în mai puțin de un minut, cu un vot adevărat pe telefoane.
  tutorial(v0) {
    const tu = v0.tutorial, p = PILDE[tu.pilda], solo = singuri(), spune = SPUNE[solo ? 'singuri' : 'echipe'];
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    // fără echipe, pe scenă urcă doi: cine mimează și ajutorul lui
    const pe = v0.echipe[0], altele = solo ? [2, 3, 4].map(i => v0.echipe[i] || v0.echipe[2]) : [1, 2, 3].map(i => v0.echipe[i] || v0.echipe[1 + (i % 2)]);
    const oameni = (solo ? v0.echipe.map(e => e.membri[0]) : pe.membri).map(omul).concat(ANIMALE_DE_PROBA).slice(0, 4), culoareaLui = i => (solo && v0.echipe[i] ? v0.echipe[i].culoare : pe.culoare);
    const culoare = Object.keys(CULORI).indexOf(p.lumina), sunet = SUNETE.findIndex(s => s.id === p.sunet);
    const lum = reflector(), car = new SCENA.Caruta({ culoare: pe.culoare });
    const desen = h('div', { class: 'desen' }), vorbe = h('div', { class: 'vorbe' }), pasi = h('div', { class: 'puncte-pasi' }, tu.pasi.map(() => h('i')));
    let nou = v0, zise = '';
    let pas = -1, viu = null, face = null;
    // fapte: ce se întâmplă în pasul acesta, la câte milisecunde de la începutul lui
    const actiuni = lista0 => { const l = lista0.slice(); return ms => { while (l.length && ms >= l[0][0]) l.shift()[1](); }; };
    const zi = (...text) => { zise = text.join(); pune(vorbe, text.map((t, i) => h('p', { class: i ? 'mic' : '' }, t))); vorbe.className = 'vorbe' + (pas === 1 || pas === 6 ? ' placata' : ''); inviat(vorbe); };
    const SCENE = [
      () => { // unul vede cartea și mimează
        const vede = h('div', { class: 'vede' }, carte(p.carte), h('p', {}, semn('ochi'), 'O vede doar cine mimează'));
        car.joaca(null);
        return { el: [vede, h('div', { class: 'loc-car' }, car.el), h('div', { class: 'nu-vad' }, oameni.slice(1).map((o, i) => h('span', { style: `animation-delay:${0.3 + i * 0.12}s` }, om(o, culoareaLui(i + 1)), h('i', { class: 'emo' }, '🙈'))))],
          fapte: [[300, () => SUNET.cuvant()], [2300, () => { car.joaca(p.poze); SUNET.toba(4); }]] };
      },
      () => { // colegii dau lumina, sunetul și cuvântul
        const aj = [['lumini', 'lumina'], ['sunete', 'sunetul'], ['cuvant', 'un cuvânt']].map(([s, t], i) => h('div', { class: 'ajutor' }, h('div', { class: 'telefonas' }, i === 0 ? h('i', { class: 'pata', style: 'background:' + HEXURI[culoare] }) : i === 1 ? h('i', { class: 'emo' }, SUNETE[sunet].e) : h('b', {}, p.cuvant)), om(oameni[solo ? 1 : i + 1], culoareaLui(solo ? 1 : i + 1)), h('p', {}, semn(s), t)));
        const bula = h('div', { class: 'bula' }, p.cuvant), loc = h('div', { class: 'loc-car mijloc' }, car.el);
        const da = i => aj[i].classList.add('da');
        return { el: [loc, h('div', { class: 'ajutoare' }, aj), bula],
          fapte: [[1500, () => { da(0); lum.pune(culoare); car.lumina(culoare); SUNET.gong(); }], [4600, () => { da(1); SUNET.scena(p.sunet); pocneste(desen, sunet, 50, 14); }], [7700, () => { da(2); bula.classList.add('da'); SUNET.cuvant(); }]] };
      },
      () => { // celelalte echipe pun momeli, apoi cărțile se amestecă
        const ids = [p.carte, ...p.momeli], cartile = ids.map((id, i) => h('div', { class: 'loc' + (i ? ' momeala' : ' real'), style: `transform:translateX(${i * 21}rem)` }, h('div', { class: 'fete' }, carte(id), i ? null : spate()), h('p', {}, i ? [pavazaE(altele[i - 1]), 'momeală'] : 'cartea adevărată')));
        lum.pune(null);
        return { el: [h('div', { class: 'masa-mica' }, cartile), h('div', { class: 'amintire' }, h('i', { style: 'background:' + HEXURI[culoare] }), h('i', { class: 'emo' }, SUNETE[sunet].e), h('b', {}, '„' + p.cuvant + '”'))],
          fapte: [...[1, 2, 3].map(i => [500 + i * 650, () => { cartile[i].classList.add('da'); SUNET.vot(); }]), [4300, () => { cartile.forEach((c, i) => { c.classList.add('fara-nume'); c.style.transform = `translateX(${tu.carti.indexOf(ids[i]) * 21}rem)`; }); SUNET.toba(5); }]] };
      },
      () => { // votul adevărat, pe telefoane
        const cate = h('b', {}), sec = h('span', { class: 'ceas' }), rand = randCarti(tu.carti);
        SUNET.clopotel();
        return { el: [rand, sec, h('p', { class: 'au-votat' }, cate)], cadru(ms) {
          const r = Math.max(0, Math.ceil((tu.pasi[3] * iute() - ms) / 1000)), n = Object.keys(nou.tutorial.voturi).length;
          if (sec.textContent !== String(r)) { sec.textContent = r; if (r && r <= 4) SUNET.tic(); }
          const t = n ? `${n === 1 ? 'A votat un om' : 'Au votat ' + cuDe(n, 'om', 'oameni')} din ${v.jucatori.length}` : 'Atingeți o carte pe telefon';
          if (cate.textContent !== t) cate.textContent = t;
        } };
      },
      () => { // răspunsul și punctele
        const rand = randCarti(tu.carti, 'mic'), real = tu.carti.indexOf(p.carte), locuri = Array.from(rand.children);
        const alCui = tu.carti.map(id => (id === p.carte ? pe : altele[p.momeli.indexOf(id)]));
        const voturi = Object.keys(nou.tutorial.voturi).map(id => [id, nou.tutorial.voturi[id]]);
        const pacalit = voturi.find(x => x[1] !== real && omul(x[0]).echipa !== alCui[x[1]].nr), k = pacalit ? pacalit[1] : (real + 1) % 4;
        locuri.forEach((l, i) => { l.classList.add(i === real ? 'real' : 'fals'); l.appendChild(h('div', { class: 'jetoane' }, voturi.filter(x => x[1] === i).map((x, j) => h('span', { class: 'cade', style: `animation-delay:${0.2 + j * 0.06}s` }, token(x[0]))))); });
        const gasit = voturi.find(x => x[1] === real && omul(x[0]).echipa !== pe.nr), g = v0.echipe[gasit ? omul(gasit[0]).echipa : 1];
        const plus = (e, cui) => h('span', { class: 'plus' }, h('b', {}, '+1'), pavazaE(e), cui);
        const da = h('div', { class: 'socoteli' }, h('div', { class: 'bun' }, semn('raspuns'), 'Ai găsit-o', h('i', {}, '→'), plus(g, solo ? 'tu' : 'echipa ta'), plus(pe, solo ? 'mima' : 'echipa care a mimat'), solo ? plus(v0.echipe[1], 'ajutorul') : null),
          h('div', { class: 'rau' }, semn('momeala'), 'Te-a păcălit', h('i', {}, '→'), plus(alCui[k], solo ? 'cine a pus momeala' : 'echipa care a pus momeala')));
        lum.pune(null);
        return { el: [rand, da], fapte: [[100, () => SUNET.adevarata()], [900, () => { da.classList.add('unu'); SUNET.punct(3); }], [4700, () => { da.classList.add('doi'); SUNET.momeala(); zi(spune[4][1]); }]] };
      },
      () => { // povestea
        const k = CARTE[p.carte];
        SUNET.minunea();
        return { el: [h('div', { class: 'poveste-mica' }, carte(p.carte), h('div', {}, h('h2', {}, k.titlu), h('p', {}, k.poveste), h('p', { class: 'loc' }, k.loc)))] };
      },
      () => { // toată sala mimează
        let c = -1;
        car.joaca(['danseaza', 'sare']);
        car.lumina(null);
        const mare = h('h2', { class: 'strigat' }, INCALZIRI[tu.incalzire] + '!');
        return { el: [h('div', { class: 'loc-car mijloc jos' }, car.el), mare], fapte: [[0, () => SUNET.scena('trambita')]], cadru(ms) {
          const b = Math.floor(ms / 800);
          if (ms > 1500 && b !== c) { c = b; const k = b % 7; lum.pune(k); car.lumina(k); if (b % 2) SUNET.toba(3); }
        } };
      },
    ];
    lumineaza('#f5c842', 0.26);
    return {
      el: h('section', { class: 'faza tutorial' }, lum.el, h('p', { class: 'cum' }, 'Cum se joacă'), desen, vorbe, pasi, h('p', { class: 'sari' }, 'Spațiu: sari peste')),
      schimba(x) { nou = x; },
      cadru(t) {
        const tt = trecut();
        let k = 0;
        while (k < de.length - 1 && tt >= de[k + 1]) k++;
        if (k !== pas) {
          pas = k;
          lum.pune(null);
          viu = SCENE[k]();
          face = actiuni(viu.fapte || []);
          desen.className = 'desen pas' + k;
          pune(desen, viu.el);
          inviat(desen);
          if (k === 4) zi(spune[4][0]); else zi(...spune[k]);
          Array.from(pasi.children).forEach((x, i) => x.classList.toggle('da', i <= k));
          car.masurat = -1e9;
        }
        const ms = (tt - de[k]) * iute();
        if (!v.pauza) face(ms);
        if (viu.cadru) viu.cadru(ms);
        if (k < 2 || k === 6) car.cadru(t);
      },
    };
  },

  // Culisele: cine urcă pe scenă și ce face fiecare, cât timp cel care mimează își alege cartea.
  culise(v0) {
    const sc = v0.scena, e = v0.echipe[sc.echipa], lum = lumanare(), solo = singuri();
    lumineaza(e.culoare, 0.34);
    const car = new SCENA.Caruta({ culoare: e.culoare, inchisa: true, stema: pavazaE(e) });
    const oameni = bloc(s => trupa(s).map((x, i) => h('li', { class: (x.t[0] === 'mima' ? 'mima' : '') + (x.id !== null && numele(x.id).length > 10 ? ' lung' : '') + (x.t.length > 2 ? ' toate' : ''), style: `animation-delay:${0.25 + i * 0.16}s` }, x.id === null ? h('span', { class: 'om jocul' }, h('span', { class: 'emo' }, '🎲')) : token(x.id), h('b', {}, x.id === null ? 'Jocul' : numele(x.id)), h('span', { class: 'ce' }, x.t.map(t => semn(t)), ceFace(x)))));
    const stare = h('p', { class: 'stare' }), mimii = lista(sc.mima.map(numele));
    const pct = v0.ture > 1 && v0.tura === v0.ture ? ' · puncte duble' : '';
    SUNET.toba(8);
    return {
      el: h('section', { class: 'faza culise' + (sc.toana ? ' cu-toana' : '') },
        h('div', { class: 'loc-car' }, car.el), sc.toana ? panglica(sc.toana) : h('p', { class: 'strigare' }, h('b', {}, 'Vestitorul: '), STRIGARI[sc.strigare]),
        h('div', { class: 'cine' }, pasii(0), h('p', { class: 'mic' }, `Urcă pe scenă · scena ${v0.pas + 1} din ${v0.ordine.length}, ${TURE[v0.tura]}${pct}`), h('h2', { style: `--n:${Math.max(7, solo ? mimii.length : e.nume.length)}` }, solo ? mimii : e.nume), h('ul', { class: trupa(sc).length > 4 ? 'multi' : '' }, oameni.el)),
        h('div', { class: 'asteapta' }, lum.el, stare)),
      schimba(nou) {
        const s = nou.scena;
        oameni.arata(JSON.stringify([s.mima, s.lumini, s.sunete, s.cuvant]), s);
        const cine = lista(s.mima.map(numele)), multi = s.mima.length > 1;
        pune(stare, s.aleasa ? [h('b', {}, cine), multi ? ' au ales. Liniște în sală!' : ' a ales. Liniște în sală!'] : s.vazut ? [h('b', {}, cine), multi ? ' își aleg cartea, în secret.' : ' își alege cartea, în secret.'] : ['Să vină în față ', h('b', {}, cine), '!']);
      },
      cadru() { lum.cadru(); },
    };
  },

  // Spectacolul: omul mimează în fața tuturor, iar ecranul e reflectorul lui.
  spectacol(v0) { return scenaVie(v0, false); },
  bis(v0) { return scenaVie(v0, true); },

  // Cuvântul: ultimul indiciu, spus de cineva care n-a văzut cartea.
  cuvant(v0) {
    const sc = v0.scena, e = v0.echipe[sc.echipa], de = undeE('.rozeta'), lum = lumanare(), r = SCENA.rozeta(sc.petale, sc.zgomote);
    const cine = lista((sc.cuvant.length ? sc.cuvant : [null]).map(id => (id === null ? 'jocul' : numele(id))));
    const loc = h('div', { class: 'spus' }, h('p', { class: 'mic' }, semn('cuvant'), 'Și acum, cuvântul!'), h('h2', { style: `--n:${Math.max(9, cine.length)}` }, cine), h('p', {}, sc.cuvant.length > 1 ? 'spuneți cu voce tare la ce v-ați gândit și scrieți pe telefon.' : sc.cuvant.length ? 'spune cu voce tare la ce s-a gândit și scrie pe telefon.' : 'spune un cuvânt.'), lum.el);
    let aratat = false;
    lumineaza('#f5c842', 0.3);
    SUNET.toba(5);
    return {
      el: h('section', { class: 'faza cuvant' }, h('div', { class: 'loc-rozeta' }, r), loc, h('div', { class: 'panglica-jos' }, panglica(sc.toana))),
      dupa() { aluneca(r, de); },
      cadru() {
        lum.cadru();
        const s = v.scena;
        if (aratat || !s.spus || ora() < s.spusLa) return;
        aratat = true;
        pune(loc, h('h2', { class: 'mare-cuvant', style: `--n:${Math.max(5.6, s.spus.length)}` }, s.spus.split('').map((c, i) => h('span', { style: `animation-delay:${i * 0.045}s` }, c))), h('p', { class: 'al-cui' }, s.deCine ? ['spune ', h('b', {}, numele(s.deCine)), ', fără să fi văzut cartea'] : 'spune jocul'));
        lumineaza(e.culoare, 0.5);
        SUNET.gong();
        SUNET.cuvant();
      },
    };
  },

  // Momelile: fiecare om din celelalte echipe alege pe telefon; scuturile se umplu pe rând.
  momeala(v0) {
    const sc = v0.scena, lum = lumanare(), doua = v0.momeala.cate > 1, de = undeE('.rozeta'), ind = indicii(sc, 'mari');
    lumineaza('#7a55ad', 0.34);
    const cine = v0.momeala.echipe.map(x => { const e = v0.echipe[x.nr]; return h('li', { style: '--b:' + e.culoare }, pavazaE(e), h('b', {}, e.nume), h('span', { class: 'boabe' })); });
    return {
      el: h('section', { class: 'faza momeala' }, ind,
        h('aside', {}, pasii(1), h('h2', {}, singuri() ? 'Ceilalți pun momeli' : 'Celelalte echipe pun momeli'), h('p', {}, `Pe telefoane au venit cărți care seamănă. ${singuri() ? 'Fiecare alege una' : doua ? 'Fiecare echipă pune două' : 'Fiecare echipă pune una'}, ca să vă păcălească.`), h('ul', {}, cine)),
        h('div', { class: 'timp-jos' }, lum.el), h('div', { class: 'panglica-jos' }, panglica(sc.toana))),
      dupa() { aluneca(ind.querySelector('.rozeta'), de); },
      schimba(nou, vechi) {
        nou.momeala.echipe.forEach((x, i) => {
          const loc = cine[i].querySelector('.boabe');
          if (loc.children.length !== x.din) pune(loc, Array.from({ length: x.din }, () => h('i')));
          Array.from(loc.children).forEach((b, k) => { if (k < x.cati && !b.classList.contains('da') && vechi) SUNET.lampa(); b.classList.toggle('da', k < x.cati); });
          cine[i].classList.toggle('gata', x.cati >= x.din);
        });
      },
      cadru() { lum.cadru(); },
    };
  },

  // Votul: indiciile sus, cărțile mari, iar jos se aprinde fiecare om care a votat.
  vot(v0) {
    const m = v0.masa, sc = v0.scena, de = undeE('.rozeta'), lum = lumanare(), ind = indicii(sc);
    const cate = h('p', { class: 'cati' }), jos = h('div', { class: 'votanti' }), oameni = {};
    lumineaza('#f5c842', 0.24);
    SUNET.clopotel();
    return {
      el: h('section', { class: 'faza vot' }, ind,
        h('aside', {}, lum.el, h('div', {}, pasii(2), h('h3', {}, 'Care e cartea adevărată?'), cate)),
        randCarti(m.carti), jos),
      dupa() { aluneca(ind.querySelector('.rozeta'), de); },
      schimba(nou, vechi) {
        const au = new Set(nou.masa.auVotat);
        for (const id of nou.masa.votanti) if (!oameni[id]) { oameni[id] = token(id); jos.appendChild(oameni[id]); }
        for (const id of Object.keys(oameni)) { if (au.has(id) && !oameni[id].classList.contains('da') && vechi) SUNET.vot(); oameni[id].classList.toggle('da', au.has(id)); }
        pune(cate, `Au votat ${nou.masa.auVotat.length} din ${nou.masa.votanti.length}.`);
      },
      cadru() { lum.cadru(); },
    };
  },

  // Dezvăluirea: întâi cine pe cine a păcălit, apoi cartea adevărată, povestea și punctele.
  dezvaluire(v0) {
    const m = v0.masa, r = v0.rezultat, sc = v0.scena, k = CARTE[m.carti[r.real]], e = v0.echipe[sc.echipa], lung = m.carti.length;
    const ordine = m.carti.map((_, i) => i).filter(i => i !== r.real).concat(r.real);
    const pasMs = 2200 / iute(), act = h('div', { class: 'act' }), deUnde = Array.from(app.querySelectorAll('.vot .rand-carti .carte')).map(c => c.getBoundingClientRect());
    const el = h('section', { class: 'faza dezvaluire' }, act, h('div', { class: 'palme-zbor' }));
    const rand = randCarti(m.carti, 'mic'), locuri = Array.from(rand.children);
    locuri.forEach(l => l.appendChild(h('div', { class: 'verdict' }, h('p', {}), h('div', { class: 'jetoane' }))));
    pune(act, h('div', { class: 'titlu-act' }, pasii(3), h('h2', {}, 'Cine pe cine a păcălit?')), rand);
    lumineaza('#a3262a', 0.24);
    let pas = -1, doi = false;
    function dezvaluie(n) { // a n-a carte din ordine își arată fața
      const i = ordine[n], l = locuri[i], real = i === r.real, alCui = m.ale[i], voturi = r.voturi.filter(y => y.la === i);
      l.classList.add(real ? 'real' : 'fals');
      pune(l.querySelector('.verdict p'), real ? 'Cartea adevărată!' : alCui === null ? 'momeala jocului' : [h('i', {}, 'momeala: '), echipa(alCui).nume]);
      l.style.setProperty('--b', real ? '#ffd98a' : alCui === null ? '#6b5c78' : echipa(alCui).culoare);
      pune(l.querySelector('.jetoane'), voturi.map((y, j) => h('span', { class: 'cade', style: `animation-delay:${0.15 + j * 0.07}s` }, token(y.p, y.g > 1 ? 'dublu' : ''))));
      if (real) { rand.classList.add('gasita'); lumineaza('#f5c842', 0.5); SUNET.adevarata(); } else if (voturi.length) SUNET.momeala(); else SUNET.vot();
    }
    function povestea() {
      const parte = r.total ? r.gasit / r.total : 0;
      const zis = !r.total ? 'N-a votat nimeni.' : r.gasit === r.total ? 'Au înțeles toți. Ce trupă!' : !r.gasit ? 'Momelile au fost prea bune.' : parte >= 0.6 ? 'Mima a mers la țintă.' : parte > 0.4 ? 'Sala s-a împărțit în două.' : 'Momelile au prins bine.';
      const l = inOrdine(v0.echipe).slice(0, 7);
      pune(act, h('div', { class: 'poveste' }, h('div', { class: 'carte-mare' }, carte(k.id)),
        h('div', { class: 'text' }, h('h2', {}, k.titlu), h('p', {}, k.poveste), h('p', { class: 'loc' }, k.loc), h('div', { class: 'credite' }, h('b', {}, 'Aplauze pentru trupă!'), trupa(sc).map(x => h('p', {}, x.t.map(t => semn(t)), x.id === null ? 'jocul' : numele(x.id))))),
        h('div', { class: 'cat' }, indicii(sc), h('p', { class: 'au-gasit' }, 'Au găsit-o ', h('b', {}, r.gasit), ` din ${r.total}`), h('p', { class: 'zis' }, zis)),
        h('ul', { class: 'puncte n' + l.length }, l.map((y, i) => { const p = r.plus[y.nr]; return h('li', { class: sc.echipe.includes(y.nr) ? 'pe-scena' : '', style: `--b:${y.culoare};animation-delay:${0.5 + i * 0.12}s` }, h('p', {}, pavazaE(y), h('span', {}, y.nume)), h('b', {}, p.tot ? '+' + p.tot : '0'), h('em', {}, y.puncte)); }))));
      lumineaza(e.culoare, 0.32);
      l.forEach((y, i) => { if (r.plus[y.nr].tot) setTimeout(() => { if (doi && v && v.faza === 'dezvaluire') SUNET.punct(i); }, 600 + i * 120); });
    }
    return {
      el,
      dupa() { if (deUnde.length === lung) locuri.forEach((l, i) => { l.style.animation = 'none'; aluneca(l.firstElementChild, deUnde[i]); }); },
      cadru() {
        const t = trecut();
        if (!doi && t > (lung - 1) * pasMs + 4200 / iute()) { doi = true; povestea(); return; }
        if (doi) return;
        const p = Math.min(lung - 1, Math.floor((t - 500 / iute()) / pasMs));
        while (pas < p) dezvaluie(++pas);
      },
      aplauze(n) {
        const p = el.querySelector('.palme-zbor');
        for (let i = 0; i < Math.min(6, n); i++) { const s = h('span', { class: 'emo', style: `left:${6 + Math.random() * 88}%;animation-duration:${1.6 + Math.random()}s` }, '👏'); p.appendChild(s); setTimeout(() => s.remove(), 2700); }
      },
    };
  },

  // Clasamentul: câte o lumânare de fiecare echipă, cu atât mai înaltă cu cât are mai multe puncte.
  clasament(v0) {
    lumineaza('#f5c842', 0.3);
    SUNET.clopotel();
    const mai = v0.tura < v0.ture, ultima = v0.tura + 1 === v0.ture;
    return { el: h('section', { class: 'faza clasament' }, h('h2', {}, 'După ' + TURE[v0.tura]), lumanari(v0), h('p', { class: 'sfat' }, !mai ? 'Acum aflăm cine a luat titlurile serii.' : v0.tura === 1 ? `În tura a doua, regele își face de cap: fiecare scenă primește o regulă ciudată.${ultima ? ' Iar punctele sunt duble!' : ''}` : 'În ultima tură, toane noi și puncte duble. Încă poate câștiga oricine!')) };
  },

  // Chemarea: ultima echipă cheamă un om de la alta, iar în locul lui pleacă cine se oferă.
  chemare(v0) {
    lumineaza('#d93a34', 0.26);
    const c = v0.chemare, a = v0.echipe[c.echipa], b = c.la === null || c.la === undefined ? null : v0.echipe[c.la], lum = lumanare();
    let mij;
    if (c.pas === 'alege') mij = [h('p', { class: 'vorba' }, h('b', {}, a.nume), ' sunt pe ultimul loc, așa că pot chema la ei pe cineva din altă echipă.'), h('p', {}, `Alege ${numele(c.cine)}, pe telefon. Ceilalți pot da idei.`)];
    else if (c.pas === 'oferta') mij = [h('div', { class: 'schimb' }, pavazaE(a, 'uriasa'), h('i', {}, '←'), token(c.chemat, 'urias')), h('p', { class: 'vorba' }, h('b', {}, numele(c.chemat)), ', te cheamă ', h('b', {}, a.nume), '!'), h('p', {}, `Cine de la ${laEi(a)} pleacă la schimb, la\u00a0${laEi(b)}? Cine vrea apasă pe telefon.`)];
    else if (c.pleaca) mij = [h('div', { class: 'schimb gata' }, token(c.chemat, 'urias'), h('i', {}, '⇄'), token(c.pleaca, 'urias')), h('p', { class: 'vorba' }, h('b', {}, numele(c.chemat)), ` joacă acum la\u00a0${laEi(a)}, iar `, h('b', {}, numele(c.pleaca)), ` la\u00a0${laEi(b)}.`), h('p', {}, 'Punctele rămân la echipe.')];
    else mij = [h('p', { class: 'vorba' }, 'Rămâne fiecare în echipa sa.'), h('p', {}, 'De data aceasta nu s-a făcut niciun schimb.')];
    if (c.pas === 'oferta' || c.pleaca) SUNET.fanfara(); else SUNET.clopotel();
    return { el: h('section', { class: 'faza chemare' }, h('h2', {}, 'Chemarea'), c.pas === 'oferta' || c.pleaca ? null : pavazaE(a, 'uriasa'), h('div', { class: 'mijloc' }, mij), c.pas === 'gata' ? null : lum.el), cadru() { if (c.pas !== 'gata') lum.cadru(); } };
  },

  // Încheierea: echipa câștigătoare pe scenă, titlurile serii și toate rozetele.
  final(v0) {
    const l = inOrdine(v0.echipe), e = l[0], t = v0.titluri || {}, intai = l.filter(x => laEgal(x, e));
    const [spune, nume] = !e.puncte ? ['Fără puncte de data aceasta', 'Mai jucăm?'] : intai.length > 1 ? ['Egalitate! Au câștigat', lista(intai.map(x => x.nume))]
      : [l[1] && l[1].puncte === e.puncte ? 'La puncte egale, au găsit mai multe cărți' : e.breasla === null ? 'A câștigat' : 'Au câștigat', e.nume];
    const car = new SCENA.Caruta({ culoare: e.culoare, inchisa: true, stema: pavazaE(e) });
    lumineaza(e.culoare, 0.5);
    setTimeout(() => { car.deschide(); car.lumina('#ffd98a'); car.joaca(['sare', 'danseaza', 'rade']); SUNET.fanfara(); }, 900);
    const titlu = (s, nume, cine, dece) => h('li', {}, semn(s), h('div', {}, h('h3', {}, nume), h('p', { class: 'cine' }, cine), h('p', {}, dece)));
    const titluri = [
      t.mima && titlu('mima', 'Mima serii', lista(t.mima.cine.map(numele)), `„${CARTE[t.mima.carte].titlu}”${t.mima.aplauze ? ', ' + cuDe(t.mima.aplauze, 'aplauză', 'aplauze') : ''}`),
      t.ochi && titlu('ochi', 'Ochiul ager', lista(t.ochi.cine.map(numele)), `a găsit ${cuDe(t.ochi.gasite, 'carte', 'cărți')} din ${t.ochi.din}`),
      t.vulpe && titlu('momeala', 'Vulpea serii', echipa(t.vulpe.echipa).nume, `${cuDe(t.vulpe.cati, 'om păcălit', 'oameni păcăliți')} cu „${CARTE[t.vulpe.carte].titlu}”`),
      t.orchestra && titlu('sunete', 'Omul-orchestră', lista(t.orchestra.cine.map(numele)), `${cuDe(t.orchestra.cate, 'sunet', 'sunete')} într-o singură scenă`),
    ].filter(Boolean);
    const scene = (v0.scene || []).slice(-14);
    return {
      el: h('section', { class: 'faza final' }, h('div', { class: 'loc-car' }, car.el),
        h('div', { class: 'biruitori' }, h('p', {}, spune), h('h2', { class: intai.length > 1 ? 'mai-multi' : '', style: `--n:${intai.length > 1 ? 14 : Math.max(7, nume.length)}` }, nume), h('ol', {}, l.slice(0, 7).map(x => h('li', { style: '--b:' + x.culoare }, pavazaE(x), h('span', {}, x.nume), h('b', {}, x.puncte))))),
        h('ul', { class: 'titluri' }, titluri.map((x, i) => { x.style.animationDelay = 2 + i * 0.8 + 's'; return x; })),
        h('div', { class: 'galerie n' + scene.length }, h('p', {}, 'Vitraliile serii: câte unul de fiecare scenă'), scene.map((s, i) => h('figure', { style: `--b:${echipa(s.echipa).culoare};animation-delay:${4.6 + i * 0.12}s` }, SCENA.rozeta(s.petale, s.zgomote), h('figcaption', {}, s.cuvant || '…')))),
        h('div', { class: 'iar' }, h('button', { type: 'button', class: 'mare', onclick: () => comanda('nou') }, 'Jucăm iar'))),
      cadru(t1) { car.cadru(t1); },
    };
  },
};
const ANIMALE_DE_PROBA = ANIMALE.slice(0, 12).map(a => ({ nume: '', animal: a.id }));

// Scena în lumină: rozeta se umple petală cu petală. La „bis”, totul se joacă din nou, de două ori mai repede.
function scenaVie(v0, bis) {
  const sc = v0.scena, e = v0.echipe[sc.echipa], r = new SCENA.Rozeta(), lum = reflector(), car = sc.desenat ? new SCENA.Caruta({ culoare: e.culoare }) : null;
  const film = { l: sc.film.l.slice(), s: sc.film.s.slice() }, numar = h('div', { class: 'numar' }), cine = lista(sc.mima.map(numele));
  const altii = trupa(sc).filter(x => x.t[0] !== 'mima');
  const jos = h('div', { class: 'jos' }, altii.map(x => h('span', { class: 'placa', 'data-t': x.t.join(' ') }, x.t.map(t => semn(t)), h('b', {}, x.id === null ? 'jocul' : numele(x.id)))));
  const el = h('section', { class: 'faza spectacol' + (car ? ' desenat' : '') }, lum.el, h('div', { class: 'loc-rozeta' }, r.el), car ? h('div', { class: 'loc-car' }, car.el) : null,
    h('div', { class: 'sus' }, h('span', { class: 'placa mare-placa' }, pavazaE(e), bis ? 'Încă o dată: ' : sc.mima.length > 1 ? 'Mimează împreună ' : 'Mimează ', h('b', {}, cine)), panglica(sc.toana)), jos,
    car ? h('p', { class: 'nota-actor' }, sc.mima.every(id => omul(id).bot) ? 'E un jucător de probă, așa că îi ține locul un actor desenat. Oamenii mimează pe viu, în fața tuturor.' : 'Cine trebuia să mimeze a plecat, așa că îi ține locul un actor desenat.') : null, numar);
  let culoare = null, petala = -1, anunt = null, k = 0, j = 0;
  const pune1 = c => { culoare = c; lum.pune(c); if (car) car.lumina(c); };
  const canta = n => { SUNET.scena(SUNETE[n].id); if (petala >= 0) r.sunet(petala, n); pocneste(el, n, car ? 27 : 50, 25); };
  const inceput = () => (bis ? v.la + 2800 / iute() : v.scena.start), durata = () => (bis ? v.scena.durata : v.pana - v.scena.start);
  const clipa = () => (ora() - inceput()) * (bis ? 2 : 1);
  pune1(null);
  lumineaza('#17121c', 0);
  if (bis) { SUNET.fanfara(); numar.className = 'numar bis'; pune(numar, 'Bis!'); }
  return {
    el,
    lumina(c) { if (bis) return; film.l.push([clipa(), c]); pune1(c); },
    sunet(n) { if (bis) return; film.s.push([clipa(), n]); canta(n); },
    schimba(nou) {
      if (!bis && !film.l.length && nou.scena.film.l.length) { film.l = nou.scena.film.l.slice(); pune1(film.l[film.l.length - 1][1]); }
      Array.from(jos.children).forEach(x => { if (x.dataset.t.includes('cuvant')) x.classList.toggle('gata', !!nou.scena.cuvantGata); });
    },
    cadru(t) {
      const ms = clipa(), tot = durata();
      if (ms < 0) {
        if (!bis) {
          const n = Math.ceil(-ms * iute() / 1000);
          if (n !== anunt) { anunt = n; numar.className = 'numar'; void numar.offsetWidth; numar.className = 'numar da' + (n > 3 ? ' vorba' : ''); pune(numar, n > 3 ? 'Atenție…' : n); SUNET.numara(true); }
        }
        return;
      }
      if (anunt !== 0) { // începe
        anunt = 0;
        numar.className = 'numar';
        pune(numar);
        el.classList.add('inceput');
        if (car) car.joaca(sc.poze, Object.assign({}, sc.toana, bis ? { ritm: ((sc.toana && sc.toana.ritm) || 1) * 2 } : null));
        if (ms < 1500) { SUNET.numara(false); SUNET.gong(); }
        if (culoare === null && !film.l.length) pune1(ALB);
        if (!bis && film.l.length) pune1(film.l[film.l.length - 1][1]);
      }
      if (bis && !v.pauza) {
        while (k < film.l.length && film.l[k][0] <= ms) pune1(film.l[k++][1]);
        while (j < film.s.length && film.s[j][0] <= ms) canta(film.s[j++][1]);
      }
      const i = Math.min(11, Math.floor(ms / tot * 12));
      if (i !== petala) {
        const p = petale(film.l, tot);
        for (let q = 0; q < i; q++) r.petala(q, p[q]);
        petala = i;
        r.acum(i);
      }
      r.petala(i, culoare);
      r.centru(bis ? '×2' : Math.max(0, Math.ceil((tot - ms) / 1000)));
      if (car) car.cadru(t);
    },
  };
}
// O bucată de pagină care se reface doar când i se schimbă cheia.
function bloc(construieste) {
  const el = h('div', { class: 'bloc' });
  let k = null;
  return { el, arata(cheie, ...a) { if (cheie === k) return; k = cheie; pune(el, construieste(...a)); } };
}
function randCarti(carti, clasa) {
  const n = carti.length, max = clasa === 'mic' ? 16.2 : 17, lat = Math.min(max, (95 - (n - 1) * 1.8) / n);
  return h('div', { class: 'rand-carti ' + (clasa || ''), style: `--l:${lat.toFixed(2)}rem` }, carti.map((id, i) => h('div', { class: 'loc', style: `animation-delay:${i * 0.09}s` }, carte(id, LITERE[i]))));
}
function spate() { // dosul cărților: o rozetă
  const r = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 50 75)" d="M46.500 58L41.500 40A8.500 8.500 0 0 1 58.500 40L53.500 58Z" fill="${['#2f7dc4', '#a3262a', '#e9b93a', '#2f9d57'][i % 4]}"/>`).join('');
  return h('div', { class: 'carte dos' }, desenat(`<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice"><rect width="100" height="150" fill="#2a2036"/><path d="M6 6H94V144H6Z" fill="none" stroke="#e9b93a" stroke-width="1.500"/><g stroke="#17121c" stroke-width="2">${r}<circle cx="50" cy="75" r="14" fill="#f4eddd"/><path d="M50 64l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#a3262a"/></g></svg>`));
}
function lumanari(v0) {
  const l = v0.echipe.slice().sort((a, b) => a.nr - b.nr), max = Math.max(1, ...l.map(e => e.puncte)), prim = Math.max(...l.map(e => e.puncte));
  return h('div', { class: 'lumanari' }, l.map((e, i) => h('div', { class: 'coloana' + (e.puncte === prim ? ' prima' : ''), style: `--b:${e.culoare};--p:${(0.12 + 0.88 * Math.max(0, e.puncte) / max).toFixed(3)};--d:${i * 0.12}s` },
    h('b', {}, e.puncte), h('i', { class: 'flacara' }), h('i', { class: 'ceara' }), pavazaE(e), h('span', {}, e.nume))));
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
function reglaje() {
  const alege = (nume, d, ...copii) => h('button', { type: 'button', 'data-r': nume + ':' + JSON.stringify(Object.values(d)[0]), onclick: () => comanda(nume, d) }, copii);
  return h('div', { class: 'reglaje' },
    h('div', { class: 'grup' }, h('span', {}, 'Echipe'), alege('cate', { n: 0 }, 'cât trebuie'), alege('cate', { n: 1 }, 'fără'), [3, 4, 5, 6].map(n => alege('cate', { n }, n))),
    h('div', { class: 'grup' }, h('span', {}, 'Ture'), alege('ture', { n: 1 }, 'una'), alege('ture', { n: 2 }, 'două'), alege('ture', { n: 3 }, 'trei')),
    h('div', { class: 'grup' }, h('span', {}, 'Ca să probezi'), h('button', { type: 'button', class: 'proba', title: 'Adaugă 11 jucători care joacă singuri și deschide un telefon lângă ecran', onclick: probaRapida }, 'Probă rapidă'), h('button', { type: 'button', onclick: () => comanda('boti', { cati: 4 }) }, '+4 jucători'), h('button', { type: 'button', class: 'fara', onclick: () => comanda('faraboti') }, 'fără ei'), h('button', { type: 'button', onclick: telefonDeProba }, 'un telefon')),
    h('button', { type: 'button', class: 'mare', onclick: () => comanda('porneste') }, 'Pornește jocul'));
}
function actualizeazaReglajele(nou) {
  for (const b of app.querySelectorAll('.reglaje [data-r]')) {
    const [nume, val] = [b.dataset.r.slice(0, b.dataset.r.indexOf(':')), JSON.parse(b.dataset.r.slice(b.dataset.r.indexOf(':') + 1))];
    b.classList.toggle('ales', nume === 'cate' ? nou.cate === val : nou.ture === val);
  }
  const fara = app.querySelector('.reglaje .fara');
  if (fara) fara.disabled = !nou.jucatori.some(p => p.bot);
  const start = app.querySelector('.reglaje .mare');
  if (start) start.disabled = nou.jucatori.length < 3;
}
// O apăsare: destui jucători de probă ca să se facă echipe și un telefon pe care joci tu.
async function probaRapida() {
  if (!probe.length) telefonDeProba();
  const lipsa = 12 - Math.max(1, v.jucatori.length);
  if (lipsa > 0) await comanda('boti', { cati: Math.min(8, lipsa) });
  if (lipsa > 8) await comanda('boti', { cati: lipsa - 8 });
}
// Un telefon adevărat, dar deschis lângă ecran: așa poți proba jocul singur, într-o singură fereastră.
function telefonDeProba() {
  SUNET.ac();
  const nr = [1, 2, 3].find(x => !probe.includes(x));
  if (!nr || (probe.length && asezare(probe.length + 1).scara < 4.8)) { arataMesaj('Nu mai e loc pentru încă un telefon.'); return; }
  probe.push(nr);
  arataProbele();
}
function arataProbele() {
  tine.pune('trei-probe', probe, raft);
  if (!rafturi.parentNode) document.body.appendChild(rafturi);
  for (const el of Array.from(rafturi.children)) if (!probe.includes(+el.dataset.nr)) el.remove();
  for (const nr of probe) {
    if (rafturi.querySelector(`[data-nr="${nr}"]`)) continue;
    rafturi.appendChild(h('div', { 'data-nr': nr }, h('p', {}, h('b', {}, probe.length > 1 ? `Telefon de probă ${nr}` : 'Telefon de probă'), h('button', { type: 'button', 'aria-label': 'Închide telefonul de probă', onclick: () => inchideProba(nr) }, '✕')),
      h('iframe', { src: LEGATURA.adresaProba(nr), title: 'Telefon de probă' })));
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

// ——— bara gazdei, în timpul jocului ———
function bara() {
  const b = (text, titlu, f1, clasa) => h('button', { type: 'button', title: titlu, class: clasa || '', onclick: f1 }, text);
  return h('div', { class: 'bara' },
    b(SUNET.mut ? '🔇' : '🔊', 'Sunetul (M)', sunet, 'b-sunet'), b('⛶', 'Tot ecranul (F)', totEcranul),
    v.faza === 'tabara' || v.faza === 'final' ? null : [b(v.pauza ? '▶ Reia' : '⏸ Pauză', 'Pauză (P)', () => comanda('pauza'), 'b-pauza'), b('+15 s', 'Mai mult timp (+)', () => comanda('timp')), b(v.faza === 'tutorial' ? 'Sari peste ▶' : 'Mai departe ▶', 'Mai departe (Spațiu)', () => comanda('continua'), 'tare')]);
}
function sunet() { SUNET.ac(); const m = SUNET.comuta(); app.querySelectorAll('.b-sunet').forEach(b => { b.textContent = m ? '🔇' : '🔊'; }); arataMesaj(m ? 'Sunetul e oprit (M)' : 'Sunetul e pornit (M)', 1400); }
function totEcranul() {
  const d = document, r = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const c = r.requestFullscreen || r.webkitRequestFullscreen; if (c) { const p = c.call(r); if (p && p.catch) p.catch(() => {}); } }
}
let miscat = null;
function trezeste() {
  document.body.classList.add('miscat');
  clearTimeout(miscat);
  miscat = setTimeout(() => document.body.classList.remove('miscat'), 2600);
}
addEventListener('mousemove', trezeste);
addEventListener('pointerdown', () => { trezeste(); SUNET.ac(); setTimeout(() => { document.body.classList.toggle('cu-sunet', SUNET.merge()); if (v) SUNET.muzica(v.pauza ? 0 : MUZICA[v.faza] || 0); }, 250); });
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !v) return;
  SUNET.ac();
  setTimeout(() => { document.body.classList.toggle('cu-sunet', SUNET.merge()); if (v) SUNET.muzica(v.pauza ? 0 : MUZICA[v.faza] || 0); }, 250);
  if ([' ', 'Enter', 'ArrowRight', 'PageDown', 'MediaPlayPause'].includes(e.key)) { e.preventDefault(); if (v.faza !== 'final') comanda('continua'); }
  else if (e.key === 'p' || e.key === 'P') comanda('pauza');
  else if (e.key === '+' || e.key === '=') comanda('timp');
  else if (e.key === 'm' || e.key === 'M') sunet();
  else if (e.key === 'f' || e.key === 'F') totEcranul();
});
// După un clic, butonul nu mai ține focusul: altfel Spațiul l-ar apăsa din nou.
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) b.blur(); });

let palme = 0, timerPalme = null;
function laAplauze(n) {
  palme += n;
  if (f && f.aplauze) f.aplauze(n);
  if (!timerPalme) timerPalme = setTimeout(() => { SUNET.aplauze(palme); palme = 0; timerPalme = null; }, 220);
}

porneste();
})();
