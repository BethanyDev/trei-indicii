'use strict';
// Ce se desenează pe scenă: vitraliul care se aprinde în culoarea aleasă de echipă, căruța-scenă (așa jucau breslele
// piese pe străzi, în Evul Mediu) cu actorul desenat, și câteva unelte pentru culori.
const SCENA = (() => {
  const { CULORI } = TREI.continut;
  const A = TREI.actor;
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

  // ——— căruța-scenă ———
  const spate = '<svg class="strat" viewBox="0 0 200 172" aria-hidden="true"><path class="fundal" d="M20 38H180V134H20Z"/><circle cx="100" cy="82" r="50" fill="#fff" opacity=".2"/><circle cx="100" cy="82" r="32" fill="#fff" opacity=".22"/></svg>';
  const cute = (x, s) => Array.from({ length: 5 }, (_, i) => `<path d="M${x + s * (8 + i * 15)} 40V136" stroke="#5d1218" stroke-width="3.400" opacity=".75"/>`).join('');
  const roata = x => `<g transform="translate(${x} 153)"><circle r="16" fill="#7c4a21"/><circle r="11" fill="#17121c"/><path d="M0 -13V13M-13 0H13M-9.200 -9.200L9.200 9.200M9.200 -9.200L-9.200 9.200" stroke="#7c4a21" stroke-width="3"/><circle r="4" fill="#e9b93a"/></g>`;
  const fata = '<svg class="strat" viewBox="0 0 200 172" aria-hidden="true"><g stroke="#0d0a11" stroke-width="1.800" stroke-linejoin="round">' +
    `<g class="perdea st"><path d="M20 38H101V137Q81 131 61 137T20 136Z" fill="#a3262a"/>${cute(20, 1)}</g><g class="perdea dr"><path d="M180 38H99V137Q119 131 139 137T180 136Z" fill="#a3262a"/>${cute(180, -1)}</g>` +
    '<path d="M14 36H24V134H14ZM176 36H186V134H176Z" fill="#c98a45"/><path class="cu-b" d="M8 38L100 6L192 38V44Q180 54 169 44Q157 54 146 44Q134 54 123 44Q111 54 100 44Q89 54 77 44Q66 54 54 44Q43 54 31 44Q20 54 8 44Z"/><path d="M8 38L100 6L192 38Z" fill="#fff" opacity=".16" stroke="none"/><circle cx="100" cy="25" r="6.500" fill="#e9b93a"/><path d="M100 6V-1" stroke="#e9b93a" stroke-width="2"/>' +
    `<path d="M6 133H194V142H6Z" fill="#c98a45"/><path d="M12 142H188V152H12Z" fill="#8a5428"/>${roata(46)}${roata(154)}</g></svg>`;
  const M = 0.84; // cât de mare e actorul, ca să-i încapă capul sub acoperiș
  class Caruta {
    // o: { culoare: a echipei, inchisa: perdeaua trasă }
    constructor(o) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 320;
      this.canvas.height = 280;
      this.el = h('div', { class: 'caruta' + (o.inchisa ? '' : ' deschisa'), style: `--b:${o.culoare};--l:#f4eddd` }, h('div', { class: 'loc-caruta' }, desenat(spate), this.canvas, desenat(fata), o.stema ? h('div', { class: 'pe-perdea' }, o.stema) : null));
      this.x = this.canvas.getContext('2d');
      this.actor = new A.Actor({ haina: o.culoare });
      this.film = null;
      this.masurat = -1e9;
    }
    deschide(da) { this.el.classList.toggle('deschisa', da !== false); }
    joaca(mime, reguli) { this.film = mime ? A.film(mime, reguli) : null; this.t0 = performance.now(); this.gol = !mime; }
    cadru(t) {
      if (!this.film) { if (this.gol) { this.gol = false; this.x.setTransform(1, 0, 0, 1, 0, 0); this.x.clearRect(0, 0, this.canvas.width, this.canvas.height); } return; }
      if (t - this.masurat > 500) {
        this.masurat = t;
        const w = Math.round(this.canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
        if (w && this.canvas.width !== w) { this.canvas.width = w; this.canvas.height = Math.round(w * A.INALT / A.LAT); }
      }
      const x = this.x, k = this.canvas.width / A.LAT, s = (t - this.t0) / 1000, intra = Math.min(1, s / 0.6);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, this.canvas.width, this.canvas.height);
      if (s < 0) return;
      const u = 1 - (1 - intra) * (1 - intra);
      x.setTransform(k * M, 0, 0, k * M, k * A.LAT * (1 - M) / 2 - (1 - u) * k * 70, k * A.PODEA * (1 - M)); // picioarele rămân pe podea
      this.actor.arata(x, this.film.la(Math.max(0, s - 0.3)));
    }
  }
  return { vitraliu, aprinde, Caruta, HEXURI, dinHex, amestec, css };
})();
