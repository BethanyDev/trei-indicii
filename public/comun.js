'use strict';
// Unelte comune pentru ecranul mare și pentru telefon.
const { ANIMALE, BRESLE, CULORI, SUNETE, SPUNE } = TREI.continut;
const CARTE = {};
for (const k of TREI.carti.CARTI) CARTE[k.id] = k;
const ANIMAL = {};
for (const a of ANIMALE) ANIMAL[a.id] = a;
const LITERE = 'ABCDEFGHIJKLMN';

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
// Doar pentru desenele jocului (cărți, steme), niciodată pentru text scris de jucători.
function desenat(svg) { const d = document.createElement('div'); d.innerHTML = svg; return d.firstElementChild; }

// Ceasul jocului: toți văd aceeași numărătoare inversă. Pe internet, telefonul își potrivește
// ceasul mai exact, din drumul dus-întors al mesajelor (seteazaDecalaj), și nu mai ascultă de restul.
let decalajCeas = 0;
let ceasPrecis = false;
function seteazaCeas(acumServer) { if (!ceasPrecis) decalajCeas = acumServer - Date.now(); }
function seteazaDecalaj(d) { decalajCeas = d; ceasPrecis = true; }
function acum() { return Date.now() + decalajCeas; }

// „1 om”, „3 oameni”, „20 de oameni”
function cuDe(n, unu, multi) {
  if (n === 1) return '1 ' + unu;
  const r = n % 100;
  return n + (n !== 0 && (r === 0 || r >= 20) ? ' de ' : ' ') + multi;
}
// Clasamentul: după puncte, iar la egalitate după câte cărți adevărate a găsit echipa.
const inOrdine = l => l.slice().sort((a, b) => b.puncte - a.puncte || b.gasite - a.gasite || a.nr - b.nr);
const laEgal = (a, b) => a.puncte === b.puncte && a.gasite === b.gasite;
const lista = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' și ' + a[a.length - 1]);

// Cum se cheamă o echipă în mijlocul frazei: „Pescarii”, dar „la Pescari”. Când fiecare joacă singur, e numele omului.
const laEi = e => (e.breasla === null ? e.nume : e.nume.slice(0, -1));

// Unele telefoane și televizoare nu au desenele noi; atunci folosim unul mai vechi.
const cacheEmoji = new Map();
function emojiMerge(e) {
  if (cacheEmoji.has(e)) return cacheEmoji.get(e);
  let bun = true;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.textBaseline = 'top';
    x.font = '20px sans-serif';
    x.fillText(e, 0, 0);
    const d = x.getImageData(0, 0, 24, 24).data;
    bun = false;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 60 && (Math.abs(d[i] - d[i + 1]) > 18 || Math.abs(d[i + 1] - d[i + 2]) > 18)) { bun = true; break; }
    }
  } catch (err) { bun = true; }
  cacheEmoji.set(e, bun);
  return bun;
}
function desenAnimal(id) {
  const a = ANIMAL[id];
  if (!a) return '•';
  return a.alt && !emojiMerge(a.e) ? a.alt : a.e;
}

// Semnele fiecărui rol și ale fiecărui pas din rundă: aceleași în tutorial, pe ecranul mare și pe telefon.
const SEMNE = {
  mima: '<circle cx="12" cy="4.600" r="3"/><path d="M3.500 4.500L9.600 10H14.400L20.500 4.500M12 10V15M12 15L8 21.500M12 15L16 21.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  culoare: '<path d="M3.500 22V11Q4.500 4.500 12 1Q19.500 4.500 20.500 11V22ZM6 19.500H11V12H6ZM13 19.500H18V12H13ZM12 4.200A2.700 2.700 0 0 0 12 9.600A2.700 2.700 0 0 0 12 4.200Z" fill-rule="evenodd"/>',
  sunet: '<path d="M12 2a2 2 0 0 1 2 2c3 .9 4.200 3.500 4.200 7 0 3.800.9 5 2 6.200H3.800c1.100-1.200 2-2.400 2-6.200 0-3.500 1.200-6.100 4.200-7a2 2 0 0 1 2-2ZM9.300 19h5.400a2.700 2.700 0 0 1-5.400 0Z"/>',
  cuvant: '<path d="M3 3.500h18a1 1 0 0 1 1 1V16a1 1 0 0 1-1 1h-9.500L6 22v-5H3a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1Z"/>',
  momeala: '<path d="M14.500 2V14.500a4.600 4.600 0 0 1-9.200 0V12L9 15" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14.500" cy="3" r="2.200"/><path d="M17 9.500q4-.5 5 2.500-3 2.500-6 .6Z"/>',
  vot: '<path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3.600 9.300 3.300 3.500 5.700-7.300" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  raspuns: '<path d="M12 1.500l3 7 7.500.6-5.700 4.900 1.800 7.400L12 17.400l-6.600 4 1.800-7.400L1.500 9.100 9 8.500Z"/>',
  lupa: '<circle cx="10" cy="10" r="6.600" fill="none" stroke="currentColor" stroke-width="2.800"/><path d="M15.200 15.200L21 21" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/>',
  sageata: '<path d="M2.500 12H20M13.500 5.500L20.500 12L13.500 18.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  ochi: '<path d="M1.500 12Q6.500 5 12 5t10.500 7Q17.500 19 12 19T1.500 12Zm10.500-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" fill-rule="evenodd"/><circle cx="12" cy="12" r="1.900"/>',
};
const semn = (nume, clasa) => desenat(`<svg class="semn ${clasa || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SEMNE[nume]}</svg>`);
const FACE = { mima: 'mimează', culoare: 'culoarea', cuvant: 'cuvântul', sunet: 'sunetul' }; // rolurile, așa cum le vede toată lumea

// Stema unei bresle și scutul unui om (animalul lui, pe culoarea breslei).
const stema = b => desenat(`<svg class="stema" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">${BRESLE[b].stema}</svg>`);
function pavaza(e, clasa) { // scutul echipei: stema breslei ori animalul celui care joacă singur
  return h('span', { class: 'pavaza ' + (clasa || ''), style: `--b:${e.culoare}` }, e.breasla === null ? h('span', { class: 'emo' }, desenAnimal(e.animal)) : stema(e.breasla));
}
function om(p, culoare, clasa) {
  return h('span', { class: 'om ' + (clasa || ''), style: `--b:${culoare || '#4a4056'}`, title: p.nume }, h('span', { class: 'emo' }, desenAnimal(p.animal)));
}
function carte(id, litera, clasa) {
  return h('div', { class: 'carte ' + (clasa || '') }, desenat(TREI.carti.desen(id)), litera ? h('b', { class: 'lit' }, litera) : null);
}

let timerMesaj = null;
function arataMesaj(text, ms = 3400) {
  const el = document.getElementById('mesaj');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timerMesaj);
  timerMesaj = setTimeout(() => { el.hidden = true; }, ms);
}

// localStorage poate lipsi (navigare privată strictă); jocul merge și fără el.
const tine = {
  ia(cheie, unde) { try { return JSON.parse((unde || localStorage).getItem(cheie) || 'null'); } catch (e) { return null; } },
  pune(cheie, v, unde) { try { if (v === null) (unde || localStorage).removeItem(cheie); else (unde || localStorage).setItem(cheie, JSON.stringify(v)); } catch (e) { /* fără păstrare */ } },
};
