'use strict';
// „node test/marioneta.js”: marioneta trasă la întâmplare, cu fiecare toană, trebuie să rămână întreagă și pe scenă;
// ce se înregistrează trebuie să se vadă la fel; iar fiecare mimă de pe cărți trebuie să existe.
const assert = require('assert');
const { Marioneta, film, scrie, citeste, dreapta, POZE, LAT, PODEA, CADRE } = require('../marioneta');
const { TOANE } = require('../continut');
const { CARTI } = require('../carti');
const { Joc } = require('../joc');

let sam = 20261222;
const rnd = () => { sam = (sam + 0x6D2B79F5) | 0; let t = Math.imul(sam ^ (sam >>> 15), 1 | sam); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let verificari = 0;
const LEGATURI = [[1, 2, 30, 'trunchiul'], [0, 1, 12, 'gâtul'], [1, 3, 34, 'mâna stângă'], [1, 4, 34, 'mâna dreaptă'], [2, 5, 40, 'piciorul stâng'], [2, 6, 40, 'piciorul drept']];

function pozaBuna(p, unde, joc = 5) {
  assert.ok(p.x.concat(p.y, p.f).every(Number.isFinite), `${unde}: poza are numere stricate`);
  assert.ok(p.x.every(x => x >= 0 && x <= LAT) && p.y.every(y => y >= -14 && y <= PODEA + 0.01), `${unde}: o bucată a ieșit de pe scenă`);
  for (const [a, b, lung, nume] of LEGATURI) {
    const d = Math.hypot(p.x[a] - p.x[b], p.y[a] - p.y[b]);
    assert.ok(d <= lung + joc, `${unde}: ${nume} s-a întins la ${d.toFixed(1)} în loc de ${lung}`);
    verificari++;
  }
}

// ——— o tragem la întâmplare, cu unul ori două degete, cu fiecare toană ———
const reguli = [{ id: 'nicio toană' }, ...TOANE.filter(t => t.la === 'mima')];
for (const r of reguli) {
  for (let n = 0; n < 40; n++) {
    const m = new Marioneta(r), poze = [], degete = new Map();
    for (let i = 0; i < 480; i++) {
      if (rnd() < 0.03 && degete.size < 2) { const d = 'd' + i, p = [rnd() * LAT, 20 + rnd() * 112]; m.prinde(d, ...p); degete.set(d, p); }
      for (const [d, p] of degete) {
        p[0] += (rnd() - 0.5) * 26;
        p[1] += (rnd() - 0.5) * 26;
        m.trage(d, ...p);
        if (rnd() < 0.02) { m.lasa(d); degete.delete(d); }
      }
      m.pas();
      if (i % (60 / CADRE) === 0) { const p = m.poza(); pozaBuna(p, r.id); poze.push(p); }
    }
    // înregistrarea: aceeași mișcare, cu o abatere cât un fir de păr
    const inapoi = citeste(scrie(poze));
    assert.strictEqual(inapoi.length, poze.length);
    inapoi.forEach((q, k) => { for (let i = 0; i < 7; i++) { assert.ok(Math.abs(q.x[i] - poze[k].x[i]) < 0.03 && Math.abs(q.y[i] - Math.max(0, poze[k].y[i])) < 0.03, `${r.id}: înregistrarea nu seamănă cu mișcarea`); verificari++; } });
    const f = film({ clip: scrie(poze) }, r);
    for (let s = 0; s < 3; s += 0.07) pozaBuna(f.la(s * f.durata / 3), r.id + ', film', 9);
  }
}

// ——— mimele gata făcute: toate cele de pe cărți există și stau pe scenă, cu fiecare toană ———
for (const c of CARTI) for (const m of [].concat(c.mima || [], c.mime || [])) assert.ok(POZE[m], `cartea „${c.titlu}”: nu există mima „${m}”`);
for (const id of Object.keys(POZE)) for (const r of reguli) {
  const f = film({ mima: id }, r);
  assert.ok(f.durata > 0.2 && f.durata < 14, `${id}: ține ${f.durata} secunde`);
  for (let k = 0; k <= 40; k++) pozaBuna(f.la(f.durata * k / 40), `${id} (${r.id})`, 9);
}

// ——— jocul primește o înregistrare bună și refuză una stricată ———
const joc = new Joc({});
const om = joc.adaugaJucator({ nume: 'Ilinca', animal: 'leu' });
const lung = scrie(Array.from({ length: 8 * CADRE }, () => dreapta()));
joc.actiune(om.id, 'salut', { clip: lung });
assert.strictEqual(joc.vedereEcran().jucatori[0].salut, lung);
for (const rau of ['', 'abc', lung + lung + lung, lung.replace('A', '<'), null, 7]) assert.throws(() => joc.actiune(om.id, 'salut', { clip: rau }), `o înregistrare stricată a trecut: ${String(rau).slice(0, 12)}`);

console.log(`Marioneta e întreagă: ${reguli.length} feluri de joc, ${Object.keys(POZE).length} de mime gata făcute, ${verificari.toLocaleString('ro')} de verificări.`);
