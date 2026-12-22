'use strict';
// Calculele din spatele punctelor („Trei indicii”, titlu de lucru).
//
//   node simulare.js            toate calculele (sub un minut)
//   node simulare.js indicii    doar unul: indicii, intoarcere, iscusinta, marimi, false
//
// Joacă jocuri întregi cu motorul adevărat și cu oameni inventați: fiecare vede cât se potrivește o carte cu indiciile,
// dar cu o greșeală de-a lui. Numerele spun cum se poartă regulile, nu cât de bine se distrează lumea.
const { Joc, asemanare } = require('./joc');
const { zar, CeasInventat } = require('./unelte/ceas');

// Cât de limpezi sunt indiciile unei scene: 1 înseamnă că toate cărțile de pe masă par la fel de potrivite.
const LIMPEZIMI = [0.75, 1.0, 1.25, 1.5, 1.75, 2.1];

// o: { oameni, cate, limpede(echipa, la întâmplare), ochi(echipa), laNoroc(echipa) }
function joaca(samanta, o) {
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(samanta) });
  const { limpede = (e, r) => LIMPEZIMI[Math.floor(r * LIMPEZIMI.length)], ochi = () => 0 } = o, vechi = joc.faBot.bind(joc);
  let scena = -1, real = 1;
  joc.faBot = x => {
    const s = joc.s, sc = s.scena, p = x.id ? joc.jucator(x.id) : null;
    if (x.ce === 'vot') {
      if (scena !== s.nr) { scena = s.nr; real = limpede(sc.echipa, joc.rnd()); }
      const note = s.masa.carti.map(k => (!k.real && k.echipa === p.echipa ? -99 : (k.real ? real : asemanare(sc.carte, k.carte)) + joc.clopot() * 0.34 * (1 - ochi(p.echipa))));
      joc.actiune(p.id, 'vot', { nr: s.nr, k: note.indexOf(Math.max(...note)) });
    } else if (x.ce === 'momeala' && o.laNoroc && o.laNoroc(p.echipa)) {
      const m = s.momeli.echipe[p.echipa];
      m.alese[p.id] = m.carti.slice().sort(() => joc.rnd() - 0.5).slice(0, s.momeli.cate);
    } else vechi(x);
  };
  for (let n = o.oameni || 20; n > 0; n -= 8) joc.adaugaBoti(Math.min(8, n));
  joc.comanda('cate', { n: o.cate || 0 });
  joc.comanda('ture', { n: 2 });
  joc.comanda('porneste');
  joc.comanda('continua');
  const f = { runde: [], jumatate: null, puncte: null, membri: joc.s.echipe.map(e => e.membri.length) };
  let nr = -1;
  while (joc.s.faza !== 'final') {
    ceas.urmatorul();
    const s = joc.s;
    if (s.nr === nr) continue;
    nr = s.nr;
    if (s.faza === 'dezvaluire') { const r = s.rezultat; f.runde.push({ scena: s.scena.echipa, cum: r.cum, gasit: r.gasit, total: r.total, plus: r.plus }); }
    if (s.faza === 'clasament' && s.tura === 1) f.jumatate = s.echipe.map(e => e.puncte);
  }
  f.puncte = joc.s.echipe.map(e => e.puncte);
  return f;
}
// Cine e primul; la egalitate, împart victoria.
const castiga = (l, i) => { const m = Math.max(...l), c = l.filter(x => x === m).length; return l[i] === m ? 1 / c : 0; };
const la = x => Math.round(x * 100) + '%';
const media = l => l.reduce((a, b) => a + b, 0) / l.length;
const serie = (n, o, de = 0) => Array.from({ length: n }, (_, k) => joaca(1000 + de + k, o));

const CALCULE = {
  indicii() {
    console.log('\nCât de limpezi să fie indiciile? (20 de oameni, 5 echipe; puncte pe rundă)');
    console.table([['foarte încurcate', 0.75], ['încurcate', 0.95], ['la mijloc', 1.1], ['limpezi', 1.4], ['foarte limpezi', 2.1]].map(([nume, x]) => {
      const r = serie(60, { limpede: () => x }).flatMap(j => j.runde), cum = c => la(r.filter(y => y.cum === c).length / r.length);
      return { indiciile: nume, 'o echipă le ghicește': la(media(r.map(y => y.gasit / y.total))), 'ghicesc unele': cum('unele'), 'ghicesc toate': cum('toate'), niciuna: cum('niciuna'),
        'echipa de pe scenă ia': media(r.map(y => y.plus[y.scena].tot)).toFixed(1), 'o echipă care votează ia': media(r.map(y => media(y.plus.filter((_, i) => i !== y.scena).map(p => p.tot)))).toFixed(1) };
    }));
  },
  intoarcere() {
    console.log('\nMai are șanse cine e ultimul la jumătate? (20 de oameni, 5 echipe; la noroc ar fi 20%)');
    const r = [[], [], []];
    for (const x of serie(700, {})) {
      const loc = x.jumatate.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).map(y => y[1]);
      [0, 2, 4].forEach((k, j) => r[j].push(castiga(x.puncte, loc[k])));
    }
    console.table([{ 'câștigă primul': la(media(r[0])), 'câștigă al treilea': la(media(r[1])), 'câștigă ultimul': la(media(r[2])) }]);
  },
  iscusinta() {
    console.log('\nCâștigă cine joacă mai bine? O singură echipă e mai iscusită, celelalte sunt la fel (la noroc ar fi 20%)');
    const f = o => la(media(serie(400, o).map(x => castiga(x.puncte, 0))));
    const ochi = e => (e === 0 ? 0.35 : 0), limpede = (e, r) => (e === 0 ? 1.1 : LIMPEZIMI[Math.floor(r * LIMPEZIMI.length)]);
    console.table([['la fel ca toate', {}], ['ghicește mai bine', { ochi }], ['dă indicii la mijloc de fiecare dată', { limpede }], ['și una, și alta', { ochi, limpede }]].map(([nume, o]) => ({ 'echipa iscusită': nume, 'câștigă': f(o) })));
  },
  marimi() {
    console.log('\nPierd echipele cu un om mai puțin? (19 oameni, 5 echipe: una are trei; la noroc ar fi 20%)');
    console.table([{ 'câștigă echipa de trei': la(media(serie(500, { oameni: 19 }).map(x => castiga(x.puncte, x.membri.indexOf(3))))) }]);
  },
  false() {
    console.log('\nCât contează să alegi bine cartea falsă? (o echipă o pune la noroc, celelalte se gândesc)');
    const l = serie(400, { laNoroc: e => e === 0 }), pacalite = (x, i) => x.runde.reduce((a, r) => a + r.plus[i].momeli, 0);
    console.table([['pusă la noroc', [0]], ['aleasă cu grijă', [1, 2, 3, 4]]].map(([nume, cine]) => ({ 'cartea falsă': nume, 'echipe păcălite pe joc': media(l.map(x => media(cine.map(i => pacalite(x, i))))).toFixed(1), 'câștigă': la(media(l.map(x => media(cine.map(i => castiga(x.puncte, i)))))) })));
  },
};
const cerut = process.argv[2];
if (cerut && !CALCULE[cerut]) { console.error('Calculele sunt: ' + Object.keys(CALCULE).join(', ')); process.exit(1); }
for (const [nume, f] of Object.entries(CALCULE)) if (!cerut || cerut === nume) f();
