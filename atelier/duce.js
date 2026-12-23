#!/usr/bin/env node
'use strict';
// Duce arta în joc: din atelier/lucru/ face imaginile mici din public/arta/, apoi scrie carti.js și surori.js.
//   node atelier/duce.js            face doar ce lipsește ori s-a schimbat
//   node atelier/duce.js --tot      le face pe toate din nou
// Intră în joc doar cărțile care au desen în lucru/carti/. Restul rămân idei, în atelier/carti/.
// Desenele netezite (…/gata/) sunt doar un popas: se fac singure din originale când e nevoie și se pot șterge oricând.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { carti, engleza } = require('./carti.js');
const { masoara } = require('./culori.js');
const { surori } = require('./surori.js');
const { netezeste } = require('./neted.js');
const { ANIMALE, SUNETE, BRESLE, CULORI_SINGUR } = require('../continut.js');
const L = path.join(__dirname, 'lucru'), RAD = path.join(__dirname, '..'), ARTA = path.join(RAD, 'public', 'arta');
const TOT = process.argv.includes('--tot');

const WEBP = q => ['-define', 'webp:method=6', '-define', 'webp:use-sharp-yuv=1', '-quality', String(q)];
const lat = (l, q = 84) => ['-resize', l + 'x', ...WEBP(q)];
// Pe hârtie și în nișa de aur, desenele par mai stinse decât sunt: se luminează puțin și se ascut după micșorare.
const poza = (l, i, q) => ['-resize', `${l}x${i}!`, '-unsharp', '0x0.6+0.5+0.01', '-channel', 'RGB', '-evaluate', 'multiply', '1.12', '+channel', '-modulate', '100,110', ...WEBP(q)];

const treburi = []; // { din, spre, args, original: desenul plătit din care se netezește „din” }
const du = (din, spre, args, original) => treburi.push({ din: path.join(L, din), spre: path.join(ARTA, spre), args, original: original && path.join(L, original) });

