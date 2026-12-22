#!/usr/bin/env node
// Netezește (neted.py) toate desenele cumpărate care n-au încă pereche netezită. Nu costă nimic; se poate porni oricând.
//   node atelier/neted.js [câte bucăți deodată]
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const L = path.join(__dirname, 'lucru');

// perechi: [[original, netezit], …]; câte șase într-o pornire de Blender, câteva porniri deodată
function netezeste(perechi, deodata = 4) {
  const parti = [];
  for (let i = 0; i < perechi.length; i += 6) parti.push(perechi.slice(i, i + 6));
  let facute = 0;
  const lucreaza = async () => {
    for (let p; (p = parti.shift());) {
      await new Promise((gata, esec) => {
        const b = spawn('blender', ['-b', '--factory-startup', '-P', path.join(__dirname, 'neted.py'), '--', ...p.flat()]);
        let spus = '';
        for (const s of [b.stdout, b.stderr]) s.on('data', x => { spus = (spus + x).slice(-900); });
        b.on('error', esec);
        b.on('close', cod => (cod || p.some(x => !fs.existsSync(x[1])) ? esec(Error('neted.py nu a mers:\n' + spus)) : gata()));
      });
      facute += p.length;
      console.log(`netezite ${facute} din ${perechi.length}`);
    }
  };
  return Promise.all(Array.from({ length: Math.min(deodata, parti.length) }, lucreaza));
}
// Originalele fără pereche. Cele scrise chiar acum mai așteaptă un rând.
function lipsesc() {
  const l = [], cauta = (din, spre, care) => {
    for (const f of fs.readdirSync(path.join(L, din)).filter(f => f.endsWith('.png') && care(f))) {
      const a = path.join(L, din, f), b = path.join(L, spre, f), t = fs.statSync(a).mtimeMs;
      if (Date.now() - t > 5000 && (!fs.existsSync(b) || fs.statSync(b).mtimeMs < t)) l.push([a, b]);
    }
  };
  fs.mkdirSync(path.join(L, 'gata'), { recursive: true });
  cauta('carti', 'gata', () => true);
  fs.mkdirSync(path.join(L, 'semne', 'gata'), { recursive: true });
  cauta('semne', 'semne/gata', f => /^(sala-\d|dos)\.png$/.test(f)); // desenele mari dintre semne
  return l;
}
module.exports = { netezeste, lipsesc };
if (require.main === module) {
  const l = lipsesc();
  if (!l.length) console.log('Nu e nimic de netezit.');
  else netezeste(l, Number(process.argv[2]) || 4).catch(e => { console.error(e.message); process.exitCode = 1; });
}
