'use strict';
// Fereastra luminată: un vitraliu în culoarea indiciului, iar în lumina lui joacă marionetele.
// O folosesc și ecranul mare (scena), și telefonul (locul unde se trage de marionetă).
const VITRALIU = (() => {
  const M = TREI.marioneta;
  const PLUMB = '#0d0a11';
  const dinHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const amestec = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, o) => 'rgba(' + c.map(v => Math.round(v)).join(',') + ',' + (o === undefined ? 1 : o) + ')';
  const lin = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const ALB = [255, 250, 240], NOAPTE = [20, 15, 26], STINS = [23, 18, 28];

  // Marginea unui arc gotic, din bucăți: fiecare e o latură de sticlă din ramă.
  function contur(f, ins) {
    const bz = (t, a, b, c, d) => (1 - t) * (1 - t) * (1 - t) * a + 3 * (1 - t) * (1 - t) * t * b + 3 * (1 - t) * t * t * c + t * t * t * d;
    const x0 = f.marg + ins, d = f.sus - f.varf, st = [];
    for (let i = 0; i < 3; i++) { const y = k => f.h + 4 - (f.h + 4 - f.sus) * k / 3; st.push([[x0, y(i)], [x0, y(i + 1)]]); }
    for (let i = 0; i < 6; i++) {
      const s = [];
      for (let j = 0; j <= 5; j++) {
        const t = (i + j / 5) / 6;
        s.push([bz(t, x0, x0, f.w * 0.156 + ins * 0.7, f.w / 2), bz(t, f.sus, f.sus - d * 0.525 + ins * 0.9, f.varf + d * 0.275 + ins, f.varf + ins)]);
      }
      st.push(s);
    }
    return st.concat(st.slice().reverse().map(s => s.slice().reverse().map(p => [f.w - p[0], p[1]])));
  }
  const drum = (x, a) => { x.beginPath(); a.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };

  class Fereastra {
    // forma: { w, h, sus, varf, marg, rama }: cât e de mare, unde începe arcul, unde e vârful, cât e rama de groasă
    constructor(canvas, forma) {
      this.canvas = canvas;
      this.f = Object.assign({ w: 320, h: 180, sus: 88, varf: 8, marg: 7, rama: 13 }, forma);
      canvas.width = this.f.w * 2; // de la început cu proporția bună, ca pagina să nu sară
      canvas.height = this.f.h * 2;
      this.x = canvas.getContext('2d');
      this.umbra = document.createElement('canvas');
      this.fix = document.createElement('canvas');
      this.cheieFix = '';
      this.afara = contur(this.f, 0);
      this.inauntru = contur(this.f, this.f.rama);
      this.interior = [].concat(...this.inauntru);
      this.c = [[245, 200, 66], [245, 200, 66]];
      this.tinta = this.c.map(c => c.slice());
      this.aprins = 1;
      this.aprinsSpre = 1;
      this.actori = [];
      this.ultim = 0;
      this.masurat = -1e9;
    }

    // Culoarea luminii: una ori două. `pe loc` = fără trecere lină.
    lumina(culori, peLoc) {
      const l = (Array.isArray(culori) ? culori : [culori]).map(dinHex);
      this.tinta = [l[0], l[1] || l[0]];
      if (peLoc) this.c = this.tinta.map(c => c.slice());
    }
    stinge(peLoc) { this.aprinsSpre = 0; if (peLoc) this.aprins = 0; }
    aprinde(peLoc) { this.aprinsSpre = 1; if (peLoc) this.aprins = 1; }

    // Marionetele din starea jocului: mime = [{ clip | mima | viu }], toana = regula rundei.
    joaca(mime, toana, asezare) {
      const o = Object.assign({ x: 222, jos: 172, scala: 1.04, lat: 150, t0: performance.now(), intra: true }, asezare);
      const l = [];
      for (const m of mime || []) {
        if (!m || m.viu) continue;
        const film = M.film(m, toana);
        const fel = m.mima && l.filter(a => a.mima === m.mima).length % 2 === 1;
        l.push({ film, mima: m.mima, oglinda: fel }); // două marionete cu aceeași mimă joacă în oglindă
        if (toana && toana.oglinda) l.push({ film, oglinda: true });
      }
      const n = l.length;
      let s = o.scala * [1, 1, 0.92, 0.8, 0.7, 0.62][Math.min(5, n)];
      const pas = Math.min(78 * s, o.lat / Math.max(1, n));
      // cine sare sus de tot trebuie să încapă sub arc: se micșorează cu toții cât e nevoie
      l.forEach((a, i) => {
        const X = o.x + (i - (n - 1) / 2) * pas;
        let sus = 60;
        for (let t = 0; t < Math.min(12, a.film.durata); t += 0.1) sus = Math.min(sus, a.film.la(t).y[0] - 12);
        s = Math.min(s, (o.jos - Math.max(this.arc(X - 9), this.arc(X + 9)) - 2) / (M.PODEA - sus));
      });
      this.actori = l.map((a, i) => ({
        poza: t => a.film.la(Math.max(0, (t - o.t0) / 1000)), oglinda: a.oglinda, desen: new M.Desen(), x: o.x + (i - (n - 1) / 2) * pas, jos: o.jos, s,
        t0: o.intra ? o.t0 + i * 140 : -1e9, obiect: toana && toana.obiect, doarPicioare: toana && toana.doarPicioare, rasturnat: toana && toana.rasturnat,
      }));
    }

    // Cât de jos vine arcul deasupra locului X.
    arc(X) {
      const l = this.interior;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i];
        if (a[0] < b[0] && a[0] <= X && X <= b[0]) return a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0]);
      }
      return this.f.sus;
    }

    masoara(t) {
      if (t - this.masurat < 400) return this.canvas.width > 0;
      this.masurat = t;
      const lat = this.canvas.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(lat * dpr), hh = Math.round(w * this.f.h / this.f.w);
      if (!w) return false;
      if (this.canvas.width !== w || this.canvas.height !== hh) {
        this.canvas.width = this.umbra.width = this.fix.width = w;
        this.canvas.height = this.umbra.height = this.fix.height = hh;
        this.cheieFix = '';
      }
      return true;
    }

    // Rama de sticlă și plumbul: se desenează din nou doar când se schimbă lumina.
    rama() {
      const cheie = this.c.map(c => css(c)).join() + this.aprins.toFixed(2);
      if (cheie === this.cheieFix) return;
      this.cheieFix = cheie;
      const x = this.fix.getContext('2d'), k = this.fix.width / this.f.w, f = this.f;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, this.fix.width, this.fix.height);
      x.setTransform(k, 0, 0, k, 0, 0);
      x.lineJoin = 'round';
      x.strokeStyle = PLUMB;
      const nuante = [1, 0.74, 0.9, 0.62, 1, 0.82, 0.7], gros = f.w > 250 ? 2 : f.w / 110;
      // rețeaua fină de plumb din geamul mare
      x.save();
      drum(x, this.interior);
      x.clip();
      x.globalAlpha = 0.1;
      x.lineWidth = gros * 0.45;
      x.beginPath();
      const pas = f.w / 9;
      for (let i = -12; i < 24; i++) { x.moveTo(i * pas, 0); x.lineTo(i * pas + f.h * 0.62, f.h); x.moveTo(i * pas, 0); x.lineTo(i * pas - f.h * 0.62, f.h); }
      x.stroke();
      x.restore();
      x.lineWidth = gros;
      this.afara.forEach((s, i) => {
        const c = this.c[i % 2], n = amestec(i % 2 ? ALB : NOAPTE, c, nuante[i % 7]);
        x.fillStyle = css(amestec(STINS, n, 0.22 + 0.78 * this.aprins));
        drum(x, s.concat(this.inauntru[i].slice().reverse()));
        x.fill();
        x.stroke();
      });
      drum(x, this.interior);
      x.stroke();
    }

    cadru(t) {
      if (!this.masoara(t)) return;
      const dt = Math.min(100, t - this.ultim), x = this.x, f = this.f, k = this.canvas.width / f.w;
      this.ultim = t;
      const v = 1 - Math.exp(-dt / 260);
      for (let i = 0; i < 2; i++) this.c[i] = this.c[i].map((a, j) => (Math.abs(this.tinta[i][j] - a) < 0.6 ? this.tinta[i][j] : a + (this.tinta[i][j] - a) * v));
      this.aprins += (this.aprinsSpre - this.aprins) * (1 - Math.exp(-dt / 330));
      if (Math.abs(this.aprinsSpre - this.aprins) < 0.004) this.aprins = this.aprinsSpre;

      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, this.canvas.width, this.canvas.height);
      x.setTransform(k, 0, 0, k, 0, 0);
      // lumina dinăuntru, care tremură puțin, ca de la lumânări
      const palpaie = 1 + 0.018 * Math.sin(t / 310) + 0.012 * Math.sin(t / 97);
      const [a, b] = this.c, inch = 0.62, d = x.createRadialGradient(f.w * 0.64, f.h * 0.62, 0, f.w * 0.64, f.h * 0.62, f.w * 0.62 * palpaie);
      const st = (c, m) => css(amestec(STINS, amestec(ALB, c, m), 0.05 + 0.95 * this.aprins));
      const albastrui = (a[0] + a[1] + a[2]) / 3 < 90 ? 0.42 : inch; // „negru” rămâne o lumină stinsă, nu un întuneric
      d.addColorStop(0, st(b, 0.12));
      d.addColorStop(1, st(a, albastrui));
      drum(x, this.interior);
      x.fillStyle = d;
      x.fill();
      if (a !== b && a.join() !== b.join()) { // două culori deodată: a doua vine din dreapta
        const g = x.createLinearGradient(0, 0, f.w, 0);
        g.addColorStop(0.35, css(b, 0));
        g.addColorStop(1, css(b, 0.62 * this.aprins));
        x.fillStyle = g;
        x.fill();
      }
      if (this.fundal) this.fundal(x, t);

      if (this.actori.length) {
        const u = this.umbra.getContext('2d'), cul = css(amestec([24, 17, 31], this.c[0], 0.07));
        u.setTransform(1, 0, 0, 1, 0, 0);
        u.clearRect(0, 0, this.umbra.width, this.umbra.height);
        for (const m of this.actori) {
          if (m.spre !== undefined) m.x += (m.spre - m.x) * v; // își schimbă locul lin
          const e = lin((t - m.t0) / 750);
          if (e <= 0) continue;
          u.setTransform(k, 0, 0, k, 0, 0);
          const jos = m.rasturnat ? m.jos - 128 * m.s + 2 : m.jos; // cu capul în jos, stă agățată de sus
          u.translate(m.x, jos - (1 - e) * 130 * m.s);
          u.scale(m.s * (m.oglinda ? -1 : 1), m.s * (m.rasturnat ? -1 : 1));
          u.translate(-M.LAT / 2, -M.PODEA);
          m.desen.arata(u, m.poza(t), { culoare: cul, sfori: !m.rasturnat, obiect: m.obiect, doarPicioare: m.doarPicioare });
        }
        x.save();
        drum(x, this.interior);
        x.clip();
        x.setTransform(1, 0, 0, 1, 0, 0);
        const W = this.canvas.width, H = this.canvas.height, p = 0.012;
        x.globalAlpha = 0.15 * this.aprins; // o a doua umbră, mai ștearsă, ca la teatrul de umbre
        x.drawImage(this.umbra, -W * p, -H * p * 1.6, W * (1 + 2 * p), H * (1 + 2 * p));
        x.globalAlpha = 0.25 + 0.72 * this.aprins;
        x.drawImage(this.umbra, 0, 0);
        x.restore();
      }
      this.rama();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.drawImage(this.fix, 0, 0);
    }
  }
  return { Fereastra, dinHex, amestec, css };
})();
