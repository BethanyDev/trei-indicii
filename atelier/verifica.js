// Verifică ideile de cărți din atelier/carti și traducerea lor în engleză.
//   node atelier/verifica.js                          tot
//   node atelier/verifica.js en 3-psalmi 4-proverbe   doar engleza acestor fișiere
const { MIME } = require('../continut.js');
const { carti, engleza } = require('./carti.js');
const MOTIVE = 'apa asteptare casa drum cer impreuna greu ciudat caldura noapte odihna lumina singur ascuns frica putere foame curaj comoara bucurie trist munca crestere'.split(' ');
const ENGLEZA = { roșu: /red|madder|brick/i, portocaliu: /orange|clay|copper/i, galben: /gold|yellow|brass|sun/i, verde: /green/i, albastru: /blue/i, violet: /violet/i, alb: /white|silver/i, negru: /black/i };
const rele = [], zi = (c, ce) => rele.push((c.id || c) + ': ' + ce);
const doarEn = process.argv[2] === 'en', care = process.argv.slice(3).map(f => f.replace(/\.txt$/, '') + '.txt');

if (!doarEn) {
  const vazute = new Set(), titluri = new Set();
  for (const c of carti) {
    if (!/^[a-z]+$/.test(c.id)) zi(c, 'id ciudat');
    if (vazute.has(c.id)) zi(c, 'id folosit deja'); vazute.add(c.id);
    if (titluri.has(c.titlu.toLowerCase())) zi(c, 'titlu folosit deja: ' + c.titlu); titluri.add(c.titlu.toLowerCase());
    if (c.culori.length !== 3 || new Set(c.culori).size !== 3 || c.culori.some(x => !ENGLEZA[x])) zi(c, 'culori: ' + c.culori);
    const dominante = (c.scena.match(/Dominant colours:(.*)$/) || [])[1] || '';
    for (const x of c.culori) if (ENGLEZA[x] && !ENGLEZA[x].test(dominante)) zi(c, x + ' lipsește din „Dominant colours:' + dominante + '”');
    if (!MIME[c.mima]) zi(c, 'mimă necunoscută: ' + c.mima);
    const m = Object.entries(c.m);
    if (m.length < 3 || m.length > 6 || !m.some(([, v]) => v === 3 || v === 2) || m.some(([k, v]) => !MOTIVE.includes(k) || ![1, 2, 3].includes(v))) zi(c, 'motive: ' + JSON.stringify(c.m));
    if (c.titlu.length > 36) zi(c, 'titlu lung (' + c.titlu.length + '): ' + c.titlu);
    if (c.poveste.length > 175) zi(c, 'poveste lungă (' + c.poveste.length + ')');
    if (c.alt.length > 95) zi(c, 'descriere lungă (' + c.alt.length + ')');
    if (/[şţŞŢ]|\.\.\.|"/.test(c.titlu + c.poveste + c.alt)) zi(c, 'semne greșite în text');
    if (!/[.!?”]$/.test(c.poveste)) zi(c, 'povestea nu se termină cu punct');
  }
  for (const { id, scena: s } of carti) {
    const n = s.split(/\s+/).length;
    if (n < 70 || n > 190) zi(id, 'scenă de ' + n + ' cuvinte');
    if (/\.\.\.|skull|skelet|blood|corpse|naked man|naked woman/i.test(s)) zi(id, 'scenă cu ceva de ocolit: ' + s.match(/\.\.\.|skull|skelet|blood|corpse|naked man|naked woman/i)[0]);
  }
}

// ——— engleza: aceleași cărți, în aceleași fișiere, cu aceleași lungimi ———
const en = care.length ? engleza(care) : engleza(), titluriEn = new Map(), deTradus = carti.filter(c => !care.length || care.includes(c.din));
for (const id of en.keys()) if (!deTradus.some(c => c.id === id)) zi(id, 'în engleză, dar nu e printre cărțile fișierului');
for (const c of deTradus) {
  const e = en.get(c.id);
  if (!e) { zi(c, 'fără engleză (' + c.din + ')'); continue; }
  const spune = ce => zi(c, 'EN: ' + ce);
  if (e.din !== c.din) spune('stă în en/' + e.din + ', nu în en/' + c.din);
  if (titluriEn.has(e.titlu.toLowerCase())) spune('titlu folosit deja la ' + titluriEn.get(e.titlu.toLowerCase()) + ': ' + e.titlu); titluriEn.set(e.titlu.toLowerCase(), c.id);
  if (e.titlu.length > 36) spune('titlu lung (' + e.titlu.length + '): ' + e.titlu);
  if (e.poveste.length > 175) spune('poveste lungă (' + e.poveste.length + ')');
  if (e.alt.length > 95) spune('descriere lungă (' + e.alt.length + ')');
  if (/[ăâîșțşţĂÂÎȘȚŞŢ„]|\.\.\.|["']/.test(e.titlu + e.loc + e.poveste + e.alt)) spune('litere românești, puncte-puncte ori ghilimele drepte (în engleză: “ ” ’ …)');
  if (!/[.!?”]$/.test(e.poveste)) spune('povestea nu se termină cu punct');
  if (/[.!?]$/.test(e.alt)) spune('descrierea nu are punct la sfârșit');
  if (/^[A-Z]/.test(e.alt) && !/^(I|[A-Z][a-z]+’s)\b/.test(e.alt)) spune('descrierea începe cu literă mică: ' + e.alt);
  const cifre = s => (s.match(/\d+/g) || []).join(' ');
  if (!/secolul/.test(c.loc) && cifre(e.loc) !== cifre(c.loc)) spune('locul: ' + e.loc + ' / ' + c.loc);
}

console.log(rele.length ? rele.join('\n') : 'Toate textele sunt scrise bine.');
if (!doarEn) {
  const nr = {}; for (const c of carti) for (const x of c.culori) nr[x] = (nr[x] || 0) + 1;
  console.log(carti.length + ' de cărți; culori:', Object.entries(nr).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', '));
} else console.log(deTradus.length + ' de cărți în fișierele acestea, ' + en.size + ' traduse.');
process.exitCode = rele.length ? 1 : 0;