// ——— sculpturile (cadre.sh) ———
// Ce umple ecranul are două mărimi: cea obișnuită și cea din mari/, pentru monitoarele de peste 3000 de puncte.
// Un desen schimbat după ce a ajuns pe site își schimbă și numele (de aici „-b”): browserele îl țin minte pe cel vechi.
for (const [d, l, q] of [['', 2560, 78], ['mari/', 5120, 66]]) {
  for (const n of ['altar-5', 'altar-6', 'altar-7', 'sala']) du(n + '.png', `${d}${n}-b.webp`, lat(l, q));
  du('sala-slava.png', `${d}sala-slava.webp`, lat(l, q)); // sala în care a intrat soarele, pentru câștigători
  du('sala-rama.png', d + 'sala-rama-b.webp', ['-define', 'webp:alpha-quality=80', ...lat(l, q)]); // arcul și coloanele, fără perete
  // Ce se vede în jurul planșei când monitorul nu e exact 16:9. Spre margini se pierde în umbră, ca ochiul să rămână la joc.
  const umbra = (la, i, spre, aproape, departe) => ['-resize', `${la}x${i}!`, '-modulate', '100,92', '(', '-size', `${la}x${i}`, '-define', 'gradient:direction=' + spre, `gradient:#150a06${aproape}-#150a06${departe}`, ')', '-compose', 'over', '-composite', ...WEBP(q - 4)];
  du('imprejur-stanga.png', d + 'imprejur-stanga.webp', umbra(l / 2, l * 0.5625, 'West', '52', 'bd'));
  du('imprejur-dreapta.png', d + 'imprejur-dreapta.webp', umbra(l / 2, l * 0.5625, 'East', '52', 'bd'));
  du('imprejur-coama.png', d + 'imprejur-coama.webp', umbra(l, l / 5, 'North', '30', 'ff'));
  du('imprejur-poala.png', d + 'imprejur-poala.webp', umbra(l, l / 5, 'South', '30', 'ff'));
}
for (const c of ['rosu', 'portocaliu', 'galben', 'verde', 'albastru', 'violet', 'alb', 'negru', 'stins']) {
  du(`fereastra-${c}.png`, `ferestre/${c}.webp`, lat(800, 80));
  du(`fereastra-${c}.png`, `ferestre/mici/${c}.webp`, lat(220, 82));
}
du('sfesnic.png', 'sfesnic-b.webp', lat(480));
du('ceara.png', 'ceara-b.webp', ['-channel', 'R', '-evaluate', 'multiply', '1.1', '-channel', 'G', '-evaluate', 'multiply', '1.03', '-channel', 'B', '-evaluate', 'multiply', '.8', '+channel', ...lat(480)]); // Blender o face rozalie lângă flacără
du('foc.png', 'foc.webp', ['-define', 'webp:alpha-quality=92', ...WEBP(80)]); // foaia cu cele 96 de cadre ale flăcării
du('chenar.png', 'chenar.webp', lat(480, 88));
// Sulul: 52 de puncte pe unitate (pana și pecetea, 60). Telefonul primește jumătate, ca să se încarce repede.
for (const [n, l] of [['foaie', 2080], ['capat-stanga', 208], ['capat-dreapta', 208], ['panglica', 1248], ['pecete', 360], ['pana', 480]]) {
  du(`sul-${n}.png`, `sul/${n}.webp`, lat(l, 84));
  if (n !== 'pana') du(`sul-${n}.png`, `sul/mici/${n}.webp`, lat(l / 2, 82));
}
for (const n of ['placa-rosu', 'placa-albastru']) du(n + '.png', `butoane/${n}.webp`, lat(1584, 84));
for (const n of ['dala', 'dala-aleasa', 'camp']) du(n + '.png', `butoane/${n}.webp`, [...(n === 'dala-aleasa' ? ['-modulate', '116,88', '-level', '0%,76%'] : []), ...lat(320, 86)]); // foița de aur, mai luminoasă: pe ea se scrie cu negru
for (const n of ['sunet', 'fara-sunet', 'ecran', 'ecran-mic', 'pauza', 'reia', 'timp', 'inchide', 'stanga', 'dreapta', 'proba', 'acasa']) du(`nastur-${n}.png`, `butoane/${n}.webp`, lat(312, 84));
for (const n of [1, 2, 3, 4, 5, 6, 7]) du(`numar-${n}.png`, `numere/${n}.webp`, ['-trim', '+repage', ...lat(312, 86)]); // floarea cu numărul cărții: tăiată la margine, deci mijlocul imaginii e mijlocul florii
for (const n of ['rosu', 'albastru']) du(`nastur-gol-${n}.png`, `butoane/gol-${n}.webp`, lat(624, 84));
for (const p of ['sus', 'mijloc', 'jos']) du(`tel-${p}.png`, `tel-${p}.webp`, lat(1170, 80));
du('rama-mare.png', 'rama.webp', ['-resize', '960x1440!', ...WEBP(84)]);
du('rama-mare.png', 'rama-mica.webp', ['-resize', '330x495!', ...WEBP(84)]);

// ——— numele jocului (logo/sculpteaza.sh) ———
// Logo-ul ales e „Inițiala”. La poartă și pe telefon stă întreg. În tabără, unde e loc puțin pe înălțime, stă pe un singur rând,
// din două imagini: pătratul cu A și restul literelor, sub care mai încape un rând despre joc.
// Pe peretele albastru, aurul se luminează și primește o umbră moale, ca numele să se citească din fundul sălii.
const peAlbastru = ['-trim', '+repage', '-channel', 'RGB', '-evaluate', 'multiply', '1.28', '+channel', '-modulate', '100,96',
  '(', '-clone', '0', '-background', '#050a1c', '-shadow', '85x34+0+8', ')', '(', '-clone', '0', '-background', '#0a0402', '-shadow', '75x12+0+14', ')', '(', '-clone', '0', ')',
  '-delete', '0', '-background', 'none', '-layers', 'merge', '+repage'];
