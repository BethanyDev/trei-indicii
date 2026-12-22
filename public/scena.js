'use strict';
// Ce se desenează pe scenă: rozeta (vitraliul rotund care strânge luminile și sunetele unei mime), căruța-scenă
// (așa jucau breslele piese pe străzi, în Evul Mediu) cu actorul desenat, și câteva unelte pentru culori.
const SCENA = (() => {
  const { PETALE, SUNETE, CULORI } = TREI.continut;
  const A = TREI.actor;
  const HEXURI = Object.keys(CULORI).map(c => CULORI[c]);
  const dinHex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const amestec = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const css = (c, o) => 'rgba(' + c.map(v => Math.round(v)).join(',') + ',' + (o === undefined ? 1 : o) + ')';

  // ——— rozeta: 12 petale, câte una de fiecare bucată din spectacol, și 12 rotocoale pentru sunete ———
  const PET = 'M-6.4 -30.6L-15.4 -62A15.9 15.9 0 0 1 15.4 -62L6.4 -30.6A31.3 31.3 0 0 0 -6.4 -30.6Z';
  function desenRozeta() {
    let s = '<circle r="99" fill="#4a3d58"/><circle r="95.600" fill="#0d0a11"/>';
    for (let i = 0; i < PETALE; i++) { // sticla albastră și roșie dintre petale
      const u = (i + 0.5) * 360 / PETALE;
      s += `<path transform="rotate(${u})" d="M0 -72L7.800 -85.500L4.200 -94H-4.200L-7.800 -85.500Z" fill="${i % 2 ? '#7a1f2b' : '#25477f'}" stroke="#0d0a11" stroke-width="1.600"/>`;
    }
    for (let i = 0; i < PETALE; i++) {
      const u = i * 360 / PETALE;
      s += `<g transform="rotate(${u})"><path class="pet" d="${PET}" stroke="#0d0a11" stroke-width="2.400"/>` +
        '<path d="M-2.200 -38L-9.600 -61.500A9.800 9.800 0 0 1 -2.200 -72Z" fill="#fff" opacity=".2"/><path d="M0 -31V-78M-10.500 -49Q0 -53.500 10.500 -49" fill="none" stroke="#0d0a11" stroke-width="1.100"/>' +
        `<circle class="rond" cy="-87" r="8.200" stroke="#0d0a11" stroke-width="1.800"/><text class="emo" transform="translate(0 -87) rotate(${-u})" y="3.700"></text></g>`;
    }
    return '<svg class="rozeta" viewBox="-100 -100 200 200" aria-hidden="true">' + s + '<circle r="29.500" fill="#0d0a11"/><circle r="27.600" fill="#e9b93a"/><circle class="miez" r="25.600"/><text class="cifra" y="0"></text></svg>';
  }
  class Rozeta {
    constructor() {
      this.el = desenat(desenRozeta());
      this.pet = Array.from(this.el.querySelectorAll('.pet'));
      this.rond = Array.from(this.el.querySelectorAll('.rond'));
      this.semne = Array.from(this.el.querySelectorAll('.emo'));
      this.cifra = this.el.querySelector('.cifra');
      this.miez = this.el.querySelector('.miez');
      this.stari = [];
    }
    petala(i, c) { // c: numărul culorii, ori null
      if (this.stari[i] === c) return;
      this.stari[i] = c;
      this.pet[i].style.fill = c === null ? '' : HEXURI[c];
    }
    acum(i) { this.pet.forEach((p, k) => p.classList.toggle('acum', k === i)); }
    sunet(i, k) {
      const e = k === null || k === undefined ? '' : SUNETE[k].e;
      if (this.semne[i].textContent !== e) this.semne[i].textContent = e;
      this.rond[i].classList.toggle('da', !!e);
    }
    centru(text) { if (this.cifra.textContent !== String(text)) this.cifra.textContent = text; }
    toata(petale, zgomote) {
      for (let i = 0; i < PETALE; i++) { this.petala(i, petale ? petale[i] : null); this.sunet(i, zgomote ? zgomote[i] : null); }
      return this;
    }
  }
  const rozeta = (petale, zgomote) => new Rozeta().toata(petale, zgomote).el;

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
    lumina(c) { this.el.style.setProperty('--l', c === null ? '#f4eddd' : typeof c === 'number' ? HEXURI[c] : c); }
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
  return { Rozeta, rozeta, Caruta, HEXURI, dinHex, amestec, css };
})();
