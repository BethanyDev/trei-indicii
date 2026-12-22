'use strict';
// Conținutul jocului, în afară de cărți (ele sunt în carti.js): animalele jucătorilor, breslele, culorile, sunetele,
// cuvintele jucătorilor de probă, poruncile regelui, strigările vestitorului și tutorialul.
(function () {
const NODE = typeof module === 'object' && !!module.exports;

const NUME = 'Trei indicii'; // numele jocului, pe ecranul mare și pe telefon; în fila browserului îl pune public/index.html

// Fiecare jucător își alege un animal. Toate au o poveste în Biblie. La salut, animalul își face glasul pe ecranul mare, iar
// uneori spune ceva din povestea lui (a doua vorbă).
const ANIMALE = [
  { id: 'magarita', nume: 'Măgărița lui Balaam', poveste: 'A văzut îngerul înaintea stăpânului ei și a vorbit cu glas omenesc.', ref: 'Numeri 22', glas: ['Ihaaa! Ihaaa!', 'De ce mă bați?'] },
  { id: 'corb', nume: 'Corbul lui Ilie', poveste: 'Îi aducea profetului pâine și carne, dimineața și seara.', ref: '1 Împărați 17', glas: ['Cra! Cra!', 'Mâncare pentru Ilie!'] },
  { id: 'cocos', nume: 'Cocoșul lui Petru', poveste: 'A cântat exact atunci când spusese Isus.', ref: 'Luca 22', glas: ['Cucuriguuu!', 'Cucurigu, Petre!'] },
  { id: 'porumbel', nume: 'Porumbelul lui Noe', poveste: 'S-a întors la corabie cu o frunză de măslin în cioc.', ref: 'Geneza 8', glas: ['Gu-guuu!', 'Gata cu ploaia!'] },
  { id: 'leu', nume: 'Leul lui Daniel', poveste: 'Dumnezeu i-a închis gura, iar Daniel a ieșit din groapă fără nicio rană.', ref: 'Daniel 6', glas: ['Raaar!', 'Mmmf! Mmmf!'] },
  { id: 'furnica', nume: 'Furnica din Proverbe', poveste: 'Fără să aibă căpetenie, își strânge vara hrana pentru iarnă.', ref: 'Proverbe 6', glas: ['Hei-rup! Hei-rup!', 'La muncă, leneșule!'] },
  { id: 'camila', nume: 'Cămila din urechea acului', poveste: 'Isus a spus că ea trece mai ușor prin urechea acului decât intră un bogat în Împărăția lui Dumnezeu.', ref: 'Matei 19', glas: ['Uuuaaargh!', 'Nu încap prin ac!'] },
  { id: 'vultur', nume: 'Vulturul din Isaia', poveste: 'Cei ce se încred în Domnul zboară ca vulturii.', ref: 'Isaia 40', glas: ['Chiiii!', 'Eu nu obosesc!'] },
  { id: 'oaie', nume: 'Oaia pierdută', poveste: 'Păstorul a lăsat nouăzeci și nouă de oi ca s-o caute numai pe ea.', ref: 'Luca 15', glas: ['Behehee!', 'M-am rătăcit iar!'] },
  { id: 'berbec', nume: 'Berbecul lui Avraam', poveste: 'Era prins cu coarnele într-un tufiș, exact când trebuia.', ref: 'Geneza 22', glas: ['Beee! Poc!', 'Iar m-am prins în tufiș!'] },
  { id: 'peste', nume: 'Peștele lui Iona', poveste: 'L-a găzduit pe Iona trei zile și trei nopți, apoi l-a lăsat pe uscat.', ref: 'Iona 1–2', glas: ['Blub, blub!', 'Iona, coboară la prima!'] },
  { id: 'cal', nume: 'Calul de foc', poveste: 'Un car de foc și cai de foc l-au despărțit pe Ilie de Elisei.', ref: '2 Împărați 2', glas: ['Ihihihiii!', 'Urcă, Ilie, plecăm!'] },
  { id: 'cerb', nume: 'Cerbul din Psalmi', poveste: 'Cum dorește el izvoarele de apă, așa Îl dorește sufletul pe Dumnezeu.', ref: 'Psalmul 42', glas: ['Uoooaaah!', 'Mi-e sete!'] },
  { id: 'albina', nume: 'Albinele lui Samson', poveste: 'Samson a găsit la ele miere și a făcut din asta o ghicitoare.', ref: 'Judecători 14', glas: ['Bzzzzz!', 'Vrei miere din leu?'] },
  { id: 'ied', nume: 'Iedul din Isaia', poveste: 'În împărăția păcii, pardosul se va culca lângă el.', ref: 'Isaia 11', glas: ['Mehehee!', 'Dorm lângă leopard!'] },
  { id: 'behemot', nume: 'Behemotul din Iov', poveste: 'Dumnezeu i-a arătat lui Iov cât de puternică e făptura aceasta.', ref: 'Iov 40', glas: ['Hrrrumf!', 'Mănânc iarbă, ca boul!'] },
];

// Breslele: numele și culoarea. Blazoanele sunt desenate (public/arta/blazoane/<numărul>.webp), pe câmpuri mai închise;
// aici culorile sunt mai deschise, ca să se vadă și pe peretele albastru al sălii.
const BRESLE = [
  { nume: 'Pescarii', culoare: '#3a72d8' },
  { nume: 'Păstorii', culoare: '#5a9a34' },
  { nume: 'Zidarii', culoare: '#cc3f2a' },
  { nume: 'Corăbierii', culoare: '#8b49b8' },
  { nume: 'Semănătorii', culoare: '#e2a423' },
  { nume: 'Olarii', culoare: '#1c9488' },
];
// Când fiecare joacă singur, are culoarea lui (cel mult șapte jucători) și animalul lui pe scut.
const CULORI_SINGUR = ['#3a72d8', '#5a9a34', '#cc3f2a', '#8b49b8', '#e2a423', '#1c9488', '#c64a80'];

// Culorile vitraliului: echipa de pe scenă alege una, care se potrivește cu cartea ei.
const CULORI = { 'roșu': '#d93a34', portocaliu: '#f0842c', galben: '#f5c842', verde: '#43a35f', albastru: '#3f86dc', violet: '#9159d0', alb: '#f3ecdc', negru: '#3a3247' };

// Cuvintele pe care le dau jucătorii de probă (și jocul, când echipa nu apucă) și la ce duc cu gândul.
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

// Sunetele dintre care alege al patrulea om din echipă. Se aud în boxele ecranului mare (vezi public/sunet.js).
const SUNETE = [
  { id: 'apa', nume: 'Valuri' }, { id: 'vant', nume: 'Vânt' }, { id: 'tunet', nume: 'Tunet' },
  { id: 'foc', nume: 'Foc' }, { id: 'pasari', nume: 'Păsări' }, { id: 'raget', nume: 'Răget' },
  { id: 'pasi', nume: 'Pași' }, { id: 'galop', nume: 'Galop' }, { id: 'ciocan', nume: 'Ciocan' },
  { id: 'toba', nume: 'Tobă' }, { id: 'trambita', nume: 'Trâmbiță' }, { id: 'clopot', nume: 'Clopot' },
  { id: 'minune', nume: 'Minune' }, { id: 'bani', nume: 'Monede' }, { id: 'sforait', nume: 'Sforăit' },
];
// La ce sunete se gândesc jucătorii de probă, după motivele cărții.
const MOTIV_SUNET = {
  apa: ['apa'], asteptare: ['clopot', 'pasi'], casa: ['ciocan'], drum: ['pasi', 'galop'], cer: ['minune', 'pasari'], impreuna: ['pasi', 'clopot'], greu: ['toba', 'ciocan'], ciudat: ['minune', 'raget'],
  caldura: ['foc'], noapte: ['vant', 'sforait'], odihna: ['sforait'], lumina: ['minune', 'foc'], singur: ['vant'], ascuns: ['pasi', 'ciocan'], frica: ['tunet', 'raget'], putere: ['trambita', 'toba'],
  foame: ['ciocan', 'pasi'], curaj: ['toba', 'trambita'], comoara: ['bani'], trist: ['vant', 'clopot'], bucurie: ['trambita', 'pasari'], munca: ['ciocan'], crestere: ['pasari'],
};
// Un jucător de probă nu poate ieși în față, așa că ecranul scrie ce ar mima un om în locul lui.
const MIME = {
  cauta: 'caută ceva pe jos', orbit: 'își acoperă ochii de atâta lumină', mananca: 'mănâncă', trage: 'trage din greu de o funie', urca: 'urcă o scară', doarme: 'doarme', mandru: 'se plimbă mândru', creste: 'crește ca o plantă',
  alearga: 'aleargă', lumina: 'ține o lumânare aprinsă', furisat: 'se furișează', zboara: 'zboară', paseste: 'merge cu grijă', sufla: 'suflă din toate puterile', striga: 'strigă', arunca: 'aruncă ceva departe', cara: 'cară ceva greu',
  vasleste: 'vâslește', strecoara: 'se strecoară printr-un loc strâmt', cutie: 'pipăie pereții unei cutii', vant: 'se luptă cu vântul', sapa: 'sapă', trist: 'plânge', aduna: 'adună ceva de pe jos', bate: 'bate la o ușă',
  toarna: 'toarnă dintr-un ulcior', asculta: 'ascultă, cu mâna la ureche', scrie: 'scrie în aer', danseaza: 'dansează', inoata: 'înoată', imbratiseaza: 'îmbrățișează pe cineva', pescuieste: 'pescuiește', impinge: 'împinge ceva greu',
  incoroneaza: 'își pune o coroană', seinchina: 'se înclină adânc', stoarce: 'stoarce ceva ud', canta: 'cântă la harpă', framanta: 'frământă lut', ofera: 'întinde un dar', imparte: 'împarte tuturor', seamana: 'aruncă semințe',
  rupe: 'rupe niște lanțuri', numara: 'numără ceva de pe cer', rade: 'râde', inapoi: 'se dă înapoi, speriat', leagana: 'leagănă un copil', sare: 'sare ca o broască', cade: 'se împiedică și cade',
  ascunde: 'se ascunde, cu ochii mari', liniste: 'ține degetul la buze', stramba: 'face o strâmbătură acră',
  dirijeaza: 'dirijează un cor', loveste: 'lovește cu ciocanul', casca: 'cască de somn', sus: 'se uită în sus, cu gura căscată',
  spala: 'freacă ceva cu peria', scufunda: 'se scufundă, ținându-se de nas', miroase: 'miroase ceva', bea: 'bea din palmă',
  tese: 'țese la război', taie: 'taie cu foarfeca', stranuta: 'strănută', schiop: 'sare într-un picior', palme: 'bate din palme',
  mangaie: 'mângâie o blană', falca: 'se ține de falcă', cap: 'cară ceva pe cap', cantareste: 'cântărește ceva în mâini',
  calareste: 'călărește', brate: 'ține brațele sus, obosit', aluneca: 'se dă pe derdeluș', nemiscat: 'stă nemișcat ca o statuie',
  bosumflat: 'stă bosumflat, cu brațele încrucișate', bandajeaza: 'bandajează o rană', intoarce: 'întoarce o clătită în tigaie',
  apleaca: 'se apleacă într-o parte, ca un turn strâmb', incalzeste: 'își încălzește mâinile la foc', presara: 'presară un praf de sare',
  coase: 'coase cu acul', umfla: 'se umflă, gata să plesnească', secera: 'seceră grâul', piaptana: 'își piaptănă părul',
  scutura: 'scutură ceva de pe mână', atinge: 'atinge ceva cu vârful degetului', freaca: 'se freacă la ochi',
  umar: 'merge înainte, dar se uită peste umăr', tava: 'duce o tavă plină', tremura: 'tremură de frig', citeste: 'citește dintr-o carte',
  asteapta: 'așteaptă și tot așteaptă',
};
const MOTIV_MIMA = {
  apa: 'vasleste', asteptare: 'asculta', casa: 'cutie', drum: 'paseste', cer: 'numara', impreuna: 'imbratiseaza', greu: 'impinge', ciudat: 'danseaza', caldura: 'sufla', noapte: 'orbit', odihna: 'doarme', lumina: 'lumina',
  singur: 'trist', ascuns: 'furisat', frica: 'inapoi', putere: 'mandru', foame: 'mananca', curaj: 'arunca', comoara: 'cauta', trist: 'trist', bucurie: 'sare', munca: 'sapa', crestere: 'creste',
};

// Poruncile regelui (în cod, „toane”): din tura a doua, fiecare echipă care urcă pe scenă primește una.
//   la: pe cine privește (mima ori cuvântul); t: cum se spune; ex: cuvinte pentru jucătorii de probă; coleg: cere încă un om.
//   Restul sunt reguli pe care le ține jocul singur (joc.js).
const TOANE = [
  { id: 'incet', la: 'mima', t: 'Totul se joacă cu încetinitorul.' },
  { id: 'repede', la: 'mima', t: 'Totul se joacă pe fugă.' },
  { id: 'maini', la: 'mima', t: 'Se mișcă doar mâinile. Restul trupului e de piatră.' },
  { id: 'faramaini', la: 'mima', t: 'Mâinile stau la spate.' },
  { id: 'spate', la: 'mima', t: 'Se joacă cu spatele la public.' },
  { id: 'picior', la: 'mima', t: 'Se joacă într-un picior.' },
  { id: 'scaun', la: 'mima', t: 'Se joacă de pe un scaun.' },
  { id: 'statuie', la: 'mima', t: 'O singură statuie. Nimic nu mișcă.' },
  { id: 'treistatui', la: 'mima', t: 'Trei statui, una după alta.' },
  { id: 'gheata', la: 'mima', t: 'Scena e de gheață.' },
  { id: 'armura', la: 'mima', t: 'Se joacă într-o armură de o sută de kilograme.' },
  { id: 'vant', la: 'mima', t: 'Pe scenă suflă un vânt puternic.' },
  { id: 'regesc', la: 'mima', t: 'Se joacă regește, cu mare plictiseală.' },
  { id: 'suta', la: 'mima', t: 'Se joacă la vârsta de o sută de ani.' },
  { id: 'gaina', la: 'mima', t: 'Totul se joacă găinește, cu aripi cu tot.' },
  { id: 'somn', la: 'mima', t: 'Se joacă pe jumătate în somn.' },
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
  { id: 'coada', la: 'mima', t: 'Povestea se joacă de la coadă la cap.' },
  { id: 'umbra', la: 'mima', t: 'Încă un coleg stă în spate și copiază tot, cu o clipă întârziere.', coleg: true },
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

// Tutorialul de la începutul fiecărui meci: o rundă de probă, în ceva mai mult de un minut. Pașii (în milisecunde) îi știu și
// motorul, și ecranul, și telefoanele: cartea, culoarea, cuvântul, mima, momelile, votul, punctele, încălzirea.
const TUTORIAL = [7000, 4400, 3800, 7600, 7400, 15000, 22500, 9500];
const PAS = { carte: 0, culoare: 1, cuvant: 2, mima: 3, momeli: 4, vot: 5, puncte: 6, incalzire: 7 };
const PUNCTE_LA = [0, 2800, 9300, 16800]; // în pasul cu punctele, când vine fiecare regulă
// Ce scrie la fiecare pas, pe ecran și pe telefoane. Fraze scurte: se citesc o singură dată, din fundul sălii.
// La puncte, fiecare rând e altă regulă; la ceilalți pași, al doilea rând se scrie mai mic.
const SPUNE = {
  morala: 'Deci: indicii bune, dar nu perfecte!',
  echipe: [
    ['O echipă vede o carte cu un desen. Doar ea!', 'Nu trebuie să știi Biblia: contează doar ce se vede în desen.'],
    ['Unul din echipă alege o culoare care se potrivește cu desenul.'],
    ['Altul scrie un singur cuvânt.'],
    ['Altul iese în față și mimează pe viu, fără vorbe!', 'De fiecare dată se trage la sorți cine ce face.'],
    ['Celelalte echipe pun cărți false, care se potrivesc cu indiciile.', 'Ca să se păcălească unele pe altele!'],
    ['Care e cartea adevărată? Votați acum, pe telefon!'],
    ['Aceasta era cartea adevărată!',
      'Dacă ghicesc doar unele echipe, ele iau câte 3 puncte. Și echipa de pe scenă ia 3!',
      'Dacă ghicesc toate ori niciuna, echipa de pe scenă nu ia nimic. Celelalte iau câte 2.',
      'În plus, luați un punct pentru fiecare echipă păcălită de cartea voastră falsă.'],
    ['Încălzirea! Toată lumea în picioare. Mimați toți deodată:'],
  ],
  singuri: [
    ['Un om vede o carte cu un desen. Ceilalți, nu!', 'Nu trebuie să știi Biblia: contează doar ce se vede în desen.'],
    ['Alege o culoare care se potrivește cu desenul.'],
    ['Scrie un singur cuvânt.'],
    ['Apoi iese în față și mimează pe viu, fără vorbe!', 'Fiecare ajunge pe scenă, pe rând.'],
    ['Ceilalți pun cărți false, care se potrivesc cu indiciile.', 'Ca să se păcălească unii pe alții!'],
    ['Care e cartea adevărată? Votați acum, pe telefon!'],
    ['Aceasta era cartea adevărată!',
      'Dacă ghicesc doar unii, ei iau câte 3 puncte. Și cine a mimat ia 3!',
      'Dacă ghicesc toți ori nimeni, cine a mimat nu ia nimic. Ceilalți iau câte 2.',
      'În plus, iei un punct pentru fiecare om păcălit de cartea ta falsă.'],
    ['Încălzirea! Toată lumea în picioare. Mimați toți deodată:'],
  ],
};
// Câte un exemplu pe meci: cartea, momelile și indiciile echipei; mima e spusă în cuvinte. Culoarea singură și cuvântul
// singur se potrivesc la două-trei cărți; abia toate trei la un loc duc la cea adevărată.
const PILDE = [
  { carte: 'perna', momeli: ['valuri', 'leu', 'undita'], culoare: 'albastru', cuvant: 'Somn', mima: 'doarme și se leagănă ca pe valuri' },
  { carte: 'fiul', momeli: ['strut', 'vantul', 'gaina'], culoare: 'galben', cuvant: 'Acasă', mima: 'aleargă, apoi îmbrățișează pe cineva' },
  { carte: 'leu', momeli: ['perna', 'prastie', 'lupmiel'], culoare: 'galben', cuvant: 'Curaj', mima: 'doarme, apoi trage cu ochiul, speriat' },
  { carte: 'semanator', momeli: ['corbi', 'spice', 'vantul'], culoare: 'galben', cuvant: 'Câmp', mima: 'aruncă semințe, apoi alungă păsări' },
  { carte: 'cuptor', momeli: ['marea', 'tufis', 'carul'], culoare: 'roșu', cuvant: 'Plimbare', mima: 'se plimbă și își șterge fruntea' },
  { carte: 'undita', momeli: ['navod', 'valuri', 'banul'], culoare: 'albastru', cuvant: 'Uriaș', mima: 'pescuiește, apoi se sperie de ce a prins' },
];
// Încălzirea de la sfârșitul tutorialului: toată sala mimează odată.
const INCALZIRI = ['un cocoș care cântă dimineața', 'un leu care cască', 'o trâmbiță care nu vrea să sune', 'o cămilă care mestecă', 'un rege căruia îi cade coroana', 'un pescar care a prins ceva prea mare',
  'cineva care caută un ban pe jos', 'un măgar care nu vrea să meargă', 'cineva care merge pe gheață', 'o furnică ce cară un bob uriaș', 'un copac pe vânt', 'un păstor care își numără oile și adoarme'];

const NUME_BOTI = ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana',
  'Grigore', 'Ruxandra', 'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'];

// Cuvântul nu poate fi nume propriu: ar ajuta doar pe cine știe povestea. Pe cele mai cunoscute le oprim aici.
const NUME_PROPRII = ('adam eva noe avraam avram sara isaac iacov esau rebeca rahela lea iosif faraon moise aaron miriam iosua ierihon rahab ghedeon samson dalila rut boaz naomi samuel ' +
  'saul david goliat ionatan solomon ilie elisei iona ninive daniel nabucodonosor babilon babel ezechiel isaia ieremia iov estera neemia ezra osea amos zaharia maria iosif isus iisus hristos cristos ' +
  'mesia petru simon andrei ioan iacob matei marcu luca toma iuda pavel barnaba sila timotei stefan filip zaheu lazar marta nicodim pilat irod betleem nazaret ierusalim galileea iordan sinai eden ' +
  'egipt israel sodoma gomora goliath leviatan behemot satana gabriel mihail balaam naaman iair barac debora ana eli caleb corint efes roma').split(' ');

const api = { NUME, ANIMALE, BRESLE, CULORI_SINGUR, CULORI, CUVINTE, SUNETE, MOTIV_SUNET, MIME, MOTIV_MIMA, TOANE, STRIGARI, TUTORIAL, PAS, PUNCTE_LA, SPUNE, PILDE, INCALZIRI, NUME_BOTI, NUME_PROPRII };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).continut = api;
})();
