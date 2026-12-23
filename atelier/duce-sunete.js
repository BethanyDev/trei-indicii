#!/usr/bin/env node
'use strict';
// Duce sunetele și muzica în joc: ia încercările alese în alese.json din lucru/sunete/, le taie, le potrivește ca tărie și
// le scrie mp3 în public/sunete/, iar în public/lista-sunete.js câte feluri are fiecare și unde se întoarce fiecare piesă.
//   node atelier/duce-sunete.js [nume…]      fără nume le face pe toate; cere ffmpeg
// În alese.json, la un sunet: "ton" îl face mai subțire ori mai gros, "peste" pune alte sunete deasupra ("la" secunda, cu
// "tarie" în dB), "infundat" taie tot ce e peste atâția Hz, "subtiat" tot ce e sub atâția Hz.
//   "bucati" [[încercarea, de la, până la], …]   bucăți lipite una de alta într-un sunet care se poate repeta la nesfârșit
//   "harpa" [notele]   un acord de harpă făcut aici, coardă cu coardă, după harpa din muzica poveștii ("pas": secunde între coarde)
// La o piesă:
//   "bucla" [a, b]   muzica de la secunda b seamănă cu cea de la a: când ajunge la b, continuă de la a, topită ușor una în alta
//   "coada" [a, b]   piesa se termină frumos: la b începe din nou, de la a, peste ecoul ultimului acord
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const DIN = path.join(__dirname, 'lucru', 'sunete'), SPRE = path.join(__dirname, '..', 'public', 'sunete'), R = 44100;
const ALESE = require('./alese.json');

const citeste = f => { // [stânga, dreapta]
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(DIN, f + '.wav'), '-f', 'f32le', '-ac', '2', '-ar', String(R), '-'], { maxBuffer: 1 << 28 });
  const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = x.length / 2, c = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { c[0][i] = x[2 * i]; c[1][i] = x[2 * i + 1]; }
  return c;
};
const scrie = (c, f, ...cum) => {
  const n = c[0].length, x = new Float32Array(2 * n); for (let i = 0; i < n; i++) { x[2 * i] = c[0][i]; x[2 * i + 1] = c[1][i]; }
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', String(R), '-i', '-', ...cum, '-map_metadata', '-1', '-c:a', 'libmp3lame', f], { input: Buffer.from(x.buffer), maxBuffer: 1 << 28 });
};
const bucata = (c, a, b) => c.map(x => x.slice(Math.max(0, a), b));
const db = v => 10 ** (v / 20);

