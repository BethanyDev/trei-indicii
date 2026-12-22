'use strict';
// Legătura dintre telefoane și ecranul mare, când serverele publice o iau razna. Serverele de aici sunt inventate
// și fac pe rând ce am văzut la cele adevărate: deschid legătura și apoi tac, mor fără să închidă, cad de tot,
// pierd ce trece peste zece mesaje pe secundă.
// Timpul e inventat, deci minutele trec într-o clipă. Merge fără internet; e parte din „npm test”.
const fs = require('fs');
const path = require('path');
const { browser, Lume } = require('../unelte/browser.js');

const RAD = path.join(__dirname, '..');
const citeste = f => (f === 'qrcode.js' ? 'globalThis.QR_SVG = () => "<svg/>";'
  : fs.readFileSync(f === 'legatura.js' ? path.join(RAD, 'public', 'legatura-online.js') : path.join(RAD, f), 'utf8'));

// ——— trei servere MQTT inventate, cât îi trebuie jocului ———
function lume() {
  const timp = new Lume(), peste = (ms, f) => timp.ceas.peste(ms, f), { ceas } = timp, doarme = ms => timp.doarme(ms);
  const servere = ['hivemq', 'emqx', 'mosquitto'].map(nume => ({ nume, legaturi: new Set(), incercari: 0, tace: 0, cazut: false, limita: Infinity, pierdute: 0 }));
  const text = (d, i) => Buffer.from(d.slice(i + 2, i + 2 + ((d[i] << 8) | d[i + 1]))).toString();
  class Fir {
    constructor(url) {
      this.s = servere.find(s => url.includes(s.nume));
      this.s.incercari++;
      this.mut = this.s.tace > 0 && this.s.tace-- > 0; // deschide legătura, dar nu răspunde niciodată
      this.readyState = 0;
      this.secunda = [0, 0]; // care și câte mesaje au trecut în ea
      peste(120, () => {
        if (this.readyState) return;
        if (this.s.cazut) { this.gata(); return; }
        this.readyState = 1;
        this.s.legaturi.add(this);
        if (this.onopen) this.onopen({});
      });
    }
    primeste(...b) { peste(25, () => { if (this.readyState === 1 && !this.mut) this.onmessage({ data: Uint8Array.from(b).buffer }); }); }
    send(d) {
      if (this.readyState !== 1 || this.mut) return;
      let i = 1;
      while (d[i++] & 128);
      const tip = d[0] >> 4, sf = d.length;
      if (tip === 1) this.primeste(0x20, 2, 0, 0);
      else if (tip === 8) { this.subiecte = []; for (let k = i + 2; k < sf; k += 3 + ((d[k] << 8) | d[k + 1])) this.subiecte.push(text(d, k)); this.primeste(0x90, 2 + this.subiecte.length, d[i], d[i + 1], ...this.subiecte.map(() => 0)); }
      else if (tip === 3) {
        const s = Math.floor(ceas.acum() / 1000);
        if (this.secunda[0] !== s) this.secunda = [s, 0];
        if (++this.secunda[1] > this.s.limita) { this.s.pierdute++; return; }
        for (const x of this.s.legaturi) if (x.subiecte && x.subiecte.includes(text(d, i))) x.primeste(...d);
      }
      else if (tip === 12) this.primeste(0xD0, 0);
    }
    close() { if (!this.mut || !this.readyState) this.gata(); else { this.readyState = 2; this.s.legaturi.delete(this); } }
    gata() {
      if (this.readyState === 3) return;
      this.readyState = 3;
      this.s.legaturi.delete(this);
      peste(25, () => { if (this.onclose) this.onclose({ code: 1006 }); });
    }
  }
  const optiuni = { citeste, WebSocket: Fir, lume: timp };
  return {
    servere,
    timp,
    doarme,
    acum: () => ceas.acum(),
    async pana(conditie, ms, ce) {
      const t0 = ceas.acum();
      while (!conditie()) {
        if (ceas.acum() - t0 > ms) throw new Error(ce + ', nici după ' + ms / 1000 + ' s');
        await doarme(50);
      }
      return (ceas.acum() - t0) / 1000;
    },
    async ecran() {
      const w = browser('https://exemplu.test/joc/?ecran', { ...optiuni, memorie: this.memorie = this.memorie || new Map() });
      const E = { w, legat: false, info: await w.LEGATURA.pregateste('ecran') };
      const nimic = () => {};
      w.LEGATURA.deschideEcran({ stare: nimic, aplauze: nimic, sunet: nimic, salut: nimic, mutat: nimic, legat(da) { E.legat = da; } });
      return E;
    },
    async telefon(cod, nume) {
      const w = browser('https://exemplu.test/joc/#' + cod.replace('-', ''), { ...optiuni, vechi: nume === 'Isidor' }); // unul are un telefon vechi
      const T = { w, nume, v: null, necunoscut: false };
      await w.LEGATURA.pregateste('telefon');
      T.intra = async () => {
        const t0 = ceas.acum();
        T.ses = await w.LEGATURA.intra(nume, 'leu');
        w.LEGATURA.deschideJucator(T.ses, { legat() {}, necunoscut() { T.necunoscut = true; }, stare(v) { T.v = v; } });
        return (ceas.acum() - t0) / 1000;
      };
      T.saluta = () => w.LEGATURA.trimite(T.ses, 'salut', { nr: T.v.nr });
      return T;
    },
  };
}
const NUME = ['Ilarie', 'Floarea', 'Zamfira', 'Isidor', 'Domnica', 'Teodor', 'Casiana', 'Grigore', 'Ruxandra', 'Safta', 'Manole', 'Veta'];
async function masa(L, cati) { // un ecran legat și câteva telefoane intrate
  const E = await L.ecran();
  await L.pana(() => E.legat, 20000, 'ecranul nu se leagă');
  const T = await Promise.all(NUME.slice(0, cati).map(n => L.telefon(E.info.cod, n)));
  await Promise.all(T.map(t => t.intra()));
  await L.pana(() => T.every(t => t.v), 5000, 'telefoanele nu primesc jocul');
  return { E, T };
}
// Vede fiecare telefon exact ce știe ecranul?
const laZi = (E, T) => T.every(t => { const f = v => JSON.stringify({ ...v, acum: 0 }); return f(t.v) === f(E.w.JOC.vedereJucator(t.ses.id)); });
const deschise = L => L.servere.map(s => s.legaturi.size).join(' ');

