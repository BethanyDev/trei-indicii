'use strict';
// Mostra: pune cărțile, literele și textele peste cadrele din Blender, ca să se vadă un ecran întreg înainte să intre în joc.
//   node atelier/mostra.js   →  atelier/lucru/ecran.html (1920×1080) și atelier/lucru/telefon.html (390×844)
// Are nevoie de altar.png (altar.py), telefon.png (telefon.py) și de cele cinci cărți din lucru/gata (deseneaza.js).
const fs = require('fs'), path = require('path');
const { BRESLE } = require('../continut.js');
const scrie = (n, t) => fs.writeFileSync(path.join(__dirname, 'lucru', n), t);
const id = ['gaina', 'cuptor', 'peste', 'zapada', 'leu'];

// ——— ecranul mare: 1rem = 1/100 din lățime; locurile sunt cele scrise de altar.py la IMPARTIRE ———
const cx = [12.72, 31.36, 50, 68.64, 87.28];
const scut=(b,n,t)=>`<div class="ech"><svg viewBox="0 0 40 46" class="scut"><defs><linearGradient id="g${b}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><path d="M3 3H37V22Q37 36 20 44Q3 36 3 22Z" fill="${BRESLE[b].culoare}" stroke="#d9a94a" stroke-width="2.6"/><path d="M3 3H37V22Q37 36 20 44Q3 36 3 22Z" fill="url(#g${b})"/><g transform="translate(8.500 9) scale(.96)" fill="#f6e8c6">${BRESLE[b].stema.replace(/#fff/g,'#f6e8c6')}</g></svg><div class="puncte">${Array.from({length:t},(_,i)=>`<i class="${i<n?'da':''}"></i>`).join('')}</div></div>`;
scrie('ecran.html', `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700&family=Grenze:wght@500;600;700&family=Grenze+Gotisch:wght@600;700&display=block">
<style>
html{font-size:19.2px} body{margin:0;width:100rem;height:56.25rem;position:relative;overflow:hidden;background:#000 url(altar.png) 0 0/100% 100%;color:#f3e6c8;font-family:"Alegreya Sans"}
.carte{position:absolute;width:14.43rem;height:21.64rem;top:14.93rem;transform:translateX(-50%);background-size:100% 100%;filter:brightness(1.17) saturate(1.1);box-shadow:inset .35rem .35rem .9rem rgba(20,8,0,.35),inset -.15rem -.15rem .5rem rgba(20,8,0,.18)}
.carte:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,214,140,.20),rgba(255,200,120,.03) 45%,rgba(20,8,0,.16));mix-blend-mode:soft-light}
.litera{position:absolute;top:39.02rem;transform:translate(-50%,-50%);font:700 3rem/1 Grenze;color:#fbeecb;text-shadow:0 .1rem .25rem #000}
.cuvant{position:absolute;left:14.6rem;top:43.55rem;font:700 6.3rem/1 Grenze;letter-spacing:-.01em;color:#f6ead0;text-shadow:0 .12rem .4rem #000}
.sunet{position:absolute;left:14.9rem;top:50.35rem;display:flex;align-items:center;gap:.8rem;font:600 2.1rem/1 Grenze;color:#e9c46f}
.sunet svg{width:2.7rem;height:2.7rem}
.intreb{position:absolute;left:55rem;top:43.9rem;font:700 3.35rem/1 Grenze;color:#f6ead0;text-shadow:0 .1rem .3rem #000;white-space:nowrap}
.cum{position:absolute;left:55.1rem;top:47.55rem;font:500 1.62rem/1.2 "Alegreya Sans";color:#cdbf9f}
.echipe{position:absolute;left:55rem;top:50.05rem;display:flex;gap:2.6rem}
.ech{display:flex;align-items:center;gap:.7rem}.scut{width:2.9rem;height:3.35rem;filter:drop-shadow(0 .15rem .25rem #000)}
.puncte{display:grid;grid-template-columns:repeat(2,.95rem);gap:.38rem}.puncte i{width:.88rem;height:.88rem;border-radius:50%;border:.13rem solid #8a6a34;box-sizing:border-box;background:#0a0f1c}.puncte i.da{background:radial-gradient(circle at 35% 30%,#fff3c9,#e7b245 55%,#9a6415);border-color:#e7b245;box-shadow:0 0 .7rem rgba(255,190,80,.55)}
.linie{position:absolute;top:44.2rem;height:8.9rem;width:.1rem;background:linear-gradient(#c8983f00,#c8983f 20%,#c8983f 80%,#c8983f00);opacity:.55}
.lumina{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen}
.raze i{position:absolute;left:-14rem;top:-24rem;width:9rem;height:96rem;background:linear-gradient(90deg,#0000,rgba(255,205,120,.17),#0000);transform-origin:0 0;filter:blur(1.1rem)}
.halou{position:absolute;left:50rem;top:45.4rem;width:26rem;height:26rem;margin:-13rem;background:radial-gradient(closest-side,rgba(255,176,80,.42),rgba(255,150,60,.13) 38%,#0000);mix-blend-mode:screen}
.colt{position:absolute;inset:0;background:radial-gradient(120% 120% at 32% 34%,#0000 55%,rgba(8,2,0,.42));pointer-events:none}
</style><body>
${cx.map((x,i)=>`<div class="carte" style="left:${x}rem;background-image:url(gata/${id[i]}.png)"></div><div class="litera" style="left:${x}rem">${'ABCDE'[i]}</div>`).join('')}
<div class="cuvant">Adăpost</div><div class="sunet"><svg viewBox="0 0 24 24" fill="#e9c46f"><path d="M13.500 1.500L5 13.500h5.500L8.500 22.500L19 9.500h-6.200Z"/></svg>Tunet</div>
<div class="linie" style="left:44.6rem"></div><div class="linie" style="left:53rem"></div>
<div class="intreb">Care e cartea adevărată?</div><div class="cum">Votați pe telefon.</div>
<div class="echipe">${scut(0,4,4)}${scut(1,2,4)}${scut(3,3,4)}${scut(4,1,4)}</div>
<div class="lumina raze">${[[-49,.9],[-43,.7],[-36,1],[-30,.6]].map(([a,o])=>`<i style="transform:rotate(${a}deg);opacity:${o}"></i>`).join('')}</div>
<div class="halou"></div><div class="colt"></div></body>`);

