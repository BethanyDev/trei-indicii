// Toate cărțile, din atelier/carti/*.txt. Câte cinci rânduri de fiecare, despărțite de un rând gol:
//   id | titlu | loc | culori | mima | motive
//   povestea, într-o frază (apare abia după vot)
//   descrierea scurtă (pentru cititoarele de ecran și pentru cine mimează)
//   scena, în engleză, pentru desen
// Engleza jocului stă în atelier/carti/en/, în fișiere cu același nume, cu câte trei rânduri de fiecare carte:
//   id | titlu | loc
//   povestea
//   descrierea scurtă
// Jocul nu citește de aici: atelier/duce.js scrie din ele carti.js și surori.js, doar pentru cărțile care au desen.
const fs = require('fs'), path = require('path');
const dosar = path.join(__dirname, 'carti'), dosarEn = path.join(dosar, 'en');
const fisiere = d => fs.readdirSync(d).filter(f => f.endsWith('.txt')).sort();
const bucati = f => fs.readFileSync(f, 'utf8').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(b => b.split('\n').map(x => x.trim()));
const carti = [];
for (const f of fisiere(dosar)) {
  for (const [cap, poveste, alt, scena, ...prea] of bucati(path.join(dosar, f))) {
    const c = cap.split('|').map(x => x.trim());
    if (c.length !== 6 || !scena || prea.length) throw Error('carte scrisă greșit în ' + f + ': ' + cap);
    if (carti.some(x => x.id === c[0])) throw Error('carte scrisă de două ori: ' + c[0]);
    carti.push({
      id: c[0], titlu: c[1], loc: c[2], poveste, alt, culori: c[3].split(',').map(x => x.trim()), mima: c[4],
      m: Object.fromEntries(c[5].split(',').map(x => x.trim().split(' ')).map(([k, v]) => [k, +v])), scena, din: f,
    });
  }
}
// Textele în engleză: Map id → { titlu, loc, poveste, alt, din }. Fără argument, din toate fișierele.
function engleza(care = fisiere(dosarEn)) {
  const l = new Map();
  for (const f of care) {
    for (const [cap, poveste, alt, ...prea] of bucati(path.join(dosarEn, f))) {
      const c = cap.split('|').map(x => x.trim());
      if (c.length !== 3 || !alt || prea.length) throw Error('carte scrisă greșit în en/' + f + ': ' + cap);
      if (l.has(c[0])) throw Error('carte tradusă de două ori: ' + c[0]);
      l.set(c[0], { titlu: c[1], loc: c[2], poveste, alt, din: f });
    }
  }
  return l;
}
module.exports = { carti, engleza };
