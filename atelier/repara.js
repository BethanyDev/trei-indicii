'use strict';
// Repară o carte desenată greșit (o mână în plus, un cap lipsă): îi dă modelului chiar desenul ei, spune ce e de schimbat
// și arată locul cu o mască. Restul cărții rămâne neatins, punct cu punct. Costă cât un desen nou; greșelile mici se scot
// gratuit cu retus.py.
//   node atelier/repara.js                          arată ce mai e de reparat și cam cât costă
//   node atelier/repara.js --da [nume…] [--plafon 50]
//   node atelier/repara.js --lipeste nume…          lipește din nou răspunsul primit; nu costă nimic
// Reparațiile sunt în reparatii.json: "nume": { "unde": [contur, …], "ce": "schimbarea, în engleză" }; un contur e o listă
// de puncte [x, y] din desenul de 1024×1536. Dacă modelul a trecut peste margini, "petic": [contur, …] spune cât se ia din
// răspunsul lui, iar "pastrat": [contur, …] ce se decupează înapoi din desenul vechi. Desenul dinainte rămâne în
// lucru/incercari/<nume>-nereparat.png: cât e acolo, cartea e socotită reparată. Ca să mai încerci o dată, pune-l la loc în
// lucru/carti. Cu "afara": true cartea nu intră în joc cât așteaptă reparația.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { desen, cheltuit } = require('./fal.js');
const L = path.join(__dirname, 'lucru'), lista = require('./reparatii.json'), PRET = 0.105;
const loc = (d, n) => path.join(L, d, n + '.png'), magick = (...a) => execFileSync('magick', a);
const arg = process.argv.slice(2), plafon = arg.includes('--plafon') ? +arg[arg.indexOf('--plafon') + 1] : 10;
const numite = arg.filter((x, i) => !x.startsWith('--') && arg[i - 1] !== '--plafon');
const straine = numite.filter(n => !lista[n]);
if (straine.length) { console.error('Nu sunt în reparatii.json: ' + straine.join(', ')); process.exit(1); }
const deFacut = Object.keys(lista).filter(n => (!numite.length || numite.includes(n)) && !fs.existsSync(loc('incercari', n + '-nereparat')));

const contururi = l => ['-size', '1024x1536', 'xc:black', '-fill', 'white', ...l.flatMap(c => ['-draw', 'polygon ' + c.map(p => p.join(',')).join(' ')]), '-alpha', 'off'];
async function repara(n) {
  const { unde, ce } = lista[n], vechi = loc('carti', n), masca = loc('incercari', n + '-masca'), nou = loc('incercari', n + '-raspuns');
  fs.mkdirSync(path.join(L, 'incercari'), { recursive: true });
  magick(...contururi(unde), masca);
  const b = await desen({ nume: 'repara-' + n, latime: 1024, inaltime: 1536, imagini: [vechi], masca, prompt: `Edit this finished ink-and-colour drawing. Make only the change described below, inside the masked area. Everything else stays exactly as it is: the same composition and framing, the same figures in the same places, the same hand-inked dark brown outlines, flat muted colours and paper grain. The new parts are drawn by the same hand, in the same style, and join the old lines without a seam. No text, no letters, no signature, no border.\nThe change: ${ce}` });
  fs.writeFileSync(nou, b);
  fs.copyFileSync(vechi, loc('incercari', n + '-nereparat'));
  lipeste(n);
}
// Modelul ține restul desenului pe loc, la punct, dar îl mai atinge pe ici, pe colo. Se ia din răspunsul lui doar locul
// schimbat, cu ce iese puțin peste mască și cu margini moi.
function lipeste(n) {
  const { unde, petic, pastrat } = lista[n], vechi = loc('incercari', n + '-nereparat');
  const peste = (jos, sus, masca) => [jos, '(', sus, '-alpha', 'off', '(', ...masca, ')', '-compose', 'CopyOpacity', '-composite', ')', '-compose', 'Over', '-composite', '-alpha', 'off'];
  magick(...peste(vechi, loc('incercari', n + '-raspuns'), [...contururi(petic || unde), '-morphology', 'Dilate', 'Disk:26', '-blur', '0x7']), loc('carti', n));
  if (pastrat) magick(...peste(loc('carti', n), vechi, [...contururi(pastrat), '-blur', '0x0.6']), loc('carti', n));
}
if (arg[0] === '--lipeste') { numite.forEach(lipeste); process.exit(0); } // doar lipirea, din nou, fără să coste
(async () => {
  console.log(`De reparat: ${deFacut.join(', ') || 'nimic'}; cam ${(deFacut.length * PRET).toFixed(2)} $. Cheltuit până acum: ${cheltuit().toFixed(2)} $.`);
  if (!arg.includes('--da') || !deFacut.length) { if (deFacut.length) console.log('Pentru reparat: node atelier/repara.js --da [nume…]'); return; }
  if (cheltuit() + deFacut.length * PRET > plafon) { console.error(`Ar trece de plafonul de ${plafon} $.`); process.exit(1); }
  await Promise.all(deFacut.map(n => repara(n).then(() => console.log(n + ' ✓'), e => { console.log(n + ' ✗ ' + e.message); process.exitCode = 1; })));
  console.log(`Gata. Cheltuit până acum: ${cheltuit().toFixed(2)} $.`);
})();