// ——— ce poate merge prost ———
const probe = {
  async 'serverul tace la prima legătură a telefoanelor'(L) {
    const E = await L.ecran();
    await L.pana(() => E.legat, 20000, 'ecranul nu se leagă');
    L.servere[0].tace = 4;
    const T = await Promise.all(NUME.slice(0, 4).map(n => L.telefon(E.info.cod, n)));
    const s = await Promise.all(T.map(t => t.intra()));
    await L.doarme(30000);
    if (deschise(L) !== '5 0 0') throw new Error('au rămas legături în plus: ' + deschise(L));
    return `toate intră, cel mai lent în ${Math.max(...s).toFixed(1)} s`;
  },
  async 'serverul tace la prima legătură a ecranului'(L) {
    L.servere[0].tace = 1;
    const E = await L.ecran();
    return `ecranul se leagă în ${(await L.pana(() => E.legat, 8000, 'ecranul nu se leagă')).toFixed(1)} s`;
  },
  async 'legătura ecranului moare fără să se închidă'(L) {
    const { E, T } = await masa(L, 8);
    for (const f of E.w.legaturi) f.mut = true;
    const s = await L.pana(() => !E.legat, 25000, 'ecranul nu observă');
    await E.w.LEGATURA.comanda('cate', { n: 3 }); // se schimbă echipele chiar când telefoanele nu aud
    if (laZi(E, T)) throw new Error('proba nu schimbă nimic');
    const s2 = await L.pana(() => E.legat, 10000, 'ecranul nu se leagă din nou');
    await L.pana(() => laZi(E, T), 5000, 'telefoanele n-au aflat ce s-a schimbat între timp');
    await Promise.all(T.map(t => t.saluta()));
    return `ecranul își revine în ${(s + s2).toFixed(1)} s, iar telefoanele află ce s-a schimbat`;
  },
  async 'legăturile telefoanelor mor fără să se închidă'(L) {
    const { E, T } = await masa(L, 3);
    for (const t of T) for (const f of t.w.legaturi) f.mut = true;
    const t0 = L.acum(), incercari = await Promise.all(T.map(t => t.saluta().then(() => 1, () => t.saluta().then(() => 2))));
    const s = (L.acum() - t0) / 1000;
    if (deschise(L) !== '4 0 0' || !E.legat) throw new Error('au rămas legături în plus: ' + deschise(L));
    if (s > 15) throw new Error(`a doua atingere ajunge abia după ${s.toFixed(1)} s`);
    return `prima atingere se pierde, dar a doua (${incercari.join(' ')}) ajunge, în ${s.toFixed(1)} s`;
  },
  async 'serverul cade de tot în timpul jocului'(L) {
    const { E, T } = await masa(L, 3);
    L.servere[0].cazut = true;
    for (const f of [...L.servere[0].legaturi]) f.gata();
    const s = await L.pana(() => E.legat && E.w.legaturi.at(-1).s === L.servere[1], 40000, 'ecranul nu trece pe alt server');
    await Promise.all(T.map(async t => { for (let i = 0; ; i++) try { await t.saluta(); return; } catch (e) { if (i > 3) throw e; } }));
    if (T.some(t => t.necunoscut)) throw new Error('un telefon n-a mai fost recunoscut');
    return `ecranul trece pe alt server în ${s.toFixed(1)} s, iar telefoanele vin după el`;
  },
  async 'serverul de rezervă lasă doar 10 mesaje pe secundă'(L) {
    L.servere[0].cazut = true;
    L.servere[1].limita = 10;
    const { E, T } = await masa(L, 12);
    for (const n of [3, 4, 3, 4, 3]) { await E.w.LEGATURA.comanda('cate', { n }); await L.doarme(300); }
    const s = await L.pana(() => laZi(E, T), 6000, 'telefoanele rămân în urmă');
    if (L.servere[1].pierdute) throw new Error(L.servere[1].pierdute + ' mesaje pierdute');
    return `12 telefoane sunt la zi în ${s.toFixed(1)} s, fără niciun mesaj pierdut`;
  },
  async 'telefonul așteaptă un ecran închis'(L) {
    const E = await L.ecran();
    await L.pana(() => E.legat, 20000, 'ecranul nu se leagă');
    E.w.inchide();
    const inainte = L.servere.reduce((s, x) => s + x.incercari, 0);
    const T = await L.telefon(E.info.cod, 'Ilarie'), rau = await T.intra().then(() => null, e => e.message);
    if (!/^Nu găsesc ecranul mare/.test(rau)) throw new Error('nu spune că ecranul lipsește: ' + rau);
    await L.doarme(120000);
    const n = L.servere.reduce((s, x) => s + x.incercari, 0) - inainte;
    if (n > 25) throw new Error(`cere prea des: ${n} legături în două minute`);
    await L.ecran();
    return `cere rar (${n} legături în două minute), iar când se deschide ecranul intră în ${(await T.intra()).toFixed(1)} s`;
  },
};

(async () => {
  const t0 = Date.now(), numite = process.argv.slice(2);
  let rele = 0;
  for (const [nume, f] of Object.entries(probe)) {
    if (numite.length && !numite.some(x => nume.includes(x))) continue;
    const L = lume();
    try { console.log(`✓ ${nume}: ${await L.timp.ruleaza(f(L))}`); } catch (e) { rele++; console.log(`✗ ${nume}: ${e.message}`); }
  }
  console.log(rele ? `RĂU: ${rele} probe ale legăturii au căzut.` : `Legătura rezistă la toate (${((Date.now() - t0) / 1000).toFixed(1)} s).`);
  process.exit(rele ? 1 : 0);
})();