for (const [d, l] of [['', 1600], ['mari/', 3072], ['mici/', 900]]) du('logo/initiala.png', `sigla/${d}logo.webp`, [...peAlbastru, ...lat(l)]);
du('logo/initiala-rand.png', 'sigla/semn.webp', ['-crop', '672x720+0+0', '+repage', ...peAlbastru, ...lat(400)]);
du('logo/initiala-rand.png', 'sigla/litere.webp', ['-crop', '3168x720+672+0', '+repage', ...peAlbastru, ...lat(1680)]);
// Iconițele: în fila browserului și pe ecranul telefonului.
for (const [n, l] of [['fila', 96], ['telefon', 180]]) du(`logo/icoana-${n}.png`, `icoana-${n}.png`, ['-resize', `${l}x${l}`, '-strip', '-define', 'png:compression-level=9', '-colors', '200']);

// ——— blazoanele ———
const NUME_BRESLE = ['pescarii', 'pastorii', 'zidarii', 'corabierii', 'semanatorii', 'olarii'];
if (NUME_BRESLE.length !== BRESLE.length) throw Error('fiecare echipă are nevoie de un blazon');
NUME_BRESLE.forEach((n, i) => du(`blazoane/gata/${n}.png`, `blazoane/${i}.webp`, lat(360, 86)));
// Scuturile goale, pentru cine joacă singur: culoarea lui, iar peste ea ecranul pune animalul.
CULORI_SINGUR.forEach((c, i) => treburi.push({ din: path.join(L, 'scut.png'), spre: path.join(ARTA, 'blazoane', `gol-${i}.webp`), inainte: true,
  args: ['-size', '1000x1150', 'xc:' + c, '(', '-size', '100x115', 'radial-gradient:#9a9a9a-#585858', '-distort', 'SRT', '50,57 1.35 0 38,36', '-resize', '1000x1150!', ')', '-compose', 'overlay', '-composite',
    '(', path.join(L, 'scut-masca.png'), '-blur', '0x1', ')', '-alpha', 'off', '-compose', 'copy_opacity', '-composite', path.join(L, 'scut.png'), '-compose', 'over', '-composite', ...lat(360, 86)] }));

// ——— desenele mici ———
for (const a of ANIMALE) du(`semne/taiate/${a.id}.png`, `animale/${a.id}.webp`, lat(288, 84));
for (const s of SUNETE) du(`semne/taiate/s-${s.id}.png`, `sunete/${s.id}.webp`, lat(240, 84));
for (const s of ['ochi', 'culoare', 'cuvant', 'mima', 'momeala', 'vot', 'raspuns', 'coroana']) du(`semne/taiate/r-${s}.png`, `semne/${s}.webp`, lat(240, 84));
for (const s of ['palme', 'ochi-mari', 'ochi-inchisi', 'mana']) du(`semne/taiate/${s}.png`, `semne/${s}.webp`, lat(300, 84));
// Cine alege cartea: un evantai din trei cărți văzute din spate, cu contur de cerneală, ca să stea lângă semnele desenate.
const DOS = path.join(L, 'semne', 'dos.png'), rotita = g => ['(', '-clone', '0', '-distort', 'SRT', `750,1260 1 ${g}`, '+repage', ')'];
treburi.push({ din: DOS, spre: path.join(ARTA, 'semne', 'alege.webp'), inainte: true,
  args: ['-size', '480x720', 'xc:none', '-fill', '#3a1d10', '-draw', 'roundrectangle 0,0 479,719 44,44', '-fill', '#e2ac3f', '-draw', 'roundrectangle 16,16 463,703 32,32', '-fill', '#3a1d10', '-draw', 'roundrectangle 44,44 435,675 14,14',
    '(', DOS, '-resize', '380x620!', '-modulate', '112,118', ')', '-geometry', '+50+50', '-composite', '-background', 'none', '-gravity', 'center', '-extent', '1500x1500', '-virtual-pixel', 'none',
    ...rotita(-24), ...rotita(24), ...rotita(0), '-delete', '0', '-layers', 'flatten', '-trim', '+repage', '-resize', '228x228', '-gravity', 'center', '-extent', '240x240', ...WEBP(84)] });
