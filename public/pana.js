'use strict';
// Sulul și pana. Orice mesaj al jocului stă pe un sul de pergament, iar o pană îl scrie sub ochii sălii.
//   sul(clasa, …)           sulul cu ce e scris pe el; se desface singur când apare
//   banda(clasa, …)         o fâșie de pergament cu capete de rândunică, pentru nume scurte
//   PANA.scrie(ce, o)       texte de citit: literele apar pe măsură ce trece pana. ce: un element ori mai multe, la rând
//   PANA.cuvant(el, o)      un cuvânt mare, tras din condei: fiecare literă urmează drumul pe care l-ar face mâna
// O singură pană scrie odată: ce se cere cât e ocupată așteaptă la rând. Dacă pagina nu mai are elementul, îl sare.
const sul = (clasa, ...copii) => h('div', { class: 'sul ' + (clasa || '') }, h('i', { class: 'pergament' }), h('i', { class: 'capat st' }), h('i', { class: 'capat dr' }), h('div', { class: 'scris' }, copii));
const banda = (clasa, ...copii) => h('p', { class: 'banda ' + (clasa || '') }, copii);

const PANA = (() => {
  const FARA = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); // cine a cerut liniște vede textul gata scris
  const inPagina = el => document.documentElement.contains(el);
  let coada = []; // ce mai e de scris; primul e cel de acum
  let deodata = []; // mesajele scurte, scrise fără pană, în același timp cu ea
  let pana = null, merge = false, laSunet = () => {}, suna = 0;
  const loc = { x: 0, y: 0, o: 0, h: 0, din: null }; // unde e pana

  function sunet(cat) { if (cat !== suna) { suna = cat; laSunet(cat); } } // cât de tare scârțâie: 0 = deloc
  function desenulPenei() {
    if (!pana) { pana = imagine('sul/pana', 'pana'); document.body.appendChild(pana); }
    return pana;
  }
  function pornesteBucla() { if (!merge) { merge = true; requestAnimationFrame(bucla); } }

  // ——— textele de citit ———
  // Cât se scrie, fiecare literă stă în căsuța ei; la sfârșit textul redevine cum era.
  function desface(el) {
    const litere = [], schimbate = [];
    (function intra(n) {
      for (const x of Array.from(n.childNodes)) {
        if (x.nodeType === 3) {
          const buc = document.createDocumentFragment();
          for (const l of Array.from(x.data)) {
            if (/[\s\u2060]/.test(l)) { buc.appendChild(document.createTextNode(l)); if (litere.length && /\s/.test(l)) litere[litere.length - 1].spatiu = true; continue; }
            const s = document.createElement('span');
            s.className = 'scr';
            s.textContent = l;
            buc.appendChild(s);
            litere.push({ el: s, l });
          }
          const noi = Array.from(buc.childNodes);
          if (!noi.length) continue;
          n.replaceChild(buc, x);
          schimbate.push([x, noi]);
        } else if (x.nodeType === 1) {
          if (/^(IMG|svg|CANVAS)$/i.test(x.nodeName) || x.classList.contains('om') || x.classList.contains('pavaza')) { x.classList.add('scr'); litere.push({ el: x, l: '' }); } else intra(x);
        }
      }
    })(el);
    return { litere, aduna() {
      for (const [x, noi] of schimbate) if (noi[0].parentNode) { noi[0].parentNode.insertBefore(x, noi[0]); for (const y of noi) y.remove(); }
      for (const l of litere) l.el.classList.remove('scr', 'da');
    } };
  }
  function planul(t) { // când se scrie fiecare literă: pe lățimea ei, cu un răgaz la virgulă și la capăt de rând
    const { litere, aduna } = desface(t.el), f = parseFloat(getComputedStyle(t.el).fontSize) || 16;
    t.el.classList.remove('nescris');
    let c = 0, y0 = null;
    for (const l of litere) {
      const r = l.el.getBoundingClientRect();
      l.x = r.left; l.w = r.width; l.y = r.bottom - r.height * 0.2;
      if (y0 !== null && Math.abs(l.y - y0) > f * 0.7) c += 90;
      y0 = l.y;
      l.de = c;
      c += Math.max(0.24, Math.min(1.1, r.width / f)) * 2000 / t.iute;
      l.pana = c;
      if (l.spatiu) c += 700 / t.iute;
      if (/[,;:]/.test(l.l)) c += 50; else if (/[.!?…]/.test(l.l)) c += 110;
    }
    const k = Math.min(1, t.cel_mult / Math.max(1, c));
    for (const l of litere) { l.de *= k; l.pana *= k; }
    Object.assign(t, { litere, aduna, f, k: 0, durata: c * k, sus: window.pageYOffset || 0 });
  }
  function scrieLitere(t, trecut) { // întoarce true când a terminat
    const l = t.litere;
    while (t.k < l.length && trecut >= l[t.k].pana) l[t.k++].el.classList.add('da');
    if (t.k >= l.length) return true;
    const x = l[t.k], sus = trecut < x.de, p = Math.min(1, Math.max(0, (trecut - x.de) / Math.max(1, x.pana - x.de)));
    if (p > 0.45) x.el.classList.add('da');
    if (!t.singur) muta(x.x + x.w * p, x.y - t.f * (0.04 + 0.3 * Math.abs(Math.sin(trecut / 23))) + t.sus - (window.pageYOffset || 0), t.f * 4, sus);
    return false;
  }

  // ——— cuvântul tras din condei ———
  // Drumul mâinii se află din literă: litera desenată se subțiază până rămâne doar firul din mijlocul trăsăturilor, iar firul se
  // parcurge cum ar scrie-o un om. Merge cu orice literă, din orice alfabet. Totul e în em, față de linia pe care stă litera.
  const M = 96, MARG = 20, SUS = 130, INALT = 180, drumuri = new Map();
  function drumul(l, font) {
    const cheie = font + '|' + l;
    if (drumuri.has(cheie)) return drumuri.get(cheie);
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), scrie = () => { g.font = font.replace('$', M + 'px'); };
    scrie();
    const w = Math.ceil(g.measureText(l).width) + 2 * MARG, n = w * INALT;
    cv.width = w; cv.height = INALT;
    scrie();
    g.fillText(l, MARG, SUS);
    const d = g.getImageData(0, 0, w, INALT).data, p = new Uint8Array(n), gros = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i % w; p[i] = d[4 * i + 3] > 115 && x > 1 && x < w - 2 && i > 2 * w && i < n - 2 * w ? 1 : 0; }
    // cât de groasă e trăsătura în fiecare loc
    for (let i = 0; i < n; i++) gros[i] = p[i] ? 1e3 : 0;
    for (let i = w + 1; i < n - w - 1; i++) if (p[i]) gros[i] = Math.min(gros[i], gros[i - 1] + 1, gros[i - w] + 1, gros[i - w - 1] + 1.414, gros[i - w + 1] + 1.414);
    for (let i = n - w - 2; i > w; i--) if (p[i]) gros[i] = Math.min(gros[i], gros[i + 1] + 1, gros[i + w] + 1, gros[i + w + 1] + 1.414, gros[i + w - 1] + 1.414);
    // bucățile literei: întâi trupul, apoi semnele de deasupra ori de dedesubt
    const buc = new Int16Array(n), mari = [];
    for (let i = 0; i < n; i++) {
      if (!p[i] || buc[i]) continue;
      const nr = mari.length + 1, st = [i];
      let cate = 0;
      buc[i] = nr;
      while (st.length) { const j = st.pop(); cate++; for (const q of [j - 1, j + 1, j - w, j + w, j - w - 1, j - w + 1, j + w - 1, j + w + 1]) if (p[q] && !buc[q]) { buc[q] = nr; st.push(q); } }
      mari.push([nr, cate]);
    }
    // subțierea (Zhang și Suen)
    const inel = i => [p[i - w], p[i - w + 1], p[i + 1], p[i + w + 1], p[i + w], p[i + w - 1], p[i - 1], p[i - w - 1]];
    for (let mai = true; mai;) {
      mai = false;
      for (const pas of [0, 1]) {
        const jos = [];
        for (let i = w + 1; i < n - w - 1; i++) {
          if (!p[i]) continue;
          const v = inel(i);
          let b = 0, a = 0;
          for (let k = 0; k < 8; k++) { b += v[k]; if (!v[k] && v[(k + 1) & 7]) a++; }
          if (b < 2 || b > 6 || a !== 1) continue;
          if (pas ? (v[0] && v[2] && v[6]) || (v[0] && v[4] && v[6]) : (v[0] && v[2] && v[4]) || (v[2] && v[4] && v[6])) continue;
          jos.push(i);
        }
        for (const i of jos) p[i] = 0;
        if (jos.length) mai = true;
      }
    }
    // firul se parcurge de la capătul cel mai din stânga-sus; la răscruce, tot înainte
    const JUR = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1], fir = [];
    const capat = i => { const v = inel(i); let a = 0; for (let k = 0; k < 8; k++) if (!v[k] && v[(k + 1) & 7]) a++; return a <= 1; };
    const rang = i => (i / w | 0) + (i % w) * 0.8;
    for (const [nr] of mari.sort((a, b) => b[1] - a[1])) {
      const puncte = [], trecut = new Uint8Array(n), ale = [];
      for (let i = 0; i < n; i++) if (p[i] && buc[i] === nr) puncte.push(i);
      if (!puncte.length) { // un punct prea mic ca să mai rămână ceva din el
        for (let i = 0; i < n; i++) if (buc[i] === nr) puncte.push(i);
        const m = puncte[puncte.length >> 1];
        fir.push([[m % w, m / w | 0, 4], [m % w + 1, m / w | 0, 4]]);
        continue;
      }
      puncte.sort((a, b) => rang(a) - rang(b));
      for (;;) {
        let i = puncte.find(q => !trecut[q] && capat(q));
        if (i === undefined) i = puncte.find(q => !trecut[q]);
        if (i === undefined) break;
        const cale = [i];
        trecut[i] = 1;
        for (;;) {
          const x = i % w, y = i / w | 0, z = cale[Math.max(0, cale.length - 7)], dx = x - z % w, dy = y - (z / w | 0), lung = Math.hypot(dx, dy) || 1;
          let bun = -1, cat = -9;
          for (const q of JUR) {
            const j = i + q;
            if (!p[j] || trecut[j]) continue;
            const ex = j % w - x, ey = (j / w | 0) - y, s = cale.length < 3 ? -ex * 0.3 + ey : (ex * dx + ey * dy) / lung / Math.hypot(ex, ey);
            if (s > cat) { cat = s; bun = j; }
          }
          if (bun < 0) break;
          for (const q of JUR) { const j = i + q; if (p[j] && j !== bun && JUR.includes(bun - j)) trecut[j] = 1; } // colțurile în trepte
          trecut[bun] = 1;
          cale.push(i = bun);
        }
        ale.push(cale);
      }
      for (const cale of ale) {
        if (cale.length < 9 && ale.length > 1) continue; // un ciot rămas din subțiere
        if (rang(cale[cale.length - 1]) < rang(cale[0]) - 12) cale.reverse();
        const t = [];
        for (let k = 0; k < cale.length; k += 3) { // netezit și mai rar
          let x = 0, y = 0, c = 0;
          for (let q = Math.max(0, k - 2); q <= Math.min(cale.length - 1, k + 2); q++) { x += cale[q] % w; y += cale[q] / w | 0; c++; }
          t.push([x / c, y / c, gros[cale[k]]]);
        }
        const u = cale[cale.length - 1];
        t.push([u % w, u / w | 0, gros[u]]);
        fir.push(t);
      }
    }
    const r = fir.map(t => t.map(([x, y, g1]) => [(x + 0.5 - MARG) / M, (y + 0.5 - SUS) / M, g1 / M]));
    drumuri.set(cheie, r);
    return r;
  }
  const fontul = st => `${st.fontWeight} $ ${st.fontFamily}`;
  // Drumurile se caută dinainte, câte o literă odată, ca ecranul să nu se oprească în loc când vine rândul cuvântului.
  function pregateste(el) {
    if (FARA || !el) return;
    const font = fontul(getComputedStyle(el)), l = Array.from(new Set(el.textContent)).filter(x => x.trim());
    (function una() { const x = l.shift(); if (x && inPagina(el)) { try { drumul(x, font); } catch (e) { return; } setTimeout(una, 8); } })();
  }
  function incepeCuvantul(t) {
    const el = t.el, st = getComputedStyle(el), f = parseFloat(st.fontSize), font = fontul(st), R = el.getBoundingClientRect();
    const linia = document.createElement('span'); // stă pe linia de scris: așa aflăm unde e
    linia.className = 'linia-de-scris';
    el.appendChild(linia);
    const y0 = linia.getBoundingClientRect().bottom;
    linia.remove();
    const locuri = [], raza = document.createRange();
    (function intra(n) {
      if (n.nodeType === 3) { let k = 0; for (const l of Array.from(n.data)) { raza.setStart(n, k); raza.setEnd(n, k += l.length); const r = raza.getBoundingClientRect(); if (l.trim() && r.width) locuri.push({ l, x: r.left }); } } else for (const x of Array.from(n.childNodes)) intra(x);
    })(el);
    const m = f * 0.45, dpr = Math.min(window.devicePixelRatio || 1, 4096 / (R.width + 2 * m)), foaie = () => { const c = document.createElement('canvas'); c.width = Math.ceil((R.width + 2 * m) * dpr); c.height = Math.ceil((R.height + 2 * m) * dpr); return c; };
    const vaz = foaie(), masca = foaie(), tinta = foaie(), g = vaz.getContext('2d'), gm = masca.getContext('2d'), gt = tinta.getContext('2d');
    // pe foi, x e cel din fereastră, iar y se măsoară de la linia de scris: 0 e chiar ea
    for (const c of [gm, gt]) { c.setTransform(dpr, 0, 0, dpr, (m - R.left) * dpr, (m - R.top + y0) * dpr); c.font = font.replace('$', f + 'px'); c.lineCap = c.lineJoin = 'round'; }
    const cerneala = st.color, prima = getComputedStyle(el, '::first-letter').color || cerneala;
    let k = 0;
    for (const x of locuri) { gt.fillStyle = k ? cerneala : prima; if (/[^„"'(«]/.test(x.l)) k++; gt.fillText(x.l, x.x, 0); }
    // toate trăsăturile, cap la cap; între ele pana se ridică și sare mai repede
    const pasi = [];
    let c = 0, vechi = null;
    for (const x of locuri) {
      let d = [];
      try { d = drumul(x.l, font); } catch (e) { /* litera apare dintr-odată */ }
      for (const cale of d) {
        const q = cale.map(([a, b, r]) => [x.x + a * f, b * f, r * f]);
        if (vechi) { c += 0.05 * f + Math.hypot(q[0][0] - vechi[0], q[0][1] - vechi[1]) * 0.28; }
        for (let i = 1; i < q.length; i++) { const lung = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); pasi.push({ a: q[i - 1], b: q[i], de: c, pana: c += lung }); }
        vechi = q[q.length - 1];
      }
      if (pasi.length) (pasi[pasi.length - 1].gata = pasi[pasi.length - 1].gata || []).push(x); else pasi.push({ a: [x.x, 0, 1], b: [x.x, 0, 1], de: c, pana: c += 1, gata: [x] });
    }
    vaz.className = 'condei';
    vaz.style.cssText = `left:${-m}px;top:${-m}px;width:${vaz.width / dpr}px;height:${vaz.height / dpr}px`;
    el.classList.remove('nescris');
    el.classList.add('se-trage');
    el.appendChild(vaz);
    Object.assign(t, { f, pasi, k: 0, lung: c, y0, durata: t.durata || Math.max(900, Math.min(2500, 420 + locuri.length * 235)), aduna() { vaz.remove(); el.classList.remove('se-trage'); },
      deseneaza() { g.globalCompositeOperation = 'copy'; g.drawImage(masca, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(tinta, 0, 0); },
      trage(a, b, r) { gm.lineWidth = r * 2.5 + f * 0.012; gm.beginPath(); gm.moveTo(a[0], a[1]); gm.lineTo(b[0], b[1]); gm.stroke(); },
      umple(x) { gm.lineWidth = 2 / dpr; gm.fillText(x.l, x.x, 0); gm.strokeText(x.l, x.x, 0); } });
  }
  function scrieCuvantul(t, trecut) {
    const la = Math.min(1, trecut / t.durata) * t.lung;
    let v = null, sus = false;
    while (t.k < t.pasi.length && t.pasi[t.k].pana <= la) { const s = t.pasi[t.k++]; t.trage(s.aici || s.a, s.b, s.b[2]); v = s.b; if (s.gata) s.gata.forEach(t.umple); }
    const s = t.pasi[t.k];
    if (s) {
      if (la > s.de) { const p = (la - s.de) / (s.pana - s.de || 1), aici = [s.a[0] + (s.b[0] - s.a[0]) * p, s.a[1] + (s.b[1] - s.a[1]) * p]; t.trage(s.aici || s.a, aici, s.b[2]); s.aici = v = aici; } else {
        const u = t.pasi[t.k - 1], p = u ? (la - u.pana) / (s.de - u.pana || 1) : 1; // în aer, spre trăsătura următoare
        v = u ? [u.b[0] + (s.a[0] - u.b[0]) * p, u.b[1] + (s.a[1] - u.b[1]) * p - Math.sin(p * Math.PI) * t.f * 0.06] : s.a;
        sus = true;
      }
    }
    t.deseneaza();
    if (v) muta(v[0], v[1] + t.y0, t.f * 4, sus);
    return !s;
  }

  // ——— mișcarea penei ———
  function muta(x, y, inalt, sus) { loc.spre = { x, y, sus }; loc.h = Math.min(inalt, (parseFloat(document.documentElement.style.fontSize) || 24) * 15.5); }
  function asaza(dt, scrie) {
    const p = desenulPenei(), s = loc.spre;
    if (scrie && s) { // vine repede la locul ei, apoi îl urmează fidel
      const departe = Math.hypot(s.x - loc.x, s.y - loc.y);
      if (!loc.o && !loc.vine) { loc.x = s.x + loc.h * 0.3; loc.y = s.y - loc.h * 0.35; loc.vine = true; }
      const q = departe > loc.h * 0.35 ? 1 - Math.exp(-dt / 38) : 1 - Math.exp(-dt / 9);
      loc.x += (s.x - loc.x) * q;
      loc.y += (s.y - loc.y) * q;
      loc.o = Math.min(1, loc.o + dt / 130);
    } else if (loc.o > 0) { // a terminat: se ridică și pleacă
      loc.x += dt * loc.h * 0.0011;
      loc.y -= dt * loc.h * 0.0014;
      loc.o = Math.max(0, loc.o - dt / 260);
      if (!loc.o) loc.vine = false;
    }
    p.style.opacity = loc.o.toFixed(2);
    if (!loc.o) return false;
    const w = loc.h * 2 / 3, unghi = Math.sin(performance.now() / 61) * (scrie ? 2.2 : 0) - 4;
    p.style.width = w.toFixed(1) + 'px';
    p.style.transform = `translate3d(${(loc.x - w * 0.1).toFixed(1)}px, ${(loc.y - loc.h * 0.95).toFixed(1)}px, 0) rotate(${unghi.toFixed(2)}deg)`;
    return true;
  }

  function incepe(t, acum) {
    t.start = acum;
    try { if (t.mare) incepeCuvantul(t); else planul(t); } catch (e) { // orice ar fi, textul trebuie să se vadă
      if (t.aduna) t.aduna();
      t.el.classList.remove('nescris', 'se-trage');
      t.stricat = true;
    }
  }
  function termina(t) {
    if (t.aduna) t.aduna();
    t.el.classList.remove('nescris', 'se-trage');
    t.gata();
  }
  let inainte = 0;
  function bucla(acum) {
    const dt = Math.min(60, acum - inainte || 16);
    inainte = acum;
    deodata = deodata.filter(t => {
      if (acum < t.cand) return true;
      if (!inPagina(t.el)) return false;
      if (!t.start) incepe(t, acum);
      if (!t.stricat && !scrieLitere(t, acum - t.start)) return true;
      termina(t);
      return false;
    });
    let t = coada[0], scrie = false;
    while (t && !inPagina(t.el)) { coada.shift(); t = coada[0]; }
    if (t && acum >= t.cand) {
      if (!t.start) incepe(t, acum + (loc.o ? 90 : 0));
      const gata = t.stricat || ((t.mare ? scrieCuvantul : scrieLitere)(t, Math.max(0, acum - t.start)) && acum >= t.start);
      scrie = !gata;
      if (gata) { coada.shift(); termina(t); }
    }
    sunet(!scrie || acum < t.start || t.tacut ? 0 : !t.mare ? 0.55 : loc.spre && loc.spre.sus ? 0.1 : 1);
    const sevede = asaza(dt, scrie);
    if (coada.length || deodata.length || sevede) requestAnimationFrame(bucla); else { merge = false; if (pana) { pana.remove(); pana = null; loc.spre = null; } }
  }

  // o: dupa = peste câte milisecunde începe; iute = câte litere pe secundă; cel_mult = cât poate ține; tacut = fără sunet;
  // singur = fără pană, în același timp cu restul; gata = ce se face când s-a terminat
  function pune1(el, mare, o) {
    const t = { el, mare, cand: performance.now() + (o.dupa || 0), iute: o.iute || 46, cel_mult: o.cel_mult || 2300, durata: mare ? o.durata : 0, tacut: !!o.tacut, singur: !!o.singur, gata: o.gata || (() => {}) };
    lasa(el);
    if (FARA || !el.textContent.trim()) { t.gata(); return; }
    el.classList.add('nescris');
    (o.singur ? deodata : coada).push(t);
    inainte = inainte && merge ? inainte : performance.now();
    pornesteBucla();
  }
  function lasa(el) { // ce era în lucru la elementul acesta se termină pe loc
    for (const t of coada.concat(deodata)) if (t.el === el && t.start && t.aduna) t.aduna();
    coada = coada.filter(t => t.el !== el);
    deodata = deodata.filter(t => t.el !== el);
    el.classList.remove('nescris', 'se-trage');
  }
  return {
    scrie(ce, o = {}) {
      const l = (Array.isArray(ce) ? ce : [ce]).filter(Boolean);
      l.forEach((el, i) => pune1(el, false, { ...o, dupa: i ? 0 : o.dupa, gata: i === l.length - 1 ? o.gata : null }));
    },
    cuvant(el, o = {}) { pune1(el, true, o); },
    pregateste, lasa,
    // Schimbă ce scrie într-un loc și lasă pana să scrie din nou.
    rescrie(el, copii, o) { lasa(el); pune(el, copii); this.scrie(el, o); },
    cand(f) { laSunet = f; },
    get scrie_acum() { return coada.length > 0; },
  };
})();
