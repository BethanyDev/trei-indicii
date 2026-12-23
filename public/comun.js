'use strict';
// Unelte comune pentru ecranul mare și pentru telefon.
const { L, LIMBI, puneLimba, inLimba, limbaDeAcum, ANIMALE, BRESLE, CULORI, NUME_CULORI, CULORI_SINGUR, SUNETE, SPUNE, MIME, TOANE } = TREI.continut;
const CARTE = {};
for (const k of TREI.carti.CARTI) CARTE[k.id] = k;
const ANIMAL = {};
for (const a of ANIMALE) ANIMAL[a.id] = a;

// Creează elemente fără innerHTML: textul jucătorilor nu poate strica pagina.
function h(tag, atribute, ...copii) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(atribute || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  adauga(el, copii);
  return el;
}
// „s-o”, „v-ați”, „te-a”: un rând nu se rupe la liniuță. Semnul pus după ea nu se vede.
const legat = t => String(t).replace(/([A-Za-zĂÂÎȘȚăâîșț])-(?=[A-Za-zĂÂÎȘȚăâîșț])/g, '$1-\u2060');
function adauga(el, copii) {
  for (const c of copii) {
    if (Array.isArray(c)) adauga(el, c);
    else if (c != null && c !== false) el.appendChild(c instanceof Node ? c : document.createTextNode(legat(c)));
  }
}
function pune(el, ...copii) { while (el.firstChild) el.removeChild(el.firstChild); adauga(el, copii); return el; }
// Doar pentru semnele jocului, niciodată pentru text scris de jucători.
function desenat(svg) { const d = document.createElement('div'); d.innerHTML = svg; return d.firstElementChild; }

// Ceasul jocului: toți văd aceeași numărătoare inversă. Pe internet, telefonul își potrivește
// ceasul mai exact, din drumul dus-întors al mesajelor (seteazaDecalaj), și nu mai ascultă de restul.
let decalajCeas = 0;
let ceasPrecis = false;
function seteazaCeas(acumServer) { if (!ceasPrecis) decalajCeas = acumServer - Date.now(); }
function seteazaDecalaj(d) { decalajCeas = d; ceasPrecis = true; }
function acum() { return Date.now() + decalajCeas; }

// localStorage poate lipsi (navigare privată strictă); jocul merge și fără el.
const tine = {
  ia(cheie, unde) { try { return JSON.parse((unde || localStorage).getItem(cheie) || 'null'); } catch (e) { return null; } },
  pune(cheie, v, unde) { try { if (v === null) (unde || localStorage).removeItem(cheie); else (unde || localStorage).setItem(cheie, JSON.stringify(v)); } catch (e) { /* fără păstrare */ } },
};

// ——— limba ———
// Fiecare aparat are limba lui: ecranul mare, cea aleasă la intrare; telefonul, cea aleasă pe el, iar până atunci pe a
// ecranului (codul QR o poartă în adresă).
function alegeLimba(l) { puneLimba(l); document.documentElement.lang = limbaDeAcum(); }
alegeLimba((/[?&]l=([a-z]{2})\b/.exec(location.search) || [])[1] || 'ro');
const ghilimele = t => L(`„${t}”`, `“${t}”`);
// Ce nu merge, spus omului, în limba lui.
const eroarea = (ro, en) => new Error(L(ro, en || ro));

// „1 om”, „3 oameni”, „20 de oameni”
function cuDe(n, unu, multi) {
  if (n === 1) return '1 ' + unu;
  const r = n % 100;
  return n + (n !== 0 && (r === 0 || r >= 20) ? ' de ' : ' ') + multi;
}
const cati = (n, unu, multi, one, many) => L(cuDe(n, unu, multi), n + ' ' + (n === 1 ? one : many));
// Clasamentul: după puncte, iar la egalitate după câte cărți adevărate a găsit echipa.
const inOrdine = l => l.slice().sort((a, b) => b.puncte - a.puncte || b.gasite - a.gasite || a.nr - b.nr);
const laEgal = (a, b) => a.puncte === b.puncte && a.gasite === b.gasite;
const lista = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + L(' și ', ' and ') + a[a.length - 1]);

// Cum se cheamă o echipă în mijlocul frazei: „Pescarii”, dar „la Pescari”; în engleză, „the Fishermen”. Când fiecare joacă
// singur, e numele omului.
const laEi = e => (e.breasla === null ? e.nume : L(e.nume.slice(0, -1), 'the ' + e.nume));
// Numele echipelor vin în limba gazdei; aici se pun în limba aparatului acestuia.
function numeleEchipelor(...liste) { for (const e of [].concat(...liste)) if (e && e.breasla !== null && e.breasla !== undefined) e.nume = BRESLE[e.breasla].nume; }
// Porunca regelui și mima spusă în cuvinte (pentru jucătorii de probă) vin ca numere și chei.
const porunca = t => TOANE.find(x => x.id === t.id).t.replace('{L}', t.litera || '');
const mimaInCuvinte = p => p.map(x => MIME[x]).join(L(', apoi ', ', then '));

