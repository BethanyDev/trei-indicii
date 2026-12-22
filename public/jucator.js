'use strict';
// Telefonul fiecărui jucător: intrarea în tabără, cărțile breslei, indiciile, marioneta, momeala și votul.
// Când povestea e pe ecranul mare, telefonul tace și trimite privirea acolo.
(() => {
if (LEGATURA.rol() !== 'telefon') return;
const app = document.getElementById('aplicatie');
document.body.className = 'telefon';
const M = TREI.marioneta;
const TREBURI = ['carte', 'cuvant', 'culoare', 'mima'];
const LUCRU = { carte: 'cartea', cuvant: 'cuvântul', culoare: 'culoarea', mima: 'mima' };
const ROL = { carte: 'Căpitan', cuvant: 'Cronicar', culoare: 'Zugrav', mima: 'Păpușar' };
const CE_FACE = { carte: 'alegi cartea', cuvant: 'scrii cuvântul', culoare: 'alegi culoarea', mima: 'miști marioneta' };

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
  document.body.classList.remove('in-joc', 'privesc');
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
    f = v.faza !== 'tabara' && !v.echipa ? { el: h('section', { class: 'faza sus' }, h('h2', {}, 'Intri imediat'), h('p', {}, 'Te așez într-o breaslă de la runda următoare.')) } : FAZE[v.faza]();
    pune(app, cap.el, f.el, baraGazdei());
    scrollTo(0, 0);
    if (vechi && f.treaba) vibreaza(60);
  }
  if (f.schimba) f.schimba();
  document.body.classList.toggle('pe-pauza', !!v.pauza);
  document.body.classList.toggle('privesc', v.faza !== 'tabara' && !f.treaba); // telefonul se stinge când povestea e pe ecranul mare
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
const gazda = (ce, d) => fa('gazda', { ce, ...d });

// O bucată de pagină care se reface doar când i se schimbă cheia, ca să nu se piardă ce scrie ori trage omul.
function bloc(construieste) {
  const el = h('div', { class: 'bloc' });
  let k = null;
  return { el, arata(cheie, ...a) { if (cheie === k) return; k = cheie; pune(el, construieste(...a)); } };
}

// ——— sus: breasla, numele, punctele și lumânarea ———
function antet() {
  const e = v.echipa, b = v.eu.breasla;
  const secunde = h('b', { class: 'secunde' }), dunga = h('i'), puncte = h('span', { class: 'puncte' });
  const cuTimp = ['pregatire', 'momeala', 'vot', 'chemare'].includes(v.faza);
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
        const p = v.echipa ? v.echipa.puncte - (v.faza === 'balanta' && ora() < v.dezvaluit ? v.rezultat.plus.tot : 0) : 0;
        if (p !== scris) { scris = p; pune(puncte, cuDe(p, 'punct', 'puncte')); }
      }
      if (!cuTimp || !v.pana) return;
      const r = Math.max(0, v.pana - ora()), s = Math.ceil(r / 1000), text = s <= 15 ? String(s) : '';
      dunga.style.transform = `scaleX(${Math.min(1, r / Math.max(1, v.pana - v.la)).toFixed(4)})`;
      if (secunde.textContent !== text) secunde.textContent = text;
      el.classList.toggle('grabit', s <= 10);
    },
  };
}

