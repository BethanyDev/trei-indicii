'use strict';
// Desenează cărțile cu GPT Image 2.6 prin fal.ai, câteva deodată, apoi le netezește (neted.py). Fiecare desen costă bani.
//   node atelier/deseneaza.js                    arată ce mai e de desenat și cam cât costă; nu cheltuie nimic
//   node atelier/deseneaza.js --da leu gaina     desenează doar cărțile numite
//   node atelier/deseneaza.js --da --toate       desenează tot ce lipsește; dacă se oprește, reia de unde a rămas
//   … --plafon 10    se oprește la 10 dolari     … --odata 6    câte deodată (atât lasă fal.ai unui cont nou-nouț: 2)
// Cheia se citește din FAL_KEY sau din fișierul numit în CHEIE_FAL. Nu se scrie și nu se arată nicăieri.
// Modelele de stil sunt imaginile din atelier/lucru/model (nu intră în GitHub); mai târziu, chiar cărțile aprobate.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const { CARTI } = require('../carti.js');
const { noi, scene } = require('./carti.js');
const { cerere } = require('./stil.js');
const LUCRU = path.join(__dirname, 'lucru'), ORIGINALE = path.join(LUCRU, 'carti'), GATA = path.join(LUCRU, 'gata');
const PRET = 0.105; // dolari pentru un desen de 1024×1536, măsurat pe primele cărți

const toate = CARTI.map(c => ({ id: c.id, scena: scene[c.id] })).concat(noi.map(c => ({ id: c.id, scena: c.scena })));
const arg = process.argv.slice(2), are = x => arg.includes(x), dupa = (x, d) => are(x) ? +arg[arg.indexOf(x) + 1] : d;
const plafon = dupa('--plafon', 10), odata = dupa('--odata', 2);
const numite = arg.filter((x, i) => !x.startsWith('--') && !['--plafon', '--odata'].includes(arg[i - 1]));
const straine = numite.filter(id => !toate.some(c => c.id === id));
if (straine.length) { console.error('Nu știu cărțile: ' + straine.join(', ')); process.exit(1); }
const lipsa = toate.filter(c => (are('--toate') || !numite.length || numite.includes(c.id)) && !fs.existsSync(path.join(ORIGINALE, c.id + '.png')));

console.log(`${toate.length} cărți, ${toate.length - toate.filter(c => !fs.existsSync(path.join(ORIGINALE, c.id + '.png'))).length} desenate; de desenat acum: ${lipsa.length}, cam ${(lipsa.length * PRET).toFixed(2)} $.`);
if (!are('--da') || !(numite.length || are('--toate'))) { console.log('Nu am desenat nimic. Pentru desen: --da și cărțile, ori --da --toate.'); process.exit(0); }

const cheie = process.env.FAL_KEY || ((fs.readFileSync(process.env.CHEIE_FAL || '/dev/null', 'utf8').match(/^\s*(?:export\s+)?FAL_KEY\s*=\s*["']?([^"'\r\n#]+)/m) || [])[1] || '').trim();
if (!cheie) { console.error('Lipsește cheia: pune FAL_KEY sau CHEIE_FAL.'); process.exit(1); }
const ascunde = t => String(t).split(cheie).join('[cheie]');
const antet = { Authorization: 'Key ' + cheie, 'Content-Type': 'application/json', 'X-Fal-Store-IO': '0', 'X-Fal-Object-Lifecycle-Preference': JSON.stringify({ expiration_duration_seconds: 86400 }) };
const model = path.join(LUCRU, 'model');
const referinte = fs.readdirSync(model).filter(f => /\.(jpg|png)$/.test(f)).sort()
  .map(f => `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(path.join(model, f)).toString('base64'));
if (!referinte.length) { console.error('Lipsesc modelele de stil din atelier/lucru/model.'); process.exit(1); }

const stai = ms => new Promise(r => setTimeout(r, ms));
async function json(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: antet, signal: AbortSignal.timeout(60000) }), t = await r.text();
  if (!r.ok) throw Object.assign(Error(ascunde(r.status + ' ' + t.slice(0, 300))), { cod: r.status });
  return JSON.parse(t);
}
async function deseneaza(c) {
  const q = await json('https://queue.fal.run/openai/gpt-image-2.6/sunburst/edit', { method: 'POST', body: JSON.stringify({
    prompt: cerere(c.scena), image_urls: referinte, image_size: { width: 1024, height: 1536 }, quality: 'high', output_format: 'png', num_images: 1 }) });
  for (const t0 = Date.now(); (await json(q.status_url)).status !== 'COMPLETED';) {
    if (Date.now() - t0 > 300000) throw Error('prea mult timp');
    await stai(2500);
  }
  const u = (await json(q.response_url)).images[0].url;
  const b = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : Buffer.from(await (await fetch(u)).arrayBuffer());
  const f = path.join(ORIGINALE, c.id + '.png');
  fs.writeFileSync(f + '.nou', b); fs.renameSync(f + '.nou', f); // un desen plătit nu rămâne niciodată pe jumătate scris
}

(async () => {
  fs.mkdirSync(ORIGINALE, { recursive: true }); fs.mkdirSync(GATA, { recursive: true });
  const rand = lipsa.slice(), gata = [], rele = []; let cheltuit = 0, oprit = '';
  await Promise.all(Array.from({ length: odata }, async () => {
    for (let c; !oprit && (c = rand.shift());) {
      if (cheltuit + PRET > plafon) { oprit = `am ajuns la plafonul de ${plafon} $`; break; }
      cheltuit += PRET;
      try { await deseneaza(c); gata.push(c.id); console.log(`${c.id} ✓  (${gata.length}/${lipsa.length}, cam ${cheltuit.toFixed(2)} $)`); }
      catch (e) {
        rele.push(c.id); console.log(`${c.id} ✗  ${ascunde(e.message)}`);
        if ([401, 402, 403].includes(e.cod)) oprit = 'fal.ai a refuzat cheia sau nu mai e credit';
      }
    }
  }));
  if (gata.length) {
    const b = spawnSync('blender', ['-b', '--factory-startup', '-P', path.join(__dirname, 'neted.py'), '--', ...gata.flatMap(id => [path.join(ORIGINALE, id + '.png'), path.join(GATA, id + '.png')])], { encoding: 'utf8' });
    if (b.status || gata.some(id => !fs.existsSync(path.join(GATA, id + '.png')))) { console.error('neted.py nu a mers:\n' + (b.stderr || b.stdout || b.error || '').toString().slice(-800)); process.exitCode = 1; }
  }
  console.log(`Gata: ${gata.length} desenate, ${rele.length} cu eroare${rele.length ? ' (' + rele.join(' ') + ')' : ''}${oprit ? '; oprit: ' + oprit : ''}.`);
  if (rele.length || oprit) process.exitCode = 1;
})();
