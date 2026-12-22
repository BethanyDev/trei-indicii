'use strict';
// Telefonul fiecărui jucător: intrarea în tabără, treaba de pe scenă (cartea, culoarea, cuvântul, sunetul, mima), cartea
// falsă și votul. Cât se dau indiciile, telefoanele celor din sală se fac în culoarea aleasă de echipă. Când povestea e pe
// ecranul mare, telefonul tace și trimite privirea acolo.
(() => {
if (LEGATURA.rol() !== 'telefon') return;
const app = document.getElementById('aplicatie');
document.body.className = 'telefon';
const HEXURI = SCENA.HEXURI, NUME_CULORI = Object.keys(CULORI);
const { PILDE, INCALZIRI, PAS, PUNCTE_LA } = TREI.continut;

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
    lampa(null); // fazele care luminează sala o aprind iar, la primul cadru
    if (vechi && f.treaba) vibreaza(60);
  }
  if (f.schimba) f.schimba();
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  stinge();
}
// Telefonul se face în culoarea scenei (ori la loc, cu null).
function lampa(c) { document.body.classList.toggle('lampa', c !== null); document.body.style.backgroundColor = c === null ? '' : HEXURI[c]; }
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
// Pleacă pe loc, fără să aștepte răspunsul și fără să se plângă.
const iute = (tip, d) => LEGATURA.trimite(ses, tip, { nr: v.nr, ...d }).catch(() => {});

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
  const cuTimp = ['momeala', 'vot', 'chemare'].includes(v.faza) || (!!v.peScena && ['culise', 'mima'].includes(v.faza));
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
      const sc = v.scena, deLa = v.faza === 'mima' ? sc.start : v.faza !== 'culise' ? 0 : sc.ales === null ? sc.sorti : sc.ales;
      const r = Math.max(0, v.pana - ora()), s = Math.ceil(r / 1000), text = s <= (v.faza === 'mima' ? 25 : 15) ? String(s) : '';
      dunga.style.transform = `scaleX(${Math.min(1, r / Math.max(1, v.pana - v.la - deLa)).toFixed(4)})`;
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
  return h('div', { class: 'loc ' + (o.litera ? 'cu-litera ' : '') + (o.clasa || '') }, h('button', { type: 'button', class: 'alege', disabled: o.oprit, 'aria-label': (o.litera ? `Cartea ${o.litera}: ` : '') + CARTE[id].alt, onclick: o.f }, carte(id, o.litera)),
    h('button', { type: 'button', class: 'lupa', 'aria-label': 'Vezi cartea mare', onclick: () => mareste([id], 0) }, semn('lupa')), o.eticheta ? h('span', { class: 'eticheta-vot' }, o.eticheta) : null, h('span', { class: 'cine' }));
}

