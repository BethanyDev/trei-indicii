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

let secunda = null;
function bucla() {
  const t = performance.now();
  mutaAura();
  if (f && f.cadru) f.cadru(t);
  if (v && v.pana && !v.pauza) { // ultimele secunde se aud, la vot și la pregătire
    const s = Math.ceil(ramas() / 1000);
    if (s !== secunda && s <= 5 && s > 0 && (v.faza === 'vot' || v.faza === 'momeala' || v.faza === 'pregatire')) SUNET.tic();
    secunda = s;
  }
  requestAnimationFrame(bucla);
}

// Lumina din sală, în culoarea ferestrei.
const aura = { c: [122, 85, 173], spre: [122, 85, 173], o: 0.3, oSpre: 0.3 };
function lumineaza(culoare, o) { aura.spre = VITRALIU.dinHex(culoare); aura.oSpre = o === undefined ? 0.36 : o; }
function mutaAura() {
  const d = aura.spre.reduce((s, x, i) => s + Math.abs(x - aura.c[i]), 0) + Math.abs(aura.oSpre - aura.o) * 100;
  if (d < 0.8 && aura.gata) return;
  aura.gata = d < 0.8;
  aura.c = VITRALIU.amestec(aura.c, aura.spre, 0.045);
  aura.o += (aura.oSpre - aura.o) * 0.045;
  document.body.style.setProperty('--aura', VITRALIU.css(aura.c, aura.o));
}

// ——— starea nouă ———
const MUZICA = { tabara: 0.5, reguli: 0.32, pregatire: 0.42, momeala: 0.26, vot: 0.26, clasament: 0.4, chemare: 0.32 };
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
const NUME_CULOARE = c => c[0].toLocaleUpperCase('ro') + c.slice(1);
const mostre = culori => h('span', { class: 'mostre' }, culori.map(c => h('i', { style: 'background:' + CULORI[c] })), culori.map(NUME_CULOARE).join(' și '));

