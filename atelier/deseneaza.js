'use strict';
// Desenează cărțile cu GPT Image 2.6 prin fal.ai, câteva deodată, apoi le netezește (neted.py). Fiecare desen costă bani.
//   node atelier/deseneaza.js                    arată ce mai e de desenat și cam cât costă; nu cheltuie nimic
//   node atelier/deseneaza.js --da leu gaina     desenează doar cărțile numite
//   node atelier/deseneaza.js --da --toate       desenează tot ce lipsește; dacă se oprește, reia de unde a rămas
//   … --plafon 10    se oprește când toate pornirile la un loc au ajuns la 10 dolari (socoteala: lucru/cheltuieli.csv)
//   … --odata 6      câte cereri deodată; ce trece peste limita contului stă la coadă la fal.ai, nu se pierde
// Fiecare cerere trimisă se scrie în lucru/cereri.json până vine desenul: dacă pică netul, la pornirea următoare se ia de acolo.
// Cheia se citește din FAL_KEY sau din fișierul numit în CHEIE_FAL. Nu se scrie și nu se arată nicăieri.
// Modelele de stil sunt imaginile din atelier/lucru/model (nu intră în GitHub); mai târziu, chiar cărțile aprobate.
const fs = require('fs'), path = require('path');
const { carti } = require('./carti.js');
const { cerere } = require('./stil.js');
const { netezeste, lipsesc } = require('./neted.js');
const LUCRU = path.join(__dirname, 'lucru'), ORIGINALE = path.join(LUCRU, 'carti'), GATA = path.join(LUCRU, 'gata');
const CERERI = path.join(LUCRU, 'cereri.json'), SOCOTEALA = path.join(LUCRU, 'cheltuieli.csv');
const PRET = 0.105; // dolari pentru un desen de 1024×1536, măsurat pe primele cărți

const toate = carti.map(c => ({ id: c.id, scena: c.scena }));
const cereri = fs.existsSync(CERERI) ? JSON.parse(fs.readFileSync(CERERI, 'utf8')) : {};
const tineMinte = () => { fs.writeFileSync(CERERI + '.nou', JSON.stringify(cereri)); fs.renameSync(CERERI + '.nou', CERERI); };
const cheltuit = () => (fs.existsSync(SOCOTEALA) ? fs.readFileSync(SOCOTEALA, 'utf8').trim().split('\n').filter(Boolean).reduce((s, l) => s + +l.split(',')[2], 0) : 0);
const arg = process.argv.slice(2), are = x => arg.includes(x), dupa = (x, d) => are(x) ? +arg[arg.indexOf(x) + 1] : d;
const plafon = dupa('--plafon', 10), odata = dupa('--odata', 2);
const numite = arg.filter((x, i) => !x.startsWith('--') && !['--plafon', '--odata'].includes(arg[i - 1]));
const straine = numite.filter(id => !toate.some(c => c.id === id));
if (straine.length) { console.error('Nu știu cărțile: ' + straine.join(', ')); process.exit(1); }
const lipsa = toate.filter(c => (are('--toate') || !numite.length || numite.includes(c.id)) && !fs.existsSync(path.join(ORIGINALE, c.id + '.png')));

