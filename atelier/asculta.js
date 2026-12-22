#!/usr/bin/env node
'use strict';
// Un model care aude (Gemini, prin fal.ai) ascultă încercările și spune ce se aude, cât de bine se recunoaște și ce nu e în
// regulă. Ajută la ales; hotărăște tot omul. O ascultare costă sub un cent.
//   node atelier/asculta.js a-cocos leu …     toate încercările făcute pentru sunetele numite; cele ascultate nu se mai întreabă
//   node atelier/asculta.js --arata [nume…]   doar scrie ce s-a spus până acum
// Răspunsurile stau în lucru/sunete/asculta.json.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { cerere, cheltuit } = require('./fal.js');
const { SCURTE, PIESE, DOSAR, facute, cererea } = require('./sunete.js');
const CAIET = path.join(DOSAR, 'asculta.json'), MODEL = 'google/gemini-3.8-flash';
const caiet = fs.existsSync(CAIET) ? JSON.parse(fs.readFileSync(CAIET, 'utf8')) : {};
const cere = (n, k) => (SCURTE[n]
  ? `You are a sound designer checking one short sound effect for a cheerful medieval party game that is played on big loudspeakers in a hall. It should be: "${cererea(n, k)}". Listen carefully and answer only with JSON: {"hear": "what you really hear, in at most 15 words", "recognisable": 1-10 (would a room full of people know at once what it is), "charm": 1-10 (pleasant or funny, as intended), "clean": 1-10 (no hiss, no clicks, no unwanted voices, not cut off), "problem": "the main problem in at most 10 words, or empty"}. Be strict and honest.`
  : `You are a music supervisor checking a background loop for a cheerful medieval party game in a church youth retreat, played on big loudspeakers. Scene in the game: ${n}. Wanted: ${PIESE[n].map(b => b.text.replace(/\n/g, ' ') + ' (' + b.positive_styles.join(', ') + ')').join(' | ')}. Listen to the whole piece and answer only with JSON: {"hear": "instruments, melody and mood, in at most 40 words", "medieval": 1-10 (sounds like authentic medieval folk music, no modern sounds), "melody": 1-10 (memorable and pleasant), "fits": 1-10 (fits the scene), "quality": 1-10 (recording and performance), "vocals": true or false, "modern": "modern instruments you hear, or empty", "bpm": number, "problem": "the main problem with its time in the piece, or empty"}. Be strict and honest.`);

async function asculta(n, k) {
  const id = `${n}-${k}`; if (caiet[id]) return;
  const mp3 = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(DOSAR, id + '.wav'), '-ac', '1', '-b:a', '96k', '-f', 'mp3', '-'], { maxBuffer: 1 << 26 });
  const r = await cerere('openrouter/router/audio', { audio_url: 'data:audio/mpeg;base64,' + mp3.toString('base64'), prompt: cere(n, k), model: MODEL, temperature: 0.2, reasoning: true }, 'ureche-' + id, SCURTE[n] ? 0.003 : 0.006);
  const t = r.output || JSON.stringify(r), j = t.match(/\{[\s\S]*\}/);
  try { caiet[id] = JSON.parse(j[0]); } catch (e) { caiet[id] = { hear: t.slice(0, 300) }; }
  if (r.usage) caiet[id].cost = r.usage.cost;
  fs.writeFileSync(CAIET, JSON.stringify(caiet, null, 1));
}
(async () => {
  const arg = process.argv.slice(2), nume = arg.filter(x => !x.startsWith('--')), lista = (nume.length ? nume : Object.keys(SCURTE).concat(Object.keys(PIESE))).flatMap(n => facute(n).sort((a, b) => a - b).map(k => [n, k]));
  const rand = lista.slice();
  if (!arg.includes('--arata')) await Promise.all(Array.from({ length: 8 }, async () => { for (let x; (x = rand.shift());) await asculta(...x).catch(e => console.log(x.join('-'), '✗', e.message)); }));
  for (const [n, k] of lista) { const c = caiet[`${n}-${k}`]; if (c) console.log(`${n}-${k}: ` + (SCURTE[n] ? `${c.recognisable}/${c.charm}/${c.clean}  ${c.hear}${c.problem ? '  ⚠ ' + c.problem : ''}` : JSON.stringify(c))); }
  console.log(`Cheltuit pe sunete: ${cheltuit(true).toFixed(2)} $.`);
})();
