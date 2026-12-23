'use strict';
// „npm run site”: face în dosarul _site/ jocul pentru internet (GitHub Pages).
// E aceeași pagină ca pe calculator, dar cu legatura-online.js: ecranul mare ține jocul în browser, iar
// telefoanele vorbesc cu el prin internet. Pe GitHub, pasul acesta îl face singur .github/workflows/site.yml.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAD = path.join(__dirname, '..');
const DEST = path.join(RAD, '_site');
const citeste = (...p) => fs.readFileSync(path.join(RAD, ...p), 'utf8');

// Pune un pachet CommonJS din node_modules într-un singur fișier pentru browser.
function impacheteaza(intrare) {
  const module = [];
  const indici = new Map();
  function adauga(fisier, sursa) {
    if (indici.has(fisier)) return indici.get(fisier);
    const i = module.length;
    indici.set(fisier, i);
    module.push(null);
    const dependente = {};
    for (const [, cerut] of sursa.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const gasit = require.resolve(cerut, { paths: [path.dirname(fisier)] });
      dependente[cerut] = adauga(gasit, fs.readFileSync(gasit, 'utf8'));
    }
    module[i] = `[function (module, exports, require) {\n${sursa}\n}, ${JSON.stringify(dependente)}]`;
    return i;
  }
  adauga(path.join(RAD, 'intrare.js'), intrare);
  return `(function () {\nvar definitii = [\n${module.join(',\n')}\n];\nvar gata = {};\n` +
    'function incarca(i) {\n  if (gata[i]) return gata[i].exports;\n  var m = gata[i] = { exports: {} };\n' +
    '  definitii[i][0].call(m.exports, m, m.exports, function (n) { return incarca(definitii[i][1][n]); });\n  return m.exports;\n}\nincarca(0);\n})();\n';
}

const fisiere = {
  'stil.css': citeste('public', 'stil.css'),
  'legatura.js': citeste('public', 'legatura-online.js'),
  'qrcode.js': '// Codul QR, din pachetul „qrcode” (licență MIT, github.com/soldair/node-qrcode).\n' + impacheteaza(
    "const nucleu = require('qrcode/lib/core/qrcode');\n" +
    "const svg = require('qrcode/lib/renderer/svg-tag');\n" +
    'globalThis.QR_SVG = function (text, optiuni) { return svg.render(nucleu.create(text, optiuni), optiuni); };\n'),
};
for (const f of ['comun.js', 'scena.js', 'pana.js', 'lista-sunete.js', 'sunet.js', 'ecran.js', 'jucator.js']) fisiere[f] = citeste('public', f);
for (const f of ['continut.js', 'carti.js', 'surori.js', 'istoric.js', 'joc.js']) fisiere[f] = citeste(f);

// Versiunea intră în adresele fișierelor, ca browserele să nu amestece fișiere vechi cu noi după o publicare.
const amprenta = crypto.createHash('sha256');
for (const nume of Object.keys(fisiere).sort()) amprenta.update(nume + '\0' + fisiere[nume] + '\0');
const versiune = amprenta.digest('hex').slice(0, 10);
const pagina = citeste('public', 'index.html').replace(/(src|href)="([a-z-]+\.(?:js|css))"/g, (tot, ce, nume) => {
  if (!fisiere[nume]) throw new Error(`Pagina cere ${nume}, care nu e printre fișierele site-ului.`);
  return `${ce}="${nume}?v=${versiune}"`;
});

fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST);
for (const [nume, text] of Object.entries(fisiere)) fs.writeFileSync(path.join(DEST, nume), text);
fs.writeFileSync(path.join(DEST, 'index.html'), pagina);
fs.writeFileSync(path.join(DEST, '.nojekyll'), '');
for (const d of ['arta', 'sunete', 'litere']) fs.cpSync(path.join(RAD, 'public', d), path.join(DEST, d), { recursive: true });
const kb = Object.values(fisiere).reduce((s, t) => s + Buffer.byteLength(t), 0) / 1024;
console.log(`Site-ul e gata în _site/ (versiunea ${versiune}, ${Object.keys(fisiere).length + 1} fișiere, ${Math.round(kb)} KB).`);
