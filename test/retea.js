'use strict';
// Proba legăturii prin internet: un ecran mare și 20 de telefoane simulate joacă un joc întreg prin
// serverele publice de mesaje, exact cu fișierele site-ului. Pe parcurs, câte patru telefoane rămân
// fără legătură, iar în tura a doua ecranul mare se reîncarcă. Nu face parte din „npm test”, fiindcă
// are nevoie de internet. Măsoară și cât întârzie o lumină, de la deget până pe ecranul mare.
// Ține cam un minut și jumătate:  npm run retea   (ori: node test/retea.js 28 6)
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
const masuri = { cereri: 0, refuzuri: {}, refuzate: 0, drum: [], stari: 0, intarziere: [], lumini: { trimise: 0, ecran: [], telefoane: [] }, sunete: { trimise: 0, ecran: 0 }, saluturi: 0 };
const aprinse = []; // luminile trimise: [culoarea, ora], ca să știm cât au făcut până la ecran și la celelalte telefoane
const drumulLuminii = (c, lista) => { for (let i = aprinse.length - 1; i >= 0 && i > aprinse.length - 6; i--) if (aprinse[i][0] === c) { lista.push(Date.now() - aprinse[i][1]); return; } };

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
  for (const f of ['continut.js', 'carti.js']) vm.runInContext(citeste(f), w, { filename: f });
  vm.runInContext(citeste('legatura.js') + '\nglobalThis.LEGATURA = LEGATURA;', w, { filename: 'legatura.js' });
  return w;
}