for (const n of [1, 2, 3]) du(`semne/gata/sala-${n}.png`, `odaia-${n}.webp`, ['-resize', '1200x800!', '-channel', 'RGB', '-evaluate', 'multiply', '1.10', '+channel', '-modulate', '100,108', ...WEBP(72)], `semne/sala-${n}.png`);
du('semne/gata/dos.png', 'carti/dos.webp', poza(720, 1080, 74), 'semne/dos.png');
du('semne/gata/dos.png', 'carti/mici/dos.webp', poza(330, 495, 70), 'semne/dos.png');

// ——— cărțile ———
// O carte cu "afara" în reparatii.json stă deoparte până o repară repara.js.
const reparatii = require('./reparatii.json'), asteapta = c => reparatii[c.id] && reparatii[c.id].afara && !fs.existsSync(path.join(L, 'incercari', c.id + '-nereparat.png'));
const cuDesen = carti.filter(c => fs.existsSync(path.join(L, 'carti', c.id + '.png')) && !asteapta(c));
for (const c of cuDesen) {
  du(`gata/${c.id}.png`, `carti/${c.id}.webp`, poza(720, 1080, 67), `carti/${c.id}.png`);
  du(`gata/${c.id}.png`, `carti/mici/${c.id}.webp`, poza(330, 495, 64), `carti/${c.id}.png`);
}

const magick = args => new Promise((gata, esec) => {
  const p = spawn('magick', args); let spus = '';
  p.stderr.on('data', x => { spus += x; }); p.on('error', esec);
  p.on('close', cod => (cod ? esec(Error('magick: ' + spus.slice(0, 400))) : gata()));
});
async function deodata(l, n, f) { const r = l.slice(); await Promise.all(Array.from({ length: n }, async () => { while (r.length) await f(r.shift()); })); }

