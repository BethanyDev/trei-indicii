'use strict';
// Ecranul mare (televizor ori videoproiector). Merge singur de la o fază la alta. Doar gazda, la calculatorul acesta, îl
// poate grăbi, opri ori lungi: din butoane sau din tastatură (Spațiu, P, +).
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
const MUZICA = { tabara: 0.5, tutorial: 0.2, culise: 0.42, mima: 0.16, momeala: 0.3, vot: 0.26, clasament: 0.4, chemare: 0.32 };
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
const panglica = t => (t ? h('p', { class: 'panglica' }, h('b', {}, 'Porunca regelui: '), t.t) : null);
const { PILDE, INCALZIRI, STRIGARI, PAS, PUNCTE_LA } = TREI.continut;
const HEXURI = SCENA.HEXURI, NUME_CULORI = Object.keys(CULORI);

// Lumina din sală: tot ecranul se face în culoarea aleasă de echipă.
function reflector() {
  const el = h('div', { class: 'reflector' });
  return { el, pune(c) { if (c !== null) el.style.backgroundColor = HEXURI[c]; el.className = 'reflector' + (c === null ? '' : ' aprins') + (NUME_CULORI[c] === 'negru' ? ' bezna' : ''); } };
}
// Cine ce face pe scenă, om cu om: „Ana mimează”, „Mihai: culoarea și cuvântul”.
function trupa(sc) {
  const l = [];
  for (const t of ['mima', 'culoare', 'cuvant', 'sunet']) for (const id of sc[t]) {
    const x = l.find(y => y.id === id);
    if (x) x.t.push(t); else l.push({ id, t: [t] });
  }
  return l;
}
// Indiciile echipei, de când s-au dat până la vot: vitraliul în culoarea aleasă, cuvântul și, dacă e, sunetul.
const medalion = k => h('span', { class: 'medalion' }, h('i', { class: 'emo' }, SUNETE[k].e), h('em', {}, SUNETE[k].nume));
const geam = c => h('div', { class: 'geam' }, SCENA.vitraliu(c), h('em', {}, c === null ? '' : NUME_CULORI[c]));
const mimaSpusa = t => h('p', { class: 'mima-spusa' }, semn('mima'), t); // doar pentru jucătorii de probă și în tutorial
const indicii = (sc, clasa) => h('div', { class: 'indicii ' + (clasa || '') }, geam(sc.dat.culoare.v), h('div', {}, h('h2', { style: `--n:${Math.max(6, sc.dat.cuvant.v.length)}` }, sc.dat.cuvant.v), sc.dat.sunet ? medalion(sc.dat.sunet.v) : null, sc.proba ? mimaSpusa(sc.proba) : null));
// Cine stă în sală cât mimează echipa `nr`: câte un om, pe rând, din fiecare dintre celelalte echipe.
function dinSala(echipe, nr) {
  const l = echipe.filter(e => e.nr !== nr), ies = [];
  for (let i = 0; i < 8; i++) for (const e of l) if (e.membri[i]) ies.push({ animal: omul(e.membri[i]).animal, culoare: e.culoare });
  return ies;
}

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