// Regulile, scrise o dată: pentru echipe ori pentru cine joacă singur.
const REGULI = echipe => h('details', { class: 'reguli-scurt', open: true }, h('summary', {}, 'Cum se joacă'), h('ul', {}, (echipe ? [
  ['ochi', 'Pe rând, câte o echipă vede o carte cu un desen. Doar ea!'],
  ['mima', 'Echipa dă trei indicii, iar sorții spun cine ce face: unul alege o culoare, altul scrie un cuvânt, altul mimează în fața tuturor. Dacă sunteți patru, unul dă și un sunet. Dacă sunteți cinci, mimează doi.'],
  ['momeala', 'Celelalte echipe pun cărți false, care se potrivesc cu indiciile.'],
  ['vot', 'Apoi ghicesc care e cartea adevărată. Răspunsul echipei e cartea cu cele mai multe voturi.'],
  ['raspuns', 'Ghicesc doar unele echipe? Ele iau câte 3 puncte, iar echipa de pe scenă, tot 3. Ghicesc toate ori niciuna? Echipa de pe scenă nu ia nimic, iar celelalte iau câte 2.'],
  ['raspuns', 'Mai luați un punct pentru fiecare echipă păcălită de cartea voastră falsă.'],
] : [
  ['ochi', 'Pe rând, câte un om vede o carte cu un desen. Ceilalți, nu!'],
  ['mima', 'Dă trei indicii: alege o culoare, scrie un cuvânt și mimează în fața tuturor.'],
  ['momeala', 'Ceilalți pun cărți false, care se potrivesc cu indiciile.'],
  ['vot', 'Apoi fiecare votează cartea adevărată.'],
  ['raspuns', 'Ghicesc doar unii? Ei iau câte 3 puncte, iar cine a mimat, tot 3. Ghicesc toți ori nimeni? Cine a mimat nu ia nimic, iar ceilalți iau câte 2.'],
  ['raspuns', 'Mai iei un punct pentru fiecare om păcălit de cartea ta falsă.'],
]).map(([s, t]) => h('li', {}, semn(s), h('span', {}, t)))), h('p', { class: 'nota' }, 'Nu trebuie să știi Biblia: povestea cărții vine la sfârșit.'));
const plus = n => (n ? '+' + n : '0');
const panglica = t => (t ? h('p', { class: 'panglica' }, h('b', {}, 'Porunca regelui: '), t.t) : null);
const priviti = (titlu, ...rest) => h('section', { class: 'faza sus' }, h('h2', {}, titlu), rest);
const dinScena = id => v.scena.oameni.find(p => p.id === id) || { id, nume: '…' };
const mimii = () => lista(v.scena.mima.map(id => dinScena(id).nume));
const multi = () => v.scena.mima.length > 1;
const am = t => !!v.rol && v.rol.includes(t);
const toanaMimei = () => (v.scena.toana && v.scena.toana.la === 'mima' ? v.scena.toana : null);
// Indiciile echipei de pe scenă, pe scurt: vitraliul în culoarea aleasă, cuvântul și, dacă e, sunetul.
const sunetul = k => [h('i', { class: 'emo' }, SUNETE[k].e), ' ', SUNETE[k].nume.toLowerCase()];
const amintire = d => h('div', { class: 'amintire' }, SCENA.vitraliu(d.culoare.v), h('div', {}, h('b', {}, '„' + d.cuvant.v + '”'), h('span', {}, NUME_CULORI[d.culoare.v], d.sunet ? [' · ', sunetul(d.sunet.v)] : null)));

// apasă pe loc, la atingere; tastatura merge și ea
function clapa(o, f1, ...copii) {
  let atins = 0;
  const b = h('button', { type: 'button', ...o, onpointerdown: e => { atins = Date.now(); e.preventDefault(); f1(b); }, onclick: () => { if (Date.now() - atins > 700) f1(b); } }, copii);
  return b;
}
// ——— uneltele de pe scenă: culoarea, cuvântul și sunetul. Fiecare se poate schimba cât mai e timp ———
const UNELTE = {
  culoare() {
    const l = NUME_CULORI.map((c, i) => h('button', { type: 'button', style: '--c:' + HEXURI[i], onclick: () => alege(i) }, h('span', {}, c)));
    const arata = k => l.forEach((b, i) => b.classList.toggle('ales', i === k));
    const alege = async i => { arata(i); vibreaza(12); if (!await fa('culoare', { c: i })) arata(v.dat && v.dat.culoare ? v.dat.culoare.v : null); };
    return { el: h('div', { class: 'culori' }, l), arata: x => arata(x ? x.v : null) };
  },
  sunet() {
    const l = SUNETE.map((s, k) => h('button', { type: 'button', onclick: () => alege(k) }, h('i', { class: 'emo' }, s.e), h('span', {}, s.nume)));
    const arata = k => l.forEach((b, i) => b.classList.toggle('ales', i === k));
    const alege = async k => { arata(k); vibreaza(12); if (!await fa('sunet', { k })) arata(v.dat && v.dat.sunet ? v.dat.sunet.v : null); };
    return { el: h('div', { class: 'sunete' }, l), arata: x => arata(x ? x.v : null) };
  },
  cuvant() {
    const camp = h('input', { type: 'text', maxlength: '16', placeholder: 'un singur cuvânt', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'send', 'aria-label': 'Cuvântul', oninput: () => scrie() });
    const b = h('button', { class: 'mare', type: 'submit' });
    let trimis = null; // cuvântul ajuns la ecran, așa cum l-a scris omul
    const scrie = () => { const la = trimis !== null && camp.value.trim() === trimis; b.disabled = la; pune(b, la ? 'Trimis!' : trimis === null ? 'Trimite cuvântul' : 'Schimbă cuvântul'); };
    scrie();
    return {
      el: h('form', { class: 'cuvantul', onsubmit: async e => { e.preventDefault(); const x = camp.value.trim(); if (await fa('cuvant', { text: x }, b)) { trimis = x; camp.blur(); } scrie(); } }, camp, b),
      arata(x) { if (x && trimis === null && !camp.value) { camp.value = trimis = x.v; scrie(); } }, // după o reîncărcare a paginii
    };
  },
};
const CERE = { culoare: 'Alege o culoare care se potrivește cu desenul.', cuvant: 'Scrie un singur cuvânt care se potrivește cu desenul.', sunet: 'Alege un sunet care se potrivește cu desenul.' };
const DAT = { culoare: 'Trimisă! O poți schimba cât mai e timp.', cuvant: 'Trimis! Îl poți schimba cât mai e timp.', sunet: 'Trimis! Îl poți schimba cât mai e timp.' };
const DE_LA = { culoare: ['alegi tu culoarea', ' alege culoarea…'], cuvant: ['scrii tu cuvântul', ' scrie cuvântul…'], sunet: ['alegi tu sunetul', ' alege sunetul…'] };

