'use strict';
// Ce se aprinde și ce arată locul: vitraliul în culoarea aleasă de echipă, sala în care cineva mimează (doar ca lămurire:
// mima adevărată e mereu pe viu, în fața ecranului) și câteva unelte pentru culori.
const SCENA = (() => {
  const { CULORI } = TREI.continut;
  const HEXURI = Object.keys(CULORI).map(c => CULORI[c]);
  const FERESTRE = ['rosu', 'portocaliu', 'galben', 'verde', 'albastru', 'violet', 'alb', 'negru']; // în ordinea din CULORI
  const dinHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const amestec = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, o) => 'rgba(' + c.map(v => Math.round(v)).join(',') + ',' + (o === undefined ? 1 : o) + ')';

  // Vitraliul: fereastra stinsă, iar peste ea aceeași fereastră, luminată. c: numărul culorii; null = încă stins.
  // mic: pentru telefon și pentru locurile unde se vede mic.
  function vitraliu(c, clasa, mic) {
    const el = h('div', { class: 'vitraliu ' + (clasa || '') + (mic ? ' mic' : '') }, imagine((mic ? 'ferestre/mici/' : 'ferestre/') + 'stins'));
    aprinde(el, c);
    return el;
  }
  function aprinde(el, c) {
    const veche = el.children[1];
    if (veche) veche.remove();
    el.classList.toggle('aprins', c !== null);
    if (c === null) return;
    const noua = imagine((el.classList.contains('mic') ? 'ferestre/mici/' : 'ferestre/') + FERESTRE[c], 'lumina');
    el.appendChild(noua);
    el.style.setProperty('--c', HEXURI[c]);
  }

  // Sala în care cineva mimează: trei desene, câte unul la rând.
  const odaia = n => h('div', { class: 'odaia' }, imagine('odaia-' + (1 + ((n || 0) % 3))), h('i', { class: 'chenar-gol' }));
  // Mâna care arată locul din fața ecranului, ca pe marginea cărților vechi.
  const mana = () => imagine('semne/mana', 'mana-jos');
  return { vitraliu, aprinde, odaia, mana, HEXURI, FERESTRE, dinHex, amestec, css };
})();
