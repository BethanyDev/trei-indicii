'use strict';
// Desenele mici ale jocului, în același tuș ca pe cărți: animalele jucătorilor, sunetele, mâna care arată locul din față
// și sala în care cineva mimează. Planșele se taie în semne cu semne.py. Fiecare desen costă bani, ca la deseneaza.js.
//   node atelier/semne.js                 arată ce mai e de desenat
//   node atelier/semne.js --da [nume…]    desenează ce lipsește → lucru/semne/<nume>.png
const { deseneaza } = require('./fal.js');

const STIL = `in EXACTLY the drawing and colouring style of the attached reference images (details of hand-drawn maps in the manner of a late-Gothic Bohemian chronicle, around 1400): warm dark-brown ink outlines, thick at the edge and thin inside, sparse parallel hatching, flat muted earthy colours with soft shading, serious medieval faces. Take ONLY the style from the references: do not copy their people, buildings, banners or coats of arms.`;
const FARA = 'No letters, no numbers, no signature, no frames, no shields, no ground, no cast shadows, no parchment.';
const plansa = (coloane, randuri, ce, lista) => `A sheet of ${lista.length} separate small drawings for a board game, ${STIL}
LAYOUT: the background is fully transparent. The drawings stand in a strict, even grid of ${coloane} columns and ${randuri} rows, one in the centre of each cell, all about the same size, each filling about 80% of its cell, with clear empty space between them; nothing touches its neighbour or the edge of the image.
${ce}
Each one has to be recognised at a glance at the size of a fingernail: one simple, strong silhouette, a continuous thick dark-brown outer outline, few inner lines, clear flat colours. ${FARA}
In reading order, from left to right and from top to bottom:
${lista.map((x, i) => `${i + 1}. ${x}`).join('\n')}`;

const ANIMALE = 'Animals as portraits: head and neck (the fish, the bee and the ant whole), turned slightly to the left, each with a strong character of its own, dignified and a little funny.';
const sala = om => `${STIL.replace('in EXACTLY', 'A picture for a board game, in EXACTLY')}
SCENE: the inside of a medieval hall during a merry evening, seen from the back rows. In the middle of the floor, in a pool of warm golden light, stands ONE person alone: ${om}. The person holds nothing at all and makes no sound: lips pressed together, only the body speaks. Behind the person, on the far stone wall, hangs one very large plain gothic window glowing with calm golden light; nothing is drawn on it. In front of us, along the lower edge, the audience sits on benches with their backs to us: a monk, a knight in half armour, a grandmother in a white coif, children, a bearded farmer; they lean forward, point, whisper and laugh, and ALL of them look at the person on the floor, nobody looks at the window. Dark blue shade in the corners of the hall, wooden beams, a few candles. Warm, joyful, not scary.
COMPOSITION: wide picture; the miming person is large, in the exact centre, with a clear silhouette against the light, readable from across a room. The picture fills the whole frame, right to all four edges. ${FARA.replace(' no ground, no cast shadows,', '')}`;

