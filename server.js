'use strict';
// Serverul local: ecranul mare (/ecran, doar de pe calculatorul gazdei) și pagina de telefon (/).
// Merge fără internet: telefoanele trebuie doar să fie în aceeași rețea Wi-Fi cu calculatorul.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const QRCode = require('qrcode');
const { Joc, EroareJoc } = require('./joc');
const { Istoric } = require('./istoric');

const PORT = Number(process.env.PORT) || 3000;
const VITEZA = Number(process.env.VITEZA) || 1;
const istoric = new Istoric(path.join(__dirname, 'date', 'istoric.json'));
const joc = new Joc({ istoric, viteza: VITEZA });
const CHEIE_GAZDA = crypto.randomBytes(16).toString('hex');

function adresaInRetea() {
  if (process.env.ADRESA) return process.env.ADRESA;
  const toate = Object.entries(os.networkInterfaces()).flatMap(([nume, l]) => (l || []).map(x => ({ nume, ...x })));
  const bune = toate.filter(x => x.family === 'IPv4' && !x.internal);
  const aleasa = bune.find(x => /^(en0|wlan|wl|wi-?fi|wireless)/i.test(x.nume)) ||
    bune.find(x => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)) || bune[0];
  return aleasa ? aleasa.address : 'localhost';
}
const ADRESA = adresaInRetea();
const URL_JOC = `http://${ADRESA}${PORT === 80 ? '' : ':' + PORT}/`;

