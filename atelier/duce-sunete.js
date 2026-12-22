#!/usr/bin/env node
'use strict';
// Duce sunetele și muzica în joc: ia încercările alese în alese.json din lucru/sunete/, le taie, le potrivește ca tărie și
// le scrie mp3 în public/sunete/, iar în public/lista-sunete.js câte feluri are fiecare și unde se întoarce fiecare piesă.
//   node atelier/duce-sunete.js [nume…]      fără nume le face pe toate; cere ffmpeg
// În alese.json, la un sunet: "ton" îl face mai subțire ori mai gros, "peste" pune alte sunete deasupra ("la" secunda, cu
// "tarie" în dB), "infundat" taie tot ce e peste atâția Hz. La o piesă:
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
function sunet(o) {
  if (typeof o === 'string') o = { din: o };
  let c = taie(citeste(o.din), o.pana_la);
  if (o.ton) c = ton(c, o.ton);
  if (o.infundat) c = infundat(c, o.infundat);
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