// ——— arta: tot ce e desenat stă în arta/ (o face atelier/duce.js) ———
const ARTA = 'arta/';
const imagine = (cale, clasa, alt) => h('img', { src: ARTA + cale + '.webp', class: clasa || null, alt: alt || '', draggable: 'false', decoding: 'async' });
// Un medalion aurit pe care apeși: semnul lui (arta/butoane/), ce scrie dedesubt (ori nimic) și ce face.
const nastur = (semnul, eticheta, titlu, f, clasa) => h('button', { type: 'button', class: 'nastur ' + (clasa || ''), title: titlu, 'aria-label': titlu, onclick: f }, imagine('butoane/' + semnul), eticheta ? h('span', {}, eticheta) : null);
// Aduce dinainte ce urmează să se vadă, ca nimic să nu apară pe bucăți.
const aduse = new Map();
function adu(cai) {
  for (const c of cai) if (!aduse.has(c)) { const i = new Image(); i.src = ARTA + c + '.webp'; aduse.set(c, i); }
  while (aduse.size > 60) aduse.delete(aduse.keys().next().value); // nu ține minte la nesfârșit
}
// Numele jocului, ca logo: una ori mai multe imagini din arta/sigla/; numele îl spune ultima.
const sigla = (...parti) => h('h1', { class: 'sigla' }, parti.map((x, i) => imagine('sigla/' + x, null, i === parti.length - 1 ? TREI.continut.NUME : '')));
const desenAnimal = id => (ANIMAL[id] ? imagine('animale/' + id, 'animalul') : null);
const desenSunet = k => imagine('sunete/' + SUNETE[k].id, 'sunetul');

// Semnele fiecărui rol și ale fiecărui pas din rundă: aceleași în tutorial, pe ecranul mare și pe telefon.
const SEMNE = { ochi: 'semne/ochi', alege: 'semne/alege', culoare: 'semne/culoare', cuvant: 'semne/cuvant', mima: 'semne/mima', momeala: 'semne/momeala', vot: 'semne/vot', raspuns: 'semne/raspuns', sunet: 'sunete/clopot', coroana: 'semne/coroana' };
const LINII = {
  sageata: '<path d="M2.500 12H20M13.500 5.500L20.500 12L13.500 18.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
};
const semn = (nume, clasa) => (SEMNE[nume] ? imagine(SEMNE[nume], 'semn ' + (clasa || '')) : desenat(`<svg class="semn ${clasa || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${LINII[nume]}</svg>`));
const titlulSerii = t => ({ mima: L('Mima serii', 'Mime of the evening'), cuvant: L('Cuvântul serii', 'Word of the evening'), ochi: L('Ochiul ager', 'Sharpest eye'), vulpe: L('Vulpea serii', 'Fox of the evening') })[t]; // de la încheiere
const face = t => ({ alege: L('cartea', 'the card'), mima: L('mima', 'the mime'), culoare: L('culoarea', 'the color'), cuvant: L('cuvântul', 'the word'), sunet: L('sunetul', 'the sound') })[t]; // ce are de dat fiecare, așa cum vede toată lumea

// Blazonul unei echipe; cine joacă singur are scutul în culoarea lui, cu animalul lui pe el.
const stema = b => imagine('blazoane/' + b, 'stema', BRESLE[b].nume);
function pavaza(e, clasa) {
  return h('span', { class: 'pavaza ' + (clasa || '') }, e.breasla === null ? [imagine('blazoane/gol-' + Math.max(0, CULORI_SINGUR.indexOf(e.culoare))), desenAnimal(e.animal)] : stema(e.breasla));
}
// Un om: animalul lui, pe culoarea echipei.
function om(p, culoare, clasa) {
  return h('span', { class: 'om ' + (clasa || ''), style: `--b:${culoare || '#5b6480'}`, title: p.nume }, desenAnimal(p.animal));
}
// O carte: desenul, iar peste el rama aurită. Pe ecranul mare vine desenul mare; pe telefon, cel mic (în afară de cartea mărită).
function carte(id, clasa, mare = document.body.classList.contains('ecran')) {
  return h('div', { class: 'carte ' + (clasa || '') }, imagine((mare ? 'carti/' : 'carti/mici/') + id, 'poza', id === 'dos' ? '' : CARTE[id].alt), h('i', { class: 'rama' }));
}
// Numărul unei cărți de pe masă, în floarea lui de aur (atelier/butoane.py). Stă mereu în fața cărții, și când cartea e cu spatele.
const floare = n => imagine('numere/' + n, 'floare', String(n));

// Literele groase se aduc de la început, ca să nu-și schimbe forma când apar prima oară.
addEventListener('load', () => { if (document.fonts && document.fonts.load) for (const x of ['700 1em Grenze', '700 1em "Alegreya Sans"', '800 1em "Alegreya Sans"']) document.fonts.load(x, 'aăâîșț').catch(() => {}); });

// Un mesaj scurt, pe un sul mic, scris pe loc. Dispare singur.
let timerMesaj = null;
function arataMesaj(text, ms = 3400) {
  const el = document.getElementById('mesaj'), p = h('p', {}, text);
  if (!el) return;
  pune(el, sul('', p));
  el.hidden = false;
  PANA.scrie(p, { dupa: 260, iute: 95, cel_mult: 700, singur: true });
  clearTimeout(timerMesaj);
  timerMesaj = setTimeout(() => { el.hidden = true; }, ms + 500);
}
// Un anunț stă pe ecran cât e nevoie de el: pauza, legătura pierdută, sunetul încă oprit. Fiecare, pe sulul lui.
const anunturi = {}; // care → { el, p, text }
function anunta(care, da, text, o) {
  const x = anunturi[care];
  if (!da) { if (x) { x.el.remove(); delete anunturi[care]; } return; }
  if (x) { if (x.text !== text) PANA.rescrie(x.p, x.text = text, { ...o, singur: true, tacut: true }); return; }
  const p = h('p', {}, text), el = h('div', { class: 'anunt a-' + care, role: 'status' }, sul('', p));
  anunturi[care] = { el, p, text };
  document.body.appendChild(el);
  PANA.scrie(p, { dupa: 450, tacut: true, singur: true, ...o });
}
