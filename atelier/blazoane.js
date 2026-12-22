'use strict';
// Desenează semnele de pe blazoanele celor șase echipe: câte un semn mare, pe câmpul colorat al echipei, în același tuș
// ca pe cărți. Rama de aur o pune blazon.sh. Fiecare desen costă bani, ca la deseneaza.js.
//   node atelier/blazoane.js                 arată ce mai e de desenat
//   node atelier/blazoane.js --da [nume…]    desenează ce lipsește → lucru/blazoane/<nume>.png
const { deseneaza } = require('./fal.js');

// Culorile sunt cele din BRESLE (continut.js). Semnele au siluete cât mai diferite: lat, înalt, pătrat, rotund.
const SEMNE = {
  pescarii: ['deep azure blue', 'two thin wavy silver lines run across the field near the bottom', 'ONE big fat silver-white carp, seen from the side, lying horizontally across the whole width, with large clear scales, one round eye and a proud, slightly offended face'],
  pastorii: ['strong meadow green', 'the field is plain, with a very faint tone-on-tone pattern of clover', 'ONE big woolly white sheep standing in profile, almost filling the field, holding a golden shepherd\'s crook upright with one foreleg, like a knight with a lance'],
  zidarii: ['strong brick red', 'the field is plain, with very faint joints of a brick wall', 'ONE big off-white stone castle tower with three battlements, one dark arched door and two windows, seen straight from the front, as wide as it is solid'],
  corabierii: ['rich royal violet', 'three small curling white waves at the bottom of the field', 'ONE big golden ship with a round hull like a walnut shell, one tall mast and one huge billowing white sail, seen from the side'],
  semanatorii: ['warm golden ochre yellow', 'the field is plain, with a very faint pattern of furrows', 'ONE big sheaf of wheat, tied in the middle with a dark red ribbon, dark brown and cream-white ears spreading out symmetrically at the top like a fountain; strong dark outlines so that it stands out from the yellow field'],
  olarii: ['deep teal turquoise', 'the field is plain, with very faint thin rings as on a potter\'s wheel', 'ONE big round-bellied terracotta-orange clay jug with one handle and a cream-white zigzag band, seen from the side, broad and heavy'],
};
const cerere = ([camp, fond, semn]) => `Make one heraldic emblem for a coat of arms, in EXACTLY the drawing and colouring style of the attached reference images (details of hand-drawn maps in the manner of a late-Gothic Bohemian chronicle, around 1400), as if painted by the same artist for an old armorial.

FIELD: the whole square image, right to all four edges, is one flat field of ${camp}, saturated and clean, like enamel, lightly shaded towards the edges; ${fond}.
CHARGE: ${semn}.
The charge is centred, large and bold: it fills about 70% of the width or height, with a comfortable empty margin of the field all around it. It must be recognised at a glance even at the size of a fingernail: a simple, strong silhouette, high contrast with the field, thick warm dark-brown ink outline, only a few inner lines, flat colour with soft shading.
Do NOT draw a shield, a frame, a border, a helmet, a banner or a ribbon with writing around it. No letters, no numbers, no signature. No landscape. Nothing else in the picture.
Take ONLY the style from the reference images; do not copy their coats of arms, banners, people or buildings.`;

deseneaza(Object.fromEntries(Object.keys(SEMNE).map(n => [n, () => ({ prompt: cerere(SEMNE[n]), latime: 1024, inaltime: 1024 })])), 'blazoane', 'blazoane.js');
