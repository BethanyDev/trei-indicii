// Ce culori are cu adevărat un desen: câte părți din el sunt în fiecare dintre cele opt culori ale jocului.
// Fiecare punct merge la culoarea lui după nuanță (Lab); cu cât e mai aprinsă, cu atât cântărește mai mult.
const { spawn } = require('child_process');
const lin = Array.from({ length: 256 }, (_, v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function lab(r, g, b) {
  const R = lin[r], G = lin[g], B = lin[b];
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
// Hârtia desenelor e caldă, așa că un gri de pe ea se vede albăstrui: se scoate întâi gălbeniul.
function culoarea(r, g, b) { // [culoarea, cât cântărește]
  const [L, A, B] = lab(Math.round(r * 0.93), g, Math.min(255, Math.round(b * 1.26))), C = Math.hypot(A, B), u = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
  if (L < 22 && C < 22) return ['negru', 1];
  if (L > 72 && C < 30 && (C < 18 || (u > 60 && u < 110))) return ['alb', 1];
  if (C < 11) return [L > 60 ? 'alb' : 'negru', 0.35];
  const c = u < 48 || u >= 352 ? 'roșu' : u < 69 ? 'portocaliu' : u < 97 ? 'galben' : u < 195 ? 'verde' : u < 302 ? 'albastru' : 'violet';
  return [c, Math.min(1, C / ({ roșu: 45, portocaliu: 55, galben: 50, verde: 28, albastru: 22, violet: 20 })[c]) ** 1.5];
}
// Părțile din desen: { roșu: 0.21, … }
function masoara(png) {
  return new Promise((gata, esec) => {
    const p = spawn('magick', [png, '-sample', '80x120!', '-depth', '8', 'rgb:-']), b = [];
    p.stdout.on('data', x => b.push(x)); p.on('error', esec);
    p.on('close', () => {
      const d = Buffer.concat(b), o = {};
      if (d.length !== 80 * 120 * 3) { esec(Error('nu pot citi ' + png)); return; }
      for (let i = 0; i < d.length; i += 3) { const [c, g] = culoarea(d[i], d[i + 1], d[i + 2]); o[c] = (o[c] || 0) + g / 9600; }
      gata(o);
    });
  });
}
module.exports = { masoara };
