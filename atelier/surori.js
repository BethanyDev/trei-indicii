// Care cărți se pot încurca una cu alta: din ele primesc celelalte echipe cărțile false, ca votul să aibă suspans.
// Se adună patru lucruri: la ce duc cu gândul (motivele), ce se vede în scenă (cuvintele descrierii), culorile măsurate
// din desen și mima. Iese o listă de câte 20 pentru fiecare carte, de la cea mai asemănătoare.
const GOALE = new Set(('the and with his her its their him them that this from into over under onto upon out off down behind before beside between around through ' +
  'are has have one two three four five six seven eight nine ten dozen while where which who whom whose very too like just still already all every each other another some many more most few small tiny big huge large great little long short tall wide high low ' +
  'dominant colours details detail deep dark light bright pale warm cold red orange yellow green blue violet white black gold golden silver brown grey gray madder ochre olive brick cream pink purple crimson scarlet copper bronze rust ' +
  'left right front back top bottom middle centre center foreground background edge side sides far near above below across along against stands stand sits sit lies lie holds hold holding wears wearing goes going comes coming looks look looking seen half full whole open closed only even also not but for was were been being can cannot could would will does did done made make makes so as at by in is it if of on or to up an be he she they no than then there here what when how').split(' '));
const radacina = c => c.replace(/(ies)$/, 'y').replace(/(sses|shes|ches|xes)$/, m => m.slice(0, -2)).replace(/([^s])s$/, '$1').replace(/(ing|ed)$/, '');
const cos = (a, b) => { let s = 0, x = 0, y = 0; for (const k in a) { s += a[k] * (b[k] || 0); x += a[k] * a[k]; } for (const k in b) y += b[k] * b[k]; return x && y ? s / Math.sqrt(x * y) : 0; };

// carti: [{ id, m, mima, scena, parti }]; întoarce { id: [ids…] }
function surori(carti, cate = 20) {
  const cuvinte = carti.map(c => { const o = {}; for (const x of c.scena.toLowerCase().match(/[a-z]{3,}/g)) if (!GOALE.has(x)) { const r = radacina(x); o[r] = (o[r] || 0) + 1; } return o; });
  const in_ = {}; for (const o of cuvinte) for (const k in o) in_[k] = (in_[k] || 0) + 1;
  for (const o of cuvinte) for (const k in o) { if (in_[k] < 2) delete o[k]; else o[k] = (1 + Math.log(o[k])) * Math.log(carti.length / in_[k]); }
  const media = {}; for (const c of carti) for (const k in c.parti) media[k] = (media[k] || 0) + c.parti[k] / carti.length;
  const culori = carti.map(c => Object.fromEntries(Object.entries(c.parti).map(([k, v]) => [k, v / (media[k] + 0.05)])));
  const r = {};
  carti.forEach((a, i) => {
    r[a.id] = carti.map((b, j) => [i === j ? -1 : 0.36 * cos(a.m, b.m) + 0.34 * Math.min(1, 2.4 * cos(cuvinte[i], cuvinte[j])) + 0.18 * cos(culori[i], culori[j]) + (a.mima === b.mima ? 0.12 : 0), b.id])
      .sort((x, y) => y[0] - x[0]).slice(0, cate).map(x => x[1]);
  });
  return r;
}
module.exports = { surori };
