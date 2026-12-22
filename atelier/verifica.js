// Verifică ideile de cărți din atelier/carti: node atelier/verifica.js
const { MIME } = require('../continut.js');
const { carti } = require('./carti.js');
const MOTIVE = 'apa asteptare casa drum cer impreuna greu ciudat caldura noapte odihna lumina singur ascuns frica putere foame curaj comoara bucurie trist munca crestere'.split(' ');
const ENGLEZA = { roșu: /red|madder|brick/i, portocaliu: /orange|clay|copper/i, galben: /gold|yellow|brass|sun/i, verde: /green/i, albastru: /blue/i, violet: /violet/i, alb: /white|silver/i, negru: /black/i };
const rele = [], zi = (c, ce) => rele.push((c.id || c) + ': ' + ce);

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
const nr = {}; for (const c of carti) for (const x of c.culori) nr[x] = (nr[x] || 0) + 1;
console.log(rele.length ? rele.join('\n') : 'Toate ideile sunt scrise bine.');
console.log(carti.length + ' de cărți; culori:', Object.entries(nr).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', '));
process.exitCode = rele.length ? 1 : 0;