// Cât nu e nimeni în tabără: cele trei indicii ale unei cărți, iar dedesubt jocul în patru semne.
function intampinare() {
  const fereastra = SCENA.vitraliu(null), cuvant = h('b'), odaia = h('div', { class: 'loc-odaie' });
  let k = Math.floor(Math.random() * PILDE.length), cand = -1e9;
  return {
    el: h('div', { class: 'vitrina' }, h('div', { class: 'trei-odata' }, fereastra, cuvant, odaia), h('ol', {}, [['ochi', 'O echipă vede o carte'], ['mima', 'Dă o culoare, un cuvânt și o mimă pe viu'], ['momeala', 'Ceilalți pun cărți false'], ['vot', 'Votați cartea adevărată']].map(([s, x]) => h('li', {}, semn(s), h('span', {}, x))))),
    cadru(t) {
      if (t - cand < 7000) return;
      cand = t;
      const p = PILDE[k++ % PILDE.length], c = NUME_CULORI.indexOf(p.culoare), oameni = Array.from({ length: 8 }, (_, i) => ({ animal: ANIMALE[(k * 5 + i) % ANIMALE.length].id, culoare: BRESLE[(k + i) % BRESLE.length].culoare }));
      const od = SCENA.odaia({ culoare: oameni[7].culoare, animal: oameni[7].animal, sala: oameni.slice(0, 7) });
      SCENA.aprinde(fereastra, c);
      SCENA.aprinde(od, c);
      pune(odaia, od);
      pune(cuvant, '„' + p.cuvant + '”');
      inviat(cuvant);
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
          h('p', { class: 'sub-titlu' }, 'o culoare, un cuvânt și o mimă pe viu'),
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
        const minute = 2 + nou.ture * ((n || Math.max(3, oameni)) * 2.9 + 0.8);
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

  // Tutorialul: o rundă de probă în puțin peste un minut, cu un vot adevărat pe telefoane. Sala nu vede cartea decât la
  // sfârșit, așa că ghicește de-a binelea. Pașii vecini stau pe același desen, care doar se schimbă.
  tutorial(v0) {
    const tu = v0.tutorial, p = PILDE[tu.pilda], solo = singuri(), spune = SPUNE[solo ? 'singuri' : 'echipe'];
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    const pe = v0.echipe[0], celelalte = v0.echipe.slice(1), alCui = [1, 2, 3].map(i => v0.echipe[i] || v0.echipe[1 + (i % 2)]);
    const oameni = pe.membri.map(omul).concat(ANIMALE_DE_PROBA).slice(0, solo ? 1 : 3), culoare = NUME_CULORI.indexOf(p.culoare);
    const lum = reflector();
    const desen = h('div', { class: 'desen' }), vorbe = h('div', { class: 'vorbe' }), pasi = h('div', { class: 'puncte-pasi' }, tu.pasi.map(() => h('i')));
    let nou = v0, pas = -1, bataie = -1, unde = '', viu = null, facute = new Set();
    const odata = (ce, da, face) => { if (da && !facute.has(ce)) { facute.add(ce); face(); } };
    const zi = (mare, mic) => { pune(vorbe, h('p', {}, mare), mic ? h('p', { class: 'mic' }, mic) : null); inviat(vorbe); };
    const plus = n => h('b', { class: 'plus' + (n ? '' : ' zero') }, n ? '+' + n : '0');
    const fasie = () => h('div', { class: 'fasie' }, SCENA.vitraliu(culoare), h('b', {}, '„' + p.cuvant + '”'), mimaSpusa(p.mima));
    const DESENE = {
      vad() { // echipa vede cartea, sala îi vede doar dosul
        return { el: [h('div', { class: 'vad' }, h('span', {}, solo ? om(oameni[0], pe.culoare) : pavazaE(pe), h('i', { class: 'emo' }, '👀')), solo ? null : h('div', { class: 'oamenii' }, oameni.map(o => om(o, pe.culoare))), h('p', {}, solo ? numele(pe.membri[0]) + ' vede cartea' : 'Echipa de pe scenă')), h('div', { class: 'carte-mare' }, spate()),
          h('div', { class: 'nu-vad' }, h('div', { class: 'oamenii' }, celelalte.slice(0, 5).map((e, i) => h('span', { style: `animation-delay:${0.5 + i * 0.12}s` }, pavazaE(e), h('i', { class: 'emo' }, '🙈')))), h('p', {}, solo ? 'Ceilalți' : 'Celelalte echipe')) ],
        cadru(k, ms) { odata('carte', ms > 200, () => SUNET.cuvant()); } };
      },
      trei() { // cele trei indicii, unul câte unul
        const geamul = SCENA.vitraliu(null), bula = h('div', { class: 'bula' }, h('b', {}, p.cuvant)), od = SCENA.odaia({ culoare: pe.culoare, animal: null, sala: dinSala(v0.echipe, pe.nr) });
        const col = [['culoare', geamul], ['cuvant', bula], ['mima', od]].map(([t, x], i) => h('div', { class: 'col c' + (i + 1) }, h('div', { class: 'ce' }, x), h('p', {}, om(oameni[solo ? 0 : i], pe.culoare), semn(t), ['o culoare', 'un cuvânt', 'o mimă pe viu'][i])));
        return { el: [h('div', { class: 'cartea-lor' }, spate()), h('div', { class: 'trei' }, col)],
          cadru(k, ms) {
            col.forEach((c, i) => { const da = k > i + 1 || (k === i + 1 && ms > 500); c.classList.toggle('da', da); odata('col' + i, da, () => [() => { SCENA.aprinde(geamul, culoare); SCENA.aprinde(od, culoare); lum.pune(culoare); SUNET.gong(); }, () => SUNET.cuvant(), () => { SCENA.iese(od, pe.culoare, oameni[solo ? 0 : 2].animal); SUNET.toba(4); }][i]()); });
          } };
      },
      masa() { // cărțile false vin lângă cea adevărată, se amestecă, se întorc, apoi votează toți
        const ids = [p.carte, ...p.momeli], real = tu.carti.indexOf(p.carte), sec = h('span', { class: 'ceas' }), cate = h('p', { class: 'au-votat' });
        const cartile = ids.map((id, i) => h('div', { class: 'loc' + (i ? ' falsa' : ' adevarata da') }, h('div', { class: 'fete' }, carte(id, LITERE[tu.carti.indexOf(id)]), spate()), h('p', {}, i ? [pavazaE(alCui[i - 1]), 'carte falsă'] : [pavazaE(pe), 'cartea adevărată']), h('div', { class: 'jetoane' })));
        let stare = '';
        lum.pune(null);
        return { el: [fasie(), h('div', { class: 'masa-mica' }, cartile), sec, cate],
          cadru(k, ms) {
            const x = k > PAS.momeli ? 1e9 : ms, acumStare = [700, 1400, 2100, 3900, 4000, 5200, 5350, 5500, 5650].filter(y => x > y).length + ' ' + k;
            if (acumStare !== stare) {
              stare = acumStare;
              cartile.forEach((c, i) => {
                const loc = tu.carti.indexOf(ids[i]), vine = i && x > i * 700;
                c.style.transform = `translateX(${(x > 4000 ? loc : i) * 21}rem)`;
                c.classList.toggle('fara-nume', x > 3900);
                if (vine) c.classList.add('da');
                c.classList.toggle('fata', x > 5200 + loc * 150);
                odata('vine' + i, vine && x < 1e9, () => SUNET.vot());
              });
              odata('amesteca', x > 4000 && x < 1e9, () => SUNET.toba(5));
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
            const text = k !== PAS.vot ? '' : n ? `${n === 1 ? 'A votat un om' : 'Au votat ' + cuDe(n, 'om', 'oameni')} din ${v.jucatori.length}` : 'E doar de probă: atingeți o carte pe telefon!';
            if (cate.textContent !== text) cate.textContent = text;
          } };
      },
      puncte() { // cine câte puncte ia: unele, toate ori niciuna; apoi cine a fost păcălit
        const ec = celelalte.slice(0, 6).map(e => h('div', { class: 'ec' }, pavazaE(e), h('i'), h('span'))), scena = h('span'), zis = h('p', { class: 'zis' });
        const tabel = h('div', { class: 'tabel' }, h('div', { class: 'ec scena' }, pavazaE(pe), h('i', {}, 'pe scenă'), scena), h('div', { class: 'celelalte' }, ec), zis);
        const pus = alCui[0], pacalit = v0.echipe.find(e => e.nr !== pe.nr && e.nr !== pus.nr) || pe;
        const pacaleala = h('div', { class: 'pacaleala' }, h('div', { class: 'ec' }, pavazaE(pacalit), h('p', {}, solo ? 'cine s-a păcălit' : 'echipa păcălită')), semn('sageata'), h('div', { class: 'cu-carte' }, carte(p.momeli[0]), h('p', {}, 'cartea falsă')), semn('sageata'), h('div', { class: 'ec' }, pavazaE(pus), h('p', {}, solo ? 'cine a pus-o' : 'echipa care a pus-o'), plus(1)));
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
            if (b === 1) arata(solo ? 'ghicesc doar unii' : 'ghicesc doar unele', i => i < jumatate, 3, da => (da ? 3 : 0));
            if (b === 2) arata('ghicesc ' + (solo ? 'toți' : 'toate') + ': prea ușor!', () => true, 0, () => 2);
            if (b === 3) arata('nu ghicește ' + (solo ? 'nimeni' : 'niciuna') + ': prea greu!', () => false, 0, () => 2);
            if (b === 4) SUNET.momeala(); else if (b === 1) SUNET.punct(3); else SUNET.vot();
          });
        } };
      },
      incalzire() { // toată sala mimează: pe ecran sar doar animalele voastre
        let c = -1;
        const toti = v0.jucatori.filter(x => x.echipa !== null).slice(0, 12);
        SUNET.scena('trambita');
        return { el: [h('div', { class: 'toti' + (toti.length > 6 ? ' doua' : '') }, toti.map((x, i) => h('span', { style: `animation-delay:${(i % 3) * 0.2}s` }, token(x.id)))), h('h2', { class: 'strigat' }, INCALZIRI[tu.incalzire] + '!')], cadru(k, ms) {
          const b = Math.floor(ms / 800);
          if (ms > 1500 && b !== c) { c = b; lum.pune(b % 7); if (b % 2) SUNET.toba(3); }
        } };
      },
    };
    lumineaza('#f5c842', 0.26);
    return {
      el: h('section', { class: 'faza tutorial' }, lum.el, h('p', { class: 'cum' }, 'Cum se joacă'), desen, vorbe, pasi, h('p', { class: 'sari' }, 'Spațiu: sari peste')),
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
          if (k === PAS.puncte) zi(spune[k][b], b === 2 ? SPUNE.morala : null); else zi(...spune[k]);
          Array.from(pasi.children).forEach((x, i) => x.classList.toggle('da', i <= k));
        }
        viu.cadru(k, ms);
      },
    };
  },

  // Culisele: ce echipă urcă pe scenă și cine ce face. Semnele se învârt în dreptul fiecăruia și se opresc pe rând.
  culise(v0) {
    const sc = v0.scena, e = v0.echipe[sc.echipa], ceas = lumanare(), solo = singuri(), ordine = trupa(sc), ROLURI = ['mima', 'culoare', 'cuvant', 'sunet'];
    lumineaza(e.culoare, 0.34);
    const od = SCENA.odaia({ culoare: e.culoare, animal: null, sala: dinSala(v0.echipe, e.nr) }); // unde va sta cine mimează
    const stare = h('p', { class: 'stare' }), nume = solo ? numele(e.membri[0]) : e.nume;
    // oamenii stau în ordinea din echipă, ca locul să nu spună rolul; mima iese la urmă
    const randuri = (solo ? ['culoare', 'cuvant', 'mima'].map(t => ({ id: e.membri[0], t: [t] })) : e.membri.map(id => ordine.find(x => x.id === id)).filter(Boolean)).map(x => {
      const ce = h('span', { class: 'ce' }), el = h('li', { class: x.t[0] }, solo ? null : token(x.id), solo ? null : h('b', {}, numele(x.id)), ce, h('i', { class: 'bifa' }, '✓'));
      return { ...x, el, ce, arata() { if (x.t[0] === 'mima') SCENA.iese(od, e.culoare, omul(x.id).animal); pune(ce, x.t.map(t => semn(t)), h('span', {}, solo ? { culoare: 'alege o culoare', cuvant: 'spune un cuvânt', mima: 'mimează în față' }[x.t[0]] : lista(x.t.map(t => FACE[t])))); } };
    });
    const oprire = randuri.slice().sort((a, b) => (a.t[0] === 'mima') - (b.t[0] === 'mima'));
    oprire.forEach((x, i) => { x.la = solo ? 0 : sc.sorti * (0.34 + 0.66 * (i + 1) / oprire.length); if (trecut() >= x.la) { x.gata = true; x.arata(); } else x.el.classList.add('trage'); });
    let rotit = 0, vorba = '';
    SUNET.toba(8);
    return {
      el: h('section', { class: 'faza culise' + (sc.toana ? ' cu-toana' : '') },
        h('div', { class: 'loc-odaie' }, od), sc.toana ? panglica(sc.toana) : h('p', { class: 'strigare' }, h('b', {}, 'Vestitorul: '), STRIGARI[sc.strigare]),
        h('div', { class: 'cine' }, h('p', { class: 'mic' }, `Scena ${v0.pas + 1} din ${v0.ordine.length} · ${TURE[v0.tura]}`), h('h2', { style: `--n:${Math.max(7, nume.length)}` }, nume), h('p', { class: 'urca' }, 'urcă pe scenă!'), h('ul', { class: randuri.length > 6 ? 'multi gloata' : randuri.length > 5 ? 'multi' : '' }, randuri.map(x => x.el))),
        h('div', { class: 'asteapta' }, ceas.el, stare)),
      cadru(t) {
        ceas.cadru();
        const tt = trecut(), s = v.scena;
        if (t - rotit > 90) {
          rotit = t;
          randuri.forEach((x, i) => { if (!x.gata) pune(x.ce, semn(ROLURI[Math.floor(t / 90 + i * 1.7) % ROLURI.length])); });
        }
        for (const x of oprire) if (!x.gata && tt >= x.la) { x.gata = true; x.el.classList.remove('trage'); x.arata(); if (x.t[0] === 'mima') SUNET.gong(); else SUNET.lampa(); }
        const multi = s.mima.length > 1, cine = s.mima.length > 2 ? 'Cei care mimează' : lista(s.mima.map(numele)), dat = x => (x === 'mima' ? s.ales !== null : s.gata.includes(x));
        randuri.forEach(x => x.el.classList.toggle('gata', !!x.gata && x.t.every(dat)));
        const zice = tt < sc.sorti && !solo ? 'Cine ce face? Se trage la sorți!' : s.ales === null ? `${cine} ${multi ? 'aleg' : 'alege'} cartea. ${solo ? 'Nimeni altcineva n-o vede.' : 'O\u00a0vede doar echipa.'}` : s.gata.length < ['culoare', 'cuvant', 'sunet'].filter(x => s[x].length).length ? 'Cartea e aleasă. Acum, indiciile!' : 'Gata! Liniște în sală!';
        if (zice !== vorba) { vorba = zice; pune(stare, zice); }
      },
    };
  },

  // Indiciile apar pe rând, apoi vine mima. E aceeași scenă, deci ecranul nu se schimbă între ele.
  indicii(v0) { return scenaVie(v0); },
  mima(v0) { return scenaVie(v0); },

  // Momelile: fiecare om din celelalte echipe alege pe telefon; scuturile se umplu pe rând.
  momeala(v0) {
    const sc = v0.scena, lum = lumanare(), doua = v0.momeala.cate > 1, de = undeE('.scena-vie .vitraliu'), ind = indicii(sc, 'mari');
    lumineaza('#7a55ad', 0.34);
    const cine = v0.momeala.echipe.map(x => { const e = v0.echipe[x.nr]; return h('li', { style: '--b:' + e.culoare }, pavazaE(e), h('b', {}, e.nume), h('span', { class: 'boabe' })); });
    return {
      el: h('section', { class: 'faza momeala' }, ind,
        h('aside', {}, h('h2', {}, singuri() ? 'Ceilalți pun cărți false' : 'Celelalte echipe pun cărți false'), h('p', {}, `${singuri() ? 'Fiecare alege' : 'Fiecare echipă alege'} pe telefon ${doua ? 'două cărți care se potrivesc' : 'o carte care se potrivește'} cu indiciile, ca să-i păcălească pe ceilalți.`), h('ul', {}, cine)),
        h('div', { class: 'timp-jos' }, lum.el), h('div', { class: 'panglica-jos' }, panglica(sc.toana))),
      dupa() { aluneca(ind.querySelector('.vitraliu'), de); },
      schimba(nou, vechi) { nou.momeala.echipe.forEach((x, i) => boabele(cine[i], x, vechi)); },
      cadru() { lum.cadru(); },
    };
  },

  // Votul: indiciile sus, cărțile mari, iar jos câte o luminiță de fiecare om care a votat.
  vot(v0) {
    const m = v0.masa, sc = v0.scena, de = undeE('.indicii .vitraliu'), lum = lumanare(), ind = indicii(sc);
    const echipe = m.echipe.map(x => { const e = v0.echipe[x.nr]; return h('li', { style: '--b:' + e.culoare }, pavazaE(e), h('b', {}, e.nume), h('span', { class: 'boabe' })); });
    lumineaza('#f5c842', 0.24);
    SUNET.clopotel();
    return {
      el: h('section', { class: 'faza vot' }, ind,
        h('aside', {}, lum.el, h('div', {}, h('h3', {}, 'Care e cartea adevărată?'), h('p', { class: 'cati' }, singuri() ? 'Votați pe telefon.' : 'Votați pe telefon. Răspunsul echipei e cartea cu cele mai multe voturi.'))),
        randCarti(m.carti), h('ul', { class: 'votanti n' + echipe.length }, echipe)),
      dupa() { aluneca(ind.querySelector('.vitraliu'), de); },
      schimba(nou, vechi) { nou.masa.echipe.forEach((x, i) => boabele(echipe[i], x, vechi)); },
      cadru() { lum.cadru(); },
    };
  },

  // Dezvăluirea: ce a ales fiecare echipă, apoi cărțile false, cea adevărată, povestea și punctele.
  dezvaluire(v0) {
    const m = v0.masa, r = v0.rezultat, sc = v0.scena, k = CARTE[m.carti[r.real]], e = v0.echipe[sc.echipa], solo = singuri(), votat = r.raspunsuri.filter(x => x.la !== null);
    const act = h('div', { class: 'act' }), deUnde = Array.from(app.querySelectorAll('.vot .rand-carti .carte')).map(c => c.getBoundingClientRect());
    const el = h('section', { class: 'faza dezvaluire' }, act, h('div', { class: 'palme-zbor' }));
    const rand = randCarti(m.carti, 'mic'), locuri = Array.from(rand.children), titlu = h('div', { class: 'titlu-act' }, h('h2', {}, solo ? 'Ce a votat fiecare?' : 'Ce a ales fiecare echipă?'), h('p', {}));
    locuri.forEach(l => { l.appendChild(h('div', { class: 'scuturi' })); l.appendChild(h('p', { class: 'verdict' })); });
    pune(act, titlu, rand);
    lumineaza('#a3262a', 0.24);
    const cade = Math.min(420, 1500 / Math.max(1, votat.length)); // la câte milisecunde cade fiecare scut
    let cazute = 0, pas = 0, doi = false;
    function intoarce(i) {
      const l = locuri[i], real = i === r.real, alCui = m.ale[i], pacaliti = votat.filter(x => x.la === i).length;
      l.classList.add(real ? 'real' : 'fals');
      l.style.setProperty('--b', real ? '#ffd98a' : alCui === null ? '#6b5c78' : echipa(alCui).culoare);
      pune(l.lastChild, real ? 'Cartea adevărată!' : ['falsă, de la\u00a0', h('b', {}, alCui === null ? 'joc' : laEi(echipa(alCui))), pacaliti && alCui !== null ? h('em', {}, '+' + pacaliti) : null]);
      return pacaliti;
    }
    function urmatoarea() { // o carte falsă, toate cele pe care nu le-a ales nimeni ori, la urmă, cartea adevărată
      const l = r.ordine[pas++], pacaliti = l.map(intoarce).reduce((a, b) => a + b, 0);
      if (l[0] !== r.real) { if (pacaliti) SUNET.momeala(); else SUNET.vot(); return; }
      rand.classList.add('gasita');
      lumineaza('#f5c842', 0.5);
      SUNET.adevarata();
      const [mare, mic] = verdict(r, e, solo);
      pune(titlu, h('h2', {}, mare), h('p', {}, mic));
      titlu.classList.add('verdictul');
      inviat(titlu);
    }
    function povestea() {
      const l = inOrdine(v0.echipe).slice(0, 7);
      pune(act, h('div', { class: 'poveste' }, h('div', { class: 'carte-mare' }, carte(k.id)),
        h('div', { class: 'text' }, h('h2', {}, k.titlu), h('p', {}, k.poveste), h('p', { class: 'loc' }, k.loc), h('div', { class: 'credite' }, h('b', {}, solo ? 'Aplauze!' : 'Aplauze pentru echipă!'), trupa(sc).map(x => h('p', {}, x.t.map(t => semn(t)), numele(x.id))))),
        h('div', { class: 'cat' }, indicii(sc), h('p', { class: 'au-gasit' }, 'Au ghicit ', h('b', {}, r.gasit), ` din ${r.total}`)),
        h('ul', { class: 'puncte n' + l.length }, l.map((y, i) => { const p = r.plus[y.nr]; return h('li', { class: sc.echipa === y.nr ? 'pe-scena' : '', style: `--b:${y.culoare};animation-delay:${0.5 + i * 0.12}s` }, h('p', {}, pavazaE(y), h('span', {}, y.nume)), h('b', {}, p.tot ? '+' + p.tot : '0'), h('em', {}, y.puncte)); }))));
      lumineaza(e.culoare, 0.32);
      l.forEach((y, i) => { if (r.plus[y.nr].tot) setTimeout(() => { if (v && v.faza === 'dezvaluire') SUNET.punct(i); }, 600 + i * 120); });
    }
    return {
      el,
      dupa() { if (deUnde.length === m.carti.length) locuri.forEach((l, i) => { l.style.animation = 'none'; aluneca(l.firstElementChild, deUnde[i]); }); },
      cadru() {
        const t = trecut();
        if (doi) return;
        while (cazute < votat.length && t * iute() > 500 + cazute * cade) { const x = votat[cazute++]; locuri[x.la].querySelector('.scuturi').appendChild(h('span', { class: 'cade' }, pavazaE(echipa(x.e)))); SUNET.vot(); }
        while (pas < r.ordine.length && t >= r.cand[pas]) urmatoarea();
        if (t >= r.poveste) { doi = true; povestea(); }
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
    return { el: h('section', { class: 'faza clasament' }, h('h2', {}, 'După ' + TURE[v0.tura]), lumanari(v0), h('p', { class: 'sfat' }, v0.tura === v0.ture ? 'Acum aflăm cine a luat titlurile serii.' : v0.tura === 1 ? 'În tura a doua, regele își face de cap: fiecare scenă primește o poruncă ciudată.' : 'În ultima tură, regele dă porunci noi. Încă poate câștiga oricine!')) };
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

  // Încheierea: echipa câștigătoare pe scenă, titlurile serii și toate vitraliile.
  final(v0) {
    const l = inOrdine(v0.echipe), e = l[0], t = v0.titluri || {}, intai = l.filter(x => laEgal(x, e));
    const [spune, nume] = !e.puncte ? ['Fără puncte de data aceasta', 'Mai jucăm?'] : intai.length > 1 ? ['Egalitate! Au câștigat', lista(intai.map(x => x.nume))]
      : [l[1] && l[1].puncte === e.puncte ? 'La puncte egale, au găsit mai multe cărți' : e.breasla === null ? 'A câștigat' : 'Au câștigat', e.nume];
    // stemele învingătorilor, iar sub ele oamenii din echipă
    const sus = e.puncte ? intai : [], raze = desenat(`<svg class="raze" viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5})" d="M-3.200 -50H3.200L0 0Z"/>`).join('')}</svg>`);
    const slava = h('div', { class: 'slava n' + Math.min(3, sus.length) }, sus.length ? raze : null, h('div', { class: 'steme' }, sus.slice(0, 3).map(x => pavazaE(x))),
      sus.length === 1 && e.breasla !== null ? h('div', { class: 'ei' }, e.membri.slice(0, 8).map(id => h('span', {}, token(id), h('b', {}, numele(id))))) : null);
    lumineaza(e.culoare, 0.5);
    setTimeout(() => { if (v && v.faza === 'final') SUNET.fanfara(); }, 900);
    const titlu = (s, nume, cine, dece) => h('li', {}, semn(s), h('div', {}, h('h3', {}, nume), h('p', { class: 'cine' }, cine), h('p', {}, dece)));
    const titluri = [
      t.cuvant && titlu('cuvant', 'Cuvântul serii', `„${t.cuvant.cuvant}”`, `${numele(t.cuvant.cine[0])}: au ghicit ${t.cuvant.gasit} din ${t.cuvant.total}`),
      t.mima && titlu('mima', 'Mima serii', lista(t.mima.cine.map(numele)), `„${CARTE[t.mima.carte].titlu}”${t.mima.aplauze ? ', ' + cuDe(t.mima.aplauze, 'aplauză', 'aplauze') : ''}`),
      t.ochi && titlu('ochi', 'Ochiul ager', lista(t.ochi.cine.map(numele)), `a găsit ${cuDe(t.ochi.gasite, 'carte', 'cărți')} din ${t.ochi.din}`),
      t.vulpe && titlu('momeala', 'Vulpea serii', echipa(t.vulpe.echipa).nume, `${e.breasla === null ? 'a păcălit ' + cuDe(t.vulpe.cate, 'om', 'oameni') : 'au păcălit ' + cuDe(t.vulpe.cate, 'echipă', 'echipe')} cu „${CARTE[t.vulpe.carte].titlu}”`),
    ].filter(Boolean);
    const scene = (v0.scene || []).slice(-14);
    return {
      el: h('section', { class: 'faza final' }, slava,
        h('div', { class: 'biruitori' }, h('p', {}, spune), h('h2', { class: intai.length > 1 ? 'mai-multi' : '', style: `--n:${intai.length > 1 ? 14 : Math.max(7, nume.length)}` }, nume), h('ol', {}, l.slice(0, 7).map(x => h('li', { style: '--b:' + x.culoare }, pavazaE(x), h('span', {}, x.nume), h('b', {}, x.puncte))))),
        h('ul', { class: 'titluri' }, titluri.map((x, i) => { x.style.animationDelay = 2 + i * 0.8 + 's'; return x; })),
        h('div', { class: 'galerie n' + scene.length }, h('p', {}, 'Vitraliile serii, câte unul de fiecare scenă'), scene.map((s, i) => h('figure', { style: `--b:${echipa(s.echipa).culoare};animation-delay:${4.6 + i * 0.12}s` }, SCENA.vitraliu(s.culoare), h('figcaption', {}, s.cuvant)))),
        h('div', { class: 'iar' }, h('button', { type: 'button', class: 'mare', onclick: () => comanda('nou') }, 'Jucăm iar'))),
    };
  },
};
const ANIMALE_DE_PROBA = ANIMALE.slice(0, 12).map(a => ({ nume: '', animal: a.id }));

// Ce s-a întâmplat la vot, pe scurt, și ce puncte aduce.
function verdict(r, e, solo) {
  const celelalte = r.raspunsuri.every(x => x.la !== null) ? (solo ? 'Ceilalți' : 'Celelalte echipe') : 'Cei care au votat';
  if (r.cum === 'gol') return ['N-a votat nimeni', 'Nimeni nu ia puncte.'];
  if (r.cum === 'unele') return [solo ? `${r.gasit === 1 ? 'A ghicit unul' : 'Au ghicit ' + r.gasit} din ${r.total}!` : `${r.gasit === 1 ? 'A ghicit o echipă' : `Au ghicit ${r.gasit} echipe`} din ${r.total}!`, `Câte 3 puncte pentru cine a ghicit și 3 pentru\u00a0${laEi(e)}.`];
  return [r.cum === 'toate' ? (solo ? 'Au ghicit toți: prea ușor!' : 'Au ghicit toate: prea ușor!') : `N-a ghicit ${solo ? 'nimeni' : 'nicio echipă'}: prea greu!`, `${e.nume} nu ${solo ? 'ia' : 'iau'} nimic. ${celelalte} iau câte 2 puncte.`];
}
// Câte o luminiță de fiecare om din echipă; se aprinde când și-a făcut treaba.
function boabele(li, x, vechi) {
  const loc = li.querySelector('.boabe');
  if (loc.children.length !== x.din) pune(loc, Array.from({ length: x.din }, () => h('i')));
  Array.from(loc.children).forEach((b, k) => { if (k < x.cati && !b.classList.contains('da') && vechi) SUNET.lampa(); b.classList.toggle('da', k < x.cati); });
  li.classList.toggle('gata', x.cati >= x.din);
}

// Scena: se aprinde vitraliul, se aude sunetul, apare cuvântul; apoi 3, 2, 1 și omul mimează pe viu, în fața tuturor.
// Pe ecran nu mimează nimeni: rămân indiciile, iar o mână arată spre locul din fața ecranului.
function scenaVie(v0) {
  const sc = v0.scena, e = v0.echipe[sc.echipa], inMima = v0.faza === 'mima', multi = sc.mima.length > 1;
  const lum = reflector(), ceas = lumanare(), numar = h('div', { class: 'numar' }), cine = h('b', {}, lista(sc.mima.map(numele)));
  const boti = sc.mima.every(id => omul(id).bot), lipsa = !boti && sc.mima.every(id => !omul(id).aici);
  const jos = h('div', { class: 'in-fata' + (multi ? ' multi' : '') + (boti ? ' proba' : '') + (inMima ? ' da' : '') }, SCENA.mana(), h('div', {},
    h('h3', {}, inMima ? [multi ? 'Mimează împreună ' : 'Mimează ', cine] : [cine, multi ? ' vin în față!' : ' vine în față!']),
    h('p', {}, !inMima ? 'Mima e pe viu, aici, nu pe ecran.' : boti ? ['De probă. Un om ar face așa: ', sc.proba, '.'] : lipsa ? (singuri() ? 'Dacă a plecat, runda merge mai departe fără mimă.' : 'Dacă a plecat, mimează altcineva din echipă: toți știu cartea.') : 'Priviți în față, nu la ecran!')));
  const dela = t => h('p', { class: 'placa' }, semn(t), h('b', {}, sc.dat[t].de ? numele(sc.dat[t].de) : 'jocul'));
  const { culoare, cuvant, sunet } = sc.dat;
  const fereastra = SCENA.vitraliu(null), LOC = {
    culoare: h('div', { class: 'loc-geam' }, fereastra, h('div', { class: 'sub' }, h('em', {}, NUME_CULORI[culoare.v]), dela('culoare'))),
    sunet: sunet ? h('div', { class: 'loc-sunet' }, medalion(sunet.v), dela('sunet')) : null,
    cuvant: h('div', { class: 'loc-cuvant' }, h('h2', { style: `--n:${Math.max(6, cuvant.v.length)}` }, cuvant.v), dela('cuvant')),
  };
  const el = h('section', { class: 'faza scena-vie' + (inMima ? ' in-mima' : '') }, lum.el, LOC.culoare, h('div', { class: 'spuse' }, LOC.cuvant, LOC.sunet),
    h('div', { class: 'sus' }, h('span', { class: 'placa mare-placa' }, pavazaE(e), 'Indiciile de la', h('b', {}, laEi(e))), panglica(sc.toana)), jos, inMima ? ceas.el : null, numar);
  const arata = (t, acumApare) => {
    LOC[t].classList.add('da');
    if (acumApare) LOC[t].classList.add('nou');
    if (t === 'culoare') { SCENA.aprinde(fereastra, culoare.v); lum.pune(culoare.v); }
    if (acumApare) ({ culoare: () => SUNET.gong(), sunet: () => SUNET.scena(SUNETE[sunet.v].id), cuvant: () => SUNET.cuvant() })[t]();
  };
  const deAratat = Object.keys(sc.apar).map(t => [sc.apar[t], t]).sort((a, b) => a[0] - b[0]);
  if (inMima) while (deAratat.length) arata(deAratat.shift()[1], false);
  lumineaza('#17121c', 0);
  let anunt = null, urmeaza = false;
  return {
    el,
    sunet(n) { SUNET.scena(SUNETE[n].id); const m = el.querySelector('.medalion'); if (m) { m.classList.remove('bate'); void m.offsetWidth; m.classList.add('bate'); } },
    cadru() {
      if (!inMima) {
        while (deAratat.length && trecut() >= deAratat[0][0]) arata(deAratat.shift()[1], true);
        if (!deAratat.length && !urmeaza && ramas() * iute() < 2300) { urmeaza = true; jos.classList.add('da'); SUNET.toba(5); }
        return;
      }
      ceas.cadru();
      const ms = trecut() - sc.start;
      if (ms < 0) {
        const n = Math.ceil(-ms * iute() / 1000);
        if (n !== anunt) { anunt = n; numar.className = 'numar'; void numar.offsetWidth; numar.className = 'numar da' + (n > 3 ? ' vorba' : ''); pune(numar, n > 3 ? 'Atenție…' : n); SUNET.numara(true); }
        return;
      }
      if (anunt !== 0) { // începe
        anunt = 0;
        numar.className = 'numar';
        pune(numar);
        el.classList.add('inceput');
        if (ms < 1500) { SUNET.numara(false); SUNET.gong(); }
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
function randCarti(carti, clasa) {
  const n = carti.length, max = clasa === 'mic' ? 16.2 : 17, lat = Math.min(max, (95 - (n - 1) * 1.8) / n);
  return h('div', { class: 'rand-carti ' + (clasa || ''), style: `--l:${lat.toFixed(2)}rem` }, carti.map((id, i) => h('div', { class: 'loc', style: `animation-delay:${i * 0.09}s` }, carte(id, LITERE[i]))));
}
function spate() { // dosul cărților: o rozetă de catedrală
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
    h('div', { class: 'grup' }, h('span', {}, 'Ca să probezi'), h('button', { type: 'button', class: 'proba', title: 'Adaugă 15 jucători care joacă singuri și deschide un telefon lângă ecran', onclick: probaRapida }, 'Probă rapidă'), h('button', { type: 'button', onclick: () => comanda('boti', { cati: 4 }) }, '+4 jucători'), h('button', { type: 'button', class: 'fara', onclick: () => comanda('faraboti') }, 'fără ei'), h('button', { type: 'button', onclick: telefonDeProba }, 'un telefon')),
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
  const lipsa = 16 - Math.max(1, v.jucatori.length);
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