// Tăria, cum o aude omul (ITU-R BS.1770): cea mai tare fereastră de 0,4 secunde; la muzică, media ferestrelor care nu tac.
function tarie(c, medie) {
  const filtru = (x, b0, b1, b2, a1, a2) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const urechea = x => {
    let K = Math.tan(Math.PI * 1681.974450955533 / R), Q = 0.7071752369554196; const Vh = db(3.999843853973347), Vb = Vh ** 0.4996667741545416, a0 = 1 + K / Q + K * K;
    let y = filtru(x, (Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0);
    K = Math.tan(Math.PI * 38.13547087602444 / R); Q = 0.5003270373238773; const d = 1 + K / Q + K * K;
    return filtru(y, 1, -2, 1, 2 * (K * K - 1) / d, (1 - K / Q + K * K) / d);
  };
  const y = c.map(urechea), w = Math.min(Math.round(0.4 * R), y[0].length), pas = Math.round(0.1 * R), l = [];
  for (let i = 0; i + w <= y[0].length; i += pas) { let s = 0; for (const x of y) for (let j = i; j < i + w; j++) s += x[j] * x[j]; l.push(-0.691 + 10 * Math.log10(s / w + 1e-12)); }
  if (!medie) return Math.max(...l);
  const m = v => 10 * Math.log10(v.reduce((s, q) => s + 10 ** (q / 10), 0) / v.length), bune = l.filter(q => q > -70), prag = m(bune) - 10;
  return m(bune.filter(q => q > prag));
}
const varf = c => c.reduce((m, x) => { for (const v of x) if (v > m) m = v; else if (-v > m) m = -v; return m; }, 0);
const potriveste = (c, tinta, medie) => { const g = Math.min(db(tinta - tarie(c, medie)), db(-1.5) / varf(c)); for (const x of c) for (let i = 0; i < x.length; i++) x[i] *= g; return c; };

// ——— sunetele scurte ———
function taie(c, pana_la) { // fără tăcerea de la început și de la sfârșit, cu capetele moi
  const v = varf(c), prag = v * db(-46), n = c[0].length; let a = 0, b = n - 1;
  const tare = i => Math.abs(c[0][i]) > prag || Math.abs(c[1][i]) > prag;
  while (a < n && !tare(a)) a++; while (b > a && !tare(b)) b--;
  a = Math.max(0, a - 0.004 * R | 0); b = Math.min(n, b + 0.05 * R | 0, pana_la ? a + pana_la * R | 0 : n);
  const y = bucata(c, a, b), m = y[0].length, st = Math.min(m >> 1, 0.003 * R | 0), sf = Math.min(m >> 2, (pana_la ? 0.12 : 0.18) * R | 0);
  for (const x of y) { for (let i = 0; i < st; i++) x[i] *= i / st; for (let i = 0; i < sf; i++) x[m - 1 - i] *= (i / sf) ** 1.5; }
  return y;
}
const ton = (c, r) => c.map(x => { const n = Math.floor((x.length - 1) / r), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i * r, k = p | 0; y[i] = x[k] + (x[k + 1] - x[k]) * (p - k); } return y; });
const infundat = (c, hz) => { const a = 1 - Math.exp(-2 * Math.PI * hz / R); return c.map(x => { let y = x; for (let k = 0; k < 4; k++) { let s = 0; y = y.map(v => (s += a * (v - s))); } return y; }); };
const subtiat = (c, hz) => { // de două ori un filtru care lasă doar sunetele înalte
  const w = 2 * Math.PI * hz / R, al = Math.sin(w) / 1.4142, co = Math.cos(w), a0 = 1 + al, b = (1 + co) / 2 / a0, a1 = -2 * co / a0, a2 = (1 - al) / a0;
  const f = x => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b * (x[i] - 2 * x1 + x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  return c.map(x => f(f(x)));
};
function bucati(l, hz) { // fiecare bucată la fel de tare, topită 40 ms în următoarea, iar ultima în prima
  const m = Math.round(0.04 * R), b = l.map(([f, de, la]) => { let c = bucata(citeste(f), de * R | 0, la * R | 0); if (hz) c = subtiat(c, hz); const e = Math.sqrt(c.reduce((s, x) => s + x.reduce((q, v) => q + v * v, 0), 0) / c[0].length / 2); return c.map(x => x.map(v => v * 0.05 / e)); });
  const n = b.reduce((s, c) => s + c[0].length - m, 0), y = [new Float32Array(n), new Float32Array(n)];
  let la = 0;
  for (const c of b) { const L = c[0].length; for (let k = 0; k < 2; k++) for (let i = 0; i < L; i++) y[k][(la + i) % n] += c[k][i] * Math.sin(Math.min(1, i / m, (L - i) / m) * Math.PI / 2); la += L - m; }
  return y;
}
// Harpa: fiecare coardă e o sumă de tonuri care se sting fiecare în ritmul ei. Cât de tare e fiecare și cât ține sunt măsurate
// la harpa din povestea-2, ca acordul să pară cântat de aceeași mână. La urmă, sala: un ecou scurt de piatră.
const NOTE = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11 };
function harpa(note, pas = 0.06, ramane = 3.2) {
  let z = 7; const zar = () => ((z = (z * 16807) % 2147483647) / 2147483647); // mereu același sunet
  const n = Math.round(ramane * R), y = [new Float32Array(n), new Float32Array(n)], TON = [0, -20, -23, -29, -35, -38, -42, -43, -50, -52];
  note.forEach((nota, k) => {
    const [, nume, diez, oct] = nota.match(/^([A-Z][a-z]+?)(#?)(\d)$/), f0 = 440 * 2 ** ((NOTE[nume] + (diez ? 1 : 0) + 12 * (+oct + 1) - 69) / 12), de = Math.round((0.005 + k * pas * (1 + 0.12 * zar())) * R);
    const tare = 0.8 + 0.2 * (k / Math.max(1, note.length - 1)), unde = 0.36 + 0.28 * (k / Math.max(1, note.length - 1)), st = Math.cos(unde * Math.PI / 2), dr = Math.sin(unde * Math.PI / 2);
    TON.forEach((d, i) => {
      const f = f0 * (i + 1) * Math.sqrt(1 + 1.1e-4 * (i + 1) ** 2);
      if (f > 9000) return;
      const stinge = db(-(7 + 0.021 * f) / R), a = tare * db(d + (zar() - 0.5) * 3), al2 = 0.32, f2 = f + 0.25 + 0.5 * zar(), p1 = zar() * 6.283, p2 = zar() * 6.283, w1 = 2 * Math.PI * f / R, w2 = 2 * Math.PI * f2 / R, urca = 0.0022 * R;
      for (let q = 0, e = a, e2 = a * al2; de + q < n && e + e2 > 2e-5; q++, e *= stinge, e2 *= Math.sqrt(stinge)) { const v = (e * Math.sin(p1 + w1 * q) + e2 * Math.sin(p2 + w2 * q)) * (q < urca ? 0.5 - 0.5 * Math.cos(Math.PI * q / urca) : 1); y[0][de + q] += v * st; y[1][de + q] += v * dr; }
    });
    // degetul pe coardă și lemnul harpei
    let s1 = 0, s2 = 0;
    for (let q = 0; q < 0.09 * R; q++) { const t = q / R, zg = zar() * 2 - 1; s1 += 0.34 * (zg - s1); s2 += 0.05 * (s1 - s2); const v = tare * ((s1 - s2) * 0.055 * Math.exp(-t / 0.0045) + 0.07 * Math.sin(2 * Math.PI * 176 * t) * Math.exp(-t / 0.022) * Math.min(1, t / 0.002)); y[0][de + q] += v * st; y[1][de + q] += v * dr; }
  });
  const ud = y.map((x, k) => { // ecoul: opt linii care se întorc și patru care le amestecă
    const s = new Float32Array(n);
    for (const m of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) { const L = m + 23 * k + 311, b = new Float32Array(L); let j = 0, u = 0; for (let i = 0; i < n; i++) { const v = b[j]; u += 0.62 * (v - u); b[j] = x[i] + u * 0.86; s[i] += v; if (++j === L) j = 0; } }
    for (const m of [225, 556, 441, 341]) { const L = m + 23 * k, b = new Float32Array(L); let j = 0; for (let i = 0; i < n; i++) { const v = b[j], q = s[i]; s[i] = v - q; b[j] = q + v * 0.5; if (++j === L) j = 0; } }
    return s;
  });
  return y.map((x, k) => x.map((v, i) => (v + ud[k][i] * 0.03) * Math.min(1, (n - i) / (0.6 * R))));
}
function sunet(o) {
  if (typeof o === 'string') o = { din: o };
  if (o.bucati) return bucati(o.bucati, o.subtiat);
  let c = o.harpa ? harpa(o.harpa, o.pas) : taie(citeste(o.din), o.pana_la);
  if (o.ton) c = ton(c, o.ton);
  if (o.infundat) c = infundat(c, o.infundat);
  if (o.subtiat) c = subtiat(c, o.subtiat);
  if (o.peste) {
    potriveste(c, -14);
    const straturi = o.peste.map(p => { const s = potriveste(sunet(p), -14 + (p.tarie || 0)); return [s, Math.round((p.la || 0) * R)]; });
    const n = Math.max(c[0].length, ...straturi.map(([s, la]) => la + s[0].length));
    c = c.map((x, k) => { const y = new Float32Array(n); y.set(x); for (const [s, la] of straturi) for (let i = 0; i < s[0].length; i++) y[la + i] += s[k][i]; return y; });
  }
  return c;
}

// ——— muzica ———
const topit = (x, y, k) => x * Math.cos(k * Math.PI / 2) ** 2 + y * Math.sin(k * Math.PI / 2) ** 2;
function piesa(o) { // întoarce sunetul și secundele între care se învârte
  const c = citeste(o.din), n0 = Math.round((o.de_la || 0) * R);
  if (o.coada) {
    const [a, b] = o.coada.map(t => Math.round(t * R)), L = b - a, m = Math.round(0.25 * R), T = Math.min(c[0].length - b, Math.round(3.2 * R));
    const corp = c.map(x => { const y = x.slice(a, b); for (let i = 0; i < T; i++) y[i] += x[b + i] * Math.min(1, (T - i) / (0.8 * R)); return y; });
    return [corp.map(x => { const y = new Float32Array(L + 2 * m); y.set(x.slice(L - m)); y.set(x, m); y.set(x.slice(0, m), m + L); return y; }), m / R, (m + L) / R];
  }
  let [a, b] = o.bucla.map(t => Math.round(t * R)); const w = Math.round(0.5 * R); let bun = [-1, 0];
  for (let lag = -441; lag <= 441; lag++) { // potrivirea fină, la o fracțiune de milisecundă
    let xy = 0, xx = 0, yy = 0; for (let i = -w; i < w; i += 3) { const p = c[0][a + i] + c[1][a + i], q = c[0][b + lag + i] + c[1][b + lag + i]; xy += p * q; xx += p * p; yy += q * q; }
    const s = xy / Math.sqrt(xx * yy + 1e-9); if (s > bun[0]) bun = [s, lag];
  }
  if (bun[0] > 0.25) b += bun[1];
  const xf = Math.round(0.14 * R), m = Math.round(0.06 * R), dupa = Math.round(0.3 * R), d = b - a;
  const y = c.map(x => { const z = new Float32Array(b + dupa); for (let i = 0; i < z.length; i++) z[i] = i < b - m - xf ? x[i] : i < b - m ? topit(x[i], x[i - d], (i - (b - m - xf)) / xf) : x[i - d]; return z.slice(n0); });
  return [y, (a - n0) / R, (b - n0) / R, bun[0]];
}

fs.mkdirSync(SPRE, { recursive: true });
const cerute = process.argv.slice(2), vreau = n => !cerute.length || cerute.includes(n), lista = { muzica: {}, sunete: {} };
const vechi = path.join(SPRE, '..', 'lista-sunete.js'); if (cerute.length && fs.existsSync(vechi)) Object.assign(lista, JSON.parse(fs.readFileSync(vechi, 'utf8').match(/= (\{[\s\S]*\});/)[1]));
for (const [n, o] of Object.entries(ALESE.muzica)) if (vreau(n)) {
  const [c, a, b, s] = piesa(o); potriveste(c, -16, true);
  scrie(c, path.join(SPRE, `m-${n}.mp3`), '-q:a', '3'); lista.muzica[n] = [+a.toFixed(4), +b.toFixed(4)];
  console.log(`m-${n}: se întoarce după ${(b - a).toFixed(1)} s${s === undefined ? '' : ', potrivire ' + s.toFixed(2)}`);
}
// Animalele și sunetele scenei se aud mai tare decât clopoțeii și butoanele: aici sunt toate la fel, iar volumul îl dă sunet.js.
for (const [n, l] of Object.entries(ALESE.sunete)) if (vreau(n)) { l.forEach((o, i) => scrie(potriveste(sunet(o), -14 + (o.infundat ? o.tarie || 0 : 0)), path.join(SPRE, `${n}-${i + 1}.mp3`), '-q:a', '4')); lista.sunete[n] = l.length; }
const bune = new Set([...Object.keys(ALESE.muzica).map(n => `m-${n}.mp3`), ...Object.entries(ALESE.sunete).flatMap(([n, l]) => l.map((_, i) => `${n}-${i + 1}.mp3`))]);
for (const f of fs.readdirSync(SPRE)) if (!bune.has(f)) fs.rmSync(path.join(SPRE, f));
const t = fs.readdirSync(SPRE).sort(), amprenta = crypto.createHash('sha256'); for (const f of t) amprenta.update(f).update(fs.readFileSync(path.join(SPRE, f)));
lista.v = amprenta.digest('hex').slice(0, 8); // intră în adresele sunetelor, ca un browser să nu amestece sunete vechi cu locuri noi
fs.writeFileSync(vechi, `'use strict';\n// Scris de atelier/duce-sunete.js. La muzică: secundele între care se învârte piesa. La sunete: câte feluri are fiecare.\nglobalThis.TREI_SUNETE = ${JSON.stringify(lista, null, 1).replace(/\n\s+/g, ' ')};\n`);
const kb = f => fs.statSync(path.join(SPRE, f)).size / 1024;
console.log(`${t.length} fișiere: muzica ${(t.filter(f => f.startsWith('m-')).reduce((s, f) => s + kb(f), 0) / 1024).toFixed(1)} MB, sunetele ${(t.filter(f => !f.startsWith('m-')).reduce((s, f) => s + kb(f), 0) / 1024).toFixed(1)} MB.`);
