#!/usr/bin/env node
'use strict';
// Sunetele și muzica jocului, făcute cu modelele ElevenLabs de pe fal.ai. Fiecare încercare costă bani.
//   node atelier/sunete.js                       arată ce lipsește și cam cât costă; nu cheltuie nimic
//   node atelier/sunete.js --da cocos leu        face încercările care lipsesc pentru sunetele numite
//   node atelier/sunete.js --da --sunete         toate sunetele scurte
//   node atelier/sunete.js --da --muzica         toate piesele
//   … --inca 2       încă atâtea încercări, peste cele făcute
//   … --cerere 'Lion roar'   cu altă cerere decât cea scrisă mai jos, ca s-o încerci
//   … --plafon 10    se oprește când sunetele și muzica au ajuns, toate pornirile la un loc, la 10 dolari
// Încercările rămân în lucru/sunete/<nume>-<numărul>.wav. Pe care o ia jocul se scrie în alese.json; duce-sunete.js o taie,
// o potrivește ca tărie și o pune în public/sunete/. Cheia: ca la desene (vezi fal.js).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { cerere, adu, cheltuit, LUCRU } = require('./fal.js');
const DOSAR = path.join(LUCRU, 'sunete');

// ——— sunetele scurte: [secunde, încercări, cererea ori cererile, pe rând] ———
// Aici sunt doar cererile care au dat sunetele alese. La animale, cele lungi aduc des glasuri de om care imită; cele scurte, ca
// într-un catalog de sunete, merg mai bine. Răgetul de pe scenă e tot al leului.
const SCURTE = {
  // glasul fiecărui animal, când cineva salută sala cu el
  'a-magarita': [2.8, 4, 'Donkey braying loudly, real donkey, farm field recording'],
  'a-corb': [1.8, 4, ['A raven croaking two times, deep throaty kraa kraa, close-up, clean dry recording, no background noise', 'Raven cawing, real raven, wildlife recording']],
  'a-cocos': [2.4, 4, 'A proud rooster crowing cock-a-doodle-doo, loud, close-up, clean dry recording, no background noise'],
  'a-porumbel': [2.0, 4, 'A single dove cooing, soft round coo-cooo-coo, very close, clean dry recording, no background noise'],
  'a-leu': [2.6, 4, ['Male African lion roaring loudly', 'Lion roar, real lion, loud, wildlife recording']],
  'a-furnica': [1.8, 4, ['A tiny cartoon ant marching: very fast tiny pattering footsteps and tiny high-pitched squeaky grunts, comedic, clean, no background noise', 'Tiny cartoon creature running, fast squeaky little steps']],
  'a-camila': [2.6, 4, ['Camel groaning and grunting, real camel, field recording', 'A grumpy camel groaning and gurgling loudly, long funny complaining bellow, close-up, clean dry recording, no background noise']],
  'a-vultur': [1.8, 4, 'An eagle screaming, one piercing majestic screech, close-up, clean recording, no background noise'],
  'a-oaie': [1.6, 4, 'One sheep bleating, a single long funny baaa, close-up, clean dry recording, no background noise'],
  'a-berbec': [2.0, 4, ['Old male sheep bleats, deep hoarse voice', 'Ram bleating, deep loud baa, real ram, farm recording']],
  'a-peste': [2.2, 4, ['Cartoon underwater bubbles, blub blub blub', 'Big bubbles rising under water, glug glug glug']],
  'a-cal': [2.2, 4, 'A horse neighing loudly, one long proud whinny, close-up, clean dry recording, no background noise'],
  'a-cerb': [2.6, 4, ['A red deer stag bellowing in the forest in autumn, one deep long rutting roar, close-up, clean recording', 'Red deer stag roaring during the rut, wildlife recording']],
  'a-albina': [1.8, 4, 'One fat bumblebee flying quickly past the microphone, loud funny buzz that comes and goes, clean dry recording'],
  'a-ied': [1.6, 4, 'A baby goat bleating, high-pitched funny shaky meh-eh-eh, close-up, clean dry recording, no background noise'],
  'a-behemot': [2.4, 4, ['Hippo honking and wheezing in a river, loud', 'Hippos calling, deep honk honk honk']],

  // sunetele dintre care alege al patrulea om din echipă
  's-apa': [3.6, 3, 'One big sea wave rolling in, crashing on the shore and washing back over pebbles, clean, close'],
  's-vant': [3.4, 3, 'Strong cold wind howling and whistling through a castle tower, one rising and falling gust'],
  's-tunet': [3.6, 3, 'One huge thunderclap very close, sharp crack and then a long deep rolling rumble, no rain'],
  's-foc': [3.2, 4, 'Fireplace, burning logs crackling'],
  's-pasari': [3.0, 3, 'A few small songbirds chirping happily on a spring morning, bright and close, no wind, no traffic'],
  's-pasi': [3.0, 3, 'Slow heavy footsteps in leather boots on a stone floor in an empty castle hall, six steps, clear'],
  's-galop': [3.0, 3, 'One horse galloping past on hard ground, fast rhythmic hoofbeats, close and clear'],
  's-ciocan': [2.8, 3, 'A blacksmith hammering hot iron on an anvil, five clear ringing strikes'],
  's-toba': [3.0, 4, 'Marching drum beat on large skin drums, boom boom boom boom'],
  's-trambita': [3.2, 3, 'A medieval herald trumpet playing one short royal call, natural brass trumpet, proud, no other instruments'],
  's-clopot': [3.8, 3, 'A large old church bell tolling two times, deep bronze, long resonance, close to the tower'],
  's-minune': [3.0, 3, 'A miracle happens: shimmering rising harp glissando with glowing bells and a soft heavenly choir ah'],
  's-bani': [2.4, 4, 'Gold coins spilling onto a wooden table'],
  's-sforait': [3.2, 3, 'A big man snoring loudly, one long comical snore in and a whistling breath out, close-up'],

  // sunetele jocului
  'j-intra': [1.0, 4, 'A small medieval brass hand bell rung once, bright friendly ding, short'],
  'j-numara': [1.2, 4, 'One single hit on a big deep medieval skin drum in a stone hall, strong and short'],
  'j-incepe': [2.0, 4, 'One huge drum hit together with a bright gong, the show begins, short and powerful'],
  'j-aprinde': [2.2, 4, 'A tall stained glass window lights up with sunlight: warm soft whoosh and shimmering glass chimes'],
  'j-pas': [1.8, 4, 'Two soft medieval handbells, a gentle ding-dong that announces the next part, warm hall reverb'],
  'j-cuvant': [2.0, 4, 'A quill pen writes one quick word on parchment and a soft lute chord rings at the end'],
  'j-gata': [0.9, 4, 'A candle is lit: tiny soft flame puff with one small bright chime'],
  'j-carte': [0.6, 4, 'One thick playing card is slapped down on a wooden table, short, crisp'],
  'j-amesteca': [1.6, 4, 'A deck of thick cards being shuffled quickly on a wooden table, crisp riffle'],
  'j-tic': [0.5, 4, 'One dry wood block tick, short, woody, low'],
  'j-pacalit': [1.8, 4, 'A comical medieval bassoon plays a short sad descending wah-wah-waaah, somebody has been fooled, funny'],
  'j-duruit': [2.6, 4, 'A medieval field drum roll with a crescendo, building suspense, ends abruptly, no cymbal'],
  'j-adevarata': [4.0, 4, 'Triumphant heavenly choir sings one glorious bright aaah with church bells and a harp glissando, the truth is revealed'],
  'j-punct': [0.9, 4, 'One single clear glockenspiel note, bright golden bell, short'],
  'j-fanfara': [5.0, 4, 'A short royal medieval victory fanfare with natural trumpets and kettle drums, joyful, ends with one long held final chord'],
  'j-porunca': [2.4, 4, 'Two royal trumpets announce the king, very short fanfare'],
  'j-bastonul': [2.2, 4, 'A heavy wooden staff pounds three times on a wooden stage floor, slow, before a theatre play begins'],
  'j-buton': [0.5, 4, 'One small wooden latch click with a soft metal touch, short, pleasant user interface sound'],
  'j-pagina': [1.1, 4, 'One big old parchment page of a heavy medieval book is turned, close-up, crisp'],
  'j-aplauze-mic': [2.8, 4, ['Five people clapping happily in a small stone hall, no voices', 'Small audience applause, happy, indoor']],
  'j-aplauze-mare': [3.6, 4, 'About twenty people clapping and cheering joyfully in a medieval hall, warm, bravo atmosphere, no words'],
};

