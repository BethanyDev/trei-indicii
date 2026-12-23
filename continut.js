'use strict';
// Conținutul jocului, în afară de cărți (ele sunt în carti.js): animalele jucătorilor, breslele, culorile, sunetele,
// cuvintele jucătorilor de probă, poruncile regelui, strigările vestitorului și tutorialul. Totul, în română și în engleză.
(function () {
const NODE = typeof module === 'object' && !!module.exports;

// ——— limba ———
// Fiecare text e scris de două ori, în română și în engleză, unul lângă altul: L('română', 'English') în pagini, D(…) în listele
// de aici. Cine le citește primește limba de acum a ecranului ori a telefonului său, chiar dacă o schimbă din mers.
const LIMBI = { ro: 'Română', en: 'English' };
let limba = 'ro';
const L = (ro, en) => (limba === 'en' ? en : ro);
const puneLimba = l => { if (Object.prototype.hasOwnProperty.call(LIMBI, l)) limba = l; return limba; };
const inLimba = (l, f) => { const v = limba; puneLimba(l); try { return f(); } finally { limba = v; } }; // o clipă, în altă limbă
class Doua { constructor(ro, en) { this.ro = ro; this.en = en; } }
const D = (ro, en) => new Doua(ro, en);
function viu(x) { // face din fiecare pereche o proprietate care se citește în limba de acum
  for (const k of Object.keys(x)) {
    const v = x[k];
    if (v instanceof Doua) Object.defineProperty(x, k, { enumerable: true, get: () => L(v.ro, v.en) }); else if (v && typeof v === 'object') viu(v);
  }
  return x;
}

const NUME = 'Arcana Ecclesiae'; // numele jocului, același în amândouă limbile; în fila browserului îl pune public/index.html

// Fiecare jucător își alege un animal. Toate au o poveste în Biblie. La salut, animalul își face glasul pe ecranul mare, iar
// uneori spune ceva din povestea lui (a doua vorbă).
const ANIMALE = [
  { id: 'magarita', scurt: D('Măgărița', 'Donkey'), nume: D('Măgărița lui Balaam', 'Balaam’s Donkey'), ref: D('Numeri 22', 'Numbers 22'),
    poveste: D('A văzut îngerul înaintea stăpânului ei și a vorbit cu glas omenesc.', 'She saw the angel before her master did, and spoke with a human voice.'),
    glas: [D('Ihaaa! Ihaaa!', 'Hee-haw! Hee-haw!'), D('De ce mă bați?', 'Why are you hitting me?')] },
  { id: 'corb', scurt: D('Corbul', 'Raven'), nume: D('Corbul lui Ilie', 'Elijah’s Raven'), ref: D('1 Împărați 17', '1 Kings 17'),
    poveste: D('Îi aducea profetului pâine și carne, dimineața și seara.', 'It brought the prophet bread and meat, morning and evening.'),
    glas: [D('Cra! Cra!', 'Caw! Caw!'), D('Mâncare pentru Ilie!', 'Food for Elijah!')] },
  { id: 'cocos', scurt: D('Cocoșul', 'Rooster'), nume: D('Cocoșul lui Petru', 'Peter’s Rooster'), ref: D('Luca 22', 'Luke 22'),
    poveste: D('A cântat exact atunci când spusese Isus.', 'It crowed exactly when Jesus had said it would.'),
    glas: [D('Cucuriguuu!', 'Cock-a-doodle-doo!'), D('Cucurigu, Petre!', 'Cock-a-doodle, Peter!')] },
  { id: 'porumbel', scurt: D('Porumbelul', 'Dove'), nume: D('Porumbelul lui Noe', 'Noah’s Dove'), ref: D('Geneza 8', 'Genesis 8'),
    poveste: D('S-a întors la corabie cu o frunză de măslin în cioc.', 'It came back to the ark with an olive leaf in its beak.'),
    glas: [D('Gu-guuu!', 'Coo-coo!'), D('Gata cu ploaia!', 'The rain is over!')] },
  { id: 'leu', scurt: D('Leul', 'Lion'), nume: D('Leul lui Daniel', 'Daniel’s Lion'), ref: D('Daniel 6', 'Daniel 6'),
    poveste: D('Dumnezeu i-a închis gura, iar Daniel a ieșit din groapă fără nicio rană.', 'God shut its mouth, and Daniel walked out of the den without a scratch.'),
    glas: [D('Raaar!', 'Roaaar!'), D('Mmmf! Mmmf!', 'Mmmf! Mmmf!')] },
  { id: 'furnica', scurt: D('Furnica', 'Ant'), nume: D('Furnica din Proverbe', 'The Ant from Proverbs'), ref: D('Proverbe 6', 'Proverbs 6'),
    poveste: D('Fără să aibă căpetenie, își strânge vara hrana pentru iarnă.', 'It has no boss, yet all summer it stores up food for the winter.'),
    glas: [D('Hei-rup! Hei-rup!', 'Heave-ho! Heave-ho!'), D('La muncă, leneșule!', 'Get to work, lazybones!')] },
  { id: 'camila', scurt: D('Cămila', 'Camel'), nume: D('Cămila din urechea acului', 'The Camel and the Needle'), ref: D('Matei 19', 'Matthew 19'),
    poveste: D('Isus a spus că ea trece mai ușor prin urechea acului decât intră un bogat în Împărăția lui Dumnezeu.', 'Jesus said it gets through the eye of a needle more easily than a rich man gets into the Kingdom of God.'),
    glas: [D('Uuuaaargh!', 'Uuuaaargh!'), D('Nu încap prin ac!', 'I won’t fit!')] },
  { id: 'vultur', scurt: D('Vulturul', 'Eagle'), nume: D('Vulturul din Isaia', 'Isaiah’s Eagle'), ref: D('Isaia 40', 'Isaiah 40'),
    poveste: D('Cei ce se încred în Domnul zboară ca vulturii.', 'Those who trust in the Lord soar like eagles.'),
    glas: [D('Chiiii!', 'Skreee!'), D('Eu nu obosesc!', 'I never get tired!')] },
  { id: 'oaie', scurt: D('Oaia', 'Sheep'), nume: D('Oaia pierdută', 'The Lost Sheep'), ref: D('Luca 15', 'Luke 15'),
    poveste: D('Păstorul a lăsat nouăzeci și nouă de oi ca s-o caute numai pe ea.', 'The shepherd left ninety-nine others to go and look for this one.'),
    glas: [D('Behehee!', 'Baa-aaa!'), D('M-am rătăcit iar!', 'I’m lost again!')] },
  { id: 'berbec', scurt: D('Berbecul', 'Ram'), nume: D('Berbecul lui Avraam', 'Abraham’s Ram'), ref: D('Geneza 22', 'Genesis 22'),
    poveste: D('Era prins cu coarnele într-un tufiș, exact când trebuia.', 'It was caught by its horns in a bush, just when it was needed.'),
    glas: [D('Beee! Poc!', 'Baaa! Bonk!'), D('Iar m-am prins în tufiș!', 'Stuck in the bush again!')] },
  { id: 'peste', scurt: D('Peștele', 'Fish'), nume: D('Peștele lui Iona', 'Jonah’s Fish'), ref: D('Iona 1–2', 'Jonah 1–2'),
    poveste: D('L-a găzduit pe Iona trei zile și trei nopți, apoi l-a lăsat pe uscat.', 'It hosted Jonah for three days and three nights, then dropped him off on dry land.'),
    glas: [D('Blub, blub!', 'Blub, blub!'), D('Iona, coboară la prima!', 'Jonah, this is your stop!')] },
  { id: 'cal', scurt: D('Calul', 'Horse'), nume: D('Calul de foc', 'The Horse of Fire'), ref: D('2 Împărați 2', '2 Kings 2'),
    poveste: D('Un car de foc și cai de foc l-au despărțit pe Ilie de Elisei.', 'A chariot and horses of fire came between Elijah and Elisha.'),
    glas: [D('Ihihihiii!', 'Neeeigh!'), D('Urcă, Ilie, plecăm!', 'Hop on, Elijah, we’re off!')] },
  { id: 'cerb', scurt: D('Cerbul', 'Deer'), nume: D('Cerbul din Psalmi', 'The Deer from the Psalms'), ref: D('Psalmul 42', 'Psalm 42'),
    poveste: D('Cum dorește el izvoarele de apă, așa Îl dorește sufletul pe Dumnezeu.', 'As the deer longs for streams of water, so the soul longs for God.'),
    glas: [D('Uoooaaah!', 'Uoooaaah!'), D('Mi-e sete!', 'I’m so thirsty!')] },
  { id: 'albina', scurt: D('Albinele', 'Bees'), nume: D('Albinele lui Samson', 'Samson’s Bees'), ref: D('Judecători 14', 'Judges 14'),
    poveste: D('Samson a găsit la ele miere și a făcut din asta o ghicitoare.', 'Samson found honey among them and turned it into a riddle.'),
    glas: [D('Bzzzzz!', 'Bzzzzz!'), D('Vrei miere din leu?', 'Honey from a lion?')] },
  { id: 'ied', scurt: D('Iedul', 'Goat'), nume: D('Iedul din Isaia', 'Isaiah’s Little Goat'), ref: D('Isaia 11', 'Isaiah 11'),
    poveste: D('În împărăția păcii, pardosul se va culca lângă el.', 'In the kingdom of peace, the leopard will lie down beside it.'),
    glas: [D('Mehehee!', 'Meh-eh-eh!'), D('Dorm lângă leopard!', 'I sleep next to a leopard!')] },
  { id: 'behemot', scurt: D('Behemotul', 'Behemoth'), nume: D('Behemotul din Iov', 'Job’s Behemoth'), ref: D('Iov 40', 'Job 40'),
    poveste: D('Dumnezeu i-a arătat lui Iov cât de puternică e făptura aceasta.', 'God showed Job how mighty this creature is.'),
    glas: [D('Hrrrumf!', 'Hrrrumph!'), D('Mănânc iarbă, ca boul!', 'I eat grass, like an ox!')] },
];

// Breslele: numele și culoarea. Blazoanele sunt desenate (public/arta/blazoane/<numărul>.webp), pe câmpuri mai închise;
// aici culorile sunt mai deschise, ca să se vadă și pe peretele albastru al sălii.
const BRESLE = [
  { nume: D('Pescarii', 'Fishermen'), culoare: '#3a72d8' },
  { nume: D('Păstorii', 'Shepherds'), culoare: '#5a9a34' },
  { nume: D('Zidarii', 'Builders'), culoare: '#cc3f2a' },
  { nume: D('Corăbierii', 'Sailors'), culoare: '#8b49b8' },
  { nume: D('Semănătorii', 'Sowers'), culoare: '#e2a423' },
  { nume: D('Olarii', 'Potters'), culoare: '#1c9488' },
];
// Când fiecare joacă singur, are culoarea lui (cel mult șapte jucători) și animalul lui pe scut.
const CULORI_SINGUR = ['#3a72d8', '#5a9a34', '#cc3f2a', '#8b49b8', '#e2a423', '#1c9488', '#c64a80'];

// Culorile vitraliului: echipa de pe scenă alege una, care se potrivește cu cartea ei. Numele din CULORI sunt cele din
// atelier/carti/*.txt; pe ecran se văd cele din NUME_CULORI, în aceeași ordine.
const NUME_CULORI = [D('roșu', 'red'), D('portocaliu', 'orange'), D('galben', 'yellow'), D('verde', 'green'), D('albastru', 'blue'), D('violet', 'purple'), D('alb', 'white'), D('negru', 'black')];
const CULORI = { 'roșu': '#d93a34', portocaliu: '#f0842c', galben: '#f5c842', verde: '#43a35f', albastru: '#3f86dc', violet: '#9159d0', alb: '#f3ecdc', negru: '#3a3247' };

// Cuvintele pe care le dau jucătorii de probă (și jocul, când echipa nu apucă), în limba gazdei, și la ce duc cu gândul.
// Aceleași motive sunt trecute la fiecare carte, în carti.js.
const CUVINTE = [
  ['Potop', 'Flood', 'apa3 frica1'], ['Răbdare', 'Patience', 'asteptare3'], ['Acasă', 'Home', 'casa3 impreuna1'],
  ['Imposibil', 'Impossible', 'greu3 ciudat1'], ['Vis', 'Dream', 'odihna2 cer2 noapte1'], ['Ascunziș', 'Hideout', 'ascuns3'],
  ['Foame', 'Hunger', 'foame3'], ['Furtună', 'Storm', 'apa2 frica2 putere1'], ['Rușine', 'Shame', 'ascuns2 ciudat1'],
  ['Minune', 'Miracle', 'ciudat2 cer1 lumina2'], ['Singur', 'Alone', 'singur3'],
  ['Dor', 'Longing', 'singur2 asteptare2 casa1'], ['Avere', 'Riches', 'comoara3 ascuns1'], ['Rege', 'King', 'putere3'],
  ['Mândrie', 'Pride', 'putere2 ciudat2 comoara1'], ['Prieteni', 'Friends', 'impreuna3'], ['Somn', 'Sleep', 'odihna3 noapte1'],
  ['Curaj', 'Courage', 'curaj3'], ['Drum', 'Road', 'drum3'], ['Rătăcit', 'Lost', 'singur2 drum2 frica1'],
  ['Speranță', 'Hope', 'lumina2 asteptare2'], ['Jar', 'Embers', 'caldura3 lumina1'],
  ['Cadou', 'Gift', 'comoara2 foame1 impreuna1'], ['Zgomot', 'Noise', 'putere2 frica1 curaj1'],
  ['Liniște', 'Silence', 'odihna2 noapte2'], ['Secret', 'Secret', 'ascuns3 comoara1'], ['Povară', 'Burden', 'greu3'],
  ['Frică', 'Fear', 'frica3'], ['Sus', 'Up', 'cer3'], ['Nepotrivit', 'Mismatch', 'ciudat3'],
  ['Musafir', 'Guest', 'casa2 impreuna2 ascuns1'], ['Vecini', 'Neighbors', 'casa1 impreuna2'],
  ['Încăpățânat', 'Stubborn', 'greu2 putere1'], ['Ospăț', 'Feast', 'foame2 impreuna2'], ['Grăbit', 'Hurry', 'drum2 frica1'],
  ['Scânteie', 'Spark', 'lumina2 caldura2'], ['Adânc', 'Deep', 'apa2 ascuns2'],
  ['Pază', 'Guard', 'noapte1 frica1 casa1 lumina1'], ['Început', 'Beginning', 'lumina2 drum1 crestere1'],
  ['Nădejde', 'Promise', 'asteptare2 lumina1 cer1'], ['Sărbătoare', 'Party', 'bucurie3 impreuna1'],
  ['Grădină', 'Garden', 'crestere3'], ['Primăvară', 'Spring', 'crestere2 bucurie1 lumina1'], ['Trudă', 'Toil', 'munca3'],
  ['Meșter', 'Craftsman', 'munca2 casa1'], ['Surpriză', 'Surprise', 'ciudat2 bucurie2'],
  ['Belșug', 'Plenty', 'foame2 comoara1 crestere1'], ['Plâns', 'Tears', 'trist3 apa1'],
  ['Rămas', 'Farewell', 'trist2 singur1 drum1'], ['Mic', 'Tiny', 'crestere1 ascuns1 curaj1'],
  ['Uriaș', 'Giant', 'putere2 frica1 greu1'], ['Zbor', 'Flight', 'cer3 bucurie1'], ['Joacă', 'Play', 'bucurie3'],
  ['Iarnă', 'Winter', 'asteptare1 noapte1 ciudat1 odihna1'], ['Rod', 'Harvest', 'crestere3 foame1'],
  ['Greșeală', 'Mistake', 'ciudat1 trist1 greu1'], ['Podoabă', 'Jewel', 'comoara2 putere1'],
  ['Port', 'Harbor', 'apa1 drum1 casa1 odihna1'], ['Veghe', 'Vigil', 'noapte2 asteptare2'],
  ['Iertare', 'Forgiveness', 'impreuna2 bucurie1 trist1'], ['Dans', 'Dance', 'bucurie2 impreuna1'],
  ['Salvat', 'Rescued', 'bucurie1 apa1 curaj1 impreuna1'], ['Gălăgie', 'Racket', 'bucurie1 impreuna1 putere1'],
  ['Leac', 'Remedy', 'crestere1 odihna1 bucurie1'],
].map(([ro, en, m]) => ({ ro, en, m: Object.fromEntries(m.split(' ').map(x => [x.slice(0, -1), +x.slice(-1)])) }));

// Sunetele dintre care alege unul din echipă, când sunt cel puțin patru pe scenă. Se aud în boxele ecranului mare (vezi public/sunet.js).
const SUNETE = [
  { id: 'apa', nume: D('Valuri', 'Waves') }, { id: 'vant', nume: D('Vânt', 'Wind') }, { id: 'tunet', nume: D('Tunet', 'Thunder') },
  { id: 'foc', nume: D('Foc', 'Fire') }, { id: 'pasari', nume: D('Păsări', 'Birds') }, { id: 'raget', nume: D('Răget', 'Roar') },
  { id: 'pasi', nume: D('Pași', 'Footsteps') }, { id: 'galop', nume: D('Galop', 'Gallop') }, { id: 'ciocan', nume: D('Ciocan', 'Hammer') },
  { id: 'toba', nume: D('Tobă', 'Drum') }, { id: 'trambita', nume: D('Trâmbiță', 'Trumpet') }, { id: 'clopot', nume: D('Clopot', 'Bell') },
  { id: 'minune', nume: D('Minune', 'Miracle') }, { id: 'bani', nume: D('Monede', 'Coins') }, { id: 'sforait', nume: D('Sforăit', 'Snoring') },
];
// La ce sunete se gândesc jucătorii de probă, după motivele cărții.
const MOTIV_SUNET = {
  apa: ['apa'], asteptare: ['clopot', 'pasi'], casa: ['ciocan'], drum: ['pasi', 'galop'], cer: ['minune', 'pasari'], impreuna: ['pasi', 'clopot'], greu: ['toba', 'ciocan'], ciudat: ['minune', 'raget'],
  caldura: ['foc'], noapte: ['vant', 'sforait'], odihna: ['sforait'], lumina: ['minune', 'foc'], singur: ['vant'], ascuns: ['pasi', 'ciocan'], frica: ['tunet', 'raget'], putere: ['trambita', 'toba'],
  foame: ['ciocan', 'pasi'], curaj: ['toba', 'trambita'], comoara: ['bani'], trist: ['vant', 'clopot'], bucurie: ['trambita', 'pasari'], munca: ['ciocan'], crestere: ['pasari'],
};
// Un jucător de probă nu poate ieși în față, așa că ecranul scrie ce ar mima un om în locul lui.
const MIME = {
  cauta: D('caută ceva pe jos', 'looks for something on the ground'),
  orbit: D('își acoperă ochii de atâta lumină', 'shields their eyes from a blinding light'), mananca: D('mănâncă', 'eats'),
  trage: D('trage din greu de o funie', 'hauls on a rope'), urca: D('urcă o scară', 'climbs a ladder'), doarme: D('doarme', 'sleeps'),
  mandru: D('se plimbă mândru', 'struts about proudly'), creste: D('crește ca o plantă', 'grows like a plant'),
  alearga: D('aleargă', 'runs'), lumina: D('ține o lumânare aprinsă', 'holds up a lit candle'),
  furisat: D('se furișează', 'sneaks along'), zboara: D('zboară', 'flies'), paseste: D('merge cu grijă', 'steps very carefully'),
  sufla: D('suflă din toate puterile', 'blows as hard as possible'), striga: D('strigă', 'shouts'),
  arunca: D('aruncă ceva departe', 'throws something far away'), cara: D('cară ceva greu', 'carries something heavy'),
  vasleste: D('vâslește', 'rows a boat'), strecoara: D('se strecoară printr-un loc strâmt', 'squeezes through a narrow gap'),
  cutie: D('pipăie pereții unei cutii', 'feels the walls of a box'), vant: D('se luptă cu vântul', 'fights the wind'),
  sapa: D('sapă', 'digs'), trist: D('plânge', 'cries'), aduna: D('adună ceva de pe jos', 'picks things up off the ground'),
  bate: D('bate la o ușă', 'knocks on a door'), toarna: D('toarnă dintr-un ulcior', 'pours from a jug'),
  asculta: D('ascultă, cu mâna la ureche', 'listens, hand to ear'), scrie: D('scrie în aer', 'writes in the air'),
  danseaza: D('dansează', 'dances'), inoata: D('înoată', 'swims'), imbratiseaza: D('îmbrățișează pe cineva', 'hugs someone'),
  pescuieste: D('pescuiește', 'fishes'), impinge: D('împinge ceva greu', 'pushes something heavy'),
  incoroneaza: D('își pune o coroană', 'puts on a crown'), seinchina: D('se înclină adânc', 'bows down low'),
  stoarce: D('stoarce ceva ud', 'wrings out something wet'), canta: D('cântă la harpă', 'plays the harp'),
  framanta: D('frământă lut', 'kneads clay'), ofera: D('întinde un dar', 'holds out a gift'),
  imparte: D('împarte tuturor', 'hands something out to everyone'), seamana: D('aruncă semințe', 'scatters seeds'),
  rupe: D('rupe niște lanțuri', 'breaks out of chains'), numara: D('numără ceva de pe cer', 'counts something in the sky'),
  rade: D('râde', 'laughs'), inapoi: D('se dă înapoi, speriat', 'backs away, frightened'),
  leagana: D('leagănă un copil', 'rocks a baby'), sare: D('sare ca o broască', 'hops like a frog'),
  cade: D('se împiedică și cade', 'trips and falls'), ascunde: D('se ascunde, cu ochii mari', 'hides, eyes wide open'),
  liniste: D('ține degetul la buze', 'puts a finger to their lips'), stramba: D('face o strâmbătură acră', 'pulls a sour face'),
  dirijeaza: D('dirijează un cor', 'conducts a choir'), loveste: D('lovește cu ciocanul', 'swings a hammer'),
  casca: D('cască de somn', 'yawns'), sus: D('se uită în sus, cu gura căscată', 'stares up, mouth open'),
  spala: D('freacă ceva cu peria', 'scrubs something with a brush'),
  scufunda: D('se scufundă, ținându-se de nas', 'dives, holding their nose'), miroase: D('miroase ceva', 'sniffs something'),
  bea: D('bea din palmă', 'drinks from cupped hands'), tese: D('țese la război', 'weaves at a loom'),
  taie: D('taie cu foarfeca', 'cuts with scissors'), stranuta: D('strănută', 'sneezes'),
  schiop: D('sare într-un picior', 'hops on one foot'), palme: D('bate din palme', 'claps'),
  mangaie: D('mângâie o blană', 'strokes some fur'), falca: D('se ține de falcă', 'holds an aching jaw'),
  cap: D('cară ceva pe cap', 'carries something on their head'),
  cantareste: D('cântărește ceva în mâini', 'weighs something in each hand'), calareste: D('călărește', 'rides a horse'),
  brate: D('ține brațele sus, obosit', 'holds both arms up, exhausted'),
  aluneca: D('se dă pe derdeluș', 'goes down a snowy hill on a sled'),
  nemiscat: D('stă nemișcat ca o statuie', 'stands as still as a statue'),
  bosumflat: D('stă bosumflat, cu brațele încrucișate', 'sulks, arms crossed'),
  bandajeaza: D('bandajează o rană', 'bandages a wound'), intoarce: D('întoarce o clătită în tigaie', 'flips a pancake in a pan'),
  apleaca: D('se apleacă într-o parte, ca un turn strâmb', 'leans to one side, like a crooked tower'),
  incalzeste: D('își încălzește mâinile la foc', 'warms their hands by the fire'),
  presara: D('presară un praf de sare', 'sprinkles a pinch of salt'), coase: D('coase cu acul', 'sews with a needle'),
  umfla: D('se umflă, gata să plesnească', 'puffs up, ready to burst'), secera: D('seceră grâul', 'cuts wheat with a sickle'),
  piaptana: D('își piaptănă părul', 'combs their hair'), scutura: D('scutură ceva de pe mână', 'shakes something off their hand'),
  atinge: D('atinge ceva cu vârful degetului', 'touches something with a fingertip'),
  freaca: D('se freacă la ochi', 'rubs their eyes'),
  umar: D('merge înainte, dar se uită peste umăr', 'walks forward, looking back over a shoulder'),
  tava: D('duce o tavă plină', 'carries a full tray'), tremura: D('tremură de frig', 'shivers with cold'),
  citeste: D('citește dintr-o carte', 'reads from a book'), asteapta: D('așteaptă și tot așteaptă', 'waits and waits'),
};
const MOTIV_MIMA = {
  apa: 'vasleste', asteptare: 'asculta', casa: 'cutie', drum: 'paseste', cer: 'numara', impreuna: 'imbratiseaza', greu: 'impinge', ciudat: 'danseaza', caldura: 'sufla', noapte: 'orbit', odihna: 'doarme', lumina: 'lumina',
  singur: 'trist', ascuns: 'furisat', frica: 'inapoi', putere: 'mandru', foame: 'mananca', curaj: 'arunca', comoara: 'cauta', trist: 'trist', bucurie: 'sare', munca: 'sapa', crestere: 'creste',
};

// Poruncile regelui (în cod, „toane”): din tura a doua, fiecare echipă care urcă pe scenă primește una.
//   la: pe cine privește (mima ori cuvântul); t: cum se spune; ex: cuvinte pentru jucătorii de probă; coleg: cere cel puțin doi oameni.
//   Restul sunt reguli pe care le ține jocul singur (joc.js).
const TOANE = [
  { id: 'incet', la: 'mima', t: D('Totul se joacă cu încetinitorul.', 'Everything in slow motion.') },
  { id: 'repede', la: 'mima', t: D('Totul se joacă pe fugă.', 'Everything at top speed.') },
  { id: 'maini', la: 'mima', t: D('Se mișcă doar mâinile. Restul trupului e de piatră.', 'Only the hands may move. The rest is made of stone.') },
  { id: 'faramaini', la: 'mima', t: D('Mâinile stau la spate.', 'Hands stay behind the back.') },
  { id: 'spate', la: 'mima', t: D('Se joacă cu spatele la public.', 'Act with your back to the audience.') },
  { id: 'picior', la: 'mima', t: D('Se joacă într-un picior.', 'Act on one foot.') },
  { id: 'scaun', la: 'mima', t: D('Se joacă stând pe scaun.', 'Act sitting down on a chair.') },
  { id: 'statuie', la: 'mima', t: D('O singură statuie. Nimic nu mișcă.', 'One single statue. Nothing moves.') },
  { id: 'treistatui', la: 'mima', t: D('Trei statui, una după alta.', 'Three statues, one after another.') },
  { id: 'gheata', la: 'mima', t: D('Scena e de gheață.', 'The stage is made of ice.') },
  { id: 'armura', la: 'mima', t: D('Se joacă într-o armură de o sută de kilograme.', 'Act in a suit of armor that weighs a hundred kilos.') },
  { id: 'vant', la: 'mima', t: D('Pe scenă suflă un vânt puternic.', 'A strong wind is blowing on stage.') },
  { id: 'regesc', la: 'mima', t: D('Se joacă regește, cu mare plictiseală.', 'Act like royalty: terribly bored.') },
  { id: 'suta', la: 'mima', t: D('Se joacă la vârsta de o sută de ani.', 'Act as if you were a hundred years old.') },
  { id: 'gaina', la: 'mima', t: D('Totul se joacă găinește, cu aripi cu tot.', 'Act it all out like a chicken, wings included.') },
  { id: 'somn', la: 'mima', t: D('Se joacă pe jumătate în somn.', 'Act half asleep.') },
  { id: 'varfuri', la: 'mima', t: D('Se joacă pe vârfuri, să nu se trezească nimeni.', 'Act on tiptoe, so that nobody wakes up.') },
  { id: 'targ', la: 'mima', t: D('Se joacă la fel ca la târg: cartea trebuie vândută.', 'Act like a seller at the market: this card must be sold.') },
  { id: 'dirijor', la: 'mima', t: D('Se joacă de parcă în sală ar fi un cor de dirijat.', 'Act as if the audience were a choir and you the conductor.') },
  { id: 'obiect', la: 'mima', t: D('Se joacă folosind un obiect luat din sală.', 'Act using an object borrowed from the room.') },
  { id: 'faraRas', la: 'mima', t: D('Pe scenă nu se râde. Nici măcar nu se zâmbește.', 'No laughing on stage. Not even a smile.') },
  { id: 'frig', la: 'mima', t: D('Pe scenă e un frig cumplit.', 'It is freezing cold on stage.') },
  { id: 'dans', la: 'mima', t: D('Totul se dansează.', 'Everything must be danced.') },
  { id: 'furnica', la: 'mima', t: D('Se joacă de parcă totul ar fi cât o furnică.', 'Act as if everything were the size of an ant.') },
  { id: 'urias', la: 'mima', t: D('Se joacă de parcă totul ar fi cât un munte.', 'Act as if everything were the size of a mountain.') },
  { id: 'barca', la: 'mima', t: D('Scena e o barcă pe furtună.', 'The stage is a boat in a storm.') },
  { id: 'coada', la: 'mima', t: D('Povestea se joacă de la coadă la cap.', 'Act the story backwards, from the end to the beginning.') },
  { id: 'umbra', la: 'mima', t: D('Unul joacă, iar ceilalți copiază tot, cu o clipă întârziere.', 'One person acts, and the others copy everything, a moment late.'), coleg: true },
  { id: 'funie', la: 'mima', t: D('Toată echipa e legată cu o funie nevăzută.', 'The whole team is tied together with an invisible rope.'), coleg: true },
  { id: 'faptura', la: 'mima', t: D('Toată echipa e o singură făptură.', 'The whole team is one single creature.'), coleg: true },
  { id: 'perand', la: 'mima', t: D('Se mișcă unul singur odată. Ceilalți îngheață.', 'Only one person moves at a time. The others freeze.'), coleg: true },
  { id: 'mancare', la: 'cuvant', t: D('Cuvântul e ceva de mâncare.', 'The word is something to eat.'),
    ex: D(['Ciorbă', 'Colac', 'Smochine', 'Miere', 'Turtă', 'Struguri'], ['Soup', 'Pretzel', 'Figs', 'Honey', 'Flatbread', 'Grapes']) },
  { id: 'miros', la: 'cuvant', t: D('Cuvântul e un miros.', 'The word is a smell.'),
    ex: D(['Fum', 'Pâine', 'Ploaie', 'Lavandă', 'Mucegai', 'Rășină'], ['Smoke', 'Bread', 'Rain', 'Lavender', 'Mold', 'Resin']) },
  { id: 'poc', la: 'cuvant', t: D('Cuvântul e un zgomot, ca „poc” ori „sfârr”.', 'The word is a noise, like “bang” or “fizz”.'),
    ex: D(['Poc', 'Sfârr', 'Pâș', 'Buf', 'Țac', 'Vâjj'], ['Bang', 'Fizz', 'Splash', 'Thud', 'Snap', 'Whoosh']) },
  { id: 'vreme', la: 'cuvant', t: D('Cuvântul e o vreme: ceață, viscol, arșiță…', 'The word is a kind of weather: fog, blizzard, heatwave…'),
    ex: D(['Ceață', 'Viscol', 'Arșiță', 'Burniță', 'Furtună', 'Senin'], ['Fog', 'Blizzard', 'Heatwave', 'Drizzle', 'Storm', 'Sunshine']) },
  { id: 'meserie', la: 'cuvant', t: D('Cuvântul e o meserie.', 'The word is a job.'),
    ex: D(['Paznic', 'Pescar', 'Brutar', 'Dirijor', 'Vameș', 'Croitor'], ['Guard', 'Fisherman', 'Baker', 'Conductor', 'Taxman', 'Tailor']) },
  { id: 'litera', la: 'cuvant', t: D('Cuvântul începe cu litera {L}.', 'The word starts with the letter {L}.'), litera: true },
  { id: 'scurt', la: 'cuvant', t: D('Cuvântul are cel mult trei litere.', 'The word has three letters at most.'), maxLitere: 3,
    ex: D(['Dor', 'Foc', 'Lac', 'Vis', 'Jar', 'Sus', 'Pod', 'Noi'], ['Joy', 'Sky', 'Sea', 'Fog', 'Hot', 'Up', 'Ash', 'Old']) },
  { id: 'inventat', la: 'cuvant', t: D('Cuvântul e inventat pe loc și nu există în dicționar.', 'The word is made up on the spot and is in no dictionary.'),
    ex: D(['Zgrumbă', 'Plimbărac', 'Tristolici', 'Lumizbor', 'Bufnel', 'Năvălog'], ['Splorp', 'Wobblish', 'Gloomble', 'Snorzel', 'Flumbus', 'Dribbit']) },
  { id: 'bunica', la: 'cuvant', t: D('Cuvântul e unul pe care îl spunea bunica.', 'The word is one that Grandma used to say.'),
    ex: D(['Măiculiță', 'Laviță', 'Hărnicuță', 'Cufăr', 'Broboadă', 'Drăguță'], ['Goodness', 'Fiddlesticks', 'Dearie', 'Gracious', 'Whippersnapper', 'Nonsense']) },
  { id: 'bucatarie', la: 'cuvant', t: D('Cuvântul e un lucru din bucătărie.', 'The word is something from the kitchen.'),
    ex: D(['Oală', 'Strecurătoare', 'Cuptor', 'Polonic', 'Sită', 'Ulcior'], ['Pot', 'Colander', 'Oven', 'Ladle', 'Sieve', 'Jug']) },
  { id: 'diminutiv', la: 'cuvant', t: D('Cuvântul e un diminutiv, ca „norișor” ori „necăjel”.', 'The word is a name for something small, like “piglet” or “droplet”.'),
    ex: D(['Norișor', 'Necăjel', 'Drumeag', 'Luminiță', 'Căsuță', 'Fricuță'], ['Piglet', 'Droplet', 'Kitten', 'Duckling', 'Booklet', 'Sapling']) },
];

// Ce strigă vestitorul cât urcă echipa pe scenă.
const STRIGARI = [
  D('Faceți loc, oameni buni: vine teatrul în târg!', 'Make way, good people: the theater is in town!'),
  D('Gurile închise, ochii deschiși!', 'Mouths shut, eyes open!'),
  D('Bilete nu mai sunt. Scaune, nici atât.', 'No tickets left. No chairs, either.'),
  D('Actorii au repetat zile întregi. Adică deloc.', 'The actors have rehearsed for days. Well, not at all.'),
  D('Trupa a jucat și la curtea regelui. O singură dată.', 'This troupe has even played for the king. Once.'),
  D('Decorul s-a pierdut pe drum. Au rămas talentul și curajul.', 'The scenery got lost on the way. Talent and courage made it.'),
  D('Dacă nu pricepeți nimic, aplaudați: poate era artă.', 'If you don’t understand a thing, clap: it may have been art.'),
  D('Se caută critici de teatru. Plata: un covrig.', 'Theater critics wanted. Pay: one pretzel.'),
  D('Florile se aruncă pe scenă fără ghiveci.', 'Flowers may be thrown on stage. Without the pot, please.'),
  D('Cine ghicește se laudă. Cine nu ghicește zice că era prea ușor.', 'Those who guess it, brag. Those who don’t, say it was too easy.'),
  D('Fierarul a lăsat ciocanul, brutarul a lăsat pâinea: toți se uită încoace.', 'The smith left his hammer, the baker left his bread: everyone is looking this way.'),
  D('Să se audă musca! Apoi, sunetele.', 'So quiet you could hear a fly! Then, the sounds.'),
  D('Nu dați de mâncare actorilor în timpul spectacolului.', 'Please do not feed the actors during the show.'),
  D('Ultima trupă a primit drept plată o gâscă. Gâsca a plecat prima.', 'The last troupe was paid with a goose. The goose left first.'),
  D('Primul rând să nu se sperie. Ultimul, nici atât.', 'Front row, don’t be scared. Back row, even less so.'),
  D('Regele intră fără bilet, dar stă în picioare.', 'The king gets in without a ticket, but he has to stand.'),
  D('Orice asemănare cu un actor adevărat e întâmplătoare.', 'Any resemblance to a real actor is purely accidental.'),
  D('Cine a venit să doarmă să se trezească: începe!', 'Whoever came here to sleep, wake up: it’s starting!'),
  D('Să lăsăm cuvintele la garderobă.', 'Let us leave our words at the cloakroom.'),
  D('Moara s-a oprit, ca să vadă și morarul.', 'The mill has stopped, so that the miller can watch too.'),
];

// Tutorialul de la începutul fiecărui meci: o rundă de probă, în ceva mai mult de un minut. Pașii (în milisecunde) îi știu și
// motorul, și ecranul, și telefoanele: cartea, culoarea, cuvântul, mima, momelile, votul, punctele, încălzirea.
const TUTORIAL = [7000, 4400, 3800, 8200, 7400, 15000, 22500, 9500];
const PAS = { carte: 0, culoare: 1, cuvant: 2, mima: 3, momeli: 4, vot: 5, puncte: 6, incalzire: 7 };
const PUNCTE_LA = [0, 2800, 9300, 16800]; // în pasul cu punctele, când vine fiecare regulă
// Ce scrie la fiecare pas, pe ecran și pe telefoane. Fraze scurte: se citesc o singură dată, din fundul sălii.
// La puncte, fiecare rând e altă regulă; la ceilalți pași, al doilea rând se scrie mai mic.
const SPUNE = {
  morala: D('Deci: indicii bune, dar nu perfecte!', 'So: good clues, but not perfect ones!'),
  echipe: [
    [D('O echipă vede o carte cu un desen. Doar ea!', 'One team sees a card with a picture. Nobody else does!'), D('Nu trebuie să știi Biblia: contează doar ce se vede în desen.', 'You don’t need to know the Bible: only what you see in the picture counts.')],
    [D('Unul din echipă alege o culoare care se potrivește cu desenul.', 'One of them picks a color that fits the picture.')],
    [D('Altul scrie un singur cuvânt.', 'Another one writes a single word.')],
    [D('Apoi iese toată echipa în față și mimează pe viu, fără vorbe!', 'Then the whole team steps up front and mimes it live, without a word!'), D('Cine dă culoarea și cine cuvântul se trage la sorți.', 'Who gives the color and who gives the word is drawn by lot.')],
    [D('Celelalte echipe pun cărți false, care se potrivesc cu indiciile.', 'The other teams add false cards that fit the clues too.'), D('Ca să se păcălească unele pe altele!', 'So that they can fool each other!')],
    [D('Care e cartea adevărată? Votați acum, pe telefon!', 'Which card is the real one? Vote now, on your phone!')],
    [D('Aceasta era cartea adevărată!', 'This was the real card!'),
      D('Dacă ghicesc doar unele echipe, ele iau câte 3 puncte. Și echipa de pe scenă ia 3!', 'If only some teams guess it, they get 3 points each. And the team on stage gets 3 too!'),
      D('Dacă ghicesc toate ori niciuna, echipa de pe scenă nu ia nimic. Celelalte iau câte 2.', 'If all of them guess it, or none, the team on stage gets nothing. The others get 2 each.'),
      D('În plus, luați un punct pentru fiecare echipă păcălită de cartea voastră falsă.', 'On top of that, you get a point for every team fooled by your false card.')],
    [D('Încălzirea! Toată lumea în picioare. Mimați toți deodată:', 'Warm-up time! Everybody up. Now mime, all together:')],
  ],
  singuri: [
    [D('Un om vede o carte cu un desen. Ceilalți, nu!', 'One person sees a card with a picture. The others don’t!'), D('Nu trebuie să știi Biblia: contează doar ce se vede în desen.', 'You don’t need to know the Bible: only what you see in the picture counts.')],
    [D('Alege o culoare care se potrivește cu desenul.', 'They pick a color that fits the picture.')],
    [D('Scrie un singur cuvânt.', 'They write a single word.')],
    [D('Apoi iese în față și mimează pe viu, fără vorbe!', 'Then they step up front and mime it live, without a word!'), D('Fiecare ajunge pe scenă, pe rând.', 'Everyone gets a turn on stage.')],
    [D('Ceilalți pun cărți false, care se potrivesc cu indiciile.', 'The others add false cards that fit the clues too.'), D('Ca să se păcălească unii pe alții!', 'So that they can fool each other!')],
    [D('Care e cartea adevărată? Votați acum, pe telefon!', 'Which card is the real one? Vote now, on your phone!')],
    [D('Aceasta era cartea adevărată!', 'This was the real card!'),
      D('Dacă ghicesc doar unii, ei iau câte 3 puncte. Și cine a mimat ia 3!', 'If only some guess it, they get 3 points each. And whoever mimed gets 3 too!'),
      D('Dacă ghicesc toți ori nimeni, cine a mimat nu ia nimic. Ceilalți iau câte 2.', 'If everyone guesses it, or no one, whoever mimed gets nothing. The others get 2 each.'),
      D('În plus, iei un punct pentru fiecare om păcălit de cartea ta falsă.', 'On top of that, you get a point for every person fooled by your false card.')],
    [D('Încălzirea! Toată lumea în picioare. Mimați toți deodată:', 'Warm-up time! Everybody up. Now mime, all together:')],
  ],
};
// Câte un exemplu pe meci: cartea, momelile și indiciile echipei; mima e spusă în cuvinte. Culoarea singură și cuvântul
// singur se potrivesc la două-trei cărți; abia toate trei la un loc duc la cea adevărată.
const PILDE = [
  { carte: 'perna', momeli: ['valuri', 'leu', 'undita'], culoare: 'albastru', cuvant: D('Somn', 'Sleep'), mima: D('doarme și se leagănă ca pe valuri', 'sleeps and rocks as if on waves') },
  { carte: 'fiul', momeli: ['strut', 'vantul', 'gaina'], culoare: 'galben', cuvant: D('Acasă', 'Home'), mima: D('aleargă, apoi îmbrățișează pe cineva', 'runs, then hugs someone') },
  { carte: 'leu', momeli: ['perna', 'prastie', 'lupmiel'], culoare: 'galben', cuvant: D('Curaj', 'Courage'), mima: D('doarme, apoi trage cu ochiul, speriat', 'sleeps, then peeks out, frightened') },
  { carte: 'semanator', momeli: ['corbi', 'spice', 'vantul'], culoare: 'galben', cuvant: D('Câmp', 'Field'), mima: D('aruncă semințe, apoi alungă păsări', 'scatters seeds, then chases birds away') },
  { carte: 'cuptor', momeli: ['marea', 'tufis', 'carul'], culoare: 'roșu', cuvant: D('Plimbare', 'Stroll'), mima: D('se plimbă și își șterge fruntea', 'strolls about, wiping their forehead') },
  { carte: 'undita', momeli: ['navod', 'valuri', 'banul'], culoare: 'albastru', cuvant: D('Uriaș', 'Giant'), mima: D('pescuiește, apoi se sperie de ce a prins', 'fishes, then gets a fright from the catch') },
];
// Încălzirea de la sfârșitul tutorialului: toată sala mimează odată.
const INCALZIRI = [
  D('un cocoș care cântă dimineața', 'a rooster crowing at dawn'),
  D('un leu care cască', 'a lion yawning'),
  D('o trâmbiță care nu vrea să sune', 'a trumpet that refuses to play'),
  D('o cămilă care mestecă', 'a camel chewing'),
  D('un rege căruia îi cade coroana', 'a king whose crown is falling off'),
  D('un pescar care a prins ceva prea mare', 'a fisherman who caught something too big'),
  D('cineva care caută un ban pe jos', 'someone looking for a coin on the floor'),
  D('un măgar care nu vrea să meargă', 'a donkey that refuses to move'),
  D('cineva care merge pe gheață', 'someone walking on ice'),
  D('o furnică ce cară un bob uriaș', 'an ant carrying a giant grain'),
  D('un copac pe vânt', 'a tree in the wind'),
  D('un păstor care își numără oile și adoarme', 'a shepherd who counts his sheep and falls asleep'),
];

const NUME_BOTI = {
  ro: ['Ilarie', 'Floarea', 'Ambrozie', 'Zamfira', 'Vasile', 'Ileana', 'Pafnutie', 'Smaranda', 'Isidor', 'Domnica', 'Teodor', 'Casiana', 'Grigore', 'Ruxandra',
    'Haralambie', 'Safta', 'Manole', 'Veta', 'Anghel', 'Parascheva', 'Chiriac', 'Anica', 'Neculai', 'Tudora', 'Sofronie', 'Lența', 'Gherasim', 'Catinca'],
  en: ['Alfred', 'Agnes', 'Ambrose', 'Beatrice', 'Basil', 'Cecily', 'Conrad', 'Edith', 'Edmund', 'Eleanor', 'Geoffrey', 'Gwen', 'Harold', 'Isolde',
    'Leofric', 'Mabel', 'Osbert', 'Matilda', 'Percival', 'Rosamund', 'Roland', 'Sybil', 'Thaddeus', 'Ursula', 'Wilfred', 'Winifred', 'Gilbert', 'Maud'],
};

// Cuvântul nu poate fi nume propriu: ar ajuta doar pe cine știe povestea. Pe cele mai cunoscute le oprim aici.
const NUME_PROPRII = ('adam eva noe avraam avram sara isaac iacov esau rebeca rahela lea iosif faraon moise aaron miriam iosua ierihon rahab ghedeon samson dalila rut boaz naomi samuel ' +
  'saul david goliat ionatan solomon ilie elisei iona ninive daniel nabucodonosor babilon babel ezechiel isaia ieremia iov estera neemia ezra osea amos zaharia maria iosif isus iisus hristos cristos ' +
  'mesia petru simon andrei ioan iacob matei marcu luca toma iuda pavel barnaba sila timotei stefan filip zaheu lazar marta nicodim pilat irod betleem nazaret ierusalim galileea iordan sinai eden ' +
  'egipt israel sodoma gomora goliath leviatan behemot satana gabriel mihail balaam naaman iair barac debora ana eli caleb corint efes roma ' +
  'eve noah abraham isaac jacob rebecca rebekah rachel leah joseph pharaoh moses joshua jericho gideon delilah ruth elijah elisha jonah nineveh nebuchadnezzar babylon ezekiel isaiah jeremiah esther ' +
  'nehemiah hosea zechariah mary jesus christ messiah peter andrew james john matthew luke thomas judas paul barnabas silas timothy stephen philip zacchaeus lazarus martha nicodemus pilate herod ' +
  'bethlehem nazareth jerusalem galilee jordan egypt sodom gomorrah leviathan behemoth satan michael jairus barak deborah hannah corinth ephesus rome').split(' ');

for (const x of [ANIMALE, BRESLE, NUME_CULORI, SUNETE, MIME, TOANE, STRIGARI, SPUNE, PILDE, INCALZIRI]) viu(x);
const api = { L, LIMBI, puneLimba, inLimba, limbaDeAcum: () => limba, NUME, ANIMALE, BRESLE, CULORI_SINGUR, CULORI, NUME_CULORI, CUVINTE, SUNETE, MOTIV_SUNET, MIME, MOTIV_MIMA, TOANE, STRIGARI, TUTORIAL, PAS, PUNCTE_LA, SPUNE, PILDE, INCALZIRI, NUME_BOTI, NUME_PROPRII };
if (NODE) module.exports = api;
else (globalThis.TREI = globalThis.TREI || {}).continut = api;
})();
