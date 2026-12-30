// node tests/fuzz.js [parties] : entrées aléatoires et IA mélangées, à la recherche de plantages ou d'états absurdes
const S = require('../js/sim.js'), AI = require('../js/ai.js'), N = +process.argv[2] || 100; const K = {}, D = {}, H = {}; let dbl = 0; let frames = 0, stuck = 0;
for (let n = 0; n < N; n++) {
  const g = S.create(!!process.env.KATANA, +process.env.CARTE || 0), lv = ['facile', 'normal', 'difficile', 'maitre'], a = [0, 1].map(i => new AI(i, lv[Math.random() * 4 | 0])), wild = [Math.random() < 0.3, Math.random() < 0.3], m = [0, 0];
  let i = 0; for (; i < 18000 && g.phase !== 'over'; i++) {
    const inp = [0, 1].map(k => { if (!wild[k]) return a[k].think(g); if (Math.random() < 0.2) m[k] ^= 1 << (Math.random() * 6 | 0); return m[k]; });
    S.step(g, ...inp, (t, d) => { if (t === 'kill') H[d.how] = (H[d.how] || 0) + 1; if (t === 'kill' && d.how === 'lame') H['lame/' + d.atk] = (H['lame/' + d.atk] || 0) + 1; if (t === 'spec') H.speciaux = (H.speciaux || 0) + 1; if (t === 'clang') H.fers = (H.fers || 0) + 1; if (t === 'over') H.sauts = (H.sauts || 0) + 1; if (t === 'kill' && d.dos) H.dos = (H.dos || 0) + 1; if (t === 'parade') H.parades = (H.parades || 0) + 1; if (t === 'kill' && d.how !== 'trou') { K[d.kw] = (K[d.kw] || 0) + 1; D[d.vw] = (D[d.vw] || 0) + 1; } });
    for (const p of g.p) if (!isFinite(p.x + p.y + p.vx + p.vy) || p.w === undefined || p.st < 0 || p.st > 2) throw Error('état invalide ' + JSON.stringify(p));
  }
  frames += i; if (g.phase !== 'over' && !wild[0] && !wild[1]) stuck++;
}
console.log(`fuzz : ${N} parties, ${frames} images, parties entre IA non finies en 5 min : ${stuck}`);
console.log('  éliminations/morts par arme : ' + S.ORDER.concat('jet', 'mains').map(w => `${w} ${((K[w] || 0) / (D[w] || 1)).toFixed(2)}`).join(', '));
console.log('  causes : ' + JSON.stringify(H));
