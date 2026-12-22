'use strict';
// Calculele din spatele punctelor („Trei indicii”, titlu de lucru).
//
//   node simulare.js            toate calculele (sub un minut)
//   node simulare.js puncte     doar unul: puncte, intoarcere, iscusinta, marimi, momeli, feluri
//
// Joacă jocuri întregi cu motorul adevărat și cu oameni inventați: fiecare vede cât se potrivește o carte cu ce
// s-a mimat, dar cu o greșeală de-a lui. Numerele spun cum se poartă regulile, nu cât de bine se distrează lumea.
const { Joc, asemanare } = require('./joc');
const { zar, CeasInventat } = require('./unelte/ceas');

// o: { oameni, cate, claritate, ochi(echipa), mima(echipa), faraDublu, laNoroc(echipa) }
function joaca(samanta, o) {
  const ceas = new CeasInventat(), joc = new Joc({ ceas, aleator: zar(samanta) });
  const { claritate = 1.3, ochi = () => 0, mima = () => 0 } = o, vechi = joc.faBot.bind(joc);
  joc.faBot = x => {
    const s = joc.s, sc = s.scena, p = x.id ? joc.jucator(x.id) : null;
    if (x.ce === 'vot') {
      const greseala = 0.34 * (1 - ochi(p.echipa)), real = claritate + mima(sc.echipa);
      const note = s.masa.carti.map(k => (!k.real && k.echipa === p.echipa ? -99 : (k.real ? real : asemanare(sc.carte, k.carte)) + joc.clopot() * greseala));
      s.masa.voturi[p.id] = note.indexOf(Math.max(...note));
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
  const f = { scena: 0, gasite: 0, pacalit: 0, gasit: 0, total: 0, jumatate: null, simplu: null, dublu: null };
  let nr = -1;
  while (joc.s.faza !== 'final') {
    ceas.urmatorul();
    const s = joc.s;
    if (s.nr === nr) continue;
    nr = s.nr;
    if (s.faza === 'culise' && !f.simplu) { f.simplu = s.echipe.map(() => 0); f.dublu = s.echipe.map(() => 0); f.pe = s.echipe.map(() => [0, 0, 0]); f.membri = s.echipe.map(e => e.membri.length); }
    if (s.faza === 'vot' && o.faraDublu) s.masa.dublu = {};
    if (s.faza === 'dezvaluire') {
      const r = s.rezultat;
      f.gasit += r.gasit; f.total += r.total;
      r.plus.forEach((p, i) => { for (const [k, c] of ['scena', 'gasite', 'pacalit'].entries()) { f[c] += p[c] / r.mult; f.pe[i][k] += p[c] / r.mult; } f.simplu[i] += p.tot / r.mult; f.dublu[i] += p.tot; });
    }
    if (s.faza === 'clasament' && s.tura === 1) f.jumatate = f.simplu.slice();
  }
  return f;
}
// Cine e primul; la egalitate, împart victoria.
const castiga = (l, i) => { const m = Math.max(...l), c = l.filter(x => x === m).length; return l[i] === m ? 1 / c : 0; };
const la = x => Math.round(x * 100) + '%';
const media = l => l.reduce((a, b) => a + b, 0) / l.length;
const serie = (n, o, de = 0) => Array.from({ length: n }, (_, k) => joaca(1000 + de + k, typeof o === 'function' ? o(k) : o));

const CALCULE = {
  puncte() {
    console.log('\nDe unde vin punctele, după cât de limpede e mima (20 de oameni, 5 echipe)');
    console.table([['foarte încurcată', 0.75], ['încurcată', 1.02], ['potrivită', 1.3], ['limpede', 1.6], ['foarte limpede', 2.1]].map(([nume, claritate]) => {
      const l = serie(60, { claritate }), s = c => l.reduce((a, x) => a + x[c], 0), tot = s('scena') + s('gasite') + s('pacalit'), runde = 60 * 10;
      return { mima: nume, 'găsesc cartea': la(s('gasit') / s('total')), 'puncte pe rundă': (tot / runde).toFixed(1), 'ia scena': (s('scena') / runde).toFixed(1), 'din scenă': la(s('scena') / tot), 'din voturi': la(s('gasite') / tot), 'din momeli': la(s('pacalit') / tot) };
    }));
  },
  intoarcere() {
    console.log('\nMai are șanse cine e ultimul la jumătate? (20 de oameni, 5 echipe; la noroc ar fi 20%)');
    const l = serie(700, {}), r = { simplu: [[], [], []], dublu: [[], [], []] };
    for (const x of l) for (const fel of ['simplu', 'dublu']) {
      const loc = x.jumatate.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]).map(y => y[1]);
      [0, 2, 4].forEach((k, j) => r[fel][j].push(castiga(x[fel], loc[k])));
    }
    console.table(['simplu', 'dublu'].map(f => ({ 'tura a doua': f === 'dublu' ? 'puncte duble' : 'puncte simple', 'câștigă primul': la(media(r[f][0])), 'câștigă al treilea': la(media(r[f][1])), 'câștigă ultimul': la(media(r[f][2])) })));
  },
  iscusinta() {
    console.log('\nCâștigă cine joacă mai bine? O singură echipă e mai iscusită, celelalte sunt la fel (la noroc ar fi 20%)');
    const f = o => { const l = serie(400, o); return la(media(l.map(x => castiga(x.dublu, 0)))); };
    console.table([{ 'echipa iscusită': 'la fel ca toate', 'câștigă': f({}) }, { 'echipa iscusită': 'ghicește mai bine', 'câștigă': f({ ochi: e => (e === 0 ? 0.35 : 0) }) }, { 'echipa iscusită': 'mimează mai bine', 'câștigă': f({ mima: e => (e === 0 ? 0.3 : 0) }) }, { 'echipa iscusită': 'și una, și alta', 'câștigă': f({ ochi: e => (e === 0 ? 0.35 : 0), mima: e => (e === 0 ? 0.3 : 0) }) }]);
  },
  marimi() {
    console.log('\nPierd echipele cu un om mai puțin? (19 oameni, 5 echipe: una are trei; la noroc ar fi 20%)');
    const f = faraDublu => { const l = serie(500, { oameni: 19, faraDublu }); return la(media(l.map(x => castiga(x.dublu, x.membri.indexOf(3))))); };
    console.table([{ 'votul dublu': 'nu', 'câștigă echipa de trei': f(true) }, { 'votul dublu': 'da, pe rând', 'câștigă echipa de trei': f(false) }]);
  },
  momeli() {
    console.log('\nCât contează să alegi bine momeala? (o echipă pune momeli la noroc, celelalte se gândesc)');
    const l = serie(400, { laNoroc: e => e === 0 }), a = media(l.map(x => x.pe[0][2])), b = media(l.map(x => media(x.pe.slice(1).map(y => y[2]))));
    console.table([{ 'momelile': 'puse la noroc', 'oameni păcăliți pe joc': a.toFixed(1), 'câștigă': la(media(l.map(x => castiga(x.dublu, 0)))) }, { 'momelile': 'alese cu grijă', 'oameni păcăliți pe joc': b.toFixed(1), 'câștigă': la(media(l.map(x => media([1, 2, 3, 4].map(i => castiga(x.dublu, i)))))) }]);
  },
  // Nu joacă nimic: numără din nou voturile celor trei probe (unelte/sapte-feluri.json). Au votat modele de calculator.
  feluri() {
    console.log('\nCele șapte feluri de joc: în câte runde s-a împărțit sala (câte opt în fiecare probă)');
    const NUME = { A: 'toată echipa știe cartea', B: 'cuvântul pe ghicite', C: 'telefonul fără fir', D: 'teatru cu lumini și sunete', E: 'mimează doi, unul minte', F: 'statuie vie', G: 'doar cine mimează știe' }, f = {};
    for (const x of require('./unelte/sapte-feluri.json')) x.probe.forEach((p, i) => { const e = f[x.fel] = f[x.fel] || { imp: [0, 0, 0], g: [0, 0, 0], t: [0, 0, 0] }, g = p.voturi.split(p.real).length - 1, n = p.voturi.length; e.g[i] += g; e.t[i] += n; if (g && g < n) e.imp[i]++; });
    console.table(Object.keys(f).sort().map(k => ({ felul: k + '. ' + NUME[k], 'împărțite': f[k].imp.join(' + ') + ' = ' + f[k].imp.reduce((a, b) => a + b), 'găsesc cartea': f[k].g.map((g, i) => la(g / f[k].t[i])).join(', ') })));
  },
};
const cerut = process.argv[2];
if (cerut && !CALCULE[cerut]) { console.error('Calculele sunt: ' + Object.keys(CALCULE).join(', ')); process.exit(1); }
for (const [nume, f] of Object.entries(CALCULE)) if (!cerut || cerut === nume) f();
