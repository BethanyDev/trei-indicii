'use strict';
// Sunetele ecranului mare, făcute pe loc, fără fișiere: clopote, bătăi, fanfare, o lăută care cântă singură
// și cele 15 sunete de scenă pe care le pun jucătorii de pe telefon.
const SUNET = (() => {
  let c = null, iesire = null, spre = null, lauta = null; // spre: unde pleacă sunetul de acum
  let mut = tine.ia('trei-fara-sunet') === true;
  function ac() {
    if (!c) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { c = new C(); } catch (e) { return null; }
      iesire = c.createGain();
      iesire.gain.value = mut ? 0 : 1;
      spre = iesire;
      // un ecou scurt, ca într-o sală de piatră
      const ecou = c.createConvolver(), lung = Math.round(c.sampleRate * 2.2), b = c.createBuffer(2, lung, c.sampleRate);
      for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < lung; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lung, 3.2); }
      ecou.buffer = b;
      const ud = c.createGain();
      ud.gain.value = 0.22;
      const lim = c.createDynamicsCompressor();
      iesire.connect(lim);
      iesire.connect(ecou);
      ecou.connect(ud);
      ud.connect(lim);
      lim.connect(c.destination);
    }
    if (c.state === 'suspended') c.resume();
    return c;
  }
  const merge = () => !!c && c.state === 'running';

  function ton(fr, start, durata, tip, volum, atac) {
    if (!merge()) return;
    const t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
    o.type = tip || 'sine';
    o.frequency.value = fr;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volum, t + (atac || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    o.connect(g);
    g.connect(spre);
    o.start(t);
    o.stop(t + durata + 0.05);
  }
  function zgomot(start, durata, volum, fr, atac, q) {
    if (!merge()) return;
    const t = c.currentTime + start, b = c.createBuffer(1, Math.ceil(c.sampleRate * durata), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b;
    f.type = 'bandpass';
    f.frequency.value = fr;
    f.Q.value = q || 0.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volum, t + (atac || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    s.connect(f);
    f.connect(g);
    g.connect(spre);
    s.start(t);
  }
  const clopot = (fr, start, volum) => [[0.5, 0.25, 3.4], [1, 1, 3], [1.19, 0.5, 2.2], [1.56, 0.32, 1.7], [2, 0.42, 1.5], [2.76, 0.18, 0.9], [4.1, 0.08, 0.5]].forEach(([k, v, d]) => ton(fr * k, start, d, 'sine', volum * v));

  // ——— sunetele de scenă ———
  // un ton care alunecă: puncte = [[secunda, frecvența], …]; prin: filtru care taie de la o frecvență în sus
  function drum(puncte, start, durata, tip, volum, atac, prin, tremur) {
    if (!merge()) return;
    const t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
    o.type = tip;
    puncte.forEach(([s, f], i) => (i ? o.frequency.exponentialRampToValueAtTime(f, t + s) : o.frequency.setValueAtTime(f, t + s)));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volum, t + (atac || 0.02));
    g.gain.setValueAtTime(volum, t + Math.max((atac || 0.02) + 0.01, durata * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    let u = o;
    if (tremur) { // un mormăit: sunetul tremură de câteva zeci de ori pe secundă
      const a = c.createGain(), m = c.createOscillator(), d = c.createGain();
      a.gain.value = 0.55; m.frequency.value = tremur; d.gain.value = 0.45;
      m.connect(d); d.connect(a.gain); m.start(t); m.stop(t + durata + 0.05);
      u.connect(a); u = a;
    }
    if (prin) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = prin; f.Q.value = 1.4; u.connect(f); u = f; }
    u.connect(g);
    g.connect(spre);
    o.start(t);
    o.stop(t + durata + 0.05);
  }
  function suflu(puncte, start, durata, volum, atac, q) { // zgomot al cărui ton alunecă: vânt, valuri, sforăit
    if (!merge()) return;
    const t = c.currentTime + start, b = c.createBuffer(1, Math.ceil(c.sampleRate * durata), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b;
    f.type = 'bandpass';
    f.Q.value = q || 1;
    puncte.forEach(([k, fr], i) => (i ? f.frequency.exponentialRampToValueAtTime(fr, t + k) : f.frequency.setValueAtTime(fr, t + k)));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volum, t + atac);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    s.connect(f);
    f.connect(g);
    g.connect(spre);
    s.start(t);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  const PE_SCENA = {
    apa() { for (const [s, v] of [[0, 1.5], [0.95, 1.15]]) { suflu([[0, 260], [0.7, 900], [1.7, 300]], s, 1.8, v, 0.55, 0.7); suflu([[0, 1500], [0.8, 3600], [1.6, 1200]], s + 0.25, 1.4, v * 0.35, 0.5, 0.8); } },
    vant() { suflu([[0, 320], [0.8, 980], [1.5, 520], [2.5, 260]], 0, 2.6, 2.6, 0.7, 5); suflu([[0, 620], [1, 1700], [2.2, 500]], 0.2, 2.2, 1.1, 0.8, 9); },
    tunet() { zgomot(0, 0.22, 1.5, 2400, 0.004, 0.6); suflu([[0, 160], [0.5, 90], [2.6, 50]], 0.05, 2.7, 5.5, 0.03, 0.8); suflu([[0, 90], [1.4, 60]], 0.55, 1.9, 4, 0.2, 0.9); drum([[0, 64], [1.6, 34]], 0.04, 1.7, 'sine', 0.55, 0.02); },
    foc() { suflu([[0, 240], [1.6, 340]], 0, 1.9, 1.1, 0.25, 0.6); for (let i = 0; i < 26; i++) zgomot(R(0, 1.7), R(0.012, 0.04), R(0.5, 1.5), R(1400, 4200), 0.002, 2.5); },
    pasari() { for (let i = 0; i < 7; i++) { const s = i * 0.23 + R(0, 0.08), f = R(2300, 3300); drum([[0, f], [0.05, f * 1.35], [0.12, f * 0.92]], s, 0.15, 'sine', 0.2, 0.012); if (i % 2) drum([[0, f * 1.2], [0.06, f * 0.95]], s + 0.13, 0.09, 'sine', 0.14, 0.01); } },
    raget() { drum([[0, 96], [0.35, 210], [0.8, 170], [1.7, 62]], 0, 1.75, 'sawtooth', 0.6, 0.12, 900, 27); drum([[0, 64], [0.35, 140], [1.7, 46]], 0, 1.75, 'square', 0.3, 0.12, 500, 19); suflu([[0, 340], [0.5, 700], [1.6, 220]], 0.05, 1.6, 1.1, 0.2, 0.8); },
    pasi() { for (let i = 0; i < 4; i++) { zgomot(i * 0.4, 0.1, 1.9, 190, 0.004, 1.1); drum([[0, 120], [0.09, 55]], i * 0.4, 0.12, 'sine', 0.5, 0.005); zgomot(i * 0.4 + 0.07, 0.07, 0.35, 1700, 0.01, 1); } },
    galop() { for (let i = 0; i < 4; i++) [0, 0.11, 0.22].forEach((d, k) => { const f = [780, 640, 900][k]; ton(f, i * 0.42 + d, 0.07, 'triangle', 0.34, 0.002); zgomot(i * 0.42 + d, 0.05, 1, f * 1.4, 0.002, 3); }); },
    ciocan() { for (let i = 0; i < 3; i++) { [1, 2.76, 5.4].forEach((k, j) => ton(430 * k, i * 0.42, 0.5 / (j + 1), 'triangle', 0.3 / (j + 1), 0.002)); zgomot(i * 0.42, 0.05, 1.5, 2600, 0.002, 1); } },
    toba() { [0, 0.28, 0.42, 0.56, 0.84, 1.12].forEach((s, i) => { drum([[0, i % 3 ? 120 : 92], [0.14, i % 3 ? 74 : 48]], s, 0.32, 'sine', 0.85, 0.004); zgomot(s, 0.05, 0.7, 900, 0.002, 0.8); }); },
    trambita() { [[392, 0, 0.16], [392, 0.19, 0.12], [523, 0.34, 0.2], [659, 0.56, 0.9]].forEach(([f, s, d]) => { drum([[0, f * 0.96], [0.04, f]], s, d + 0.12, 'sawtooth', 0.24, 0.025, 2600); drum([[0, f * 0.5], [0.04, f / 2]], s, d + 0.12, 'sawtooth', 0.12, 0.025, 1500); }); },
    clopot() { clopot(165, 0, 0.5); clopot(165, 0.95, 0.42); },
    minune() { [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093].forEach((f, i) => { ton(f, i * 0.07, 1.3, 'triangle', 0.13, 0.004); ton(f * 2, i * 0.07 + 0.02, 0.7, 'sine', 0.05, 0.004); }); },
    bani() { for (let i = 0; i < 11; i++) { const s = i * 0.085 + R(0, 0.05), f = R(2900, 5200); ton(f, s, R(0.12, 0.35), 'triangle', 0.2, 0.002); ton(f * 1.51, s, 0.1, 'sine', 0.1, 0.002); } },
    sforait() { suflu([[0, 170], [0.5, 260], [1, 200]], 0, 1.05, 4.6, 0.35, 2.4); drum([[0, 74], [0.5, 92], [1, 70]], 0, 1.05, 'sawtooth', 0.4, 0.3, 420, 24); drum([[0, 1150], [0.5, 760], [0.8, 700]], 1.15, 0.85, 'sine', 0.13, 0.2); suflu([[0, 1300], [0.8, 700]], 1.15, 0.85, 0.5, 0.2, 3); },
  };

  // Unele sunete sunt mai slabe din fire; așa se aud toate cam la fel de tare (măsurate, nu ghicite).
  const TARIE = { apa: 1, vant: 1.5, tunet: 0.75, foc: 1.9, pasari: 0.9, raget: 0.8, pasi: 1.1, galop: 3.2, ciocan: 2.4, toba: 0.45, trambita: 0.95, clopot: 0.85, minune: 1.3, bani: 1.8, sforait: 1.1 };
  function peScena(id) {
    if (!PE_SCENA[id] || !merge()) return;
    const g = c.createGain();
    g.gain.value = TARIE[id] || 1;
    g.connect(iesire);
    spre = g;
    try { PE_SCENA[id](); } finally { spre = iesire; }
  }

  // ——— lăuta: coarde ciupite (Karplus–Strong), pe o scară veche (dorian), cu un ison dedesubt ———
  const SCARA = [146.83, 164.81, 174.61, 196, 220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440];
  const coarde = [];
  function coarda(i) {
    if (coarde[i]) return coarde[i];
    const sr = c.sampleRate, n = Math.round(sr / SCARA[i]), lung = Math.round(sr * 2.4), b = c.createBuffer(1, lung, sr), d = b.getChannelData(0), r = new Float32Array(n);
    for (let k = 0; k < n; k++) r[k] = Math.random() * 2 - 1;
    for (let tr = 0; tr < 2; tr++) for (let k = 1; k < n; k++) r[k] = (r[k] + r[k - 1]) / 2;
    for (let k = 0, j = 0; k < lung; k++) { d[k] = r[j]; const u = (j + 1) % n; r[j] = (r[j] + r[u]) * 0.4985; j = u; }
    return (coarde[i] = b);
  }
  function ciupeste(i, start, volum) {
    const s = c.createBufferSource(), g = c.createGain();
    s.buffer = coarda(i);
    g.gain.value = volum;
    s.connect(g);
    g.connect(lauta.v);
    s.start(c.currentTime + start);
  }
  const RITMURI = [[1, 0, 1, 1, 0, 1], [1, 0, 0, 1, 0, 1], [1, 1, 1, 1, 0, 0], [1, 0, 1, 1, 1, 1], [1, 0, 0, 1, 0, 0]];
  function masura() {
    if (!lauta || !merge()) return;
    const pas = 0.235, r = RITMURI[Math.floor(Math.random() * RITMURI.length)];
    lauta.n = (lauta.n + 1) % 8;
    ciupeste(lauta.n % 4 === 3 ? 3 : 0, 0, 0.5);
    if (lauta.n % 2) ciupeste(4, pas * 3, 0.28);
    r.forEach((da, i) => {
      if (!da) return;
      lauta.nota += Math.floor(Math.random() * 5) - 2;
      if (lauta.n === 7 && i === 3) lauta.nota = 7; // fraza se odihnește pe nota de bază
      lauta.nota = Math.max(4, Math.min(11, lauta.nota));
      ciupeste(lauta.nota, i * pas + Math.random() * 0.012, i % 3 ? 0.26 : 0.4);
    });
    lauta.timer = setTimeout(masura, pas * 6 * 1000);
  }
  function muzica(volum) {
    if (!ac()) return;
    if (!volum) {
      if (!lauta) return;
      const l = lauta;
      lauta = null;
      clearTimeout(l.timer);
      l.v.gain.setTargetAtTime(0, c.currentTime, 0.35);
      setTimeout(() => { l.ison.forEach(o => o.stop()); l.v.disconnect(); }, 1800);
      return;
    }
    if (!merge()) return;
    if (!lauta) {
      const v = c.createGain();
      v.gain.value = 0;
      v.connect(iesire);
      const ison = [73.42, 110].map((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = i ? 0.05 : 0.09; o.connect(g); g.connect(v); o.start(); return o; });
      lauta = { v, ison, n: -1, nota: 7, timer: null };
      masura();
    }
    lauta.v.gain.setTargetAtTime(volum, c.currentTime, 0.8);
  }

  return {
    ac, merge, muzica,
    get mut() { return mut; },
    comuta() {
      mut = !mut;
      tine.pune('trei-fara-sunet', mut || null);
      if (iesire) iesire.gain.setTargetAtTime(mut ? 0 : 1, c.currentTime, 0.05);
      return mut;
    },
    scena: peScena,
    minunea() { peScena('minune'); },
    harpa() { [440, 587, 880].forEach((f, i) => ton(f, i * 0.05, 0.8, 'triangle', 0.17, 0.004)); }, // cineva salută din tabără
    numara(n) { drum([[0, n ? 150 : 210], [0.16, n ? 70 : 88]], 0, 0.45, 'sine', 0.7, 0.004); zgomot(0, 0.06, 0.6, 1100, 0.002, 0.9); }, // 3, 2, 1
    gong() { clopot(98, 0, 0.42); zgomot(0, 0.5, 0.06, 300, 0.01); }, // se aprinde lumina
    clopotel() { clopot(587, 0, 0.09); }, // trece o fază
    cuvant() { ton(196, 0, 1.4, 'triangle', 0.1, 0.05); ton(293.66, 0.05, 1.4, 'triangle', 0.08, 0.05); ton(392, 0.1, 1.6, 'triangle', 0.07, 0.05); },
    lampa() { ton(880, 0, 0.5, 'sine', 0.15); ton(1318, 0.05, 0.6, 'sine', 0.1); }, // cineva și-a terminat treaba
    vot() { ton(R(500, 640), 0, 0.11, 'triangle', 0.26, 0.003); zgomot(0, 0.05, 0.9, 1900, 0.002, 1.5); }, // o piesă pusă pe masă
    tic() { ton(1180, 0, 0.09, 'triangle', 0.3, 0.002); zgomot(0, 0.03, 1.1, 3000, 0.002, 1.5); },
    momeala() { ton(233, 0, 0.35, 'triangle', 0.3); ton(174, 0.14, 0.6, 'triangle', 0.32); zgomot(0, 0.12, 0.5, 700); },
    toba(n) { for (let i = 0; i < (n || 8); i++) { ton(82, i * 0.13, 0.12, 'sine', 0.1 + i * 0.025); zgomot(i * 0.13, 0.06, 0.05 + i * 0.012, 260); } },
    adevarata() { clopot(294, 0, 0.2); [[293.66, 0], [369.99, 0.1], [440, 0.2], [587.33, 0.32]].forEach(([f, t]) => { ton(f, t, 1.1, 'sawtooth', 0.045, 0.03); ton(f / 2, t, 1.1, 'triangle', 0.07, 0.03); }); },
    punct(i) { ton([523, 587, 659, 784, 880, 988, 1046][Math.min(6, i || 0)], 0, 0.45, 'triangle', 0.24); },
    fanfara() {
      [[293.66, 0, 0.3], [293.66, 0.18, 0.2], [293.66, 0.34, 0.2], [440, 0.5, 0.7], [392, 1.05, 0.28], [440, 1.3, 0.28], [587.33, 1.55, 1.6]].forEach(([f, t, d]) => {
        ton(f, t, d + 0.25, 'sawtooth', 0.055, 0.03); ton(f * 1.5, t, d + 0.2, 'sawtooth', 0.025, 0.03); ton(f / 2, t, d + 0.3, 'triangle', 0.09, 0.02);
      });
      clopot(147, 1.55, 0.3);
    },
    aplauze(n) { const k = Math.min(1, 0.25 + n / 14); for (let i = 0; i < 5 + n * 3; i++) zgomot(Math.random() * (0.5 + k * 0.7), 0.06, 0.6 + 0.7 * k, 1100 + Math.random() * 1200, 0.003, 1.2); },
  };
})();
