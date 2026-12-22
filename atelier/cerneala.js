'use strict';
// Trece desenele din carti.js în cerneală și acuarelă pe pergament. Rezultatul: atelier/lucru/carti/<id>.png, 1000×1500.
//   node atelier/cerneala.js            toate cărțile
//   node atelier/cerneala.js corabie leu   doar acestea
// Are nevoie de Google Chrome (face din SVG imagine) și de Blender (are Python cu numpy).
const fs = require('fs'), os = require('os'), path = require('path'), { execFile, execFileSync } = require('child_process');
const { CARTI } = require('../carti.js');
const LUCRU = path.join(__dirname, 'lucru'), CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', BLENDER = process.env.BLENDER || 'blender';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : CARTI.map(k => k.id);
const NEGRU = '#17121c';
for (const d of ['svg', 'png', 'carti']) fs.mkdirSync(path.join(LUCRU, d), { recursive: true });

// razele cerului ies mult din carte; ele primesc culori proprii, ca să poată fi socotite o singură suprafață
const eRaza = t => { const n = (t.match(/points="([^"]+)"/) || [])[1]; return !!n && n.split(/[ ,]+/).some(v => Math.abs(+v) > 150); };
const cap = s => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice">${s}</svg>`;
function pregateste(id) {
  const k = CARTI.find(c => c.id === id), cer = {};
  if (!k) throw new Error('Nu există cartea ' + id);
  const d = k.d().replace(/<polygon [^>]*\/>/g, t => !eRaza(t) ? t : t.replace(/fill="(#[0-9a-f]{6})"/i, (m, h) => {
    h = h.toLowerCase(); if (!cer[h]) { const n = Object.keys(cer).length; cer[h] = `#0${n}ff0${n}`; }
    return `fill="${cer[h]}" data-r="1"`;
  }));
  const culori = d.replaceAll(`stroke="${NEGRU}"`, 'stroke="none"');
  const linii = d.replaceAll('data-r="1"', 'stroke="none"').replace(/#[0-9a-fA-F]{6}\b/g, h => h.toLowerCase() === NEGRU ? '#000000' : '#ffffff');
  const scrie = (n, t) => fs.writeFileSync(path.join(LUCRU, 'svg', n), t);
  scrie(id + '-c.svg', cap(`<g stroke="none" shape-rendering="crispEdges">${culori}</g>`));
  scrie(id + '-l.svg', cap(`<rect x="-5" y="-5" width="110" height="160" fill="#fff"/><g stroke="#000" stroke-width="0.8" stroke-linejoin="round">${linii}</g>`));
  scrie(id + '.txt', Object.entries(cer).map(([a, b]) => a + ' ' + b).join('\n'));
}
function poza(nume) { // Chrome fără fereastră, cu profil propriu, șters la sfârșit
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-'));
  return new Promise((gata, rau) => execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--user-data-dir=' + profil,
    '--window-size=1000,1500', '--screenshot=' + path.join(LUCRU, 'png', nume + '.png'), 'file://' + path.join(LUCRU, 'svg', nume + '.svg')], { timeout: 30000 }, e => {
    fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); e ? rau(e) : gata();
  }));
}
(async () => {
  ids.forEach(pregateste);
  const coada = ids.flatMap(id => [id + '-c', id + '-l']);
  await Promise.all(Array.from({ length: 6 }, async () => { while (coada.length) await poza(coada.shift()); }));
  process.stdout.write(execFileSync(BLENDER, ['-b', '--factory-startup', '-P', path.join(__dirname, 'cerneala.py'), '--', LUCRU, ...ids], { encoding: 'utf8', maxBuffer: 1e8 }).split('\n').filter(l => /^gata|rror/.test(l)).join('\n') + '\n');
})().catch(e => { console.error(e); process.exit(1); });
