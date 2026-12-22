'use strict';
// Conținutul jocului, în afară de cărți (ele sunt în carti.js): animalele jucătorilor, breslele, luminile, sunetele,
// cuvintele jucătorilor de probă, toanele regelui, strigările vestitorului și tutorialul.
(function () {
const NODE = typeof module === 'object' && !!module.exports;

// Fiecare jucător își alege un animal. Toate au o poveste în Biblie.
const ANIMALE = [
  { id: 'magarita', e: '🫏', alt: '🐴', nume: 'Măgărița lui Balaam', poveste: 'A văzut îngerul înaintea stăpânului ei și a vorbit cu glas omenesc.', ref: 'Numeri 22' },
  { id: 'corb', e: '🐦', nume: 'Corbul lui Ilie', poveste: 'Îi aducea profetului pâine și carne, dimineața și seara.', ref: '1 Împărați 17' },
  { id: 'cocos', e: '🐓', nume: 'Cocoșul lui Petru', poveste: 'A cântat exact atunci când spusese Isus.', ref: 'Luca 22' },
  { id: 'porumbel', e: '🕊️', nume: 'Porumbelul lui Noe', poveste: 'S-a întors la corabie cu o frunză de măslin în cioc.', ref: 'Geneza 8' },
  { id: 'leu', e: '🦁', nume: 'Leul lui Daniel', poveste: 'Dumnezeu i-a închis gura, iar Daniel a ieșit din groapă fără nicio rană.', ref: 'Daniel 6' },
  { id: 'furnica', e: '🐜', nume: 'Furnica din Proverbe', poveste: 'Fără să aibă căpetenie, își strânge vara hrana pentru iarnă.', ref: 'Proverbe 6' },
  { id: 'camila', e: '🐪', nume: 'Cămila din urechea acului', poveste: 'Isus a spus că ea trece mai ușor prin urechea acului decât intră un bogat în Împărăția lui Dumnezeu.', ref: 'Matei 19' },
  { id: 'vultur', e: '🦅', nume: 'Vulturul din Isaia', poveste: 'Cei ce se încred în Domnul zboară ca vulturii.', ref: 'Isaia 40' },
  { id: 'oaie', e: '🐑', nume: 'Oaia pierdută', poveste: 'Păstorul a lăsat nouăzeci și nouă de oi ca s-o caute numai pe ea.', ref: 'Luca 15' },
  { id: 'berbec', e: '🐏', nume: 'Berbecul lui Avraam', poveste: 'Era prins cu coarnele într-un tufiș, exact când trebuia.', ref: 'Geneza 22' },
  { id: 'peste', e: '🐟', nume: 'Peștele lui Iona', poveste: 'L-a găzduit pe Iona trei zile și trei nopți, apoi l-a lăsat pe uscat.', ref: 'Iona 1–2' },
  { id: 'cal', e: '🐎', nume: 'Calul de foc', poveste: 'Un car de foc și cai de foc l-au despărțit pe Ilie de Elisei.', ref: '2 Împărați 2' },
  { id: 'cerb', e: '🦌', nume: 'Cerbul din Psalmi', poveste: 'Cum dorește el izvoarele de apă, așa Îl dorește sufletul pe Dumnezeu.', ref: 'Psalmul 42' },
  { id: 'albina', e: '🐝', nume: 'Albinele lui Samson', poveste: 'Samson a găsit la ele miere și a făcut din asta o ghicitoare.', ref: 'Judecători 14' },
  { id: 'ied', e: '🐐', nume: 'Iedul din Isaia', poveste: 'În împărăția păcii, pardosul se va culca lângă el.', ref: 'Isaia 11' },
  { id: 'behemot', e: '🦛', nume: 'Behemotul din Iov', poveste: 'Dumnezeu i-a arătat lui Iov cât de puternică e făptura aceasta.', ref: 'Iov 40' },
];

// Breslele: numele, culoarea și stema (desenată în 24×24, cu alb).
const BRESLE = [
  { nume: 'Pescarii', culoare: '#2f78b5', stema: '<path d="M2 12q7-8 14 0l6-5v10l-6-5q-7 8-14 0Z"/>' },
  { nume: 'Păstorii', culoare: '#4f8a45', stema: '<path d="M10 22V9a4 4 0 1 1 8 0v2" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>' },
  { nume: 'Zidarii', culoare: '#b4532f', stema: '<path d="M2 5h9v6H2zM13 5h9v6h-9zM7 13h10v6H7zM2 13h3v6H2zM19 13h3v6h-3z"/>' },
  { nume: 'Corăbierii', culoare: '#7a55ad', stema: '<path d="M2 16h20l-3 5H5zM11 2h2v13h-2zM14 4q7 4 7 10h-7zM10 6q-5 3-6 8h6z"/>' },
  { nume: 'Semănătorii', culoare: '#a97a10', stema: '<path d="M11 22V8h2v14zM12 1q4 3 0 8-4-5 0-8ZM5 6q6 0 6 6-6 0-6-6ZM19 6q-6 0-6 6 6 0 6-6ZM5 13q6 0 6 6-6 0-6-6ZM19 13q-6 0-6 6 6 0 6-6Z"/>' },
  { nume: 'Olarii', culoare: '#1d8379', stema: '<path d="M8 2h8v2.500q-1.500 1-1.500 3 5.500 2 5.500 7.500 0 4.500-4 7H8q-4-2.500-4-7 0-5.500 5.500-7.500 0-2-1.500-3Z"/>' },
];
// Când fiecare joacă singur, are culoarea lui (cel mult șapte jucători).
const CULORI_SINGUR = ['#2f78b5', '#4f8a45', '#b4532f', '#7a55ad', '#a97a10', '#1d8379', '#b03a6a'];

// Luminile scenei: se schimbă de pe telefonul unuia dintre colegii celui care mimează.
const CULORI = { 'roșu': '#d93a34', portocaliu: '#f0842c', galben: '#f5c842', verde: '#43a35f', albastru: '#3f86dc', violet: '#9159d0', alb: '#f3ecdc', negru: '#3a3247' };

// Cuvintele pe care le dau jucătorii de probă (și jocul, când cineva nu apucă) și la ce duc cu gândul.
// Aceleași motive sunt trecute la fiecare carte, în carti.js.
const CUVINTE = {
  Potop: { apa: 3, frica: 1 }, Răbdare: { asteptare: 3 }, Acasă: { casa: 3, impreuna: 1 }, Imposibil: { greu: 3, ciudat: 1 }, Vis: { odihna: 2, cer: 2, noapte: 1 }, Ascunziș: { ascuns: 3 }, Foame: { foame: 3 }, Furtună: { apa: 2, frica: 2, putere: 1 },
  Rușine: { ascuns: 2, ciudat: 1 }, Minune: { ciudat: 2, cer: 1, lumina: 2 }, Singur: { singur: 3 }, Dor: { singur: 2, asteptare: 2, casa: 1 }, Avere: { comoara: 3, ascuns: 1 }, Rege: { putere: 3 }, Mândrie: { putere: 2, ciudat: 2, comoara: 1 }, Prieteni: { impreuna: 3 },
  Somn: { odihna: 3, noapte: 1 }, Curaj: { curaj: 3 }, Drum: { drum: 3 }, Rătăcit: { singur: 2, drum: 2, frica: 1 }, Speranță: { lumina: 2, asteptare: 2 }, Jar: { caldura: 3, lumina: 1 }, Cadou: { comoara: 2, foame: 1, impreuna: 1 }, Zgomot: { putere: 2, frica: 1, curaj: 1 },
  Liniște: { odihna: 2, noapte: 2 }, Secret: { ascuns: 3, comoara: 1 }, Povară: { greu: 3 }, Frică: { frica: 3 }, Sus: { cer: 3 }, Nepotrivit: { ciudat: 3 }, Musafir: { casa: 2, impreuna: 2, ascuns: 1 }, Vecini: { casa: 1, impreuna: 2 }, Încăpățânat: { greu: 2, putere: 1 },
  Ospăț: { foame: 2, impreuna: 2 }, Grăbit: { drum: 2, frica: 1 }, Scânteie: { lumina: 2, caldura: 2 }, Adânc: { apa: 2, ascuns: 2 }, Pază: { noapte: 1, frica: 1, casa: 1, lumina: 1 }, Început: { lumina: 2, drum: 1, crestere: 1 }, Nădejde: { asteptare: 2, lumina: 1, cer: 1 },
  Sărbătoare: { bucurie: 3, impreuna: 1 }, Grădină: { crestere: 3 }, Primăvară: { crestere: 2, bucurie: 1, lumina: 1 }, Trudă: { munca: 3 }, Meșter: { munca: 2, casa: 1 }, Surpriză: { ciudat: 2, bucurie: 2 }, Belșug: { foame: 2, comoara: 1, crestere: 1 }, Plâns: { trist: 3, apa: 1 },
  Rămas: { trist: 2, singur: 1, drum: 1 }, Mic: { crestere: 1, ascuns: 1, curaj: 1 }, Uriaș: { putere: 2, frica: 1, greu: 1 }, Zbor: { cer: 3, bucurie: 1 }, Joacă: { bucurie: 3 }, Iarnă: { asteptare: 1, noapte: 1, ciudat: 1, odihna: 1 }, Rod: { crestere: 3, foame: 1 }, Greșeală: { ciudat: 1, trist: 1, greu: 1 },
  Podoabă: { comoara: 2, putere: 1 }, Port: { apa: 1, drum: 1, casa: 1, odihna: 1 }, Veghe: { noapte: 2, asteptare: 2 }, Iertare: { impreuna: 2, bucurie: 1, trist: 1 }, Dans: { bucurie: 2, impreuna: 1 }, Salvat: { bucurie: 1, apa: 1, curaj: 1, impreuna: 1 }, Gălăgie: { bucurie: 1, impreuna: 1, putere: 1 }, Leac: { crestere: 1, odihna: 1, bucurie: 1 },
};

// Sunetele de pe telefonul celui care face zgomotele scenei. Se aud în boxele ecranului mare (vezi public/sunet.js).
const SUNETE = [
  { id: 'apa', e: '🌊', nume: 'Valuri' }, { id: 'vant', e: '💨', nume: 'Vânt' }, { id: 'tunet', e: '⚡', nume: 'Tunet' },
  { id: 'foc', e: '🔥', nume: 'Foc' }, { id: 'pasari', e: '🐦', nume: 'Păsări' }, { id: 'raget', e: '🦁', nume: 'Răget' },
  { id: 'pasi', e: '👣', nume: 'Pași' }, { id: 'galop', e: '🐎', nume: 'Galop' }, { id: 'ciocan', e: '🔨', nume: 'Ciocan' },
  { id: 'toba', e: '🥁', nume: 'Tobă' }, { id: 'trambita', e: '🎺', nume: 'Trâmbiță' }, { id: 'clopot', e: '🔔', nume: 'Clopot' },
  { id: 'minune', e: '✨', nume: 'Minune' }, { id: 'bani', e: '💰', nume: 'Monede' }, { id: 'sforait', e: '😴', nume: 'Sforăit' },
];
// La ce sunete și la ce mișcări se gândesc jucătorii de probă, după motivele cărții.
const MOTIV_SUNET = {
  apa: ['apa'], asteptare: ['clopot', 'pasi'], casa: ['ciocan'], drum: ['pasi', 'galop'], cer: ['minune', 'pasari'], impreuna: ['pasi', 'clopot'], greu: ['toba', 'ciocan'], ciudat: ['minune', 'raget'],
  caldura: ['foc'], noapte: ['vant', 'sforait'], odihna: ['sforait'], lumina: ['minune', 'foc'], singur: ['vant'], ascuns: ['pasi', 'ciocan'], frica: ['tunet', 'raget'], putere: ['trambita', 'toba'],
  foame: ['ciocan', 'pasi'], curaj: ['toba', 'trambita'], comoara: ['bani'], trist: ['vant', 'clopot'], bucurie: ['trambita', 'pasari'], munca: ['ciocan'], crestere: ['pasari'],
};
const MOTIV_POZA = {
  apa: 'vasleste', asteptare: 'asculta', casa: 'cutie', drum: 'paseste', cer: 'numara', impreuna: 'imbratiseaza', greu: 'impinge', ciudat: 'danseaza', caldura: 'sufla', noapte: 'orbit', odihna: 'doarme', lumina: 'lumina',
  singur: 'trist', ascuns: 'furisat', frica: 'inapoi', putere: 'mandru', foame: 'mananca', curaj: 'arunca', comoara: 'cauta', trist: 'trist', bucurie: 'sare', munca: 'sapa', crestere: 'creste',
};

// Toanele regelui: din tura a doua, fiecare echipă care urcă pe scenă primește una.
//   la: pe cine privește (mima, sunetul, cuvântul ori toată scena); t: cum se spune; ex: cuvinte pentru jucătorii de probă.
//   Restul sunt reguli pe care le ține jocul singur (joc.js), ori felul în care joacă actorul desenat (marioneta.js).
const TOANE = [
  { id: 'incet', la: 'mima', t: 'Totul se joacă cu încetinitorul.', ritm: 0.45 },
  { id: 'repede', la: 'mima', t: 'Totul se joacă pe fugă.', ritm: 2 },
  { id: 'maini', la: 'mima', t: 'Se mișcă doar mâinile. Restul trupului e de piatră.', doarMaini: true },
  { id: 'faramaini', la: 'mima', t: 'Mâinile stau la spate.', faraMaini: true },
  { id: 'spate', la: 'mima', t: 'Se joacă cu spatele la public.' },
  { id: 'picior', la: 'mima', t: 'Se joacă într-un picior.' },
  { id: 'scaun', la: 'mima', t: 'Se joacă de pe un scaun.' },
  { id: 'statuie', la: 'mima', t: 'O singură statuie. Nimic nu mișcă.', poze: 1 },
  { id: 'treistatui', la: 'mima', t: 'Trei statui, una după alta.', poze: 3 },
  { id: 'gheata', la: 'mima', t: 'Scena e de gheață.' },
  { id: 'armura', la: 'mima', t: 'Se joacă într-o armură de o sută de kilograme.', ritm: 0.6 },
  { id: 'vant', la: 'mima', t: 'Pe scenă suflă un vânt puternic.', vant: true },
  { id: 'regesc', la: 'mima', t: 'Se joacă regește, cu mare plictiseală.', ritm: 0.7 },
  { id: 'suta', la: 'mima', t: 'Se joacă la vârsta de o sută de ani.', ritm: 0.6 },
  { id: 'gaina', la: 'mima', t: 'Totul se joacă găinește, cu aripi cu tot.' },
  { id: 'somn', la: 'mima', t: 'Se joacă pe jumătate în somn.', ritm: 0.6 },
  { id: 'varfuri', la: 'mima', t: 'Se joacă pe vârfuri, să nu se trezească nimeni.' },
  { id: 'targ', la: 'mima', t: 'Se joacă la fel ca la târg: cartea trebuie vândută.' },
  { id: 'dirijor', la: 'mima', t: 'Se joacă de parcă în sală ar fi un cor de dirijat.' },
  { id: 'obiect', la: 'mima', t: 'Se joacă folosind un obiect luat din sală.' },
  { id: 'faraRas', la: 'mima', t: 'Pe scenă nu se râde. Nici măcar nu se zâmbește.' },
  { id: 'frig', la: 'mima', t: 'Pe scenă e un frig cumplit.' },
  { id: 'dans', la: 'mima', t: 'Totul se dansează.' },
  { id: 'furnica', la: 'mima', t: 'Se joacă de parcă totul ar fi cât o furnică.' },
  { id: 'urias', la: 'mima', t: 'Se joacă de parcă totul ar fi cât un munte.' },
  { id: 'barca', la: 'mima', t: 'Scena e o barcă pe furtună.' },
  { id: 'coada', la: 'mima', t: 'Povestea se joacă de la coadă la cap.', invers: true },
  { id: 'umbra', la: 'mima', t: 'Încă un coleg stă în spate și copiază tot, cu o clipă întârziere.' },
  { id: 'sala', la: 'sunet', t: 'Sunetele le face toată sala, cu gura!', sala: true },
  { id: 'unsunet', la: 'sunet', t: 'Un singur fel de sunet, de câte ori vreți.', unSunet: true },
  { id: 'bis', la: 'scena', t: 'La sfârșit, bis: totul încă o dată, de două ori mai repede!', bis: true },
  { id: 'bis2', la: 'scena', t: 'La sfârșit, bis: totul încă o dată, de două ori mai repede!', bis: true },
  { id: 'mancare', la: 'cuvant', t: 'Cuvântul e ceva de mâncare.', ex: ['Ciorbă', 'Colac', 'Smochine', 'Miere', 'Turtă', 'Struguri'] },
  { id: 'miros', la: 'cuvant', t: 'Cuvântul e un miros.', ex: ['Fum', 'Pâine', 'Ploaie', 'Lavandă', 'Mucegai', 'Rășină'] },
  { id: 'poc', la: 'cuvant', t: 'Cuvântul e un zgomot, ca „poc” ori „sfârr”.', ex: ['Poc', 'Sfârr', 'Pâș', 'Buf', 'Țac', 'Vâjj'] },
  { id: 'vreme', la: 'cuvant', t: 'Cuvântul e o vreme: ceață, viscol, arșiță…', ex: ['Ceață', 'Viscol', 'Arșiță', 'Burniță', 'Furtună', 'Senin'] },
  { id: 'meserie', la: 'cuvant', t: 'Cuvântul e o meserie.', ex: ['Paznic', 'Pescar', 'Brutar', 'Dirijor', 'Vameș', 'Croitor'] },
  { id: 'litera', la: 'cuvant', t: 'Cuvântul începe cu litera {L}.', litera: true },
  { id: 'scurt', la: 'cuvant', t: 'Cuvântul are cel mult trei litere.', maxLitere: 3, ex: ['Dor', 'Foc', 'Lac', 'Vis', 'Jar', 'Sus', 'Pod', 'Noi'] },
  { id: 'inventat', la: 'cuvant', t: 'Cuvântul e inventat pe loc și nu există în dicționar.', ex: ['Zgrumbă', 'Plimbărac', 'Tristolici', 'Lumizbor', 'Bufnel', 'Năvălog'] },
  { id: 'bunica', la: 'cuvant', t: 'Cuvântul e unul pe care îl spunea bunica.', ex: ['Măiculiță', 'Laviță', 'Hărnicuță', 'Cufăr', 'Broboadă', 'Drăguță'] },
  { id: 'bucatarie', la: 'cuvant', t: 'Cuvântul e un lucru din bucătărie.', ex: ['Oală', 'Strecurătoare', 'Cuptor', 'Polonic', 'Sită', 'Ulcior'] },
  { id: 'diminutiv', la: 'cuvant', t: 'Cuvântul e un diminutiv, ca „norișor” ori „necăjel”.', ex: ['Norișor', 'Necăjel', 'Drumeag', 'Luminiță', 'Căsuță', 'Fricuță'] },
];

// Ce strigă vestitorul cât urcă echipa pe scenă.
const STRIGARI = [
  'Faceți loc, oameni buni: vine teatrul în târg!', 'Gurile închise, ochii deschiși!', 'Bilete nu mai sunt. Scaune, nici atât.', 'Actorii au repetat zile întregi. Adică deloc.',
  'Trupa a jucat și la curtea regelui. O singură dată.', 'Decorul s-a pierdut pe drum. Au rămas talentul și curajul.', 'Dacă nu pricepeți nimic, aplaudați: poate era artă.', 'Se caută critici de teatru. Plata: un covrig.',
  'Florile se aruncă pe scenă fără ghiveci.', 'Cine ghicește se laudă. Cine nu ghicește zice că era prea ușor.', 'Fierarul a lăsat ciocanul, brutarul a lăsat pâinea: toți se uită încoace.', 'Să se audă musca! Apoi, sunetele.',
  'Nu dați de mâncare actorilor în timpul spectacolului.', 'Ultima trupă a primit drept plată o gâscă. Gâsca a plecat prima.', 'Primul rând să nu se sperie. Ultimul, nici atât.', 'Regele intră fără bilet, dar stă în picioare.',
  'Orice asemănare cu un actor adevărat e întâmplătoare.', 'Cine a venit să doarmă să se trezească: începe!', 'Să lăsăm cuvintele la garderobă.', 'Moara s-a oprit, ca să vadă și morarul.',
];

// Tutorialul de la începutul fiecărui meci: un spectacol de probă, de vreo 50 de secunde. Pașii (în milisecunde) îi
// știu și motorul, și ecranul, și telefoanele: mima, ajutoarele, momelile, votul, punctele, povestea, încălzirea.
const TUTORIAL = [6800, 11200, 6400, 11000, 9200, 5200, 9500];
// Ce scrie la fiecare pas, pe ecran și pe telefoane. Fraze scurte: se citesc o singură dată, din fundul sălii.
const SPUNE = {
  echipe: [
    ['Un om din echipă vede o carte cu un desen și o mimează. Fără vorbe!'],
    ['Colegii lui n-au văzut cartea. Ghicesc și ajută de pe telefon:'],
    ['După mimă, celelalte echipe pun lângă ea cărți false, ca să vă păcălească: momelile.'],
    ['Care e cartea adevărată? Votați acum, pe telefon!', 'E doar de probă. În joc, votează toți în afară de cine a mimat.'],
    ['Ai găsit cartea? Un punct pentru echipa ta și unul pentru echipa care a mimat.', 'Te-a păcălit o momeală? Punctul e al echipei care a pus-o.'],
    ['Nu trebuie să știi Biblia: povestea cărții vine la sfârșit.'],
    ['Încălzirea! Toată lumea în picioare. Mimați, toți odată:'],
  ],
  singuri: [
    ['Cineva vede o carte cu un desen și o mimează. Fără vorbe!'],
    ['Un ajutor, care n-a văzut cartea, ghicește și dă de pe telefon:'],
    ['După mimă, ceilalți pun lângă ea cărți false, ca să vă păcălească: momelile.'],
    ['Care e cartea adevărată? Votați acum, pe telefon!', 'E doar de probă. În joc, votează toți în afară de cine a mimat.'],
    ['Ai găsit cartea? Un punct pentru tine și câte unul pentru cei doi de pe scenă.', 'Te-a păcălit o momeală? Punctul e al celui care a pus-o.'],
    ['Nu trebuie să știi Biblia: povestea cărții vine la sfârșit.'],
    ['Încălzirea! Toată lumea în picioare. Mimați, toți odată:'],
  ],
};
// Câte un exemplu pe meci: cartea, momelile, cum o joacă actorul desenat și ce răspund colegii.
const PILDE = [
  { carte: 'perna', momeli: ['valuri', 'leu', 'undita'], poze: ['doarme', 'vasleste'], lumina: 'albastru', sunet: 'apa', cuvant: 'Somn' },
  { carte: 'fiul', momeli: ['strut', 'vantul', 'gaina'], poze: ['alearga', 'imbratiseaza'], lumina: 'galben', sunet: 'pasi', cuvant: 'Acasă' },
  { carte: 'leu', momeli: ['perna', 'prastie', 'lupmiel'], poze: ['doarme', 'inapoi'], lumina: 'portocaliu', sunet: 'raget', cuvant: 'Curaj' },
  { carte: 'semanator', momeli: ['corbi', 'spice', 'vantul'], poze: ['seamana', 'inapoi'], lumina: 'verde', sunet: 'pasari', cuvant: 'Câmp' },
  { carte: 'cuptor', momeli: ['marea', 'tufis', 'carul'], poze: ['paseste', 'danseaza'], lumina: 'roșu', sunet: 'foc', cuvant: 'Plimbare' },
  { carte: 'undita', momeli: ['navod', 'valuri', 'banul'], poze: ['pescuieste', 'inapoi'], lumina: 'albastru', sunet: 'raget', cuvant: 'Uriaș' },
];
// Încălzirea de la sfârșitul tutorialului: toată sala mimează odată.
const INCALZIRI = ['un cocoș care cântă dimineața', 'un leu care cască', 'o trâmbiță care nu vrea să sune', 'o cămilă care mestecă', 'un rege căruia îi cade coroana', 'un pescar care a prins ceva prea mare',
  'cineva care caută un ban pe jos', 'un măgar care nu vrea să meargă', 'cineva care merge pe gheață', 'o furnică ce cară un bob uriaș', 'un copac pe vânt', 'un păstor care își numără oile și adoarme'];

// Rozeta: cele 12 petale ale unei scene, după luminile puse pe rând ([milisecunda, culoarea]). Petala ia culoarea care a ținut mai mult.
const PETALE = 12;
const ALB = Object.keys(CULORI).indexOf('alb');
function petale(lumini, durata) {
  const pas = durata / PETALE;
  return Array.from({ length: PETALE }, (_, i) => {
    const a = i * pas, b = a + pas, cat = {};
    let c = ALB, t = 0;
    for (const [ms, k] of lumini.concat([[Infinity, 0]])) {
      const x = Math.max(a, t), y = Math.min(b, ms);
      if (y > x) cat[c] = (cat[c] || 0) + y - x;
      c = k; t = ms;
    }
    return Number(Object.keys(cat).sort((x, y) => cat[y] - cat[x])[0]);
  });
}

const NUME_BOTI = ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana',
  'Grigore', 'Ruxandra', 'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'];

// Cuvântul nu poate fi nume propriu: ar ajuta doar pe cine știe povestea. Pe cele mai cunoscute le oprim aici.
const NUME_PROPRII = ('adam eva noe avraam avram sara isaac iacov esau rebeca rahela lea iosif faraon moise aaron miriam iosua ierihon rahab ghedeon samson dalila rut boaz naomi samuel ' +
  'saul david goliat ionatan solomon ilie elisei iona ninive daniel nabucodonosor babilon babel ezechiel isaia ieremia iov estera neemia ezra osea amos zaharia maria iosif isus iisus hristos cristos ' +
  'mesia petru simon andrei ioan iacob matei marcu luca toma iuda pavel barnaba sila timotei stefan filip zaheu lazar marta nicodim pilat irod betleem nazaret ierusalim galileea iordan sinai eden ' +
  'egipt israel sodoma gomora goliath leviatan behemot satana gabriel mihail balaam naaman iair barac debora ana eli caleb corint efes roma').split(' ');

const api = { ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, SUNETE, MOTIV_SUNET, MOTIV_POZA, TOANE, STRIGARI, TUTORIAL, SPUNE, PILDE, INCALZIRI, PETALE, ALB, petale, NUME_BOTI, NUME_PROPRII };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).continut = api;
})();
