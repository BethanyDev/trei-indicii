'use strict';
// Conținutul jocului, în afară de cărți (ele sunt în carti.js): animalele jucătorilor, breslele, culorile,
// cuvintele jucătorilor de probă și toanele regelui.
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

// Culorile care pot fi indiciu: lumina ferestrei de pe scenă.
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

// Toanele regelui: în tura a doua, fiecare breaslă primește una.
//   la: pe care indiciu îl schimbă; t: cum se spune; ex: cuvinte pentru jucătorii de probă.
//   Restul sunt reguli pe care le ține jocul singur (vezi marioneta.js și joc.js).
//   viu: false înseamnă că nu se poate mima pe viu, lângă ecran, ci doar cu marioneta.
const TOANE = [
  { id: 'miros', la: 'cuvant', t: 'Cuvântul e un miros.', ex: ['Fum', 'Pâine', 'Ploaie', 'Lavandă', 'Mucegai', 'Rășină'] },
  { id: 'sunet', la: 'cuvant', t: 'Cuvântul e un sunet, ca „poc” ori „sfârr”.', ex: ['Poc', 'Sfârr', 'Pâș', 'Buf', 'Țac', 'Vâjj'] },
  { id: 'mancare', la: 'cuvant', t: 'Cuvântul e ceva de mâncare.', ex: ['Ciorbă', 'Colac', 'Smochine', 'Miere', 'Turtă', 'Struguri'] },
  { id: 'vreme', la: 'cuvant', t: 'Cuvântul e o vreme: ceață, viscol, arșiță…', ex: ['Ceață', 'Viscol', 'Arșiță', 'Burniță', 'Furtună', 'Senin'] },
  { id: 'meserie', la: 'cuvant', t: 'Cuvântul e o meserie.', ex: ['Paznic', 'Pescar', 'Brutar', 'Dirijor', 'Vameș', 'Croitor'] },
  { id: 'litera', la: 'cuvant', t: 'Cuvântul începe cu litera {L}.', litera: true },
  { id: 'scurt', la: 'cuvant', t: 'Cuvântul are cel mult trei litere.', maxLitere: 3, ex: ['Dor', 'Foc', 'Lac', 'Vis', 'Jar', 'Sus', 'Pod', 'Noi'] },
  { id: 'inventat', la: 'cuvant', t: 'Cuvântul e inventat pe loc și nu există în dicționar.', ex: ['Zgrumbă', 'Plimbărac', 'Tristolici', 'Lumizbor', 'Bufnel', 'Năvălog'] },
  { id: 'opus', la: 'cuvant', t: 'Cuvântul spune opusul a ceea ce arată cartea.' },
  { id: 'bunica', la: 'cuvant', t: 'Cuvântul e unul pe care îl spunea bunica.', ex: ['Măiculiță', 'Laviță', 'Hărnicuță', 'Cufăr', 'Broboadă', 'Drăguță'] },
  { id: 'bucatarie', la: 'cuvant', t: 'Cuvântul e un lucru din bucătărie.', ex: ['Oală', 'Strecurătoare', 'Cuptor', 'Polonic', 'Sită', 'Ulcior'] },
  { id: 'diminutiv', la: 'cuvant', t: 'Cuvântul e un diminutiv, ca „norișor” ori „necăjel”.', ex: ['Norișor', 'Necăjel', 'Drumeag', 'Luminiță', 'Căsuță', 'Fricuță'] },
  { id: 'mers', la: 'cuvant', t: 'Cuvântul e un fel de a merge: „tiptil”, „șontâc”…', ex: ['Tiptil', 'Șontâc', 'Agale', 'Fuga', 'Țupăit', 'Orbecăind'] },
  { id: 'doua', la: 'culoare', t: 'Două culori în loc de una.', culori: 2 },
  { id: 'straina', la: 'culoare', t: 'O culoare care nu se vede bine pe carte.', straina: true },
  { id: 'schimba', la: 'culoare', t: 'Lumina își schimbă culoarea la jumătatea mimei.', culori: 2, schimba: true },
  { id: 'maini', la: 'mima', t: 'Se mișcă doar mâinile.', doarMaini: true },
  { id: 'faramaini', la: 'mima', t: 'Mâinile stau la spate.', faraMaini: true },
  { id: 'incet', la: 'mima', t: 'Totul se joacă cu încetinitorul.', ritm: 0.45 },
  { id: 'repede', la: 'mima', t: 'Totul se joacă pe fugă.', ritm: 2 },
  { id: 'statuie', la: 'mima', t: 'O singură poză, ca o statuie.', poze: 1 },
  { id: 'treipoze', la: 'mima', t: 'Trei poze, una după alta.', poze: 3 },
  { id: 'treisecunde', la: 'mima', t: 'Mima ține doar trei secunde.', secunde: 3 },
  { id: 'invers', la: 'mima', t: 'Mima se vede de la coadă la cap.', invers: true, viu: false },
  { id: 'rasturnat', la: 'mima', t: 'Marioneta stă cu capul în jos.', rasturnat: true, viu: false },
  { id: 'oglinda', la: 'mima', t: 'Marioneta are o geamănă, care face totul ca în oglindă.', oglinda: true, viu: false },
  { id: 'picioare', la: 'mima', t: 'Se văd doar picioarele.', doarPicioare: true, viu: false },
  { id: 'vant', la: 'mima', t: 'Pe scenă bate un vânt puternic.', vant: true, viu: false },
  { id: 'pluteste', la: 'mima', t: 'Podeaua a dispărut, iar marioneta plutește.', pluteste: true, viu: false },
  { id: 'umbrela', la: 'mima', t: 'Marioneta nu se desparte de umbrela ei.', obiect: 'umbrela', viu: false },
  { id: 'peste', la: 'mima', t: 'Marioneta ține în mână un pește.', obiect: 'peste', viu: false },
  { id: 'coroana', la: 'mima', t: 'Marioneta poartă o coroană mult prea mare.', obiect: 'coroana', viu: false },
];

const NUME_BOTI = ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana',
  'Grigore', 'Ruxandra', 'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'];

// Cuvântul nu poate fi nume propriu: ar ajuta doar pe cine știe povestea. Pe cele mai cunoscute le oprim aici.
const NUME_PROPRII = ('adam eva noe avraam avram sara isaac iacov esau rebeca rahela lea iosif faraon moise aaron miriam iosua ierihon rahab ghedeon samson dalila rut boaz naomi samuel ' +
  'saul david goliat ionatan solomon ilie elisei iona ninive daniel nabucodonosor babilon babel ezechiel isaia ieremia iov estera neemia ezra osea amos zaharia maria iosif isus iisus hristos cristos ' +
  'mesia petru simon andrei ioan iacob matei marcu luca toma iuda pavel barnaba sila timotei stefan filip zaheu lazar marta nicodim pilat irod betleem nazaret ierusalim galileea iordan sinai eden ' +
  'egipt israel sodoma gomora goliath leviatan behemot satana gabriel mihail balaam naaman iair barac debora ana eli caleb corint efes roma').split(' ');

const api = { ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, TOANE, NUME_BOTI, NUME_PROPRII };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).continut = api;
})();