// Fereastra scenei trece vie dintr-o fază în alta: aceeași marionetă, același geam.
let vie = null;
function fereastraVie(m, nr) {
  const cheie = [v.tura, v.pas, m.casa, m.cuvant, m.echipa].join();
  if (vie && vie.cheie === cheie) return vie;
  const canvas = h('canvas', { class: 'geam' });
  const cuv = h('div', { class: 'cuvant-geam' }, m.cuvant);
  const el = h('div', { class: 'vitraliu' }, canvas, cuv);
  const g = new VITRALIU.Fereastra(canvas, {});
  const hexuri = m.culori.map(c => CULORI[c]);
  g.lumina(m.toana && m.toana.schimba ? [hexuri[0]] : hexuri, true);
  vie = { cheie, el, g, m, hexuri, nr, viu: m.mime.filter(x => x.viu).map(x => x.de) };
  vie.cadru = t => {
    if (m.toana && m.toana.schimba) { const k = Math.floor((performance.now() - (vie.aprinsa || 0)) / 6500) % 2; if (vie.k !== k) { vie.k = k; g.lumina([hexuri[k]]); lumineaza(hexuri[k]); } }
    g.cadru(t);
  };
  return vie;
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
const literaMare = c => { const m = { 1: 11, 2: 11, 3: 11, 4: 11, 5: 11 }; return m[c.length] || Math.min(11, 88 / c.length); };

// ——— fazele ———
const FAZE = {
  // Tabăra: codul QR, breslele și reglajele gazdei.
  tabara(v0) {
    lumineaza('#7a55ad', 0.34);
    vie = null;
    const n = v0.bresle, geamuri = [], coloane = [];
    const numar = h('p', { class: 'cati' });
    const DEMO = ['danseaza', 'pescuieste', 'striga', 'paseste', 'seamana', 'mandru'];
    const forma = n ? { w: 100, h: 142, sus: 58, varf: 4, marg: 2, rama: 7 } : { w: 320, h: 150, sus: 74, varf: 6, marg: 3, rama: 10 };
    for (let b = 0; b < (n || 1); b++) {
      const canvas = h('canvas', {}), nume = h('div', { class: 'oameni' });
      const g = new VITRALIU.Fereastra(canvas, forma);
      g.lumina([n ? BRESLE[b].culoare : '#f5c842'], true);
      geamuri.push({ g, nume, cheie: '' });
      coloane.push(h('div', { class: 'breasla', style: `--b:${n ? BRESLE[b].culoare : '#a97a10'}` }, h('div', { class: 'geam-breasla' }, canvas), n ? h('h3', {}, stema(b), BRESLE[b].nume) : null, nume));
    }
    const stiuti = new Set(); // cine era deja la breasla aceasta: numele lui nu mai intră în scenă
    const actualizeaza = nou => {
      const js = nou.jucatori;
      geamuri.forEach((x, b) => {
        const ai = n ? js.filter(p => p.breasla === b) : js;
        const cu = ai.filter(p => p.salut);
        const k = cu.map(p => p.id + p.salut.length + p.salut.slice(0, 40)).join();
        if (k !== x.cheie || !x.pornit) {
          x.cheie = k;
          x.pornit = true;
          const mime = cu.length ? cu.slice(-(n ? 4 : 6)).map(p => ({ clip: p.salut })) : [{ mima: DEMO[b] }];
          x.g.joaca(mime, null, n ? { x: 50, jos: 137, scala: 0.72, lat: 76 } : { x: 160, jos: 143, scala: 0.95, lat: 270 });
        }
        const nume = JSON.stringify(ai.map(p => [p.id, p.aici]));
        if (nume === x.cine) return;
        x.cine = nume;
        pune(x.nume, ai.map(p => h('button', { type: 'button', class: 'nume' + (p.bot ? ' bot' : '') + (p.aici ? '' : ' lipsa') + (stiuti.has(p.id + b) ? '' : ' nou'), title: 'Apasă de două ori ca să scoți din joc', style: n && p.nume.length > (n > 5 ? 7 : 9) ? `font-size:${((n > 4 ? 1.35 : 1.6) * (n > 5 ? 7.4 : 9.5) / p.nume.length).toFixed(2)}rem` : null, onclick: e => scoate(e.currentTarget, p) }, h('span', { class: 'emo' }, desenAnimal(p.animal)), h('span', {}, p.nume))));
        for (const p of ai) stiuti.add(p.id + b);
      });
      const oameni = js.length, boti = js.filter(p => p.bot).length;
      const minute = 3 + nou.ture * (2 + (n || Math.max(3, oameni)) * 2);
      pune(numar, oameni < 3 ? (oameni ? `${cuDe(oameni, 'om e', 'oameni sunt')} în tabără. Jocul merge de la trei în sus.` : 'Tabăra e deschisă. Intrați!')
        : `${cuDe(oameni, 'om', 'oameni')}${boti ? ` (${boti === oameni ? 'toți' : boti} de probă)` : ''} · ${n ? cuDe(n, 'breaslă', 'bresle') : 'fiecare pentru sine'} · cam ${cuDe(Math.round(minute), 'minut', 'minute')}`);
      actualizeazaReglajele(nou);
    };
    return {
      el: h('section', { class: 'faza tabara' },
        h('div', { class: 'intrare' },
          h('h1', {}, 'Trei indicii'),
          h('p', { class: 'sub-titlu' }, 'un cuvânt, o culoare și o mimă'),
          h('div', { class: 'qr' }, h('img', { src: info.qr, alt: 'Codul QR pentru telefoane' })),
          h('p', { class: 'scaneaza' }, 'Scanați codul cu telefonul'),
          h('p', { class: 'adresa' }, info.cod ? ['ori deschideți ', h('b', {}, info.adresa), ' și scrieți ', h('b', { class: 'cod' }, info.cod)] : ['ori deschideți ', h('b', {}, info.adresa)])),
        h('div', { class: 'dreapta n' + n }, numar, h('div', { class: 'bresle' }, coloane)),
        reglaje()),
      schimba: actualizeaza,
      cadru(t) { this.sar = !this.sar; if (this.sar) for (const x of geamuri) x.g.cadru(t); },
    };
  },

  // Regulile: cinci pași, cu bucăți adevărate din joc.
  reguli() {
    lumineaza('#f5c842', 0.26);
    const solo = singuri(), doua = v.echipe.length === 3;
    const text = [
      solo ? 'Fiecare are pe telefon șase cărți cu imagini ciudate.' : 'Fiecare breaslă are pe telefon șase cărți cu imagini ciudate.',
      (solo ? 'Cineva' : 'O breaslă') + ' alege una, în secret, și o arată prin trei indicii: un cuvânt, o culoare și o mimă.',
      (solo ? 'Ceilalți' : 'Celelalte bresle') + (doua ? ' pun câte două momeli: cărți de-ale lor care se potrivesc și ele.' : ' pun câte o momeală: o carte de-a lor care se potrivește și ea.'),
      'Cărțile apar amestecate. Fiecare votează pe telefon cartea pe care o crede adevărată.',
      'Fiecare vot e un punct: ' + (solo ? 'al tău, dacă ai găsit cartea, ori al celui care te-a păcălit. Cine e pe scenă câștigă cel mai mult când cam jumătate îi găsesc cartea.' : 'al breslei tale, dacă ai găsit cartea, ori al celei care te-a păcălit. Breasla de pe scenă câștigă cel mai mult când o găsesc cam jumătate.'),
    ];
    const ales = ['camila', 'tufis', 'peste', 'scara', 'leu', 'porc', 'copaci'];
    let geam = null;
    const desene = [
      () => h('div', { class: 'evantai' }, ales.slice(0, 6).map((id, i) => h('div', { style: `--i:${i - 2.5};animation-delay:${i * 0.13}s` }, carte(id)))),
      () => {
        const canvas = h('canvas', { class: 'geam' });
        geam = new VITRALIU.Fereastra(canvas, {});
        geam.lumina([CULORI.albastru], true);
        geam.stinge(true);
        geam.aprinde();
        geam.joaca([{ mima: 'cauta' }], null, { t0: performance.now() + 700 });
        lumineaza(CULORI.albastru, 0.4);
        return h('div', { class: 'vitraliu' }, canvas, h('div', { class: 'cuvant-geam', style: 'font-size:6rem' }, 'Răbdare'));
      },
      () => h('div', { class: 'momeli' }, h('div', { class: 'spate' }, spate(), h('p', {}, 'cartea adevărată')), [['peste', 1], ['corbi', 2], ['valuri', 3]].map(([id, b], i) => h('div', { class: 'vine', style: `animation-delay:${0.7 + i * 0.5}s` }, carte(id), h('p', {}, solo ? 'momeală' : ['momeala: ', BRESLE[b].nume])))),
      () => h('div', { class: 'momeli' }, ['corbi', 'peste', 'camila', 'valuri'].map((id, k) => h('div', {}, carte(id, LITERE[k]), h('div', { class: 'jetoane' }, [[0, 7], [1, 4, 9], [2, 5, 8], [3, 6]][k].map(i => h('span', { class: 'cade', style: `animation-delay:${0.8 + i * 0.28}s` }, om(ANIMALE_DE_PROBA[i], BRESLE[i % 4].culoare))))))),
      () => balanta(ANIMALE_DE_PROBA.slice(0, 5).map((p, i) => [p, BRESLE[i % 4].culoare]), ANIMALE_DE_PROBA.slice(5, 10).map((p, i) => [p, BRESLE[(i + 1) % 4].culoare]), 'au găsit cartea', 'n-au găsit-o').el,
    ];
    const cadru = h('div', { class: 'desen' }), vorbe = h('p', { class: 'vorbe' }), nr = h('b', { class: 'roman' });
    let pas = -1;
    return {
      el: h('section', { class: 'faza reguli' }, cadru, h('div', { class: 'jos' }, nr, vorbe), h('div', { class: 'puncte-pasi' }, text.map(() => h('i')))),
      cadru(t) {
        const tot = v.pana - v.la, k = Math.max(0, Math.min(4, Math.floor(trecut() / tot * 5)));
        if (k !== pas) {
          pas = k;
          geam = null;
          lumineaza('#f5c842', 0.26);
          pune(cadru, desene[k]());
          pune(nr, ['I', 'II', 'III', 'IV', 'V'][k]);
          pune(vorbe, text[k]);
          [vorbe, cadru].forEach(x => { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; });
          this.el.querySelectorAll('.puncte-pasi i').forEach((x, i) => x.classList.toggle('da', i <= k));
          SUNET.clopotel();
        }
        if (geam) geam.cadru(t);
      },
    };
  },

  // Pregătirea: patru lămpi de fiecare breaslă și lumânarea.
  pregatire(v0) {
    lumineaza('#f0842c', 0.26);
    vie = null;
    const lum = lumanare('inalta'), solo = singuri();
    const LAMPI = ['cartea', 'cuvântul', 'culoarea', 'mima'];
    const steaguri = v0.pregatire.map(p => {
      const e = v0.echipe[p.nr];
      return h('div', { class: 'steag', style: '--b:' + e.culoare }, pavazaE(e), h('h3', {}, e.nume), h('div', { class: 'lampi' }, LAMPI.map(t => h('span', {}, h('i'), t))), p.toana ? h('p', { class: 'toana' }, p.toana.t) : null);
    });
    const SFATURI = [
      'Aproape, dar nu perfect: câștigați cel mai mult când vă găsesc cam jumătate.',
      'Cuvântul nu spune ce se vede. Spune la ce te duce cu gândul.',
      solo ? 'Nu-i lăsa pe ceilalți să-ți vadă telefonul.' : 'Vorbiți în șoaptă: celelalte bresle trag cu urechea.',
      'Marioneta se mișcă și cu două degete deodată.',
      'Ce nu apucați face jocul în locul vostru.',
    ];
    const sfat = h('p', { class: 'sfat' });
    let cat = -1;
    SUNET.clopotel();
    return {
      el: h('section', { class: 'faza pregatire' + (v0.tura > 1 ? ' cu-toane' : '') },
        h('header', {}, h('h2', {}, v0.tura > 1 ? 'Tura a doua, cu toanele regelui' : solo ? 'Fiecare își pregătește scena' : 'Breslele se pregătesc'),
          h('p', {}, v0.tura > 1 ? 'Toate punctele sunt duble, iar regele are câte o toană pentru fiecare.' : solo ? 'O carte, un cuvânt, o culoare și o mimă, pe telefon.' : 'Fiecare are un rol, pe telefon: Căpitanul, Cronicarul, Zugravul ori Păpușarul.')),
        h('div', { class: 'steaguri n' + steaguri.length }, steaguri), lum.el, v0.tura > 1 ? null : sfat),
      schimba(nou, vechi) {
        nou.pregatire.forEach((p, i) => p.gata.forEach((da, k) => {
          const x = steaguri[i].querySelectorAll('.lampi span')[k];
          if (da && !x.classList.contains('gata') && vechi) SUNET.lampa();
          x.classList.toggle('gata', da);
        }));
      },
      cadru() {
        lum.cadru();
        const k = Math.floor(trecut() / 9000) % SFATURI.length;
        if (k !== cat) { cat = k; pune(sfat, SFATURI[k]); sfat.style.animation = 'none'; void sfat.offsetWidth; sfat.style.animation = ''; }
      },
    };
  },

  // Scena: întâi cine urcă, apoi se aprinde lumina, apare cuvântul și intră marioneta.
  scena(v0) {
    const m = v0.masa, e = m.casa ? null : v0.echipe[m.echipa];
    const x = fereastraVie(m);
    const lum = x.viu.length ? lumanare() : null;
    const cineFace = (t, eticheta) => (e && m.sarcini && e.breasla !== null ? h('span', {}, h('i', {}, eticheta), ' ', lista(m.sarcini[t].map(numele))) : null);
    const anunt = h('div', { class: 'anunt', style: '--b:' + (e ? e.culoare : '#a97a10') },
      m.casa ? [h('p', { class: 'mic' }, 'Încălzire, fără puncte'), h('h2', {}, 'Joacă toată lumea'), h('p', { class: 'roluri' }, 'Indiciile le dă jocul. Priviți bine, apoi ghiciți la ce carte se gândește.')]
        : [pavazaE(e, 'uriasa'), h('p', { class: 'mic' }, 'Urcă pe scenă'), h('h2', {}, e.nume), h('p', { class: 'roluri' }, cineFace('carte', 'cartea'), cineFace('cuvant', 'cuvântul'), cineFace('culoare', 'culoarea'), cineFace('mima', 'mima'))],
      panglica(m.toana));
    const cineViu = lista(x.viu.map(numele)) + '!', cuPapusa = m.mime.length > x.viu.length; // unul pe viu, altul cu marioneta
    const viu = x.viu.length ? h('div', { class: 'viu' + (cuPapusa ? ' sub-cuvant' : '') }, h('p', {}, 'Ochii la'), h('h2', { style: `font-size:${Math.min(cuPapusa ? 3.8 : 6, 64 / cineViu.length).toFixed(2)}rem` }, cineViu), h('p', {}, x.viu.length > 1 ? 'Mimează împreună, lângă ecran, fără sunete.' : 'Mimează lângă ecran, fără sunete.'), lum.el) : null;
    const el = h('section', { class: 'faza scena' }, h('div', { class: 'loc-vitraliu' }, x.el), viu, h('div', { class: 'panglica-jos' }, panglica(m.toana)), anunt);
    x.el.style.transform = 'none';
    pune(x.el.querySelector('.cuvant-geam'), m.cuvant.split('').map((c, i) => h('span', { style: `animation-delay:${0.5 + i * 0.05}s` }, c)));
    x.el.querySelector('.cuvant-geam').style.fontSize = Math.min(9.6, 62 / Math.max(5, m.cuvant.length)) + 'em';
    x.g.stinge(true);
    lumineaza('#17121c', 0);
    let pas = 0;
    SUNET.toba(9);
    return {
      el,
      cadru(t) {
        const ANUNT = 4500 / (info.viteza || 1);
        if (pas === 0 && trecut() > ANUNT) {
          pas = 1;
          el.classList.add('aprinsa');
          x.aprinsa = performance.now();
          x.g.aprinde();
          x.g.joaca(m.mime, m.toana, { t0: performance.now() + (trecut() < ANUNT + 1500 ? 1500 : -4000) });
          lumineaza(x.hexuri[0]);
          SUNET.gong();
          setTimeout(() => SUNET.cuvant(), 650);
        }
        x.cadru(t);
        if (lum) lum.cadru();
      },
    };
  },

  // Momeala: fereastra rămâne, iar scuturile breslelor se aprind pe rând.
  momeala(v0) {
    const m = v0.masa, x = fereastraVie(m), de = x.el.getBoundingClientRect(), lum = lumanare();
    asigura(x, m);
    const doua = v0.echipe.length === 3, solo = singuri();
    const cine = m.gata.map(g => { const e = v0.echipe[g.nr]; return h('li', { style: '--b:' + e.culoare }, pavazaE(e), h('span', {}, e.nume), h('i')); });
    return {
      el: h('section', { class: 'faza momeala' }, h('div', { class: 'loc-vitraliu' }, x.el),
        h('aside', {}, h('h2', {}, doua ? 'Se pun momelile' : 'Se pune momeala'), h('p', {}, solo ? `Fiecare alege pe telefon ${doua ? 'două cărți care se potrivesc' : 'o carte care se potrivește'} cu indiciile.` : `Fiecare breaslă alege pe telefon ${doua ? 'două cărți care se potrivesc' : 'o carte care se potrivește'} cu indiciile.`), h('ul', {}, cine), lum.el),
        h('div', { class: 'panglica-jos' }, panglica(m.toana))),
      dupa() { aluneca(x.el, de); },
      schimba(nou, vechi) { nou.masa.gata.forEach((g, i) => { if (g.gata && !cine[i].classList.contains('gata') && vechi) SUNET.lampa(); cine[i].classList.toggle('gata', g.gata); }); },
      cadru(t) { x.cadru(t); lum.cadru(); },
    };
  },

  // Votul: indiciile sus, cărțile mari, iar jos se aprinde fiecare om care a votat.
  vot(v0) {
    const m = v0.masa, x = fereastraVie(m), de = x.el.getBoundingClientRect(), lum = lumanare();
    asigura(x, m);
    x.g.actori.forEach((a, i, l) => { a.spre = 160 + (i - (l.length - 1) / 2) * 84; });
    const cate = h('p', { class: 'cati' }), jos = h('div', { class: 'votanti' });
    const oameni = {};
    SUNET.clopotel();
    return {
      el: h('section', { class: 'faza vot' }, h('div', { class: 'loc-vitraliu' }, x.el),
        h('div', { class: 'indicii' }, h('h2', { style: `font-size:${literaMare(m.cuvant) * 0.72}rem` }, m.cuvant), h('p', {}, mostre(m.culori)), panglica(m.toana)),
        h('aside', {}, lum.el, h('div', {}, h('h3', {}, 'Care e cartea adevărată?'), cate)),
        randCarti(m.carti), jos),
      dupa() { aluneca(x.el, de); },
      schimba(nou, vechi) {
        const au = new Set(nou.masa.auVotat);
        for (const id of nou.masa.votanti) if (!oameni[id]) { oameni[id] = token(id); jos.appendChild(oameni[id]); }
        for (const id of Object.keys(oameni)) { if (au.has(id) && !oameni[id].classList.contains('da') && vechi) SUNET.vot(); oameni[id].classList.toggle('da', au.has(id)); }
        pune(cate, `Au votat ${nou.masa.auVotat.length} din ${nou.masa.votanti.length}.`);
      },
      cadru(t) { x.cadru(t); lum.cadru(); },
    };
  },

  // Balanța: întâi cine pe cine a păcălit, apoi povestea, talerele și punctele.
  balanta(v0) {
    const m = v0.masa, r = v0.rezultat, k = CARTE[m.carti[r.real]], x = fereastraVie(m), hexul = x.hexuri[0];
    const ordine = m.carti.map((_, i) => i).filter(i => i !== r.real).concat(r.real);
    const pasMs = 2300 / (info.viteza || 1), lung = m.carti.length;
    const act = h('div', { class: 'act' }), deUnde = [...app.querySelectorAll('.vot .rand-carti .carte')].map(c => c.getBoundingClientRect());
    const el = h('section', { class: 'faza balanta' }, act, h('div', { class: 'palme' }));
    const rand = randCarti(m.carti, 'mic');
    const locuri = [...rand.children];
    locuri.forEach((l, i) => l.appendChild(h('div', { class: 'verdict' }, h('p', {}), h('div', { class: 'jetoane' }))));
    pune(act, h('div', { class: 'antet' }, h('h2', {}, m.cuvant), mostre(m.culori)), rand);
    lumineaza(hexul, 0.2);
    let pas = -1, doi = false;
    function dezvaluie(n) { // a n-a carte din ordine își arată fața
      const i = ordine[n], l = locuri[i], real = i === r.real, alCui = m.ale[i];
      const voturi = r.voturi.filter(y => y.la === i);
      l.classList.add(real ? 'real' : 'fals');
      pune(l.querySelector('.verdict p'), real ? 'Cartea adevărată' : m.casa ? 'Momeală' : [h('i', {}, 'momeala: '), echipa(alCui).nume]);
      l.style.setProperty('--b', real ? hexul : m.casa ? '#6b5c78' : echipa(alCui).culoare);
      pune(l.querySelector('.jetoane'), voturi.map((y, j) => h('span', { class: 'cade', style: `animation-delay:${0.15 + j * 0.07}s` }, token(y.p, y.g > 1 ? 'dublu' : ''))));
      if (real) { rand.classList.add('gasita'); lumineaza(hexul, 0.5); SUNET.adevarata(); } else if (voturi.length) SUNET.momeala(); else SUNET.vot();
    }
    function povestea() {
      const g = r.voturi.filter(y => y.la === r.real), n = r.voturi.filter(y => y.la !== r.real);
      const jet = l => l.map(y => { const p = omul(y.p); return [p, p.echipa === null || p.echipa === undefined ? '#6b5c78' : echipa(p.echipa).culoare, y.g]; });
      const tal = balanta(jet(g), jet(n), 'au găsit-o', 'n-au găsit-o');
      const e = m.casa ? null : echipa(m.echipa), jum = r.total ? r.gasit / r.total : 0;
      const zis = m.casa ? 'Așa merge o rundă. De acum se pun și punctele.'
        : !r.total ? 'N-a votat nimeni.' : r.gasit === r.total ? 'Au găsit-o toți: prea ușor. Niciun punct pentru scenă.' : !r.gasit ? 'N-a găsit-o nimeni: prea greu. Niciun punct pentru scenă.'
          : Math.abs(jum - 0.5) <= 0.1 ? 'Aproape cumpănă dreaptă. Exact așa se joacă!' : jum > 0.75 ? 'Puțin prea clar.' : jum < 0.25 ? 'Puțin prea greu.' : 'Bine jucat!';
      const max = 9, l = v0.echipe.slice().sort((a, b) => b.puncte - a.puncte).slice(0, max);
      pune(act, h('div', { class: 'poveste' }, h('div', { class: 'carte-mare', style: '--b:' + hexul }, carte(k.id)),
        h('div', { class: 'text' }, h('h2', {}, k.titlu), h('p', {}, k.poveste), h('p', { class: 'loc' }, k.loc)),
        h('div', { class: 'talere' }, tal.el, h('p', { class: 'zis' }, zis)),
        m.casa ? null : h('ul', { class: 'puncte n' + l.length }, l.map((y, i) => { const p = r.plus[y.nr]; return h('li', { class: y === e ? 'pe-scena' : '', style: `--b:${y.culoare};animation-delay:${0.5 + i * 0.12}s` }, pavazaE(y), h('span', {}, y.nume), h('b', {}, p.tot ? '+' + p.tot : '0'), h('em', {}, y.puncte)); }))));
      lumineaza(hexul, 0.32);
      setTimeout(tal.inclina, 500);
      if (!m.casa) l.forEach((y, i) => { if (r.plus[y.nr].tot) setTimeout(() => { if (doi && v && v.faza === 'balanta') SUNET.punct(i); }, 600 + i * 120); });
    }
    return {
      el,
      dupa() { if (deUnde.length === lung) locuri.forEach((l, i) => { l.style.animation = 'none'; aluneca(l.firstElementChild, deUnde[i]); }); },
      cadru() {
        const t = trecut();
        if (!doi && t > (lung - 1) * pasMs + 5200 / (info.viteza || 1)) { doi = true; povestea(); return; }
        if (doi) return;
        const p = Math.min(lung - 1, Math.floor((t - 600) / pasMs));
        while (pas < p) dezvaluie(++pas);
      },
      aplauze(n) {
        const p = el.querySelector('.palme');
        for (let i = 0; i < Math.min(6, n); i++) { const s = h('span', { style: `left:${6 + Math.random() * 88}%;animation-duration:${1.6 + Math.random()}s` }, '👏'); p.appendChild(s); setTimeout(() => s.remove(), 2700); }
      },
    };
  },

  // Clasamentul: câte o lumânare de fiecare breaslă, cu atât mai înaltă cu cât are mai multe puncte.
  clasament(v0) {
    lumineaza('#f5c842', 0.3);
    SUNET.clopotel();
    return { el: h('section', { class: 'faza clasament' }, h('h2', {}, v0.tura < v0.ture ? 'După prima tură' : 'După ultima tură'), lumanari(v0), h('p', { class: 'sfat' }, v0.tura < v0.ture ? 'În tura a doua punctele sunt duble, așa că încă poate câștiga oricine.' : 'Acum aflăm cine a luat titlurile serii.')) };
  },

  // Chemarea: ultima breaslă cheamă un om de la alta, iar în locul lui pleacă cine se oferă.
  chemare(v0) {
    lumineaza('#d93a34', 0.26);
    const c = v0.chemare, a = v0.echipe[c.echipa], b = c.la === null || c.la === undefined ? null : v0.echipe[c.la], lum = lumanare();
    let mij;
    if (c.pas === 'alege') mij = [h('p', { class: 'vorba' }, h('b', {}, a.nume), ' sunt pe ultimul loc, așa că pot chema la ei pe cineva de la altă breaslă.'), h('p', {}, `Alege ${numele(c.cine)}, pe telefon. Ceilalți pot da idei.`)];
    else if (c.pas === 'oferta') mij = [h('div', { class: 'schimb' }, pavazaE(a, 'uriasa'), h('i', {}, '←'), token(c.chemat, 'urias')), h('p', { class: 'vorba' }, h('b', {}, numele(c.chemat)), ', te cheamă ', h('b', {}, a.nume), '!'), h('p', {}, `Cine de la ${laEi(a)} pleacă la schimb, la\u00a0${laEi(b)}? Cine vrea apasă pe telefon.`)];
    else if (c.pleaca) mij = [h('div', { class: 'schimb gata' }, token(c.chemat, 'urias'), h('i', {}, '⇄'), token(c.pleaca, 'urias')), h('p', { class: 'vorba' }, h('b', {}, numele(c.chemat)), ` joacă acum la\u00a0${laEi(a)}, iar `, h('b', {}, numele(c.pleaca)), ` la\u00a0${laEi(b)}.`), h('p', {}, 'Punctele rămân la bresle.')];
    else mij = [h('p', { class: 'vorba' }, 'Rămâne fiecare în breasla sa.'), h('p', {}, 'De data aceasta nu s-a făcut niciun schimb.')];
    if (c.pas === 'oferta' || c.pleaca) SUNET.fanfara(); else SUNET.clopotel();
    return { el: h('section', { class: 'faza chemare' }, h('h2', {}, 'Chemarea'), c.pas === 'oferta' || c.pleaca ? null : pavazaE(a, 'uriasa'), h('div', { class: 'mijloc' }, mij), c.pas === 'gata' ? null : lum.el), cadru() { if (c.pas !== 'gata') lum.cadru(); } };
  },

  // Încheierea: breasla câștigătoare în lumină, titlurile serii și „joacă iar”.
  final(v0) {
    vie = null;
    const l = v0.echipe.slice().sort((a, b) => b.puncte - a.puncte), e = l[0], t = v0.titluri || {};
    const egal = l.filter(x => x.puncte === e.puncte).length > 1;
    lumineaza(e.culoare, 0.5);
    const canvas = h('canvas', { class: 'geam' }), g = new VITRALIU.Fereastra(canvas, {});
    g.lumina([e.culoare], true);
    g.stinge(true);
    setTimeout(() => { g.aprinde(); SUNET.fanfara(); }, 700);
    const mime = (v0.mime || []).filter(x => !x.viu);
    g.joaca(mime.length ? mime : [{ mima: 'danseaza' }], null, { x: 160, jos: 173, scala: 1, lat: 240, t0: performance.now() + 1700 });
    const titlu = (nume, cine, dece) => h('li', {}, h('h3', {}, nume), h('p', { class: 'cine' }, cine), h('p', {}, dece));
    const titluri = [
      t.ochi && titlu('Ochiul ager', numele(t.ochi.p), `a găsit ${cuDe(t.ochi.gasite, 'carte', 'cărți')} din ${t.ochi.din}`),
      t.vulpe && titlu('Vulpea serii', numele(t.vulpe.p), `cu momeala „${CARTE[t.vulpe.carte].titlu}”: ${cuDe(t.vulpe.cati, 'vot', 'voturi')}`),
      t.marioneta && titlu('Marioneta serii', lista(t.marioneta.p.map(numele)), `${cuDe(t.marioneta.aplauze, 'aplauză', 'aplauze')} de pe telefoane`),
      t.cumpana && titlu('Cumpăna dreaptă', echipa(t.cumpana.echipa).nume, `cu „${t.cumpana.cuvant}”: ${cuDe(t.cumpana.gasit, 'vot bun', 'voturi bune')} din ${t.cumpana.total}`),
    ].filter(Boolean);
    return {
      el: h('section', { class: 'faza final' }, h('div', { class: 'loc-vitraliu' }, h('div', { class: 'vitraliu' }, canvas, h('div', { class: 'biruitori' }, h('p', {}, egal ? 'Egalitate la puncte. Au găsit mai des cartea' : e.breasla === null ? 'A câștigat' : 'Au câștigat'), h('h2', {}, e.nume)))),
        h('ul', { class: 'titluri' }, titluri.map((x, i) => { x.style.animationDelay = 2.2 + i * 0.9 + 's'; return x; })),
        h('div', { class: 'jos' }, lumanari(v0), h('div', { class: 'iar' }, h('button', { type: 'button', class: 'mare', onclick: () => comanda('nou') }, 'Jucăm iar'), h('p', {}, 'Rămâneți în tabără; se amestecă doar cărțile.')))),
      cadru(t1) { g.cadru(t1); },
    };
  },
};
const ANIMALE_DE_PROBA = ANIMALE.slice(0, 12).map(a => ({ nume: '', animal: a.id }));

// Când pagina se încarcă în mijlocul rundei, fereastra trebuie aprinsă direct.
function asigura(x, m) {
  if (x.aprinsa) return;
  x.aprinsa = performance.now();
  pune(x.el.querySelector('.cuvant-geam'), m.cuvant);
  x.el.querySelector('.cuvant-geam').style.fontSize = Math.min(9.6, 62 / Math.max(5, m.cuvant.length)) + 'em';
  x.g.aprinde(true);
  x.g.joaca(m.mime, m.toana, { t0: performance.now() - 4000 });
  lumineaza(x.hexuri[0]);
}
function randCarti(carti, clasa) {
  const n = carti.length, max = clasa === 'mic' ? 16.2 : 17, lat = Math.min(max, (95 - (n - 1) * 1.8) / n);
  return h('div', { class: 'rand-carti ' + (clasa || ''), style: `--l:${lat.toFixed(2)}rem` }, carti.map((id, i) => h('div', { class: 'loc', style: `animation-delay:${i * 0.09}s` }, carte(id, LITERE[i]))));
}
function spate() {
  const r = Array.from({ length: 12 }, (_, i) => `<path d="M50 75L${(50 + 40 * Math.cos((i * 30 - 15) * Math.PI / 180)).toFixed(1)} ${(75 + 40 * Math.sin((i * 30 - 15) * Math.PI / 180)).toFixed(1)}A40 40 0 0 1 ${(50 + 40 * Math.cos((i * 30 + 15) * Math.PI / 180)).toFixed(1)} ${(75 + 40 * Math.sin((i * 30 + 15) * Math.PI / 180)).toFixed(1)}Z" fill="${['#2b57a5', '#a3262a', '#e9b93a', '#2f7d57'][i % 4]}"/>`).join('');
  return h('div', { class: 'carte' }, desenat(`<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice"><rect width="100" height="150" fill="#2a2036"/><g stroke="#17121c" stroke-width="2">${r}<circle cx="50" cy="75" r="16" fill="#f4eddd"/><path d="M50 61l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#e9b93a"/></g></svg>`));
}

// Balanța, cu câte un jeton de fiecare vot.
function balanta(da, nu, textDa, textNu) {
  const tot = l => l.reduce((s, x) => s + (x[2] || 1), 0), g = tot(da), n = tot(nu);
  const gr = g + n ? Math.max(-15, Math.min(15, (n - g) / (g + n) * 18)) : 0, y = 62 * Math.sin(gr * Math.PI / 180);
  const taler = (x, l) => {
    const pe = l.length > 12 ? 8 : l.length > 10 ? 6 : 5, d = { 8: 7.4, 6: 9.6, 5: 11.2 }[pe];
    return `<path d="M${x} 24L${x - 27} 66M${x} 24L${x + 27} 66" stroke="#e9b93a" stroke-width="1.200" fill="none"/>` +
      l.map((q, i) => { const r = Math.floor(i / pe), k = i % pe, c = Math.min(pe, l.length - r * pe), X = x + (k - (c - 1) / 2) * d, Y = 65 - d / 2 - r * (d - 0.4), R = (d / 2 - 0.2) * ((q[2] || 1) > 1 ? 1.18 : 1);
        return `<circle cx="${X}" cy="${Y}" r="${R}" fill="${q[1]}" stroke="#0d0a11" stroke-width=".7"/><text x="${X}" y="${Y + d * 0.21}" style="font-size:${d * 0.6}px">${desenAnimal(q[0].animal)}</text>`; }).join('') +
      `<path d="M${x - 31} 66H${x + 31}Q${x + 21} 79 ${x} 79Q${x - 21} 79 ${x - 31} 66Z" fill="#e9b93a" stroke="#7c5a10" stroke-width=".8"/>`;
  };
  const el = h('div', { class: 'cantar' }, desenat(`<svg viewBox="0 0 220 112" role="img" aria-label="${textDa}: ${g}; ${textNu}: ${n}"><path d="M107 20h6v78h-6zM84 98h52v7H84z" fill="#a97a10"/><g class="brat" style="transform-origin:110px 24px"><path d="M44 22h132v4H44z" fill="#e9b93a"/></g><circle cx="110" cy="24" r="6" fill="#f4eddd"/><g class="st">${taler(48, da)}</g><g class="dr">${taler(172, nu)}</g></svg>`),
    h('p', {}, h('span', {}, h('b', {}, g), ' ' + textDa), h('span', {}, h('b', {}, n), ' ' + textNu)));
  const inclina = () => { el.querySelector('.brat').style.transform = `rotate(${gr}deg)`; el.querySelector('.st').style.transform = `translateY(${-y}px)`; el.querySelector('.dr').style.transform = `translateY(${y}px)`; };
  setTimeout(inclina, 900);
  return { el, inclina };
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
    h('div', { class: 'grup' }, h('span', {}, 'Bresle'), alege('cate', { n: 0 }, 'cât trebuie'), alege('cate', { n: 1 }, 'fără'), [3, 4, 5, 6].map(n => alege('cate', { n }, n))),
    h('div', { class: 'grup' }, h('span', {}, 'Ture'), alege('ture', { n: 1 }, 'una'), alege('ture', { n: 2 }, 'două')),
    h('div', { class: 'grup' }, h('span', {}, 'Încălzire'), alege('incalzire', { da: true }, 'da'), alege('incalzire', { da: false }, 'nu')),
    h('div', { class: 'grup' }, h('span', {}, 'Ca să probezi'), h('button', { type: 'button', class: 'proba', title: 'Adaugă 11 jucători care joacă singuri și deschide un telefon lângă ecran', onclick: probaRapida }, 'Probă rapidă'), h('button', { type: 'button', onclick: () => comanda('boti', { cati: 4 }) }, '+4 jucători'), h('button', { type: 'button', class: 'fara', onclick: () => comanda('faraboti') }, 'fără ei'), h('button', { type: 'button', onclick: telefonDeProba }, 'un telefon')),
    h('button', { type: 'button', class: 'mare', onclick: () => comanda('porneste') }, 'Pornește jocul'));
}
function actualizeazaReglajele(nou) {
  for (const b of app.querySelectorAll('.reglaje [data-r]')) {
    const [nume, val] = [b.dataset.r.slice(0, b.dataset.r.indexOf(':')), JSON.parse(b.dataset.r.slice(b.dataset.r.indexOf(':') + 1))];
    b.classList.toggle('ales', nume === 'cate' ? nou.cate === val : nume === 'ture' ? nou.ture === val : nou.incalzire === val);
  }
  const fara = app.querySelector('.reglaje .fara');
  if (fara) fara.disabled = !nou.jucatori.some(p => p.bot);
  const start = app.querySelector('.reglaje .mare');
  if (start) start.disabled = nou.jucatori.length < 3;
}
// O apăsare: destui jucători de probă ca să se facă bresle și un telefon pe care joci tu.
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
    v.faza === 'tabara' || v.faza === 'final' ? null : [b(v.pauza ? '▶ Reia' : '⏸ Pauză', 'Pauză (P)', () => comanda('pauza'), 'b-pauza'), b('+15 s', 'Mai mult timp (+)', () => comanda('timp')), b('Mai departe ▶', 'Mai departe (Spațiu)', () => comanda('continua'), 'tare')]);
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
