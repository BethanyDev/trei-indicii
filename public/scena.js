'use strict';
// Ce se desenează: vitraliul care se aprinde în culoarea aleasă de echipă, odaia care arată unde stă cine mimează (în fața
// ecranului, nu pe el) și câteva unelte pentru culori.
const SCENA = (() => {
  const { CULORI } = TREI.continut;
  const HEXURI = Object.keys(CULORI).map(c => CULORI[c]);
  const dinHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const amestec = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, o) => 'rgba(' + c.map(v => Math.round(v)).join(',') + ',' + (o === undefined ? 1 : o) + ')';

  // ——— vitraliul: o fereastră gotică în două lancete, cu o rozetă sus; toată sticla are aceeași culoare ———
  const LINII = 'fill="none" stroke="#0d0a11" stroke-linejoin="round"';
  const lanceta = x => `<g transform="translate(${x} 0)"><path class="sticla" d="M0 162V96Q1 74 21 59Q41 74 42 96V162Z"/>` +
    '<path d="M6 157H36V97Q35 80 21 68Q7 80 6 97Z" fill="#fff" opacity=".16"/><path d="M21 79L31 97L21 115L11 97ZM21 115L31 133L21 151L11 133Z" fill="#fff" opacity=".3"/><path d="M6 115L11 97L21 115L11 133ZM36 115L31 97L21 115L31 133Z" fill="#000" opacity=".16"/>' +
    `<path d="M0 162V96Q1 74 21 59Q41 74 42 96V162ZM6 157H36V97Q35 80 21 68Q7 80 6 97Z" ${LINII} stroke-width="2"/><path d="M21 68V79M21 151V157M21 79L6 106M21 79L36 106M6 88L36 142M36 88L6 142M6 124L24 157M36 124L18 157M0 106H6M0 124H6M0 142H6M36 106H42M36 124H42M36 142H42M4 82L9 86M38 82L33 86" ${LINII} stroke-width="1.300"/></g>`;
  const FEREASTRA = '<path d="M3 172V76Q7 26 60 1Q113 26 117 76V172Z" fill="#6b5c78"/><path d="M3 172V76Q7 26 60 1L60 6Q12 30 9 77V166H111V172Z" fill="#fff" opacity=".13"/><path d="M10 166V77Q14 33 60 9Q106 33 110 77V166Z" fill="#0d0a11"/>' +
    lanceta(15) + lanceta(63) + '<circle class="sticla" cx="60" cy="42" r="18.500"/><path class="sticla" d="M17.500 73Q22 50 39 34Q37 52 47 60Q36 58 28 65Q21 70 17.500 78ZM102.500 73Q98 50 81 34Q83 52 73 60Q84 58 92 65Q99 70 102.500 78Z"/>' +
    [0, 60, 120, 180, 240, 300].map(u => `<path transform="rotate(${u} 60 42)" d="M60 42L55.500 32A4.800 4.800 0 1 1 64.500 32Z" fill="#fff" opacity=".3" stroke="#0d0a11" stroke-width="1.300"/>`).join('') +
    `<circle cx="60" cy="42" r="18.500" ${LINII} stroke-width="2.200"/><circle cx="60" cy="42" r="4" fill="#fff" opacity=".75" stroke="#0d0a11" stroke-width="1.300"/>`;
  // c: numărul culorii; null = încă stins
  const vitraliu = (c, clasa) => {
    const el = desenat(`<svg class="vitraliu ${clasa || ''}" viewBox="0 0 120 173" aria-hidden="true">${FEREASTRA}</svg>`);
    aprinde(el, c);
    return el;
  };
  function aprinde(el, c) { el.classList.toggle('aprins', c !== null); el.style.setProperty('--c', c === null ? '#2a2136' : HEXURI[c]); }

  // ——— odaia: aici stă cine mimează. Ecranul e pe perete, omul stă în fața lui, în lumină, iar ceilalți se uită la om ———
  // o: { culoare: a echipei, animal: al celui care mimează (null: locul e încă gol), sala: [{ animal, culoare }] }
  const cap = (x, y, r, p) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.culoare}" stroke="#0d0a11" stroke-width="1.500"/><text class="emo" x="${x}" y="${y + r * 0.46}" font-size="${r * 1.3}" text-anchor="middle">${desenAnimal(p.animal)}</text>`;
  const linii = (d, cul, gros) => `<path d="${d}" fill="none" stroke="#0d0a11" stroke-width="${gros + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${cul}" stroke-width="${gros}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const omul = (cul, animal) => linii('M95 104L91 121H84M105 104L110 121H117', '#5a3f7a', 5) + linii('M92 80L76 77L69 59M108 80L125 88L137 78', cul, 6) + '<g fill="#f0c39a" stroke="#0d0a11" stroke-width="1.500"><circle cx="68.500" cy="56" r="4"/><circle cx="139.500" cy="76" r="4"/></g>' +
    `<path d="M90 76Q100 71 110 76L117 108Q100 113 83 108Z" fill="${cul}" stroke="#0d0a11" stroke-width="1.500" stroke-linejoin="round"/><path d="M87.500 94Q100 98 112.500 94" fill="none" stroke="#e9b93a" stroke-width="2.600"/>` + cap(100, 62, 12, { animal, culoare: cul });
  const odaia = o => desenat(`<svg class="odaia" viewBox="0 0 200 150" aria-hidden="true"><path d="M0 0H200V97H0Z" fill="#33283f"/><path d="M0 97H200V150H0Z" fill="#4a3b57"/><path d="M0 97H200" stroke="#0d0a11" stroke-width="1.500"/>` +
    '<rect x="40" y="6" width="120" height="69" rx="3" fill="#0d0a11"/><rect class="sticla" x="44" y="10" width="112" height="61" rx="1.500"/><path d="M53 60V34Q54 23 63 16Q72 23 73 34V60Z" fill="#fff" opacity=".6" stroke="#0d0a11" stroke-width="1.500"/><rect x="118" y="25" width="29" height="13" rx="6.500" fill="#0d0a11" opacity=".75"/>' +
    '<path d="M88 0L56 121H144L112 0Z" fill="#fff" opacity=".13"/><ellipse cx="100" cy="121" rx="45" ry="8.500" fill="#ffe9a3" opacity=".8"/>' +
    `<g class="omul">${o.animal ? omul(o.culoare, o.animal) : ''}</g>` +
    o.sala.slice(0, 7).map((p, i, l) => { const x = 100 + (i - (l.length - 1) / 2) * 27; return `<path d="M${x - 13} 151Q${x - 12} 142 ${x} 142Q${x + 12} 142 ${x + 13} 151Z" fill="${p.culoare}" stroke="#0d0a11" stroke-width="1.500"/>` + cap(x, 137, 9, p); }).join('') + '</svg>');
  // vine în lumină cine mimează
  function iese(el, culoare, animal) { const g = el.querySelector('.omul'); g.innerHTML = omul(culoare, animal); g.setAttribute('class', 'omul iese'); }

  // Mâna care arată locul din fața ecranului, ca pe marginea cărților vechi.
  const mana = () => desenat('<svg class="mana-jos" viewBox="0 0 64 112" aria-hidden="true"><g stroke="#0d0a11" stroke-width="2.600" stroke-linejoin="round"><path d="M20 24H45Q53 36 53 49Q53 60 47.500 61.500Q44.500 62 43 59.500Q42 66 37.500 66.500Q34 66.500 33.500 64V100Q33.500 107 28.500 107Q23.500 107 23.500 100V61Q19.500 64 15 60.500Q10.500 56 13.500 48Q17 38 20 24Z" fill="#f7efe0"/><path d="M43 59.500V48M33.500 64V50M23.500 61V50" fill="none"/><path d="M13 3H51V21Q46.500 28 41.500 21.500Q37 28 32 21.500Q27 28 22.500 21.500Q17.500 28 13 21Z" fill="#a3262a"/><path d="M13 9H51" stroke="#e9b93a" stroke-width="3.600"/></g></svg>');
  return { vitraliu, aprinde, odaia, iese, mana, HEXURI, dinHex, amestec, css };
})();
