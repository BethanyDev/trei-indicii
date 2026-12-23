'use strict';
// Legătura cu serverul local („npm start”): ecranul și telefoanele vorbesc cu calculatorul prin Wi-Fi, fără internet.
// Site-ul de pe internet folosește în locul ei legatura-online.js, cu aceleași funcții.
const LEGATURA = (() => {
  let cheie = new URLSearchParams(location.search).get('cheie');
  let fluxEcran = null;
  let fluxJucator = null;
  let jucator = null; // { sesiune, h } cât e deschisă pagina unui jucător

  async function pregateste() {
    let r = null;
    try { r = await fetch('api/info'); } catch (e) { r = null; }
    if (!r || !r.ok) throw eroarea('Nu găsesc jocul. Verifică dacă ești pe același Wi-Fi cu calculatorul.', 'I can’t find the game. Check that you are on the same Wi-Fi as the computer.');
    return r.json();
  }

  // ——— ecranul mare ———
  async function deschideEcran(h) {
    if (fluxEcran) fluxEcran.close();
    // Pe calculatorul gazdei cerem mereu cheia de acum: după o repornire a jocului, cea veche nu mai merge.
    try {
      const r = await fetch('api/gazda/cheie');
      if (r.ok) cheie = (await r.json()).cheie;
    } catch (e) { /* jocul încă nu răspunde; reîncercăm mai jos */ }
    const flux = fluxEcran = new EventSource('api/flux/ecran?cheie=' + encodeURIComponent(cheie || ''));
    flux.addEventListener('stare', e => { h.legat(true); h.stare(JSON.parse(e.data)); });
    for (const nume of ['aplauze', 'sunet', 'salut']) flux.addEventListener(nume, e => h[nume](JSON.parse(e.data)));
    flux.onopen = () => h.legat(true);
    flux.onerror = () => {
      h.legat(false);
      if (flux.readyState === EventSource.CLOSED) setTimeout(() => deschideEcran(h), 2000);
    };
  }

  // ——— telefonul ———
  function deschideJucator(sesiune, h) {
    inchideJucator();
    jucator = { sesiune, h };
    const flux = fluxJucator = new EventSource(`api/flux/jucator?id=${encodeURIComponent(sesiune.id)}&token=${encodeURIComponent(sesiune.token)}`);
    flux.addEventListener('stare', e => { h.legat(true); h.stare(JSON.parse(e.data)); });
    flux.addEventListener('necunoscut', e => {
      let motiv = null;
      try { motiv = JSON.parse(e.data).motiv; } catch (err) { motiv = null; }
      inchideJucator();
      h.necunoscut(motiv);
    });
    flux.onopen = () => h.legat(true);
    flux.onerror = () => h.legat(false);
  }

  function inchideJucator() {
    if (fluxJucator) fluxJucator.close();
    fluxJucator = null;
    jucator = null;
  }

  // Când telefonul se trezește, ne legăm din nou dacă legătura s-a pierdut între timp.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && jucator && (!fluxJucator || fluxJucator.readyState === EventSource.CLOSED)) {
      deschideJucator(jucator.sesiune, jucator.h);
    }
  });

  async function posteaza(url, date, antet) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(antet || {}) }, body: JSON.stringify(date || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw eroarea(j.eroare || 'Nu merge legătura cu jocul.', j.error || (j.eroare ? '' : 'The connection to the game is not working.'));
    return j;
  }

  return {
    camera: null,
    online: false,
    rol: () => (/\/ecran\/?$/.test(location.pathname) ? 'ecran' : 'telefon'),
    adresaProba: nr => `./?telefon=proba${nr}&l=${limbaDeAcum()}`,
    codQR: l => 'qr.svg?l=' + l,
    pregateste,
    normalizeazaCod: t => t,
    deschideEcran,
    comanda: (nume, date) => posteaza('api/gazda/' + nume, date, { 'x-cheie': cheie || '' }),
    intra: (nume, animal) => posteaza('api/intra', { nume, animal }),
    deschideJucator,
    inchideJucator,
    trimite: (s, tip, date) => posteaza('api/actiune', { id: s.id, token: s.token, tip, date }),
  };
})();
