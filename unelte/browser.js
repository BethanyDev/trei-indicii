'use strict';
// Pentru probe: un browser cât îi trebuie legăturii prin internet (adresă, memorie, ceas, WebSocket), ca să
// ruleze în Node exact fișierele site-ului. `inchide()` îl oprește de tot, ca pagina care se reîncarcă:
// niciun ceas și nicio legătură nu mai trăiesc după ea. Unul `vechi` nu știe să strângă ori să desfacă mesajele (gzip).
//
// Cu o `Lume`, timpul e inventat (ceas.js) și comun tuturor browserelor din ea: sare la următorul lucru de făcut, dar
// numai după ce s-a terminat tot ce lucrează calculatorul pe bune (criptarea, strângerea). Așa proba dă același
// rezultat pe orice calculator, oricât de lent.
const vm = require('vm');
const { CeasInventat } = require('./ceas.js');

class Lume {
  constructor() { this.ceas = new CeasInventat(); this.inLucru = 0; }
  acum() { return this.ceas.acum(); }
  doarme(ms) { return new Promise(gata => this.ceas.peste(ms, gata)); }
  lucreaza(p) { this.inLucru++; return p.finally(() => { this.inLucru--; }); }
  async ruleaza(treaba) {
    let gata = false;
    treaba.finally(() => { gata = true; }).catch(() => {});
    while (!gata) {
      await new Promise(setImmediate);
      if (!gata && !this.inLucru && !this.ceas.urmatorul()) throw new Error('Nu mai e nimic de făcut, dar proba nu s-a terminat.');
    }
    return treaba;
  }
  // ce primește un browser din lumea asta în locul celor adevărate
  unelte(viu) {
    const { ceas } = this, lume = this, repetate = new Map();
    const subtle = Object.fromEntries(['importKey', 'deriveBits', 'encrypt', 'decrypt'].map(n => [n, (...a) => this.lucreaza(crypto.subtle[n](...a))]));
    return {
      setTimeout: (f, ms) => ceas.peste(ms || 0, viu(f)),
      clearTimeout: id => ceas.anuleaza(id),
      setInterval(f, ms) {
        const cheie = {}, iar = () => repetate.set(cheie, ceas.peste(ms, viu(() => { iar(); f(); })));
        iar();
        return cheie;
      },
      clearInterval: cheie => ceas.anuleaza(repetate.get(cheie)),
      Date: class extends Date { constructor(...a) { super(...(a.length ? a : [ceas.acum()])); } static now() { return ceas.acum(); } },
      crypto: { getRandomValues: x => crypto.getRandomValues(x), subtle },
      Response: class extends Response { arrayBuffer() { return lume.lucreaza(super.arrayBuffer()); } },
    };
  }
}

function browser(adresa, { citeste, WebSocket, memorie = new Map(), viteza = 1, lume = null, vechi = false, zi = () => {} }) {
  const u = new URL(adresa);
  const legaturi = [];
  let mort = false;
  class Legatura extends WebSocket {
    constructor(...a) {
      if (mort) throw new Error('Pagina e închisă.');
      super(...a);
      legaturi.push(this);
    }
  }
  const viu = f => () => { if (!mort) f(); };
  const w = {
    console: { log() {}, warn: (...a) => zi('avertisment:', ...a.map(x => (x && x.message) || x)), error: (...a) => zi('EROARE:', ...a) },
    setTimeout: (f, ms) => setTimeout(viu(f), ms), setInterval: (f, ms) => setInterval(viu(f), ms), clearTimeout, clearInterval,
    crypto, TextEncoder, TextDecoder, URL, URLSearchParams, performance, WebSocket: Legatura,
    location: { href: u.href, search: u.search, hash: u.hash, host: u.host, pathname: u.pathname },
    screen: { width: 1000, height: 800 }, navigator: { onLine: true, userAgent: 'proba' }, history: { replaceState() {} },
    localStorage: { getItem: k => (memorie.has(k) ? memorie.get(k) : null), setItem: (k, v) => { if (!mort) memorie.set(k, String(v)); }, removeItem: k => memorie.delete(k) },
    addEventListener() {}, decalaj: 0, legaturi,
    taie() { for (const s of legaturi) s.close(); },
    inchide() { mort = true; if (w.JOC) w.JOC.opreste(); this.taie(); },
  };
  Object.assign(w, vechi ? {} : { CompressionStream, DecompressionStream, Response, Blob }, lume ? lume.unelte(viu) : {});
  w.window = w;
  w.self = w;
  w.document = {
    visibilityState: 'visible', currentScript: { src: 'https://exemplu.test/legatura.js?v=proba' },
    addEventListener() {}, createElement: () => ({}),
    head: { append(s) { // ecranul mare își aduce singur motorul jocului
      const fisier = s.src.split('?')[0];
      w.setTimeout(() => {
        vm.runInContext(citeste(fisier), w, { filename: fisier });
        if (fisier === 'joc.js') vm.runInContext(`{ const J = TREI.joc.Joc; TREI.joc.Joc = class extends J { constructor(o) { super({ ...o, viteza: ${viteza} }); globalThis.JOC = this; } }; }`, w);
        s.onload();
      }, 1);
    } },
  };
  vm.createContext(w);
  vm.runInContext('globalThis.seteazaDecalaj = d => { decalaj = d; };', w);
  for (const f of ['continut.js', 'carti.js']) vm.runInContext(citeste(f), w, { filename: f });
  vm.runInContext('globalThis.eroarea = (ro, en) => new Error(TREI.continut.L(ro, en || ro));', w); // ca în comun.js
  vm.runInContext(citeste('legatura.js') + '\nglobalThis.LEGATURA = LEGATURA;', w, { filename: 'legatura.js' });
  return w;
}

module.exports = { browser, Lume };