// ——— muzica ———
// Aceleași instrumente și aceeași sală în toate piesele, ca să țină una de alta.
const TRUPA = ['authentic medieval folk music', 'acoustic instruments only', 'instrumental', 'lute', 'wooden recorder flute', 'vielle (medieval fiddle)', 'hurdy-gurdy', 'frame drum', 'small tambourine', 'live recording in a warm stone hall', 'rich natural reverb', 'great production quality'];
const FARA = ['vocals', 'lyrics', 'singing', 'synthesizer', 'electronic', 'electric guitar', 'modern drum kit', 'cinematic trailer', 'horror', 'sad'];
const bucata = (text, s, stiluri, fara = []) => ({ text, duration_ms: s * 1000, positive_styles: stiluri, negative_styles: FARA.concat(fara), context_adherence: 'high' });
const PIESE = {
  tabara: [ // cât se adună lumea
    { dupa: ['final-1', 4, 32, 'low'], ...bucata('[Theme A, the whole band from the first second]\n{lute strums the dance, fiddle and recorder play the merry melody together, frame drum and tambourine, hurdy-gurdy drone}', 32, [...TRUPA, 'cheerful medieval tavern and village feast', 'everybody is welcome', 'catchy melody', '6/8 dance', '112 BPM', 'G mixolydian'], ['solo intro', 'slow intro', 'classical guitar']) }, // cu aceeași trupă ca la sărbătoarea de la sfârșit
    bucata('[Theme B, answer]\n{fiddle leads a new happy melody, recorder answers, the drum goes on}', 28, ['cheerful medieval village feast', 'full ensemble', '6/8 dance', '112 BPM', 'G mixolydian'], ['classical guitar']),
    bucata('[Theme C, lighter]\n{psaltery and plucked lute play softly and playfully, only hand drum, then recorder trills}', 28, ['playful, intimate, light', 'medieval dance', '6/8 dance', '112 BPM', 'G mixolydian'], ['classical guitar']),
    bucata('[Theme A, everybody dances]\n{whole band with bagpipe drone, hand claps and tambourine, joyful}', 32, ['cheerful medieval village feast', 'full ensemble', '6/8 dance', '112 BPM', 'G mixolydian'], ['classical guitar', 'fade out']),
  ],
  culise: [ // cine urcă pe scenă
    bucata('[Theme A]\n{plucked lute and pizzicato fiddle on tiptoe, frame drum with fingers, expectation}', 28, [...TRUPA, 'playful anticipation', 'getting ready behind the curtain', 'curious and light', '4/4', '112 BPM', 'G dorian']),
    bucata('[Theme A, busier]\n{recorder adds short cheeky answers, hand claps, no ending}', 32, ['playful anticipation', 'a little faster feeling', '4/4', '112 BPM', 'G dorian', 'steady groove until the last second'], ['fade out', 'final chord']),
  ],
  mima: [ // cineva mimează în fața tuturor
    bucata('[Theme A]\n{a comical crumhorn and pizzicato strings play a bouncy, clumsy jester tune, light hand drum}', 30, [...TRUPA, 'medieval jester comedy', 'crumhorn', 'bouncy, silly, good-natured', 'light and airy with space between the notes', '4/4', '120 BPM', 'F major']),
    bucata('[Theme B]\n{the recorder hops around the crumhorn, tiny stops and starts, no ending}', 30, ['medieval jester comedy', 'bouncy, silly, good-natured', '4/4', '120 BPM', 'F major', 'steady groove until the last second'], ['fade out', 'final chord']),
  ],
  momeala: [ // celelalte echipe pun cărți false
    bucata('[Theme A]\n{low plucked lute walks on tiptoe like a sly fox, soft hand drum, sneaky recorder}', 30, [...TRUPA, 'sly and mischievous', 'a clever fox makes a plan', 'quiet and sneaky', 'psaltery', '4/4', '96 BPM', 'E dorian']),
    bucata('[Theme B]\n{psaltery and lute in question and answer, the drone comes closer, no ending}', 30, ['sly and mischievous', 'quiet and sneaky', '4/4', '96 BPM', 'E dorian', 'steady groove until the last second'], ['fade out', 'final chord']),
  ],
  vot: [ // care e cartea adevărată?
    bucata('[Theme A]\n{steady repeating harp and lute figure, soft heartbeat of a deep drum, warm hurdy-gurdy drone}', 30, [...TRUPA, 'gentle suspense', 'thinking hard, time is running', 'medieval harp', 'mysterious but warm', '4/4', '100 BPM', 'A dorian']),
    bucata('[Theme A, rising]\n{fiddle holds long notes above the figure, the drum gets a little stronger, no ending}', 30, ['gentle suspense', 'slowly rising tension', '4/4', '100 BPM', 'A dorian', 'steady groove until the last second'], ['fade out', 'final chord']),
  ],
  povestea: [ // cartea adevărată și povestea ei
    bucata('[Theme A]\n{solo medieval harp plays a tender, hopeful melody, like a story told by the fire}', 30, ['medieval harp', 'solo harp', 'instrumental', 'tender, warm and hopeful', 'lullaby', 'bright major key', 'live recording in a stone chapel', 'long natural reverb', 'great production quality', '3/4', '76 BPM', 'D major'], ['choir', 'choral', 'organ', 'mournful', 'solemn', 'drone', 'ambient pad']),
    bucata('[Theme A with a friend]\n{wooden recorder sings the melody above the harp, soft fiddle holds warm notes}', 30, ['medieval harp', 'wooden recorder flute', 'soft vielle', 'instrumental', 'tender, warm and hopeful', 'bright major key', '3/4', '76 BPM', 'D major'], ['choir', 'choral', 'organ', 'mournful', 'solemn', 'ambient pad']),
  ],
  final: [ // sărbătoarea de la sfârșit
    bucata('[Theme A]\n{joyful victory dance: shawms, fiddle, recorders, drums and tambourines, hand claps}', 30, [...TRUPA, 'jubilant victory feast', 'shawm', 'natural trumpets', 'energetic circle dance', '6/8', '126 BPM', 'D major']),
    bucata('[Theme A, everyone]\n{the whole hall dances, bells ring, no ending}', 30, ['jubilant victory feast', 'church bells', 'energetic circle dance', '6/8', '126 BPM', 'D major', 'steady groove until the last second'], ['fade out', 'final chord']),
  ],
};