(async () => {
  const lipsa = treburi.map(t => t.original || t.din).filter(f => !fs.existsSync(f)).map(f => path.relative(L, f));
  if (!cuDesen.length) lipsa.push('carti/');
  if (lipsa.length) throw Error('Lipsesc din atelier/lucru/ (vezi README): ' + [...new Set(lipsa)].join(', '));
  const scris = f => (fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0);
  const noi = treburi.filter(t => TOT || scris(t.spre) < scris(t.original || t.din));
  const deNetezit = new Map(noi.filter(t => t.original && scris(t.din) < scris(t.original)).map(t => [t.din, t.original]));
  for (const f of deNetezit.keys()) fs.mkdirSync(path.dirname(f), { recursive: true });
  if (deNetezit.size) await netezeste([...deNetezit].map(([netezit, original]) => [original, netezit]), 5);
  await deodata(noi, 8, async t => {
    fs.mkdirSync(path.dirname(t.spre), { recursive: true });
    await magick([...(t.inainte ? [] : [t.din]), ...t.args, t.spre]);
  });
  // ce nu mai are carte pleacă
  const bune = new Set(cuDesen.map(c => c.id + '.webp').concat('dos.webp'));
  for (const d of ['carti', 'carti/mici']) for (const f of fs.readdirSync(path.join(ARTA, d))) if (f.endsWith('.webp') && !bune.has(f)) fs.rmSync(path.join(ARTA, d, f));

  // culorile adevărate ale desenului: cele spuse la idee, dacă se văd, apoi cele care ies în evidență
  await deodata(cuDesen, 8, async c => { c.parti = await masoara(path.join(ARTA, 'carti', 'mici', c.id + '.webp')); });
  const media = {}; for (const c of cuDesen) for (const k in c.parti) media[k] = (media[k] || 0) + c.parti[k] / cuDesen.length;
  for (const c of cuDesen) {
    const cat = k => c.parti[k] || 0, iese = k => cat(k) / (media[k] + 0.04);
    const l = c.culori.filter(k => cat(k) >= 0.07);
    for (const k of Object.keys(media).sort((a, b) => iese(b) - iese(a))) if (l.length < 3 && !l.includes(k) && cat(k) >= 0.03) l.push(k);
    c.culoriVazute = l.slice(0, 4).sort((a, b) => iese(b) - iese(a));
  }

  const en = engleza(), faraEngleza = cuDesen.filter(c => !en.has(c.id)).map(c => c.id);
  if (faraEngleza.length) throw Error('Fără engleză, în atelier/carti/en/: ' + faraEngleza.join(' '));
  const texte = x => [x.titlu, x.loc, x.poveste, x.alt];
  const rand = c => '  ' + JSON.stringify([c.id, c.culoriVazute.join(' '), c.mima, Object.entries(c.m).map(([k, v]) => k + v).join(' '), texte(c), texte(en.get(c.id))]) + ',\n';
  fs.writeFileSync(path.join(RAD, 'carti.js'), `'use strict';
// Cărțile jocului. Fișierul îl scrie atelier/duce.js din atelier/carti/*.txt; nu se schimbă de mână.
// Desenele stau în public/arta/carti/<id>.webp (mari) și public/arta/carti/mici/<id>.webp (pentru telefon).
//
// La fiecare: id, culorile care se văd în desen, mima jucătorilor de probă, motivele (la ce duce cu gândul), apoi, în română și
// în engleză: titlul, locul din Biblie ori din istorie, povestea într-o frază (apare abia după vot) și ce se vede.
(function () {
const NODE = typeof module === 'object' && !!module.exports;
const { L } = NODE ? require('./continut') : TREI.continut;
const CARTI = [
${cuDesen.map(rand).join('')}].map(([id, culori, mima, m, ro, en]) => ({
  id, culori: culori.split(' '), mima, m: Object.fromEntries(m.split(' ').map(x => [x.slice(0, -1), +x.slice(-1)])),
  get titlu() { return L(ro[0], en[0]); }, get loc() { return L(ro[1], en[1]); }, get poveste() { return L(ro[2], en[2]); }, get alt() { return L(ro[3], en[3]); },
}));

const api = { CARTI };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).carti = api;
})();
`);
  const s = surori(cuDesen);
  fs.writeFileSync(path.join(RAD, 'surori.js'), `'use strict';
// Cărți care se confundă ușor una cu alta. Din ele primesc celelalte echipe cărțile false, ca votul să aibă suspans.
// Pentru fiecare carte, de la cea mai asemănătoare. Fișierul îl scrie atelier/duce.js; cum se socotește: atelier/surori.js.
(function () {
const NODE = typeof module === 'object' && !!module.exports;
const SURORI = {
${cuDesen.map(c => `  ${c.id}: '${s[c.id].join(' ')}',\n`).join('')}};
for (const k in SURORI) SURORI[k] = SURORI[k].split(' ');
const api = { SURORI };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).surori = api;
})();
`);
  const mb = d => fs.readdirSync(d, { recursive: true }).reduce((a, f) => a + (f.endsWith('.webp') ? fs.statSync(path.join(d, f)).size : 0), 0) / 1048576;
  console.log(`${noi.length} imagini noi; ${cuDesen.length} de cărți în joc; public/arta are ${mb(ARTA).toFixed(1)} MB.`);
  const fara = carti.filter(c => !cuDesen.includes(c)).map(c => c.id);
  if (fara.length) console.log(`Fără desen încă (${fara.length}): ${fara.join(' ')}`);
})().catch(e => { console.error(e.message); process.exitCode = 1; });
