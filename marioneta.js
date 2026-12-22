'use strict';
// Marioneta: o păpușă de umbre cu șapte puncte (cap, gât, șold, două mâini, două picioare).
// Pe telefon o tragi cu degetele; aici e felul în care se mișcă, cum se înregistrează (un text de vreo 3 KB),
// cum se joacă din nou pe ecranul mare și cum se desenează.
//
// Scena marionetei are 160×140 de unități, iar podeaua e la 132.
(function () {
const NODE = typeof module === 'object' && !!module.exports;

const LAT = 160, INALT = 140, PODEA = 132;
const GAT = 12, TRUP = 30, BRAT = 17, PICIOR = 20; // capul de gât, trunchiul, jumătate de mână, jumătate de picior
const CADRE = 12; // pe secundă
const CAP = 0, GT = 1, SOLD = 2, MS = 3, MD = 4, PS = 5, PD = 6;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

// O poză: { x: [7], y: [7], f } unde f e încotro privește (−1 stânga, 1 dreapta).
function dreapta(x = LAT / 2) {
  return { x: [x, x, x, x - 11, x + 12, x - 7, x + 7], y: [PODEA - 81, PODEA - 69, PODEA - 39, PODEA - 38, PODEA - 38, PODEA, PODEA], f: 1 };
}
const copie = p => ({ x: p.x.slice(), y: p.y.slice(), f: p.f });
const intre = (a, b, t) => ({ x: a.x.map((v, i) => v + (b.x[i] - v) * t), y: a.y.map((v, i) => v + (b.y[i] - v) * t), f: a.f + (b.f - a.f) * t });

// ——— mișcarea ———
class Marioneta {
  // reguli: { doarMaini, faraMaini, vant, pluteste } (toanele regelui)
  constructor(reguli) { this.r = reguli || {}; this.reia(); }

  reia() {
    this.p = dreapta();
    if (this.r.pluteste) for (let i = 0; i < 7; i++) this.p.y[i] -= 24;
    this.trase = new Map(); // deget → { i, x, y, dx, dy }
    this.inalt = 39; // cât de sus stă șoldul când e pe picioare
    this.jos = [!this.r.pluteste, !this.r.pluteste]; // picioarele înfipte în podea
    this.pasi = [null, null];
    this.vy = 0;
    this.t = 0;
    this.f = 1;
    this.tine();
  }
  tine() { // ține minte cum stau bucățile una față de alta, ca păpușa să rămână cum ai lăsat-o
    const { x, y } = this.p;
    this.rG = [x[GT] - x[SOLD], y[GT] - y[SOLD]];
    this.rC = [x[CAP] - x[GT], y[CAP] - y[GT]];
    this.rM = [[x[MS] - x[GT], y[MS] - y[GT]], [x[MD] - x[GT], y[MD] - y[GT]]];
    this.rP = [[x[PS] - x[SOLD], y[PS] - y[SOLD]], [x[PD] - x[SOLD], y[PD] - y[SOLD]]];
  }

  // Care bucată e sub deget: mâinile și capul se prind mai ușor decât trupul.
  ceE(x, y) {
    const p = this.p;
    const luate = new Set([...this.trase.values()].map(t => t.i));
    const pot = this.r.doarMaini ? [MS, MD] : this.r.faraMaini ? [CAP, SOLD, PS, PD] : [CAP, SOLD, MS, MD, PS, PD];
    let ales = -1, min = Infinity;
    for (const i of pot) {
      if (luate.has(i)) continue;
      let d;
      if (i === SOLD) { // trupul întreg, de la gât la șold
        const t = lim(((x - p.x[GT]) * (p.x[SOLD] - p.x[GT]) + (y - p.y[GT]) * (p.y[SOLD] - p.y[GT])) / (TRUP * TRUP), 0.15, 1);
        d = Math.hypot(x - p.x[GT] - t * (p.x[SOLD] - p.x[GT]), y - p.y[GT] - t * (p.y[SOLD] - p.y[GT])) + 5;
      } else d = Math.hypot(x - p.x[i], y - p.y[i]) - (i === MS || i === MD ? 3 : 0);
      if (d < min) { min = d; ales = i; }
    }
    return ales;
  }
  prinde(deget, x, y) {
    const i = this.ceE(x, y);
    if (i < 0) return -1;
    this.trase.set(deget, { i, x, y, dx: this.p.x[i] - x, dy: this.p.y[i] - y });
    return i;
  }
  trage(deget, x, y) { const t = this.trase.get(deget); if (t) { t.x = x; t.y = y; } }
  lasa(deget) {
    const t = this.trase.get(deget);
    if (!t) return;
    this.trase.delete(deget);
    const k = t.i - PS;
    if (k >= 0 && !this.r.pluteste && this.p.y[t.i] > PODEA - 11) { this.jos[k] = true; this.p.y[t.i] = PODEA; }
  }

  // Un pas de 1/60 s.
  pas() {
    const { x, y } = this.p;
    const r = this.r;
    this.t += 1 / 60;
    const w = [1, 0.62, 0.36, 1, 1, 1, 1]; // cât de ușor se lasă mutată fiecare bucată
    const tras = [];
    for (const t of this.trase.values()) {
      tras[t.i] = true;
      t.dx *= 0.93; t.dy *= 0.93; // bucata vine încet sub deget
      const tx = lim(t.x + t.dx, 5, LAT - 5), ty = lim(t.y + t.dy, 6, t.i === SOLD ? PODEA - 5 : PODEA);
      const d = Math.hypot(tx - x[t.i], ty - y[t.i]), m = Math.min(1, 15 / (d || 1));
      x[t.i] += (tx - x[t.i]) * m; y[t.i] += (ty - y[t.i]) * m;
      w[t.i] = 0;
      if (t.i >= PS) { this.jos[t.i - PS] = false; this.pasi[t.i - PS] = null; }
    }
    const trage = this.trase.size > 0;

    // vântul împinge trupul și flutură mâinile
    const vant = r.vant ? 0.55 + 0.45 * Math.sin(this.t * 2.3) * Math.sin(this.t * 0.9 + 1) : 0;
    if (vant && !tras[SOLD]) x[SOLD] = lim(x[SOLD] + vant * 0.42, 12, LAT - 12);

    // greutatea: fără sprijin, cade; pe picioare, stă la înălțimea la care a fost lăsată
    if (!tras[SOLD] && !tras[CAP]) {
      if (r.pluteste) y[SOLD] += Math.sin(this.t * 1.7) * 0.09;
      else if (!this.jos[0] && !this.jos[1]) {
        const jos = Math.max(y[PS], y[PD]);
        if (jos < PODEA - 0.5 && !tras[PS] && !tras[PD]) { this.vy = Math.min(9, this.vy + 0.55); y[SOLD] += this.vy; for (const i of [GT, CAP, MS, MD, PS, PD]) if (!tras[i]) y[i] += this.vy * 0.92; }
        else if (!tras[PS] && !tras[PD]) { this.vy = 0; const k = y[PS] > y[PD] ? 0 : 1; this.jos[k] = true; y[PS + k] = PODEA; this.inalt = Math.min(39, Math.max(this.inalt, PODEA - y[SOLD])); }
      } else {
        this.vy = 0;
        y[SOLD] += (PODEA - this.inalt - y[SOLD]) * 0.22;
      }
    } else this.vy = 0;

    // bucățile netrase vin după celelalte, cu puțină întârziere
    const spre = (i, tx, ty, k) => { if (!tras[i]) { x[i] += (tx - x[i]) * k; y[i] += (ty - y[i]) * k; } };
    spre(GT, x[SOLD] + this.rG[0] + vant * 5, y[SOLD] + this.rG[1], 0.5);
    spre(CAP, x[GT] + this.rC[0] + vant * 1.5, y[GT] + this.rC[1], 0.5);
    for (let k = 0; k < 2; k++) {
      if (r.faraMaini) spre(MS + k, x[SOLD] - this.f * 7 + (k ? 2 : -2), y[SOLD] - 7, 0.6);
      else spre(MS + k, x[GT] + this.rM[k][0] + vant * (13 + 5 * Math.sin(this.t * 9 + k * 2)), y[GT] + this.rM[k][1] - vant * 6, 0.34);
    }

    // picioarele: înfipte, ridicate ori în mijlocul unui pas
    const sus = PODEA - y[SOLD] > 2 * PICIOR + 0.5;
    for (let k = 0; k < 2; k++) {
      const i = PS + k, parte = k ? 1 : -1;
      if (tras[i]) continue;
      if (this.jos[k] && sus && (tras[SOLD] || tras[CAP] || this.vy)) { this.jos[k] = false; this.pasi[k] = null; this.rP[k] = [parte * 6, 2 * PICIOR - 2]; }
      if (this.pasi[k]) {
        const s = this.pasi[k];
        s.t += 1 / 9;
        x[i] = s.x + (s.la - s.x) * Math.min(1, s.t);
        y[i] = PODEA - Math.sin(Math.min(1, s.t) * Math.PI) * 6;
        w[i] = 0;
        if (s.t >= 1) { this.pasi[k] = null; y[i] = PODEA; }
      } else if (this.jos[k]) {
        w[i] = 0;
        y[i] = PODEA;
        const loc = x[SOLD] + parte * lim(4 + (39 - (PODEA - y[SOLD])) * 0.35, 5, 14);
        const altul = this.pasi[1 - k];
        if (!altul && Math.abs(x[i] - loc) > 12.5 && !r.doarMaini) this.pasi[k] = { x: x[i], la: lim(loc + Math.sign(loc - x[i]) * 7, 6, LAT - 6), t: 0 };
      } else spre(i, x[SOLD] + this.rP[k][0], Math.min(PODEA, y[SOLD] + this.rP[k][1]), 0.3);
    }
    if (r.doarMaini) { w[CAP] = w[GT] = w[SOLD] = 0; }

    // legăturile: fiecare bucată își ține lungimea
    const leaga = (a, b, min, max) => {
      let dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy);
      if (d < 0.01) { dx = 0; dy = 1; d = 1; }
      const t = d < min ? min : d > max ? max : d;
      const s = w[a] + w[b];
      if (t === d || !s) return;
      const q = (d - t) / d / s;
      x[a] += dx * q * w[a]; y[a] += dy * q * w[a];
      x[b] -= dx * q * w[b]; y[b] -= dy * q * w[b];
    };
    for (let n = 0; n < 14; n++) {
      leaga(GT, SOLD, TRUP, TRUP);
      leaga(CAP, GT, GAT, GAT);
      leaga(CAP, SOLD, 35, GAT + TRUP);
      leaga(GT, MS, 7, 2 * BRAT);
      leaga(GT, MD, 7, 2 * BRAT);
      leaga(SOLD, PS, 9, 2 * PICIOR);
      leaga(SOLD, PD, 9, 2 * PICIOR);
      if (!r.doarMaini) {
        if (y[SOLD] > PODEA - 5) y[SOLD] = PODEA - 5;
        if (y[GT] > PODEA - 6) y[GT] = PODEA - 6;
        if (y[CAP] > PODEA - 9) y[CAP] = PODEA - 9;
      }
      for (let i = 0; i < 7; i++) {
        x[i] = lim(x[i], 5, LAT - 5);
        if (y[i] > PODEA) y[i] = PODEA;
        if (y[i] < 5) y[i] = 5;
      }
    }
    // nimic nu se întinde: când degetele trag în părți opuse, bucata alunecă de sub deget
    const tine = (a, b, max) => {
      const dx = x[b] - x[a], dy = y[b] - y[a], d = Math.hypot(dx, dy);
      if (d > max) { x[b] = x[a] + dx / d * max; y[b] = y[a] + dy / d * max; }
    };
    tine(SOLD, GT, TRUP + 1.5);
    tine(GT, CAP, GAT + 1);
    for (const i of [MS, MD]) tine(GT, i, 2 * BRAT + 4);
    for (const i of [PS, PD]) tine(SOLD, i, 2 * PICIOR + 2);

    if (trage) {
      this.rG = [x[GT] - x[SOLD], y[GT] - y[SOLD]];
      this.rC = [x[CAP] - x[GT], y[CAP] - y[GT]];
      for (let k = 0; k < 2; k++) {
        if (tras[MS + k]) this.rM[k] = [x[MS + k] - x[GT], y[MS + k] - y[GT]];
        if (tras[PS + k]) this.rP[k] = [x[PS + k] - x[SOLD], y[PS + k] - y[SOLD]];
      }
      if (!r.pluteste) this.inalt = lim(PODEA - y[SOLD], 5, 39);
    }

    // încotro privește: încotro merge ori încotro întinde mâinile
    const vx = x[SOLD] - (this.xv === undefined ? x[SOLD] : this.xv);
    this.xv = x[SOLD];
    const spreUnde = (x[CAP] - x[SOLD]) * 0.05 + (x[MS] + x[MD] - 2 * x[GT]) * 0.028 + vx * 1.3;
    if (spreUnde > 0.75) this.f = 1; else if (spreUnde < -0.75) this.f = -1;
    this.p.f += (this.f - this.p.f) * 0.22;
  }

  poza() { return copie(this.p); }
}

// ——— înregistrarea: 29 de semne de cadru ———
const SEMNE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function scrie(poze) {
  const nr = v => { const n = Math.round(lim(v, 0, LAT) / LAT * 4095); return SEMNE[n >> 6] + SEMNE[n & 63]; };
  return poze.map(p => p.x.map((v, i) => nr(v) + nr(p.y[i])).join('') + SEMNE[Math.round((lim(p.f, -1, 1) + 1) * 31.5)]).join('');
}
function citeste(text) {
  const n = Math.floor(text.length / 29);
  const nr = i => (SEMNE.indexOf(text[i]) * 64 + SEMNE.indexOf(text[i + 1])) / 4095 * LAT;
  return Array.from({ length: n }, (_, k) => {
    const o = k * 29;
    return { x: Array.from({ length: 7 }, (_, i) => nr(o + i * 4)), y: Array.from({ length: 7 }, (_, i) => nr(o + i * 4 + 2)), f: SEMNE.indexOf(text[o + 28]) / 31.5 - 1 };
  });
}

// Un film din cadre: la(t) dă poza de la secunda t, iar la sfârșit se întoarce lin la început.
function filmDinCadre(cadre, { ritm = 1, invers = false, fps = CADRE, pauza = 0.55 } = {}) {
  if (!cadre.length) cadre = [dreapta()];
  if (invers) cadre = cadre.slice().reverse();
  const n = cadre.length, durata = (n - 1) / fps, tot = durata + (n > 1 ? pauza : 0.001);
  const la = i => cadre[lim(i, 0, n - 1)];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return {
    durata: tot / ritm,
    la(t) {
      t = ((t * ritm) % tot + tot) % tot;
      if (t >= durata) { const u = (t - durata) / pauza || 0, s = u * u * (3 - 2 * u); return intre(la(n - 1), la(0), s); }
      const k = Math.floor(t * fps), u = t * fps - k, [a, b, c, d] = [la(k - 1), la(k), la(k + 1), la(k + 2)];
      return { x: b.x.map((_, i) => lim(cr(a.x[i], b.x[i], c.x[i], d.x[i], u), 3, LAT - 3)), y: b.y.map((_, i) => Math.min(PODEA, cr(a.y[i], b.y[i], c.y[i], d.y[i], u))), f: b.f + (c.f - b.f) * u };
    },
  };
}

// ——— mimele jucătorilor de probă: poziții în grade față de vertical (0 = în jos, plus = spre dreapta) ———
// [milisecunde, [trunchi, cap, braț stâng, antebraț stâng, braț drept, antebraț drept, coapsă, gambă, coapsă, gambă, mutat, ridicat]]
const POZE = {
  vasleste: [[800, [26, 4, 68, 82, 74, 88, 80, 84, 72, 78, -34]], [800, [-20, -4, 16, 112, 26, 116, 80, 84, 72, 78, -30]]],
  strecoara: [[800, [-5, 8, 166, 180, 158, 172, 5, 3, -4, -5, -22]], [600, [8, -8, 172, 188, 166, 182, 10, 0, 0, -2, -8]], [800, [-6, 6, 164, 178, 160, 174, 4, 4, -5, -6, 8]], [600, [7, -6, 172, 186, 166, 180, 9, 0, 0, -3, 20]], [500, [0, 0, 60, 150, -60, -150, 8, 0, -8, 0, 22]]],
  urca: [[600, [4, -14, 168, 176, 118, 172, 64, -18, -6, -2, 0, 4]], [600, [-2, -14, 118, 172, 168, 178, -6, -2, 64, -18, 0, 10]]],
  cutie: [[700, [0, 0, -72, -168, 72, 168, -12, -6, 12, 6]], [700, [6, 0, -40, -120, 96, 176, -12, -6, 14, 6, 4]], [700, [-6, 0, -96, -176, 40, 120, -14, -6, 12, 6, -4]], [700, [0, -16, -140, -178, 140, 178, -14, -2, 14, 2]]],
  vant: [[600, [30, 6, 34, 120, 52, 128, 28, 6, -26, -34, 0]], [500, [22, 0, 40, 126, 60, 134, 24, 2, -22, -30, -5]], [600, [34, 10, 28, 116, 46, 124, 30, 8, -28, -36, 3]]],
  lumina: [[900, [-3, -6, 52, 138, 148, 166, 12, 4, -12, -10, -8]], [900, [4, 4, 60, 146, 152, 172, -8, -12, 14, 4, 6]]],
  furisat: [[700, [34, -16, 62, 142, 80, 150, 46, -22, -8, -40, -14]], [700, [28, -10, 74, 152, 64, 138, -4, -40, 48, -20, 2]], [700, [34, -18, 60, 140, 82, 152, 46, -22, -8, -40, 14]]],
  zboara: [[420, [4, -4, -132, -108, 132, 108, -6, -10, 6, 10, 0, 0]], [420, [0, 0, -58, -30, 58, 30, -8, -14, 8, 14, 0, 12]]],
  orbit: [[700, [-16, -8, 96, 196, 78, 168, 14, -4, -16, -26, 4]], [700, [-24, -4, 104, 204, 88, 176, 20, -2, -22, -34, -6]]],
  incoroneaza: [[900, [0, -4, -146, -206, 146, 206, -7, -2, 7, 2]], [700, [0, 6, -122, -222, 122, 222, -7, -2, 7, 2]], [900, [-4, -12, -44, 40, 44, -40, -14, -4, 14, 4]], [500, [-4, -14, -46, 42, 46, -42, -14, -4, 14, 4]]],
  cauta: [[800, [16, 4, 20, 34, 74, 206, 20, 4, -20, -24, 6]], [500, [2, 0, -10, 6, 40, 120, 10, 2, -10, -10]], [800, [-16, -4, -74, -206, -20, -34, 20, 24, -20, -4, -6]], [500, [2, 0, -10, 6, 40, 120, 10, 2, -10, -10]]],
  sapa: [[600, [40, 0, 40, 26, 58, 40, 34, -8, -22, -30]], [500, [14, -6, 62, 70, 84, 92, 24, -2, -18, -24]], [500, [-6, -10, 104, 140, 122, 156, 16, 0, -16, -18]]],
  doarme: [[1400, [8, 34, 36, 164, 26, 158, -8, -3, 8, 3]], [1200, [10, 38, 38, 166, 28, 160, -8, -3, 8, 3, 1]], [700, [-8, -14, -150, -166, 150, 166, -10, -3, 10, 3]], [500, [0, 0, -20, -10, 20, 10, -8, -3, 8, 3]]],
  paseste: [[700, [10, -6, -84, -98, 98, 84, 34, 4, -14, -22, -8]], [700, [-11, 6, -100, -84, 82, 100, -8, -16, 26, 10, 0]], [700, [9, -4, -82, -96, 100, 86, 32, 2, -16, -24, 8]]],
  sufla: [[700, [-14, -6, 78, 136, 70, 122, 16, 4, -16, -10]], [900, [12, 4, 86, 112, 78, 104, 22, 4, -18, -22]]],
  trist: [[1300, [20, 26, 34, 168, 44, 172, 84, -4, 74, 0]], [1300, [24, 34, 36, 170, 46, 174, 84, -4, 74, 0]], [900, [12, -6, 34, 130, 60, 96, 84, -4, 74, 0]]],
  mandru: [[700, [-9, -12, -46, 42, 74, 214, 22, 6, -14, -18, -12]], [700, [-9, -14, -46, 42, 80, 216, -10, -16, 22, 4, 0]], [700, [-9, -12, -46, 42, 74, 214, 22, 6, -14, -18, 12]]],
};
const COADA = {
  seinchina: [[900, [0, 0, -12, -8, 12, 8, -5, -2, 5, 2]], [500, [58, 24, 22, 12, 42, 26, -4, -2, 8, 2]], [1000, [66, 28, 20, 10, 40, 24, -4, -2, 8, 2]]],
  mananca: [[420, [8, 6, 34, 122, 22, 64, 6, 2, -6, -2]], [380, [2, -6, 34, 172, 22, 64, 6, 2, -6, -2]], [420, [8, 6, 34, 122, 22, 64, 6, 2, -6, -2]], [380, [2, -6, 30, 100, 26, 170, 6, 2, -6, -2]]],
  aduna: [[600, [58, -10, 20, 14, 34, 26, 40, -30, -8, -30, -14]], [500, [12, 0, 30, 110, 40, 120, 8, 2, -8, -2, -10]], [600, [58, -10, 20, 14, 34, 26, 40, -30, -8, -30, 10]], [500, [12, 0, 30, 110, 40, 120, 8, 2, -8, -2, 14]]],
  bate: [[230, [8, 0, 10, 30, 62, 136, 12, 2, -12, -10, 8]], [170, [11, 0, 10, 30, 80, 104, 12, 2, -12, -10, 9]], [230, [8, 0, 10, 30, 62, 136, 12, 2, -12, -10, 8]], [170, [11, 0, 10, 30, 80, 104, 12, 2, -12, -10, 9]], [1100, [18, 24, 8, 20, 30, 150, 10, 2, -10, -8, 8]]],
  striga: [[500, [-8, -12, 100, 196, -100, -196, 14, 4, -14, -4]], [700, [10, -4, 104, 190, -104, -190, 14, 4, -14, -4]]],
  creste: [[900, [34, 40, 40, 130, 30, 120, 78, -66, 66, -74, 0]], [900, [10, 10, -60, -20, 60, 20, 30, -20, -20, -30, 0]], [1300, [0, -14, -150, -176, 150, 176, -5, -2, 5, 2]]],
  stoarce: [[500, [20, 16, 52, 98, 60, 84, 10, 2, -10, -6]], [500, [26, 20, 36, 84, 74, 100, 10, 2, -10, -6]], [500, [20, 16, 60, 104, 48, 76, 10, 2, -10, -6]]],
  arunca: [[700, [-16, -6, 60, 40, -120, -176, -20, -28, 26, 6]], [180, [16, 4, -30, 0, 90, 100, 34, -4, -20, -34, 8]], [700, [28, 6, -20, 10, 62, 50, 36, -4, -22, -36, 12]]],
  canta: [[380, [8, 14, 60, 74, 70, 116, 80, 0, 72, 6]], [380, [8, 10, 72, 104, 58, 80, 80, 0, 72, 6]], [380, [12, 16, 56, 90, 78, 104, 80, 0, 72, 6]]],
  toarna: [[900, [4, 6, 70, 120, 84, 134, 6, 2, -6, -2]], [1300, [16, 18, 84, 66, 96, 74, 8, 2, -8, -4]]],
  asculta: [[1200, [14, 20, 6, 14, 40, 168, 10, 2, -8, -4, 4]], [900, [-14, -20, -40, -168, -6, -14, 8, 4, -10, -2, -4]]],
  scrie: [[300, [10, 18, 34, 86, 50, 100, 6, 2, -6, -2]], [300, [10, 18, 34, 86, 58, 84, 6, 2, -6, -2]], [300, [10, 18, 34, 86, 62, 104, 6, 2, -6, -2]], [300, [10, 18, 34, 86, 72, 88, 6, 2, -6, -2]]],
  danseaza: [[400, [10, 8, -130, -170, 100, 170, 44, -34, -4, -2, -8, 4]], [400, [0, 0, -100, -140, 100, 140, 4, 2, -4, -2, 0, 0]], [400, [-10, -8, -100, -170, 130, 170, 4, 2, -44, 34, 8, 4]], [400, [0, 0, -100, -140, 100, 140, 4, 2, -4, -2, 0, 0]]],
  inoata: [[480, [68, -36, 150, 164, 90, 40, -64, -84, -84, -104, -14, 16]], [480, [72, -36, 80, 40, 164, 156, -84, -104, -64, -84, -4, 16]]],
  framanta: [[450, [26, 12, 58, 84, 44, 70, 10, 0, -14, -10]], [450, [32, 14, 40, 66, 62, 90, 10, 0, -14, -10]]],
  cara: [[520, [32, -14, 150, 196, 140, 190, 34, -6, -12, -30, -14]], [520, [36, -14, 150, 196, 140, 190, -10, -28, 34, -6, 0]], [520, [32, -14, 150, 196, 140, 190, 34, -6, -12, -30, 14]]],
  ofera: [[900, [0, 0, 40, 130, 34, 124, 6, 2, -6, -2]], [1200, [16, 14, 78, 92, 70, 86, 12, 2, -10, -8, 6]]],
  imbratiseaza: [[800, [0, -4, -100, -86, 100, 86, 8, 2, -8, -2]], [1000, [6, 14, 48, 124, -48, -124, 6, 2, -6, -2]]],
  pescuieste: [[1300, [4, 4, 60, 86, 66, 92, 82, -2, 76, 4]], [260, [-20, -8, 96, 138, 100, 142, 82, -2, 76, 4]], [700, [-14, -10, 90, 130, 94, 134, 82, -2, 76, 4]]],
  trage: [[600, [6, -2, 86, 90, 78, 84, 28, 6, -16, -26, 8]], [500, [-26, -8, 44, 112, 36, 106, 36, 12, -24, -34, -8]]],
  alearga: [[230, [16, 0, -60, 20, 70, 150, 60, -20, -30, -74, 0, 4]], [230, [16, 0, 70, 150, -60, 20, -30, -74, 60, -20, 0, 4]]],
  imparte: [[600, [6, 4, 60, 100, -40, -20, 6, 2, -6, -2]], [600, [-6, -4, 40, 20, -60, -100, 6, 2, -6, -2]]],
  seamana: [[600, [4, 6, 50, 104, -40, -20, 22, 4, -14, -22, -12]], [350, [6, 0, 50, 104, 112, 98, 26, 2, -16, -24, -2]], [600, [2, 0, 50, 104, 64, 44, -12, -22, 24, 6, 10]]],
  impinge: [[800, [28, -10, 82, 94, 76, 90, 34, -10, -28, -40, -8]], [800, [36, -14, 86, 90, 80, 86, -6, -30, 40, 0, 6]]],
  rupe: [[700, [6, 14, 46, 96, -46, -96, 8, 2, -8, -2]], [200, [-8, -14, -96, -120, 96, 120, 14, 4, -14, -4]], [900, [-6, -16, -140, -160, 140, 160, 14, 4, -14, -4]]],
  numara: [[500, [-8, -22, 10, 10, 130, 146, 8, 2, -8, -2]], [250, [-8, -22, 10, 10, 140, 156, 8, 2, -8, -2]], [500, [-8, -22, 10, 10, 152, 160, 8, 2, -8, -2]], [250, [-8, -22, 10, 10, 162, 170, 8, 2, -8, -2]], [500, [-8, -24, 10, 10, 172, 178, 8, 2, -8, -2]]],
  rade: [[240, [-16, -16, 60, 150, -60, -150, 8, 0, -8, 0]], [240, [2, 4, 66, 158, -66, -158, 12, -6, -12, 6, 0, 2]]],
  inapoi: [[700, [8, 0, -16, 0, 26, 40, 26, 6, -16, -26, -10]], [500, [4, -4, 20, 30, -20, -10, -10, -20, 22, 6, 2]], [1500, [-8, -26, -40, -20, 30, 150, 14, 4, -12, -14, 4]]],
  leagana: [[800, [10, 16, 44, 96, 50, 106, 10, 2, -6, -4]], [800, [-8, 14, 34, 88, 42, 98, 4, 4, -12, -2]]],
  sare: [[420, [30, -10, -30, -60, -20, -50, 62, -56, 54, -62]], [320, [0, -6, -150, -168, 150, 168, 14, -10, -14, 10, 0, 26]], [320, [18, 0, 60, 80, 70, 90, 44, -44, 38, -48, 0, 0]]],
  cade: [[600, [0, 0, -20, -10, 20, 10, 24, 4, -14, -24, -16]], [260, [40, 14, 100, 120, 110, 130, -24, -60, 24, -14, -8]], [260, [78, 10, 120, 100, 130, 96, -40, -70, -56, -84, -6]], [1200, [84, -6, 124, 96, 134, 92, -72, -88, -80, -94, -8]]],
};
Object.assign(POZE, COADA);
const LIPSA = [0, 0, -12, -8, 12, 8, -6, -3, 6, 3, 0, 0];

function dinUnghiuri(z) {
  const [t, cap, l1, l2, r1, r2, a1, a2, b1, b2, dx, dy] = LIPSA.map((v, i) => (z[i] === undefined ? (i > 9 ? 0 : v) : z[i]));
  const u = Math.PI / 180, S = a => Math.sin(a * u), C = a => Math.cos(a * u);
  const pic = (p, q) => [PICIOR * (S(p) + S(q)), PICIOR * (C(p) + C(q))];
  const A = pic(a1, a2), B = pic(b1, b2);
  const sus = Math.max(A[1], B[1], 5);
  const sx = LAT / 2 + dx * 1.1, sy = PODEA - sus - dy * 0.8;
  const gx = sx + TRUP * S(t), gy = sy - TRUP * C(t), cx = gx + GAT * S(t + cap), cy = gy - GAT * C(t + cap);
  const m = (p, q) => [gx + BRAT * (S(p) + S(q)), gy + BRAT * (C(p) + C(q))];
  const L = m(l1, l2), R = m(r1, r2);
  const f = t * 0.02 + cap * 0.012 + (L[0] + R[0] - 2 * gx) * 0.02;
  return { x: [cx, gx, sx, L[0], R[0], sx + A[0], sx + B[0]].map(v => lim(v, 4, LAT - 4)), y: [cy, gy, sy, L[1], R[1], sy + A[1], sy + B[1]].map(v => Math.min(PODEA, v)), f: f < -0.35 ? -1 : 1 };
}
function filmDinMima(id, reguli) {
  const r = reguli || {};
  let chei = (POZE[id] || POZE.cauta).map(([ms, z]) => [ms, dinUnghiuri(z)]);
  if (r.poze) chei = Array.from({ length: r.poze }, (_, i) => [1500, chei[(i + (r.poze === 1 ? Math.min(1, chei.length - 1) : 0)) % chei.length][1]]);
  const drept = dreapta();
  for (const [, p] of chei) {
    if (r.doarMaini) for (const i of [CAP, GT, SOLD, PS, PD, MS, MD]) { const gx = p.x[GT], gy = p.y[GT]; if (i !== GT) { if (i === MS || i === MD) { p.x[i] += drept.x[GT] - gx; p.y[i] += drept.y[GT] - gy; } else { p.x[i] = drept.x[i]; p.y[i] = drept.y[i]; } } }
    if (r.doarMaini) { p.x[GT] = drept.x[GT]; p.y[GT] = drept.y[GT]; }
    if (r.faraMaini) for (const i of [MS, MD]) { p.x[i] = p.x[SOLD] - p.f * 7; p.y[i] = p.y[SOLD] - 7; }
    if (r.pluteste) for (let i = 0; i < 7; i++) p.y[i] = Math.max(6, p.y[i] - 24);
    if (r.vant) for (const i of [MS, MD]) p.x[i] = Math.min(LAT - 5, p.x[i] + 8);
  }
  const tot = chei.reduce((a, k) => a + k[0], 0);
  // fiecare cheie se ține puțin, apoi trece lin la următoarea
  return {
    durata: tot / 1000 / (r.ritm || 1),
    la(t) {
      let ms = ((t * 1000 * (r.ritm || 1)) % tot + tot) % tot;
      if (r.invers) ms = tot - ms;
      for (let i = 0; i < chei.length; i++) {
        if (ms < chei[i][0]) { const v = r.poze ? lim((ms / chei[i][0] - 0.75) * 4, 0, 1) : ms / chei[i][0], s = v * v * (3 - 2 * v); return intre(chei[i][1], chei[(i + 1) % chei.length][1], s); }
        ms -= chei[i][0];
      }
      return chei[0][1];
    },
  };
}
// mima din starea jocului: { clip } de la un om ori { mima } de la joc
function film(m, reguli) {
  const r = reguli || {};
  if (m && m.clip) return filmDinCadre(citeste(m.clip), { ritm: r.ritm || 1, invers: !!r.invers });
  return filmDinMima(m && m.mima, r);
}

// ——— desenul: o siluetă de carton, cu găuri prin care trece lumina ———
const cotul = (ax, ay, bx, by, l, semn) => { // încheietura dintre două bucăți egale
  const dx = bx - ax, dy = by - ay, d = Math.min(2 * l - 0.01, Math.hypot(dx, dy) || 0.01), h = Math.sqrt(l * l - d * d / 4), q = Math.hypot(dx, dy) || 1;
  return [(ax + bx) / 2 - dy / q * h * semn, (ay + by) / 2 + dx / q * h * semn];
};
class Desen {
  constructor() { this.cot = [0, 0]; this.gen = 1; this.coada = null; }

  // ctx e deja așezat pe scena de 160×140. o: { culoare, sfori, obiect, semn, doarPicioare, t }
  arata(ctx, p, o) {
    o = o || {};
    const { x, y } = p, cul = o.culoare || '#1b1422', f = p.f;
    const tx = (x[GT] - x[SOLD]) / TRUP, ty = (y[GT] - y[SOLD]) / TRUP; // pe unde e susul trupului
    const nx = -ty, ny = tx; // la dreapta trupului
    const um = [[x[GT] - nx * 5 - tx * 2, y[GT] - ny * 5 - ty * 2], [x[GT] + nx * 5 - tx * 2, y[GT] + ny * 5 - ty * 2]];
    const sl = [[x[SOLD] - nx * 3.6, y[SOLD] - ny * 3.6], [x[SOLD] + nx * 3.6, y[SOLD] + ny * 3.6]];
    // coatele: în jos și în afară; se întorc lin
    const coate = [0, 1].map(k => {
      const a = um[k], i = MS + k;
      const c1 = cotul(a[0], a[1], x[i], y[i], BRAT, 1), c2 = cotul(a[0], a[1], x[i], y[i], BRAT, -1);
      const nota = c => c[1] * 1 + ((c[0] - x[GT]) * nx + (c[1] - y[GT]) * ny) * (k ? 1 : -1) * 0.55;
      const tinta = nota(c1) + (this.cot[k] > 0 ? 3 : -3) > nota(c2) ? 1 : -1;
      if (!this.cot[k]) this.cot[k] = tinta;
      this.cot[k] += (tinta - this.cot[k]) * 0.25;
      return cotul(a[0], a[1], x[i], y[i], BRAT, this.cot[k]);
    });
    this.gen += ((f >= 0 ? 1 : -1) - this.gen) * 0.2;
    const genunchi = [0, 1].map(k => cotul(sl[k][0], sl[k][1], x[PS + k], y[PS + k], PICIOR, -this.gen));

    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.fillStyle = ctx.strokeStyle = cul;
    const bucata = (ax, ay, bx, by, r1, r2) => { // o bucată de carton, mai groasă la un capăt
      const u = Math.atan2(by - ay, bx - ax), d = Math.acos(lim((r1 - r2) / (Math.hypot(bx - ax, by - ay) || 1), -1, 1));
      ctx.beginPath();
      ctx.arc(ax, ay, r1, u + d, u - d + 2 * Math.PI);
      ctx.arc(bx, by, r2, u - d, u + d);
      ctx.closePath();
      ctx.fill();
    };
    const gaura = (gx, gy, r) => { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill(); ctx.restore(); };

    if (o.sfori && !o.doarPicioare) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (const [i, dx] of [[CAP, 0], [MS, -9], [MD, 9]]) { ctx.moveTo(x[i], y[i]); ctx.lineTo(x[GT] + (x[i] - x[GT]) * 0.55 + dx, -8); }
      ctx.stroke();
      ctx.restore();
    }

    const inFata = f >= 0 ? 1 : 0; // mâna și piciorul dinspre noi
    const picior = k => {
      const i = PS + k, g = genunchi[k];
      bucata(sl[k][0], sl[k][1], g[0], g[1], 5.4, 3.9);
      bucata(g[0], g[1], x[i], y[i] - 2.4, 3.9, 2.5);
      // pantof cu vârf lung, ca în Evul Mediu
      const ax = x[i] - g[0], ay = y[i] - g[1], lg = Math.hypot(ax, ay) || 1, sus = lim((PODEA - y[i]) / 14, 0, 1);
      const px = (1 - sus) * this.gen + sus * (ay / lg) * this.gen, py = -sus * (ax / lg) * this.gen;
      ctx.beginPath();
      ctx.moveTo(x[i] - px * 3.4, y[i] - py * 3.4 - 4.6);
      ctx.quadraticCurveTo(x[i] + px * 4, y[i] + py * 4 - 5, x[i] + px * 13, y[i] + py * 13 - 2.4);
      ctx.quadraticCurveTo(x[i] + px * 8, y[i] + py * 8 + 0.6, x[i] - px * 3.6, y[i] - py * 3.6 + 0.4);
      ctx.closePath();
      ctx.fill();
      gaura(g[0], g[1], 0.95);
    };
    const mana = k => {
      const i = MS + k, c = coate[k];
      bucata(um[k][0], um[k][1], c[0], c[1], 4.3, 3.5);
      // mânecă largă, apoi mâna
      const dx = x[i] - c[0], dy = y[i] - c[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      ctx.beginPath();
      ctx.moveTo(c[0] - uy * 3.4, c[1] + ux * 3.4);
      ctx.lineTo(c[0] + ux * d * 0.72 - uy * 4.9, c[1] + uy * d * 0.72 + ux * 4.9);
      ctx.lineTo(c[0] + ux * d * 0.72 + uy * 4.9, c[1] + uy * d * 0.72 - ux * 4.9);
      ctx.lineTo(c[0] + uy * 3.4, c[1] - ux * 3.4);
      ctx.closePath();
      ctx.fill();
      bucata(c[0], c[1], x[i], y[i], 3.2, 2);
      ctx.beginPath();
      ctx.ellipse(x[i] + ux * 1.6, y[i] + uy * 1.6, 4.1, 3.1, Math.atan2(uy, ux), 0, 7);
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      const sp = this.gen * (k ? 1 : 1);
      ctx.moveTo(x[i] + ux * 0.5, y[i] + uy * 0.5);
      ctx.lineTo(x[i] + ux * 3.4 + uy * 4 * sp, y[i] + uy * 3.4 - ux * 4 * sp);
      ctx.stroke();
      gaura(c[0], c[1], 0.95);
      if (o.obiect && k === (this.gen > 0 ? 1 : 0)) this.obiect(ctx, o.obiect, x[i] + ux * 2, y[i] + uy * 2, ux, uy);
    };

    if (!o.doarPicioare) mana(1 - inFata);
    picior(1 - inFata);
    picior(inFata);
    if (!o.doarPicioare) {
      // haina: umerii, talia și poala, care se duce după picioare
      const pol = (k, s) => { const g = genunchi[k]; return [sl[k][0] + (g[0] - sl[k][0]) * 0.62 + nx * s * 4.4, sl[k][1] + (g[1] - sl[k][1]) * 0.62 + ny * s * 4.4]; };
      const A = pol(0, -1), B = pol(1, 1);
      ctx.beginPath();
      ctx.moveTo(um[0][0] - nx * 2.4 + tx * 2.6, um[0][1] - ny * 2.4 + ty * 2.6);
      ctx.lineTo(um[1][0] + nx * 2.4 + tx * 2.6, um[1][1] + ny * 2.4 + ty * 2.6);
      ctx.quadraticCurveTo(x[SOLD] + nx * 5.6 + tx * 14, y[SOLD] + ny * 5.6 + ty * 14, x[SOLD] + nx * 5.8 + tx * 5, y[SOLD] + ny * 5.8 + ty * 5);
      ctx.lineTo(B[0], B[1]);
      ctx.quadraticCurveTo((A[0] + B[0]) / 2 - tx * 2.4, (A[1] + B[1]) / 2 - ty * 2.4, A[0], A[1]);
      ctx.lineTo(x[SOLD] - nx * 5.8 + tx * 5, y[SOLD] - ny * 5.8 + ty * 5);
      ctx.quadraticCurveTo(x[SOLD] - nx * 5.6 + tx * 14, y[SOLD] - ny * 5.6 + ty * 14, um[0][0] - nx * 2.4 + tx * 2.6, um[0][1] - ny * 2.4 + ty * 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      // cureaua și o floare de lumină pe piept
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x[SOLD] - nx * 5 + tx * 5.4, y[SOLD] - ny * 5 + ty * 5.4);
      ctx.lineTo(x[SOLD] + nx * 5 + tx * 5.4, y[SOLD] + ny * 5 + ty * 5.4);
      ctx.stroke();
      const px = x[GT] - tx * 10, py = y[GT] - ty * 10;
      for (const [a, b] of [[1.9, 0], [-1.9, 0], [0, 1.9], [0, -1.9]]) { ctx.beginPath(); ctx.arc(px + nx * a + tx * b, py + ny * a + ty * b, 1.35, 0, 7); ctx.fill(); }
      ctx.restore();
      this.capul(ctx, p, o);
      mana(inFata);
    }
    ctx.restore();
  }

  capul(ctx, p, o) {
    const { x, y } = p, g = this.gen, hx = x[CAP], hy = y[CAP];
    const a = Math.atan2(x[CAP] - x[GT], -(y[CAP] - y[GT])); // cât e aplecat
    const tinta = [hx - g * 15, hy + 9]; // moțul glugii rămâne puțin în urmă
    if (!this.coada || Math.hypot(this.coada[0] - hx, this.coada[1] - hy) > 60) this.coada = tinta;
    this.coada = [this.coada[0] + (tinta[0] - this.coada[0]) * 0.16, this.coada[1] + (tinta[1] - this.coada[1]) * 0.16];
    ctx.lineWidth = 5.4;
    ctx.beginPath(); ctx.moveTo(x[GT], y[GT]); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(a);
    ctx.scale(Math.abs(g) < 0.25 ? 0.25 * Math.sign(g || 1) : g, 1);
    ctx.beginPath(); // profilul: fruntea, nasul, bărbia, apoi gluga
    ctx.moveTo(1.5, -9.4);
    ctx.quadraticCurveTo(7.2, -8.4, 7.6, -3);
    ctx.lineTo(11, 0.8);
    ctx.quadraticCurveTo(9.4, 2, 7.8, 1.8);
    ctx.quadraticCurveTo(8.4, 3.4, 7, 4.2);
    ctx.quadraticCurveTo(8, 8.4, 3.4, 8.6);
    ctx.quadraticCurveTo(-4, 11, -8.4, 5.4);
    ctx.quadraticCurveTo(-11.6, -1, -7.6, -6.6);
    ctx.quadraticCurveTo(-4, -10.6, 1.5, -9.4);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(4.2, -1.6, 1.15, 0, 7); ctx.fill(); // ochiul
    ctx.lineWidth = 0.8; // marginea glugii
    ctx.beginPath(); ctx.moveTo(1.6, -9.2); ctx.quadraticCurveTo(-1.4, -1, 1.2, 8.6); ctx.stroke();
    ctx.restore();
    // moțul glugii
    const bx = hx - g * 6.5 * Math.cos(a) , by = hy - 6 - g * 6.5 * Math.sin(a);
    ctx.beginPath();
    ctx.moveTo(bx + g * 3, by - 3);
    ctx.quadraticCurveTo(bx - g * 8, by - 3, this.coada[0], this.coada[1]);
    ctx.quadraticCurveTo(bx - g * 5, by + 3, bx, by + 7);
    ctx.closePath();
    ctx.fill();
    if (o.obiect === 'coroana') {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-15, -5); ctx.lineTo(-18, -25); ctx.lineTo(-9, -14); ctx.lineTo(0, -29); ctx.lineTo(9, -14); ctx.lineTo(18, -25); ctx.lineTo(15, -5);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      for (const [cx, cy, r] of [[0, -14, 2.2], [-9.5, -10.5, 1.4], [9.5, -10.5, 1.4]]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  }

  obiect(ctx, ce, x, y, ux, uy) {
    ctx.save();
    ctx.translate(x, y);
    if (ce === 'umbrela') {
      ctx.rotate(this.gen * 0.12);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -30); ctx.stroke();
      ctx.beginPath(); ctx.arc(-2.2, 7, 2.2, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -26);
      ctx.quadraticCurveTo(-18, -46, 0, -47); ctx.quadraticCurveTo(18, -46, 22, -26);
      ctx.quadraticCurveTo(18.500, -30, 14.700, -26); ctx.quadraticCurveTo(11, -30, 7.300, -26); ctx.quadraticCurveTo(3.700, -30, 0, -26);
      ctx.quadraticCurveTo(-3.700, -30, -7.300, -26); ctx.quadraticCurveTo(-11, -30, -14.700, -26); ctx.quadraticCurveTo(-18.500, -30, -22, -26);
      ctx.fill();
    } else if (ce === 'peste') {
      ctx.rotate(Math.atan2(uy, ux));
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -10, 25, -1); ctx.lineTo(33, -8); ctx.lineTo(31, 0); ctx.lineTo(33, 8); ctx.lineTo(25, 1); ctx.quadraticCurveTo(12, 10, 0, 0);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(5.500, -1.400, 1.200, 0, 7); ctx.fill();
      ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(8, 0, 4, -1, 1); ctx.stroke(); ctx.beginPath(); ctx.arc(14, 0, 4, -1, 1); ctx.stroke();
    }
    ctx.restore();
  }
}

const api = { Marioneta, Desen, film, scrie, citeste, dreapta, intre, POZE, LAT, INALT, PODEA, CADRE };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).marioneta = api;
})();
