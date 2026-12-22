'use strict';
// Proba legăturii prin internet: un ecran mare și 20 de telefoane simulate joacă un joc întreg prin
// serverele publice de mesaje, exact cu fișierele site-ului. Pe parcurs, câte patru telefoane rămân
// fără legătură, iar în tura a doua ecranul mare se reîncarcă. Nu face parte din „npm test”, fiindcă
// are nevoie de internet. Ține cam un minut:  npm run retea   (ori: node test/retea.js 28 6)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = path.join(__dirname, '..', '_site');
const N = Math.min(28, Number(process.argv[2]) || 20); // câte telefoane
const VITEZA = Number(process.argv[3]) || 12; // de câte ori merge jocul mai repede
const inceput = Date.now();
const zi = (...a) => console.log(((Date.now() - inceput) / 1000).toFixed(1).padStart(6) + 's', ...a);
const doarme = ms => new Promise(gata => setTimeout(gata, ms));
const unul = l => l[Math.floor(Math.random() * l.length)];
const citeste = f => fs.readFileSync(path.join(SITE, f), 'utf8');
const trafic = { trimis: 0, primit: 0, mesaje: 0, mare: 0 };
const masuri = { cereri: 0, refuzuri: {}, refuzate: 0, drum: [], stari: 0, intarziere: [] };

