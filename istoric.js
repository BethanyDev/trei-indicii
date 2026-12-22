'use strict';
// Ține minte ce cărți au apărut pe ecran în jocurile trecute, ca pachetul să înceapă cu cele nefolosite.
// Are cel mult `maxIntrari` intrări și uită ce e mai vechi de `maxZile` zile.
// Pe calculator stă în fișierul date/istoric.json; pe site, în browserul ecranului mare.
// Poate fi șters oricând: jocul o ia de la capăt cu alegerea.
(function () {
const NODE = typeof module === 'object' && !!module.exports;

class Istoric {
  // `depozit`: calea unui fișier, un obiect { citeste(), scrie(text) }, ori null (ține minte doar cât merge jocul).
  constructor(depozit, { maxIntrari = 1500, maxZile = 120 } = {}) {
    this.depozit = typeof depozit === 'string' ? depozitFisier(depozit) : depozit;
    this.maxIntrari = maxIntrari;
    this.maxMs = maxZile * 24 * 3600 * 1000;
    this.intrari = new Map();
    this.timer = null;
    this.incarca();
  }

  incarca() {
    if (!this.depozit) return;
    try {
      const text = this.depozit.citeste();
      const date = text ? JSON.parse(text) : {};
      for (const [cheie, cand] of Object.entries(date.intrari || {})) {
        if (typeof cand === 'number') this.intrari.set(cheie, cand);
      }
    } catch (e) {
      console.warn('Nu am putut citi istoricul; încep unul nou.');
    }
    this.curata();
  }

  ultima(cheie) {
    return this.intrari.get(cheie) || 0;
  }

  noteaza(cheie) {
    this.intrari.delete(cheie);
    this.intrari.set(cheie, Date.now());
    this.curata();
    this.programeaza();
  }

  curata() {
    const prag = Date.now() - this.maxMs;
    for (const [cheie, cand] of this.intrari) if (cand < prag) this.intrari.delete(cheie);
    const preaMulte = this.intrari.size - this.maxIntrari;
    if (preaMulte > 0) {
      const vechi = [...this.intrari].sort((a, b) => a[1] - b[1]).slice(0, preaMulte);
      for (const [cheie] of vechi) this.intrari.delete(cheie);
    }
  }

  programeaza() {
    if (!this.depozit || this.timer) return;
    this.timer = setTimeout(() => this.salveaza(), 2000);
    if (this.timer.unref) this.timer.unref();
  }

  salveaza() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.depozit) return;
    try {
      this.depozit.scrie(JSON.stringify({ versiune: 1, intrari: Object.fromEntries(this.intrari) }));
    } catch (e) {
      console.warn('Nu am putut salva istoricul:', e.message);
    }
  }
}

// Pe calculator: fișierul se scrie întâi alături și apoi se mută, ca să nu rămână niciodată pe jumătate.
function depozitFisier(fisier) {
  const fs = require('fs');
  const path = require('path');
  return {
    citeste() {
      try { return fs.readFileSync(fisier, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    },
    scrie(text) {
      fs.mkdirSync(path.dirname(fisier), { recursive: true });
      const temporar = fisier + '.tmp';
      fs.writeFileSync(temporar, text);
      fs.renameSync(temporar, fisier);
    },
  };
}

// În browser: o singură intrare în localStorage.
function depozitBrowser(cheie) {
  return {
    citeste: () => localStorage.getItem(cheie),
    scrie: text => localStorage.setItem(cheie, text),
  };
}

if (NODE) module.exports = { Istoric };
else (globalThis.TREI = globalThis.TREI || {}).istoric = { Istoric, depozitBrowser };
})();
