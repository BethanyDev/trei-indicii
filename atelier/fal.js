'use strict';
// Cererile către fal.ai, cu socoteala banilor: un desen cu GPT Image 2.6, în stilul imaginilor din atelier/lucru/model, ori un sunet (sunete.js).
// Cheia se citește din FAL_KEY sau din fișierul numit în CHEIE_FAL. Nu se scrie și nu se arată nicăieri.
const fs = require('fs'), path = require('path');
const LUCRU = path.join(__dirname, 'lucru'), SOCOTEALA = path.join(LUCRU, 'cheltuieli.csv');
const cheie = () => {
  const k = process.env.FAL_KEY || ((fs.readFileSync(process.env.CHEIE_FAL || '/dev/null', 'utf8').match(/^\s*(?:export\s+)?FAL_KEY\s*=\s*["']?([^"'\r\n#]+)/m) || [])[1] || '').trim();
  if (!k) { console.error('Lipsește cheia: pune FAL_KEY sau CHEIE_FAL.'); process.exit(1); }
  return k;
};
const stai = ms => new Promise(r => setTimeout(r, ms));
const pret = (l, i) => +(0.105 * (l * i) / (1024 * 1536)).toFixed(3); // socotit după desenele de 1024×1536
let poarta = Promise.resolve();

// O cerere la orice model de pe fal.ai: pleacă una câte una, se plătește o dată, se așteaptă răspunsul. Întoarce ce spune modelul.
async function cerere(model, corp, nume, cost) {
  const k = cheie(), antet = { Authorization: 'Key ' + k, 'Content-Type': 'application/json', 'X-Fal-Store-IO': '0', 'X-Fal-Object-Lifecycle-Preference': JSON.stringify({ expiration_duration_seconds: 86400 }) };
  const json = async (url, opt = {}) => {
    const r = await fetch(url, { ...opt, headers: antet, signal: AbortSignal.timeout(90000) }), t = await r.text();
    if (!r.ok) throw Object.assign(Error((r.status + ' ' + t.slice(0, 300)).split(k).join('[cheie]')), { cod: r.status });
    return JSON.parse(t);
  };
  const cere = () => json('https://queue.fal.run/' + model, { method: 'POST', body: JSON.stringify(corp) });
  const p = poarta.then(cere, cere); poarta = p.catch(() => {});
  const q = await p.catch(async e => { if (e.cod) throw e; await stai(5000); return cere(); });
  if (cost) fs.appendFileSync(SOCOTEALA, `${new Date().toISOString()},${nume},${cost}\n`);
  const rabda = async ce => { for (let n = 0; ; n++) try { return await ce(); } catch (e) { if ([401, 402, 403, 404, 422].includes(e.cod) || n > 40) throw e; await stai(4000); } };
  while ((await rabda(() => json(q.status_url))).status !== 'COMPLETED') await stai(2500);
  return rabda(() => json(q.response_url));
}
// Aduce fișierul făcut de model.
async function adu(u) {
  if (u.startsWith('data:')) return Buffer.from(u.split(',')[1], 'base64');
  for (let n = 0; ; n++) try { const r = await fetch(u); if (!r.ok) throw Error('fișierul: ' + r.status); return Buffer.from(await r.arrayBuffer()); } catch (e) { if (n > 20) throw e; await stai(4000); }
}

// o: { nume, prompt, latime, inaltime, transparent, imagini: alte imagini decât modelele de stil, masca: alb unde are voie să schimbe }
async function desen(o) {
  const model = path.join(LUCRU, 'model'), adresa = f => `data:image/${f.endsWith('png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(f).toString('base64');
  const image_urls = (o.imagini || fs.readdirSync(model).filter(f => /\.(jpg|png)$/.test(f)).sort().map(f => path.join(model, f))).map(adresa);
  const r = await cerere('openai/gpt-image-2.6/sunburst/edit', { prompt: o.prompt, image_urls, image_size: { width: o.latime, height: o.inaltime }, quality: 'high', output_format: 'png', num_images: 1, ...(o.transparent ? { background: 'transparent' } : {}), ...(o.masca ? { mask_url: adresa(o.masca) } : {}) }, o.nume, pret(o.latime, o.inaltime));
  return adu(r.images[0].url);
}
// Desenează ce lipsește dintr-o listă { nume: () => o } în dosarul dat.
async function deseneaza(lista, dosar, unealta) {
  const arg = process.argv.slice(2), numite = arg.filter(x => !x.startsWith('--')), loc = n => path.join(LUCRU, dosar, n + '.png');
  const lipsa = Object.keys(lista).filter(n => (!numite.length || numite.includes(n)) && !fs.existsSync(loc(n)));
  console.log(`De desenat: ${lipsa.join(', ') || 'nimic'}; cam ${lipsa.reduce((s, n) => s + pret(lista[n]().latime, lista[n]().inaltime), 0).toFixed(2)} $.`);
  if (!arg.includes('--da') || !lipsa.length) { if (lipsa.length) console.log(`Pentru desen: node atelier/${unealta} --da [nume…]`); return; }
  fs.mkdirSync(path.join(LUCRU, dosar), { recursive: true });
  await Promise.all(lipsa.map(async n => {
    try { fs.writeFileSync(loc(n), await desen({ nume: dosar + '-' + n, ...lista[n]() })); console.log(n + ' ✓'); }
    catch (e) { console.log(n + ' ✗ ' + e.message); process.exitCode = 1; }
  }));
}
// Cât s-a cheltuit până acum, în dolari: la desene ori la sunete. Fiecare are plafonul lui.
const SUNA = /^(sunet|muzica|ureche)-/;
const cheltuit = (sunete = false) => (fs.existsSync(SOCOTEALA) ? fs.readFileSync(SOCOTEALA, 'utf8').trim().split('\n').filter(Boolean).map(l => l.split(',')).filter(l => SUNA.test(l[1]) === sunete).reduce((t, l) => t + +l[2], 0) : 0);
module.exports = { cerere, adu, desen, deseneaza, cheltuit, LUCRU };