// Un browser cât îi trebuie legăturii: adresă, memorie, ceas și WebSocket adevărat. `inchide()` îl
// oprește de tot, ca pagina care se reîncarcă: niciun ceas și nicio legătură nu mai trăiesc după ea.
function browser(adresa, memorie, eEcran) {
  const u = new URL(adresa);
  const legaturi = [];
  let mort = false;
  class Legatura extends WebSocket {
    constructor(...a) {
      if (mort) throw new Error('Pagina e închisă.');
      super(...a);
      legaturi.push(this);
      if (eEcran) this.addEventListener('message', e => { trafic.primit += e.data.byteLength || 0; });
    }
    send(d) {
      if (eEcran) { trafic.trimis += d.length; trafic.mesaje++; trafic.mare = Math.max(trafic.mare, d.length); }
      return super.send(d);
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
  w.window = w;
  w.self = w;
  w.document = {
    visibilityState: 'visible', currentScript: { src: 'https://exemplu.test/legatura.js?v=proba' },
    addEventListener() {}, createElement: () => ({}),
    head: { append(s) { // ecranul mare își aduce singur motorul jocului
      const fisier = s.src.split('?')[0];
      setTimeout(() => {
        vm.runInContext(citeste(fisier), w, { filename: fisier });
        if (fisier === 'joc.js') vm.runInContext(`{ const J = TREI.joc.Joc; TREI.joc.Joc = class extends J { constructor(o) { super({ ...o, viteza: ${VITEZA} }); globalThis.JOC = this; } }; }`, w);
        s.onload();
      }, 1);
    } },
  };
  vm.createContext(w);
  vm.runInContext('globalThis.seteazaDecalaj = d => { decalaj = d; };', w);
  for (const f of ['continut.js', 'carti.js', 'marioneta.js']) vm.runInContext(citeste(f), w, { filename: f });
  vm.runInContext(citeste('legatura.js') + '\nglobalThis.LEGATURA = LEGATURA;', w, { filename: 'legatura.js' });
  return w;
}

// ——— ce face un om cu telefonul ———
const NUME = ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana', 'Grigore', 'Ruxandra', 'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'];
const CUVINTE = ['Somn', 'Foc', 'Povară', 'Munte', 'Tăcere', 'Vânt', 'Prag', 'Întors', 'Lumină', 'Sare', 'Pâine', 'Umbră', 'Noroi', 'Scară', 'Ușă', 'Ram', 'Plasă', 'Început', 'Liniște', 'Greu'];
const CULORI = ['roșu', 'verde', 'galben', 'albastru'];
function cuvant(v) {
  if (v.litera) return v.litera + unul(['ara', 'imo', 'ulin', 'etar', 'oruț']);
  if (v.toana && /trei litere/.test(v.toana.t)) return unul(['Dor', 'Foc', 'Vis', 'Lac', 'Pod']);
  return unul(CUVINTE) + (Math.random() < 0.5 ? unul(['el', 'aș', 'uț']) : '');
}
const mima = w => vm.runInContext(`(() => {
  const m = new TREI.marioneta.Marioneta({}), poze = [];
  m.prinde(1, 92, 94);
  for (let i = 0; i < 480; i++) { m.trage(1, 92 + 30 * Math.sin(i / 20), 60 + 30 * Math.cos(i / 13)); m.pas(); if (i % 5 === 0) poze.push(m.poza()); }
  return TREI.marioneta.scrie(poze);
})()`, w);

async function telefon(cod, i) {
  const w = browser('https://exemplu.test/joc/#' + cod, new Map(), false), L = w.LEGATURA;
  await L.pregateste('telefon');
  const ses = await L.intra(NUME[i], unul(vm.runInContext('TREI.continut.ANIMALE', w)).id);
  const T = { w, ses, v: null, necunoscut: false };
  const facute = new Set();
  // Fiecare lucru se face o dată pe fază, după cât se gândește omul; dacă e refuzat, se mai încearcă.
  const fa = async (tip, date, ce = tip) => {
    const nr = T.v.nr, cheie = nr + ':' + ce;
    if (facute.has(cheie)) return;
    facute.add(cheie);
    await doarme((300 + Math.random() * 5000) / VITEZA);
    if (T.v.nr !== nr) return;
    const plecat = Date.now();
    masuri.cereri++;
    try {
      await L.trimite(ses, tip, { nr, ...date() });
      masuri.drum.push(Date.now() - plecat);
    } catch (e) {
      const ce2 = `${tip}: ${e.message}`;
      masuri.refuzuri[ce2] = (masuri.refuzuri[ce2] || 0) + 1;
      masuri.refuzate++;
      facute.delete(cheie);
    }
  };
  L.deschideJucator(ses, {
    legat() {},
    necunoscut(m) { T.necunoscut = true; zi(NUME[i], 'nu mai e recunoscut:', m); },
    stare(v) {
      T.v = v;
      masuri.stari++;
      masuri.intarziere.push(Date.now() + w.decalaj - v.acum);
      const eu = v.eu.id;
      if (v.faza === 'tabara' && !v.eu.salut && i % 3 === 0) fa('salut', () => ({ clip: mima(w) }));
      if (v.faza === 'pregatire' && v.echipa) {
        const alMeu = t => v.potFi.includes(t) && v.sarcini[t].includes(eu);
        if (v.potFi.includes('carte') && !v.scena.carte) fa('carte', () => ({ carte: unul(T.v.mana) }));
        if (v.scena.carte) {
          if (alMeu('cuvant') && !v.scena.cuvant) fa('cuvant', () => ({ text: cuvant(v) }), 'cuvant' + Math.floor(Math.random() * 6));
          if (alMeu('culoare') && !v.scena.culori) fa('culoare', () => ({ culori: [CULORI[i % 4], CULORI[(i + 1) % 4]].slice(0, (v.toana && v.toana.culori) || 1) }));
          if (alMeu('mima') && !v.scena.mime.includes(eu)) fa('mima', () => (i % 7 === 0 && !(v.toana && v.toana.viu === false) ? { viu: true } : { clip: mima(w) }));
        }
      }
      if (v.faza === 'momeala' && v.potAlege && v.momeli.length < v.cate) fa('momeala', () => ({ carte: unul(T.v.mana) }), 'momeala' + v.momeli.length);
      if (v.faza === 'vot' && v.masa && v.vot === null && !v.direct) fa('vot', () => ({ k: unul(v.masa.carti.map((_, k) => k).filter(k => !v.aleNoastre.includes(k))) }));
      if (v.faza === 'balanta' && v.masa.echipa !== v.echipa.nr) fa('aplauze', () => ({ n: 1 + i % 6 }));
      if (v.faza === 'chemare' && v.chemare.pas === 'alege' && v.potAlege) fa('cheama', () => ({ jucator: unul(v.oameni).id }));
      if (v.faza === 'chemare' && v.chemare.pas === 'oferta' && v.chemare.echipa === v.echipa.nr) fa('merg', () => ({}));
    },
  });
  return T;
}

// ——— ecranul mare ———
const memorieEcran = new Map();
async function ecran() {
  const w = browser('https://exemplu.test/joc/?ecran', memorieEcran, true);
  const E = { w, v: null, legat: false, info: await w.LEGATURA.pregateste('ecran') };
  w.LEGATURA.deschideEcran({
    stare(v) { E.v = v; },
    aplauze() {},
    legat(da) { if (da && !E.legat) zi('ecranul e legat la', w.legaturi[w.legaturi.length - 1].url); E.legat = da; },
    mutat() { zi('ecranul s-a mutat în altă filă'); },
  });
  while (!E.v || !E.legat) await doarme(20);
  return E;
}

(async () => {
  const rele = [];
  let E = await ecran();
  const cod = E.info.cod.replace('-', ''), intrare = Date.now();
  const T = await Promise.all(Array.from({ length: N }, async (_, i) => { await doarme(i * 100); return telefon(cod, i); }));
  zi(`${N} telefoane au intrat în ${((Date.now() - intrare) / 1000).toFixed(1)} s`);
  await E.w.LEGATURA.comanda('cate', { n: 4 });
  await E.w.LEGATURA.comanda('incalzire', { da: false });
  await doarme(1500);
  await E.w.LEGATURA.comanda('porneste', {});

  let faza = '', taieri = 0, reincarcat = false;
  while (E.v.faza !== 'final') {
    await doarme(100);
    const acum = `${E.v.faza} ${E.v.tura}/${E.v.pas}`;
    if (acum !== faza) { faza = acum; zi(acum); }
    if (E.v.faza === 'vot' && E.v.tura === 1 && taieri < 3 && E.v.pas === taieri) {
      taieri++;
      T.filter((_, i) => i % 5 === taieri).slice(0, 4).forEach(t => t.w.taie());
      zi('   patru telefoane au rămas fără legătură');
    }
    if (!reincarcat && E.v.tura === 2 && E.v.faza === 'momeala') {
      reincarcat = true;
      const puncte = e => JSON.stringify(e.v.echipe.map(x => x.puncte)), inainte = puncte(E);
      E.w.inchide();
      await doarme(1200);
      E = await ecran();
      zi('   ecranul mare s-a reîncărcat; punctele', inainte === puncte(E) ? 'sunt aceleași' : 'S-AU SCHIMBAT');
      if (inainte !== puncte(E)) rele.push('la reîncărcare s-au schimbat punctele');
    }
    if (Date.now() - inceput > 6 * 60000) { rele.push('jocul n-a ajuns la sfârșit'); break; }
  }
  await doarme(2000);

  const fara = ({ acum, ...r }) => JSON.stringify(r);
  const laFel = T.filter(t => t.v && fara(t.v) === fara(E.w.JOC.vedereJucator(t.ses.id))).length;
  const loc = (l, p) => l.slice().sort((a, b) => a - b)[Math.floor(l.length * p)];
  const kb = n => Math.round(n / 1024) + ' KB';
  if (laFel !== N) rele.push(`${N - laFel} telefoane nu văd ce știe ecranul`);
  if (T.some(t => t.necunoscut)) rele.push('un telefon n-a mai fost recunoscut');
  if (masuri.refuzate > masuri.cereri * 0.08) rele.push('prea multe atingeri refuzate');

  zi('sfârșit:', E.v.echipe.map(e => `${e.nume} ${e.puncte}`).join(', '));
  zi(`${laFel} din ${N} telefoane văd exact ce știe ecranul`);
  zi(`${masuri.cereri} atingeri, ${masuri.refuzate} refuzate; răspuns în ${loc(masuri.drum, 0.5)} ms (cele mai lente 5%: peste ${loc(masuri.drum, 0.95)} ms)`);
  if (masuri.refuzate) zi('refuzate:', masuri.refuzuri);
  zi(`${masuri.stari} imagini primite de telefoane, vechi de ${loc(masuri.intarziere, 0.5)} ms (cele mai lente 5%: peste ${loc(masuri.intarziere, 0.95)} ms)`);
  zi(`ecranul a trimis ${kb(trafic.trimis)} în ${trafic.mesaje} mesaje, cel mai mare de ${trafic.mare} octeți; în browser păstrează ${kb((memorieEcran.get('trei-gazda') || '').length)}`);
  zi(rele.length ? 'RĂU: ' + rele.join('; ') : 'Legătura prin internet merge.');
  process.exit(rele.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
