// Toate cărțile, din atelier/carti/*.txt. Câte cinci rânduri de fiecare, despărțite de un rând gol:
//   id | titlu | loc | culori | mima | motive
//   povestea, într-o frază (apare abia după vot)
//   descrierea scurtă (pentru cititoarele de ecran și pentru cine mimează)
//   scena, în engleză, pentru desen
// Jocul nu citește de aici: atelier/duce.js scrie din ele carti.js și surori.js, doar pentru cărțile care au desen.
const fs = require('fs'), path = require('path');
const dosar = path.join(__dirname, 'carti');
const carti = [];
for (const f of fs.readdirSync(dosar).filter(f => f.endsWith('.txt')).sort()) {
  for (const b of fs.readFileSync(path.join(dosar, f), 'utf8').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)) {
    const [cap, poveste, alt, scena, ...prea] = b.split('\n').map(x => x.trim());
    const c = cap.split('|').map(x => x.trim());
    if (c.length !== 6 || !scena || prea.length) throw Error('carte scrisă greșit în ' + f + ': ' + cap);
    if (carti.some(x => x.id === c[0])) throw Error('carte scrisă de două ori: ' + c[0]);
    carti.push({
      id: c[0], titlu: c[1], loc: c[2], poveste, alt, culori: c[3].split(',').map(x => x.trim()), mima: c[4],
      m: Object.fromEntries(c[5].split(',').map(x => x.trim().split(' ')).map(([k, v]) => [k, +v])), scena, din: f,
    });
  }
}
module.exports = { carti };