// ——— ce face un om cu telefonul ———
const NUME = ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana', 'Grigore', 'Ruxandra', 'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'];
const CUVINTE = ['Somn', 'Foc', 'Povară', 'Munte', 'Tăcere', 'Vânt', 'Prag', 'Întors', 'Lumină', 'Sare', 'Pâine', 'Umbră', 'Noroi', 'Scară', 'Ușă', 'Ram', 'Plasă', 'Început', 'Liniște', 'Greu'];
function cuvant(v) {
  const t = v.scena.toana;
  if (t && t.litera) return t.t.match(/litera (.)/)[1] + unul(['ara', 'imo', 'ulin', 'etar', 'oruț']);
  if (t && t.maxLitere) return unul(['Dor', 'Foc', 'Vis', 'Lac', 'Pod']);
  return unul(CUVINTE) + (Math.random() < 0.5 ? unul(['el', 'aș', 'uț']) : '');
}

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
  // Cât ține spectacolul, cine are luminile ori sunetele apasă mereu.
  const apasa = (tip, date) => {
    const nr = T.v.nr, cheie = nr + ':' + tip;
    if (facute.has(cheie)) return;
    facute.add(cheie);
    (async () => {
      await doarme(Math.max(0, T.v.scena.start - (Date.now() + w.decalaj)) + 60);
      while (T.v.nr === nr && !T.v.pauza) {
        const d = date();
        if (tip === 'lumina') { aprinse.push([d.c, Date.now()]); masuri.lumini.trimise++; } else masuri.sunete.trimise++;
        L.trimite(ses, tip, { nr, ...d }).catch(e => { const m = `${tip}: ${e.message}`; masuri.refuzuri[m] = (masuri.refuzuri[m] || 0) + 1; });
        await doarme(180 + Math.random() * 260);
      }
    })();
  };
  let culoare = i % 8;
  // Votul de probă se deschide la jumătatea tutorialului.
  const apasaVotul = v => {
    const cheie = v.nr + ':proba', de = v.la + v.tutorial.pasi.slice(0, 3).reduce((a, b) => a + b, 0);
    if (facute.has(cheie)) return;
    facute.add(cheie);
    setTimeout(() => { if (T.v.nr === v.nr) fa('vot', () => ({ k: Math.floor(Math.random() * 4) })); }, Math.max(0, de - (Date.now() + w.decalaj)) + 80);
  };
  L.deschideJucator(ses, {
    legat() {},
    lumina(c) { drumulLuminii(c, masuri.lumini.telefoane); T.lumina = c; },
    necunoscut(m) { T.necunoscut = true; zi(NUME[i], 'nu mai e recunoscut:', m); },
    stare(v) {
      T.v = v;
      masuri.stari++;
      masuri.intarziere.push(Date.now() + w.decalaj - v.acum);
      if (v.faza === 'tabara' && i % 3 === 0) fa('salut', () => ({}));
      if (v.faza !== 'tabara' && !v.echipa) return;
      const am = x => v.rol && v.rol.includes(x);
      if (v.faza === 'tutorial' && v.vot === null) apasaVotul(v);
      if (v.faza === 'culise' && am('mima')) {
        if (!v.vazut) fa('urc', () => ({}));
        else if (!v.carte) fa('alege', () => ({ carte: unul(T.v.oferta) }));
        else fa('gata', () => ({}));
      }
      if (v.faza === 'spectacol') {
        if (am('lumini')) apasa('lumina', () => ({ c: (culoare = (culoare + 1 + Math.floor(Math.random() * 6)) % 8) }));
        if (am('sunete') && !(v.scena.toana && (v.scena.toana.sala || v.scena.toana.unSunet))) apasa('sunet', () => ({ k: Math.floor(Math.random() * 15) }));
      }
      if (v.faza === 'cuvant' && v.potSpune) fa('cuvant', () => ({ text: cuvant(v) }), 'cuvant' + Math.floor(Math.random() * 6));
      if (v.faza === 'momeala' && v.momeala && !(v.momeala.alese[v.eu.id] || []).length) fa('momeala', () => ({ carti: v.momeala.carti.slice().sort(() => Math.random() - 0.5).slice(0, v.momeala.cate) }));
      if (v.faza === 'vot' && v.masa && v.vot === null && !v.direct) fa('vot', () => ({ k: unul(v.masa.carti.map((_, k) => k).filter(k => !v.aleNoastre.includes(k))) }));
      if (v.faza === 'dezvaluire' && !am('mima')) fa('aplauze', () => ({ n: 1 + i % 6 }));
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
    lumina(c) { drumulLuminii(c, masuri.lumini.ecran); E.lumina = c; },
    sunet() { masuri.sunete.ecran++; },
    salut() { masuri.saluturi++; },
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
  const L1 = masuri.lumini;
  zi(`luminile: ${L1.trimise} apăsări, ${L1.ecran.length} ajunse pe ecran în ${loc(L1.ecran, 0.5)} ms (cele mai lente 5%: peste ${loc(L1.ecran, 0.95)} ms), iar pe celelalte telefoane în ${loc(L1.telefoane, 0.5)} ms (peste ${loc(L1.telefoane, 0.95)} ms)`);
  zi(`sunetele: ${masuri.sunete.trimise} apăsări, ${masuri.sunete.ecran} auzite; saluturi din tabără: ${masuri.saluturi}`);
  if (!L1.ecran.length || L1.ecran.length < L1.trimise * 0.8) rele.push('luminile nu ajung pe ecranul mare');
  if (masuri.sunete.ecran < masuri.sunete.trimise * 0.8) rele.push('sunetele nu ajung pe ecranul mare');
  zi(`${masuri.stari} imagini primite de telefoane, vechi de ${loc(masuri.intarziere, 0.5)} ms (cele mai lente 5%: peste ${loc(masuri.intarziere, 0.95)} ms)`);
  zi(`ecranul a trimis ${kb(trafic.trimis)} în ${trafic.mesaje} mesaje, cel mai mare de ${trafic.mare} octeți; în browser păstrează ${kb((memorieEcran.get('trei-gazda') || '').length)}`);
  zi(rele.length ? 'RĂU: ' + rele.join('; ') : 'Legătura prin internet merge.');
  process.exit(rele.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