// ——— jos: butoanele gazdei ———
function baraGazdei() {
  if (!v.gazda || v.faza === 'tabara' || v.faza === 'final') return null;
  const urm = h('button', { type: 'button', class: 'tare', onclick: () => {
    if (!urm.classList.contains('sigur')) {
      urm.classList.add('sigur');
      pune(urm, 'Sigur? Apasă din nou');
      setTimeout(() => { urm.classList.remove('sigur'); pune(urm, 'Mai departe ▶'); }, 2200);
      return;
    }
    gazda('continua');
  } }, 'Mai departe ▶');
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

// Cărțile din mână, cu scuturile colegilor care le propun.
function mana(buton) {
  const ids = v.mana;
  return h('div', { class: 'mana' }, ids.map((id, i) => {
    const cine = Object.keys(v.sugestii).filter(p => v.sugestii[p] === id);
    return h('button', { type: 'button', class: 'loc' + (cine.includes(eu()) ? ' propusa' : ''), 'aria-label': CARTE[id].alt, onclick: () => mareste(ids, i, buton) }, carte(id), cine.length ? h('span', { class: 'cine' }, cine.map(p => om(coleg(p), culoareaMea()))) : null);
  }));
}

// ——— marioneta ———
// o: { toana, culori, text, buton, trimite(date) → true/false, viu }
function papusarie(o) {
  const t = o.toana || {};
  const F = { w: 160, h: 160, sus: 62, varf: 3, marg: 1.5, rama: 6 };
  const AS = { x: 80, jos: 151, scala: 0.94, lat: 150 };
  const MAX = Math.min(8, t.secunde || 8);
  const canvas = h('canvas', { class: 'papusa' });
  const g = new VITRALIU.Fereastra(canvas, F);
  g.lumina(o.culori || ['#f5c842'], true);
  const mar = new M.Marioneta(t);
  const spune = h('p', { class: 'spune' }), butoane = h('div', { class: 'butoane' }), dunga = h('i'), rand = h('div', { class: 'cat' }, dunga);
  const el = h('div', { class: 'papusarie' }, h('div', { class: 'scena-mica' }, canvas, rand, h('button', { type: 'button', class: 'laloc', 'aria-label': 'Așază marioneta la loc', onclick: () => { mar.reia(); } }, '↺')), spune, butoane);
  let st = '', cadre = [], inceput = 0, ultim = 0, clip = null, atins = false, t0 = 0, deget = null;
  const buton = (text, fc, clasa) => h('button', { type: 'button', class: clasa || 'mare', onclick: fc }, text);

  function vie() { g.actori = [{ poza: () => mar.p, desen: new M.Desen(), x: AS.x, jos: AS.jos, s: AS.scala, t0: -1e9, obiect: t.obiect }]; }
  function trece(nou) {
    st = nou;
    el.dataset.st = st;
    if (st === 'joc') {
      vie();
      pune(spune, t.poze ? (t.poze === 1 ? 'Așază marioneta într-o singură poză.' : 'Așază marioneta și fă pe rând trei poze.') : o.text || 'Trage de mâini, de picioare, de cap ori de trup. Merge și cu două degete.');
      pune(butoane, t.poze ? buton(t.poze === 1 ? 'Fă poza' : `Poza ${cadre.length / 18 + 1} din ${t.poze}`, poza) : buton('Înregistrează mima', () => trece('gata')),
        o.viu ? buton('Mimez pe viu, lângă ecran', peViu, 'usor') : null);
    } else if (st === 'gata') {
      vie();
      pune(spune, h('b', {}, 'Atinge marioneta și începe.'), ` Ai ${MAX} secunde.`);
      pune(butoane, buton('Mai exersez', () => trece('joc'), 'usor'));
    } else if (st === 'scrie') {
      pune(spune, h('b', { class: 'rosu' }, '● Se înregistrează'));
      pune(butoane, buton('Gata', opreste));
    } else if (st === 'arata' || st === 'trimis') {
      g.joaca([{ clip }], t, { ...AS, intra: false });
      pune(spune, st === 'arata' ? 'Așa se vede pe ecranul mare.' : h('b', {}, o.gata || 'Mima e gata.'));
      pune(butoane, st === 'arata' ? [buton(o.buton || 'Trimite mima', e => trimite({ clip }, 'trimis', e.currentTarget)), buton('Încă o dată', deLaCapat, 'usor')] : [o.apoi ? buton('Vezi ce au făcut ceilalți', o.apoi, 'usor') : null, buton('Fac alta', deLaCapat, 'usor')]);
    } else if (st === 'viu') {
      vie();
      pune(spune, h('b', {}, 'Mimezi pe viu.'), ' Când urcați pe scenă, mergi lângă ecran: ai 20 de secunde, fără sunete.');
      pune(butoane, o.apoi ? buton('Vezi ce au făcut ceilalți', o.apoi, 'usor') : null, buton('Totuși, cu marioneta', deLaCapat, 'usor'));
    }
  }
  function deLaCapat() { cadre = []; clip = null; mar.reia(); trece('joc'); }
  function poza() {
    for (let i = 0; i < 18; i++) cadre.push(mar.poza());
    if (cadre.length >= t.poze * 18) { clip = M.scrie(cadre); cadre = []; trece('arata'); } else trece('joc');
  }
  function opreste() {
    if (cadre.length < 12) { arataMesaj('Prea scurt. Mai încearcă o dată.'); trece('gata'); return; }
    clip = M.scrie(cadre);
    trece('arata');
  }
  async function trimite(d, apoi, b) { if (await o.trimite(d, b)) trece(apoi); }
  function peViu(e) { trimite({ viu: true }, 'viu', e.currentTarget); }

  const punct = e => {
    const r = canvas.getBoundingClientRect(), k = F.w / r.width;
    return [((e.clientX - r.left) * k - AS.x) / AS.scala + M.LAT / 2, ((e.clientY - r.top) * k - AS.jos) / AS.scala + M.PODEA];
  };
  canvas.addEventListener('pointerdown', e => {
    if (st === 'arata' || st === 'trimis') return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* deget deja ridicat */ }
    if (!atins) { atins = true; mar.lasa('demo'); deget = null; }
    mar.prinde(e.pointerId, ...punct(e));
    if (st === 'gata') { cadre = []; inceput = performance.now(); trece('scrie'); }
  });
  canvas.addEventListener('pointermove', e => mar.trage(e.pointerId, ...punct(e)));
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => mar.lasa(e.pointerId));
  canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // fără mărire și fără derulare

  // Până o atinge cineva, marioneta arată singură cum se face: un deget îi ridică mâna.
  const I = t.faraMaini ? 6 : 4;
  function arataCum(t1) {
    if (!t0) t0 = t1;
    const s = ((t1 - t0) / 1000) % 4.6 - 1;
    if (s < 0 || s > 2.8) { if (deget) mar.lasa('demo'); deget = null; return; }
    const k = Math.sin(Math.PI * s / 2.8);
    if (!deget) mar.prinde('demo', mar.p.x[I], mar.p.y[I]);
    if (t.faraMaini) mar.trage('demo', 87 + 26 * k, 131 - 26 * k); else mar.trage('demo', 92 + 24 * k, 94 - 64 * k);
    deget = [mar.p.x[I], mar.p.y[I]];
  }

  trece('joc');
  return {
    el,
    culori(l) { g.lumina(l); },
    cadru(t1) {
      if (st !== 'arata' && st !== 'trimis') {
        if (!atins && st === 'joc') arataCum(t1);
        let n = Math.min(6, Math.round((t1 - ultim) / 16.7));
        if (n > 0) { ultim = t1; while (n--) mar.pas(); }
        if (st === 'scrie') {
          const s = (performance.now() - inceput) / 1000;
          while (cadre.length < MAX * M.CADRE && cadre.length / M.CADRE <= s) cadre.push(mar.poza());
          dunga.style.transform = `scaleX(${Math.max(0, 1 - s / MAX).toFixed(3)})`;
          if (cadre.length >= MAX * M.CADRE) opreste();
        }
      }
      g.cadru(t1);
      if (deget && g.canvas.width) {
        const x = g.x, k = g.canvas.width / F.w;
        x.setTransform(k, 0, 0, k, 0, 0);
        x.beginPath();
        x.arc((deget[0] - M.LAT / 2) * AS.scala + AS.x, (deget[1] - M.PODEA) * AS.scala + AS.jos, 8, 0, 7);
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.fill();
        x.lineWidth = 1.2;
        x.strokeStyle = '#a3262a';
        x.stroke();
      }
    },
  };
}

