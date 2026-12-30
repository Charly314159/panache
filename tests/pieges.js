// CARTE=n node tests/pieges.js [parties] : qui se fait prendre par les pièges, et comment
const S = require('../js/sim.js'), AI = require('../js/ai.js'), N = +process.argv[2] || 10, C = +process.env.CARTE || 1, st = {}; let k = 0, p = 0, L = 0;
for (let n = 0; n < N; n++) { const g = S.create(false, C), a = [new AI(0, 'normal'), new AI(1, 'normal')]; let prev, vus;
  for (let i = 0; i < 18000 && g.phase !== 'finale'; i++) { const m = a.map(x => x.think(g)); prev = g.p.map(f => ({ s: f.s, g: f.ground, vx: f.vx, x: f.x, sp: f.t, c: f.crouch })); vus = a.map(x => x.vig);
    S.step(g, ...m, (t, d) => { if (t !== 'kill') return; k++; if (d.how !== 'piege') return; p++; const q = prev[d.i], key = q.s + (q.g ? '' : ' en l’air') + (q.c ? ' baissé' : '') + (vus[d.i] ? ' vigilant' : ' distrait'); st[key] = (st[key] || 0) + 1; }); } }
console.log(`${S.ARENES[C].nom} : ${(100 * p / k).toFixed(0)} % des morts par piège`, JSON.stringify(Object.fromEntries(Object.entries(st).sort((a, b) => b[1] - a[1]).slice(0, 7))));
