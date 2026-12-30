// node tests/niveaux.js [parties] : le niveau supérieur doit battre l'inférieur
const S = require('../js/sim.js'), AI = require('../js/ai.js'), N = +process.argv[2] || 80;
for (const [a, b] of [['difficile', 'facile'], ['normal', 'facile'], ['difficile', 'normal'], ['maitre', 'difficile']]) {
  const w = [0, 0]; let no = 0;
  for (let n = 0; n < N; n++) { const g = S.create(!!process.env.KATANA, +process.env.CARTE || 0), side = n % 2, x = new AI(0, side ? b : a), y = new AI(1, side ? a : b); for (let i = 0; i < 36000 && g.phase !== 'finale'; i++) S.step(g, x.think(g), y.think(g)); if (g.winner < 0) no++; else w[g.winner ^ side]++; }
  console.log(`${a} contre ${b} : ${w[0]} à ${w[1]}, sans fin ${no}`);
}
