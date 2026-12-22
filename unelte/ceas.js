'use strict';
// Pentru probe și calcule: zaruri care ies la fel la fiecare rulare și un ceas inventat, care sare direct la
// următorul lucru de făcut. Așa se joacă un joc întreg în câteva miimi de secundă.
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

class CeasInventat {
  constructor() { this.t = 1.8e12; this.lista = []; this.n = 0; }
  acum() { return this.t; }
  peste(ms, f) { const x = { la: this.t + ms, f, id: ++this.n }; this.lista.push(x); return x.id; }
  anuleaza(id) { this.lista = this.lista.filter(x => x.id !== id); }
  // Merge până la următorul lucru programat (al jocului ori al unui „om”).
  urmatorul() {
    if (!this.lista.length) return false;
    const x = this.lista.reduce((a, b) => (b.la < a.la || (b.la === a.la && b.id < a.id) ? b : a));
    this.lista = this.lista.filter(y => y !== x);
    this.t = Math.max(this.t, x.la);
    x.f();
    return true;
  }
}

module.exports = { zar, CeasInventat };