const durata = n => (SCURTE[n] ? SCURTE[n][0] : PIESE[n].reduce((s, b) => s + b.duration_ms, 0) / 1000);
const pret = n => (SCURTE[n] ? +(SCURTE[n][0] * 0.002).toFixed(4) : +(Math.ceil(durata(n) / 60) * 0.6).toFixed(2));
const incercari = n => (SCURTE[n] ? SCURTE[n][1] : 1);
const cererea = (n, k) => { const c = [].concat(SCURTE[n][2]); return c[(k - 1) % c.length]; };
const facute = n => (fs.existsSync(DOSAR) ? fs.readdirSync(DOSAR).map(f => f.match(/^(.+)-(\d+)\.wav$/)).filter(m => m && m[1] === n).map(m => +m[2]) : []);

// O piesă poate lua felul de a suna de la alta, deja făcută: `dupa` de la prima ei bucată spune încercarea și secundele.
const mostra = ([f, a, b, tarie]) => ({ audio_url: 'data:audio/mpeg;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-ss', String(a), '-t', String(b - a), '-i', path.join(DOSAR, f + '.wav'), '-b:a', '128k', '-f', 'mp3', '-'], { maxBuffer: 1 << 26 }).toString('base64'), start_ms: 0, end_ms: (b - a) * 1000, strength: tarie });
const plan = n => PIESE[n].map(({ dupa, ...b }) => (dupa ? { ...b, audio_reference: mostra(dupa) } : b));

