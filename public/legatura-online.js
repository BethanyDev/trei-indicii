'use strict';
// Legătura prin internet, pentru site-ul de pe GitHub Pages. Are aceleași funcții ca legatura-locala.js.
//
// Ecranul mare ține jocul în browserul lui: motorul (joc.js) rulează acolo. Telefoanele îi trimit mesaje
// printr-un server MQTT public, iar ecranul le răspunde tot pe acolo. Fiecare mesaj e criptat cu o cheie
// făcută din codul camerei, care stă doar în codul QR: serverul public duce mesajele, dar nu le poate citi.
const LEGATURA = (() => {
  // Serverele publice, în ordinea în care le încercăm. Ecranul rămâne pe primul care merge;
  // telefoanele le caută pe toate și rămân pe cel prin care le răspunde ecranul.
  const SERVERE = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  // Câte mesaje pe secundă lasă un server de la un singur ecran; ce trece peste se pierde. EMQX lasă 10,
  // HiveMQ a dus 200 deodată (măsurat pe 22 decembrie 2026).
  const PE_SECUNDA = { 'broker.emqx.io': 9 };
  const ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // fără 0/O și 1/I/L, ca să nu se încurce
  const LUNGIME_COD = 8;
  const CHEIE_SALVARE = 'trei-gazda';
  const VARSTA_SALVARE = 12 * 3600 * 1000; // jocul salvat pe ecran se reia doar în aceeași zi
  const VERSIUNE = (document.currentScript && new URL(document.currentScript.src).searchParams.get('v')) || '';

  const codare = new TextEncoder();
  const decodare = new TextDecoder();
  const hex = b => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  const aleatoriu = n => crypto.getRandomValues(new Uint8Array(n));
  const stai = ms => new Promise(gata => setTimeout(gata, ms));

  function verificaBrowserul() {
    if (!window.crypto || !crypto.subtle || !window.WebSocket || !window.TextEncoder) {
      throw eroarea('Browserul acesta nu poate juca. Deschide pagina în Chrome ori Safari, la adresa cu https.', 'This browser can’t play the game. Open the page in Chrome or Safari, at the https address.');
    }
  }

  function incarcaScripturi(nume) {
    return Promise.all(nume.map(n => new Promise((gata, esec) => {
      const s = document.createElement('script');
      s.src = n + (VERSIUNE ? '?v=' + VERSIUNE : '');
      s.async = false; // se rulează în ordinea în care le-am pus
      s.onload = gata;
      s.onerror = () => esec(eroarea('Nu pot încărca jocul. Verifică internetul și reîncarcă pagina.', 'I can’t load the game. Check the internet connection and reload the page.'));
      document.head.append(s);
    })));
  }

  // ——— codul camerei ———
  function codNou() {
    let cod = '';
    while (cod.length < LUNGIME_COD) {
      for (const x of aleatoriu(16)) if (x < 248 && cod.length < LUNGIME_COD) cod += ALFABET[x % ALFABET.length];
    }
    return cod;
  }
  function normalizeazaCod(text) {
    const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return c.length === LUNGIME_COD && [...c].every(x => ALFABET.includes(x)) ? c : null;
  }
  const arataCod = c => c.slice(0, 4) + '-' + c.slice(4);

  // Din cod facem cheia de criptare și numele „camerei” de pe serverul public. Derivarea e lentă
  // (PBKDF2) ca un străin să nu poată încerca toate codurile.
  async function derivaCamera(cod) {
    const material = await crypto.subtle.importKey('raw', codare.encode(cod), 'PBKDF2', false, ['deriveBits']);
    const biti = new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: codare.encode('trei-indicii/v1'), iterations: 100000 }, material, 384));
    const cheie = await crypto.subtle.importKey('raw', biti.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { cheie, subiect: 'trei-indicii/v1/' + hex(biti.slice(32, 48)) };
  }

  // Strânge și desface (gzip). Telefoanele mai vechi de 2023 pot să nu știe; ele primesc mesajele nestrânse.
  const treci = async (flux, date) => new Uint8Array(await new Response(new Blob([date]).stream().pipeThrough(flux)).arrayBuffer());
  const strange = typeof CompressionStream === 'function' ? date => treci(new CompressionStream('gzip'), date) : null;
  const desface = typeof DecompressionStream === 'function' ? date => treci(new DecompressionStream('gzip'), date) : null;

  async function cripteaza(cheie, mesaj, strans) {
    const iv = aleatoriu(12);
    let text = codare.encode(JSON.stringify(mesaj));
    if (strans) text = await strange(text);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cheie, text));
    const p = new Uint8Array(12 + ct.length);
    p.set(iv);
    p.set(ct, 12);
    return p;
  }

  async function decripteaza(cheie, date, strans) {
    if (date.length < 29) throw new Error('mesaj prea scurt');
    const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: date.subarray(0, 12) }, cheie, date.subarray(12));
    return JSON.parse(decodare.decode(strans ? await desface(text) : text));
  }

  // Criptarea e asincronă; trecem totul printr-o coadă, ca mesajele să plece și să fie citite în ordine.
  let coada = Promise.resolve();
  function inOrdine(f) {
    coada = coada.then(f).catch(e => console.warn(e));
  }

  // ——— un client MQTT mic (versiunea 3.1.1, prin WebSocket, doar QoS 0) ———
  function lungimeVariabila(n) {
    const o = [];
    do {
      let b = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) b |= 128;
      o.push(b);
    } while (n > 0);
    return o;
  }
  function sir(text) {
    const b = codare.encode(text);
    return [b.length >> 8, b.length & 255, ...b];
  }
  const pachet = (antet, corp) => new Uint8Array([antet, ...lungimeVariabila(corp.length), ...corp]);

  class Mqtt {
    constructor(url, laMesaj) {
      this.url = url;
      this.laMesaj = laMesaj;
      this.laInchidere = null;
      this.ws = null;
      this.deschis = false;
      this.tampon = new Uint8Array(0);
      this.idPachet = 0;
      this.abonari = new Map();
      this.puls = null;
      this.auzit = 0; // când am auzit ultima oară serverul
      this.semn = 0; // când am trimis semnul de viață la care încă n-a răspuns
    }

    conecteaza(timpMaxim = 8000) {
      return new Promise((gata, esec) => {
        let terminat = false;
        const termina = eroare => {
          if (terminat) return;
          terminat = true;
          clearTimeout(ceas);
          if (eroare) { this.inchide(); esec(eroare); } else gata();
        };
        const ceas = setTimeout(() => termina(new Error('Serverul nu răspunde.')), timpMaxim);
        try {
          this.ws = new WebSocket(this.url, ['mqtt']);
        } catch (e) {
          termina(e);
          return;
        }
        this.ws.binaryType = 'arraybuffer';
        // CONNECT: protocolul „MQTT” 3.1.1, sesiune curată, semn de viață la cel mult 60 s
        this.ws.onopen = () => this.ws.send(pachet(0x10, [0, 4, 77, 81, 84, 84, 4, 2, 0, 60, ...sir('tri' + hex(aleatoriu(10)))]));
        this.ws.onmessage = e => this.primeste(new Uint8Array(e.data), termina);
        this.ws.onerror = () => termina(new Error('Serverul nu se poate deschide.'));
        this.ws.onclose = () => {
          const era = this.deschis;
          this.deschis = false;
          clearInterval(this.puls);
          termina(new Error('Serverul a închis legătura.'));
          if (era && this.laInchidere) this.laInchidere();
        };
      });
    }

    primeste(bucata, termina) {
      this.auzit = Date.now();
      this.semn = 0;
      const t = new Uint8Array(this.tampon.length + bucata.length);
      t.set(this.tampon);
      t.set(bucata, this.tampon.length);
      this.tampon = t;
      for (;;) {
        if (this.tampon.length < 2) return;
        let lungime = 0;
        let factor = 1;
        let i = 1;
        let b;
        do {
          if (i >= this.tampon.length) return;
          b = this.tampon[i++];
          lungime += (b & 127) * factor;
          factor *= 128;
        } while ((b & 128) && i < 5);
        if (this.tampon.length < i + lungime) return;
        const tip = this.tampon[0] >> 4;
        const steaguri = this.tampon[0] & 15;
        const corp = this.tampon.slice(i, i + lungime);
        this.tampon = this.tampon.slice(i + lungime);
        if (tip === 2) { // CONNACK
          if (corp[1] === 0) {
            this.deschis = true;
            this.puls = setInterval(() => this.bate(), 5000);
            termina();
          } else termina(new Error('Serverul a refuzat legătura.'));
        } else if (tip === 3) { // PUBLISH
          const lt = (corp[0] << 8) | corp[1];
          const subiect = decodare.decode(corp.subarray(2, 2 + lt));
          const start = 2 + lt + (((steaguri >> 1) & 3) ? 2 : 0);
          try { this.laMesaj(subiect, corp.slice(start), this); } catch (e) { console.error(e); }
        } else if (tip === 9) { // SUBACK
          const id = (corp[0] << 8) | corp[1];
          const a = this.abonari.get(id);
          if (a) {
            this.abonari.delete(id);
            if (corp.subarray(2).includes(0x80)) a.esec(new Error('Serverul n-a primit abonarea.')); else a.gata();
          }
        }
      }
    }

    aboneaza(subiecte) {
      const id = (this.idPachet++ % 65535) + 1;
      return new Promise((gata, esec) => {
        this.abonari.set(id, { gata, esec });
        setTimeout(() => { if (this.abonari.delete(id)) esec(new Error('Abonarea nu răspunde.')); }, 8000);
        this.trimite(pachet(0x82, [id >> 8, id & 255, ...subiecte.flatMap(s => [...sir(s), 0])]));
      });
    }

    publica(subiect, date) {
      const s = sir(subiect);
      const antet = [0x30, ...lungimeVariabila(s.length + date.length)];
      const p = new Uint8Array(antet.length + s.length + date.length);
      p.set(antet);
      p.set(s, antet.length);
      p.set(date, antet.length + s.length);
      this.trimite(p);
    }

    trimite(p) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(p);
    }

    // O legătură poate muri fără să se închidă (s-a schimbat Wi-Fi-ul, calculatorul s-a trezit din somn). Dacă
    // serverul tace și nu răspunde nici la semnul de viață, o socotim pierdută; altfel am aștepta minute întregi.
    bate() {
      const t = Date.now();
      if (t - this.auzit < 5000) return;
      if (!this.semn) {
        this.semn = t;
        this.trimite(new Uint8Array([0xC0, 0]));
      } else if (t - this.semn > 9000) {
        const f = this.laInchidere;
        this.inchide();
        if (f) f();
      }
    }

    inchide() {
      this.laInchidere = null;
      this.deschis = false;
      clearInterval(this.puls);
      if (!this.ws) return;
      try {
        if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xE0, 0]));
        this.ws.close();
      } catch (e) { /* era deja închis */ }
    }
  }

  // Un server public răspunde uneori abia după câteva secunde ori deloc, deși altă legătură, pornită puțin mai
  // târziu, merge din prima. Dacă răspunsul întârzie, mai pornim una alături și o păstrăm pe prima care merge.
  async function deschideLegatura(url, subiecte, laMesaj, timpMaxim, maiTrebuie = () => true) {
    const pornite = [];
    let buna = null;
    const una = async intarziere => {
      await stai(intarziere);
      if (buna || !maiTrebuie()) throw new Error('Nu mai trebuie.');
      const m = new Mqtt(url, laMesaj);
      pornite.push(m);
      await m.conecteaza(timpMaxim);
      await m.aboneaza(subiecte);
      buna = buna || m;
    };
    try {
      await Promise.any([0, 1500, 5000].map(una));
    } finally {
      for (const m of pornite) if (m !== buna) m.inchide();
    }
    return buna;
  }

  // ——— ecranul mare: aici se joacă jocul ———
  let joc = null;
  let EroareJoc = Error;
  let istoric = null;
  let cod = null;
  let camera = null;
  let mqttEcran = null;
  let indexServer = 0;
  let esecuri = 0;
  let ecran = null; // funcțiile paginii: stare, aplauze, sunet, salut, legat, mutat
  let oprit = false;
  const sesiuneEcran = hex(aleatoriu(4));
  const clienti = new Map(); // telefoanele: id client → { jucator, legat, vazut, ultima, n, desface }
  const scosi = new Set();

  async function pregatesteEcran() {
    verificaBrowserul();
    await incarcaScripturi(['istoric.js', 'surori.js', 'joc.js', 'qrcode.js']);
    EroareJoc = TREI.joc.EroareJoc;
    const { Istoric, depozitBrowser } = TREI.istoric;
    istoric = new Istoric(depozitBrowser('trei-istoric'));
    joc = new TREI.joc.Joc({ istoric });
    let salvat = null;
    try { salvat = JSON.parse(localStorage.getItem(CHEIE_SALVARE) || 'null'); } catch (e) { salvat = null; }
    if (salvat && Date.now() - salvat.la < VARSTA_SALVARE && normalizeazaCod(salvat.cod)) {
      cod = salvat.cod;
      try {
        joc.reia(salvat.joc);
      } catch (e) {
        console.warn('Nu am putut relua jocul salvat; încep unul nou.', e);
        joc = new TREI.joc.Joc({ istoric });
      }
    } else {
      cod = codNou();
    }
    camera = await derivaCamera(cod);
    salveazaAcum();
    return { adresa: (baza().host + baza().pathname).replace(/\/$/, ''), cod: arataCod(cod) };
  }
  // Adresa din codul QR: codul camerei (stă după #, deci nu ajunge la niciun server) și limba ecranului, dacă nu e româna.
  const baza = () => new URL('./', location.href);
  const adresaJucatorilor = l => baza().href + (l === 'ro' ? '' : '?l=' + l) + '#' + cod;
  const codQR = l => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(QR_SVG(adresaJucatorilor(l), { margin: 1, errorCorrectionLevel: 'M', color: { dark: '#17121c', light: '#f4eddd' } }));

  function deschideEcran(h) {
    ecran = h;
    joc.on('schimbare', laSchimbare);
    for (const nume of ['aplauze', 'sunet', 'salut']) joc.on(nume, x => { if (!oprit) ecran[nume](x); });
    preiaFila();
    conecteazaEcran();
    setInterval(verificaTelefoane, 5000);
    addEventListener('pagehide', () => { salveazaAcum(); istoric.salveaza(); });
    laSchimbare();
  }

  let programat = false;
  function laSchimbare() {
    if (programat || oprit) return;
    programat = true;
    setTimeout(() => {
      programat = false;
      if (oprit) return;
      ecran.stare(joc.vedereEcran());
      for (const [c, x] of clienti) if (x.jucator && x.legat && !deAnuntat.has(c)) deAnuntat.set(c, false);
      trimiteCeAsteapta();
      programeazaSalvarea();
    }, 0);
  }

  // Jocul se salvează în browser, ca o reîncărcare a paginii să nu-l piardă.
  let timerSalvare = null;
  function programeazaSalvarea() {
    if (!timerSalvare) timerSalvare = setTimeout(() => { timerSalvare = null; salveazaAcum(); }, 500);
  }
  function salveazaAcum() {
    if (oprit || !joc) return;
    try {
      localStorage.setItem(CHEIE_SALVARE, JSON.stringify({ la: Date.now(), cod, joc: joc.instantaneu() }));
    } catch (e) {
      console.warn('Nu am putut salva jocul în browser.', e);
    }
  }

  async function conecteazaEcran() {
    if (oprit) return;
    let m;
    try {
      m = await deschideLegatura(SERVERE[indexServer], [camera.subiect + '/s'], laMesajEcran, Math.min(6000 + 2000 * esecuri, 14000));
    } catch (e) {
      ecran.legat(false);
      esecuri++;
      indexServer = (indexServer + 1) % SERVERE.length;
      setTimeout(conecteazaEcran, Math.min(500 * esecuri, 3000));
      return;
    }
    if (oprit) { m.inchide(); return; }
    esecuri = 0;
    mqttEcran = m;
    m.laInchidere = () => {
      mqttEcran = null;
      ecran.legat(false);
      setTimeout(conecteazaEcran, 1000);
    };
    ecran.legat(true);
    // Ce s-a schimbat cât n-am avut legătură nu a ajuns la telefoane. Le strigăm pe toate, iar cele care ne aud
    // cer pe loc starea întreagă, fără să mai aștepte bătaia următoare.
    for (const x of clienti.values()) x.ultima = null;
    laSchimbare();
    if (strange) trimiteAcum('/t', [['*', { t: 'aici' }]], true).catch(e => console.warn(e));
  }

  // ——— ecranul către telefoane ———
  // Tot ce așteaptă să plece intră într-un singur plic, același pentru toate telefoanele, și fiecare își ia din el
  // ce-i al lui. Stările seamănă atât de mult între ele, încât plicul strâns cântărește cât una singură: pe internet
  // slab contează mult, iar pe un server care lasă puține mesaje pe secundă, fără plic nu s-ar putea juca.
  // Întâi se pun răspunsurile, apoi ora ecranului, apoi stările. Ora și starea se scriu abia la plecare, deci sunt noi.
  const raspunsuri = []; // [telefonul, mesajul]
  const deCeas = new Map(); // telefonul care a întrebat cât e ora → când a plecat și când a sosit întrebarea
  const deAnuntat = new Map(); // telefonul care așteaptă starea → i-o trimitem chiar dacă e aceeași?
  const plecate = []; // când au plecat mesajele din ultima secundă
  let trimit = false;

  function catre(c, mesaj) {
    raspunsuri.push([c, mesaj]);
    trimiteCeAsteapta();
  }

  function urmatorul() {
    if (raspunsuri.length) return raspunsuri.shift();
    for (;;) {
      const din = deCeas.size ? deCeas : deAnuntat;
      if (!din.size) return null;
      const [c, ce] = din.entries().next().value;
      din.delete(c);
      // cât a stat întrebarea la rând nu se pune la drum, altfel telefonul și-ar potrivi greșit ceasul
      const mesaj = din === deCeas ? { t: 'ceas', t0: ce.t0 + Date.now() - ce.sosit, acum: Date.now() } : stareNoua(c, ce);
      if (mesaj) return [c, mesaj];
    }
  }

  async function trimiteCeAsteapta() {
    if (trimit) return;
    trimit = true;
    while (!oprit && (raspunsuri.length || deCeas.size || deAnuntat.size)) {
      try {
        const ms = catMaiAstept();
        if (ms) { await stai(ms); continue; }
        const plic = [];
        let singur = null; // pentru un telefon care nu știe să desfacă plicul
        for (let x; !singur && (x = urmatorul());) if (strange && (clienti.get(x[0]) || {}).desface) plic.push(x); else singur = x;
        if (plic.length > 1) await trimiteAcum('/t', plic, true);
        for (const [c, mesaj] of [...(plic.length === 1 ? plic : []), ...(singur ? [singur] : [])]) await trimiteAcum('/c/' + c, mesaj, false);
      } catch (e) {
        console.warn(e);
      }
    }
    trimit = false;
  }

  async function trimiteAcum(unde, mesaj, strans) {
    if (!mqttEcran) return;
    const date = await cripteaza(camera.cheie, mesaj, strans);
    if (!mqttEcran) return;
    mqttEcran.publica(camera.subiect + unde, date);
    plecate.push(Date.now());
  }

  function catMaiAstept() {
    const limita = mqttEcran && PE_SECUNDA[new URL(mqttEcran.url).hostname];
    const t = Date.now();
    while (plecate.length && t - plecate[0] >= 1050) plecate.shift();
    return limita && plecate.length >= limita ? 1050 - (t - plecate[0]) : 0;
  }

  function laMesajEcran(subiect, date, prin) {
    if (oprit || subiect !== camera.subiect + '/s' || (mqttEcran && prin !== mqttEcran)) return;
    inOrdine(async () => {
      let m;
      try { m = await decripteaza(camera.cheie, date); } catch (e) { return; } // mesaj străin ori stricat
      if (!oprit && m && typeof m.c === 'string' && /^[a-z0-9]{8,40}$/i.test(m.c)) trateazaMesaj(m);
    });
  }

  function trateazaMesaj(m) {
    const acum = Date.now();
    let x = clienti.get(m.c);
    if (!x) {
      if (clienti.size >= 300) return;
      x = { jucator: null, legat: false, vazut: acum, ultima: null, n: 0 };
      clienti.set(m.c, x);
    }
    x.vazut = acum;
    const raspunde = r => catre(m.c, { ...r, cerere: m.cerere });
    try {
      switch (m.t) {
        case 'ceas':
          x.desface = !!m.z;
          deCeas.set(m.c, { t0: m.t0, sosit: acum });
          if (m.id) leaga(m.c, x, m.id, m.token, !!m.complet);
          trimiteCeAsteapta();
          return;
        case 'intra': {
          const p = joc.adaugaJucator({ nume: m.nume, animal: m.animal });
          raspunde({ t: 'ok', id: p.id, token: p.token });
          return;
        }
        case 'actiune': {
          const p = autentificat(m);
          raspunde({ t: 'ok', ...joc.actiune(p.id, String(m.tip || ''), m.date) });
          return;
        }
        default:
      }
    } catch (e) {
      if (!(e instanceof EroareJoc)) console.error(e);
      raspunde({ t: 'eroare', ...(e instanceof EroareJoc ? { mesaj: e.message, en: e.en } : { mesaj: 'Ceva n-a mers. Încearcă din nou.', en: 'Something went wrong. Try again.' }) });
    }
  }

  function autentificat(m) {
    const p = joc.autentifica(m.id, m.token);
    if (!p) throw new EroareJoc('Nu te mai recunosc. Reîncarcă pagina.', 'I don’t recognize you any more. Reload the page.');
    return p;
  }

  // Un telefon cu sesiune e socotit prezent cât timp trimite semne de viață.
  function leaga(c, x, id, token, complet) {
    const p = joc.autentifica(id, token);
    if (!p) {
      if (x.legat) joc.deconectat(x.jucator);
      x.jucator = null;
      x.legat = false;
      catre(c, { t: 'necunoscut', motiv: scosi.has(id) ? 'scos' : null });
      return;
    }
    if (x.jucator !== p.id) {
      if (x.legat) joc.deconectat(x.jucator);
      x.jucator = p.id;
      x.legat = false;
    }
    if (!x.legat) {
      x.legat = true;
      x.ultima = null;
      joc.conectat(p.id); // schimbarea trimite și starea întreagă
    } else if (complet) {
      deAnuntat.set(c, true);
      trimiteCeAsteapta();
    }
  }

  // Ce vede acum telefonul; nimic, dacă știe deja.
  function stareNoua(c, oricum) {
    const x = clienti.get(c);
    if (!x || !x.jucator) return null;
    const v = joc.vedereJucator(x.jucator);
    if (!v) {
      x.jucator = null;
      x.legat = false;
      return { t: 'necunoscut', motiv: 'scos' };
    }
    const { acum, ...restul } = v;
    const k = JSON.stringify(restul);
    if (!oricum && k === x.ultima) return null;
    x.ultima = k;
    return { t: 'stare', s: sesiuneEcran, n: ++x.n, v };
  }

  function verificaTelefoane() {
    if (oprit) return;
    const acum = Date.now();
    for (const [c, x] of clienti) {
      if (x.legat && acum - x.vazut > 25000) {
        x.legat = false;
        joc.deconectat(x.jucator);
      }
      if (acum - x.vazut > 15 * 60000) clienti.delete(c);
    }
  }

  async function comanda(nume, date) {
    if (oprit || !joc) return;
    try {
      joc.comanda(nume, date);
      if (nume === 'scoate') scosi.add(String((date || {}).id || ''));
    } catch (e) {
      if (e instanceof EroareJoc) throw eroarea(e.message, e.en);
      console.error(e);
      throw eroarea('Ceva n-a mers. Încearcă din nou.', 'Something went wrong. Try again.');
    }
  }

  // Dacă ecranul se deschide și în altă filă, jocul trece în fila nouă, iar cea veche se oprește.
  function preiaFila() {
    if (!('BroadcastChannel' in window)) return;
    const canal = new BroadcastChannel('trei-ecran');
    const eu = hex(aleatoriu(6));
    canal.onmessage = e => {
      if (oprit || !e.data || !e.data.preiau || e.data.preiau === eu) return;
      oprit = true;
      joc.opreste();
      if (mqttEcran) mqttEcran.inchide();
      mqttEcran = null;
      ecran.mutat();
    };
    canal.postMessage({ preiau: eu });
  }

  // ——— telefonul ———
  let idClient = null;
  let aleasa = null; // legătura prin care vorbim cu ecranul
  let candidate = []; // legăturile încercate cât căutăm ecranul
  let ultimulSemn = 0; // când am auzit ultima oară de ecran
  let ultimaBataie = 0;
  let sesiuneJucator = null;
  let jucator = null; // funcțiile paginii: stare, necunoscut, legat
  let ultimaStare = { s: null, n: 0 };
  let stareCompleta = true; // cerem toată starea după ce ne legăm (din nou)
  let esantioane = [];
  const cereri = new Map();
  let nrCerere = 0;
  let asteptLegatura = [];

  async function pregatesteJucator() {
    verificaBrowserul();
    cod = normalizeazaCod(decodeURIComponent(location.hash.slice(1)));
    if (!cod) return { faraCod: true };
    api.camera = cod;
    camera = await derivaCamera(cod);
    idClient = 'c' + hex(aleatoriu(10));
    cauta();
    setInterval(() => bataie(false), 3000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      stareCompleta = true;
      if (aleasa) bataie(true); else cauta();
    });
    return { cod: arataCod(cod) };
  }

  // Căutăm ecranul pe toate serverele și rămânem pe cel prin care răspunde. De obicei e pe primul, așa că pe
  // celelalte pornim puțin mai târziu. Un server care n-a mers e încercat iar și iar, tot mai rar: poate fi
  // chiar cel pe care e ecranul.
  let cautare = 0; // a câta căutare e; una nouă le oprește pe cele vechi
  function cauta() {
    if (aleasa) return;
    for (const m of candidate) m.inchide();
    candidate = [];
    const asta = ++cautare;
    SERVERE.forEach((url, i) => cautaPe(url, asta, i * 1500));
  }

  async function cautaPe(url, asta, intarziere) {
    await stai(intarziere);
    for (let n = 0; asta === cautare; n++) {
      const m = await deschideLegatura(url, [camera.subiect + '/c/' + idClient, camera.subiect + '/t'], laMesajTelefon, 13000, () => asta === cautare).catch(() => null);
      if (asta !== cautare) { if (m) m.inchide(); return; }
      if (m) {
        const inchisa = new Promise(gata => { m.laInchidere = gata; });
        candidate.push(m);
        trimiteCeas(m);
        await Promise.race([inchisa, stai(Math.min(15000 * 2 ** n, 60000))]); // poate nu e aici ori nu s-a deschis încă
        if (m === aleasa) return;
        m.inchide();
        candidate = candidate.filter(x => x !== m);
      }
      await stai(Math.min(500 * 2 ** n, 10000));
    }
  }

  function bataie(imediat) {
    const t = Date.now();
    if (!aleasa) {
      for (const m of candidate) if (m.deschis) trimiteCeas(m);
      return;
    }
    if (imediat || t - ultimaBataie >= 9000) {
      ultimaBataie = t;
      trimiteCeas(aleasa);
    }
    if (t - ultimulSemn > 28000) pierde();
    else if (jucator && t - ultimulSemn > 18000) jucator.legat(false);
  }

  function trimiteCeas(m) {
    const mesaj = { t: 'ceas', t0: Date.now(), z: desface ? 1 : 0 };
    if (sesiuneJucator) {
      mesaj.id = sesiuneJucator.id;
      mesaj.token = sesiuneJucator.token;
      if (stareCompleta) { mesaj.complet = 1; stareCompleta = false; }
    }
    trimiteEcranului(m, mesaj);
  }

  function trimiteEcranului(m, mesaj) {
    inOrdine(async () => {
      const date = await cripteaza(camera.cheie, { ...mesaj, c: idClient });
      if (m && m.deschis) m.publica(camera.subiect + '/s', date);
    });
  }

  function laMesajTelefon(subiect, date, m) {
    const plic = subiect === camera.subiect + '/t';
    if (!plic && subiect !== camera.subiect + '/c/' + idClient) return;
    inOrdine(async () => {
      let mesaje;
      try {
        const d = await decripteaza(camera.cheie, date, plic);
        mesaje = plic ? d.filter(x => x[0] === idClient || x[0] === '*').map(x => x[1]) : [d];
      } catch (e) { return; }
      if (!aleasa && m.deschis && mesaje.length) adopta(m);
      if (m !== aleasa) return;
      ultimulSemn = Date.now();
      for (const x of mesaje) trateazaTelefon(x);
    });
  }

  function adopta(m) {
    aleasa = m;
    cautare++;
    for (const x of candidate) if (x !== m) x.inchide();
    candidate = [];
    m.laInchidere = () => { if (aleasa === m) pierde(); };
    stareCompleta = true;
    ultimaBataie = Date.now();
    // câteva măsurători de ceas, una după alta, ca numărătorile să se potrivească de la început
    for (const d of [0, 400, 900]) setTimeout(() => { if (aleasa === m) trimiteCeas(m); }, d);
    for (const f of asteptLegatura) f();
    asteptLegatura = [];
  }

  function pierde() {
    const m = aleasa;
    aleasa = null;
    if (m) m.inchide();
    if (jucator) jucator.legat(false);
    stareCompleta = true;
    setTimeout(cauta, 500);
  }

  function trateazaTelefon(m) {
    if (m.t === 'ceas') {
      potrivesteCeasul(m);
      if (jucator && ultimaStare.s) jucator.legat(true);
    } else if (m.t === 'stare') {
      if (!jucator || (m.s === ultimaStare.s && m.n <= ultimaStare.n)) return; // una veche, venită târziu
      ultimaStare = { s: m.s, n: m.n };
      jucator.legat(true);
      jucator.stare(m.v);
    } else if (m.t === 'aici') { // ecranul tocmai s-a legat din nou
      stareCompleta = true;
      ultimaBataie = Date.now();
      trimiteCeas(aleasa);
    } else if (m.t === 'necunoscut') {
      if (!jucator) return;
      const j = jucator;
      inchideJucator();
      j.necunoscut(m.motiv || null);
    } else if (m.t === 'ok' || m.t === 'eroare') {
      const c = cereri.get(m.cerere);
      if (!c) return;
      cereri.delete(m.cerere);
      clearTimeout(c.ceas);
      if (m.t === 'ok') c.gata(m); else c.esec(m.mesaj ? eroarea(m.mesaj, m.en) : eroarea('Nu a mers. Încearcă din nou.', 'That didn’t work. Try again.'));
    }
  }

  // Ceasul telefonului se potrivește cu al ecranului din drumul dus-întors cel mai scurt.
  function potrivesteCeasul(m) {
    const t1 = Date.now();
    const rtt = t1 - m.t0;
    if (!(rtt >= 0 && rtt < 10000) || typeof m.acum !== 'number') return;
    esantioane.push({ rtt, decalaj: m.acum + rtt / 2 - t1, la: t1 });
    esantioane = esantioane.filter(e => t1 - e.la < 5 * 60000).slice(-12);
    const celMaiBun = esantioane.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    seteazaDecalaj(celMaiBun.decalaj);
  }

  function asteaptaLegatura(ms) {
    if (aleasa) return Promise.resolve();
    return new Promise((gata, esec) => {
      const f = () => { clearTimeout(ceas); gata(); };
      const ceas = setTimeout(() => {
        asteptLegatura = asteptLegatura.filter(x => x !== f);
        esec(eroarea('Nu găsesc ecranul mare. Verifică dacă e deschis și dacă ai scanat codul de acum.', 'I can’t find the big screen. Check that it is open and that you scanned the current code.'));
      }, ms);
      asteptLegatura.push(f);
    });
  }

  async function cere(tip, date) {
    await asteaptaLegatura(15000);
    const cerere = 'r' + ++nrCerere;
    const prin = aleasa;
    return new Promise((gata, esec) => {
      const ceas = setTimeout(() => {
        cereri.delete(cerere);
        esec(eroarea('Ecranul mare nu răspunde. Încearcă din nou.', 'The big screen is not answering. Try again.'));
        if (aleasa === prin) pierde(); // îl căutăm iar, ca a doua atingere să ajungă
      }, 9000);
      cereri.set(cerere, { gata, esec, ceas });
      trimiteEcranului(aleasa, { t: tip, cerere, ...date });
    });
  }

  function deschideJucator(sesiune, h) {
    sesiuneJucator = { id: sesiune.id, token: sesiune.token };
    jucator = h;
    ultimaStare = { s: null, n: 0 };
    stareCompleta = true;
    if (aleasa) trimiteCeas(aleasa);
  }

  function inchideJucator() {
    sesiuneJucator = null;
    jucator = null;
  }

  const api = {
    camera: null,
    online: true,
    // Aceeași adresă e și ecran mare, și telefon: codul din QR (#…) înseamnă telefon.
    rol() {
      const q = new URLSearchParams(location.search);
      if (q.has('ecran')) return 'ecran';
      if (q.has('telefon') || normalizeazaCod(decodeURIComponent(location.hash.slice(1)))) return 'telefon';
      const degete = window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches;
      return degete && Math.min(screen.width, screen.height) < 600 ? 'telefon' : 'ecran';
    },
    adresaProba: nr => `./?telefon=proba${nr}&l=${limbaDeAcum()}#${cod}`,
    codQR,
    pregateste: rol => (rol === 'ecran' ? pregatesteEcran() : pregatesteJucator()),
    normalizeazaCod,
    deschideEcran,
    comanda,
    intra: async (nume, animal) => {
      const r = await cere('intra', { nume, animal });
      return { id: r.id, token: r.token, camera: cod };
    },
    deschideJucator,
    inchideJucator,
    trimite: (s, tip, date) => cere('actiune', { id: s.id, token: s.token, tip, date }),
  };
  return api;
})();