deseneaza({
  'animale-1': () => ({ latime: 1536, inaltime: 1024, transparent: true, prompt: plansa(4, 2, ANIMALE, [
    'a grey donkey with very long ears, looking surprised', 'a black raven holding a small round loaf of bread in its beak', 'a proud rooster with a big red comb, crowing', 'a white dove with a green olive leaf in its beak',
    'a calm lion with a big golden mane', 'a dark red-brown ant, whole, carrying a big grain of wheat over its head', 'a camel with half-closed, haughty eyes', 'a golden-brown eagle with a hooked yellow beak and a severe look']) }),
  'animale-2': () => ({ latime: 1536, inaltime: 1024, transparent: true, prompt: plansa(4, 2, ANIMALE, [
    'a woolly white sheep with a gentle face', 'a ram with big curled horns and a brown fleece', 'a big round blue-green fish, whole, with its mouth open', 'a red horse whose mane is made of orange flames',
    'a stag with large branched antlers', 'a fat striped bee, whole, with open wings', 'a small white kid goat with tiny horns and a cheeky look', 'a huge good-natured hippopotamus with a grass blade in its mouth']) }),
  sunete: () => ({ latime: 1536, inaltime: 1024, transparent: true, prompt: plansa(6, 3, 'Each drawing stands for one sound.', [
    'one big curling blue sea wave with white foam', 'the face of the wind, as on old maps: a round-cheeked head in a small cloud, blowing hard', 'a dark grey cloud with one big yellow zigzag lightning bolt', 'one big red and orange flame', 'two small songbirds sitting side by side, singing with open beaks', 'the head of a lion roaring with its mouth wide open',
    'a pair of brown medieval pointed shoes in the middle of a step', 'one iron horseshoe with seven nail holes', 'an iron hammer standing on an anvil', 'a red and white medieval drum with two crossed drumsticks', 'one long golden herald\'s trumpet with a small plain red pennant', 'one big bronze church bell',
    'one big golden eight-pointed star with short rays and three small stars around it', 'a heap of gold coins with blank faces', 'the head of a sleeping man in a long blue nightcap, mouth open', 'two hands clapping, with red sleeves', 'a pair of wide-open curious eyes peeping over the edge of a plain wooden board held by two hands', 'a monk\'s head covering both his eyes with his hands']) }),
  mana: () => ({ latime: 1024, inaltime: 1024, transparent: true, prompt: `ONE single drawing for a board game, ${STIL}
A medieval manicule, the pointing hand from the margins of old manuscripts: one hand seen from the back, the long index finger pointing STRAIGHT DOWN, the other fingers folded, coming out of a wide, deeply folded madder-red sleeve with a white frilled cuff at the top. The hand is centred, vertical, and fills about 85% of the height. The background is fully transparent. Thick dark-brown outer outline, a simple silhouette. ${FARA}` }),
  roluri: () => ({ latime: 1536, inaltime: 1024, transparent: true, prompt: plansa(4, 2, 'Each drawing stands for one thing that the players do.', [
    'one large wide-open eye with a blue iris and long lashes', 'a tall narrow gothic window with a stone frame and panes of red, yellow, blue and green glass', 'an unrolled blank parchment scroll with a white goose quill lying across it', 'a cheerful bearded man in a red tunic and green hose, whole, standing on one leg with both arms thrown wide, lips pressed together',
    'a sly red fox wearing a white woolly sheepskin as a disguise, only its face and paws showing', 'a round red wax seal with one big cream-coloured check mark pressed into it', 'one big golden five-pointed star, plain', 'a golden royal crown with red velvet inside and small round pearls']) }),
  dos: () => ({ latime: 1024, inaltime: 1536, prompt: `The BACK of the cards of a board game: one decorative picture, in EXACTLY the drawing and colouring style of the attached reference images (details of hand-drawn maps in the manner of a late-Gothic Bohemian chronicle, around 1400): warm dark-brown ink outlines, sparse hatching, flat muted colours with soft shading. Take ONLY the style from the references: do not copy their people, buildings, banners or coats of arms.
THE PICTURE: a deep blue night-sky field with small golden six-pointed stars, evenly scattered. In the exact centre stands one tall gothic window in a golden frame, with THREE tall narrow lights side by side under one round rose; the glass of the left light is madder red, of the middle light golden yellow, of the right light azure blue, and the rose glows warm white. Around the window, golden vine tendrils with small leaves and a few cream roses curl symmetrically and fill the field up to the corners.
Perfectly symmetrical from left to right, calm, rich, readable from across a room. The picture fills the whole frame, right to all four edges: no border, no margin. No people, no animals, no letters, no numbers, no signature, no shields, no crosses.` }),
  'sala-1': () => ({ latime: 1536, inaltime: 1024, prompt: sala('a round, bearded man in a madder-red tunic who pretends to be a hen: elbows out like wings, knees bent, neck stretched forward') }),
  'sala-2': () => ({ latime: 1536, inaltime: 1024, prompt: sala('a tall young woman in a long green dress who pretends to carry something terribly heavy: arms spread low under an invisible load, back bent, cheeks puffed out') }),
  'sala-3': () => ({ latime: 1536, inaltime: 1024, prompt: sala('a thin old man in an ochre tunic and red hose who pretends to walk against a storm: leaning far forward, one hand on his invisible hat, one leg lifted high') }),
}, 'semne', 'semne.js');