async function fa(n, k, alta) {
  const muzica = !SCURTE[n], corp = muzica ? { composition_plan: { chunks: plan(n) }, output_format: 'pcm_44100' } : { text: alta || cererea(n, k), duration_seconds: SCURTE[n][0], prompt_influence: 0.5, output_format: 'pcm_44100' };
  const r = await cerere(muzica ? 'elevenlabs/music/v2.5' : 'elevenlabs/sound-effects/v3', corp, (muzica ? 'muzica-' : 'sunet-') + n + '-' + k, pret(n));
  const f = path.join(DOSAR, `${n}-${k}.wav`);
  fs.writeFileSync(f + '.nou', await adu(r.audio.url)); fs.renameSync(f + '.nou', f); // un sunet plătit nu rămâne niciodată pe jumătate scris
}

module.exports = { SCURTE, PIESE, DOSAR, facute, cererea };
if (require.main === module) (async () => {
  const arg = process.argv.slice(2), are = x => arg.includes(x), dupa = (x, d) => (are(x) ? +arg[arg.indexOf(x) + 1] : d);
  const plafon = dupa('--plafon', 10), inca = dupa('--inca', 0), alta = are('--cerere') ? arg[arg.indexOf('--cerere') + 1] : '';
  const numite = arg.filter((x, i) => !x.startsWith('--') && !['--plafon', '--inca', '--cerere'].includes(arg[i - 1]));
  const straine = numite.filter(n => !SCURTE[n] && !PIESE[n]);
  if (straine.length) { console.error('Nu știu sunetele: ' + straine.join(', ')); process.exit(1); }
  const toate = Object.keys(SCURTE).filter(() => are('--sunete') || !are('--muzica')).concat(Object.keys(PIESE).filter(() => are('--muzica') || !are('--sunete')));
  const lista = (numite.length ? numite : toate).flatMap(n => {
    const am = facute(n), cate = inca ? am.length + inca : incercari(n), max = Math.max(0, ...am);
    return Array.from({ length: Math.max(0, cate - am.length) }, (_, i) => [n, max + 1 + i]);
  });
  console.log(`De făcut: ${lista.length} (${[...new Set(lista.map(x => x[0]))].join(', ') || 'nimic'}); cam ${lista.reduce((s, x) => s + pret(x[0]), 0).toFixed(2)} $. Cheltuit până acum pe sunete: ${cheltuit(true).toFixed(2)} $.`);
  if (!are('--da') || !(numite.length || are('--sunete') || are('--muzica'))) { console.log('Nu am făcut nimic. Pentru sunete: --da și numele, --da --sunete ori --da --muzica.'); return; }
  fs.mkdirSync(DOSAR, { recursive: true });
  const rand = lista.slice(); let gata = 0, oprit = '';
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let x; !oprit && (x = rand.shift());) {
      if (cheltuit(true) + pret(x[0]) > plafon) { oprit = `aș trece de plafonul de ${plafon} $`; break; }
      try { await fa(...x, alta); gata++; console.log(`${x.join('-')} ✓ (${gata}/${lista.length})`); }
      catch (e) { console.log(`${x.join('-')} ✗ ${e.message}`); process.exitCode = 1; if ([401, 402, 403].includes(e.cod)) oprit = 'fal.ai a refuzat cheia sau nu mai e credit'; }
    }
  }));
  console.log(`Gata: ${gata} din ${lista.length}${oprit ? '; oprit: ' + oprit : ''}. Cheltuit pe sunete: ${cheltuit(true).toFixed(2)} $.`);
})();
