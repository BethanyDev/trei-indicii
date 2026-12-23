'use strict';
// Telefonul fiecărui jucător: intrarea în tabără, treaba de pe scenă (cartea, culoarea, cuvântul, sunetul, mima), cartea
// falsă și votul. Cât se dau indiciile, telefoanele celor din sală se fac în culoarea aleasă de echipă. Când povestea e pe
// ecranul mare, telefonul tace și trimite privirea acolo. Mesajele stau pe un sul, scrise de pană, ca pe ecranul mare.
(() => {
if (LEGATURA.rol() !== 'telefon') return;
const app = document.getElementById('aplicatie');
document.body.className = 'telefon';
document.body.appendChild(h('div', { class: 'umbra' }));
document.body.appendChild(h('div', { class: 'rama-tel' })); // rama sculptată stă pe loc, iar pagina curge pe sub ea
const HEXURI = SCENA.HEXURI, CHEI_CULORI = Object.keys(CULORI);
const { PILDE, INCALZIRI, PAS, PUNCTE_LA } = TREI.continut;

// Un telefon de probă își ține sesiunea doar în fereastra lui, ca să poți deschide mai multe deodată.
const PROBA = /^proba(\d*)$/.exec(new URLSearchParams(location.search).get('telefon') || '');
const SESIUNE = 'trei-sesiune' + (PROBA ? '-' + PROBA[1] : '');
let camara = null;
try { camara = PROBA ? sessionStorage : localStorage; } catch (e) { camara = null; }
let ses = tine.ia(SESIUNE, camara);
let v = null; // starea de acum
let f = null; // faza de pe ecran: { el, schimba(), cadru(t), treaba: are ceva de făcut?, mana: cărțile iau tot telefonul? }
let cap = null;
let cheia = '';

// ——— limba ———
// Telefonul vorbește în limba aleasă pe el. Cine n-a ales niciuna o are întâi pe cea din codul QR, apoi mereu pe a gazdei.
const CHEIE_LIMBA = 'trei-limba-tel';
let limbaMea = PROBA ? null : tine.ia(CHEIE_LIMBA);
if (limbaMea && LIMBI[limbaMea]) alegeLimba(limbaMea); else limbaMea = null;
const limbile = dupa => h('div', { class: 'limbi-tel' }, Object.keys(LIMBI).map(l => h('button', { type: 'button', class: 'dala' + (l === limbaDeAcum() ? ' ales' : ''), lang: l, onclick: () => {
  limbaMea = l;
  if (!PROBA) tine.pune(CHEIE_LIMBA, l);
  alegeLimba(l);
  dupa();
} }, LIMBI[l])));

async function porneste() {
  let info;
  try { info = await LEGATURA.pregateste('telefon'); } catch (e) { pune(app, asteapta(e.message)); return; }
  if (info.faraCod) { formularCod(); return; }
  if (ses && (ses.camera || null) !== (LEGATURA.camera || null)) ses = null; // sesiune din alt joc
  if (ses) conecteaza(); else formular();
  setTimeout(() => adu(['ferestre/mici/stins', 'rama-mica', 'sul/pana'].concat(SCENA.FERESTRE.map(c => 'ferestre/mici/' + c))), 3000);
  requestAnimationFrame(function bucla(t) {
    if (cap) cap.cadru();
    if (f && f.cadru) f.cadru(t);
    requestAnimationFrame(bucla);
  });
}

// ——— mesajele ———
// Pe un sul, scrise de pană: titlul și rândurile. Listele și butoanele de pe el se văd de la început.
function mesajul(clasa, ...copii) {
  const s = sul(clasa, copii);
  PANA.scrie(Array.from(s.lastChild.children).filter(x => /^(H2|P)$/.test(x.tagName)), { dupa: /\bgata\b/.test(clasa) ? 60 : 460, iute: 85, cel_mult: 850 });
  return s;
}
const priviti = (titlu, ...rest) => h('section', { class: 'faza sus' }, mesajul('', h('h2', {}, titlu), rest));
const asteapta = text => h('section', { class: 'faza sus' }, mesajul('', h('p', {}, text)));

// ——— intrarea ———
function formularCod(scris) {
  const camp = h('input', { type: 'text', maxlength: '12', placeholder: 'ABCD-1234', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go' });
  camp.value = scris || '';
  pune(app, h('form', {
    class: 'formular',
    onsubmit: e => {
      e.preventDefault();
      const cod = LEGATURA.normalizeazaCod(camp.value);
      if (!cod) { arataMesaj(L('Codul are 8 litere și cifre, ca pe ecranul mare.', 'The code has 8 letters and digits, as shown on the big screen.')); camp.focus(); return; }
      const intrebarea = `?telefon&l=${limbaDeAcum()}`, aici = location.search === intrebarea;
      location.replace(`./${intrebarea}#${cod}`);
      if (aici) location.reload(); // s-a schimbat doar codul, iar pentru el browserul nu încarcă pagina din nou
    },
  }, sigla('mici/logo'), limbile(() => formularCod(camp.value)), h('label', {}, L('Codul de pe ecranul mare', 'The code on the big screen'), camp), h('button', { class: 'mare', type: 'submit' }, L('Intră', 'Enter')),
  h('p', { class: 'nota' }, L('Nu e deschis încă niciun ecran mare? ', 'No big screen open yet? '), h('a', { href: './?ecran' }, L('Deschide-l aici', 'Open one here')), L(', pe un calculator ori pe un televizor.', ', on a computer or a TV.'))));
}

function formular(mesaj, scris) { // mesaj: funcție, ca să se poată spune din nou în cealaltă limbă
  f = null;
  cap = null;
  cheia = '';
  document.body.classList.remove('in-joc', 'privesc', 'cu-timp', 'cu-mana');
  lampa(null);
  let animal = null;
  const nume = h('input', { type: 'text', maxlength: '16', placeholder: L('Numele tău', 'Your name'), autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done' });
  const detalii = h('p', { class: 'detalii' }, L('Fiecare animal are o poveste.', 'Every animal has a story.'));
  const grila = h('div', { class: 'animale' }, ANIMALE.map(a => h('button', { type: 'button', class: 'dala animal', 'data-id': a.id, onclick: () => alege(a.id) }, desenAnimal(a.id), h('span', {}, a.scurt))));
  const alege = id => {
    const a = ANIMAL[id];
    if (!a) return;
    animal = id;
    for (const b of grila.children) b.classList.toggle('ales', b.dataset.id === id);
    pune(detalii, h('b', {}, a.nume), ': ', a.poveste, ' ', h('i', {}, a.ref));
  };
  const profil = scris || (PROBA ? { nume: L('Proba ', 'Trial ') + (1 + Math.floor(Math.random() * 98)), animal: ANIMALE[Math.floor(Math.random() * ANIMALE.length)].id } : tine.ia('trei-profil'));
  if (profil) { nume.value = profil.nume || ''; alege(profil.animal); }
  const buton = h('button', { class: 'mare', type: 'submit' }, L('Intră în joc', 'Join the game'));
  pune(app, h('form', {
    class: 'formular',
    onsubmit: async e => {
      e.preventDefault();
      if (!nume.value.trim()) { arataMesaj(L('Scrie-ți numele.', 'Type your name.')); nume.focus(); return; }
      if (!animal) { arataMesaj(L('Alege-ți un animal.', 'Choose an animal.')); return; }
      buton.disabled = true;
      pune(buton, L('Intru…', 'Joining…'));
      try {
        ses = await LEGATURA.intra(nume.value, animal);
        tine.pune(SESIUNE, ses, camara);
        if (!PROBA) tine.pune('trei-profil', { nume: nume.value.trim(), animal });
        conecteaza();
      } catch (err) {
        arataMesaj(err.message);
        buton.disabled = false;
        pune(buton, L('Intră în joc', 'Join the game'));
      }
    },
  }, sigla('mici/logo'), limbile(() => formular(mesaj, { nume: nume.value, animal })), mesaj ? sul('gata avizul', h('p', {}, mesaj())) : null, h('label', {}, L('Cum te cheamă?', 'What’s your name?'), nume), h('p', { class: 'eticheta' }, L('Alege-ți animalul', 'Choose your animal')), grila, detalii, buton));
}

function conecteaza() {
  cheia = '';
  v = null;
  const s = asteapta(L('Intru în tabără…', 'Entering the camp…'));
  pune(app, s);
  setTimeout(() => { if (!v && s.parentNode) pune(app, asteapta(L('Nu găsesc încă ecranul mare. Verifică dacă e deschis; eu tot încerc.', 'I can’t find the big screen yet. Check that it is open; I’ll keep trying.'))); }, 12000);
  LEGATURA.deschideJucator(ses, {
    stare: laStare,
    legat: da => anunta('legatura', !da, L('S-a întrerupt legătura. Reîncerc…', 'Connection lost. Trying again…')),
    necunoscut: motiv => {
      anunta('legatura', false);
      anunta('pauza', false);
      document.body.classList.remove('pe-pauza');
      tine.pune(SESIUNE, null, camara);
      ses = null;
      v = null;
      inchideFoaia();
      formular(motiv === 'scos' ? () => L('Gazda te-a scos din tabără. Poți intra din nou.', 'The host removed you from the camp. You can join again.') : () => L('Jocul a pornit din nou. Mai intră o dată.', 'The game has restarted. Please join again.'));
    },
  });
}

// ——— starea nouă ———
function laStare(nou) {
  const vechi = v;
  v = nou;
  seteazaCeas(v.acum);
  if (!limbaMea && LIMBI[v.limba] && v.limba !== limbaDeAcum()) { alegeLimba(v.limba); cheia = ''; }
  numeleEchipelor(v.echipe, v.echipa);
  document.body.classList.add('in-joc');
  const k = v.faza === 'tabara' ? 'tabara' : v.faza + v.nr + (v.echipa ? v.echipa.nr : '-');
  if (k !== cheia) {
    cheia = k;
    inchideFoaia();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    cap = antet();
    f = v.faza !== 'tabara' && !v.echipa ? { el: priviti(L('Intri imediat', 'You’ll be in shortly'), h('p', {}, L('Te așez într-o echipă de la runda următoare.', 'You’ll be placed in a team from the next round.'))) } : FAZE[v.faza]();
    pune(app, cap.el, f.el);
    scrollTo(0, 0);
    lampa(null); // fazele care luminează sala o aprind iar, la primul cadru
    if (vechi && f.treaba) vibreaza(60);
  }
  if (f.schimba) f.schimba();
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  anunta('pauza', !!v.pauza, L('Pauză', 'Paused'));
  stinge();
}
// Telefonul se face în culoarea scenei (ori la loc, cu null).
function lampa(c) { document.body.classList.toggle('lampa', c !== null); document.body.style.setProperty('--in', c === null ? '' : HEXURI[c]); }
// Telefonul se stinge când povestea e pe ecranul mare. Când ai cărți în mână, rama sculptată se dă la o parte din fața lor.
function stinge() {
  document.body.classList.toggle('privesc', v.faza !== 'tabara' && !f.treaba);
  document.body.classList.toggle('cu-mana', v.faza !== 'tabara' && !!f.mana);
}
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
// Pleacă pe loc, fără să aștepte răspunsul și fără să se plângă.
const iute = (tip, d) => LEGATURA.trimite(ses, tip, { nr: v.nr, ...d }).catch(() => {});

// O bucată de pagină care se reface doar când i se schimbă cheia, ca să nu se piardă ce scrie ori trage omul.
function bloc(construieste) {
  const el = h('div', { class: 'bloc' });
  let k = null;
  return { el, arata(cheie, ...a) { if (cheie === k) return; k = cheie; pune(el, construieste(...a)); } };
}

// ——— sus, în arc: scutul echipei, numele și punctele; jos, cât timp mai e ———
function antet() {
  const e = v.echipa, b = v.eu.breasla;
  const secunde = h('b'), dunga = h('i'), puncte = h('span');
  const cuTimp = ['momeala', 'vot', 'chemare'].includes(v.faza) || (!!v.peScena && ['culise', 'mima'].includes(v.faza));
  document.body.classList.toggle('cu-timp', cuTimp);
  const echipaMea = e && e.breasla !== null ? e.nume : !e && b !== null ? BRESLE[b].nume : null, punct = () => h('i', {}, '·');
  const el = h('header', { class: 'antet' },
    h('div', { class: 'scutul' }, e ? pavaza({ ...e, animal: v.eu.animal }) : b !== null ? pavaza({ breasla: b }) : om(v.eu, culoareaMea())),
    h('p', { class: 'cine-sunt' }, h('b', {}, v.eu.nume), echipaMea ? [punct(), h('span', {}, echipaMea)] : null, e ? [punct(), puncte] : null),
    cuTimp ? h('div', { class: 'timp' }, h('div', {}, dunga), secunde) : null);
  let scris = null;
  return {
    el,
    cadru() {
      if (e) {
        // până nu se dezvăluie pe ecranul mare, punctele noi rămân secrete
        const p = v.echipa ? v.echipa.puncte - (v.faza === 'dezvaluire' && ora() < v.dezvaluit ? v.rezultat.plus.tot : 0) : 0;
        if (p !== scris) { scris = p; pune(puncte, cati(p, 'punct', 'puncte', 'point', 'points')); }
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

// ——— cartea mărită ———
let foaia = null;
function inchideFoaia() { if (foaia) { foaia.remove(); foaia = null; } }
function deschideFoaia(...copii) {
  inchideFoaia();
  foaia = h('div', { class: 'foaie', onclick: e => { if (e.target === foaia) inchideFoaia(); } }, copii);
  document.body.appendChild(foaia);
}
// Până vine desenul mare, în locul lui se vede cel mic.
const peDesenulMic = (x, id) => { x.style.background = `url(${ARTA}carti/mici/${id}.webp) 0 0/100% 100%`; };
// Cartea cât tot telefonul. Orice atingere o închide.
function mareste(id) {
  const c = carte(id, 'mari', true);
  peDesenulMic(c.firstChild, id);
  deschideFoaia(h('div', { class: 'carte-foaie' }, c), h('p', {}, L('Atinge oriunde ca să închizi.', 'Tap anywhere to close.')));
  foaia.onclick = inchideFoaia;
}
const vezi = () => L('Vezi cartea mare', 'See the card up close');
const cartea = (id, ...peste) => h('button', { type: 'button', class: 'mica', 'aria-label': vezi(), onclick: () => mareste(id) }, carte(id), peste);
// La cadre se măsoară de câteva ori pe secundă, nu mereu: telefonul se întoarce, bara browserului vine și pleacă.
const rar = f => { let nr = 0; return () => { if (++nr % 12 === 0) f(); }; };

// ——— mâna de cărți ———
// O singură carte în față, cât încape pe telefon; pe celelalte le aduci cu degetul, ca din mână. Dedesubt stau toate, în mic:
// o atingere o aduce pe oricare în față. Butonul e mereu pentru cartea din față. O atingere pe ea o arată cât tot telefonul.
//   o.numere: fiecare carte are floarea cu numărul ei     o.deLa: cartea cu care începe (altfel, trec toate prin fața ta, o dată,
//   până la o.intai: prima pe care o poți alege)
//   o.stare(k): { aleasa, oprita, cine: [oameni], scrie }  o.buton(k): { text, f, trimis }     o.sub(k): ce scrie sub cartea din față
const FARA_MISCARE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const NET_PUTIN = !!(navigator.connection && navigator.connection.saveData);
const GOL = 12, LUMINA = 18; // între cărți; cât loc are deasupra și dedesubt lumina cărții alese (vezi .sir, în stil.css)
function mana(ids, o) {
  const n = ids.length, sir = h('div', { class: 'sir' });
  const cine = () => h('span', { class: 'cine' }), numarul = k => (o.numere ? floare(k + 1) : null), numele = k => (o.numere ? L(`Cartea ${k + 1}: `, `Card ${k + 1}: `) : '') + CARTE[ids[k]].alt;
  const cartile = ids.map((id, k) => h('div', { class: 'una', onclick: () => { if (k === fata) mareste(id); else du(k); } }, h('div', { class: 'tot' }, carte(id, 'mari', false), numarul(k), cine(), h('span', { class: 'scrie' }))));
  const mici = n < 2 ? [] : ids.map((id, k) => h('button', { type: 'button', class: 'mica', 'aria-label': numele(k), onclick: () => du(k) }, carte(id), numarul(k), cine()));
  const buton = o.buton ? h('button', { type: 'button', class: 'mare', onclick: async () => { const b = o.buton(fata); if (!b || !b.f) return; lucreaza = true; scrieButonul(); await b.f(); lucreaza = false; scrieButonul(); } }) : null;
  const sub = o.sub ? h('p', { class: 'sub' }) : null, spre = i => Math.max(0, Math.min(n - 1, i)), locul = k => k * (lat + GOL);
  const intai = spre(o.intai || 0);
  let fata = o.deLa === undefined ? intai : spre(o.deLa), lat = 0, loc = '', alunec = null, tras = null, lucreaza = false;
  let cand = 0; // de când stă cartea în față; -1: i s-a adus deja desenul mare
  adauga(sir, [h('i', { class: 'gol' }), cartile, h('i', { class: 'gol' })]);

  function scrieButonul() {
    if (!buton) return;
    const b = o.buton(fata) || { text: '' };
    buton.disabled = !b.f || lucreaza;
    buton.classList.toggle('trimis', !!b.trimis);
    if (buton.textContent !== b.text) pune(buton, b.text);
  }
  // Cartea din față e atât de mare cât lasă locul rămas liber pe telefon.
  function masoara() {
    const l = sir.clientWidth, i = sir.clientHeight;
    if (!l || loc === l + 'x' + i) return;
    loc = l + 'x' + i;
    lat = Math.max(60, Math.floor(Math.min(l * (n > 1 ? 0.8 : 0.9), 430, (i - 2 * LUMINA - 6) / (o.numere ? 1.56 : 1.5)))); // floarea iese puțin sub carte
    sir.style.setProperty('--w', lat + 'px');
    if (!alunec) sir.scrollLeft = locul(fata);
  }
  function inFata(k) {
    fata = k;
    cand = 0;
    [cartile, mici].forEach(l => l.forEach((x, i) => x.classList.toggle('din-fata', i === k)));
    if (sub) pune(sub, o.sub(k));
    scrieButonul();
  }
  const masoaraRar = rar(masoara);
  function du(k, ms = 320) { sir.classList.add('liber'); alunec = { de: sir.scrollLeft, la: k, t: 0, ms }; }
  function opreste() { alunec = null; sir.classList.remove('liber'); }
  // cu mausul, pe telefonul de probă de lângă ecran: se trage la fel ca și cu degetul
  sir.addEventListener('pointerdown', e => { if (alunec) opreste(); if (e.pointerType === 'mouse' && n > 1) tras = { x: e.clientX, s: sir.scrollLeft, k: fata, da: false }; });
  sir.addEventListener('pointermove', e => {
    if (!tras) return;
    if (!tras.da && Math.abs(e.clientX - tras.x) > 6) { tras.da = true; sir.classList.add('liber'); if (sir.setPointerCapture) sir.setPointerCapture(e.pointerId); }
    if (tras.da) sir.scrollLeft = tras.s + tras.x - e.clientX;
  });
  const lasa = e => { if (tras && tras.da) { const d = tras.x - e.clientX; du(Math.abs(d) > 40 && fata === tras.k ? spre(tras.k + Math.sign(d)) : fata); setTimeout(() => { tras = null; }, 0); } else tras = null; };
  sir.addEventListener('pointerup', lasa);
  sir.addEventListener('pointercancel', lasa);
  sir.addEventListener('click', e => { if (tras && tras.da) { e.stopPropagation(); e.preventDefault(); } }, true); // după ce ai tras de ea, cartea nu se și deschide

  return {
    el: [sir, sub, n > 1 ? h('div', { class: 'toate' }, mici) : null, buton],
    care: () => fata,
    schimba() {
      const prima = !lat;
      masoara();
      if (prima && lat) {
        if (o.deLa === undefined && n > 1 && !FARA_MISCARE) { inFata(n - 1); sir.scrollLeft = locul(n - 1); du(intai, 420 + 130 * n); } else inFata(fata);
      }
      if (o.stare) ids.forEach((_, k) => {
        const s = o.stare(k);
        for (const x of [cartile[k].firstChild, mici[k]]) if (x) {
          x.classList.toggle('aleasa', !!s.aleasa);
          x.classList.toggle('oprita', !!s.oprita);
          pune(x.querySelector('.cine'), (s.cine || []).map(p => om(coleg(p), culoareaMea())));
        }
        pune(cartile[k].querySelector('.scrie'), s.oprita ? h('b', {}, s.scrie) : s.aleasa ? banda('', s.scrie) : null);
      });
      scrieButonul();
    },
    cadru(t) {
      masoaraRar();
      if (!lat) return;
      if (alunec) {
        if (!alunec.t) alunec.t = t;
        const p = Math.min(1, (t - alunec.t) / alunec.ms), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2;
        sir.scrollLeft = alunec.de + (locul(alunec.la) - alunec.de) * e;
        if (p >= 1) opreste();
      }
      const k = spre(Math.round(sir.scrollLeft / (lat + GOL)));
      if (k !== fata) inFata(k);
      else if (!cand) cand = t;
      else if (cand > 0 && t - cand > 260) { // desenul mare vine abia după ce cartea a stat puțin în față: la munte, netul e puțin
        cand = -1;
        const x = cartile[k].querySelector('.poza'), mare = new Image();
        if (NET_PUTIN || !x.src.includes('/mici/')) return;
        mare.onload = () => { peDesenulMic(x, ids[k]); x.src = mare.src; };
        mare.src = `${ARTA}carti/${ids[k]}.webp`;
      }
    },
  };
}
// Un rând care se scrie mai mic până încape pe lățimea telefonului.
function peUnRand(el) {
  el.style.fontSize = '';
  const are = el.clientWidth, cere = el.scrollWidth;
  if (are && cere > are) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * are / cere * 0.985).toFixed(1) + 'px';
}

// Regulile, scrise o dată: pentru echipe ori pentru cine joacă singur.
const REGULI = echipe => sul('gata reguli-scurt', h('details', { open: true }, h('summary', {}, L('Cum se joacă', 'How to play')), h('ul', {}, (echipe ? [
  ['ochi', L('Pe rând, câte o echipă vede o carte cu un desen. Doar ea!', 'Taking turns, one team at a time sees a card with a picture. Nobody else does!')],
  ['mima', L('Echipa dă trei indicii: o culoare, un cuvânt și o mimă. Sorții spun cine dă culoarea și cine cuvântul. De mimat, mimează toată echipa, în fața tuturor. Dacă sunteți cel puțin patru, unul dă și un sunet.', 'The team gives three clues: a color, a word and a mime. Lots decide who gives the color and who gives the word. The whole team does the mime, in front of everyone. If there are at least four of you, one also gives a sound.')],
  ['momeala', L('Celelalte echipe pun cărți false, care se potrivesc cu indiciile.', 'The other teams add false cards that fit the clues.')],
  ['vot', L('Apoi ghicesc care e cartea adevărată. Răspunsul echipei e cartea cu cele mai multe voturi.', 'Then they guess which card is the real one. A team’s answer is the card with the most votes.')],
  ['raspuns', L('Ghicesc doar unele echipe? Ele iau câte 3 puncte, iar echipa de pe scenă, tot 3. Ghicesc toate ori niciuna? Echipa de pe scenă nu ia nimic, iar celelalte iau câte 2.', 'Only some teams guess it? They get 3 points each, and the team on stage gets 3 too. All of them guess it, or none? The team on stage gets nothing, and the others get 2 each.')],
  ['raspuns', L('Mai luați un punct pentru fiecare echipă păcălită de cartea voastră falsă.', 'You also get a point for every team fooled by your false card.')],
] : [
  ['ochi', L('Pe rând, câte un om vede o carte cu un desen. Ceilalți, nu!', 'Taking turns, one person at a time sees a card with a picture. The others don’t!')],
  ['mima', L('Dă trei indicii: alege o culoare, scrie un cuvânt și mimează în fața tuturor.', 'That person gives three clues: picks a color, writes a word and mimes in front of everyone.')],
  ['momeala', L('Ceilalți pun cărți false, care se potrivesc cu indiciile.', 'The others add false cards that fit the clues.')],
  ['vot', L('Apoi fiecare votează cartea adevărată.', 'Then everyone votes for the card they think is real.')],
  ['raspuns', L('Ghicesc doar unii? Ei iau câte 3 puncte, iar cine a mimat, tot 3. Ghicesc toți ori nimeni? Cine a mimat nu ia nimic, iar ceilalți iau câte 2.', 'Only some guess it? They get 3 points each, and whoever mimed gets 3 too. Everyone guesses it, or no one? Whoever mimed gets nothing, and the others get 2 each.')],
  ['raspuns', L('Mai iei un punct pentru fiecare om păcălit de cartea ta falsă.', 'You also get a point for every person fooled by your false card.')],
]).map(([s, t]) => h('li', {}, semn(s), h('span', {}, t)))), h('p', { class: 'nota' }, L('Nu trebuie să știi Biblia: povestea cărții vine la sfârșit.', 'You don’t need to know the Bible: the story behind the card comes at the end.'))));
const plus = n => (n ? '+' + n : '0');
// Porunca regelui, cu pecetea ei. Se desface doar prima oară; dacă pagina se reface, e deja deschisă.
const panglica = (t, desfacuta) => (t ? sul((desfacuta ? 'gata ' : '') + 'cu-pecete', imagine('sul/mici/pecete', 'pecete'), h('p', { class: 'porunca' }, h('b', {}, L('Porunca regelui: ', 'The king’s order: ')), porunca(t))) : null);
const dinScena = id => v.scena.oameni.find(p => p.id === id) || { id, nume: '…' };
const multi = () => v.scena.mima.length > 1; // de mimat, mimează toată echipa; unul singur mimează doar când joacă fiecare pentru sine
const am = t => !!v.rol && v.rol.includes(t);
const toanaMimei = () => (v.scena.toana && v.scena.toana.la === 'mima' ? v.scena.toana : null);
const mimaScrisa = () => (v.scena.proba ? mimaInCuvinte(v.scena.proba) : null); // doar când mimează jucători de probă
// Indiciile echipei de pe scenă, pe scurt, pe un sul: vitraliul în culoarea aleasă, cuvântul și, dacă e, sunetul.
const sunetul = k => [desenSunet(k), ' ', SUNETE[k].nume.toLowerCase()];
const amintire = (d, mima) => sul('gata amintire', SCENA.vitraliu(d.culoare.v, '', true), h('div', {}, h('b', { class: 'cuvant' }, d.cuvant.v), h('span', {}, NUME_CULORI[d.culoare.v], d.sunet ? [' · ', sunetul(d.sunet.v)] : null, mima ? ' · ' + mima : null)));

// apasă pe loc, la atingere; tastatura merge și ea
function clapa(o, f1, ...copii) {
  let atins = 0;
  const b = h('button', { type: 'button', ...o, onpointerdown: e => { atins = Date.now(); e.preventDefault(); f1(b); }, onclick: () => { if (Date.now() - atins > 700) f1(b); } }, copii);
  return b;
}
// ——— uneltele de pe scenă: culoarea, cuvântul și sunetul. Fiecare se poate schimba cât mai e timp ———
const UNELTE = {
  culoare() {
    const l = CHEI_CULORI.map((_, i) => h('button', { type: 'button', onclick: () => alege(i) }, SCENA.vitraliu(i, '', true), h('span', {}, NUME_CULORI[i])));
    const arata = k => l.forEach((b, i) => b.classList.toggle('ales', i === k));
    const alege = async i => { arata(i); vibreaza(12); if (!await fa('culoare', { c: i })) arata(v.dat && v.dat.culoare ? v.dat.culoare.v : null); };
    return { el: h('div', { class: 'culori' }, l), arata: x => arata(x ? x.v : null) };
  },
  sunet() {
    const l = SUNETE.map((s, k) => h('button', { type: 'button', class: 'dala', onclick: () => alege(k) }, desenSunet(k), h('span', {}, s.nume)));
    const arata = k => l.forEach((b, i) => b.classList.toggle('ales', i === k));
    const alege = async k => { arata(k); vibreaza(12); if (!await fa('sunet', { k })) arata(v.dat && v.dat.sunet ? v.dat.sunet.v : null); };
    return { el: h('div', { class: 'sunete' }, l), arata: x => arata(x ? x.v : null) };
  },
  cuvant() {
    const camp = h('input', { type: 'text', maxlength: '16', placeholder: L('un singur cuvânt', 'a single word'), autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'send', 'aria-label': L('Cuvântul', 'The word'), oninput: () => scrie() });
    const b = h('button', { class: 'mare', type: 'submit' });
    let trimis = null; // cuvântul ajuns la ecran, așa cum l-a scris omul
    const scrie = () => { const la = trimis !== null && camp.value.trim() === trimis; b.disabled = la; b.classList.toggle('trimis', la); pune(b, la ? L('Trimis!', 'Sent!') : trimis === null ? L('Trimite cuvântul', 'Send the word') : L('Schimbă cuvântul', 'Change the word')); };
    scrie();
    return {
      el: h('form', { class: 'cuvantul', onsubmit: async e => { e.preventDefault(); const x = camp.value.trim(); if (await fa('cuvant', { text: x }, b)) { trimis = x; camp.blur(); } scrie(); } }, camp, b),
      arata(x) { if (x && trimis === null && !camp.value) { camp.value = trimis = x.v; scrie(); } }, // după o reîncărcare a paginii
    };
  },
};
const cere = t => ({ culoare: L('Ce culoare i se potrivește desenului?', 'Which color fits the picture?'), cuvant: L('Ce cuvânt i se potrivește desenului?', 'Which word fits the picture?'), sunet: L('Ce sunet i se potrivește desenului?', 'Which sound fits the picture?') })[t];
const dat = t => L({ culoare: 'Trimisă! O poți schimba cât mai e timp.' }[t] || 'Trimis! Îl poți schimba cât mai e timp.', 'Sent! You can change it while there is time.');
const deLa = (t, tu, nume) => ({ culoare: tu ? L('alegi tu culoarea', 'you pick the color') : L(`${nume} alege culoarea…`, `${nume} is picking the color…`), cuvant: tu ? L('scrii tu cuvântul', 'you write the word') : L(`${nume} scrie cuvântul…`, `${nume} is writing the word…`), sunet: tu ? L('alegi tu sunetul', 'you pick the sound') : L(`${nume} alege sunetul…`, `${nume} is picking the sound…`) })[t];

// ——— fazele ———
const FAZE = {
  tabara() {
    const unde = bloc(() => [h('h2', {}, v.bresle ? [L('Ești la ', 'You’re with '), laEi(BRESLE[v.eu.breasla])] : L('Ești în tabără', 'You’re in the camp')),
      h('p', {}, v.bresle ? (v.colegi.length ? [L('În echipă cu ', 'On your team: '), lista(v.colegi.map(p => p.nume)), '.'] : L('Deocamdată ai echipa doar pentru tine.', 'For now, you have the team all to yourself.')) : v.total < 3 ? L('Jocul merge de la trei oameni în sus. Mai cheamă pe cineva!', 'The game needs at least three people. Call someone over!') : L(`Sunteți ${v.total}, așa că fiecare joacă pentru sine. De la opt oameni în sus se fac echipe.`, `There are ${v.total} of you, so everyone plays for themselves. With eight or more, you play in teams.`)),
      v.total < 3 ? null : h('p', { class: 'nota' }, L('Jocul îl pornește gazda, de la calculator.', 'The host starts the game, from the computer.'))]);
    const schimb = bloc(() => (v.bresle ? h('div', { class: 'schimb-breasla n' + v.bresle }, h('p', { class: 'eticheta' }, L('Vrei în altă echipă?', 'Want a different team?')), h('div', {}, v.marimi.map((n, b) => h('button', { type: 'button', class: 'dala' + (b === v.eu.breasla ? ' ales' : ''), onclick: e => fa('muta', { breasla: b }, e.currentTarget) }, stema(b), h('span', {}, BRESLE[b].nume), h('b', {}, cati(n, 'om', 'oameni', 'person', 'people')))))) : null));
    const reguli = bloc(REGULI);
    let sarit = 0;
    const animal = clapa({ class: 'dala salut' }, b => {
      if (Date.now() - sarit < 500) return;
      sarit = Date.now();
      b.classList.remove('sare');
      void b.offsetWidth;
      b.classList.add('sare');
      vibreaza(20);
      iute('salut', {});
    }, h('i', { class: 'rotund' }, desenAnimal(v.eu.animal)), h('b', {}, L('Salută sala!', 'Say hello!')), h('span', {}, L('Animalul tău sare pe ecranul mare și își face glasul.', 'Your animal jumps on the big screen and makes its sound.')));
    return {
      el: h('section', { class: 'faza' }, unde.el, animal, schimb.el, reguli.el, limbile(() => { cheia = ''; laStare(v); })),
      schimba() {
        unde.arata(JSON.stringify([v.bresle, v.eu.breasla, v.colegi, v.total]));
        schimb.arata(JSON.stringify([v.bresle, v.marimi, v.eu.breasla]));
        reguli.arata(!!v.bresle, !!v.bresle);
        const nou = antet(); // echipa se poate schimba
        if (cap && cap.el.parentNode && cap.el.outerHTML !== nou.el.outerHTML) { cap.el.parentNode.replaceChild(nou.el, cap.el); cap = nou; }
      },
    };
  },

  // Tutorialul: aceleași cuvinte ca pe ecranul mare și un vot adevărat, tot pe o carte pe care n-o vezi dinainte.
  tutorial() {
    const tu = v.tutorial, spune = SPUNE[solo() ? 'singuri' : 'echipe'], p = PILDE[tu.pilda], culoare = CHEI_CULORI.indexOf(p.culoare);
    const de = tu.pasi.map((_, i) => tu.pasi.slice(0, i).reduce((a, b) => a + b, 0));
    const el = h('section', { class: 'faza tutorial' });
    let pas = -1, bataie = -1, cartile = null, aprinsa = null, desfacut = false;
    const bine = () => v.vot !== null && tu.carti[v.vot] === p.carte;
    const SEMN = ['ochi', 'culoare', 'cuvant', 'mima', 'momeala', 'vot', 'raspuns', 'mima'];
    const arata = (k, b) => {
      const peSul = (...c) => { const s = mesajul(desfacut ? 'gata' : '', c); desfacut = true; return s; }; // sulul se desface o dată; apoi pana scrie mai departe pe el
      if (k === PAS.vot) {
        desfacut = false;
        cartile = mana(tu.carti, { numere: true, deLa: v.vot === null ? undefined : v.vot, stare: i => ({ aleasa: v.vot === i, scrie: L('votul tău', 'your vote') }), buton: butonulDeVot(i => fa('vot', { k: i })) });
        // aici cărțile sunt pentru prima oară în mână, deci tot aici se spune cum se umblă cu ele
        return [amintire({ culoare: { v: culoare }, cuvant: { v: p.cuvant } }, p.mima), h('h2', {}, L('Care e cartea adevărată?', 'Which card is the real one?')), h('p', {}, L('Trage de cărți. Atinge una ca s-o mărești.', 'Swipe the cards. Tap one to enlarge it.')), cartile.el];
      }
      const semnul = semn(SEMN[k], 'urias');
      if (k === PAS.incalzire) return peSul(semnul, h('p', {}, spune[k][0]), h('h2', {}, INCALZIRI[tu.incalzire] + '!'));
      if (k === PAS.puncte && !b) return [peSul(h('h2', { class: bine() ? 'bine' : '' }, v.vot === null ? L('Data viitoare, votează!', 'Next time, vote!') : bine() ? L('Ai ghicit!', 'You guessed it!') : L('Te-a păcălit o carte falsă!', 'A false card fooled you!')), h('p', {}, spune[k][0])), h('div', { class: 'carte-mijloc mic' }, carte(p.carte))];
      const text = k === PAS.puncte ? [spune[k][b]].concat(b === 2 ? SPUNE.morala : []) : spune[k];
      return peSul(semnul, text.map((t, i) => h('p', { class: i ? '' : 'tare' }, t)), h('p', { class: 'nota' }, L('Priviți ecranul mare.', 'Look at the big screen.')));
    };
    const viteza = TREI.continut.TUTORIAL[0] / tu.pasi[0]; // la probele grăbite
    return {
      get treaba() { return pas === PAS.vot; },
      get mana() { return pas === PAS.vot; },
      el,
      schimba() { if (cartile) cartile.schimba(); },
      cadru(acum1) {
        if (cartile) cartile.cadru(acum1);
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
        cartile = null;
        el.className = 'faza tutorial ' + (k === PAS.vot ? 'mana-mare' : 'sus');
        pune(el, arata(k, b));
        this.schimba();
        stinge();
        if (k === PAS.vot) vibreaza(60);
      },
    };
  },

  // Culisele, pentru echipa de pe scenă: întâi se trage la sorți, apoi unul alege cartea, apoi fiecare dă indiciul lui. Cine
  // n-are de dat niciunul pregătește mima: în echipe, mimează toți.
  culise() {
    const sc = v.scena, eu1 = am('alege'), alt = sc.alege.map(id => dinScena(id).nume);
    if (!v.peScena) { const e = echipa(sc.echipa); return { el: priviti(L(`Urcă pe scenă ${e.nume}`, solo() ? `${e.nume} takes the stage` : `The ${e.nume} take the stage`), h('p', {}, zi(L('Când apar indiciile, ghicești cartea.', 'When the clues appear, you guess the card.'), L('Când apar indiciile, voi ghiciți cartea.', 'When the clues appear, you guess the card.')))) }; }
    const titlu = () => h('h2', {}, solo() ? L('Tu dai indiciile!', 'You give the clues!') : v.treburi.length ? L('Tu dai ', 'You give ') + lista(v.treburi.map(face)) + '!' : multi() ? L('Pregătiți mima!', 'Get the mime ready!') : L('Pregătește mima!', 'Get the mime ready!'));
    const sfat = () => h('p', { class: 'sfatul' }, zi(L('Nici prea ușor, nici prea greu: iei puncte doar dacă ghicesc unii, nu toți.', 'Not too easy, not too hard: you only get points if some guess it, but not all.'), L('Nici prea ușor, nici prea greu: luați puncte doar dacă ghicesc unele echipe, nu toate.', 'Not too easy, not too hard: you only get points if some teams guess it, but not all.')));
    // Porunca regelui, la cine trebuie s-o țină: cea despre mimă, la toată echipa; cea despre cuvânt, la cine îl scrie.
    const toana = sc.toana && (sc.toana.la === 'mima' || am(sc.toana.la)) ? sc.toana : null;
    let gata = false, trimisa = false, unelte = [], desfacuta = false, cartile = null, masurat = '';
    const poruncaMea = () => { const p = panglica(toana, desfacuta); desfacuta = true; return p; };
    // ce indicii s-au dat până acum, ca toată echipa să se potrivească
    const indiciile = bloc(() => h('ul', {}, ['culoare', 'cuvant', 'sunet'].filter(t => sc[t].length).map(t => {
      const x = v.dat[t], cine = sc[t][0];
      return h('li', { class: x ? 'dat' : '' }, semn(t), !x ? h('span', {}, deLa(t, cine === eu(), dinScena(cine).nume)) : t === 'cuvant' ? banda('cuvant', x.v) : h('b', {}, t === 'culoare' ? [h('i', { class: 'pata', style: '--c:' + HEXURI[x.v] }), NUME_CULORI[x.v]] : sunetul(x.v)));
    }), h('li', {}, semn('mima'), h('span', {}, multi() ? L('mimați toți', 'you all mime') : L('mimezi tu', 'you mime')))));
    const deDat = bloc(() => {
      unelte = v.treburi.map(t => ({ t, cere: h('p', { class: 'cere' }), ...UNELTE[t]() }));
      return unelte.map(u => [u.cere, u.el]);
    });
    // Cartea aleasă e atât de mare cât lasă restul. Cine n-are niciun indiciu de dat o vede cel mai mare, cu indiciile dedesubt.
    function potriveste() {
      const e = panou.el, cheie = [innerWidth, innerHeight, v.treburi, JSON.stringify(v.dat)].join();
      if (!v.carte || !gata || cheie === masurat || !e.clientWidth) return;
      masurat = cheie;
      const larg = !v.treburi.length, l = e.clientWidth, minim = l * (larg ? 0.5 : 0.42), maxim = l * (larg ? 0.92 : 0.56);
      const liber = () => innerHeight - 54 - e.getBoundingClientRect().bottom - (window.pageYOffset || 0);
      let w;
      const fie = x => { w = Math.floor(Math.max(minim, Math.min(maxim, x))); e.style.setProperty('--w', w + 'px'); };
      e.classList.toggle('larg', larg);
      e.classList.remove('strans');
      fie(minim);
      if (liber() < 0) e.classList.add('strans'); // pe telefoanele scunde, sfatul de la sfârșit lasă locul cărții
      for (let i = 0; i < 3; i++) fie(w + liber() / 1.5);
      // la început stă în față, cât tot telefonul, ca să vadă echipa care carte s-a ales; apoi se așază la locul ei
      e.style.setProperty('--k', Math.max(1, Math.min(l / w, (innerHeight - 110) / (1.5 * w))).toFixed(3));
    }
    const potrivesteRar = rar(potriveste);
    const panou = bloc(stadiu => {
      cartile = null;
      panou.el.className = 'bloc' + (stadiu === 'alege' ? ' mana-mare' : '');
      if (stadiu === 'sorti') return h('div', { class: 'sus' }, mesajul('', h('h2', {}, solo() ? L('Urci pe scenă!', 'You’re going on stage!') : L('Urcați pe scenă!', 'You’re going on stage!')), h('p', {}, solo() ? L('Dai toate cele trei indicii.', 'You give all three clues.') : L('Se trage la sorți cine ce face. Ecranul mare arată.', 'Lots decide who does what. Watch the big screen.'))));
      if (stadiu === 'alege') {
        cartile = mana(v.oferta, { sub: k => CARTE[v.oferta[k]].alt, buton: eu1 ? k => ({ text: multi() ? L('Pe aceasta o mimăm', 'We’ll mime this one') : L('Pe aceasta o mimez', 'I’ll mime this one'), f: () => fa('alege', { carte: v.oferta[k] }) }) : null });
        return [h('h2', {}, eu1 ? L('Tu alegi cartea!', 'You pick the card!') : alt.length > 1 ? L(`${lista(alt)} aleg cartea`, `${lista(alt)} are picking the card`) : L(`${alt[0]} alege cartea`, `${alt[0]} is picking the card`)),
          h('p', {}, eu1 ? zi(L('N-o arăta nimănui!', 'Don’t show it to anyone!'), L('N-o arăta celorlalte echipe!', 'Don’t show it to the other teams!')) : alt.length > 1 ? L('Șoptește-le care ți se pare cea mai bună.', 'Whisper which one you like best.') : L('Șoptește-i care ți se pare cea mai bună.', 'Whisper which one you like best.')), poruncaMea(), cartile.el];
      }
      // Cât ai un indiciu de dat, asta e treaba ta; apoi pregătești mima, cu toată echipa.
      return [titlu(), h('div', { class: 'indiciile' }, cartea(v.carte), indiciile.el), poruncaMea(), deDat.el,
        h('p', { class: 'cere' }, multi() ? L('Mimați cu toții. Hotărâți cine ce joacă: cineva poate fi copacul, barca ori vântul!', 'You all mime. Decide who plays what: someone can be the tree, the boat or the wind!') : L('Pregătește mima: arată doar o parte din desen.', 'Get the mime ready: show only part of the picture.')), sfat()];
    });
    return {
      get treaba() { return gata; },
      get mana() { return gata; },
      el: h('section', { class: 'faza culise' }, panou.el),
      schimba() {
        const stadiu = !gata && !v.carte ? 'sorti' : v.carte ? 'da' : 'alege';
        panou.arata(stadiu, stadiu);
        if (cartile) cartile.schimba();
        if (!v.carte) return;
        indiciile.arata(JSON.stringify([v.dat, v.scena.oameni]));
        deDat.arata(v.treburi.join());
        for (const u of unelte) { u.arata(v.dat[u.t]); pune(u.cere, v.dat[u.t] ? dat(u.t) : [v.rol.includes(u.t) ? '' : dinScena(sc[u.t][0]).nume + L(' lipsește. ', ' is away. '), cere(u.t)]); }
        potriveste();
      },
      cadru(t) {
        if (cartile) cartile.cadru(t);
        potrivesteRar();
        if (!gata && ora() >= v.la + sc.sorti) { gata = true; stinge(); this.schimba(); vibreaza(60); } // rolul iese la iveală odată cu ecranul mare
        if (eu1 && gata && cartile && !trimisa && !v.carte && !v.pauza && v.pana - ora() < 900) { trimisa = true; iute('alege', { carte: v.oferta[cartile.care()] }); } // s-a dus timpul: rămâne cartea din față
      },
    };
  },

  // Indiciile apar pe ecranul mare, apoi se mimează. Sala privește; telefoanele ei țin culoarea. Echipa are cartea pe telefon.
  indicii() {
    if (!v.peScena) return salaAprinsa();
    return cuCartea(multi() ? L('Veniți în față!', 'Come to the front!') : L('Vino în față!', 'Come to the front!'), multi() ? L('Întâi apar indiciile, apoi mimați.', 'First the clues appear, then you mime.') : L('Întâi apar indiciile, apoi mimezi.', 'First the clues appear, then you mime.'));
  },
  mima() {
    if (!v.peScena) return salaAprinsa();
    const x = am('sunet') ? v.scena.dat.sunet : null, titlu = multi() ? L('Mimați!', 'Mime!') : L('Mimează!', 'Mime!');
    if (!x) return cuCartea(titlu, multi() ? L('Lăsați telefoanele jos: aveți nevoie de mâini.', 'Put your phones down: you need your hands.') : L('Lasă telefonul jos: ai nevoie de mâini.', 'Put your phone down: you need your hands.'));
    // Cine a dat sunetul mimează și el, iar când se potrivește îl mai face o dată să se audă.
    let apasat = 0; // ecranul mare repetă sunetul cel mult de trei ori pe secundă
    const b = clapa({ class: 'dala suna' }, () => { if (Date.now() - apasat < 360) return; apasat = Date.now(); b.classList.remove('bate'); void b.offsetWidth; b.classList.add('bate'); vibreaza(18); iute('suna', {}); }, h('i', { class: 'rotund' }, desenSunet(x.v)), h('b', {}, SUNETE[x.v].nume), h('span', {}, L('Apasă când se potrivește: se aude iar în sală.', 'Tap when it fits: the room hears it again.')));
    const faza = cuCartea(titlu, L('Sunetul e la tine.', 'You have the sound.'), b), cadru = faza.cadru;
    faza.cadru = t => { cadru(t); b.disabled = ora() < v.la + v.scena.start; };
    return faza;
  },

  momeala() {
    if (!v.momeala) return { el: priviti(L('Se pun cărțile false', 'False cards are coming'), h('p', {}, zi(L('Ceilalți caută cărți care se potrivesc cu indiciile tale. Nu te trăda!', 'The others are looking for cards that fit your clues. Don’t give yourself away!'), L('Celelalte echipe caută cărți care se potrivesc cu indiciile voastre. Nu vă trădați!', 'The other teams are looking for cards that fit your clues. Don’t give yourselves away!')))) };
    const cate = v.momeala.cate, ids = v.momeala.carti;
    let alese = (v.momeala.alese[eu()] || []).slice();
    const pune1 = lista1 => { alese = lista1; f.schimba(); return fa('momeala', { carti: alese }); };
    const cartile = mana(ids, {
      deLa: alese.length ? ids.indexOf(alese[0]) : undefined,
      stare: k => ({ aleasa: alese.includes(ids[k]), scrie: L('alegerea ta', 'your pick'), cine: Object.keys(v.momeala.alese).filter(p => p !== eu() && v.momeala.alese[p].includes(ids[k])) }),
      buton: k => (!alese.includes(ids[k]) ? { text: L('Aleg cartea aceasta', 'Choose this card'), f: () => pune1(alese.concat(ids[k]).slice(-cate)) }
        : cate > 1 ? { text: L('Nu mai vreau cartea aceasta', 'Take this card back'), f: () => pune1(alese.filter(x => x !== ids[k])) } : { text: L('E aleasă', 'Chosen'), trimis: true }),
    });
    const spune = h('p', { class: 'un-rand' });
    return { treaba: true, mana: true, el: h('section', { class: 'faza mana-mare' }, amintire(v.scena.dat, mimaScrisa()), h('h2', {}, cate > 1 ? L('Alege două cărți false', 'Choose two false cards') : L('Alege o carte falsă', 'Choose a false card')), spune, cartile.el),
      schimba() {
        const maiE = cate > 1 && alese.length; // din două, una e aleasă
        pune(spune, alese.length < cate ? L(maiE ? 'Încă una care se potrivește cu indiciile.' : cate > 1 ? 'Două care se potrivesc cu indiciile.' : 'Una care se potrivește cu indiciile.', `${maiE ? 'One more that fits' : cate > 1 ? 'Two that fit' : 'One that fits'} the clues.`)
          : solo() ? L('Gata! Te poți răzgândi cât mai e timp.', 'Done! You can change your mind while there is time.') : L(`Contează ${cate > 1 ? 'cărțile alese' : 'cartea aleasă'} de cei mai mulți.`, `The ${cate > 1 ? 'cards' : 'card'} most of you pick will be played.`));
        peUnRand(spune);
        cartile.schimba();
      },
      cadru: cartile.cadru };
  },

  vot() {
    const m = v.masa;
    if (v.direct) { // echipa de pe scenă vede voturile pe măsură ce vin
      const dungi = m.carti.map(() => h('i')), cate = m.carti.map(() => h('b'));
      const lista1 = h('ul', { class: 'direct' }, m.carti.map((id, k) => h('li', { class: k === v.real ? 'noi' : '' }, cartea(id, floare(k + 1)), h('div', {}, dungi[k], k === v.real ? h('span', {}, L('cartea adevărată', 'the real card')) : null), cate[k])));
      const masoara = () => { const i = lista1.clientHeight / m.carti.length; if (i) lista1.style.setProperty('--w', Math.floor(Math.max(38, Math.min(lista1.clientWidth * 0.4, (i - 15) / 1.5))) + 'px'); }; // cărțile își împart toată înălțimea
      return { mana: true, treaba: true, el: h('section', { class: 'faza mana-mare' }, h('h2', {}, zi(L('Nu te trăda!', 'Don’t give yourself away!'), L('Nu vă trădați!', 'Don’t give yourselves away!'))), h('p', {}, zi(L('Doar tu vezi voturile. Cel mai bine e să ghicească unii, nu toți.', 'Only you can see the votes. Best if some guess it, but not all.'), L('Doar voi vedeți voturile. Cel mai bine e să ghicească unele echipe, nu toate.', 'Only you can see the votes. Best if some teams guess it, but not all.'))), lista1),
        schimba() { const tot = Math.max(4, v.direct.reduce((a, b) => a + b, 0)); v.direct.forEach((n, k) => { dungi[k].style.width = n / tot * 100 + '%'; cate[k].textContent = n; }); masoara(); },
        cadru: rar(masoara) };
    }
    // Un singur rând deasupra cărților: întrebarea, iar după primul vot, răspunsul de acum al echipei.
    const spune = h('h2', { class: 'un-rand' }), aMea = k => v.aleNoastre.includes(k), alMeu = butonulDeVot(k => fa('vot', { k })), pusa = zi(L('Pusă de tine', 'Played by you'), L('Pusă de voi', 'Played by you'));
    const cartile = mana(m.carti, {
      numere: true,
      deLa: v.vot === null ? undefined : v.vot,
      intai: m.carti.findIndex((_, k) => !aMea(k)), // pe cartea pusă chiar de ei n-au ce căuta întâi
      stare: k => ({ aleasa: v.vot === k, oprita: aMea(k), scrie: aMea(k) ? pusa : L('votul tău', 'your vote'), cine: Object.keys(v.voturi).filter(p => p !== eu() && v.voturi[p] === k) }),
      buton: k => (aMea(k) ? { text: pusa } : alMeu(k)),
    });
    return { treaba: true, mana: true, el: h('section', { class: 'faza mana-mare' }, amintire(v.scena.dat, mimaScrisa()), spune, cartile.el),
      schimba() {
        pune(spune, solo() || v.raspuns === null ? L('Care e cartea adevărată?', 'Which card is the real one?')
          : v.egal ? L(`La egalitate, rămâne ${v.raspuns + 1}, votată prima`, `It’s a tie: ${v.raspuns + 1} stands, voted for first`)
            : [L('Echipa a ales ', 'Your team chose '), h('b', {}, v.raspuns + 1), v.vot === null ? L('. Votează și tu!', '. Vote too!') : null]);
        peUnRand(spune);
        cartile.schimba();
      },
      cadru: cartile.cadru };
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
    } }, h('i', { class: 'rotund' }, imagine('semne/palme')), h('b', {}, L('Aplauze pentru mimă!', 'Applause for the mime!')), cat);
    const scrie = () => { pune(cat, batai >= 10 ? L('Ajunge, s-a auzit!', 'Enough, they heard you!') : batai ? L(`${batai} din 10`, `${batai} of 10`) : L('Apasă! Mima cea mai aplaudată ia un titlu la sfârșit.', 'Tap! The most applauded mime wins a title at the end.')); };
    scrie();
    const el = priviti(L('Priviți ecranul mare', 'Look at the big screen'), h('p', {}, L('Întâi ies la iveală cărțile false, apoi cea adevărată.', 'First the false cards come to light, then the real one.')));
    const auGhicit = n => L(`${n === 1 ? 'A ghicit' : 'Au ghicit'} ${solo() ? cuDe(n, 'om', 'oameni') : cuDe(n, 'echipă', 'echipe')} din ${r.total}.`, `${n} of ${r.total} ${solo() ? '' : 'teams '}guessed it.`);
    // Ce s-a întâmplat, spus echipei tale: titlul, lămurirea și de unde vin punctele din carte.
    function vestea() {
      if (r.cum === 'gol') return [L('N-a votat nimeni', 'No one voted'), L('De data aceasta, nimeni nu ia puncte.', 'This time, no one gets any points.')];
      if (v.peScena) {
        if (r.cum === 'unele') return [L('Exact cum trebuie!', 'Just right!'), auGhicit(r.gasit), L('Pentru indicii', 'For the clues')];
        return r.cum === 'toate' ? [L('Prea ușor!', 'Too easy!'), zi(L('Au ghicit toți, așa că nu iei nimic.', 'Everyone guessed it, so you get nothing.'), L('Au ghicit toate echipele, așa că nu luați nimic.', 'All the teams guessed it, so you get nothing.'))]
          : [L('Prea greu!', 'Too hard!'), zi(L('N-a ghicit nimeni, așa că nu iei nimic.', 'No one guessed it, so you get nothing.'), L('N-a ghicit nicio echipă, așa că nu luați nimic.', 'No team guessed it, so you get nothing.'))];
      }
      if (r.raspuns === null) return [zi(L('N-ai votat', 'You didn’t vote'), L('N-ați votat', 'You didn’t vote')), zi(L('Data viitoare, alege cât mai e timp.', 'Next time, choose while there is still time.'), L('Data viitoare, alegeți cât mai e timp.', 'Next time, choose while there is still time.'))];
      const alCui = m.ale[r.raspuns], tu = v.vot === null || solo() ? '' : v.vot === r.real && r.raspuns !== r.real ? L(' Tu ai avut dreptate, dar echipa a ales altceva.', ' You were right, but the team chose another card.') : v.vot !== r.real && r.raspuns === r.real ? L(' Te-a scăpat echipa: tu votaseși altceva.', ' Your team saved you: you had voted for another card.') : '';
      if (r.raspuns === r.real) return [zi(L('Ai ghicit!', 'You guessed it!'), L('Ați ghicit!', 'You guessed it!')), (r.cum === 'toate' ? zi(L('Au ghicit toți, deci a fost prea ușor.', 'Everyone guessed it, so it was too easy.'), L('Au ghicit toate echipele, deci a fost prea ușor.', 'All the teams guessed it, so it was too easy.')) : L(`Cartea adevărată era ${r.real + 1}.`, `The real card was ${r.real + 1}.`)) + tu, r.cum === 'toate' ? zi(L('Au ghicit toți', 'Everyone guessed it'), L('Au ghicit toate', 'All the teams guessed it')) : L('Pentru cartea ghicită', 'For guessing the card'), true];
      return [zi(L('Te-a păcălit o carte falsă!', 'A false card fooled you!'), L('V-a păcălit o carte falsă!', 'A false card fooled you!')), (alCui === null ? L(`Cartea ${r.raspuns + 1} era pusă de joc.`, `Card ${r.raspuns + 1} was played by the game.`) : L(`Cartea ${r.raspuns + 1} era de la\u00a0${laEi(echipa(alCui))}.`, `Card ${r.raspuns + 1} was from ${laEi(echipa(alCui))}.`)) + tu, L('N-a ghicit nimeni', 'No one guessed it')];
    }
    function arata() {
      const p = r.plus, [titlu, text, dePe, bine] = vestea();
      const rand = (t, n) => (n ? h('li', {}, h('span', {}, t), h('b', {}, plus(n))) : null);
      const pacaliti = solo() ? L(`${cuDe(p.momeli, 'om păcălit', 'oameni păcăliți')} de cartea ta falsă`, `${p.momeli} ${p.momeli === 1 ? 'person' : 'people'} fooled by your false card`) : L(`${cuDe(p.momeli, 'echipă păcălită', 'echipe păcălite')} de cartea voastră falsă`, `${p.momeli} ${p.momeli === 1 ? 'team' : 'teams'} fooled by your false card`);
      pune(el, mesajul('', h('h2', { class: bine || (v.peScena && r.cum === 'unele') ? 'bine' : '' }, titlu), h('p', {}, text),
        h('ul', { class: 'socoteala' }, rand(dePe, p.carte), rand(pacaliti, p.momeli), h('li', {}, h('span', {}, zi(L('Runda aceasta', 'This round'), v.echipa.nume)), h('b', {}, plus(p.tot))))), palme);
    }
    return { el, cadru() { if (!aratat && ora() >= v.dezvaluit) { aratat = true; arata(); vibreaza(40); } } };
  },

  clasament() {
    const l = inOrdine(v.echipe), eu1 = l.find(e => e.nr === v.echipa.nr), loc = 1 + l.findIndex(e => laEgal(e, eu1));
    return { el: priviti(L(`Locul ${loc} din ${l.length}`, `Place ${loc} of ${l.length}`), h('ul', { class: 'socoteala clas' }, l.map(e => h('li', { class: e.nr === v.echipa.nr ? 'noi' : '' }, pavaza(e), h('span', {}, e.nume), h('b', {}, e.puncte)))), v.tura === 1 && v.ture > 1 ? h('p', {}, L('În tura următoare, fiecare scenă primește o poruncă ciudată de la rege.', 'In the next round, every scene receives a strange order from the king.')) : null) };
  },

  chemare() {
    const c = v.chemare, a = echipa(c.echipa), b = c.la === null || c.la === undefined ? null : echipa(c.la), noi = v.echipa.nr === c.echipa;
    if (c.pas === 'alege' && !noi) return { el: priviti(L('Chemarea', 'The call'), h('p', {}, L(`${a.nume} sunt pe ultimul loc și pot chema la ei pe cineva din altă echipă. Poate chiar pe tine.`, `The ${a.nume} are in last place and may call someone over from another team. Maybe even you.`))) };
    if (c.pas === 'alege') {
      const panou = bloc(() => {
        const pot = v.potAlege;
        return [h('h2', {}, L('Chemați pe cineva la voi', 'Call someone over to you')), h('p', {}, pot ? L('Cine v-ar prinde bine? La schimb pleacă cineva dintre voi, care se oferă.', 'Who would you like to have? In exchange, one of you leaves, whoever volunteers.') : L(`Alege ${coleg(c.cine).nume}. Atinge un nume ca să-l propui.`, `${coleg(c.cine).nume} chooses. Tap a name to suggest it.`)),
          h('div', { class: 'oameni' }, v.oameni.map(p => {
            const e = echipa(p.echipa), idee = Object.keys(v.sugestii).filter(x => v.sugestii[x] === p.id);
            return h('button', { type: 'button', class: 'dala' + (idee.includes(eu()) ? ' ales' : ''), onclick: ev => {
              if (!pot) { fa('propune', { jucator: p.id }, ev.currentTarget); return; }
              deschideFoaia(sul('lista-foaie', h('div', { class: 'centru' }, om(p, e.culoare, 'urias')), h('h2', {}, L(`Să vină ${p.nume} la voi?`, `Call ${p.nume} over to you?`)), h('p', {}, L(`Acum joacă la ${laEi(e)}.`, `Now playing for ${laEi(e)}.`)), h('button', { type: 'button', class: 'mare', onclick: async x => { if (await fa('cheama', { jucator: p.id }, x.currentTarget)) inchideFoaia(); } }, L('Da, să vină!', 'Yes, come over!'))), nastur('inchide', null, L('Închide', 'Close'), inchideFoaia, 'inchide'));
            } }, om(p, e.culoare), h('b', {}, p.nume), h('span', {}, e.nume), idee.length ? h('em', {}, idee.map(x => om(coleg(x), v.echipa.culoare))) : null);
          }))];
      });
      return { treaba: true, el: h('section', { class: 'faza' }, panou.el), schimba() { panou.arata(JSON.stringify([v.oameni, v.sugestii, v.potAlege])); } };
    }
    if (c.pas === 'oferta') {
      if (c.chemat && c.chemat.id === eu()) return { treaba: true, el: priviti(L(`${a.nume} te cheamă la ei!`, `The ${a.nume} are calling you!`), h('p', {}, L('Dacă pleacă cineva la schimb, de la tura următoare joci cu ei.', 'If one of them takes your place, you join them from the next round.'))) };
      if (noi) return { treaba: true, el: h('section', { class: 'faza sus' }, mesajul('', h('h2', {}, L(`Cine pleacă la ${laEi(b)}?`, `Who will go to ${laEi(b)}?`)), h('p', {}, L(`În schimb, la voi vine ${c.chemat.nume}. Punctele rămân la echipe.`, `In exchange, ${c.chemat.nume} joins you. The points stay with the teams.`))), h('button', { type: 'button', class: 'mare', onclick: e => fa('merg', {}, e.currentTarget) }, L(`Merg eu la ${laEi(b)}`, 'I’ll go!'))) };
      return { el: priviti(L('Chemarea', 'The call'), h('p', {}, L(`${a.nume} au chemat la ei un om de la ${laEi(b)}: ${c.chemat.nume}.`, `The ${a.nume} have called someone over from ${laEi(b)}: ${c.chemat.nume}.`))) };
    }
    const mutat = c.pleaca && [c.pleaca.id, c.chemat.id].includes(eu());
    return { el: priviti(mutat ? L(`Acum ești la ${laEi(v.echipa)}`, `You’re now with ${laEi(v.echipa)}`) : c.pleaca ? L('S-a făcut schimbul', 'The exchange is made') : L('Fără schimb', 'No exchange'), h('p', {}, mutat ? L('Bun venit în echipa nouă!', 'Welcome to your new team!') : c.pleaca ? L(`${c.chemat.nume} joacă la\u00a0${laEi(a)}, iar ${c.pleaca.nume} la\u00a0${laEi(b)}.`, `${c.chemat.nume} now plays for ${laEi(a)}, and ${c.pleaca.nume} for ${laEi(b)}.`) : L('Rămâne fiecare în echipa sa.', 'Everyone stays in their own team.'))) };
  },

  final() {
    const l = inOrdine(v.echipe), intai = l.filter(e => laEgal(e, l[0])), nimic = !l[0].puncte, cine = lista(intai.map(e => laEi(e))), cate = cati(l[0].puncte, 'punct', 'puncte', 'point', 'points');
    return { el: h('section', { class: 'faza sus' }, mesajul('', h('h2', { class: v.loc === 1 && !nimic ? 'bine' : '' }, nimic ? L('Fără puncte de data aceasta', 'No points this time') : v.loc > 1 ? L(`Locul ${v.loc} din ${v.din}`, `Place ${v.loc} of ${v.din}`) : intai.length > 1 ? L('Egalitate pe primul loc!', 'A tie for first place!') : zi(L('Ai câștigat!', 'You won!'), L('Ați câștigat!', 'You won!'))),
      nimic || (v.loc === 1 && intai.length < 2) ? null : h('p', {}, L(`${solo() && intai.length < 2 ? 'A câștigat' : 'Au câștigat'} ${lista(intai.map(e => e.nume))}, cu ${cate}.`, `${cine[0].toUpperCase() + cine.slice(1)} won, with ${cate}.`)),
      v.voturi ? h('p', {}, L(`${v.gasite === 0 ? 'N-ai găsit nicio carte' : 'Ai găsit ' + cuDe(v.gasite, 'carte', 'cărți')} din ${v.voturi}.`, `You found ${v.gasite || 'none'} of ${v.voturi} cards.`)) : null,
      h('p', { class: 'nota' }, L('Dacă mai jucați o dată, rămâi pe pagina aceasta.', 'If you play again, stay on this page.'))),
      v.titluri.length ? h('div', { class: 'titluri' }, v.titluri.map(t => banda('', titlulSerii(t)))) : null) };
  },
};

// Ce scrie butonul de sub mâna de cărți cât se votează.
const butonulDeVot = voteaza => k => (v.vot === k ? { text: L(`Ai votat cartea ${k + 1}`, `You voted for card ${k + 1}`), trimis: true }
  : { text: v.vot === null ? L(`Votez cartea ${k + 1}`, `Vote for card ${k + 1}`) : L(`Mut votul pe cartea ${k + 1}`, `Move my vote to card ${k + 1}`), f: () => voteaza(k) });
// Echipa de pe scenă are cartea pe telefon, cât se poate de mare, cu tot cu porunca regelui.
function cuCartea(titlu, text, ...jos) {
  const cartile = mana([v.carte], { sub: () => CARTE[v.carte].alt });
  return { treaba: true, mana: true, el: h('section', { class: 'faza mana-mare mimez' }, h('h2', {}, titlu), h('p', {}, text), panglica(toanaMimei(), true), cartile.el, jos), schimba: cartile.schimba, cadru: cartile.cadru };
}

// Telefoanele celor din sală se fac în culoarea aleasă de echipă, din clipa în care se aprinde vitraliul.
function salaAprinsa() {
  let c = null;
  const sc = v.scena, unu = !multi(), cine = unu ? dinScena(sc.mima[0]).nume : echipa(sc.echipa).nume;
  const text = sc.proba ? [L('Priviți ecranul mare!', 'Look at the big screen!'), unu ? L('Mimează un jucător de probă, așa că pe ecran scrie ce ar face un om.', 'A trial player is miming, so the screen says what a person would do.') : L('Mimează o echipă de probă, așa că pe ecran scrie ce ar face niște oameni.', 'A trial team is miming, so the screen says what people would do.')]
    : v.faza === 'mima' ? [L(`Mimează ${cine}!`, unu ? `${cine} is miming!` : `The ${cine} are miming!`), L('Priviți în față, nu la telefon. Pe telefon e doar culoarea dată de echipă.', 'Look to the front, not at your phone. The phone only shows the team’s color clue.')]
    : [L('Priviți în față!', 'Look to the front!'), L('Nu e nimic de apăsat. Pe telefon e doar culoarea dată de echipă.', 'Nothing to tap. The phone only shows the team’s color clue.')];
  return {
    el: h('section', { class: 'faza sus' }, mesajul(v.faza === 'mima' ? 'gata' : '', h('h2', {}, text[0]), h('p', {}, text[1]))),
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
