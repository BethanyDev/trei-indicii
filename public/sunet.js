'use strict';
// Sunetele ecranului mare: muzica fiecărei faze, glasurile animalelor, sunetele de scenă și cele mici ale jocului.
// Fișierele stau în sunete/ (le face atelier/duce-sunete.js, după atelier/alese.json); lista lor e în lista-sunete.js.
// Se aduc pe rând, pe la spate, și se desfac abia când e nevoie de ele: în memorie stau doar cele folosite de curând.
const SUNET = (() => {
  const { muzica: PIESE, sunete: FELURI, v: VERSIUNE } = globalThis.TREI_SUNETE;
  const adresa = f => `sunete/${f}.mp3?v=${VERSIUNE}`;
  let c = null, efecte = null, cantec = null, general = null; // efecte: sunetele scurte; cantec: muzica
  let mut = tine.ia('trei-fara-sunet') === true;
  let mergea = false, laPornire = () => {}; // browserele lasă sunetul să pornească abia după primul clic
  const vesteste = () => { if (merge() !== mergea) { mergea = !mergea; laPornire(mergea); } };

  function ac() {
    if (!c) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { c = new C(); } catch (e) { return null; }
      general = c.createGain();
      general.gain.value = mut ? 0 : 1;
      efecte = c.createGain();
      cantec = c.createGain();
      // un ecou scurt, ca într-o sală de piatră, doar pentru sunetele scurte: muzica are sala ei
      const ecou = c.createConvolver(), lung = Math.round(c.sampleRate * 1.8), b = c.createBuffer(2, lung, c.sampleRate), ud = c.createGain(), lim = c.createDynamicsCompressor();
      for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < lung; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / lung, 3.4); }
      ecou.buffer = b;
      ud.gain.value = 0.16;
      lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
      efecte.connect(general);
      efecte.connect(ecou);
      ecou.connect(ud);
      ud.connect(general);
      cantec.connect(general);
      general.connect(lim);
      lim.connect(c.destination);
      c.onstatechange = vesteste;
      adunaTot();
    }
    if (c.state === 'suspended') { const p = c.resume(); if (p && p.then) p.then(vesteste, () => {}); }
    return c;
  }
  const merge = () => !!c && c.state === 'running';

  // ——— fișierele ———
  const brute = {}, inDrum = {}; // cum au venit de la server: puține și mici (cu toate, cam 11 MB)
  function adu(f) {
    if (brute[f]) return Promise.resolve(brute[f]);
    if (!inDrum[f]) inDrum[f] = fetch(adresa(f)).then(r => { if (!r.ok) throw Error(f + ': ' + r.status); return r.arrayBuffer(); }).then(x => { delete inDrum[f]; return (brute[f] = x); }, e => { delete inDrum[f]; throw e; });
    return inDrum[f];
  }
  // Întâi sunetele mici ale jocului, apoi animalele și scena, la urmă muzica fazelor care vin. Trei deodată, ca să rămână loc
  // și pentru imagini.
  async function adunaTot() {
    const nume = Object.keys(FELURI).sort((a, b) => 'jas'.indexOf(a[0]) - 'jas'.indexOf(b[0])), rand = [].concat(...nume.map(n => Array.from({ length: FELURI[n] }, (_, i) => `${n}-${i + 1}`)), Object.keys(PIESE).map(n => 'm-' + n));
    await Promise.all([0, 1, 2].map(async () => { while (rand.length) { try { await adu(rand.shift()); } catch (e) { /* se mai cere o dată când e nevoie de el */ } } }));
  }
  // Desfăcute, sunetele sunt mari (o secundă ține cam 0,4 MB), așa că rămân doar ultimele: 100 de secunde de sunete scurte și
  // două-trei piese.
  const desfacute = new Map(), LOC = { m: 160, s: 100 };
  const felul = f => (f[0] === 'm' ? 'm' : 's');
  function desfa(f) {
    const gata = desfacute.get(f);
    if (gata) { desfacute.delete(f); desfacute.set(f, gata); return gata; }
    const p = adu(f).then(x => new Promise((bine, rau) => { const q = c.decodeAudioData(x.slice(0), bine, rau); if (q && q.catch) q.catch(rau); })).then(b => { p.secunde = b.duration; elibereaza(felul(f), f); return b; });
    p.secunde = 0;
    p.catch(() => desfacute.delete(f));
    desfacute.set(f, p);
    return p;
  }
  function elibereaza(fel, pastreaza) {
    let s = 0;
    for (const [f, p] of Array.from(desfacute).reverse()) if (felul(f) === fel) { s += p.secunde; if (s > LOC[fel] && f !== pastreaza) desfacute.delete(f); }
  }

  // ——— sunetele scurte ———
  const ultimul = {}; // ce fel s-a auzit data trecută, ca același sunet să nu vină de două ori la rând
  function felurit(n) {
    const cate = FELURI[n];
    if (!cate) return null;
    let k = Math.floor(Math.random() * cate);
    if (cate > 1 && k === ultimul[n]) k = (k + 1) % cate;
    ultimul[n] = k;
    return `${n}-${k + 1}`;
  }
  let deodata = 0;
  // tarie: 1 = cât s-a făcut fișierul; ton: 1 = neschimbat; peste: cât rămâne din muzică (1 = toată); unde: de la -1, stânga,
  // la 1, dreapta; cate: câte sunete pot fi deja în aer
  function canta(n, { tarie = 1, ton = 1, peste = 1, unde = 0, cate = 14 } = {}) {
    if (!merge() || mut || deodata >= cate) return;
    const f = felurit(n), cerut = c.currentTime;
    if (!f) return;
    desfa(f).then(b => {
      const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime;
      if (t - cerut > 0.6) return; // a venit prea târziu ca să mai aibă rost
      s.buffer = b;
      s.playbackRate.value = ton;
      g.gain.value = tarie;
      s.connect(g);
      if (unde && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = unde; g.connect(p); p.connect(efecte); } else g.connect(efecte);
      deodata++;
      s.onended = () => { deodata--; };
      s.start(t);
      if (peste < 1) coboara(peste, t, b.duration / ton);
    }, () => {});
  }
  // Cât sună ceva ce trebuie auzit bine, muzica se dă puțin la o parte.
  let panaCand = 0;
  function coboara(cat, t, cat_tine) {
    const g = cantec.gain, sf = t + cat_tine * 0.8;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(cat, t, 0.05);
    panaCand = Math.max(panaCand, sf);
    g.setTargetAtTime(1, panaCand, 0.35);
  }

  // Pana care scrie: scrijelitul merge cât merge ea, pornit de fiecare dată din alt loc. Cât de tare zice pana însăși (vezi
  // PANA.cand): la cuvântul cel mare apasă mai tare, iar când se ridică de pe foaie tace.
  let scrijelit = null;
  function pana(cat) {
    const x = scrijelit;
    if (x && cat) { x.cat = cat; if (x.g) x.g.gain.setTargetAtTime(cat * 0.85, c.currentTime, 0.014); return; }
    if (x) { scrijelit = null; x.cat = 0; if (x.g) { x.g.gain.setTargetAtTime(0, c.currentTime, 0.035); x.s.stop(c.currentTime + 0.3); } return; }
    if (!cat || !merge() || mut || !FELURI['j-pana']) return;
    const y = scrijelit = { cat };
    desfa('j-pana-1').then(b => {
      if (!y.cat) return;
      const t = c.currentTime;
      y.s = c.createBufferSource();
      y.g = c.createGain();
      y.s.buffer = b;
      y.s.loop = true;
      y.g.gain.setValueAtTime(0, t);
      y.g.gain.setTargetAtTime(y.cat * 0.85, t, 0.014);
      y.s.connect(y.g);
      y.g.connect(efecte);
      y.s.start(t, Math.random() * b.duration * 0.9);
    }, () => {});
  }

  // ——— muzica ———
  // Fiecare piesă se întoarce singură la jumătatea ei, într-un loc unde nu se simte. Între faze, piesele se topesc una în alta.
  const REIA = { tabara: 1, culise: 1, momeala: 1 }; // acestea merg mai departe de unde au rămas; celelalte încep mereu de la capăt
  const ramas = {};
  let curge = null; // piesa de acum: { nume, s, g, start, dela }
  let cer = null; // ce s-a cerut ultima oară: { nume, volum }
  function undeE(x) {
    const [a, b] = PIESE[x.nume], t = Math.max(0, x.dela + c.currentTime - x.start); // oprită înainte să înceapă, rămâne la început
    return t < b ? t : a + (t - a) % (b - a);
  }
  function opreste(cat) {
    const x = curge;
    curge = null;
    if (!x) return;
    if (REIA[x.nume]) ramas[x.nume] = undeE(x);
    x.g.gain.cancelScheduledValues(c.currentTime);
    x.g.gain.setTargetAtTime(0, c.currentTime, cat / 3);
    x.s.stop(c.currentTime + cat * 1.6);
  }
  function muzica(nume, volum) { // fără nume, tace
    if (!ac()) return;
    cer = nume ? { nume, volum } : null;
    if (!nume) { opreste(1.2); return; }
    if (!merge()) return;
    if (curge && curge.nume === nume) { curge.g.gain.setTargetAtTime(volum, c.currentTime, 0.5); return; }
    desfa('m-' + nume).then(b => {
      if (!cer || cer.nume !== nume || (curge && curge.nume === nume)) return;
      opreste(1.5);
      const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + 0.03, dela = (REIA[nume] && ramas[nume]) || 0;
      s.buffer = b;
      s.loop = true;
      [s.loopStart, s.loopEnd] = PIESE[nume];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(cer.volum, t + (dela ? 1.4 : 0.08)); // de la capăt intră dintr-odată, cum a fost cântată
      s.connect(g);
      g.connect(cantec);
      s.start(t, dela);
      curge = { nume, s, g, start: t, dela };
    }, () => {});
  }

  // ——— animalele ———
  // La salut, fiecare animal își face glasul. Leul mai are și unul cu gura închisă, ca în groapa lui Daniel.
  const glas = (id, altfel, unde) => canta(altfel && FELURI[`a-${id}-mut`] ? `a-${id}-mut` : 'a-' + id, { tarie: 1.05, ton: 0.95 + Math.random() * 0.1, peste: 0.45, unde, cate: 8 });

  return {
    ac, merge, muzica, glas, pana,
    cand(f) { laPornire = f; },
    get mut() { return mut; },
    comuta() {
      mut = !mut;
      tine.pune('trei-fara-sunet', mut || null);
      if (general) general.gain.setTargetAtTime(mut ? 0 : 1, c.currentTime, 0.05);
      return mut;
    },
    scena: id => canta('s-' + id, { tarie: 1.15, peste: 0.3 }), // e un indiciu: trebuie auzit de toată lumea
    intra: () => canta('j-intra', { tarie: 0.5, ton: 0.9 + Math.random() * 0.25 }), // cineva a venit în tabără
    buton: () => canta('j-buton', { tarie: 0.4 }),
    porneste: () => canta('j-incepe', { tarie: 0.95, peste: 0.3 }),
    pagina: () => canta('j-pagina', { tarie: 0.6 }),
    vestitor: () => canta('j-porunca', { tarie: 0.75, peste: 0.4 }), // porunca regelui, chemarea
    bastonul: () => canta('j-bastonul', { tarie: 0.8, peste: 0.5 }), // o echipă urcă pe scenă
    ales: () => canta('j-gata', { tarie: 0.7 }), // s-a oprit cineva la sorți
    numara: () => canta('j-numara', { tarie: 0.9, peste: 0.5 }), // 3, 2, 1
    incepe: () => canta('j-incepe', { tarie: 0.9, peste: 0.4 }), // la muncă, mima!
    aprinde: () => canta('j-aprinde', { tarie: 0.95, peste: 0.45 }), // se aprinde vitraliul
    clopotel: () => canta('j-pas', { tarie: 0.65, peste: 0.6 }), // trece o fază
    sulul: () => canta('j-sul', { tarie: 0.9 }), // se desface un sul de pergament
    cuvant: () => canta('j-cuvant', { tarie: 0.8, peste: 0.55 }), // pana a terminat cuvântul: un acord de harpă
    gata: () => canta('j-gata', { tarie: 0.5, ton: 0.94 + Math.random() * 0.14 }), // cineva și-a terminat treaba
    piesa: () => canta('j-carte', { tarie: 0.7, ton: 0.94 + Math.random() * 0.12 }), // o carte ori un scut pus pe masă
    amesteca: () => canta('j-amesteca', { tarie: 0.8, peste: 0.6 }),
    tic: () => canta('j-tic', { tarie: 0.8 }),
    pacalit: () => canta('j-pacalit', { tarie: 0.8, peste: 0.4 }),
    duruit: () => canta('j-duruit', { tarie: 0.7, peste: 0.5 }),
    adevarata: () => canta('j-adevarata', { tarie: 1, peste: 0.15 }),
    punct: i => canta('j-punct', { tarie: 0.55, ton: [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888][Math.min(6, i || 0)] }), // câte o treaptă mai sus
    fanfara: () => canta('j-fanfara', { tarie: 0.95, peste: 0.12 }),
    aplauze: n => canta(n < 6 ? 'j-aplauze-mic' : 'j-aplauze-mare', { tarie: Math.min(1, 0.45 + n / 24), ton: 0.96 + Math.random() * 0.08 }),
  };
})();
