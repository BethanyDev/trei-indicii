// Rețeta de desen a cărților: stilul și compoziția, aceleași pentru toate. Scena fiecărei cărți e în atelier/carti.
// Stilul e potrivit după niște hărți desenate, primite ca model; imaginile acelea nu sunt ale noastre și nu intră în proiect.
exports.STIL = `Make a new illustration in EXACTLY the drawing and colouring style of the attached reference images. They are details of hand-drawn illustrated maps in the manner of a late-Gothic Bohemian chronicle, around 1400. The new picture must look as if the same artist drew it on the same day.

INK LINE: warm dark brown-black ink. Thick, slightly uneven outlines around figures and large objects, thinner lines inside. Hatching is sparse and deliberate: small groups of short parallel strokes on cloth folds, hillsides, straw, planks and bark. Large areas stay clean.
COLOUR: flat, muted, earthy colour with soft smooth shading inside the ink lines, a little darker towards the edges. Low saturation and a slightly dark, warm-neutral mood: olive-green and brownish hills, ochre-brown fields, deep moss-green trees, muted brick red and madder cloth, grey-blue plain sky, pale parchment-coloured roads, off-white linen. Each picture keeps its own dominant colours, named in the scene, clearly recognisable even from far away. No overall yellow or brown cast, no sandpaper grain, no speckle, no watercolour blooms, no glossy highlights.
FIGURES: like people in 15th-century woodcuts, not modern cartoons: slightly stiff poses, long straight noses, heavy eyelids, small eyes glancing sideways, small tight mouths. Faces stay serious and melancholic even in an absurd situation; that is the humour. Long thin fingers, medieval clothes with many folds: hoods, coifs, felt hats, tunics, hose, pointed shoes. Animals look as in a medieval bestiary, with calm, knowing faces.
SPACE: medieval, not photographic: everything is stacked upwards like a tilted map, and the horizon is very high, near the top edge. Far things are small but drawn sharply, without haze. Trees have crowns drawn with curled, scalloped contour lines.
Take ONLY the style from the reference images. Do not copy their scenes, people, buildings, banners or coats of arms.`;

exports.COMPOZITIE = `COMPOSITION: a vertical picture for a playing card. One large main subject that reads instantly from across a room and fills about two thirds of the image, with two or three tiny amusing details to discover. The first of the dominant colours covers at least a third of the picture, so that the card is recognised by its colour from far away. The picture fills the whole image right to the edges: no border, no frame, no parchment margin. No title, no letters, no writing, no signature. No skulls, no blood, nothing frightening.`;

// Fundalul: fără el, modelul pune peste tot aceleași dealuri verzi cu un sat, ca în imaginile după care ia stilul.
// Se alege după cuvintele din scenă; dacă scena nu spune unde se petrece, pe rând, după numele cărții.
const FUNDAL = {
  dealuri: 'steep green and ochre hills rise like a tilted map, with winding roads, strips of ploughed field, clumps of trees and a few small thatched houses.',
  interior: 'the scene is indoors and the walls fill the background right up to the top edge: plaster, beams, stone arches, shelves or hangings, whatever belongs to this room. No window with a view of hills.',
  apa: 'only water and sky: rows of curling stylised waves rise almost to the top edge.',
  desert: 'bare desert: ochre and rust-coloured sand hills and jagged rocks, a few thorn bushes. No green fields, no round trees.',
  stanci: 'steep bare rocks and peaks are stacked up to the top edge, folded like heavy cloth. No fields.',
  oras: 'the walls, gates, stairs, towers and tiled roofs of a medieval town are stacked up to the top edge. No hills.',
  padure: 'a dense old forest, trunk behind trunk, reaches the top edge. No fields.',
  noapte: 'a great night sky with large stars fills the upper half of the picture; the land under it is only a low dark strip.',
  cer: 'a great empty sky in the first dominant colour, with clouds curled as in a woodcut, over a low and simple strip of ground.',
  covor: 'no landscape at all. As in a painted Bohemian Bible of about 1400, behind the figures there is one flat coloured ground in the first dominant colour, covered with a fine tone-on-tone pattern of leaves and small gold stars; under their feet a narrow strip of earth or floor.',
};
const SEMNE = [
  ['interior', /\b(room|chamber|kitchen|hall|workshop|cell|cellar|indoors|bedroom|attic|scriptorium|library|bakery|tavern|inn|stable|barn|dungeon|prison|chapel|church interior|ceiling|banquet|throne room|study|cupboard|wardrobe|pantry|bed)\b/gi],
  ['apa', /\b(sea|ocean|waves?|ship|boat|underwater|sea floor|lake)\b/gi],
  ['desert', /\b(desert|dunes?|sand|camels?|tents?|wilderness)\b/gi],
  ['stanci', /\b(cliffs?|rocks?|peaks?|mountains?|cave|canyon|abyss)\b/gi],
  ['oras', /\b(city|town|streets?|square|gates?|market|rooftops?|roofs?|walls of|palace)\b/gi],
  ['padure', /\b(forest|woods?|thicket|jungle|orchard)\b/gi],
  ['noapte', /\b(night|midnight|stars|starry|moon)\b/gi],
  ['dealuri', /\b(hills?|valley|fields?|village|meadow|vineyard|harvest|plough(ed|ing)?)\b/gi],
];
const FARA_LOC = ['covor', 'cer', 'covor', 'interior', 'covor', 'cer'];
exports.fundal = (id, scena) => {
  const s = scena.replace(/Dominant colours:.*$/i, ''), numar = SEMNE.map(([f, r]) => [f, (s.match(r) || []).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  if (numar.length) return numar[0][0];
  let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return FARA_LOC[h % FARA_LOC.length];
};
const spunFundal = f => `BACKGROUND OF THIS PICTURE: ${FUNDAL[f]}${f === 'dealuri' ? '' : ' Do not fall back on green hills with ploughed strips and a village: in this series they are used up.'} If the SCENE itself describes other surroundings, the SCENE wins.`;

exports.cerere = (id, scena) => [exports.STIL, 'SCENE: ' + scena, spunFundal(exports.fundal(id, scena)), exports.COMPOZITIE].join('\n\n');
