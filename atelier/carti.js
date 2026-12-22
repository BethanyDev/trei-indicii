// Citește ideile de cărți din atelier/carti/*.txt. Jocul nu încarcă nimic de aici:
// o idee intră în joc abia când are desen (vezi README.md).
const fs = require('fs'), path = require('path');
const dosar = path.join(__dirname, 'carti');

const bucati = fisier => fs.readFileSync(path.join(dosar, fisier), 'utf8').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
const fisiere = fs.readdirSync(dosar).filter(f => f.endsWith('.txt')).sort();

// Fișierele „0-…” au doar scena, pentru cărțile care sunt deja în joc: id, apoi scena.
const scene = {};
for (const f of fisiere.filter(f => f.startsWith('0-'))) for (const b of bucati(f)) {
  const [id, ...rest] = b.split('\n');
  if (scene[id.trim()]) throw Error('scena scrisă de două ori: ' + id);
  scene[id.trim()] = rest.join(' ').trim();
}

// Celelalte: id | titlu | loc | culori | mima | motive, apoi povestea, descrierea scurtă și scena, câte una pe rând.
const noi = [];
for (const f of fisiere.filter(f => !f.startsWith('0-'))) for (const b of bucati(f)) {
  const [cap, poveste, alt, scena, ...prea] = b.split('\n').map(x => x.trim());
  const c = cap.split('|').map(x => x.trim());
  if (c.length !== 6 || !scena || prea.length) throw Error('carte scrisă greșit în ' + f + ': ' + cap);
  noi.push({
    id: c[0], titlu: c[1], loc: c[2], poveste, alt, culori: c[3].split(',').map(x => x.trim()), mima: c[4],
    m: Object.fromEntries(c[5].split(',').map(x => x.trim().split(' ')).map(([k, v]) => [k, +v])), scena, din: f,
  });
}
module.exports = { noi, scene };
