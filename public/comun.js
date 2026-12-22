'use strict';
// Unelte comune pentru ecranul mare și pentru telefon.
const { ANIMALE, BRESLE, CULORI } = TREI.continut;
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
