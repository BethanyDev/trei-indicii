'use strict';
// Telefonul fiecărui jucător: intrarea în tabără, rolul de pe scenă (mimă, lumini, sunete, cuvânt), momeala și votul.
// Cât se mimează, telefoanele celor din sală sunt lămpi: se fac în culoarea scenei. Când povestea e pe ecranul mare,
// telefonul tace și trimite privirea acolo.
(() => {
if (LEGATURA.rol() !== 'telefon') return;
const app = document.getElementById('aplicatie');
document.body.className = 'telefon';
const HEXURI = SCENA.HEXURI, NUME_CULORI = Object.keys(CULORI);

// Un telefon de probă își ține sesiunea doar în fereastra lui, ca să poți deschide mai multe deodată.
const PROBA = /^proba(\d*)$/.exec(new URLSearchParams(location.search).get('telefon') || '');
const SESIUNE = 'trei-sesiune' + (PROBA ? '-' + PROBA[1] : '');
let camara = null;
try { camara = PROBA ? sessionStorage : localStorage; } catch (e) { camara = null; }
let ses = tine.ia(SESIUNE, camara);
let v = null; // starea de acum
let f = null; // faza de pe ecran: { el, schimba(), cadru(t) }
let cap = null;
let cheia = '';

async function porneste() {
  let info;
  try { info = await LEGATURA.pregateste('telefon'); } catch (e) { pune(app, h('p', { class: 'incarca' }, e.message)); return; }
  if (info.faraCod) { formularCod(); return; }
  if (ses && (ses.camera || null) !== (LEGATURA.camera || null)) ses = null; // sesiune din alt joc
  if (ses) conecteaza(); else formular();
  requestAnimationFrame(function bucla(t) {
    if (cap) cap.cadru();
    if (f && f.cadru) f.cadru(t);
    requestAnimationFrame(bucla);
  });
}

// ——— intrarea ———
function formularCod() {
  const camp = h('input', { type: 'text', maxlength: '12', placeholder: 'ABCD-1234', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go' });
  pune(app, h('form', {
    class: 'formular',
    onsubmit: e => {
      e.preventDefault();
      const cod = LEGATURA.normalizeazaCod(camp.value);
      if (!cod) { arataMesaj('Codul are 8 litere și cifre, ca pe ecranul mare.'); camp.focus(); return; }
      location.replace('./?telefon#' + cod);
    },
  }, h('h1', {}, 'Trei indicii'), h('label', {}, 'Codul de pe ecranul mare', camp), h('button', { class: 'mare', type: 'submit' }, 'Intră'),
  h('p', { class: 'nota' }, 'Nu e deschis încă niciun ecran mare? ', h('a', { href: './?ecran' }, 'Deschide-l aici'), ', pe un calculator ori pe un televizor.')));
}

function formular(mesaj) {
  f = null;
  cap = null;
  cheia = '';
  document.body.classList.remove('in-joc', 'privesc', 'lampa');
  document.body.style.backgroundColor = '';
  let animal = null;
  const nume = h('input', { type: 'text', maxlength: '16', placeholder: 'Numele tău', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' });
  const detalii = h('p', { class: 'detalii' }, 'Fiecare animal are o poveste.');
  const grila = h('div', { class: 'animale' }, ANIMALE.map(a => h('button', { type: 'button', class: 'animal', 'data-id': a.id, onclick: () => alege(a.id) }, h('span', { class: 'emo' }, desenAnimal(a.id)), h('span', {}, a.nume.split(' ')[0]))));
  const alege = id => {
    const a = ANIMAL[id];
    if (!a) return;
    animal = id;
    for (const b of grila.children) b.classList.toggle('ales', b.dataset.id === id);
    pune(detalii, h('b', {}, a.nume), ': ', a.poveste, ' ', h('i', {}, a.ref));
  };
  const profil = PROBA ? { nume: 'Proba ' + (1 + Math.floor(Math.random() * 98)), animal: ANIMALE[Math.floor(Math.random() * ANIMALE.length)].id } : tine.ia('trei-profil');
  if (profil) { nume.value = profil.nume || ''; alege(profil.animal); }
  const buton = h('button', { class: 'mare', type: 'submit' }, 'Intră în joc');
  pune(app, h('form', {
    class: 'formular',
    onsubmit: async e => {
      e.preventDefault();
      if (!nume.value.trim()) { arataMesaj('Scrie-ți numele.'); nume.focus(); return; }
      if (!animal) { arataMesaj('Alege-ți un animal.'); return; }
      buton.disabled = true;
      pune(buton, 'Intru…');
      try {
        ses = await LEGATURA.intra(nume.value, animal);
        tine.pune(SESIUNE, ses, camara);
        if (!PROBA) tine.pune('trei-profil', { nume: nume.value.trim(), animal });
        conecteaza();
      } catch (err) {
        arataMesaj(err.message);
        buton.disabled = false;
        pune(buton, 'Intră în joc');
      }
    },
  }, h('h1', {}, 'Trei indicii'), mesaj ? h('p', { class: 'nota' }, mesaj) : null, h('label', {}, 'Cum te cheamă?', nume), h('p', { class: 'eticheta' }, 'Alege-ți animalul'), grila, detalii, buton));
}

function conecteaza() {
  cheia = '';
  v = null;
  const p = h('p', { class: 'incarca' }, 'Intru în tabără…');
  pune(app, p);
  setTimeout(() => { if (!v && p.parentNode) pune(p, 'Nu găsesc încă ecranul mare. Verifică dacă e deschis; eu tot încerc.'); }, 12000);
  LEGATURA.deschideJucator(ses, {
    stare: laStare,
    lumina: c => { if (f && f.lumina) f.lumina(c); },
    legat: da => document.body.classList.toggle('deconectat', !da),
    necunoscut: motiv => {
      document.body.classList.remove('deconectat', 'pe-pauza');
      tine.pune(SESIUNE, null, camara);
      ses = null;
      v = null;
      inchideFoaia();
      formular(motiv === 'scos' ? 'Gazda te-a scos din tabără. Poți intra din nou.' : 'Jocul a pornit din nou. Mai intră o dată.');
    },
  });
}

// ——— starea nouă ———
function laStare(nou) {
  const vechi = v;
  v = nou;
  seteazaCeas(v.acum);
  document.body.classList.add('in-joc');
  const k = v.faza === 'tabara' ? 'tabara' : v.faza + v.nr + (v.echipa ? v.echipa.nr : '-');
  if (k !== cheia) {
    cheia = k;
    inchideFoaia();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    cap = antet();
    f = v.faza !== 'tabara' && !v.echipa ? { el: h('section', { class: 'faza sus' }, h('h2', {}, 'Intri imediat'), h('p', {}, 'Te așez într-o echipă de la runda următoare.')) } : FAZE[v.faza]();
    pune(app, cap.el, f.el, baraGazdei());
    scrollTo(0, 0);
    document.body.classList.toggle('lampa', !!f.lumina);
    if (!f.lumina) document.body.style.backgroundColor = '';
    if (vechi && f.treaba) vibreaza(60);
  }
  if (f.schimba) f.schimba();
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  stinge();
}
// Telefonul se stinge când povestea e pe ecranul mare.
function stinge() { document.body.classList.toggle('privesc', v.faza !== 'tabara' && !f.treaba); }
// Browserul nu lasă telefonul să vibreze până nu l-a atins cineva.
function vibreaza(ms) { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); }
const solo = () => !v.echipa || v.echipa.breasla === null;
const zi = (unul, mai) => (solo() ? unul : mai);
const ora = () => v.pauza || acum();
const eu = () => v.eu.id;
const coleg = id => (v.colegi || []).find(p => p.id === id) || { id, nume: '…' };
const echipa = nr => v.echipe.find(e => e.nr === nr);
const culoareaMea = () => (v.echipa ? v.echipa.culoare : v.eu.breasla !== null ? BRESLE[v.eu.breasla].culoare : '#6b5c78');

// Trimite ecranului ce ai ales. Întoarce true dacă s-a primit.
async function fa(tip, date, buton) {
  if (buton) buton.disabled = true;
  try {
    await LEGATURA.trimite(ses, tip, { nr: v.nr, ...date });
    return true;
  } catch (e) {
    arataMesaj(e.message);
    return false;
  } finally {
    if (buton) buton.disabled = false;
  }
}
const gazda = (ce, d) => fa('gazda', { ce, ...d });
// Luminile și sunetele pleacă pe loc, fără să aștepte răspunsul.
const iute = (tip, d) => LEGATURA.trimite(ses, tip, { nr: v.nr, ...d }).catch(e => arataMesaj(e.message));

// O bucată de pagină care se reface doar când i se schimbă cheia, ca să nu se piardă ce scrie ori trage omul.
function bloc(construieste) {
  const el = h('div', { class: 'bloc' });
  let k = null;
  return { el, arata(cheie, ...a) { if (cheie === k) return; k = cheie; pune(el, construieste(...a)); } };
}

// ——— sus: echipa, numele, punctele și lumânarea ———
function antet() {
  const e = v.echipa, b = v.eu.breasla;
  const secunde = h('b', { class: 'secunde' }), dunga = h('i'), puncte = h('span', { class: 'puncte' });
  const cuTimp = ['momeala', 'vot', 'chemare', 'spectacol', 'cuvant'].includes(v.faza) || (v.faza === 'culise' && v.rol && v.rol.includes('mima'));
  const el = h('header', { class: 'antet', style: '--b:' + culoareaMea() },
    e ? pavaza({ ...e, animal: v.eu.animal }) : b !== null ? pavaza({ breasla: b, culoare: BRESLE[b].culoare }) : om(v.eu, culoareaMea()),
    h('div', {}, h('b', {}, v.eu.nume), h('span', {}, e && e.breasla !== null ? e.nume : !e && b !== null ? BRESLE[b].nume : 'joci pentru tine')),
    e ? puncte : null, secunde, cuTimp ? h('div', { class: 'timp' }, dunga) : null);
  let scris = null;
  return {
    el,
    cadru() {
      if (e) {
        // până nu se dezvăluie pe ecranul mare, punctele noi rămân secrete
        const p = v.echipa ? v.echipa.puncte - (v.faza === 'dezvaluire' && ora() < v.dezvaluit ? v.rezultat.plus.tot : 0) : 0;
        if (p !== scris) { scris = p; pune(puncte, cuDe(p, 'punct', 'puncte')); }
      }
      if (!cuTimp || !v.pana) return;
      const r = Math.max(0, v.pana - ora()), s = Math.ceil(r / 1000), text = s <= (v.faza === 'spectacol' ? 25 : 15) ? String(s) : '';
      dunga.style.transform = `scaleX(${Math.min(1, r / Math.max(1, v.pana - (v.faza === 'spectacol' ? v.scena.start : v.la))).toFixed(4)})`;
      if (secunde.textContent !== text) secunde.textContent = text;
      el.classList.toggle('grabit', s <= 10);
    },
  };
}

// ——— jos: butoanele gazdei ———
function baraGazdei() {
  if (!v.gazda || v.faza === 'tabara' || v.faza === 'final') return null;
  const zice = v.faza === 'tutorial' ? 'Sari peste ▶' : 'Mai departe ▶';
  const urm = h('button', { type: 'button', class: 'tare', onclick: () => {
    if (!urm.classList.contains('sigur')) {
      urm.classList.add('sigur');
      pune(urm, 'Sigur? Da ▶');
      setTimeout(() => { urm.classList.remove('sigur'); pune(urm, zice); }, 2200);
      return;
    }
    gazda('continua');
  } }, zice);
  return h('nav', { class: 'gazda' }, h('span', {}, 'Ții jocul'), h('button', { type: 'button', onclick: () => gazda('pauza') }, '⏯ Pauză'), h('button', { type: 'button', onclick: () => gazda('timp') }, '+15 s'), urm);
}

// ——— cartea mărită ———
let foaia = null;
function inchideFoaia() { if (foaia) { foaia.remove(); foaia = null; } }
function deschideFoaia(...copii) {
  inchideFoaia();
  foaia = h('div', { class: 'foaie', onclick: e => { if (e.target === foaia) inchideFoaia(); } }, copii, h('button', { type: 'button', class: 'inchide', 'aria-label': 'Închide', onclick: inchideFoaia }, '✕'));
  document.body.appendChild(foaia);
}
// ids: cărțile prin care poți trece cu degetul; buton(id, i) → { text, f } ori null; litera(i) → „A”
function mareste(ids, i, buton, litera) {
  const loc = h('div', { class: 'carte-foaie' }), jos = h('div', { class: 'jos' });
  const arata = k => {
    i = (k + ids.length) % ids.length;
    pune(loc, carte(ids[i], litera ? litera(i) : null));
    const b = buton ? buton(ids[i], i) : null;
    pune(jos, b ? h('button', { type: 'button', class: 'mare', disabled: b.oprit, onclick: async e => { if (await b.f(e.currentTarget)) inchideFoaia(); } }, b.text) : null);
  };
  let x0 = null;
  loc.addEventListener('pointerdown', e => { x0 = e.clientX; });
  loc.addEventListener('pointerup', e => { if (x0 !== null && ids.length > 1 && Math.abs(e.clientX - x0) > 40) arata(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  deschideFoaia(loc, ids.length > 1 ? [h('button', { type: 'button', class: 'sageata st', 'aria-label': 'Cartea dinainte', onclick: () => arata(i - 1) }, '‹'), h('button', { type: 'button', class: 'sageata dr', 'aria-label': 'Cartea următoare', onclick: () => arata(i + 1) }, '›')] : null, jos);
  arata(i);
}
const cartea = (id, clasa) => h('button', { type: 'button', class: 'mica ' + (clasa || ''), 'aria-label': 'Vezi cartea mare', onclick: () => mareste([id], 0) }, carte(id));

// O carte pe care o alegi cu o atingere; lupa o arată mare.
function alegere(id, o) { // o: { litera, clasa, eticheta, oprit, f }
  return h('div', { class: 'loc ' + (o.clasa || '') }, h('button', { type: 'button', class: 'alege', disabled: o.oprit, 'aria-label': (o.litera ? `Cartea ${o.litera}: ` : '') + CARTE[id].alt, onclick: o.f }, carte(id, o.litera)),
    h('button', { type: 'button', class: 'lupa', 'aria-label': 'Vezi cartea mare', onclick: () => mareste([id], 0) }, '+'), o.eticheta ? h('span', { class: 'eticheta-vot' }, o.eticheta) : null, h('span', { class: 'cine' }));
}

const REGULI = deschis => h('details', { class: 'reguli-scurt', open: deschis }, h('summary', {}, 'Cum se joacă'), h('ul', {},
  [['mima', 'Un om din echipă vede o carte cu un desen și o mimează în fața tuturor. Fără vorbe!'],
    ['lumini', 'Colegii lui n-au văzut cartea. Ghicesc și ajută de pe telefon: unul dă luminile, altul sunetele, altul un cuvânt.'],
    ['momeala', 'După mimă, celelalte echipe pun lângă ea cărți false, ca să vă păcălească: momelile.'],
    ['vot', 'Votează toți, în afară de cine a mimat: care e cartea adevărată?'],
    ['raspuns', 'Ai găsit-o: un punct pentru echipa ta și unul pentru echipa de pe scenă. Te-a păcălit o momeală: punctul e al echipei care a pus-o.']].map(([s, t]) => h('li', {}, semn(s), t)),
  h('li', {}, semn('ochi'), 'Nu trebuie să știi Biblia: povestea cărții vine la sfârșit.')));
const plus = n => (n ? '+' + n : '0');
const panglica = t => (t ? h('p', { class: 'panglica' }, h('b', {}, 'Toana regelui: '), t.t) : null);
const priviti = (titlu, ...rest) => h('section', { class: 'faza sus' }, h('h2', {}, titlu), rest);
const dinScena = id => v.scena.oameni.find(p => p.id === id) || { id, nume: '…' };
const mimii = () => lista(v.scena.mima.map(id => dinScena(id).nume));
const multi = () => v.scena.mima.length > 1;
const am = t => !!v.rol && v.rol.includes(t);
// Indiciile rundei, pe scurt: culorile rozetei, sunetele și cuvântul.
function amintire() {
  const s = v.scena, sunete = Array.from(new Set((s.zgomote || []).filter(k => k !== null))).slice(0, 5);
  return h('div', { class: 'amintire' }, s.petale ? h('span', { class: 'fasie' }, s.petale.map(c => h('i', { style: 'background:' + HEXURI[c] }))) : null, sunete.length ? h('span', { class: 'emo' }, sunete.map(k => SUNETE[k].e).join('')) : null, s.spus ? h('b', {}, '„' + s.spus + '”') : null);
}

// ——— pupitrele de pe scenă: luminile, sunetele și cuvântul ———
// apasă pe loc, la atingere; tastatura merge și ea
function clapa(o, f1, ...copii) {
  let atins = 0;
  const b = h('button', { type: 'button', ...o, onpointerdown: e => { atins = Date.now(); e.preventDefault(); f1(b); }, onclick: () => { if (Date.now() - atins > 700) f1(b); } }, copii);
  return b;
}
const PUPITRE = {
  lumini(viu) {
    let ales = v.lumina === undefined ? null : v.lumina;
    const l = NUME_CULORI.map((c, i) => clapa({ style: '--c:' + HEXURI[i], disabled: !viu }, () => { ales = i; vibreaza(12); arata(); iute('lumina', { c: i }); }, h('span', {}, c)));
    const arata = () => l.forEach((b, i) => b.classList.toggle('ales', i === ales));
    arata();
    return h('div', { class: 'lumini' }, l);
  },
  sunete(viu) {
    const t = v.scena.toana;
    if (t && t.sala) return h('p', { class: 'sala-canta' }, 'Acum sunetele le face toată sala, cu gura. Dă-le tonul!');
    let unul = t && t.unSunet && v.unSunet !== undefined ? v.unSunet : null;
    const l = SUNETE.map((s, k) => clapa({ disabled: !viu }, b => {
      if (unul !== null && unul !== k) { arataMesaj('Toana regelui: un singur fel de sunet.'); return; }
      if (t && t.unSunet) { unul = k; l.forEach((x, i) => x.classList.toggle('oprit', i !== k)); }
      b.classList.remove('bate');
      void b.offsetWidth;
      b.classList.add('bate');
      vibreaza(18);
      iute('sunet', { k });
    }, h('i', { class: 'emo' }, s.e), h('span', {}, s.nume)));
    if (unul !== null) l.forEach((x, i) => x.classList.toggle('oprit', i !== unul));
    return h('div', { class: 'sunete' }, l);
  },
  cuvant(viu) {
    const t = v.scena.toana, camp = h('input', { type: 'text', maxlength: '16', placeholder: 'un singur cuvânt', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', 'aria-label': 'Cuvântul', disabled: !viu });
    const b = h('button', { class: 'mare', type: 'submit', disabled: !viu }, v.faza === 'cuvant' ? 'Acesta e cuvântul' : 'Îl trimit de pe acum');
    return h('form', { class: 'cuvantul', onsubmit: async e => { e.preventDefault(); if (await fa('cuvant', { text: camp.value }, b)) { camp.blur(); if (v.faza === 'spectacol') pune(b, 'Trimis. Îl poți schimba'); } } }, t && t.la === 'cuvant' ? h('p', { class: 'nota' }, t.t) : null, camp, b);
  },
};
const ROLUL = {
  lumini: ['Tu dai luminile!', 'Atinge culoarea care crezi că se potrivește și toată sala se luminează așa. Nu strici nimic: o schimbi de câte ori vrei.'],
  sunete: ['Tu faci sunetele!', 'Atinge un sunet și se aude în boxe. Pune-le la momentul potrivit.'],
  cuvant: ['Tu spui cuvântul!', 'Un singur cuvânt: la ce te gândești când vezi mima. După mimă, îl spui cu voce tare.'],
};
const treburi = () => v.rol.filter(t => t !== 'mima');

// ——— fazele ———
const FAZE = {
  tabara() {
    const unde = bloc(() => [h('h2', {}, v.bresle ? ['Ești la ', BRESLE[v.eu.breasla].nume.slice(0, -1)] : 'Ești în tabără'),
      h('p', {}, v.bresle ? (v.colegi.length ? ['În echipă cu ', lista(v.colegi.map(p => p.nume)), '.'] : 'Deocamdată ai echipa doar pentru tine.') : v.total < 3 ? 'Jocul merge de la trei oameni în sus. Mai cheamă pe cineva!' : `Sunteți ${v.total}, așa că fiecare joacă pentru sine. De la șase oameni în sus se fac echipe.`),
      v.bresle ? h('div', { class: 'schimb-breasla' }, h('p', { class: 'eticheta' }, 'Vrei în altă echipă?'), h('div', {}, v.marimi.map((n, b) => h('button', { type: 'button', class: b === v.eu.breasla ? 'ales' : '', style: '--b:' + BRESLE[b].culoare, onclick: e => fa('muta', { breasla: b }, e.currentTarget) }, stema(b), h('span', {}, BRESLE[b].nume), h('b', {}, n))))) : null]);
    let deschis = v.total < 3;
    const reglaje = bloc(() => {
      const r = v.reglaje;
      if (!r) return [];
      const alege = (ce, d, ales, text) => h('button', { type: 'button', class: ales ? 'ales' : '', onclick: () => gazda(ce, d) }, text);
      return h('div', { class: 'reglaje' }, h('h3', {}, 'Tu ții jocul'),
        h('button', { type: 'button', class: 'mare', disabled: v.total < 3, onclick: e => fa('gazda', { ce: 'porneste' }, e.currentTarget) }, v.total < 3 ? 'Mai trebuie oameni' : 'Pornește jocul'),
        h('details', { open: deschis, ontoggle: e => { deschis = e.target.open; } }, h('summary', {}, 'Reglaje și jucători de probă'),
        h('div', { class: 'grup' }, h('span', {}, 'Echipe'), alege('cate', { n: 0 }, r.cate === 0, 'cât trebuie'), alege('cate', { n: 1 }, r.cate === 1, 'fără'), [3, 4, 5, 6].map(n => alege('cate', { n }, r.cate === n, n))),
        h('div', { class: 'grup' }, h('span', {}, 'Ture'), alege('ture', { n: 1 }, v.ture === 1, 'una'), alege('ture', { n: 2 }, v.ture === 2, 'două'), alege('ture', { n: 3 }, v.ture === 3, 'trei')),
        h('div', { class: 'grup' }, h('span', {}, 'De probă'), h('button', { type: 'button', onclick: () => gazda('boti', { cati: 4 }) }, '+4 jucători'), h('button', { type: 'button', disabled: !r.boti, onclick: () => gazda('faraboti') }, 'fără ei'))));
    });
    let sarit = 0;
    const animal = clapa({ class: 'salut' }, b => {
      if (Date.now() - sarit < 500) return;
      sarit = Date.now();
      b.classList.remove('sare');
      void b.offsetWidth;
      b.classList.add('sare');
      vibreaza(20);
      iute('salut', {});
    }, h('span', { class: 'emo' }, desenAnimal(v.eu.animal)), h('b', {}, 'Salută sala!'), h('span', {}, 'Apasă, iar animalul tău sare pe ecranul mare.'));
    return {
      el: h('section', { class: 'faza' }, unde.el, reglaje.el, animal, REGULI(true)),
      schimba() {
        unde.arata(JSON.stringify([v.bresle, v.marimi, v.eu.breasla, v.colegi, v.total]));
        reglaje.arata(JSON.stringify([v.reglaje, v.ture, v.total < 3]));
        const nou = antet(); // echipa se poate schimba
        if (cap && cap.el.parentNode && cap.el.outerHTML !== nou.el.outerHTML) { cap.el.parentNode.replaceChild(nou.el, cap.el); cap = nou; }
      },
    };
  },

  // Tutorialul: aceleași cuvinte ca pe ecranul mare, iar la jumătate un vot adevărat.
  tutorial() {
    const tu = v.tutorial, spune = SPUNE[solo() ? 'singuri' : 'echipe'], p = TREI.continut.PILDE[tu.pilda];
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    const el = h('section', { class: 'faza sus tutorial' });
    let pas = -1, locuri = [];
    const bine = () => v.vot !== null && tu.carti[v.vot] === p.carte;
    const votul = () => {
      locuri = tu.carti.map((id, k) => alegere(id, { litera: LITERE[k], eticheta: 'votul tău', f: e => fa('vot', { k }, e.currentTarget) }));
      return [h('h2', {}, 'Care e cartea adevărată?'), h('p', {}, 'Atinge-o pe cea care crezi că s-a mimat.'), h('div', { class: 'mana n4' }, locuri)];
    };
    const SEMN = ['mima', 'lumini', 'momeala', 'vot', 'raspuns', 'ochi', 'mima'];
    const arata = k => {
      if (k === 3) return votul();
      const text = spune[k].map(t => h('p', { class: k === 4 || k === 6 ? '' : 'tare' }, t)), semnul = semn(SEMN[k], 'urias');
      if (k === 6) return h('div', { class: 'spus-tel' }, semnul, text, h('h2', {}, INCALZIRI[tu.incalzire] + '!'));
      return h('div', { class: 'spus-tel' }, semnul, k === 4 ? h('h2', { class: bine() ? 'bine' : '' }, v.vot === null ? 'Data viitoare, votează!' : bine() ? 'Ai găsit-o!' : 'Te-a păcălit o momeală!') : null,
        text, k === 1 ? h('p', {}, solo() ? 'lumina, sunetul și un cuvânt.' : 'unul dă lumina, altul sunetul, altul un cuvânt.') : null, h('p', { class: 'nota' }, 'Priviți ecranul mare.'));
    };
    // La lumină și la încălzire, telefoanele din sală se aprind odată cu ecranul mare.
    let aprinsa = null;
    const viteza = TREI.continut.TUTORIAL[0] / tu.pasi[0]; // la probele grăbite
    const lumina = c => { if (c === aprinsa) return; aprinsa = c; document.body.classList.toggle('lampa', c !== null); document.body.style.backgroundColor = c === null ? '' : HEXURI[c]; };
    return {
      get treaba() { return pas === 3; },
      el,
      schimba() { locuri.forEach((l, k) => l.classList.toggle('votata', v.vot === k)); },
      cadru() {
        const t = ora() - v.la;
        let k = 0;
        while (k < de.length - 1 && t >= de[k + 1]) k++;
        const ms = (t - de[k]) * viteza;
        lumina(k === 1 && ms > 1500 ? NUME_CULORI.indexOf(p.lumina) : k === 6 && ms > 1500 ? Math.floor(ms / 800) % 7 : null);
        if (k === pas) return;
        pas = k;
        locuri = [];
        pune(el, arata(k));
        this.schimba();
        stinge();
        if (k === 3) vibreaza(60);
      },
    };
  },

  // Culisele: cine mimează își alege cartea, iar colegii află ce au de făcut.
  culise() {
    if (am('mima')) {
      const panou = bloc(() => {
        const altii = v.colegi.filter(p => p.id !== eu() && !v.scena.mima.includes(p.id) && !p.lipsa);
        if (!v.vazut) return [semn('mima', 'semn-mare'), h('h2', {}, multi() ? 'Voi mimați!' : 'Tu mimezi!'), h('p', { class: 'tare' }, multi() ? ['Împreună cu ', h('b', {}, lista(v.scena.mima.filter(id => id !== eu()).map(id => dinScena(id).nume))), '. Veniți în fața tuturor!'] : 'Vino în fața tuturor!'), panglica(v.scena.toana), v.scena.toana && v.scena.toana.la === 'mima' ? h('p', { class: 'nota' }, multi() ? 'Așa trebuie să mimați de data aceasta.' : 'Așa trebuie să mimezi de data aceasta.') : null,
          h('button', { type: 'button', class: 'mare', onclick: e => fa('urc', {}, e.currentTarget) }, 'Arată-mi cărțile'),
          !solo() && altii.length ? h('button', { type: 'button', class: 'usor', onclick: () => deschideFoaia(h('div', { class: 'lista-foaie' }, h('h2', {}, 'Cine mimează în locul tău?'), h('p', {}, 'Întreabă întâi. Tu primești rolul celuilalt.'),
            altii.map(p => h('button', { type: 'button', onclick: async e => { if (await fa('schimba', { cu: p.id }, e.currentTarget)) inchideFoaia(); } }, om(p, culoareaMea()), h('b', {}, p.nume), h('span', {}, lista(['lumini', 'sunete', 'cuvant'].filter(t => v.scena[t].includes(p.id)).map(t => FACE[t])))))))}, 'Dau rolul altcuiva') : null];
        return [h('h2', {}, multi() ? 'Alegeți o carte' : 'Alege o carte'), h('p', {}, multi() ? 'Pe aceasta o mimați împreună. N-o arătați nimănui!' : 'Pe aceasta o mimezi. N-o arăta nimănui!'), panglica(v.scena.toana),
          h('div', { class: 'mana oferta' }, v.oferta.map(id => { const l = alegere(id, { clasa: v.carte === id ? 'votata' : '', eticheta: 'aceasta', f: e => fa('alege', { carte: id }, e.currentTarget) }); l.appendChild(h('p', {}, CARTE[id].alt)); return l; })),
          h('button', { type: 'button', class: 'mare', disabled: !v.carte, onclick: e => fa('gata', {}, e.currentTarget) }, v.carte ? (multi() ? 'Suntem gata, începem!' : 'Sunt gata, încep!') : 'Atinge întâi o carte'),
          h('p', { class: 'nota' }, `Fără vorbe, fără litere și fără cifre. Când ${zi('ajutorul nimerește', 'colegii nimeresc')} o lumină ori un sunet, dă din cap că da.`)];
      });
      return { treaba: true, el: h('section', { class: 'faza' }, panou.el), schimba() { panou.arata(JSON.stringify([v.vazut, v.carte, v.scena, v.colegi])); } };
    }
    if (v.rol.length) {
      const panou = bloc(() => {
        const t = treburi();
        return [h('h2', {}, t.length > 1 ? 'Tu ajuți scena!' : ROLUL[t[0]][0]), h('p', { class: 'tare' }, `N-ai văzut cartea și nici nu trebuie. Uită-te la ${mimii()} și ghicește.`),
          t.length > 1 ? h('ul', { class: 'treburi' }, t.map(x => h('li', {}, semn(x), h('div', {}, h('b', {}, FACE[x]), h('span', {}, ROLUL[x][1]))))) : h('p', {}, ROLUL[t[0]][1]), panglica(v.scena.toana), t.length === 1 ? PUPITRE[t[0]](false) : null];
      });
      return { treaba: true, el: h('section', { class: 'faza culise-ajutor' }, panou.el), schimba() { panou.arata(JSON.stringify([v.rol, v.scena])); } };
    }
    return { el: priviti(solo() ? `Urcă pe scenă ${mimii()}` : `Urcă pe scenă ${echipa(v.scena.echipa).nume}`, h('p', { class: 'tare' }, `${multi() ? 'Mimează împreună' : 'Mimează'} ${mimii()}. Priviți în față, nu în telefon!`)) };
  },

  spectacol() {
    if (am('mima')) return { treaba: true, el: h('section', { class: 'faza sus mimez' }, h('h2', {}, multi() ? 'Mimați!' : 'Mimează!'), h('p', {}, 'Lasă telefonul jos: ai nevoie de mâini.'), panglica(v.scena.toana), h('div', { class: 'carte-mijloc' }, carte(v.carte)), h('p', { class: 'nota desen' }, CARTE[v.carte].alt)) };
    if (v.rol.length) {
      const t = treburi();
      return { treaba: true, el: h('section', { class: 'faza pupitru cu' + t.length }, t.length === 1 && t[0] === 'cuvant' ? [h('h2', {}, 'Ce crezi că e pe carte?'), h('p', {}, `Uită-te la ${mimii()} și scrie un cuvânt. Îl spui cu voce tare după mimă.`)] : null, t.map(x => PUPITRE[x](true))) };
    }
    return lampa(() => null);
  },
  bis() {
    if (v.rol.length) return { el: priviti('Bis!', h('p', {}, am('mima') ? 'Încă o dată, de două ori mai repede!' : 'Luminile și sunetele se repetă singure. Priviți scena!')) };
    return lampa(() => { // luminile din spectacol, de două ori mai repede
      const t = (ora() - (v.pana - v.durata / 2)) * 2;
      let c = null;
      for (const [ms, k] of v.film) if (ms <= t) c = k;
      return c;
    });
  },

  cuvant() {
    if (am('mima')) return { el: priviti('Bravo!', h('p', {}, 'Nu spune nimănui ce era pe carte. Nici măcar cu un zâmbet.')) };
    if (!v.potSpune && !(am('cuvant') && !v.scena.spus)) return { el: priviti('Ascultați cuvântul', h('p', {}, 'E ultimul indiciu.')) };
    const form = PUPITRE.cuvant(true), el = h('section', { class: 'faza' }, h('h2', {}, 'Acum, cuvântul!'), h('p', { class: 'tare' }, 'Spune-l tare și scrie-l aici. Unul singur, fără nume proprii.'), form);
    return { treaba: true, el, schimba() { if (v.scena.spus) { pune(el, h('h2', {}, '„' + v.scena.spus + '”'), h('p', {}, 'S-a spus. Acum se pun momelile.')); this.treaba = false; } } };
  },

  momeala() {
    if (!v.momeala) return { el: priviti('Se pun momelile', h('p', {}, am('mima') ? 'Celelalte echipe caută cărți care seamănă cu a ta. Nu te trăda!' : `${solo() ? 'Ceilalți caută' : 'Celelalte echipe caută'} cărți care seamănă cu ce s-a mimat. Apoi votezi și tu.`), amintire()) };
    const cate = v.momeala.cate;
    let alese = (v.momeala.alese[eu()] || []).slice();
    const locuri = v.momeala.carti.map(id => alegere(id, { eticheta: 'momeala ta', f: () => {
      alese = alese.includes(id) ? alese.filter(x => x !== id) : alese.concat(id).slice(-cate);
      deseneaza();
      fa('momeala', { carti: alese });
    } }));
    const spune = h('p');
    function deseneaza() {
      locuri.forEach((l, i) => {
        const id = v.momeala.carti[i];
        l.classList.toggle('votata', alese.includes(id));
        pune(l.querySelector('.cine'), Object.keys(v.momeala.alese).filter(p => p !== eu() && v.momeala.alese[p].includes(id)).map(p => om(coleg(p), culoareaMea())));
      });
      pune(spune, alese.length >= cate ? (solo() ? 'Gata. Te poți răzgândi cât mai e timp.' : 'Gata. Se pun cele alese de cei mai mulți din echipă.') : cate > 1 ? `Alege ${alese.length ? 'încă una' : 'două'}. Fiecare om păcălit e un punct pentru ${zi('tine', 'voi')}.` : `Atinge una. Fiecare om păcălit e un punct pentru ${zi('tine', 'voi')}.`);
    }
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(), h('h2', {}, cate > 1 ? 'Ce momeli îi păcălesc?' : 'Ce momeală îi păcălește?'), spune, h('div', { class: 'mana' }, locuri)), schimba: deseneaza };
  },

  vot() {
    const m = v.masa;
    if (v.direct) { // cine a mimat vede voturile pe măsură ce vin
      const randuri = m.carti.map((id, k) => h('li', { class: k === v.real ? 'noi' : '' }, h('span', { class: 'lit' }, LITERE[k]), carte(id), h('div', {}, h('i'), k === v.real ? h('span', {}, multi() ? 'cartea voastră' : 'cartea ta') : null), h('b')));
      return { el: h('section', { class: 'faza' }, h('h2', {}, 'Nu te trăda!'), h('p', {}, 'Doar tu vezi cum se votează. Privește cu față de piatră.'), h('ul', { class: 'direct' }, randuri)),
        schimba() { const tot = Math.max(4, v.direct.reduce((a, b) => a + b, 0)); randuri.forEach((r, k) => { r.querySelector('i').style.width = v.direct[k] / tot * 100 + '%'; r.querySelector('b').textContent = v.direct[k]; }); } };
    }
    const spune = h('p');
    const locuri = m.carti.map((id, k) => {
      const aMea = v.aleNoastre.includes(k);
      return alegere(id, { litera: LITERE[k], clasa: aMea ? 'anoastra' : '', oprit: aMea, eticheta: aMea ? zi('momeala ta', 'momeala voastră') : 'votul tău', f: e => fa('vot', { k }, e.currentTarget) });
    });
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(), h('h2', {}, 'Care e cartea adevărată?'), spune, h('div', { class: 'mana n' + m.carti.length }, locuri)),
      schimba() {
        locuri.forEach((l, k) => l.classList.toggle('votata', v.vot === k));
        pune(spune, v.vot === null ? 'Atinge-o pe cea care crezi că s-a mimat.' : `Ai votat ${LITERE[v.vot]}. Te poți răzgândi cât mai e timp.`, v.dublu ? h('b', {}, ' Votul tău cântărește cât două, fiindcă sunteți mai puțini.') : null);
      } };
  },

  dezvaluire() {
    const m = v.masa, r = v.rezultat;
    let batai = v.aplauze || 0, deTrimis = 0, timer = null, aratat = false;
    const cat = h('span', {}, '');
    const palme = am('mima') ? null : h('button', { type: 'button', class: 'palme', onclick: () => {
      if (batai >= 10) return;
      batai++;
      deTrimis++;
      palme.classList.remove('bate');
      void palme.offsetWidth;
      palme.classList.add('bate');
      scrie();
      if (!timer) timer = setTimeout(() => { const n = deTrimis; deTrimis = 0; timer = null; fa('aplauze', { n }); }, 320);
    } }, h('i', {}, '👏'), h('b', {}, 'Aplaudă mima'), cat);
    const scrie = () => { pune(cat, batai >= 10 ? 'Ajunge, s-a auzit!' : batai ? `${batai} din 10` : 'Mima cu cele mai multe aplauze ia un titlu la sfârșit.'); };
    scrie();
    const el = priviti('Priviți ecranul mare', h('p', {}, 'Întâi ies la iveală momelile, apoi cartea adevărată.'));
    function arata() {
      const p = r.plus, bine = v.vot === r.real, alCui = v.vot === null ? null : m.ale[v.vot];
      let titlu, text;
      if (am('mima')) {
        titlu = r.gasit ? `${multi() ? 'V-au' : 'Te-au'} înțeles ${r.gasit} din ${r.total}!` : 'Momelile au câștigat';
        text = 'Cartea adevărată era ' + LITERE[r.real] + '.';
      } else {
        titlu = v.vot === null ? 'N-ai votat' : bine ? 'Ai găsit-o!' : 'Te-a păcălit o momeală!';
        text = bine ? 'Cartea ' + LITERE[r.real] + ' era cea adevărată.' : v.vot === null ? 'Data viitoare, alege cât mai e timp.' : alCui === null ? 'Ai votat o carte pusă de joc.' : `Ai votat cartea pusă de ${laEi(echipa(alCui))}.`;
      }
      const rand = (t, n) => (n ? h('li', {}, h('span', {}, t), h('b', {}, plus(n))) : null);
      pune(el, h('h2', { class: bine || (am('mima') && r.gasit) ? 'bine' : '' }, titlu), h('p', {}, text),
        h('ul', { class: 'socoteala' }, rand(zi('Pentru votul tău', 'Pentru voturile bune din echipă'), p.gasite), rand('Pentru scena voastră', p.scena), rand('De la cei păcăliți de voi', p.pacalit),
          h('li', {}, h('span', {}, zi('Runda aceasta', v.echipa.nume) + (r.mult > 1 ? ' (puncte duble)' : '')), h('b', {}, plus(p.tot)))), palme);
    }
    return { el, cadru() { if (!aratat && ora() >= v.dezvaluit) { aratat = true; arata(); vibreaza(40); } } };
  },

  clasament() {
    const l = inOrdine(v.echipe), eu1 = l.find(e => e.nr === v.echipa.nr), loc = 1 + l.findIndex(e => laEgal(e, eu1));
    return { el: priviti(`Locul ${loc} din ${l.length}`, h('ul', { class: 'socoteala clas' }, l.map(e => h('li', { class: e.nr === v.echipa.nr ? 'noi' : '', style: '--b:' + e.culoare }, h('span', {}, e.nume), h('b', {}, e.puncte)))), v.tura >= v.ture ? null : h('p', {}, (v.tura === 1 ? 'În tura următoare, fiecare scenă primește o regulă ciudată de la rege.' : '') + (v.tura + 1 === v.ture ? ' Punctele sunt duble!' : ''))) };
  },

  chemare() {
    const c = v.chemare, a = echipa(c.echipa), b = c.la === null || c.la === undefined ? null : echipa(c.la), noi = v.echipa.nr === c.echipa;
    if (c.pas === 'alege' && !noi) return { el: priviti('Chemarea', h('p', {}, `${a.nume} sunt pe ultimul loc și pot chema la ei pe cineva din altă echipă. Poate chiar pe tine.`)) };
    if (c.pas === 'alege') {
      const panou = bloc(() => {
        const pot = v.potAlege;
        return [h('h2', {}, 'Chemați pe cineva la voi'), h('p', {}, pot ? 'Cine v-ar prinde bine? La schimb pleacă cineva dintre voi, care se oferă.' : `Alege ${coleg(c.cine).nume}. Atinge un nume ca să-l propui.`),
          h('div', { class: 'oameni' }, v.oameni.map(p => {
            const e = echipa(p.echipa), idee = Object.keys(v.sugestii).filter(x => v.sugestii[x] === p.id);
            return h('button', { type: 'button', class: idee.includes(eu()) ? 'propus' : '', onclick: ev => {
              if (!pot) { fa('propune', { jucator: p.id }, ev.currentTarget); return; }
              deschideFoaia(h('div', { class: 'lista-foaie' }, h('div', { class: 'centru' }, om(p, e.culoare, 'urias')), h('h2', {}, `Chemați pe ${p.nume}?`), h('p', {}, `Acum joacă la ${laEi(e)}.`), h('button', { type: 'button', class: 'mare', onclick: async x => { if (await fa('cheama', { jucator: p.id }, x.currentTarget)) inchideFoaia(); } }, 'Da, chemăm')));
            } }, om(p, e.culoare), h('b', {}, p.nume), h('span', {}, e.nume), idee.length ? h('em', {}, idee.map(x => om(coleg(x), v.echipa.culoare))) : null);
          }))];
      });
      return { treaba: true, el: h('section', { class: 'faza' }, panou.el), schimba() { panou.arata(JSON.stringify([v.oameni, v.sugestii, v.potAlege])); } };
    }
    if (c.pas === 'oferta') {
      if (c.chemat && c.chemat.id === eu()) return { treaba: true, el: priviti(`${a.nume} te cheamă la ei!`, h('p', {}, 'Dacă pleacă cineva la schimb, de la tura următoare joci cu ei.')) };
      if (noi) return { treaba: true, el: h('section', { class: 'faza sus' }, h('h2', {}, `Cine pleacă la ${laEi(b)}?`), h('p', {}, `În schimb, la voi vine ${c.chemat.nume}. Punctele rămân la echipe.`), h('button', { type: 'button', class: 'mare', onclick: e => fa('merg', {}, e.currentTarget) }, `Merg eu la ${laEi(b)}`)) };
      return { el: priviti('Chemarea', h('p', {}, `${a.nume} au chemat la ei un om de la ${laEi(b)}: ${c.chemat.nume}.`)) };
    }
    const mutat = c.pleaca && [c.pleaca.id, c.chemat.id].includes(eu());
    return { el: priviti(mutat ? `Acum ești la ${laEi(v.echipa)}` : c.pleaca ? 'S-a făcut schimbul' : 'Fără schimb', h('p', {}, mutat ? 'Bun venit în echipa nouă!' : c.pleaca ? `${c.chemat.nume} joacă la\u00a0${laEi(a)}, iar ${c.pleaca.nume} la\u00a0${laEi(b)}.` : 'Rămâne fiecare în echipa sa.')) };
  },

  final() {
    const TITLU = { mima: 'Mima serii', ochi: 'Ochiul ager', vulpe: 'Vulpea serii', orchestra: 'Omul-orchestră' };
    const l = inOrdine(v.echipe), intai = l.filter(e => laEgal(e, l[0])), nimic = !l[0].puncte;
    return { el: h('section', { class: 'faza sus' }, h('h2', { class: v.loc === 1 && !nimic ? 'bine' : '' }, nimic ? 'Fără puncte de data aceasta' : v.loc > 1 ? `Locul ${v.loc} din ${v.din}` : intai.length > 1 ? 'Egalitate pe primul loc!' : zi('Ai câștigat!', 'Ați câștigat!')),
      nimic || (v.loc === 1 && intai.length < 2) ? null : h('p', {}, `${solo() && intai.length < 2 ? 'A câștigat' : 'Au câștigat'} ${lista(intai.map(e => e.nume))}, cu ${cuDe(l[0].puncte, 'punct', 'puncte')}.`),
      v.titluri.length ? h('ul', { class: 'titluri' }, v.titluri.map(t => h('li', {}, TITLU[t]))) : null,
      v.voturi ? h('p', {}, `${v.gasite === 0 ? 'N-ai găsit nicio carte' : 'Ai găsit ' + cuDe(v.gasite, 'carte', 'cărți')} din ${v.voturi}.`) : null,
      v.gazda ? h('button', { type: 'button', class: 'mare', onclick: e => fa('gazda', { ce: 'nou' }, e.currentTarget) }, 'Jucăm iar') : h('p', { class: 'nota' }, 'Dacă mai jucați o dată, rămâi pe pagina aceasta.')) };
  },
};
const { INCALZIRI } = TREI.continut;

// Telefonul celor din sală e o lampă: se face în culoarea scenei. `ce` dă culoarea la bis, când lumina vine din film.
function lampa(ce) {
  let c = v.lumina === undefined ? null : v.lumina;
  const numar = h('b', { class: 'numar' }), text = h('p', {}, h('b', {}, 'Ține telefonul sus: tu luminezi scena!'), h('span', {}, 'Privește mima. Cartea o ghicești la vot.'));
  const pune1 = x => { c = x; document.body.style.backgroundColor = x === null ? '#2f2540' : HEXURI[x]; };
  pune1(c);
  return {
    el: h('section', { class: 'faza lampa-mare' }, numar, text), lumina: pune1,
    cadru() {
      if (v.faza === 'bis') { const k = ce(); if (k !== null && k !== c) pune1(k); return; }
      const t = v.scena.start - ora(), n = t > 0 && t < 3000 ? String(Math.ceil(t / 1000)) : '';
      if (numar.textContent !== n) numar.textContent = n;
      if (c === null && t < 0) pune1(TREI.continut.ALB);
    },
  };
}

// Ecranul telefonului rămâne aprins cât e deschisă pagina (merge doar pe site, prin https).
let treaz = null;
async function tineTreaz() {
  if (treaz || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try { treaz = await navigator.wakeLock.request('screen'); treaz.addEventListener('release', () => { treaz = null; }); } catch (e) { treaz = null; }
}
document.addEventListener('visibilitychange', tineTreaz);
document.addEventListener('pointerdown', tineTreaz);

porneste();
})();