// ——— telefonul ———
{ const b = 1;
scrie('telefon.html', `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@500;700&family=Grenze:wght@500;600;700&display=block">
<style>.fund{position:absolute;inset:0;background:url(telefon.png) 0 0/100% 100%}
html{background:#000}body{margin:0;width:390px;height:844px;position:relative;overflow:hidden;color:#f3e6c8;font-family:"Alegreya Sans"}
.scut{position:absolute;left:50%;top:26px;width:66px;transform:translateX(-50%);filter:drop-shadow(0 4px 6px #000a)}
.nume{position:absolute;left:0;right:0;top:109px;text-align:center;font:600 19px/1 Grenze;color:#e9c46f}
h1{position:absolute;left:30px;right:30px;top:142px;margin:0;text-align:center;font:700 31px/1.04 Grenze;color:#f8ecd2;text-shadow:0 2px 5px #000}
.g{position:absolute;left:34px;right:34px;top:226px;display:flex;flex-wrap:wrap;justify-content:center;gap:22px 11px}
.c{width:100px;height:150px;position:relative;background-size:100% 100%;border-radius:2px;filter:brightness(1.1) saturate(1.06);box-shadow:0 5px 12px #000c,0 0 0 1px #0008}
.c b{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);width:27px;height:27px;border-radius:50%;display:grid;place-items:center;font:700 18px/1 Grenze;color:#f8ecd2;background:radial-gradient(circle at 40% 30%,#22345f,#0b1530);border:2px solid #cf9c3e;box-shadow:0 2px 5px #000b}
.c.da{box-shadow:0 0 0 3px #ffdf8e,0 0 0 6px #b57a1c,0 0 26px 7px #ffb84a88}
.c.da b{background:radial-gradient(circle at 40% 30%,#ffeab0,#d9992f);color:#3a1a04;border-color:#fff0c4}
.c.nu{filter:brightness(.42) saturate(.5)}
.voastra{position:absolute;inset:0;display:grid;place-items:center;text-align:center;font:600 17px/1.05 Grenze;color:#f8ecd2;z-index:2}
.w{position:relative;width:100px;height:150px}
.r{position:absolute;left:36px;right:36px;top:602px;text-align:center;font:500 18.5px/1.3 "Alegreya Sans";color:#e6d8b8}
.r strong{display:block;font:700 27px/1.15 Grenze;color:#f8ecd2;margin-bottom:5px}
.t{position:absolute;left:60px;right:60px;top:716px;height:9px;border-radius:6px;background:#060b18;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #9b7128}
.t i{position:absolute;left:0;top:0;bottom:0;width:58%;border-radius:6px;background:linear-gradient(#ffe7a6,#d99a35)}
.t:after{content:"";position:absolute;left:58%;top:50%;width:34px;height:34px;margin:-17px;background:radial-gradient(closest-side,#fff3cf,#ffb84a88 30%,#0000);mix-blend-mode:screen}
.r u{text-decoration:none;color:#ffd987}
.l{position:absolute;inset:0;background:linear-gradient(125deg,rgba(255,205,120,.16),#0000 42%);mix-blend-mode:screen;pointer-events:none}
</style><body><div class="fund"></div>
<svg class="scut" viewBox="0 0 40 46"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".40"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs><path d="M3 3H37V22Q37 36 20 44Q3 36 3 22Z" fill="${BRESLE[b].culoare}" stroke="#d9a94a" stroke-width="2.4"/><path d="M3 3H37V22Q37 36 20 44Q3 36 3 22Z" fill="url(#g)"/><g transform="translate(8.5 9) scale(.96)">${BRESLE[b].stema.replace(/#fff/g,'#f6e8c6')}</g></svg>
<div class="nume">${BRESLE[b].nume}</div>
<h1>Care e cartea adevărată?</h1>
<div class="g">${id.map((k,i)=>`<div class="w">${i===3?'<div class="voastra">pusă<br>de voi</div>':''}<div class="c ${i===0?'da':i===3?'nu':''}" style="background-image:url(gata/${k}.png)"><b>${'ABCDE'[i]}</b></div></div>`).join('')}</div>
<div class="r"><strong>Răspunsul echipei: <u>A</u></strong>Îl puteți schimba cât mai arde lumânarea.</div>
<div class="t"><i></i></div><div class="l"></div></body>`);
}
