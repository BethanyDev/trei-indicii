// Calculele din spatele regulilor („Trei indicii”, titlu de lucru).
//
//   node simulare.js            toate calculele (sub un minut)
//   node simulare.js punctaj    doar unul: punctaj, ordine, indicii, carti, meci, echipe, timp, pachet, culori, presupuneri
//
// Oamenii din simulare sunt inventați. Fiecare carte se potrivește mai bine ori mai slab cu fiecare indiciu
// (un număr la întâmplare), iar fiecare om vede potrivirea cu ochii lui, adică cu o greșeală de-a lui.
// Rezultatele spun cum se poartă regulile, nu cât de bine se distrează lumea: asta se vede doar jucând.

'use strict';

// ---------- numere la întâmplare, aceleași la fiecare rulare ----------
function zar(samanta) {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function clopot(r) {
  let rezerva = null;
  return () => {
    if (rezerva !== null) { const x = rezerva; rezerva = null; return x; }
    let u, v, s;
    do { u = r() * 2 - 1; v = r() * 2 - 1; s = u * u + v * v; } while (s >= 1 || s === 0);
    const f = Math.sqrt(-2 * Math.log(s) / s);
    rezerva = v * f;
    return u * f;
  };
}

// ---------- o rundă ----------
// Câtă greșeală are fiecare la fiecare indiciu. Le schimbăm în calcule, ca să vedem dacă rezultatele țin.
const OAMENI = { iesire: 0.7, momeala: 0.7, echipa: 0.5, om: 0.9 };

function runda(n, o) {
  const { marimi, arata = 0, clar, mana = 6, indicii = 3, stiuLaMomeala = indicii, oameni = OAMENI, ochi, momeste, dublu } = o;
  const T = marimi.length;
  const momeli = T === 3 ? 2 : 1;
  const carti = [];
  let real = 0;
  for (let k = 0; k < indicii; k++) real += clar + n() * oameni.iesire;
  carti.push({ echipa: arata, pot: real });
  for (let t = 0; t < T; t++) {
    if (t === arata) continue;
    const manaLor = [];
    for (let h = 0; h < mana; h++) {
      let stiut = 0, restul = 0, vazut = 0;
      for (let k = 0; k < indicii; k++) {
        const p = n();
        if (k < stiuLaMomeala) { stiut += p; vazut += p + n() * oameni.momeala * (momeste ? momeste[t] : 1); } else restul += p;
      }
      manaLor.push({ pot: stiut + restul, vazut });
    }
    manaLor.sort((a, b) => b.vazut - a.vazut);
    for (let x = 0; x < momeli; x++) carti.push({ echipa: t, pot: manaLor[x].pot });
  }
  const voturi = carti.map(() => 0);
  const gasitDe = [];
  const rad = Math.sqrt(indicii);
  for (let t = 0; t < T; t++) {
    if (t === arata) continue;
    const comun = carti.map(() => n() * oameni.echipa * rad);
    for (let i = 0; i < marimi[t]; i++) {
      const greseala = oameni.om * rad * (ochi ? ochi[t][i] : 1);
      let ales = -1, max = -Infinity;
      for (let c = 0; c < carti.length; c++) {
        if (carti[c].echipa === t) continue;
        const v = carti[c].pot + comun[c] + n() * greseala;
        if (v > max) { max = v; ales = c; }
      }
      const greu = dublu && dublu[t] === i ? 2 : 1;
      voturi[ales] += greu;
      if (ales === 0) gasitDe.push([t, i, greu]);
    }
  }
  const total = voturi.reduce((a, b) => a + b, 0);
  return { carti, voturi, gasitDe, total, gasit: voturi[0] };
}

const pc = x => `${Math.round(x * 100)}%`;
const medie = a => a.reduce((x, y) => x + y, 0) / a.length;
function tabel(randuri) {
  const lat = randuri[0].map((_, c) => Math.max(...randuri.map(r => String(r[c]).length)));
  randuri.forEach((r, i) => {
    console.log('  ' + r.map((x, c) => (c ? String(x).padStart(lat[c]) : String(x).padEnd(lat[c]))).join('   '));
    if (!i) console.log('  ' + lat.map(l => '─'.repeat(l)).join('───'));
  });
}
const titlu = t => console.log(`\n${t}\n`);

// ---------- 1. Punctajul din Dixit, cu mulți votanți ----------
function punctaj() {
  titlu('1. PUNCTAJUL. Câte din runde primesc cei cu indiciile punctele, la Dixit („au găsit unii, dar nu toți”)');
  const jocuri = [['5 oameni, pe cont propriu', Array(5).fill(1)], ['8 oameni, 4 echipe', Array(4).fill(2)], ['20 de oameni, 5 echipe', Array(5).fill(4)], ['30 de oameni, 6 echipe', Array(6).fill(5)]];
  const cap = ['Cât de clare sunt indiciile (câți găsesc, în medie)', ...['30%', '50%', '70%', '85%', '95%']];
  const tinte = [0.3, 0.5, 0.7, 0.85, 0.95];
  const clasic = [cap], balanta = [cap];
  for (const [nume, marimi] of jocuri) {
    const n = clopot(zar(11));
    const puncte = [];
    for (let clar = 0; clar <= 5; clar += 0.25) {
      let p = 0, unii = 0, usor = 0; const N = 1500;
      for (let i = 0; i < N; i++) {
        const x = runda(n, { marimi, clar });
        p += x.gasit / x.total;
        if (x.gasit && x.gasit < x.total) unii++;
        usor += Math.min(x.gasit, x.total - x.gasit) / (x.total / 2);
      }
      puncte.push([p / N, unii / N, usor / N]);
    }
    const la = (tinta, k) => {
      for (let i = 1; i < puncte.length; i++) {
        const [a, b] = [puncte[i - 1], puncte[i]];
        if (b[0] >= tinta) { const f = (tinta - a[0]) / (b[0] - a[0]); return a[k] + f * (b[k] - a[k]); }
      }
      return puncte[puncte.length - 1][k];
    };
    clasic.push([nume, ...tinte.map(t => pc(la(t, 1)))]);
    balanta.push([nume, ...tinte.map(t => pc(la(t, 2)))]);
  }
  tabel(clasic);
  titlu('   Cu „talerul mai ușor al balanței”: cât iau din punctele posibile');
  tabel(balanta);
}

// ---------- 2. Când se arată mima ----------
function ordine() {
  titlu('2. MIMA înainte ori după ce își aleg ceilalți cărțile (20 de oameni, 5 echipe)');
  const n = clopot(zar(22));
  const r = [['Indicii', 'toate trei înainte de momeli', 'mima după momeli']];
  for (const [nume, clar] of [['vagi', 0.8], ['potrivite', 1.3], ['clare', 1.8]]) {
    const m = [3, 2].map(stiu => { let p = 0; const N = 5000; for (let i = 0; i < N; i++) { const x = runda(n, { marimi: Array(5).fill(4), clar, stiuLaMomeala: stiu }); p += x.gasit / x.total; } return pc(p / N); });
    r.push([nume, ...m]);
  }
  tabel(r);
  console.log('  (câți găsesc cartea adevărată)');
}

// ---------- 3. Câte indicii ----------
function indicii() {
  titlu('3. CÂTE INDICII. Câți găsesc cartea, dacă fiecare indiciu e la fel de clar (20 de oameni, 5 echipe)');
  const n = clopot(zar(33));
  const r = [['Fiecare indiciu e', '1 indiciu', '2 indicii', '3 indicii', '4 indicii', '5 indicii']];
  for (const [nume, clar] of [['vag', 0.8], ['potrivit', 1.3], ['clar', 1.8]]) {
    r.push([nume, ...[1, 2, 3, 4, 5].map(k => { let p = 0; const N = 4000; for (let i = 0; i < N; i++) { const x = runda(n, { marimi: Array(5).fill(4), clar, indicii: k }); p += x.gasit / x.total; } return pc(p / N); })]);
  }
  tabel(r);
}

// ---------- 4. Câte cărți în mână ----------
function carti() {
  titlu('4. CÂTE CĂRȚI ARE O ECHIPĂ ÎN MÂNĂ (20 de oameni, 5 echipe, indicii potrivite)');
  const n = clopot(zar(44));
  const r = [['Cărți în mână', ...[3, 4, 5, 6, 7, 8].map(String)]];
  const rand = ['Găsesc cartea adevărată'];
  for (const mana of [3, 4, 5, 6, 7, 8]) { let p = 0; const N = 5000; for (let i = 0; i < N; i++) { const x = runda(n, { marimi: Array(5).fill(4), clar: 1.3, mana }); p += x.gasit / x.total; } rand.push(pc(p / N)); }
  r.push(rand);
  tabel(r);
}

// ---------- 5. Meciuri întregi ----------
// ochi: cât de bine vede fiecare (mai mic = mai bine). simt: cât de bine nimerește echipa claritatea bună.
function meci(n, r, o) {
  const { marimi, ture = 2, schimb = false, votDublu = false, scena = 2, ultimaTura = 1, bunaE = false, oameni = OAMENI } = o;
  const T = marimi.length;
  const ech = marimi.map((m, t) => Array.from({ length: m }, () => (bunaE && !t ? { ochi: 0.6, simt: 0.2, mom: 0.4, gasite: 0 } : { ochi: 0.5 + r() * 1.1, simt: 0.15 + r() * 0.7, mom: 0.4 + r() * 1.2, gasite: 0 })));
  const maxim = Math.max(...marimi);
  const scor = Array(T).fill(0), surse = { scena: 0, gasit: 0, pacalit: 0 };
  const peScena = Array(T).fill(0), peGasit = Array(T).fill(0), pePacalit = Array(T).fill(0);
  const jumatate = [];
  let inainteDeUltima = null;
  const runde = ture * T;
  let rand = Array.from({ length: T }, (_, t) => t);
  for (let k = 0; k < runde; k++) {
    if (k === (ture - 1) * T && ture > 1) {
      jumatate.push(...scor);
      rand = rand.sort((a, b) => scor[a] - scor[b]); // în ultima tură, de la ultimul loc la primul
      if (schimb && maxim > 1) {
        // Echipa de pe ultimul loc cheamă la ea pe cel mai bun ochi din celelalte; în schimb pleacă unul la întâmplare.
        const ultima = scor.indexOf(Math.min(...scor));
        let cel = null;
        ech.forEach((e, t) => { if (t !== ultima) e.forEach((j, i) => { if (!cel || j.gasite > cel.j.gasite) cel = { t, i, j }; }); });
        const i = Math.floor(r() * ech[ultima].length);
        const pleaca = ech[ultima][i];
        ech[ultima][i] = cel.j; ech[cel.t][cel.i] = pleaca;
      }
    }
    if (k === runde - 1) inainteDeUltima = [...scor];
    const arata = rand[k % T], cat = k >= (ture - 1) * T ? ultimaTura : 1;
    const simt = medie(ech[arata].map(j => j.simt));
    const dublu = votDublu ? ech.map(e => (e.length < maxim ? k % e.length : -1)) : null;
    const x = runda(n, { marimi: ech.map(e => e.length), arata, clar: 1.3 + n() * simt, ochi: ech.map(e => e.map(j => j.ochi)), momeste: ech.map(e => medie(e.map(j => j.mom))), dublu, oameni });
    const pScena = Math.min(x.gasit, x.total - x.gasit) * scena * cat;
    scor[arata] += pScena; surse.scena += pScena; peScena[arata] += pScena;
    for (const [t, i, g] of x.gasitDe) { scor[t] += g * cat; surse.gasit += g * cat; peGasit[t] += g * cat; ech[t][i].gasite++; }
    x.voturi.forEach((v, c) => { if (c) { scor[x.carti[c].echipa] += v * cat; surse.pacalit += v * cat; pePacalit[x.carti[c].echipa] += v * cat; } });
  }
  return { scor, surse, jumatate, inainteDeUltima, ech, peScena, peGasit, pePacalit };
}
const primul = s => s.indexOf(Math.max(...s));
const ultimul = s => s.indexOf(Math.min(...s));

function meciuri(o, N, samanta) {
  const r = zar(samanta), n = clopot(zar(samanta + 1));
  const s = { castigaPrimul: 0, castigaUltimul: 0, rasturnare: 0, surse: { scena: 0, gasit: 0, pacalit: 0 }, mediu: 0, castiguri: Array(o.marimi.length).fill(0), varScena: 0, varGasit: 0, varPacalit: 0 };
  const varianta = a => { const m = medie(a); return medie(a.map(x => (x - m) ** 2)); };
  for (let i = 0; i < N; i++) {
    const m = meci(n, r, o);
    const c = primul(m.scor);
    s.castiguri[c]++;
    if (primul(m.jumatate) === c) s.castigaPrimul++;
    if (ultimul(m.jumatate) === c) s.castigaUltimul++;
    if (primul(m.inainteDeUltima) !== c) s.rasturnare++;
    for (const k in s.surse) s.surse[k] += m.surse[k];
    s.varScena += varianta(m.peScena); s.varGasit += varianta(m.peGasit); s.varPacalit += varianta(m.pePacalit);
    s.mediu += medie(m.scor);
  }
  s.N = N;
  return s;
}
function rezumat(s) {
  const tot = s.surse.scena + s.surse.gasit + s.surse.pacalit, v = s.varScena + s.varGasit + s.varPacalit;
  return {
    'de unde vin punctele (scenă / găsit / păcălit)': [s.surse.scena, s.surse.gasit, s.surse.pacalit].map(x => pc(x / tot)).join(' / '),
    'ce face diferența între echipe (la fel)': [s.varScena, s.varGasit, s.varPacalit].map(x => pc(x / v)).join(' / '),
    'puncte de echipă, în medie': (s.mediu / s.N).toFixed(0),
    'câștigă cine conducea la jumătate': pc(s.castigaPrimul / s.N),
    'câștigă cine era ultimul la jumătate': pc(s.castigaUltimul / s.N),
    'liderul se schimbă în ultima rundă': pc(s.rasturnare / s.N),
  };
}
function meciTot() {
  titlu('5. UN JOC ÎNTREG (20 de oameni, 5 echipe, 2 ture = 10 runde)');
  const N = 4000, marimi = Array(5).fill(4);
  const variante = [
    ['scena simplă', { scena: 1 }],
    ['scena dublă', {}],
    ['+ tura a doua dublă', { ultimaTura: 2 }],
    ['+ un om chemat', { ultimaTura: 2, schimb: true }],
  ].map(([nume, o]) => {
    const x = rezumat(meciuri({ marimi, ...o }, N, 55));
    const buna = meciuri({ marimi, ...o, bunaE: true }, N, 57);
    x['câștigă o echipă care joacă clar mai bine (din noroc: 20%)'] = pc(buna.castiguri[0] / buna.N);
    return [nume, x];
  });
  tabel([['', ...variante.map(v => v[0])], ...Object.keys(variante[0][1]).map(k => [k, ...variante.map(v => v[1][k])])]);
}

// ---------- 6. Echipe de mărimi diferite ----------
function echipe() {
  titlu('6. ECHIPE INEGALE. Cât de des câștigă echipa mai mică (corect ar fi 20%)');
  const r = [['Echipele', 'fără ajutor', 'cu un vot dublu în echipa mai mică']];
  for (const marimi of [[4, 4, 4, 4, 3], [3, 3, 3, 3, 2], [5, 5, 5, 5, 4]]) {
    const a = [false, true].map(votDublu => { const x = meciuri({ marimi, votDublu }, 6000, 66); return pc(x.castiguri[4] / x.N); });
    r.push([marimi.join('+'), ...a]);
  }
  tabel(r);
}

// ---------- 7. Durata ----------
// Secunde. Estimări, nu măsurători: le corectăm după primul joc adevărat.
const TIMPI = { pregatire: 90, urcat: 12, scena: 25, momeala: 30, amestecat: 5, vot: 30, carte: 4, adevarata: 8, balanta: 8, clasament: 8, incalzire: 150, chemare: 60, final: 60 };
function runda_s(T) { const t = TIMPI, pe = T === 3 ? 5 : T; return t.urcat + t.scena + t.momeala + t.amestecat + t.vot + (pe - 1) * t.carte + t.adevarata + t.balanta + t.clasament; }
function impartire(n) {
  if (n < 8) return { T: n, m: 1 };
  // Cât mai aproape de 4 oameni într-o echipă, cu 4–6 echipe.
  let b = null;
  for (let T = 4; T <= 6; T++) { const cost = Math.abs(n / T - 4) + (T === 5 ? 0 : 0.2); if (n / T >= 2 && (!b || cost < b.cost)) b = { T, m: n / T, cost }; }
  return b;
}
function timp() {
  titlu('7. DURATA (minute), cu 2 ture');
  const r = [['Oameni', 'echipe', 'o rundă', 'pregătire deodată', 'pregătire pe rând', 'stă degeaba un om, deodată', 'stă degeaba un om, pe rând']];
  for (const n of [4, 5, 6, 7, 8, 10, 12, 16, 20, 24, 30]) {
    const { T, m } = impartire(n), rs = runda_s(T), runde = 2 * T, t = TIMPI;
    const extra = t.incalzire + t.final + (m > 1 ? t.chemare : 0);
    const deodata = extra + 2 * t.pregatire + runde * rs, peRand = extra + runde * (t.pregatire + rs);
    const mic = Math.floor(n / T), mare = Math.ceil(n / T);
    r.push([n, m === 1 ? 'fiecare singur' : `${T} de ${mic === mare ? mic : `${mic}–${mare}`}`, `${Math.floor(rs / 60)}:${String(rs % 60).padStart(2, '0')}`, Math.round(deodata / 60), Math.round(peRand / 60), 0, Math.round((runde - 2) * t.pregatire / 60)]);
  }
  tabel(r);
}

// ---------- 8. Pachetul ----------
function pachet() {
  titlu('8. CÂTE CĂRȚI TREBUIE DESENATE (mână de 6, 2 ture, cu runda de încălzire)');
  const r = [['Echipe', 'cărți pentru un joc, fără nicio repetare', 'văzute pe ecran', 'pentru 2 jocuri la rând, fără să revezi vreuna pe ecran', 'pentru 3 jocuri']];
  for (const T of [4, 5, 6]) {
    const mana = 6, runde = 2 * T;
    const peEcran = (1 + T) + runde * T;               // încălzirea: cartea jocului și câte o momeală de la fiecare
    const impartite = T * mana + peEcran - T;          // după ultima ei carte, o echipă nu mai trage alta
    r.push([T, impartite, peEcran, peEcran + impartite, 2 * peEcran + impartite]);
  }
  tabel(r);
}

// ---------- 9. Culorile ----------
function culori() {
  titlu('9. CULOAREA. Cât de des are o echipă în mână (6 cărți) măcar una cu aceeași culoare');
  const r = [['Paleta', 'o culoare tare pe carte', '2 culori', '3 culori', '4 culori']];
  for (const p of [6, 8, 10, 12]) r.push([`${p} culori`, ...[1, 2, 3, 4].map(c => pc(1 - (1 - c / p) ** 6))]);
  tabel(r);
}

// ---------- 10. Țin rezultatele și cu alți oameni? ----------
function presupuneri() {
  titlu('10. DACĂ OAMENII SUNT ALTFEL. Rezultatele principale, cu alte presupuneri (20 de oameni, 5 echipe)');
  const r = [['Oamenii', 'Dixit: iau punctele și când 85% găsesc', 'balanță: găsesc când iau cel mai mult', 'scenă / găsit / păcălit', 'echipa mai mică, fără ajutor', 'cu vot dublu']];
  for (const [nume, oameni] of [['ca mai sus', OAMENI], ['văd toți la fel', { iesire: 0.7, momeala: 0.4, echipa: 0.2, om: 0.5 }], ['văd foarte diferit', { iesire: 0.7, momeala: 1, echipa: 0.8, om: 1.5 }], ['indicii la noroc', { iesire: 1.3, momeala: 0.7, echipa: 0.5, om: 0.9 }]]) {
    const n = clopot(zar(77)), marimi = Array(5).fill(4);
    let bun = [0, 0], la85 = null;
    for (let clar = 0; clar <= 6; clar += 0.25) {
      let p = 0, unii = 0, usor = 0; const N = 1200;
      for (let i = 0; i < N; i++) { const x = runda(n, { marimi, clar, oameni }); p += x.gasit / x.total; if (x.gasit && x.gasit < x.total) unii++; usor += Math.min(x.gasit, x.total - x.gasit); }
      if (usor / N > bun[0]) bun = [usor / N, p / N];
      if (la85 === null && p / N >= 0.85) la85 = unii / N;
    }
    const x = rezumat(meciuri({ marimi, oameni, ultimaTura: 2 }, 1500, 78));
    const mici = [false, true].map(votDublu => { const y = meciuri({ marimi: [4, 4, 4, 4, 3], votDublu, oameni, ultimaTura: 2 }, 2500, 79); return pc(y.castiguri[4] / y.N); });
    r.push([nume, pc(la85), pc(bun[1]), x['de unde vin punctele (scenă / găsit / păcălit)'], ...mici]);
  }
  tabel(r);
}

const TOATE = { punctaj, ordine, indicii, carti, meci: meciTot, echipe, timp, pachet, culori, presupuneri };
const cerut = process.argv[2];
if (cerut && !TOATE[cerut]) { console.error(`Nu știu calculul „${cerut}”. Alege: ${Object.keys(TOATE).join(', ')}.`); process.exit(1); }
for (const [nume, f] of Object.entries(TOATE)) if (!cerut || cerut === nume) f();
console.log();
