// node tests/cotes.js [parties] : aucun côté ne doit être avantagé entre deux IA identiques
const S = require('../js/sim.js'), AI = require('../js/ai.js'), N = +process.argv[2] || 200, w = [0, 0];
for (let n = 0; n < N; n++) { const g = S.create(!!process.env.KATANA, +process.env.CARTE || 0), x = new AI(0, 'normal'), y = new AI(1, 'normal'); for (let i = 0; i < 36000 && g.phase !== 'finale'; i++) S.step(g, x.think(g), y.think(g)); if (g.winner >= 0) w[g.winner]++; }
console.log(`gauche ${w[0]} / droite ${w[1]}`);
