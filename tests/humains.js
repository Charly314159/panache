// node tests/humains.js [parties] [dossier js] : ce que ressent un joueur humain face à chaque niveau.
// Des joueurs simulés, aux habitudes simples et au temps de réaction humain (16 images), affrontent chaque niveau.
const D = process.argv[3] || '../js', S = require(D + '/sim.js'), AI = require(D + '/ai.js'), N = +process.argv[2] || 12, r = Math.random;
const vers = d => d > 0 ? S.R : S.L;
const STYLES = {
  // avance et frappe dès qu'il est à portée, change de garde au hasard
  fonceur: (h, f, o, d, ad) => { if (--h.n <= 0) { h.n = 14 + r() * 20 | 0; h.g = r() * 3 | 0; } let m = vers(d); if (ad < S.lungeReach(f) + 10 && r() < 0.12) m |= S.A; return m | garde(h, f); },
  // saute par-dessus et court vers son but
  coureur: (h, f, o, d, ad, dir) => { let m = vers(dir); if (d * dir > 0 && ad < 190 && ad > 90 && f.ground && r() < 0.25) h.j = 22; if (h.j > 0) { h.j--; m |= S.J; } else if (d * dir > 0 && ad < S.lungeReach(f) && r() < 0.1) m |= S.A; return m; },
  // garde ses distances, copie la garde adverse et punit après l'attaque
  patient: (h, f, o, d, ad) => { const t = S.lungeReach(o); if (--h.n <= 0) { h.n = 16; h.g = r() < 0.7 ? o.st : r() * 3 | 0; } let m = ad > t + 30 ? vers(d) : ad < t - 10 ? vers(-d) : 0; if (o.s === 'attack' && o.t < 12 && ad < t + 30 && r() < 0.08) m = S.A | vers(-d); else if (f.rip > 0 || o.s === 'attack' && o.t > 14 && ad < S.lungeReach(f) + 10 || r() < 0.012) m = S.A | vers(d); return m | garde(h, f); },
  // toujours la même attaque : garde médiane, fente
  repetitif: (h, f, o, d, ad) => { let m = ad > S.lungeReach(f) - 4 ? vers(d) : 0; if (ad < S.lungeReach(f) + 4 && !(--h.n > 0)) { h.n = 22 + r() * 14 | 0; m |= S.A; } h.g = 1; return m | garde(h, f); }
};
function garde(h, f) { if (h.k > 0) { h.k--; return 0; } if (!f.w || f.s !== 'free' || f.st === h.g || h.g === undefined) return 0; h.k = 6; return f.st < h.g ? S.U : S.D; }
function humain(st) { const h = { n: 0, vu: [] }; return g => { const f = g.p[0], q = g.p[1]; h.vu.push({ ...q }); if (h.vu.length > 17) h.vu.shift(); const o = h.vu[0], dir = S.dirOf(0); if (f.s === 'dead' || g.phase !== 'fight') return 0; if (f.s === 'hang') return S.U;
  let m; const d = o.x - f.x, ad = Math.abs(d), arme = !f.w && g.swords.find(s => s.rest && s.w !== 'fleche' && Math.abs(s.x - f.x) < 300 && Math.abs(s.y - f.y) < 60);
  if (arme && (ad > 150 || o.s === 'dead')) m = Math.abs(arme.x - f.x) < 20 ? S.D : vers(arme.x - f.x); else if (o.s === 'dead' || ad > 420) m = vers(g.lead === 0 || o.s === 'dead' && g.lead !== 1 ? dir : d); else m = STYLES[st](h, f, o, d, ad, dir);
  const go = m & S.R ? 1 : m & S.L ? -1 : 0; if (go && f.ground && S.floorAt(f.x + go * (40 + Math.abs(f.vx) * 0.09)) === null) h.s = 24; if (h.s > 0) { h.s--; m |= S.J; } if (m & S.A && f.prev & S.A) m &= ~S.A; return m; }; }
if (require.main === module) for (const lv of Object.keys(AI.LEVELS)) {
  const L = []; let tk = 0, td = 0;
  for (const st in STYLES) { let k = 0, d = 0, v = 0, p = 0; for (let n = 0; n < N; n++) { const g = S.create(!!process.env.KATANA, process.env.CARTE ? +process.env.CARTE : n % S.ARENES.length), h = humain(st), x = new AI(1, lv); let i = 0; for (; i < 10800 && g.phase !== 'finale'; i++) S.step(g, h(g), x.think(g), (t, e) => { if (t === 'kill' && e.how !== 'trou') e.i ? k++ : d++; }); if (g.winner === 0) v++; else if (g.winner === 1) p++; } tk += k; td += d; L.push(`${st} ${(100 * d / (k + d)).toFixed(0)} % (${v}v ${p}d)`); }
  console.log(`${lv.padEnd(9)} : l'ordinateur gagne ${(100 * td / (tk + td)).toFixed(0)} % des échanges | ${L.join(' | ')}`);
}
module.exports = { humain, STYLES };