// ——— fazele ———
const FAZE = {
  tabara() {
    const unde = bloc(() => [h('h2', {}, v.bresle ? ['Ești la ', BRESLE[v.eu.breasla].nume.slice(0, -1)] : 'Ești în tabără'),
      h('p', {}, v.bresle ? (v.colegi.length ? ['În echipă cu ', lista(v.colegi.map(p => p.nume)), '.'] : 'Deocamdată ai echipa doar pentru tine.') : v.total < 3 ? 'Jocul merge de la trei oameni în sus. Mai cheamă pe cineva!' : `Sunteți ${v.total}, așa că fiecare joacă pentru sine. De la opt oameni în sus se fac echipe.`),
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
    const reguli = bloc(REGULI);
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
      el: h('section', { class: 'faza' }, unde.el, reglaje.el, animal, reguli.el),
      schimba() {
        unde.arata(JSON.stringify([v.bresle, v.marimi, v.eu.breasla, v.colegi, v.total]));
        reglaje.arata(JSON.stringify([v.reglaje, v.ture, v.total < 3]));
        reguli.arata(!!v.bresle, !!v.bresle);
        const nou = antet(); // echipa se poate schimba
        if (cap && cap.el.parentNode && cap.el.outerHTML !== nou.el.outerHTML) { cap.el.parentNode.replaceChild(nou.el, cap.el); cap = nou; }
      },
    };
  },

  // Tutorialul: aceleași cuvinte ca pe ecranul mare și un vot adevărat, tot pe o carte pe care n-o vezi dinainte.
  tutorial() {
    const tu = v.tutorial, spune = SPUNE[solo() ? 'singuri' : 'echipe'], p = PILDE[tu.pilda], culoare = NUME_CULORI.indexOf(p.culoare);
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    const el = h('section', { class: 'faza sus tutorial' });
    let pas = -1, bataie = -1, locuri = [], aprinsa = null;
    const bine = () => v.vot !== null && tu.carti[v.vot] === p.carte;
    const SEMN = ['ochi', 'culoare', 'cuvant', 'mima', 'momeala', 'vot', 'raspuns', 'mima'];
    const arata = (k, b) => {
      if (k === PAS.vot) {
        locuri = tu.carti.map((id, i) => alegere(id, { litera: LITERE[i], eticheta: 'votul tău', f: e => fa('vot', { k: i }, e.currentTarget) }));
        return [amintire({ culoare: { v: culoare }, cuvant: { v: p.cuvant } }), h('h2', {}, 'Care e cartea adevărată?'), h('p', {}, 'Atinge-o pe cea care se potrivește cu indiciile.'), h('div', { class: 'mana n4' }, locuri)];
      }
      const semnul = semn(SEMN[k], 'urias'), priviti = h('p', { class: 'nota' }, 'Priviți ecranul mare.');
      if (k === PAS.incalzire) return h('div', { class: 'spus-tel' }, semnul, h('p', {}, spune[k][0]), h('h2', {}, INCALZIRI[tu.incalzire] + '!'));
      if (k === PAS.puncte && !b) return h('div', { class: 'spus-tel' }, h('h2', { class: bine() ? 'bine' : '' }, v.vot === null ? 'Data viitoare, votează!' : bine() ? 'Ai ghicit!' : 'Te-a păcălit o carte falsă!'), h('div', { class: 'carte-mijloc mic' }, carte(p.carte)), h('p', { class: 'nota' }, spune[k][0]));
      const text = k === PAS.puncte ? [spune[k][b]].concat(b === 2 ? SPUNE.morala : []) : spune[k];
      return h('div', { class: 'spus-tel' }, semnul, text.map((t, i) => h('p', { class: i ? '' : 'tare' }, t)), priviti);
    };
    const viteza = TREI.continut.TUTORIAL[0] / tu.pasi[0]; // la probele grăbite
    return {
      get treaba() { return pas === PAS.vot; },
      el,
      schimba() { locuri.forEach((l, k) => l.classList.toggle('votata', v.vot === k)); },
      cadru() {
        const t = ora() - v.la;
        let k = 0;
        while (k < de.length - 1 && t >= de[k + 1]) k++;
        const ms = (t - de[k]) * viteza, b = k === PAS.puncte ? PUNCTE_LA.filter(x => ms >= x).length - 1 : 0;
        // telefoanele se aprind odată cu vitraliul de pe ecran, iar la încălzire clipesc cu el
        const c = (k === PAS.culoare && ms > 500) || k === PAS.cuvant || k === PAS.mima ? culoare : k === PAS.incalzire && ms > 1500 ? Math.floor(ms / 800) % 7 : null;
        if (c !== aprinsa) lampa(aprinsa = c);
        if (k === pas && b === bataie) return;
        pas = k;
        bataie = b;
        locuri = [];
        pune(el, arata(k, b));
        this.schimba();
        stinge();
        if (k === PAS.vot) vibreaza(60);
      },
    };
  },

  // Culisele, pentru echipa de pe scenă: întâi se trage la sorți, apoi cine mimează alege cartea, apoi fiecare dă indiciul lui.
  culise() {
    const sc = v.scena, eMima = am('mima');
    if (!v.peScena) return { el: priviti(`Urcă pe scenă ${echipa(sc.echipa).nume}`, h('p', {}, zi('Când apar indiciile, ghicești cartea.', 'Când apar indiciile, voi ghiciți cartea.'))) };
    const titlu = () => h('h2', {}, solo() ? 'Tu dai indiciile!' : eMima ? (multi() ? 'Voi mimați!' : 'Tu mimezi!') : v.rol.length ? `Tu dai ${lista(v.rol.map(t => FACE[t]))}!` : 'Ajută-ți colegii!');
    const sfat = () => h('p', { class: 'sfatul' }, zi('Nici prea ușor, nici prea greu: iei puncte doar dacă ghicesc unii, nu toți.', 'Nici prea ușor, nici prea greu: luați puncte doar dacă ghicesc unele echipe, nu toate.'));
    const toana = sc.toana && (sc.toana.coleg || am(sc.toana.la)) ? sc.toana : null; // regula regelui, la cine trebuie s-o țină
    let atinsa = null, gata = false, unelte = [];
    const buton = h('button', { type: 'button', class: 'mare', onclick: e => fa('alege', { carte: atinsa }, e.currentTarget) });
    const lamureste = () => { buton.disabled = !atinsa; pune(buton, atinsa ? (multi() ? 'Pe aceasta o mimăm' : 'Pe aceasta o mimez') : 'Atinge întâi o carte'); };
    // cartea și ce indicii s-au dat până acum, ca toată echipa să se potrivească
    const indiciile = bloc(() => [cartea(v.carte), h('ul', {}, ['culoare', 'cuvant', 'sunet'].filter(t => sc[t].length).map(t => {
      const x = v.dat[t], cine = sc[t][0];
      return h('li', { class: x ? 'dat' : '' }, semn(t), x ? h('b', {}, t === 'culoare' ? [h('i', { class: 'pata', style: '--c:' + HEXURI[x.v] }), NUME_CULORI[x.v]] : t === 'cuvant' ? '„' + x.v + '”' : sunetul(x.v)) : h('span', {}, cine === eu() ? DE_LA[t][0] : dinScena(cine).nume + DE_LA[t][1]));
    }), h('li', {}, semn('mima'), h('span', {}, eMima ? (multi() ? 'mimați voi' : 'mimezi tu') : `mimează ${mimii()}`)))]);
    const deDat = bloc(() => {
      unelte = v.treburi.map(t => ({ t, cere: h('p', { class: 'cere' }), ...UNELTE[t]() }));
      return unelte.map(u => [u.cere, u.el]);
    });
    const panou = bloc(stadiu => {
      if (stadiu === 'sorti') return h('div', { class: 'sus' }, h('h2', {}, solo() ? 'Urci pe scenă!' : 'Se trage la sorți!'), h('p', {}, solo() ? 'Dai toate cele trei indicii.' : 'Ecranul mare arată cine ce face.'));
      if (stadiu === 'alege' && eMima) {
        const locuri = v.oferta.map(id => { const l = alegere(id, { f: () => { atinsa = id; locuri.forEach((x, i) => x.classList.toggle('votata', v.oferta[i] === id)); lamureste(); } }); l.appendChild(h('p', {}, CARTE[id].alt)); return l; });
        lamureste();
        return [titlu(), h('p', {}, solo() ? 'Alege o carte. N-o arăta nimănui!' : multi() ? 'Alegeți împreună cartea echipei. N-o arătați celorlalte echipe!' : 'Alege cartea echipei. N-o arăta celorlalte echipe!'), panglica(toana), h('div', { class: 'mana oferta' }, locuri), buton];
      }
      if (stadiu === 'alege') return [titlu(), h('p', {}, h('b', {}, mimii()), multi() ? ' aleg întâi una dintre cărțile acestea. Șoptește-le părerea ta!' : ' alege întâi una dintre cărțile acestea. Șoptește-i părerea ta!'), panglica(toana), h('div', { class: 'mana oferta' }, v.oferta.map(id => h('div', { class: 'loc' }, cartea(id, 'intreaga'), h('p', {}, CARTE[id].alt))))];
      return [titlu(), h('p', {}, `Pe carte: ${CARTE[v.carte].alt}.`), h('div', { class: 'indiciile' }, indiciile.el), panglica(toana), deDat.el, eMima ? h('p', { class: 'cere' }, multi() ? 'Pregătiți mima: arătați doar o parte din desen.' : 'Pregătește mima: arată doar o parte din desen.') : null, sfat()];
    });
    return {
      get treaba() { return gata; },
      el: h('section', { class: 'faza culise' }, panou.el),
      schimba() {
        panou.arata(!gata && !v.carte ? 'sorti' : v.carte ? 'da' : 'alege', !gata && !v.carte ? 'sorti' : v.carte ? 'da' : 'alege');
        if (!v.carte) return;
        indiciile.arata(JSON.stringify([v.dat, v.scena.oameni]));
        deDat.arata(v.treburi.join());
        for (const u of unelte) { u.arata(v.dat[u.t]); pune(u.cere, v.dat[u.t] ? DAT[u.t] : [v.rol.includes(u.t) ? '' : dinScena(sc[u.t][0]).nume + ' lipsește. ', CERE[u.t]]); }
      },
      cadru() {
        if (!gata && ora() >= v.la + sc.sorti) { gata = true; this.schimba(); stinge(); vibreaza(60); } // rolul iese la iveală odată cu ecranul mare
        if (eMima && atinsa && !v.carte && !v.pauza && v.pana - ora() < 900) { const c = atinsa; atinsa = null; iute('alege', { carte: c }); } // s-a dus timpul: rămâne cartea atinsă
      },
    };
  },

  // Indiciile apar pe ecranul mare, apoi se mimează. Sala privește; telefoanele ei țin culoarea.
  indicii() {
    if (!v.peScena) return salaAprinsa();
    if (!am('mima')) return { el: priviti('Indiciile voastre', h('p', {}, 'Apar pe ecranul mare, unul câte unul.')) };
    return { treaba: true, el: h('section', { class: 'faza sus mimez' }, h('h2', {}, multi() ? 'Veniți în față!' : 'Vino în față!'), h('p', {}, multi() ? 'Întâi apar indiciile, apoi mimați.' : 'Întâi apar indiciile, apoi mimezi.'), panglica(toanaMimei()), h('div', { class: 'carte-mijloc' }, carte(v.carte)), h('p', { class: 'ce-arat' }, CARTE[v.carte].alt)) };
  },
  mima() {
    if (!v.peScena) return salaAprinsa();
    if (am('mima')) return { treaba: true, el: h('section', { class: 'faza sus mimez' }, h('h2', {}, multi() ? 'Mimați!' : 'Mimează!'), h('p', {}, multi() ? 'Lăsați telefoanele jos: aveți nevoie de mâini.' : 'Lasă telefonul jos: ai nevoie de mâini.'), panglica(toanaMimei()), h('div', { class: 'carte-mijloc' }, carte(v.carte)), h('p', { class: 'ce-arat' }, CARTE[v.carte].alt)) };
    const x = v.scena.dat.sunet;
    if (!x || !am('sunet')) return { el: priviti(`Mimează ${mimii()}`, h('p', {}, 'Voi știți cartea. Niciun cuvânt, niciun semn!')) };
    let apasat = 0; // ecranul mare repetă sunetul cel mult de trei ori pe secundă
    const b = clapa({ class: 'suna' }, () => { if (Date.now() - apasat < 360) return; apasat = Date.now(); b.classList.remove('bate'); void b.offsetWidth; b.classList.add('bate'); vibreaza(18); iute('suna', {}); }, h('i', { class: 'emo' }, SUNETE[x.v].e), h('b', {}, SUNETE[x.v].nume));
    return { treaba: true, el: h('section', { class: 'faza sus' }, h('h2', {}, 'Sunetul e la tine'), h('p', {}, `Apasă și se aude iar în sală, cât mimează ${mimii()}.`), b), cadru() { b.disabled = ora() < v.la + v.scena.start; } };
  },

  momeala() {
    if (!v.momeala) return { el: priviti('Se pun cărțile false', h('p', {}, zi('Ceilalți caută cărți care se potrivesc cu indiciile tale. Nu te trăda!', 'Celelalte echipe caută cărți care se potrivesc cu indiciile voastre. Nu vă trădați!'))) };
    const cate = v.momeala.cate;
    let alese = (v.momeala.alese[eu()] || []).slice();
    const locuri = v.momeala.carti.map(id => alegere(id, { eticheta: 'alegerea ta', f: () => {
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
      pune(spune, alese.length < cate ? `${cate > 1 ? (alese.length ? 'Încă una care' : 'Două care să') : 'Una care să'} se ${cate > 1 && alese.length ? 'potrivește' : 'potrivească'} cu indiciile, ca să-i păcălească pe ceilalți.` : solo() ? 'Gata! Te poți răzgândi cât mai e timp.' : `Gata! Echipa pune ${cate > 1 ? 'cărțile alese' : 'cartea aleasă'} de cei mai mulți. Te poți răzgândi.`);
    }
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(v.scena.dat), h('h2', {}, cate > 1 ? 'Alege două cărți false' : 'Alege o carte falsă'), spune, h('div', { class: 'mana' }, locuri)), schimba: deseneaza };
  },

  vot() {
    const m = v.masa;
    if (v.direct) { // echipa de pe scenă vede voturile pe măsură ce vin
      const randuri = m.carti.map((id, k) => h('li', { class: k === v.real ? 'noi' : '' }, h('span', { class: 'lit' }, LITERE[k]), carte(id), h('div', {}, h('i'), k === v.real ? h('span', {}, 'cartea adevărată') : null), h('b')));
      return { el: h('section', { class: 'faza' }, h('h2', {}, zi('Nu te trăda!', 'Nu vă trădați!')), h('p', {}, zi('Doar tu vezi voturile. Cel mai bine e să ghicească unii, nu toți.', 'Doar voi vedeți voturile. Cel mai bine e să ghicească unele echipe, nu toate.')), h('ul', { class: 'direct' }, randuri)),
        schimba() { const tot = Math.max(4, v.direct.reduce((a, b) => a + b, 0)); randuri.forEach((r, k) => { r.querySelector('i').style.width = v.direct[k] / tot * 100 + '%'; r.querySelector('b').textContent = v.direct[k]; }); } };
    }
    const spune = h('p');
    const locuri = m.carti.map((id, k) => {
      const aMea = v.aleNoastre.includes(k);
      return alegere(id, { litera: LITERE[k], clasa: aMea ? 'anoastra' : '', oprit: aMea, eticheta: aMea ? zi('pusă de tine', 'pusă de voi') : 'votul tău', f: e => fa('vot', { k }, e.currentTarget) });
    });
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(v.scena.dat), h('h2', {}, 'Care e cartea adevărată?'), spune, h('div', { class: 'mana n' + m.carti.length }, locuri)),
      schimba() {
        locuri.forEach((l, k) => { l.classList.toggle('votata', v.vot === k); pune(l.querySelector('.cine'), Object.keys(v.voturi).filter(p => p !== eu() && v.voturi[p] === k).map(p => om(coleg(p), culoareaMea()))); });
        if (solo()) pune(spune, v.vot === null ? 'Atinge-o pe cea care se potrivește cu indiciile.' : `Ai votat ${LITERE[v.vot]}. Te poți răzgândi cât mai e timp.`);
        else if (v.raspuns === null) pune(spune, 'Sfătuiți-vă și votați toți. Contează cartea cu cele mai multe voturi.');
        else pune(spune, 'Răspunsul echipei: ', h('b', { class: 'raspunsul' }, LITERE[v.raspuns]), v.egal ? '. Sunteți la egalitate, așa că rămâne cartea votată prima.' : v.vot === null ? '. Votează și tu!' : '. Îl puteți schimba cât mai e timp.');
      } };
  },

  dezvaluire() {
    const m = v.masa, r = v.rezultat;
    let batai = v.aplauze || 0, deTrimis = 0, timer = null, aratat = false;
    const cat = h('span', {}, '');
    const palme = v.peScena ? null : h('button', { type: 'button', class: 'palme', onclick: () => {
      if (batai >= 10) return;
      batai++;
      deTrimis++;
      palme.classList.remove('bate');
      void palme.offsetWidth;
      palme.classList.add('bate');
      scrie();
      if (!timer) timer = setTimeout(() => { const n = deTrimis; deTrimis = 0; timer = null; fa('aplauze', { n }); }, 320);
    } }, h('i', {}, '👏'), h('b', {}, 'Aplauze pentru mimă!'), cat);
    const scrie = () => { pune(cat, batai >= 10 ? 'Ajunge, s-a auzit!' : batai ? `${batai} din 10` : 'Apasă! Mima cea mai aplaudată ia un titlu la sfârșit.'); };
    scrie();
    const el = priviti('Priviți ecranul mare', h('p', {}, 'Întâi ies la iveală cărțile false, apoi cea adevărată.'));
    const echipe = n => (solo() ? cuDe(n, 'om', 'oameni') : cuDe(n, 'echipă', 'echipe'));
    // Ce s-a întâmplat, spus echipei tale: titlul, lămurirea și de unde vin punctele din carte.
    function vestea() {
      if (r.cum === 'gol') return ['N-a votat nimeni', 'De data aceasta, nimeni nu ia puncte.'];
      if (v.peScena) {
        if (r.cum === 'unele') return ['Exact cum trebuie!', `${r.gasit === 1 ? 'A ghicit' : 'Au ghicit'} ${echipe(r.gasit)} din ${r.total}.`, 'Pentru indicii'];
        return r.cum === 'toate' ? ['Prea ușor!', `Au ghicit ${zi('toți, așa că nu iei nimic.', 'toate echipele, așa că nu luați nimic.')}`] : ['Prea greu!', `N-a ghicit ${zi('nimeni, așa că nu iei nimic.', 'nicio echipă, așa că nu luați nimic.')}`];
      }
      if (r.raspuns === null) return [zi('N-ai votat', 'N-ați votat'), zi('Data viitoare, alege cât mai e timp.', 'Data viitoare, alegeți cât mai e timp.')];
      const alCui = m.ale[r.raspuns], tu = v.vot === null || solo() ? '' : v.vot === r.real && r.raspuns !== r.real ? ' Tu ai avut dreptate, dar echipa a ales altceva.' : v.vot !== r.real && r.raspuns === r.real ? ' Te-a scăpat echipa: tu votaseși altceva.' : '';
      if (r.raspuns === r.real) return [zi('Ai ghicit!', 'Ați ghicit!'), (r.cum === 'toate' ? zi('Au ghicit toți, deci a fost prea ușor.', 'Au ghicit toate echipele, deci a fost prea ușor.') : `Cartea adevărată era ${LITERE[r.real]}.`) + tu, r.cum === 'toate' ? zi('Au ghicit toți', 'Au ghicit toate') : 'Pentru cartea ghicită', true];
      return [zi('Te-a păcălit o carte falsă!', 'V-a păcălit o carte falsă!'), (alCui === null ? `Cartea ${LITERE[r.raspuns]} era pusă de joc.` : `Cartea ${LITERE[r.raspuns]} era de la\u00a0${laEi(echipa(alCui))}.`) + tu, 'N-a ghicit nimeni'];
    }
    function arata() {
      const p = r.plus, [titlu, text, dePe, bine] = vestea();
      const rand = (t, n) => (n ? h('li', {}, h('span', {}, t), h('b', {}, plus(n))) : null);
      pune(el, h('h2', { class: bine || (v.peScena && r.cum === 'unele') ? 'bine' : '' }, titlu), h('p', {}, text),
        h('ul', { class: 'socoteala' }, rand(dePe, p.carte), rand(solo() ? `${cuDe(p.momeli, 'om păcălit', 'oameni păcăliți')} de cartea ta falsă` : `${cuDe(p.momeli, 'echipă păcălită', 'echipe păcălite')} de cartea voastră falsă`, p.momeli),
          h('li', {}, h('span', {}, zi('Runda aceasta', v.echipa.nume)), h('b', {}, plus(p.tot)))), palme);
    }
    return { el, cadru() { if (!aratat && ora() >= v.dezvaluit) { aratat = true; arata(); vibreaza(40); } } };
  },

  clasament() {
    const l = inOrdine(v.echipe), eu1 = l.find(e => e.nr === v.echipa.nr), loc = 1 + l.findIndex(e => laEgal(e, eu1));
    return { el: priviti(`Locul ${loc} din ${l.length}`, h('ul', { class: 'socoteala clas' }, l.map(e => h('li', { class: e.nr === v.echipa.nr ? 'noi' : '', style: '--b:' + e.culoare }, h('span', {}, e.nume), h('b', {}, e.puncte)))), v.tura === 1 && v.ture > 1 ? h('p', {}, 'În tura următoare, fiecare scenă primește o poruncă ciudată de la rege.') : null) };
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
              deschideFoaia(h('div', { class: 'lista-foaie' }, h('div', { class: 'centru' }, om(p, e.culoare, 'urias')), h('h2', {}, `Să vină ${p.nume} la voi?`), h('p', {}, `Acum joacă la ${laEi(e)}.`), h('button', { type: 'button', class: 'mare', onclick: async x => { if (await fa('cheama', { jucator: p.id }, x.currentTarget)) inchideFoaia(); } }, 'Da, să vină!')));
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
    const TITLU = { mima: 'Mima serii', cuvant: 'Cuvântul serii', ochi: 'Ochiul ager', vulpe: 'Vulpea serii' };
    const l = inOrdine(v.echipe), intai = l.filter(e => laEgal(e, l[0])), nimic = !l[0].puncte;
    return { el: h('section', { class: 'faza sus' }, h('h2', { class: v.loc === 1 && !nimic ? 'bine' : '' }, nimic ? 'Fără puncte de data aceasta' : v.loc > 1 ? `Locul ${v.loc} din ${v.din}` : intai.length > 1 ? 'Egalitate pe primul loc!' : zi('Ai câștigat!', 'Ați câștigat!')),
      nimic || (v.loc === 1 && intai.length < 2) ? null : h('p', {}, `${solo() && intai.length < 2 ? 'A câștigat' : 'Au câștigat'} ${lista(intai.map(e => e.nume))}, cu ${cuDe(l[0].puncte, 'punct', 'puncte')}.`),
      v.titluri.length ? h('ul', { class: 'titluri' }, v.titluri.map(t => h('li', {}, TITLU[t]))) : null,
      v.voturi ? h('p', {}, `${v.gasite === 0 ? 'N-ai găsit nicio carte' : 'Ai găsit ' + cuDe(v.gasite, 'carte', 'cărți')} din ${v.voturi}.`) : null,
      v.gazda ? h('button', { type: 'button', class: 'mare', onclick: e => fa('gazda', { ce: 'nou' }, e.currentTarget) }, 'Jucăm iar') : h('p', { class: 'nota' }, 'Dacă mai jucați o dată, rămâi pe pagina aceasta.')) };
  },
};

// Telefoanele celor din sală se fac în culoarea aleasă de echipă, din clipa în care se aprinde vitraliul.
function salaAprinsa() {
  let c = null;
  return {
    el: h('section', { class: 'faza sala-aprinsa' }, h('p', {}, h('b', {}, 'Priviți în față!'), h('span', {}, 'N-ai nimic de apăsat. Telefonul arată culoarea aleasă de echipă.'))),
    cadru() {
      const x = v.faza === 'mima' || ora() - v.la >= v.scena.apar.culoare ? v.scena.dat.culoare.v : null;
      if (x !== c) lampa(c = x);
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