// Trei cuvinte de la care poate porni cineva fără idei.
function idei(id, toana, litera) {
  const C = TREI.continut, m = CARTE[id].m, tn = toana && C.TOANE.find(x => x.id === toana.id);
  const simplu = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cos = (a, b) => { let s = 0, x = 0, y = 0; for (const k in a) { s += a[k] * (b[k] || 0); x += a[k] * a[k]; } for (const k in b) y += b[k] * b[k]; return x && y ? s / Math.sqrt(x * y) : 0; };
  let l = Object.keys(C.CUVINTE).map(c => [cos(C.CUVINTE[c], m), c]);
  if (tn && tn.ex) l = tn.ex.map(c => [1, c]);
  else if (litera) l = l.filter(x => simplu(x[1])[0] === simplu(litera));
  else if (tn && tn.id === 'opus') l = l.sort((a, b) => a[0] - b[0]).slice(0, 10);
  else l = l.sort((a, b) => b[0] - a[0]).slice(0, 10);
  return l.map(x => [Math.random(), x[1]]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
}

const REGULI = () => h('details', { class: 'reguli-scurt' }, h('summary', {}, 'Cum se joacă'), h('ol', {},
  h('li', {}, 'Fiecare breaslă are șase cărți cu imagini ciudate.'),
  h('li', {}, 'O breaslă alege una, în secret, și o arată prin trei indicii: un cuvânt, o culoare și o mimă.'),
  h('li', {}, 'Celelalte pun momeli: cărți de-ale lor care se potrivesc și ele.'),
  h('li', {}, 'Cărțile se amestecă, iar fiecare votează cartea pe care o crede adevărată.'),
  h('li', {}, 'Fiecare vot e un punct: al breslei tale, dacă ai găsit cartea, ori al celei care te-a păcălit. Breasla de pe scenă câștigă cel mai mult când o găsesc cam jumătate.')));
const indicii = m => h('div', { class: 'indicii' }, h('b', {}, m.cuvant), m.culori.map(c => h('i', { style: 'background:' + CULORI[c], title: c })), h('span', {}, m.culori.join(' și ')));
const plus = n => (n ? '+' + n : '0');
const panglica = t => (t ? h('p', { class: 'panglica' }, h('b', {}, 'Toana regelui: '), t.t) : null);
const priviti = (titlu, ...rest) => h('section', { class: 'faza sus' }, h('h2', {}, titlu), rest);

// ——— fazele ———
const FAZE = {
  tabara() {
    const unde = bloc(() => [h('h2', {}, v.bresle ? ['Ești la ', BRESLE[v.eu.breasla].nume.slice(0, -1)] : 'Ești în tabără'),
      h('p', {}, v.bresle ? (v.colegi.length ? ['Împreună cu ', lista(v.colegi.map(p => p.nume)), '.'] : 'Deocamdată ai breasla doar pentru tine.') : v.total < 3 ? 'Jocul merge de la trei oameni în sus. Mai cheamă pe cineva!' : `Sunteți ${v.total}, așa că fiecare joacă pentru sine. De la opt oameni în sus se fac bresle.`),
      v.bresle ? h('div', { class: 'schimb-breasla' }, h('p', { class: 'eticheta' }, 'Vrei la altă breaslă?'), h('div', {}, v.marimi.map((n, b) => h('button', { type: 'button', class: b === v.eu.breasla ? 'ales' : '', style: '--b:' + BRESLE[b].culoare, onclick: e => fa('muta', { breasla: b }, e.currentTarget) }, stema(b), h('span', {}, BRESLE[b].nume), h('b', {}, n))))) : null]);
    let deschis = v.total < 3;
    const reglaje = bloc(() => {
      const r = v.reglaje;
      if (!r) return [];
      const alege = (ce, d, ales, text) => h('button', { type: 'button', class: ales ? 'ales' : '', onclick: () => gazda(ce, d) }, text);
      return h('div', { class: 'reglaje' }, h('h3', {}, 'Tu ții jocul'),
        h('button', { type: 'button', class: 'mare', disabled: v.total < 3, onclick: e => fa('gazda', { ce: 'porneste' }, e.currentTarget) }, v.total < 3 ? 'Mai trebuie oameni' : 'Pornește jocul'),
        h('details', { open: deschis, ontoggle: e => { deschis = e.target.open; } }, h('summary', {}, 'Reglaje și jucători de probă'),
        h('div', { class: 'grup' }, h('span', {}, 'Bresle'), alege('cate', { n: 0 }, r.cate === 0, 'cât trebuie'), alege('cate', { n: 1 }, r.cate === 1, 'fără'), [3, 4, 5, 6].map(n => alege('cate', { n }, r.cate === n, n))),
        h('div', { class: 'grup' }, h('span', {}, 'Ture'), alege('ture', { n: 1 }, v.ture === 1, 'una'), alege('ture', { n: 2 }, v.ture === 2, 'două')),
        h('div', { class: 'grup' }, h('span', {}, 'Încălzire'), alege('incalzire', { da: true }, r.incalzire, 'da'), alege('incalzire', { da: false }, !r.incalzire, 'nu')),
        h('div', { class: 'grup' }, h('span', {}, 'De probă'), h('button', { type: 'button', onclick: () => gazda('boti', { cati: 4 }) }, '+4 jucători'), h('button', { type: 'button', disabled: !r.boti, onclick: () => gazda('faraboti') }, 'fără ei'))));
    });
    const pap = papusarie({
      culori: [culoareaMea()], buton: 'Trimite dansul', gata: 'Dansează pe ecranul mare!',
      text: 'Trage de marionetă cu degetele, chiar și cu două deodată. Când îți iese un dans, trimite-l pe ecranul mare.',
      trimite: (d, b) => fa('salut', d, b),
    });
    return {
      el: h('section', { class: 'faza' }, unde.el, reglaje.el, h('h3', { class: 'cu-loc' }, 'Până începe, joacă-te cu marioneta'), pap.el, REGULI()),
      schimba() {
        unde.arata(JSON.stringify([v.bresle, v.marimi, v.eu.breasla, v.colegi, v.total]));
        reglaje.arata(JSON.stringify([v.reglaje, v.ture, v.total < 3]));
        const nou = antet(); // breasla se poate schimba
        if (cap && cap.el.parentNode && cap.el.outerHTML !== nou.el.outerHTML) { cap.el.parentNode.replaceChild(nou.el, cap.el); cap = nou; pap.culori([culoareaMea()]); }
      },
      cadru: pap.cadru,
    };
  },

  reguli() {
    const altii = v.colegi.filter(p => p.id !== eu()).map(p => p.nume);
    return { el: priviti('Priviți ecranul mare', h('p', {}, solo() ? 'Regulile, într-o jumătate de minut. Fiecare joacă pentru sine.' : `Regulile, într-o jumătate de minut. Ești la ${laEi(v.echipa)}${altii.length ? ', cu ' + lista(altii) : ''}.`)) };
  },

  pregatire() {
    let ales = null, pap = null;
    const aleMele = () => TREBURI.filter(t => v.sarcini[t].includes(eu()));
    const facuta = t => (t === 'mima' ? v.sarcini.mima.every(x => v.scena.mime.includes(x)) : t === 'culoare' ? !!v.scena.culori : !!v.scena[t]);
    const curenta = () => (!v.scena.carte ? 'carte' : ales || aleMele().find(t => v.potFi.includes(t)) || null);

    const rol = bloc(() => {
      const r = aleMele();
      return solo() ? [h('h2', {}, 'Pregătește-ți scena'), h('p', {}, 'O carte și trei indicii pentru ea. Aproape, dar nu perfect: câștigi cel mai mult când te găsesc cam jumătate.')]
        : [h('h2', {}, 'Rolul tău: ', lista(r.map(t => ROL[t])) || 'ajutor'), h('p', {}, r.length ? `Runda aceasta ${lista(r.map(t => CE_FACE[t]))}. Ajutați-vă între voi, în șoaptă.` : 'Ajută-ți breasla cu idei, în șoaptă.')];
    });
    const pastile = bloc(() => h('div', { class: 'pastile' }, TREBURI.map(t => {
      const eAMea = aleMele().includes(t), gata = facuta(t), merge = gata && eAMea && t !== 'carte';
      return h('button', { type: 'button', class: (gata ? 'gata ' : '') + (eAMea ? 'mea ' : '') + (curenta() === t ? 'acum' : ''), disabled: !merge, onclick: () => { ales = t; schimba(); } },
        h('i'), h('b', {}, LUCRU[t]), solo() ? null : h('span', {}, lista(v.sarcini[t].map(id => (id === eu() ? 'tu' : coleg(id).nume)))));
    })));

    const sus = (titlu, ...text) => h('div', { class: 'alese' }, cartea(v.scena.carte), h('div', {}, h('h3', {}, titlu), text));
    const PANOURI = {
      carte() {
        const pot = v.potFi.includes('carte');
        const capitan = lista(v.sarcini.carte.map(id => coleg(id).nume));
        const buton = id => (pot ? { text: zi('Aceasta e cartea mea', 'Aceasta e cartea noastră'), f: b => fa('carte', { carte: id }, b) } : { text: 'O propun', f: b => fa('propune', { carte: id }, b) });
        return [h('h3', {}, pot ? 'Alege cartea pe care ' + zi('o arăți', 'o arătați') : `Cartea o alege ${capitan}`), h('p', { class: 'nota' }, pot ? 'Atinge o carte ca s-o vezi mare. ' + zi('Ceilalți', 'Celelalte bresle') + ' nu trebuie s-o afle.' : 'Atinge o carte ca s-o vezi mare și s-o propui.'), mana(buton)];
      },
      cuvant() {
        const camp = h('input', { type: 'text', maxlength: '16', value: v.scena.cuvant || '', placeholder: v.litera ? v.litera + '…' : 'un singur cuvânt', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', 'aria-label': 'Cuvântul' });
        const loc = h('div', { class: 'idei' });
        const da = () => pune(loc, idei(v.scena.carte, v.toana, v.litera).map(c => h('button', { type: 'button', onclick: () => { camp.value = c; } }, c)), h('button', { type: 'button', class: 'alt', 'aria-label': 'Alte idei', onclick: da }, '↻'));
        pune(loc, h('button', { type: 'button', class: 'alt', onclick: da }, 'Nu-mi vine nimic'));
        const b = h('button', { class: 'mare', type: 'submit' }, 'Acesta e cuvântul');
        return h('form', { onsubmit: async e => { e.preventDefault(); if (await fa('cuvant', { text: camp.value }, b)) { ales = null; camp.blur(); schimba(); } } },
          sus('Un singur cuvânt', h('p', {}, 'Nu spune ce se vede pe carte. Spune la ce te duce cu gândul.')), camp, loc, b);
      },
      culoare() {
        const cate = v.toana && v.toana.culori ? v.toana.culori : 1;
        let alese = (v.scena.culori || []).slice();
        const butoane = Object.keys(CULORI).map(c => h('button', { type: 'button', 'data-c': c, style: '--c:' + CULORI[c], onclick: () => alege(c) }, h('span', {}, c)));
        const b = cate > 1 ? h('button', { type: 'button', class: 'mare', onclick: e => trimite(e.currentTarget) }, 'Acestea sunt culorile') : null;
        const deseneaza = () => butoane.forEach(x => { const k = alese.indexOf(x.dataset.c); x.classList.toggle('ales', k >= 0); x.dataset.nr = k >= 0 && cate > 1 ? k + 1 : ''; });
        const trimite = async x => { if (await fa('culoare', { culori: alese }, x)) { ales = null; schimba(); } else { alese = []; deseneaza(); } };
        const alege = c => { alese = cate === 1 ? [c] : alese.includes(c) ? alese.filter(x => x !== c) : alese.concat(c).slice(-cate); deseneaza(); if (cate === 1) trimite(); };
        deseneaza();
        return [sus(cate > 1 ? 'Alege două culori' : 'Alege culoarea', h('p', {}, v.toana && v.toana.schimba ? 'Lumina scenei începe cu prima și trece la a doua.' : 'Cu ea se luminează scena. Poate fi una de pe carte ori una care doar i se potrivește.')), h('div', { class: 'culori' }, butoane), b];
      },
      mima() {
        pap = papusarie({ toana: v.toana && v.toana.la === 'mima' ? v.toana : null, culori: v.scena.culori ? v.scena.culori.map(c => CULORI[c]) : null, viu: !(v.toana && v.toana.viu === false), trimite: async (d, b) => { ales = 'mima'; const da = await fa('mima', d, b); if (!da) ales = null; return da; }, apoi: solo() ? null : () => { ales = null; schimba(); } });
        setTimeout(() => { const y = panou.el.getBoundingClientRect().top + scrollY - 62; if (scrollY < y) scrollTo({ top: y, behavior: 'smooth' }); }, 60); // scena întreagă, cu butoane cu tot
        const toana = v.toana && v.toana.la === 'mima' ? h('p', {}, h('b', { class: 'rosu' }, 'Toana regelui: '), v.toana.t) : null; // panglica de sus rămâne în afara ecranului
        return [sus('Mimează cartea', h('p', {}, 'Doar cât să ghicească unii. Fără litere și fără cifre.'), toana), pap.el];
      },
      gata() {
        const lipsa = TREBURI.filter(t => !facuta(t)), sc = v.scena;
        const AJUT = { cuvant: 'Scriu eu cuvântul', culoare: 'Aleg eu culoarea', mima: 'Fac eu mima' };
        return [sus(lipsa.length ? 'Ai terminat' : 'Totul e gata', h('p', {}, lipsa.length ? `Se mai așteaptă ${lista(lipsa.map(t => LUCRU[t]))}.` : zi('Așteaptă-i pe ceilalți și nu te trăda.', 'Așteptați-i pe ceilalți și nu vă trădați.')),
          h('div', { class: 'indicii' }, sc.cuvant ? h('b', {}, sc.cuvant) : null, (sc.culori || []).map(c => h('i', { style: 'background:' + CULORI[c] })))),
        v.potFi.filter(t => AJUT[t]).map(t => h('button', { type: 'button', class: 'mare', onclick: () => { ales = t; schimba(); } }, AJUT[t]))];
      },
    };
    const panou = bloc(t => { if (t !== 'mima') pap = null; return PANOURI[t](); });

    const schimb = bloc(() => {
      const altii = v.colegi.filter(p => p.id !== eu());
      if (solo() || !altii.length || aleMele().some(facuta)) return [];
      const rolurile = id => lista(TREBURI.filter(t => v.sarcini[t].includes(id)).map(t => ROL[t])) || 'ajutor';
      return h('button', { type: 'button', class: 'usor', onclick: () => deschideFoaia(h('div', { class: 'lista-foaie' }, h('h2', {}, 'Cu cine schimbi rolul?'), h('p', {}, 'Vorbiți întâi între voi.'),
        altii.map(p => h('button', { type: 'button', onclick: async e => { if (await fa('schimba', { cu: p.id, iau: !!(p.bot || p.lipsa) }, e.currentTarget)) inchideFoaia(); } }, om(p, culoareaMea()), h('b', {}, p.nume), h('span', {}, rolurile(p.id)))))) }, 'Schimb rolul cu cineva');
    });

    let pas = null;
    function schimba() {
      const t = curenta();
      if (pas !== null && pas !== (t || 'gata')) inchideFoaia(); // cartea mărită ține de pasul dinainte
      pas = t || 'gata';
      rol.arata(JSON.stringify(v.sarcini));
      pastile.arata(JSON.stringify([v.sarcini, v.scena, t]));
      const cheie = { carte: [v.mana, v.sugestii, v.potFi.includes('carte')], cuvant: [v.scena.carte], culoare: [v.scena.carte], mima: [v.scena.carte] };
      panou.arata((t || 'gata') + JSON.stringify(t ? cheie[t] : [v.scena, v.potFi]), t || 'gata');
      if (pap && v.scena.culori) pap.culori(v.scena.culori.map(c => CULORI[c]));
      schimb.arata(JSON.stringify([v.sarcini, v.colegi, v.scena]));
    }
    return { treaba: true, el: h('section', { class: 'faza pregatire' }, rol.el, panglica(v.toana), pastile.el, panou.el, schimb.el), schimba, cadru(t) { if (pap) pap.cadru(t); } };
  },

  scena() {
    const m = v.masa;
    if (m.viu.includes(eu())) return { treaba: true, el: h('section', { class: 'faza sus' }, h('h2', {}, 'Acum mimezi tu'), h('p', {}, 'Lângă ecran, fără sunete și fără litere. Ai 20 de secunde.'), h('div', { class: 'carte-mijloc' }, carte(m.carte))) };
    if (!m.casa && m.echipa === v.echipa.nr) return { el: priviti(zi('Ești pe scenă', 'Sunteți pe scenă'), h('p', {}, zi('Privește ecranul mare și nu te trăda.', 'Priviți ecranul mare și nu vă trădați, nici măcar cu un zâmbet.')), h('div', { class: 'carte-mijloc mic' }, carte(m.carte))) };
    return { el: priviti('Priviți ecranul mare', h('p', {}, m.casa ? 'O rundă de încălzire, fără puncte. Indiciile le dă jocul.' : `Pe scenă: ${echipa(m.echipa).nume}. Un cuvânt, o culoare și o mimă.`)) };
  },

  momeala() {
    const m = v.masa;
    if (v.echipa.nr === m.echipa) return { el: h('section', { class: 'faza sus' }, h('h2', {}, zi('Nu te trăda!', 'Nu vă trădați!')), h('p', {}, `Ceilalți caută acum în cărțile lor câte una care să semene cu ${zi('a ta', 'a voastră')}.`), indicii(m), h('div', { class: 'carte-mijloc mic' }, carte(m.carte))) };
    const panou = bloc(() => {
      const mai = v.cate - v.momeli.length;
      if (mai <= 0) return [h('h2', {}, v.cate > 1 ? 'Momelile sunt puse' : 'Momeala e pusă'), h('p', {}, 'Acum se amestecă toate cărțile.'), h('div', { class: 'puse' }, v.momeli.map(id => cartea(id)))];
      const pot = v.potAlege, cine = coleg(v.alege).nume;
      return [h('h2', {}, v.cate > 1 ? `Pune ${mai === 1 ? 'încă o momeală' : 'două momeli'}` : 'Pune o momeală'),
        h('p', {}, pot ? 'Care dintre cărțile ' + zi('tale', 'voastre') + ' se potrivește cu indiciile? Fiecare om păcălit e un punct pentru ' + zi('tine.', 'voi.') : `Runda aceasta alege ${cine}. Atinge o carte ca s-o propui.`),
        mana(id => (pot ? { text: 'Pun momeala aceasta', f: b => fa('momeala', { carte: id }, b) } : { text: 'O propun', f: b => fa('propune', { carte: id }, b) }))];
    });
    let puse = null;
    return { treaba: true, el: h('section', { class: 'faza' }, indicii(m), panou.el), schimba() {
      if (puse !== null && puse !== v.momeli.length) inchideFoaia();
      puse = v.momeli.length;
      panou.arata(JSON.stringify([v.mana, v.sugestii, v.momeli, v.potAlege, v.alege]));
    } };
  },

  vot() {
    const m = v.masa;
    if (v.direct) { // breasla de pe scenă vede voturile pe măsură ce vin
      const randuri = m.carti.map((id, k) => h('li', { class: k === v.real ? 'noi' : '' }, h('span', { class: 'lit' }, LITERE[k]), carte(id), h('div', {}, h('i'), k === v.real ? h('span', {}, zi('cartea ta', 'cartea voastră')) : null), h('b')));
      return { el: h('section', { class: 'faza' }, h('h2', {}, zi('Nu te trăda!', 'Nu vă trădați!')), h('p', {}, `Doar ${zi('tu vezi', 'voi vedeți')} cum se votează. Cel mai bine e când ${zi('te', 'vă')} găsesc cam jumătate.`), h('ul', { class: 'direct' }, randuri)),
        schimba() { const tot = Math.max(4, v.direct.reduce((a, b) => a + b, 0)); randuri.forEach((r, k) => { r.querySelector('i').style.width = v.direct[k] / tot * 100 + '%'; r.querySelector('b').textContent = v.direct[k]; }); } };
    }
    const spune = h('p');
    const locuri = m.carti.map((id, k) => {
      const aMea = v.aleNoastre.includes(k);
      return h('button', { type: 'button', class: 'loc' + (aMea ? ' anoastra' : ''), 'aria-label': `Cartea ${LITERE[k]}: ${CARTE[id].alt}`, onclick: () => mareste(m.carti, k, (_, i) => (v.aleNoastre.includes(i) ? { text: zi('Aceasta e momeala ta', 'Aceasta e momeala voastră'), oprit: true, f() {} } : { text: v.vot === i ? 'Votul tău e aici' : `Votez cartea ${LITERE[i]}`, f: b => (v.vot === i ? true : fa('vot', { k: i }, b)) }), i => LITERE[i]) },
        carte(id, LITERE[k]), h('span', { class: 'eticheta-vot' }, aMea ? zi('a ta', 'a voastră') : 'votul tău'));
    });
    return { treaba: true, el: h('section', { class: 'faza' }, indicii(m), h('h2', {}, 'Care e cartea adevărată?'), spune, h('div', { class: 'mana n' + m.carti.length }, locuri)),
      schimba() {
        locuri.forEach((l, k) => l.classList.toggle('votata', v.vot === k));
        pune(spune, v.vot === null ? 'Atinge o carte ca s-o vezi mare și s-o votezi.' : `Ai votat ${LITERE[v.vot]}. Te poți răzgândi până se stinge lumânarea.`, v.dublu ? h('b', {}, ' Votul tău cântărește cât două, fiindcă sunteți mai puțini.') : null);
      } };
  },

  balanta() {
    const m = v.masa, r = v.rezultat, peScena = !m.casa && m.echipa === v.echipa.nr;
    let batai = v.aplauze || 0, deTrimis = 0, timer = null, aratat = false;
    const cat = h('span', {}, '');
    const palme = m.casa || peScena ? null : h('button', { type: 'button', class: 'palme', onclick: () => {
      if (batai >= 10) return;
      batai++;
      deTrimis++;
      palme.classList.remove('bate');
      void palme.offsetWidth;
      palme.classList.add('bate');
      scrie();
      if (!timer) timer = setTimeout(() => { const n = deTrimis; deTrimis = 0; timer = null; fa('aplauze', { n }); }, 320);
    } }, h('i', {}, '👏'), h('b', {}, 'Aplaudă mima'), cat);
    const scrie = () => { pune(cat, batai >= 10 ? 'Ajunge, au auzit!' : batai ? `${batai} din 10` : 'Cine strânge cele mai multe aplauze ia un titlu la sfârșit.'); };
    scrie();
    const el = priviti('Priviți balanța', h('p', {}, 'Întâi ies la iveală momelile, apoi cartea adevărată.'));
    function arata() {
      const p = r.plus, bine = v.vot === r.real;
      let titlu, text;
      if (peScena) {
        titlu = p.scena ? 'Bine jucat!' : r.gasit ? 'Prea ușor' : 'Prea greu';
        text = !r.total ? 'N-a votat nimeni.' : `${r.gasit === 1 ? 'Un vot a fost' : cuDe(r.gasit, 'vot', 'voturi') + ' au fost'} pentru cartea ${zi('ta', 'voastră')}, din ${r.total}.`;
      } else {
        titlu = v.vot === null ? 'N-ai votat' : bine ? 'Ai găsit-o!' : 'Te-a prins o momeală';
        text = bine ? 'Cartea ' + LITERE[r.real] + ' era cea adevărată.' : v.vot === null ? 'Data viitoare, alege până se stinge lumânarea.' : m.casa ? 'Cartea adevărată era ' + LITERE[r.real] + '.' : `Ai votat cartea pusă de ${laEi(echipa(m.ale[v.vot]))}.`;
      }
      const randuri = m.casa ? [h('li', {}, 'A fost o încălzire. De acum se pun și punctele.')] : [
        peScena ? h('li', {}, h('span', {}, 'De pe scenă'), h('b', {}, plus(p.scena))) : null,
        !peScena ? h('li', {}, h('span', {}, zi('Pentru votul tău', 'Pentru voturile voastre bune')), h('b', {}, plus(p.gasite))) : null,
        !peScena ? h('li', {}, h('span', {}, 'De la cei păcăliți de momeală'), h('b', {}, plus(p.pacalit))) : null,
        h('li', {}, h('span', {}, zi('Runda aceasta', v.echipa.nume) + (r.mult > 1 ? ' (puncte duble)' : '')), h('b', {}, plus(p.tot)))];
      pune(el, h('h2', { class: bine || (peScena && p.scena) ? 'bine' : '' }, titlu), h('p', {}, text), h('ul', { class: 'socoteala' }, randuri), palme);
    }
    return { el, cadru() { if (!aratat && ora() >= v.dezvaluit) { aratat = true; arata(); vibreaza(40); } } };
  },

  clasament() {
    const l = v.echipe.slice().sort((a, b) => b.puncte - a.puncte), loc = l.findIndex(e => e.nr === v.echipa.nr) + 1;
    return { el: priviti(`Locul ${loc} din ${l.length}`, h('ul', { class: 'socoteala clas' }, l.map(e => h('li', { class: e.nr === v.echipa.nr ? 'noi' : '', style: '--b:' + e.culoare }, h('span', {}, e.nume), h('b', {}, e.puncte)))), v.tura < v.ture ? h('p', {}, 'În tura a doua punctele sunt duble.') : null) };
  },

  chemare() {
    const c = v.chemare, a = echipa(c.echipa), b = c.la === null || c.la === undefined ? null : echipa(c.la), noi = v.echipa.nr === c.echipa;
    if (c.pas === 'alege' && !noi) return { el: priviti('Chemarea', h('p', {}, `${a.nume} sunt pe ultimul loc și pot chema la ei pe cineva de la altă breaslă. Poate chiar pe tine.`)) };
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
      if (c.chemat && c.chemat.id === eu()) return { treaba: true, el: priviti(`${a.nume} te cheamă la ei!`, h('p', {}, 'Dacă pleacă cineva la schimb, de la tura a doua joci cu ei.')) };
      if (noi) return { treaba: true, el: h('section', { class: 'faza sus' }, h('h2', {}, `Cine pleacă la ${laEi(b)}?`), h('p', {}, `În schimb, la voi vine ${c.chemat.nume}. Punctele rămân la bresle.`), h('button', { type: 'button', class: 'mare', onclick: e => fa('merg', {}, e.currentTarget) }, `Merg eu la ${laEi(b)}`)) };
      return { el: priviti('Chemarea', h('p', {}, `${a.nume} au chemat la ei un om de la ${laEi(b)}: ${c.chemat.nume}.`)) };
    }
    const mutat = c.pleaca && [c.pleaca.id, c.chemat.id].includes(eu());
    return { el: priviti(mutat ? `Acum ești la ${laEi(v.echipa)}` : c.pleaca ? 'S-a făcut schimbul' : 'Fără schimb', h('p', {}, mutat ? 'Bun venit! Cărțile lor sunt acum și ale tale.' : c.pleaca ? `${c.chemat.nume} joacă la\u00a0${laEi(a)}, iar ${c.pleaca.nume} la\u00a0${laEi(b)}.` : 'Rămâne fiecare în breasla sa.')) };
  },

  final() {
    const TITLU = { ochi: 'Ochiul ager', vulpe: 'Vulpea serii', marioneta: 'Marioneta serii' };
    const intai = v.echipe.slice().sort((a, b) => b.puncte - a.puncte)[0];
    return { el: h('section', { class: 'faza sus' }, h('h2', { class: v.loc === 1 ? 'bine' : '' }, v.loc === 1 ? zi('Ai câștigat!', 'Ați câștigat!') : `Locul ${v.loc} din ${v.din}`),
      v.loc === 1 ? null : h('p', {}, `${solo() ? 'A câștigat' : 'Au câștigat'} ${intai.nume}, cu ${cuDe(intai.puncte, 'punct', 'puncte')}.`),
      v.titluri.length ? h('ul', { class: 'titluri' }, v.titluri.map(t => h('li', {}, TITLU[t]))) : null,
      v.voturi ? h('p', {}, `${v.gasite === 0 ? 'N-ai găsit nicio carte' : 'Ai găsit ' + cuDe(v.gasite, 'carte', 'cărți')} din ${v.voturi}.`) : null,
      v.gazda ? h('button', { type: 'button', class: 'mare', onclick: e => fa('gazda', { ce: 'nou' }, e.currentTarget) }, 'Jucăm iar') : h('p', { class: 'nota' }, 'Dacă mai jucați o dată, rămâi pe pagina aceasta.')) };
  },
};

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