console.log(`${toate.length} cărți, ${toate.length - toate.filter(c => !fs.existsSync(path.join(ORIGINALE, c.id + '.png'))).length} desenate; de desenat acum: ${lipsa.length}, cam ${(lipsa.length * PRET).toFixed(2)} $. Cheltuit până acum: ${cheltuit().toFixed(2)} $.`);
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
// Întreabă până răspunde: o clipă fără net nu are voie să piardă un desen plătit.
async function rabdator(ce) {
  for (let n = 0; ; n++) {
    try { return await ce(); } catch (e) { if ([401, 402, 403, 404, 422].includes(e.cod) || n >= 40) throw e; await stai(Math.min(3000 * (n + 1), 30000)); }
  }
}
let poarta = Promise.resolve(); // cererile pleacă una câte una: fiecare duce cu ea modelele de stil, câțiva megaocteți
const peRand = ce => { const p = poarta.then(ce, ce); poarta = p.catch(() => {}); return p; };
async function deseneaza(c) {
  if (!cereri[c.id]) {
    const noteaza = suma => fs.appendFileSync(SOCOTEALA, `${new Date().toISOString()},${c.id},${suma}\n`);
    noteaza(PRET); // înainte de cerere, ca mai multe odată să nu treacă împreună peste plafon
    const trimite = () => peRand(() => json('https://queue.fal.run/openai/gpt-image-2.6/sunburst/edit', { method: 'POST', body: JSON.stringify({
        prompt: cerere(c.id, c.scena), image_urls: referinte, image_size: { width: 1024, height: 1536 }, quality: 'high', output_format: 'png', num_images: 1 }) }));
    let q;
    try { q = await trimite().catch(async e => { if (e.cod) throw e; await stai(6000); return trimite(); }); } // fără net o clipă: încă o dată
    catch (e) { if (e.cod) noteaza(-PRET); throw e; }
    cereri[c.id] = { stare: q.status_url, raspuns: q.response_url }; tineMinte();
  }
  const q = cereri[c.id];
  try {
    for (const t0 = Date.now(); (await rabdator(() => json(q.stare))).status !== 'COMPLETED';) {
      if (Date.now() - t0 > 3600000) throw Error('încă nu e gata; rămâne notat și se ia la pornirea următoare');
      await stai(2500);
    }
    const u = (await rabdator(() => json(q.raspuns))).images[0].url;
    const b = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : await rabdator(async () => { const r = await fetch(u); if (!r.ok) throw Error('desenul: ' + r.status); return Buffer.from(await r.arrayBuffer()); });
    const f = path.join(ORIGINALE, c.id + '.png');
    fs.writeFileSync(f + '.nou', b); fs.renameSync(f + '.nou', f); // un desen plătit nu rămâne niciodată pe jumătate scris
  } catch (e) {
    if (e.cod === 422 || e.cod === 404) { delete cereri[c.id]; tineMinte(); } // refuzat ori uitat: data viitoare se cere din nou
    throw e;
  }
  delete cereri[c.id]; tineMinte();
}

(async () => {
  fs.mkdirSync(ORIGINALE, { recursive: true }); fs.mkdirSync(GATA, { recursive: true });
  const rand = lipsa.slice().sort((a, b) => !cereri[a.id] - !cereri[b.id]), gata = [], rele = [], t0 = Date.now(); let oprit = '';
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { oprit = oprit || 'cerut de la tastatură'; }); // termină ce e deja trimis și plătit
  await Promise.all(Array.from({ length: odata }, async () => {
    for (let c; !oprit && (c = rand.shift());) {
      if (!cereri[c.id] && cheltuit() + PRET > plafon) { oprit = `am ajuns la plafonul de ${plafon} $`; break; }
      try { await deseneaza(c); gata.push(c.id); console.log(`${c.id} ✓  (${gata.length}/${lipsa.length}, ${Math.round((Date.now() - t0) / 1000)} s, în total ${cheltuit().toFixed(2)} $)`); }
      catch (e) {
        rele.push(c.id); console.log(`${c.id} ✗  ${ascunde(e.message)}${e.cause ? ' (' + ascunde(e.cause.code || e.cause.message) + ')' : ''}`);
        if ([401, 402, 403].includes(e.cod)) oprit = 'fal.ai a refuzat cheia sau nu mai e credit';
      }
    }
  }));
  if (!are('--fara-netezire')) await netezeste(lipsesc());
  console.log(`Gata: ${gata.length} desenate, ${rele.length} cu eroare${rele.length ? ' (' + rele.join(' ') + ')' : ''}${oprit ? '; oprit: ' + oprit : ''}.`);
  if (rele.length || oprit) process.exitCode = 1;
})();
