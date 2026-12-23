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
let f = null; // faza de pe ecran: { el, schimba(), cadru(t) }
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
  }, sigla('mici/biserica', 'mici/nume'), limbile(() => formularCod(camp.value)), h('label', {}, L('Codul de pe ecranul mare', 'The code on the big screen'), camp), h('button', { class: 'mare', type: 'submit' }, L('Intră', 'Enter')),
  h('p', { class: 'nota' }, L('Nu e deschis încă niciun ecran mare? ', 'No big screen open yet? '), h('a', { href: './?ecran' }, L('Deschide-l aici', 'Open one here')), L(', pe un calculator ori pe un televizor.', ', on a computer or a TV.'))));
}

function formular(mesaj, scris) { // mesaj: funcție, ca să se poată spune din nou în cealaltă limbă
  f = null;
  cap = null;
  cheia = '';
  document.body.classList.remove('in-joc', 'privesc', 'cu-timp');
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
  }, sigla('mici/biserica', 'mici/nume'), limbile(() => formular(mesaj, { nume: nume.value, animal })), mesaj ? sul('gata avizul', h('p', {}, mesaj())) : null, h('label', {}, L('Cum te cheamă?', 'What’s your name?'), nume), h('p', { class: 'eticheta' }, L('Alege-ți animalul', 'Choose your animal')), grila, detalii, buton));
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
  foaia = h('div', { class: 'foaie', onclick: e => { if (e.target === foaia) inchideFoaia(); } }, copii, nastur('inchide', null, L('Închide', 'Close'), inchideFoaia, 'inchide'));
  document.body.appendChild(foaia);
}
// ids: cărțile prin care treci cu săgețile ori cu degetul; care(i) → litera ei ori „2 din 5”; buton(i) → { text, f, aleasa } ori null
function mareste(ids, i, care, buton) {
  const loc = h('div', { class: 'carte-foaie' + (ids.length > 1 ? ' cu-rand' : '') }), numar = h('b'), jos = h('div', { class: 'jos' });
  const arata = k => {
    i = (k + ids.length) % ids.length;
    const c = carte(ids[i], null, 'mari', true);
    c.firstChild.style.background = `url(${ARTA}carti/mici/${ids[i]}.webp) 0 0/100% 100%`; // până vine desenul mare
    pune(loc, c);
    if (care) pune(numar, care(i));
    const b = buton ? buton(i) : null;
    pune(jos, b ? h('button', { type: 'button', class: 'mare' + (b.aleasa ? ' trimis' : ''), disabled: !b.f, onclick: () => { inchideFoaia(); b.f(); } }, b.text) : null);
  };
  let x0 = null;
  loc.addEventListener('pointerdown', e => { x0 = e.clientX; });
  loc.addEventListener('pointerup', e => { if (x0 !== null && ids.length > 1 && Math.abs(e.clientX - x0) > 40) arata(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  deschideFoaia(loc, ids.length > 1 ? h('div', { class: 'rasfoire' }, nastur('stanga', null, L('Cartea dinainte', 'Previous card'), () => arata(i - 1)), numar, nastur('dreapta', null, L('Cartea următoare', 'Next card'), () => arata(i + 1))) : null, jos);
  arata(i);
}
const dinRand = l => i => L(`${i + 1} din ${l.length}`, `${i + 1} of ${l.length}`);
const vezi = () => L('Vezi cartea mare', 'See the card up close');
const cartea = (id, clasa, rand = [id]) => h('button', { type: 'button', class: 'mica ' + (clasa || ''), 'aria-label': vezi(), onclick: () => mareste(rand, rand.indexOf(id), dinRand(rand)) }, carte(id));

// O carte pe care o alegi cu o atingere. Lupa o arată mare, iar acolo treci prin tot rândul și o poți alege.
function alegere(id, o) { // o: { litera, clasa, eticheta, oprit, f }
  const alege = h('button', { type: 'button', class: 'alege', disabled: o.oprit, 'aria-label': (o.litera ? L(`Cartea ${o.litera}: `, `Card ${o.litera}: `) : '') + CARTE[id].alt, onclick: o.f }, carte(id, o.litera));
  const l = h('div', { class: 'loc ' + (o.litera ? 'cu-litera ' : '') + (o.clasa || '') }, alege, nastur('lupa', null, vezi(), () => {
    const rand = Array.from(l.parentNode.children), ale = rand.map(x => x.alegerea), numar = dinRand(rand);
    mareste(ale.map(x => x.id), rand.indexOf(l), i => ale[i].litera || numar(i), i => ale[i].buton());
  }, 'lupa'), !o.eticheta ? null : o.oprit ? h('span', { class: 'a-cui' }, o.eticheta) : banda('eticheta-vot', o.eticheta), h('span', { class: 'cine' }));
  l.alegerea = { id, litera: o.litera, buton: () => (o.oprit ? { text: o.eticheta[0].toUpperCase() + o.eticheta.slice(1) }
    : l.classList.contains('votata') ? { text: o.litera ? L('Ai votat-o', 'Your vote') : L('E aleasă', 'Chosen'), aleasa: true }
    : { text: o.litera ? L(`Votez cartea ${o.litera}`, `Vote for card ${o.litera}`) : L('Aleg cartea aceasta', 'Choose this card'), f: () => alege.click() }) };
  return l;
}

// Regulile, scrise o dată: pentru echipe ori pentru cine joacă singur.
const REGULI = echipe => sul('gata reguli-scurt', h('details', { open: true }, h('summary', {}, L('Cum se joacă', 'How to play')), h('ul', {}, (echipe ? [
  ['ochi', L('Pe rând, câte o echipă vede o carte cu un desen. Doar ea!', 'Taking turns, one team at a time sees a card with a picture. Nobody else does!')],
  ['mima', L('Echipa dă trei indicii, iar sorții spun cine ce face: unul alege o culoare, altul scrie un cuvânt, altul mimează în fața tuturor. Dacă sunteți patru, unul dă și un sunet. Dacă sunteți cinci, mimează doi.', 'The team gives three clues, and lots decide who does what: one picks a color, another writes a word, another mimes in front of everyone. If there are four of you, one also gives a sound. If there are five, two people mime.')],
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
const mimii = () => lista(v.scena.mima.map(id => dinScena(id).nume));
const multi = () => v.scena.mima.length > 1;
const am = t => !!v.rol && v.rol.includes(t);
const toanaMimei = () => (v.scena.toana && v.scena.toana.la === 'mima' ? v.scena.toana : null);
const mimaScrisa = () => (v.scena.proba ? mimaInCuvinte(v.scena.proba) : null); // doar când mimează un jucător de probă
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
    const el = h('section', { class: 'faza sus tutorial' });
    let pas = -1, bataie = -1, locuri = [], aprinsa = null, desfacut = false;
    const bine = () => v.vot !== null && tu.carti[v.vot] === p.carte;
    const SEMN = ['ochi', 'culoare', 'cuvant', 'mima', 'momeala', 'vot', 'raspuns', 'mima'];
    const arata = (k, b) => {
      const peSul = (...c) => { const s = mesajul(desfacut ? 'gata' : '', c); desfacut = true; return s; }; // sulul se desface o dată; apoi pana scrie mai departe pe el
      if (k === PAS.vot) {
        desfacut = false;
        locuri = tu.carti.map((id, i) => alegere(id, { litera: LITERE[i], eticheta: L('votul tău', 'your vote'), f: e => fa('vot', { k: i }, e.currentTarget) }));
        return [amintire({ culoare: { v: culoare }, cuvant: { v: p.cuvant } }, p.mima), h('h2', {}, L('Care e cartea adevărată?', 'Which card is the real one?')), h('p', {}, L('Atinge-o pe cea care se potrivește cu indiciile.', 'Tap the one that fits the clues.')), h('div', { class: 'mana n4' }, locuri)];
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
    if (!v.peScena) { const e = echipa(sc.echipa); return { el: priviti(L(`Urcă pe scenă ${e.nume}`, solo() ? `${e.nume} takes the stage` : `The ${e.nume} take the stage`), h('p', {}, zi(L('Când apar indiciile, ghicești cartea.', 'When the clues appear, you guess the card.'), L('Când apar indiciile, voi ghiciți cartea.', 'When the clues appear, you guess the card.')))) }; }
    const titlu = () => h('h2', {}, solo() ? L('Tu dai indiciile!', 'You give the clues!') : eMima ? (multi() ? L('Voi mimați!', 'You two mime!') : L('Tu mimezi!', 'You mime!')) : v.rol.length ? L('Tu dai ', 'You give ') + lista(v.rol.map(face)) + '!' : L('Ajută-ți colegii!', 'Help your teammates!'));
    const sfat = () => h('p', { class: 'sfatul' }, zi(L('Nici prea ușor, nici prea greu: iei puncte doar dacă ghicesc unii, nu toți.', 'Not too easy, not too hard: you only get points if some guess it, but not all.'), L('Nici prea ușor, nici prea greu: luați puncte doar dacă ghicesc unele echipe, nu toate.', 'Not too easy, not too hard: you only get points if some teams guess it, but not all.')));
    const toana = sc.toana && (sc.toana.coleg || am(sc.toana.la)) ? sc.toana : null; // regula regelui, la cine trebuie s-o țină
    let atinsa = null, gata = false, unelte = [], desfacuta = false;
    const poruncaMea = () => { const p = panglica(toana, desfacuta); desfacuta = true; return p; };
    const buton = h('button', { type: 'button', class: 'mare', onclick: e => fa('alege', { carte: atinsa }, e.currentTarget) });
    const lamureste = () => { buton.disabled = !atinsa; pune(buton, atinsa ? (multi() ? L('Pe aceasta o mimăm', 'We’ll mime this one') : L('Pe aceasta o mimez', 'I’ll mime this one')) : L('Atinge întâi o carte', 'Tap a card first')); };
    // cartea și ce indicii s-au dat până acum, ca toată echipa să se potrivească
    const indiciile = bloc(() => [cartea(v.carte), h('ul', {}, ['culoare', 'cuvant', 'sunet'].filter(t => sc[t].length).map(t => {
      const x = v.dat[t], cine = sc[t][0];
      return h('li', { class: x ? 'dat' : '' }, semn(t), !x ? h('span', {}, deLa(t, cine === eu(), dinScena(cine).nume)) : t === 'cuvant' ? banda('cuvant', x.v) : h('b', {}, t === 'culoare' ? [h('i', { class: 'pata', style: '--c:' + HEXURI[x.v] }), NUME_CULORI[x.v]] : sunetul(x.v)));
    }), h('li', {}, semn('mima'), h('span', {}, eMima ? (multi() ? L('mimați voi', 'you two mime') : L('mimezi tu', 'you mime')) : multi() ? L(`mimează ${mimii()}`, `${mimii()} mime`) : L(`mimează ${mimii()}`, `${mimii()} mimes`))))]);
    const deDat = bloc(() => {
      unelte = v.treburi.map(t => ({ t, cere: h('p', { class: 'cere' }), ...UNELTE[t]() }));
      return unelte.map(u => [u.cere, u.el]);
    });
    const panou = bloc(stadiu => {
      if (stadiu === 'sorti') return h('div', { class: 'sus' }, mesajul('', h('h2', {}, solo() ? L('Urci pe scenă!', 'You’re going on stage!') : L('Se trage la sorți!', 'Drawing lots!')), h('p', {}, solo() ? L('Dai toate cele trei indicii.', 'You give all three clues.') : L('Ecranul mare arată cine ce face.', 'The big screen shows who does what.'))));
      if (stadiu === 'alege' && eMima) {
        const locuri = v.oferta.map(id => { const l = alegere(id, { f: () => { atinsa = id; locuri.forEach((x, i) => x.classList.toggle('votata', v.oferta[i] === id)); lamureste(); } }); l.appendChild(h('p', {}, CARTE[id].alt)); return l; });
        lamureste();
        return [titlu(), h('p', {}, solo() ? L('Alege o carte. N-o arăta nimănui!', 'Choose a card. Don’t show it to anyone!') : multi() ? L('Alegeți împreună cartea echipei. N-o arătați celorlalte echipe!', 'Choose the team’s card together. Don’t show it to the other teams!') : L('Alege cartea echipei. N-o arăta celorlalte echipe!', 'Choose the team’s card. Don’t show it to the other teams!')), poruncaMea(), h('div', { class: 'mana oferta' }, locuri), buton];
      }
      if (stadiu === 'alege') return [titlu(), h('p', {}, h('b', {}, mimii()), multi() ? L(' aleg întâi una dintre cărțile acestea. Șoptește-le părerea ta!', ' are choosing one of these cards first. Whisper your opinion!') : L(' alege întâi una dintre cărțile acestea. Șoptește-i părerea ta!', ' is choosing one of these cards first. Whisper your opinion!')), poruncaMea(), h('div', { class: 'mana oferta' }, v.oferta.map(id => h('div', { class: 'loc' }, cartea(id, 'intreaga', v.oferta), h('p', {}, CARTE[id].alt))))];
      return [titlu(), h('p', {}, L(`Pe carte: ${CARTE[v.carte].alt}.`, `On the card: ${CARTE[v.carte].alt}.`)), h('div', { class: 'indiciile' }, indiciile.el), poruncaMea(), deDat.el, eMima ? h('p', { class: 'cere' }, multi() ? L('Pregătiți mima: arătați doar o parte din desen.', 'Get the mime ready: show only part of the picture.') : L('Pregătește mima: arată doar o parte din desen.', 'Get the mime ready: show only part of the picture.')) : null, sfat()];
    });
    return {
      get treaba() { return gata; },
      el: h('section', { class: 'faza culise' }, panou.el),
      schimba() {
        const stadiu = !gata && !v.carte ? 'sorti' : v.carte ? 'da' : 'alege';
        panou.arata(stadiu, stadiu);
        if (!v.carte) return;
        indiciile.arata(JSON.stringify([v.dat, v.scena.oameni]));
        deDat.arata(v.treburi.join());
        for (const u of unelte) { u.arata(v.dat[u.t]); pune(u.cere, v.dat[u.t] ? dat(u.t) : [v.rol.includes(u.t) ? '' : dinScena(sc[u.t][0]).nume + L(' lipsește. ', ' is away. '), cere(u.t)]); }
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
    if (!am('mima')) return { el: priviti(zi(L('Indiciile tale', 'Your clues'), L('Indiciile voastre', 'Your clues')), h('p', {}, L('Apar pe ecranul mare, unul câte unul.', 'They appear on the big screen, one by one.'))) };
    return { treaba: true, el: h('section', { class: 'faza sus mimez' }, mesajul('', h('h2', {}, multi() ? L('Veniți în față!', 'Come to the front!') : L('Vino în față!', 'Come to the front!')), h('p', {}, multi() ? L('Întâi apar indiciile, apoi mimați.', 'First the clues appear, then you mime.') : L('Întâi apar indiciile, apoi mimezi.', 'First the clues appear, then you mime.'))), panglica(toanaMimei(), true), h('div', { class: 'carte-mijloc' }, carte(v.carte, null, 'mari', true)), h('p', { class: 'ce-arat' }, CARTE[v.carte].alt)) };
  },
  mima() {
    if (!v.peScena) return salaAprinsa();
    if (am('mima')) return { treaba: true, el: h('section', { class: 'faza sus mimez' }, mesajul('', h('h2', {}, multi() ? L('Mimați!', 'Mime!') : L('Mimează!', 'Mime!')), h('p', {}, multi() ? L('Lăsați telefoanele jos: aveți nevoie de mâini.', 'Put your phones down: you need your hands.') : L('Lasă telefonul jos: ai nevoie de mâini.', 'Put your phone down: you need your hands.'))), panglica(toanaMimei(), true), h('div', { class: 'carte-mijloc' }, carte(v.carte, null, 'mari', true)), h('p', { class: 'ce-arat' }, CARTE[v.carte].alt)) };
    const x = v.scena.dat.sunet;
    if (!x || !am('sunet')) return { el: priviti(L(`Mimează ${mimii()}`, `${mimii()} ${multi() ? 'are' : 'is'} miming`), h('p', {}, v.scena.mima.every(id => dinScena(id).lipsa) ? L('A plecat? Atunci mimează unul dintre voi: știți cartea!', 'Gone? Then one of you should mime: you know the card!') : L('Voi știți cartea. Niciun cuvânt, niciun semn!', 'You know the card. Not a word, not a sign!'))) };
    let apasat = 0; // ecranul mare repetă sunetul cel mult de trei ori pe secundă
    const b = clapa({ class: 'suna' }, () => { if (Date.now() - apasat < 360) return; apasat = Date.now(); b.classList.remove('bate'); void b.offsetWidth; b.classList.add('bate'); vibreaza(18); iute('suna', {}); }, h('i', { class: 'rotund' }, desenSunet(x.v)), h('b', {}, SUNETE[x.v].nume));
    return { treaba: true, el: h('section', { class: 'faza sus' }, mesajul('', h('h2', {}, L('Sunetul e la tine', 'You have the sound')), h('p', {}, L(`Apasă și se aude iar în sală, cât mimează ${mimii()}.`, `Tap to play it again in the room while ${mimii()} ${multi() ? 'are' : 'is'} miming.`))), b), cadru() { b.disabled = ora() < v.la + v.scena.start; } };
  },

  momeala() {
    if (!v.momeala) return { el: priviti(L('Se pun cărțile false', 'False cards are coming'), h('p', {}, zi(L('Ceilalți caută cărți care se potrivesc cu indiciile tale. Nu te trăda!', 'The others are looking for cards that fit your clues. Don’t give yourself away!'), L('Celelalte echipe caută cărți care se potrivesc cu indiciile voastre. Nu vă trădați!', 'The other teams are looking for cards that fit your clues. Don’t give yourselves away!')))) };
    const cate = v.momeala.cate;
    let alese = (v.momeala.alese[eu()] || []).slice();
    const locuri = v.momeala.carti.map(id => alegere(id, { eticheta: L('alegerea ta', 'your pick'), f: () => {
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
      const maiE = cate > 1 && alese.length; // din două, una e aleasă
      pune(spune, alese.length < cate ? L(`${maiE ? 'Încă una care se potrivește' : `${cate > 1 ? 'Două' : 'Una'} care să se potrivească`} cu indiciile, ca să-i păcălească pe ceilalți.`, `${maiE ? 'One more that fits' : cate > 1 ? 'Two that fit' : 'One that fits'} the clues, to fool the others.`)
        : solo() ? L('Gata! Te poți răzgândi cât mai e timp.', 'Done! You can change your mind while there is time.') : L(`Gata! Echipa pune ${cate > 1 ? 'cărțile alese' : 'cartea aleasă'} de cei mai mulți. Te poți răzgândi.`, `Done! The team plays the ${cate > 1 ? 'cards' : 'card'} most of you picked. You can change your mind.`));
    }
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(v.scena.dat, mimaScrisa()), h('h2', {}, cate > 1 ? L('Alege două cărți false', 'Choose two false cards') : L('Alege o carte falsă', 'Choose a false card')), spune, h('div', { class: 'mana' }, locuri)), schimba: deseneaza };
  },

  vot() {
    const m = v.masa;
    if (v.direct) { // echipa de pe scenă vede voturile pe măsură ce vin
      const randuri = m.carti.map((id, k) => h('li', { class: k === v.real ? 'noi' : '' }, h('b', { class: 'lit' }, LITERE[k]), carte(id), h('div', {}, h('i'), k === v.real ? h('span', {}, L('cartea adevărată', 'the real card')) : null), h('b')));
      return { el: h('section', { class: 'faza' }, h('h2', {}, zi(L('Nu te trăda!', 'Don’t give yourself away!'), L('Nu vă trădați!', 'Don’t give yourselves away!'))), h('p', {}, zi(L('Doar tu vezi voturile. Cel mai bine e să ghicească unii, nu toți.', 'Only you can see the votes. Best if some guess it, but not all.'), L('Doar voi vedeți voturile. Cel mai bine e să ghicească unele echipe, nu toate.', 'Only you can see the votes. Best if some teams guess it, but not all.'))), h('ul', { class: 'direct' }, randuri)),
        schimba() { const tot = Math.max(4, v.direct.reduce((a, b) => a + b, 0)); randuri.forEach((r, k) => { r.children[2].firstChild.style.width = v.direct[k] / tot * 100 + '%'; r.lastChild.textContent = v.direct[k]; }); } };
    }
    const spune = h('p');
    const locuri = m.carti.map((id, k) => {
      const aMea = v.aleNoastre.includes(k);
      return alegere(id, { litera: LITERE[k], clasa: aMea ? 'anoastra' : '', oprit: aMea, eticheta: aMea ? zi(L('pusă de tine', 'played by you'), L('pusă de voi', 'played by you')) : L('votul tău', 'your vote'), f: e => fa('vot', { k }, e.currentTarget) });
    });
    return { treaba: true, el: h('section', { class: 'faza' }, amintire(v.scena.dat, mimaScrisa()), h('h2', {}, L('Care e cartea adevărată?', 'Which card is the real one?')), spune, h('div', { class: 'mana n' + m.carti.length }, locuri)),
      schimba() {
        locuri.forEach((l, k) => { l.classList.toggle('votata', v.vot === k); pune(l.querySelector('.cine'), Object.keys(v.voturi).filter(p => p !== eu() && v.voturi[p] === k).map(p => om(coleg(p), culoareaMea()))); });
        if (solo()) pune(spune, v.vot === null ? L('Atinge-o pe cea care se potrivește cu indiciile.', 'Tap the one that fits the clues.') : L(`Ai votat ${LITERE[v.vot]}. Te poți răzgândi cât mai e timp.`, `You voted for ${LITERE[v.vot]}. You can change your mind while there is time.`));
        else if (v.raspuns === null) pune(spune, L('Sfătuiți-vă și votați toți. Contează cartea cu cele mai multe voturi.', 'Talk it over and vote, all of you. The card with the most votes counts.'));
        else pune(spune, L('Răspunsul echipei: ', 'The team’s answer: '), h('b', { class: 'raspunsul' }, LITERE[v.raspuns]), v.egal ? L('. Sunteți la egalitate, așa că rămâne cartea votată prima.', '. It’s a tie, so the card voted for first stands.') : v.vot === null ? L('. Votează și tu!', '. Now you vote too!') : L('. Îl puteți schimba cât mai e timp.', '. You can change it while there is time.'));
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
      if (r.raspuns === r.real) return [zi(L('Ai ghicit!', 'You guessed it!'), L('Ați ghicit!', 'You guessed it!')), (r.cum === 'toate' ? zi(L('Au ghicit toți, deci a fost prea ușor.', 'Everyone guessed it, so it was too easy.'), L('Au ghicit toate echipele, deci a fost prea ușor.', 'All the teams guessed it, so it was too easy.')) : L(`Cartea adevărată era ${LITERE[r.real]}.`, `The real card was ${LITERE[r.real]}.`)) + tu, r.cum === 'toate' ? zi(L('Au ghicit toți', 'Everyone guessed it'), L('Au ghicit toate', 'All the teams guessed it')) : L('Pentru cartea ghicită', 'For guessing the card'), true];
      return [zi(L('Te-a păcălit o carte falsă!', 'A false card fooled you!'), L('V-a păcălit o carte falsă!', 'A false card fooled you!')), (alCui === null ? L(`Cartea ${LITERE[r.raspuns]} era pusă de joc.`, `Card ${LITERE[r.raspuns]} was played by the game.`) : L(`Cartea ${LITERE[r.raspuns]} era de la\u00a0${laEi(echipa(alCui))}.`, `Card ${LITERE[r.raspuns]} was from ${laEi(echipa(alCui))}.`)) + tu, L('N-a ghicit nimeni', 'No one guessed it')];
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
              deschideFoaia(sul('lista-foaie', h('div', { class: 'centru' }, om(p, e.culoare, 'urias')), h('h2', {}, L(`Să vină ${p.nume} la voi?`, `Call ${p.nume} over to you?`)), h('p', {}, L(`Acum joacă la ${laEi(e)}.`, `Now playing for ${laEi(e)}.`)), h('button', { type: 'button', class: 'mare', onclick: async x => { if (await fa('cheama', { jucator: p.id }, x.currentTarget)) inchideFoaia(); } }, L('Da, să vină!', 'Yes, come over!'))));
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

// Telefoanele celor din sală se fac în culoarea aleasă de echipă, din clipa în care se aprinde vitraliul.
function salaAprinsa() {
  let c = null;
  const text = v.scena.proba ? [L('Priviți ecranul mare!', 'Look at the big screen!'), L('Mimează un jucător de probă, așa că pe ecran scrie ce ar face un om.', 'A trial player is miming, so the screen says what a person would do.')]
    : v.faza === 'mima' ? [L(`Mimează ${mimii()}!`, `${mimii()} ${multi() ? 'are' : 'is'} miming!`), L('Priviți în față, nu la telefon. Pe telefon e doar culoarea dată de echipă.', 'Look to the front, not at your phone. The phone only shows the team’s color clue.')]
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