const JS = 'text/javascript; charset=utf-8';
const FISIERE = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/ecran': ['public/index.html', 'text/html; charset=utf-8'],
  '/stil.css': ['public/stil.css', 'text/css; charset=utf-8'],
  '/comun.js': ['public/comun.js', JS],
  '/scena.js': ['public/scena.js', JS],
  '/pana.js': ['public/pana.js', JS],
  '/lista-sunete.js': ['public/lista-sunete.js', JS],
  '/sunet.js': ['public/sunet.js', JS],
  '/jucator.js': ['public/jucator.js', JS],
  '/ecran.js': ['public/ecran.js', JS],
  '/legatura.js': ['public/legatura-locala.js', JS],
  '/continut.js': ['continut.js', JS],
  '/carti.js': ['carti.js', JS],
};
// Imaginile, sunetele și fonturile: doar fișierele .webp din public/arta, .mp3 din public/sunete și .woff2 din
// public/litere, cu nume simple (litere, cifre, liniuțe), și iconițele.
const ARTA = /^\/(?:arta\/(?:(?:[a-z0-9-]+\/){0,2}[a-z0-9-]+\.webp|icoana-[a-z]+\.png)|sunete\/[a-z0-9-]+\.mp3|litere\/[a-z0-9-]+\.woff2)$/;
const TIPURI = { '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

const eLocal = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const cheieBuna = c => typeof c === 'string' && c.length === CHEIE_GAZDA.length &&
  crypto.timingSafeEqual(Buffer.from(c), Buffer.from(CHEIE_GAZDA));

// ——— fluxurile de evenimente (Server-Sent Events) ———
const ecrane = new Set();
const telefoane = new Map(); // id → Set(răspunsuri)

function trimite(res, eveniment, date) {
  res.write(`event: ${eveniment}\ndata: ${JSON.stringify(date)}\n\n`);
}

let programat = false;
joc.on('schimbare', () => {
  if (programat) return;
  programat = true;
  setImmediate(() => {
    programat = false;
    if (ecrane.size) {
      const v = joc.vedereEcran();
      for (const r of ecrane) trimite(r, 'stare', v);
    }
    for (const [id, set] of telefoane) {
      const v = joc.vedereJucator(id);
      for (const r of set) trimite(r, v ? 'stare' : 'necunoscut', v || { motiv: 'scos' });
    }
  });
});
// Aplauzele, sunetele și saluturile pleacă pe loc, fără starea întreagă.
for (const nume of ['aplauze', 'sunet', 'salut']) joc.on(nume, x => { for (const r of ecrane) trimite(r, nume, x); });
setInterval(() => {
  for (const r of ecrane) r.write(': ping\n\n');
  for (const set of telefoane.values()) for (const r of set) r.write(': ping\n\n');
}, 20000).unref();

function deschideFlux(req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 1500\n\n');
  req.socket.setNoDelay(true);
}

// ——— cereri ———
function citesteCorp(req) {
  return new Promise((gata, esec) => {
    let corp = '';
    req.setEncoding('utf8');
    req.on('data', bucata => {
      corp += bucata;
      if (corp.length > 8192) { esec(new EroareJoc('Cerere prea mare.', 'The request is too big.')); req.destroy(); }
    });
    req.on('end', () => {
      try { gata(corp ? JSON.parse(corp) : {}); } catch (e) { esec(new EroareJoc('Cerere stricată.', 'The request is broken.')); }
    });
    req.on('error', esec);
  });
}

function json(res, cod, date) {
  res.writeHead(cod, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(date));
}

function pagina(res, cod, text) {
  res.writeHead(cod, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:20px Georgia,serif;background:#17121c;color:#f4eddd;padding:2em">${text}</body>`);
}

const coduriQr = {}; // câte unul de fiecare limbă: telefonul care îl scanează începe în limba ecranului
async function qr(limba) {
  const l = limba === 'en' ? '?l=en' : '';
  if (!coduriQr[l]) coduriQr[l] = await QRCode.toString(URL_JOC + l, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#17121c', light: '#f4eddd' } });
  return coduriQr[l];
}

// Ce poate cere gazda de pe ecranul mare; restul îl judecă motorul, în `comanda`.
const COMENZI = new Set(['porneste', 'continua', 'pauza', 'timp', 'boti', 'faraboti', 'cate', 'ture', 'scoate', 'nou', 'iar', 'limba']);

async function trateaza(req, res) {
  const url = new URL(req.url, 'http://local');
  const cale = url.pathname;

  if (req.method === 'GET' && FISIERE[cale]) {
    if (cale === '/ecran' && !eLocal(req) && !cheieBuna(url.searchParams.get('cheie'))) {
      return pagina(res, 403, 'Ecranul mare se deschide doar de pe calculatorul care ține jocul.<br>Ca să joci, deschide <b>' + URL_JOC + '</b><br><br>The big screen only opens on the computer that runs the game.<br>To play, open <b>' + URL_JOC + '</b>');
    }
    const [fisier, tip] = FISIERE[cale];
    res.writeHead(200, { 'Content-Type': tip, 'Cache-Control': 'no-cache' });
    return fs.createReadStream(path.join(__dirname, fisier)).pipe(res);
  }
  if (req.method === 'GET' && ARTA.test(cale)) {
    return fs.readFile(path.join(__dirname, 'public', cale), (e, date) => {
      if (e) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TIPURI[path.extname(cale)], 'Cache-Control': 'max-age=600' }); // ca pe site; altfel telefoanele le-ar cere la fiecare fază
      res.end(date);
    });
  }
  if (req.method === 'GET' && cale === '/qr.svg') {
    res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-cache' });
    return res.end(await qr(url.searchParams.get('l')));
  }
  if (req.method === 'GET' && cale === '/api/info') return json(res, 200, { url: URL_JOC, adresa: URL_JOC.replace(/^http:\/\/|\/$/g, ''), viteza: VITEZA });
  if (req.method === 'GET' && cale === '/api/gazda/cheie') {
    return eLocal(req) ? json(res, 200, { cheie: CHEIE_GAZDA }) : json(res, 403, { eroare: 'Doar de pe calculatorul gazdei.', error: 'Only from the host’s computer.' });
  }

  if (req.method === 'GET' && cale === '/api/flux/ecran') {
    if (!cheieBuna(url.searchParams.get('cheie'))) return json(res, 403, { eroare: 'Cheie greșită.', error: 'Wrong key.' });
    deschideFlux(req, res);
    ecrane.add(res);
    trimite(res, 'stare', joc.vedereEcran());
    req.on('close', () => ecrane.delete(res));
    return undefined;
  }
  if (req.method === 'GET' && cale === '/api/flux/jucator') {
    const p = joc.autentifica(url.searchParams.get('id'), url.searchParams.get('token'));
    deschideFlux(req, res);
    if (!p) {
      trimite(res, 'necunoscut', {});
      return res.end();
    }
    if (!telefoane.has(p.id)) telefoane.set(p.id, new Set());
    telefoane.get(p.id).add(res);
    joc.conectat(p.id);
    trimite(res, 'stare', joc.vedereJucator(p.id));
    req.on('close', () => {
      const set = telefoane.get(p.id);
      if (set) { set.delete(res); if (!set.size) telefoane.delete(p.id); }
      joc.deconectat(p.id);
    });
    return undefined;
  }

  if (req.method === 'POST' && cale === '/api/intra') {
    const c = await citesteCorp(req);
    const p = joc.adaugaJucator({ nume: c.nume, animal: c.animal });
    return json(res, 200, { id: p.id, token: p.token });
  }
  if (req.method === 'POST' && cale === '/api/actiune') {
    const c = await citesteCorp(req);
    const p = joc.autentifica(c.id, c.token);
    if (!p) return json(res, 403, { eroare: 'Nu te mai recunosc. Reîncarcă pagina.', error: 'I don’t recognize you any more. Reload the page.' });
    return json(res, 200, joc.actiune(p.id, String(c.tip || ''), c.date));
  }
  const ruta = cale.match(/^\/api\/gazda\/([a-z]+)$/);
  if (req.method === 'POST' && ruta && COMENZI.has(ruta[1])) {
    const c = await citesteCorp(req);
    if (!cheieBuna(req.headers['x-cheie'])) return json(res, 403, { eroare: 'Doar gazda poate face asta.', error: 'Only the host can do that.' });
    joc.comanda(ruta[1], c);
    return json(res, 200, { ok: true });
  }
  return json(res, 404, { eroare: 'Nu există.', error: 'Not found.' });
}

const server = http.createServer((req, res) => {
  trateaza(req, res).catch(e => {
    if (e instanceof EroareJoc) return json(res, 400, { eroare: e.message, error: e.en });
    console.error(e);
    return json(res, 500, { eroare: 'Ceva n-a mers. Încearcă din nou.', error: 'Something went wrong. Try again.' });
  });
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`Portul ${PORT} e ocupat. Închide celălalt joc ori pornește cu alt port: PORT=3001 npm start`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\nJocul a pornit.\n');
  console.log(`  Ecranul mare, pe calculatorul acesta:  http://localhost:${PORT}/ecran`);
  console.log(`  Jucătorii intră de pe telefon:          ${URL_JOC}`);
  console.log('                                          (sau scanează codul QR de pe ecranul mare)');
  console.log(`  Ecranul mare de pe alt calculator:      ${URL_JOC}ecran?cheie=${CHEIE_GAZDA}`);
  if (VITEZA !== 1) console.log(`\n  Atenție: timpii sunt grăbiți de ${VITEZA} ori (VITEZA=${VITEZA}).`);
  console.log('\nOprește jocul cu Ctrl+C.\n');
});

function opreste() {
  istoric.salveaza();
  process.exit(0);
}
process.on('SIGINT', opreste);
process.on('SIGTERM', opreste);
