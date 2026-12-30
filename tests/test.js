// node tests/test.js
const S = require('../js/sim.js'), AI = require('../js/ai.js'), RB = require('../js/rollback.js'), E = require('../js/ecole.js'), assert = require('assert');
const run = (g, n, a = 0, b = 0, ev) => { for (let i = 0; i < n; i++) S.step(g, a, b, ev); return g; };
const ready = (d = 200, a = {}, b = {}) => { const g = run(S.create(), 80); Object.assign(g.p[0], { x: -d / 2, w: 'fleuret' }, a); Object.assign(g.p[1], { x: d / 2, w: 'fleuret' }, b); return g; };
const T = (n, f) => { f(); console.log('ok  ' + n); };

T('garde différente : la fente tue', () => { const g = ready(135, { st: 2 }, { st: 0 }); run(g, 1, S.A); run(g, 20); assert.equal(g.p[1].s, 'dead'); assert.equal(g.lead, 0); });
T('même garde : la fente est parée', () => { const g = ready(135); const e = []; run(g, 1, S.A, 0, t => e.push(t)); run(g, 20, 0, 0, t => e.push(t)); assert(e.includes('clang')); assert.notEqual(g.p[1].s, 'dead'); });
T('épée contre épée : au 3e choc les lames se bloquent, le plus rapide à marteler l’emporte', () => {
  const g = ready(135), e = []; for (let i = 0; i < 400 && !g.lu; i++) { g.p[1].x = Math.min(g.p[1].x, g.p[0].x + 135); S.step(g, g.p[0].s === 'free' && !(g.p[0].prev & S.A) ? S.A : 0, 0, t => e.push(t)); } assert(g.lu);
  for (const [va, vb, perd] of [[8, 12, [1]], [12, 8, [0]], [10, 10, [0, 1]]]) { const h = JSON.parse(JSON.stringify(g)), q = []; for (let i = 0; i < 200 && h.lu; i++) S.step(h, i % va ? 0 : S.A, i % vb ? 0 : S.A, (t, d) => { if (t === 'chancelle') q.push(d.i); }); assert.deepEqual(q, perd); assert(h.p[0].w && h.p[1].w); assert(!h.lu); }
});
T('changer de garde dans la lame désarme', () => { const g = ready(130, { st: 0 }, { st: 1 }); run(g, 1, S.U); assert.equal(g.p[1].w, null); assert.equal(g.swords.length, 1); });
T('épée lancée : tue, ou est déviée en garde haute', () => { for (const st of [1, 2]) { const g = ready(420, { st: 2 }, { st }); run(g, 16, S.U); run(g, 1, S.U | S.A); run(g, 50); assert.equal(g.p[1].s === 'dead', st !== 2); } });
T('haut maintenu : la garde monte cran par cran, le bras s’arme, et on lance directement', () => {
  const g = ready(420, { st: 0 }); run(g, 1, S.U); assert.equal(g.p[0].st, 1); run(g, 7, S.U); assert.equal(g.p[0].st, 1); run(g, 4, S.U); assert.equal(g.p[0].st, 2); assert(!g.p[0].raised); run(g, 13, S.U); assert(g.p[0].raised);
  let jet = 0; run(g, 1, S.U | S.A); run(g, 12, S.U, 0, t => { if (t === 'throw') jet = 1; }); assert(jet);
  const h = ready(420, { st: 0 }); run(h, 3, S.U); run(h, 20); assert.equal(h.p[0].st, 1);
  const b = ready(420, { st: 2 }); run(b, 12, S.D); assert.equal(b.p[0].st, 0);
});
T('un coup par garde : l’estoc moyen porte le plus loin, le coup haut se récupère le plus vite, la glissade passe dessous', () => {
  for (const w in S.COUPS) { const t = [0, 1, 2].map(st => S.timing({ w, st, k: 0, el: 0 })); assert(t[1].reach > t[0].reach && t[1].reach > t[2].reach); assert(t[2].rec < t[0].rec && t[2].rec < t[1].rec); assert(t[1].sweep === 0 && t[2].sweep > 0); }
  const g = ready(420, { st: 0 }); run(g, 1, S.A); const T = S.timing(g.p[0]); run(g, T.wu + 1); assert(S.height(g.p[0]) < S.STANCE_H[1]); run(g, T.act + 6); assert(S.height(g.p[0]) > S.STANCE_H[1]);
});
T('l’élan allonge le coup et la récupération', () => {
  const f = { w: 'sabre', st: 1, k: 0 }, a = S.timing({ ...f, el: 0 }), b = S.timing({ ...f, el: 1 }); assert(b.reach > a.reach + 20 && b.step > a.step && b.rec > a.rec);
  const va = v => { const g = ready(900, { st: 1, vx: v }); const x = g.p[0].x; run(g, 1, S.A); run(g, 40); return g.p[0].x - x; }; assert(va(560) > va(0) + 20);
});
T('accroupi : une attaque haute passe au-dessus', () => { const g = ready(135, { st: 2 }, { st: 0 }); run(g, 14, 0, S.D); run(g, 1, S.A, S.D); run(g, 20, 0, S.D); assert.notEqual(g.p[1].s, 'dead'); });
T('coup de pied (mains nues) : renverse et désarme', () => { const g = ready(230, { w: null }, { st: 0 }); run(g, 16, S.J | S.R); run(g, 1, S.R | S.A); let d = false; for (let i = 0; i < 40; i++) { run(g, 1); d = d || g.p[1].s === 'down'; } assert(d); });
// Table des coups et des parades : chaque coup armé tue, sauf face à la bonne garde ou à une parade
const melee = ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains'];
const essai = (kind, w, st, def = 0, dw = 'fleuret') => {
  const g = kind === 'saut' ? ready(170, { w, y: -120, vy: 50, vx: 380, ground: false }, { st, w: dw }) : kind === 'glisse' ? ready(200, { w, vx: 560, runT: 40 }, { st, w: dw }) : ready(130, { w, st: 1 }, { st, w: dw }), e = [];
  const ev = (t, x) => e.push(t === 'kill' ? x.how + '-' + x.cut + '-' + x.i : t);
  for (let i = 0; i < 45; i++) { const D = typeof def === 'function' ? def(i, g) : 0; S.step(g, kind === 'saut' ? (i ? 0 : S.A) : kind === 'glisse' ? (i === 0 ? S.R : i === 1 ? S.R | S.D : i === 2 ? S.A : 0) : i ? 0 : S.A, D, ev); if (g.p[1].s === 'dead' || e.includes('clang')) break; }
  return { g, e, dead: g.p[1].s === 'dead' };
};
T('coups et gardes : sauté, glissé et au sol tuent, sauf à la bonne hauteur', () => {
  for (const [kind, bon] of [['saut', 2], ['glisse', 0], ['sol', 1]]) for (const w of melee) for (const st of [0, 1, 2]) { const r = essai(kind, w, st); assert.equal(r.dead, st !== bon, [kind, w, 'garde', st, r.e] + ''); if (st === bon) { assert(r.e.includes('clang'), [kind, w, st, r.e, JSON.stringify(r.g.p)] + ''); assert(g0(r)); } }
  for (const kind of ['saut', 'glisse']) for (const w of melee) assert(essai(kind, w, 1, 0, null).dead, kind + ' contre mains nues');
});
function g0(r) { return r.g.p[1].blk > 0 || !r.g.p[1].w; }          // le défenseur fait bien un geste de parade
T('parade active : arrête coup sauté, glissé et au sol, puis la riposte tue', () => {
  for (const kind of ['saut', 'glisse', 'sol']) for (const w of melee) { let ok = false; for (let k = 0; k < 40 && !ok; k++) { const r = essai(kind, w, kind === 'saut' ? 0 : 2, i => i === k ? S.G : 0); if (!r.e.includes('parade')) continue; run(r.g, 8); run(r.g, 1, 0, S.A); run(r.g, 16); ok = r.g.p[0].s === 'dead'; } assert(ok, kind + ' ' + w); }
});
T('esquives : on saute une attaque glissée, on glisse sous une attaque sautée', () => {
  let a = 0, b = 0; for (let k = 0; k < 24; k++) { if (!essai('glisse', 'sabre', 1, i => i >= k ? S.J : 0).dead) a++; }
  for (let k = 0; k < 14; k++) { const g = ready(300, { w: 'sabre', y: -150, vy: -100, vx: 380, ground: false }, { vx: -560, runT: 40, st: 1 }); for (let i = 0; i < 34; i++) S.step(g, i === 2 ? S.A : 0, i < k ? S.L : i < k + 2 ? S.L | S.D : S.L); if (g.p[1].s !== 'dead') b++; }
  console.log(`    moments qui sauvent : saut ${a}/24, glissade ${b}/14`); assert(a > 2 && b > 1);
});
T('lancer en l’air : tue à moyenne distance, sauf en garde haute, et laisse désarmé', () => { for (const w of melee) for (const st of [0, 1, 2]) { let k = 0, n = 0; for (let d = 240; d < 620; d += 20) { const g = ready(d, { w, y: -150, vy: -50, ground: false }, { st }); run(g, 1, S.U | S.A); run(g, 50); assert.equal(g.p[0].w, w === 'poignard' ? w : null); n++; if (g.p[1].s === 'dead') k++; } if (st === 2) assert.equal(k, 0, w); else assert(k > 3, w + st + ' ' + k); } });
const spe = (w, d, def = () => 0, b = {}) => { const g = ready(d, { w, sp: 100 }, { st: 1, ...b }), e = [], ev = (t, x) => e.push(t === 'kill' ? x.how + x.i : t); for (let i = 0; i < 130; i++) { S.step(g, i ? 0 : S.A | S.J, def(i, g), ev); if (g.p.some(p => p.s === 'dead')) break; } return { g, e }; };
T('coups spéciaux : passent toutes les gardes, se sautent, se renvoient par une parade', () => {
  for (const w of ['katana', 'deuxmains']) {
    for (const st of [0, 1, 2]) for (const d of [180, 300, 450]) { const r = spe(w, d, undefined, { st }); assert(r.e.includes('spec1'), [w, st, d, r.e] + ''); assert(r.g.p[0].sp < 100); }
    let saut = 0, par = 0; for (let k = 0; k < 90; k++) { if (!spe(w, 380, i => i >= k && i < k + 20 ? S.J : 0).e.includes('spec1')) saut++; const r = spe(w, 380, i => i === k ? S.G : 0); if (r.e.includes('spec0')) par++; }
    console.log(`    ${w} : images qui sauvent, saut ${saut}, parade ${par}`); assert(saut >= 8 && par >= 6);
    assert(spe(w, 120, i => i === 2 ? S.L | S.A : 0, { w: 'fleuret', st: 0 }).g.p[0].s === 'dead', w + ' : interrompu pendant l’élan');
  }
  for (const [a, b] of [[S.A, S.A | S.J], [S.J, S.J | S.A]]) { const g = ready(380, { w: 'katana', sp: 100 }); run(g, 2, a); run(g, 2, b); assert.equal(g.p[0].s, 'spec'); assert.equal(g.p[0].y, 0); }
  const g = ready(380, { w: 'katana', sp: 99 }); run(g, 2, S.A | S.J); assert.notEqual(g.p[0].s, 'spec');
  const h = ready(300, { w: 'katana', sp: 100, x: 4280, y: 0 }, { x: 4700, y: 0 }); h.cam = 4500; run(h, 1, S.A | S.J); run(h, 45); assert(h.p[0].x < 4450 && h.p[0].ground, 'la charge s’arrête au bord du trou');
});
T('Mille piqûres et Averse noire : passent les gardes, s’évitent, se renvoient', () => {
  for (const [w, D] of [['fleuret', [120, 220, 330]], ['arc', [200, 380, 550]]]) {
    for (const st of [0, 1, 2]) for (const d of D) { const r = spe(w, d, undefined, { st }); assert(r.e.includes('spec1'), [w, st, d, r.e] + ''); }
    let fuite = 0, saut = 0, par = 0; for (let k = 0; k < 90; k++) { if (!spe(w, D[1], i => i >= k ? S.R : 0).e.includes('spec1')) fuite++; if (!spe(w, D[1], i => i >= k && i < k + 34 ? S.J | S.L : 0).e.includes('spec1')) saut++; if (spe(w, D[1], i => i === k ? S.G : 0).e.includes('spec0')) par++; }
    console.log(`    ${w} : images qui sauvent, fuite ${fuite}, saut avant ${saut}, parade renvoyée ${par}`); assert(par >= 6 && fuite + saut >= 12, w);
    assert(spe(w, 120, i => i === 2 ? S.L | S.A : 0, { w: 'fleuret', st: 0 }).g.p[0].s === 'dead', w + ' : interrompu');
  }
  const g = ready(380, { w: 'arc', sp: 100 }); run(g, 2, S.A); run(g, 2, S.A | S.J); assert.equal(g.p[0].s, 'spec');
});
T('Moulinet rouge et Dans ton ombre : passent les gardes, s’évitent, se renvoient', () => {
  for (const [w, D] of [['sabre', [120, 200, 320]], ['poignard', [150, 300, 500]]]) {
    for (const st of [0, 1, 2]) for (const d of D) { const r = spe(w, d, undefined, { st }); assert(r.e.includes('spec1'), [w, st, d, r.e] + ''); if (w === 'sabre') assert.equal(r.e.filter(x => x === 'membre').length, 2); }
    let saut = 0, fuite = 0, par = 0; for (let k = 0; k < 90; k++) { if (!spe(w, D[1], i => i >= k && i < k + 20 ? S.J : 0).e.includes('spec1')) saut++; if (!spe(w, D[1], i => i >= k ? S.R : 0).e.includes('spec1')) fuite++; if (spe(w, D[1], i => i === k ? S.G : 0).e.includes("spec0")) par++; }
    console.log(`    ${w} : images qui sauvent, saut ${saut}, fuite ${fuite}, parade renvoyée ${par}`); assert(par >= 6 && saut >= 8, w);
    assert(spe(w, 120, i => i === 2 ? S.L | S.A : 0, { w: 'fleuret', st: 0 }).g.p[0].s === 'dead', w + ' : interrompu');
  }
  assert.deepEqual(Object.keys(S.SPEC).sort(), [...S.ORDER].sort());
});
T('poings et pieds : arrêtés par la bonne garde', () => { let g = ready(80, { w: null, st: 1 }, { st: 1 }); run(g, 1, S.A); run(g, 12); assert.notEqual(g.p[1].s, 'down'); g = ready(80, { w: null, st: 1 }, { st: 2 }); run(g, 1, S.A); run(g, 5); assert.equal(g.p[1].s, 'down'); g = ready(60, { w: null, y: -150, vy: 0, ground: false }, { st: 2 }); run(g, 1, S.A); run(g, 14); assert.equal(g.p[1].w, 'fleuret'); });
T('croc-en-jambe ou coup de pied puis attaque : la mise à mort s’enchaîne sans trou', () => {
  let g = ready(260, { w: 'arc', vx: 560, runT: 40 }), e = []; const ev = (t, x) => e.push(t === 'kill' ? x.how + x.i : t);
  run(g, 1, S.R, 0, ev); run(g, 1, S.R | S.D, 0, ev); for (let i = 0; i < 90; i++) run(g, 1, g.p[1].s === 'down' && !(g.p[0].prev & S.A) ? S.A : 0, S.L | (i % 2 ? S.A : 0), ev); assert(e.includes('finish1'), 'glissade ' + e);
  g = ready(120, { w: null, y: -150, vy: 0, ground: false }, { st: 0 }); e = []; run(g, 1, S.A, 0, ev); for (let i = 0; i < 100; i++) run(g, 1, g.p[1].s === 'down' && !(g.p[0].prev & S.A) ? S.A : 0, S.L | (i % 2 ? S.A : 0), ev); assert(e.includes('finish1') && !e.includes('lame0'), 'pied ' + e);
});
T('tomber dans un trou donne la priorité à l’autre', () => { const g = ready(200, { x: 4525, y: 100 }, { x: 4300, y: 0 }); g.cam = 4400; run(g, 30); assert.equal(g.p[0].s, 'dead'); assert.equal(g.lead, 1); });

const walk = (d, a, b, inp, n) => { const g = ready(d, a, b), e = []; run(g, 12); for (let i = 0; i < n; i++) S.step(g, typeof inp === 'function' ? inp(i) : inp, 0, (t, x) => e.push(t === 'kill' ? x.how : t)); return { g, e }; };
T('au pas sur une lame : piqué d’abord, empalé seulement si on insiste', () => { let r = walk(170, { st: 2 }, { st: 0 }, S.R, 60); assert(r.e.indexOf('pique') >= 0 && r.e.indexOf('empale') > r.e.indexOf('pique')); r = walk(170, { st: 2 }, { st: 0 }, i => i < 24 ? S.R : S.L, 60); assert(r.e.includes('pique')); assert.notEqual(r.g.p[0].s, 'dead'); });
T('en pleine course sur une lame : empalé', () => { const r = walk(600, { st: 2 }, { st: 0 }, S.R, 90); assert(r.e.includes('empale')); });
T('l’empalé reste sur la lame tant qu’elle ne bouge pas', () => {
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) for (const st of [0, 1, 2]) {
    const go = (inp, n) => { const r = walk(600, { st: 1 }, { st, w }, S.R, 90), [a, b] = r.g.p; assert(r.e.includes('empale'), w + st); assert(a.emb, 'accroché ' + w + st); run(r.g, n, 0, inp); return [a, b, r.g]; };
    let [a, b] = go(0, 20); assert(a.emb && a.s === 'dead' && Math.abs(a.x - b.x) < 100, 'tient ' + w + st);
    for (const inp of [S.R, S.L, S.A, S.J, st ? S.D : S.U]) { [a] = go(inp, 16); assert(!a.emb, 'lâche ' + w + st + ' ' + inp); }
  }
});
T('en pleine course la garde ne compte pas : même garde, on s’empale ; et la lame du coureur ne menace personne', () => {
  for (const st of [0, 1, 2]) { const r = walk(700, { st }, { st }, S.R, 90); assert(r.e.includes('empale'), 'garde ' + st); }
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) for (let d = 690; d < 712; d++) { const r = walk(d, { st: 1, w }, { st: 1, w: 'sabre' }, S.R, 100); assert(r.e.includes('empale'), w + ' à ' + d); }
  const g = ready(700, { st: 1 }, { st: 1 }); run(g, 30, S.R); assert(S.court(g.p[0]) && !S.guarding(g.p[0]) && !S.guards(g.p[0])); run(g, 12); assert(!S.court(g.p[0]) && S.guarding(g.p[0]));
});
T('passer au-dessus (saut) ou au-dessous (accroupi) : pas d’empalement', () => { for (const st of [0, 1, 2]) { const r = walk(230, { st: 2 }, { st }, i => i < 28 ? S.R | S.J : 0, 50); assert(!r.e.includes('empale'), 'saut ' + st); } for (const st of [1, 2]) { const r = walk(190, { st: 0 }, { st }, S.R | S.D, 90); assert(!r.e.includes('empale'), 'accroupi ' + st); } });
T('même garde : les lames se bloquent, pas d’empalement ; immobile : aucun risque', () => { let g = ready(170); run(g, 60, S.R); assert.notEqual(g.p[0].s, 'dead'); g = ready(80, { st: 2 }, { st: 0 }); run(g, 60); assert(g.p.every(p => p.s !== 'dead')); });
T('parade (garde levée à temps) puis riposte mortelle', () => { const g = ready(130, { st: 2 }, { st: 0 }); const e = []; run(g, 1, S.A, S.G, t => e.push(t)); run(g, 12, 0, 0, t => e.push(t)); assert(e.includes('parade')); assert.equal(g.p[1].s, 'free'); run(g, 1, 0, S.A); run(g, 14); assert.equal(g.p[0].s, 'dead'); });
const maxi = (w, inp) => { let m = 0; for (let d = 100; d < 320; d += 4) { const g = ready(d, { w, st: 1 }, { st: 0, w: null }); run(g, 1, S.A | inp); run(g, 26); if (g.p[1].s === 'dead') m = d; } return m; };
T('portées des estocs : la fente allonge chaque arme, le fleuret dépasse sabre et poignard', () => { const R = {}; for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) { R[w] = [maxi(w, 0), maxi(w, S.R)]; assert(R[w][1] > R[w][0], w); } console.log('    portée [normale, fente] ' + JSON.stringify(R)); assert(R.fleuret[0] > R.sabre[0] && R.sabre[0] > R.poignard[0]); });
T('feinte : changer de ligne pendant l’armé trompe la garde', () => { const g = ready(130, { w: 'deuxmains', st: 1 }, { st: 1 }); run(g, 1, S.A); run(g, 5); run(g, 1, S.U); run(g, 25); assert.equal(g.p[1].s, 'dead'); });
T('ramasser : zone large, et la plus proche d’abord', () => {
  const sol = (id, x, w) => ({ id, x, y: -6, vx: 0, vy: 0, w, own: 0, fly: false, rest: true, t: 99 });
  const prend = (...l) => { const g = ready(500, { w: null }); for (const [i, [d, w]] of l.entries()) g.swords.push(sol(90 + i, g.p[0].x + d, w)); run(g, 12, S.D); return g.p[0].w; };
  assert.equal(prend([65, 'katana']), 'katana'); assert.equal(prend([-65, 'katana']), 'katana'); assert.equal(prend([95, 'katana']), null); assert.equal(prend([60, 'sabre'], [-20, 'fleuret']), 'fleuret');
});
T('ramasser : il faut se baisser sur l’arme', () => { const g = ready(500, { w: null }); g.swords.push({ id: 99, x: -250, y: -6, vx: 0, vy: 0, w: 'katana', own: 0, fly: false, rest: true, t: 99 }); run(g, 30); assert.equal(g.p[0].w, null); run(g, 12, S.D); assert.equal(g.p[0].w, 'katana'); });
const over = (d, st) => { const g = ready(d, {}, { st }), e = []; const go = (n, a, b) => { for (let i = 0; i < n; i++) S.step(g, a, b, (t, x) => e.push(t === 'kill' ? x.how + (x.dos ? '-dos' : '') : t)); }; go(1, S.R | S.J, 0); for (let i = 0; i < 70 && !g.p[0].dos; i++) go(1, S.R | S.J, 0); return { g, e, go }; };
T('saut par-dessus : passe quelle que soit la garde, puis dos exposé', () => { for (const st of [0, 1, 2]) for (const d of [110, 150, 200]) { const { g, e } = over(d, st); assert(e.includes('over'), d + '/' + st); assert(g.p[0].x > g.p[1].x && g.p[0].dos > 0 && g.p[0].f === 1); } });
const fuite = (w, dodge) => { let ok = []; for (let k = 0; k < 24; k++) { const r = over(150, 1); r.g.p[1].w = w; r.go(2, S.R, 0); for (let i = 0; i < 70; i++) r.go(1, S.R | (dodge && i >= k && i < k + 30 ? dodge : 0), i === 0 ? S.U | S.A : 0); if (r.g.p[0].s !== 'dead') ok.push(k); } return ok; };
T('dos exposé : lancer immédiat mortel si on court bêtement, esquivable en glissant ou en sautant', () => {
  for (const w of ['sabre', 'poignard']) { assert.equal(fuite(w, 0).length, 0, w); const g = fuite(w, S.D), j = fuite(w, S.J); console.log(`    ${w} : images de réaction qui sauvent, glissade ${g.join(' ') || 'aucune'} | saut ${j.join(' ') || 'aucune'}`); assert(g.length >= 5, 'glissade ' + w); }
});
T('saut raté de trop près : on percute, pas de passage gratuit', () => { const { e } = over(50, 1); assert(!e.includes('over')); });
T('achever au sol : une exécution par arme, mortelle, victime clouée', () => { for (const w of [...S.ORDER, null]) for (const d of [40, 100, 140]) { const g = ready(d, { w }, { s: 'down', t: 0 }), e = []; const ev = (t, x) => e.push(t === 'kill' ? x.how + '-' + x.cut : t); run(g, 1, S.A, 0, ev); run(g, 90, 0, S.L | S.A, ev); assert(e.includes('finish-' + S.EXEC[w || 'mains'].cut), w + d + e); assert.equal(e.filter(x => x === 'gore').length, S.EXEC[w || 'mains'].hits.length); assert(g.p[0].s === 'free' || g.p[0].s === 'stun'); } });
T('rebord : on se rattrape au bord du trou, on se hisse, ou on lâche', () => { const mk = () => { const g = ready(200, { x: 4470, y: 50, vy: 100, ground: false, st: 1 }, { x: 4200, y: 0 }); g.cam = 4350; run(g, 8, S.L); return g; }; let g = mk(); assert.equal(g.p[0].s, 'hang'); run(g, 40); assert.equal(g.p[0].s, 'hang'); run(g, 40, S.U); assert.equal(g.p[0].s, 'free'); assert.equal(g.p[0].y, 0); g = mk(); run(g, 60, S.D); assert.equal(g.p[0].s, 'dead'); });
T('rebord : chaque bord permet de remonter', () => { for (const [x, y, side] of S.LEDGES) { const g = ready(200, { x: x - side * 14, y: y + 95, vy: 50, ground: false }, { x: x - side * 14 > 0 ? 100 : -100, y: 0, s: 'dead', t: 0 }); g.cam = x; run(g, 60, S.U); assert(g.p[0].y === y && g.p[0].ground, [x, y, side, g.p[0].s, g.p[0].y] + ''); } });
T('suspendu : une garde basse au-dessus tranche le bras', () => { const g = ready(200, { x: 4464, y: 106, s: 'hang', t: 0, lx: 4450, ly: 0, ls: -1, f: -1 }, { x: 4360, y: 0, st: 0, w: 'sabre', f: 1 }); g.cam = 4400; let c; run(g, 1, 0, S.A, (t, d) => { if (t === 'kill') c = d.cut; }); run(g, 20, 0, 0, (t, d) => { if (t === 'kill') c = d.cut; }); assert.equal(c, 'arm'); });
T('lancers : chaque arme tue à 350 px, les tournoyantes décapitent et restent récupérables', () => { for (const w in S.THROW) { if (S.THROW[w].mou) continue; const g = ready(350, { w, st: 2, ammo: 1 }, { st: 0, w: null }); let k; const ev = (t, d) => { if (t === 'kill') k = d; }; run(g, 16, S.U, 0, ev); run(g, 1, S.U | S.A, 0, ev); run(g, 75, 0, 0, ev); assert(k && k.how === 'jet', w); assert.equal(k.cut, S.THROW[w].tranche ? 'head' : 'stab'); assert.equal(g.swords.some(s => s.w === w && s.rest && s.plant), !!S.THROW[w].tranche, w + ' au sol'); } });
const shot = (b, hold = 0) => { const g = ready(400, { w: 'arc', st: 1 }, b); run(g, 1, S.A, hold); run(g, 60, 0, hold); return g.p[1].s === 'dead'; };
T('arc : tue à distance, paré à la bonne hauteur, dévié partout au katana', () => { assert(shot({ st: 0 })); assert(!shot({ st: 1 })); assert(!shot({ st: 0, w: 'katana' })); });
T('flèche : le temps de la voir partir et de réagir, en garde ou en parade, même de loin', () => {
  for (const d of [300, 400, 550]) { const ok = [[], []]; for (let k = 0; k < 50; k++) for (const m of [0, 1]) { const g = ready(d, { w: 'arc', st: 1 }, { st: 0 }); run(g, 30, S.A); run(g, 1); let hit = false; for (let i = 0; i < 60; i++) { S.step(g, 0, i === k ? (m ? S.G : S.U) : 0); hit = hit || g.p[1].s === 'dead'; } if (!hit) ok[m].push(k); }
    console.log(`    à ${d} px, dernière image qui sauve : garde ${Math.max(...ok[0])}, parade ${Math.max(...ok[1])}`); assert(Math.max(...ok[0]) >= 12 && Math.max(...ok[1]) >= 12); }
});
const kata = (st, d, def = () => 0, b = {}, a = {}) => { const g = ready(d, { w: 'katana', sp: 100, st, ...a }, { w: 'katana', st: 1, ...b }), e = []; g.kat = 1; for (let i = 0; i < 150; i++) { S.step(g, i ? 0 : S.A | S.J, def(i, g), (t, x) => e.push(t === 'kill' ? x.how + x.i + (x.cut || '') : t)); if (g.p.some(p => p.s === 'dead')) break; } return { g, e }; };
const mort = (r, i) => r.e.some(x => x.startsWith('spec' + i));
T('katana du mode manga : trois spéciaux selon la garde, chacun avec sa réponse', () => {
  for (const kv of [0, 1, 2]) {
    for (const st of [0, 1, 2]) for (const d of [180, 300, 430]) { const r = kata(kv, d, undefined, { st }); assert.equal(r.g.p[0].kv, kv); assert(mort(r, 1), [kv, st, d, r.e] + ''); }
    let saut = 0, par = 0, sous = 0; for (let k = 0; k < 90; k++) { if (!mort(kata(kv, 380, i => i >= k && i < k + 20 ? S.J : 0), 1)) saut++; if (mort(kata(kv, 380, i => i === k ? S.G : 0), 0) || kv === 0 && kata(kv, 380, i => i === k ? S.G : 0).e.includes('parade')) par++; if (!mort(kata(kv, 380, i => i >= k ? S.L : 0), 1)) sous++; }
    console.log(`    garde ${kv} : images qui sauvent, saut ${saut}, parade ${par}, course dessous ${sous}`); assert(par >= 6); assert(kv === 2 ? sous >= 5 : saut >= 8);
    assert(kata(kv, 120, i => i === 2 ? S.L | S.A : 0, { w: 'fleuret', st: 0 }).g.p[0].s === 'dead', 'interrompu pendant l’élan');
  }
  assert.equal(spe('katana', 300, undefined, {}).g.p[0].kv, 1); { const g = ready(300, { w: 'katana', sp: 100, st: 0 }); run(g, 1, S.A | S.J); assert.equal(g.p[0].kv, 1, 'thème classique inchangé'); }
  let n = 0; for (let x = -S.GOAL + 100; x < S.GOAL - 100; x += 37) for (const d of [200, 330, 480]) for (const s of [1, -1]) { if (S.floorAt(x) === null || S.floorAt(x - 20) === null || S.floorAt(x + 20) === null) continue; const g = ready(300, { w: 'katana', sp: 100, st: 2, x, y: S.floorAt(x) }, { x: x + s * d, y: S.floorAt(x), inv: 999 }); g.kat = 1; g.cam = x; let t = 0; for (let i = 0; i < 120; i++) { S.step(g, i ? 0 : S.A | S.J, 0, (q, z) => { if (q === 'kill' && z.i === 0 && z.how === 'trou') t = 1; }); g.p[1].inv = 999; } assert(!t, 'le bond ne finit pas dans un trou : ' + x + ' ' + s * d); n++; }
  console.log('    bonds essayés partout dans le niveau : ' + n);
});
const seuil = (A, B = {}) => { const g = ready(300, { w: 'sabre', y: 0, ...A }, { w: 'sabre', st: 1, x: 3190, y: 0, ...B }); g.cam = 3150; return g; }, P0 = S.DOORS.indexOf(3150);
// --- Arènes, pièges, portes et tournoi ---
const SO = require('../js/soiree.js');
const pose = (c, x0, x1, a = {}, b = {}) => { const g = run(S.create(false, c), 80); Object.assign(g.p[0], { x: x0, y: S.floorAt(x0), w: 'sabre' }, a); Object.assign(g.p[1], { x: x1, y: S.floorAt(x1), w: 'sabre' }, b); g.cam = x0; return g; };
T('lune fendue : ne tranche que là où le croissant est dessiné, de près comme de loin', () => {
  for (const d of [70, 110, 150, 200, 280, 360, 440, 500]) {
    const g = ready(d, { w: 'katana', sp: 100, st: 2 }, { w: 'katana', st: 1 }); g.kat = 1; let vu = null;
    for (let i = 0; i < 120 && !vu; i++) S.step(g, i ? 0 : S.A | S.J, 0, (t, x) => { if (t === 'kill') vu = x; });
    assert(vu, 'rate à ' + d); const f = g.p[0], o = g.p[1], a = S.LUNE.a0 + S.LUNE.a * S.ouvert(f), bas = f.y + S.LUNE.y + Math.sin(Math.min(a, 1.57)) * S.LUNE.r;
    assert(bas > o.y - 125, d + ' : croissant trop haut, ' + bas); assert(Math.abs(o.x - f.x) < S.LUNE.r + 30);
  }
});
T('portes : on n’entre jamais par-dessus, quelle que soit l’arène, la vitesse ou la hauteur du saut', () => {
  let essais = 0, entrees = 0;
  for (let c = 0; c < S.ARENES.length; c++) { S.charge(c); const portes = S.DOORS.slice();
    for (const D of portes) for (const side of [-1, 1]) for (let k = 0; k < 14; k++) for (const vite of [0, 1]) {
      const x = D + side * (60 + k * 22); S.charge(c); if (S.floorAt(x) === null) continue; const g = pose(c, x, x + side * 300, { vx: vite ? -side * 420 : 0, runT: vite ? 30 : 0 }, { s: 'dead', t: 0 }); if (S.floorAt(x + side * 300) === null) g.p[1].y = 0;
      const h = side > 0 ? S.L : S.R; let av = g.p[0].x; essais++;
      for (let i = 0; i < 60; i++) { S.step(g, h | (i % 26 < 13 ? S.J : 0) | (i % 9 === k % 9 ? S.A : 0), 0); const f = g.p[0]; if ((av - D) * (f.x - D) < 0 && Math.abs(f.x - av) < 95) { entrees++; assert(f.y >= S.floorAt(D) - 98 - 25, `entré par le haut : ${S.ARENES[c].id} ${D} y=${f.y}`); assert(g.doors[portes.indexOf(D)] >= S.OUVRE, 'porte fermée traversée'); } av = f.x; }
    } }
  assert(essais > 300 && entrees > 50, essais + ' ' + entrees);
});
T('plateformes : on passe dessous sans s’accrocher, on s’accroche si on tient haut', () => {
  for (const [lx, ly, side, plat] of (S.charge(0), S.LEDGES.slice())) { if (!plat) continue; for (const u of [0, 1]) { let acc = false; for (let y0 = 70; y0 < 135; y0 += 8) { const g = pose(0, lx - side * 14, 0, { y: ly + y0, vy: 60, ground: false, cam: lx }); g.cam = lx; for (let i = 0; i < 25; i++) { S.step(g, (side > 0 ? S.R : S.L) | (u ? S.U : 0), 0); acc = acc || g.p[0].s === 'hang'; } } assert.equal(acc, !!u, [lx, u] + ''); } }
});
T('balancier : fatal debout, inoffensif baissé ; la masse tue dessous et bloque au sol', () => {
  S.charge(1); let p = S.PIEGES.find(q => q.x > 0); for (const bas of [0, 1]) { const g = pose(1, p.x, p.x + 260); let mort = false; for (let i = 0; i < p.per * 1.2; i++) { S.step(g, bas ? S.D : 0, 0, (t, d) => { if (t === 'kill' && d.i === 0 && d.how === 'piege') mort = true; }); g.p[1].x = p.x + 260; if (mort) break; } assert.equal(mort, !bas, 'baissé ' + bas); }
  S.charge(2); p = S.PIEGES.find(q => q.x > 0); const g = pose(2, p.x, p.x + 300); let mort = false; for (let i = 0; i < p.per + 5 && !mort; i++) S.step(g, S.D, 0, (t, d) => { if (t === 'kill' && d.i === 0 && d.pg === 'marteau') mort = true; }); assert(mort, 'masse');
});
T('pièges : prévisibles, jamais sur le point d’apparition, et symétriques', () => {
  for (let c = 0; c < S.ARENES.length; c++) { const g = S.create(false, c); for (const f of g.p) for (const p of S.PIEGES) assert(Math.abs(f.x - p.x) > 180, S.ARENES[c].id); for (const p of S.PIEGES) { const m = S.PIEGES.find(q => q.x === -p.x); assert(m); const a = S.piege(p, 77), b = S.piege(m, 77); assert(Math.abs(a.x + b.x) < 1e-6); } for (const D of S.DOORS) { assert(S.DOORS.includes(-D)); assert.equal(S.floorAt(D - 80), S.floorAt(D + 80)); } }
});
T('arènes : une copie de l’état rejoue à l’identique', () => {
  for (let c = 0; c < S.ARENES.length; c++) { const g = S.create(c % 2 === 0, c), a = [new AI(0, 'normal'), new AI(1, 'normal')], M = []; for (let i = 0; i < 1500; i++) { const m = a.map(x => x.think(g)); M.push(m); S.step(g, ...m); } const h = S.create(c % 2 === 0, c); S.create(false, (c + 1) % S.ARENES.length); let k = h; for (const m of M) { S.step(k, ...m); k = S.clone(k); } assert.equal(S.checksum(k), S.checksum(g), S.ARENES[c].id); }
});
T('parade parfaite : au dernier moment, la jauge monte davantage', () => { const J = {}; for (let k = 0; k < 40; k++) { const g = ready(130, { w: 'sabre', st: 1 }, { w: 'sabre', st: 0 }); let p; for (let i = 0; i < 45; i++) S.step(g, i ? 0 : S.A, i === k ? S.G : 0, (t, d) => { if (t === 'parade') p = d.p; }); if (p !== undefined) J[p] = g.p[1].sp; } assert(J[1] > J[0] && J[0] > 0, JSON.stringify(J)); });
T('tournoi : de 2 à 16 joueurs, un seul champion, personne n’est oublié', () => {
  for (let n = 2; n <= 16; n++) for (let k = 0; k < 30; k++) { const q = Array.from({ length: n }, (_, i) => ({ nom: 'J' + i })); let t = SO.tournoi(q, 1), c = 0, p; const vu = new Set(); while ((p = SO.prochain(t))) { vu.add(p.a).add(p.b); assert(p.a !== p.b && ++c < 40); t = JSON.parse(JSON.stringify(t)); SO.resultat(t, Math.random() < 0.5 ? 0 : 1); } assert(c === n - 1 && vu.size === n && t.champion >= 0);
    t = SO.roi(q, 1); c = 0; while ((p = SO.prochain(t))) { assert(p.a !== p.b && ++c <= n * 2 + 1); SO.resultat(t, Math.random() < 0.5 ? 0 : 1); } assert(t.v[t.champion] === 3 && new Set(t.file).size === n); }
});
S.charge(0);
T('portes : on les pousse, seul un coup les défonce, elles protègent et se referment', () => {
  let g = seuil({ x: 3120 }, { x: 3500 }), e = []; const casse = (t, d) => { if (t === 'porte') e.push(d.fort ? 'casse' : 'ouvre'); }; run(g, 5, S.R, 0, casse); assert(g.p[0].x <= 3134 && g.doors[P0] < S.OUVRE); run(g, 25, S.R, 0, casse); assert(e + '' === 'ouvre' && g.p[0].x > 3134, 'poussée, elle s’ouvre : ' + e);
  for (const inp of [S.R, S.R | S.D]) { g = seuil({ x: 2850, vx: 560, runT: 40 }, { x: 3180 }); e = []; run(g, 90, inp, 0, casse); assert(!e.includes('casse'), 'courir ou glisser ne la casse pas'); if (inp === S.R) assert(e.includes('ouvre')); }
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains', null]) for (const st of [0, 1, 2]) { g = seuil({ x: 3130, w, st }, { x: 3500 }); e = []; run(g, 1, S.R); run(g, 1, S.R | S.A); run(g, 30, 0, 0, t => e.push(t)); assert(e.includes('porte'), 'un coup l’ouvre : ' + w + st); }
  g = seuil({ x: 3100, w: 'arc', st: 1 }, { x: 3500 }); run(g, 30, S.A); run(g, 3); assert(g.doors[P0] >= S.OUVRE, 'flèche à bout portant');
  g = seuil({ x: 3080, st: 0 }, { x: 3190 }); e = []; run(g, 1, S.A); run(g, 20, 0, 0, t => e.push(t)); assert(e.includes('bonk'), 'sonné derrière');
  g = seuil({ x: 3080, st: 0 }, { x: 3190 }); run(g, 1, S.A); run(g, 20); assert(g.doors[P0] >= S.OUVRE && g.p[1].s !== 'dead', 'la porte encaisse le coup');
  g = seuil({ x: 2950, w: 'arc', st: 1 }, { x: 3300, w: null }); run(g, 1, S.A); run(g, 90); assert(g.p[1].s !== 'dead' && !g.doors[P0], 'arrête les flèches');
  g = seuil({ x: 3120 }, { x: 3200 }); g.doors[P0] = S.OUVRE; g.cam = 200; g.p[0].x = 100; g.p[1].x = 400; run(g, 2); assert.equal(g.doors[P0], 0, 'se referme hors de vue');
});
T('carte : symétrique, tableaux plats, peu de trous, arènes longues et variées', () => {
  for (let c = 0; c < S.ARENES.length; c++) { S.charge(c); const trous = S.FLOORS.filter((f, i) => i && f[0] > S.FLOORS[i - 1][1]).length, types = new Set(S.ZONES.map(z => z.n)); assert(trous <= 8, S.ARENES[c].id + trous); assert(S.GOAL > 10000 && types.size >= 9, S.ARENES[c].id + ' ' + S.GOAL + ' ' + types.size); assert(S.PIEGES.length <= 2);
    for (const z of S.ZONES) for (let x = Math.max(0, z.a); x < z.b; x += 10) { assert.equal(S.floorAt(x + 1), S.floorAt(-x - 1), z.n + x); if (['herbes', 'brume', 'salle', 'lac', 'tapis', 'cave'].includes(z.n) || S.DOORS.includes(z.b)) assert.notEqual(S.floorAt(x + 1), null, S.ARENES[c].id + z.n + x); } }
  S.charge(0);
});
T('poursuite : semé, l’ordinateur lance son arme ou s’arrête pour réapparaître devant', () => {
  for (const nv of ['facile', 'normal', 'difficile', 'maitre']) { let jets = 0, devant = 0, tues = 0, N = 200, tps = 0; for (let k = 0; k < N; k++) { const c = 4 + k % 2, g = pose(c, 100, 20, { vx: 400, runT: 30 }, { w: k % 6 ? 'sabre' : null }), x = new AI(1, nv); g.lead = 0; let i = 0, fini = 0; for (; i < 420 && !fini; i++) S.step(g, S.R | (S.contre(g, g.p[0], 1) && i % 8 === 0 ? S.A : 0), x.think(g), (t, d) => { if (t === 'throw' && d.i === 1) jets++; if (t === 'poof') { devant++; fini = 1; } if (t === 'kill') { tues++; fini = 1; } }); tps += i; assert(fini, nv + ' poursuite sans fin ' + k); }
    console.log(`    ${nv} : ${jets} lancers, ${tues} touchés, ${devant} réapparitions devant sur ${N}, en ${(tps / N / 60).toFixed(1)} s`); assert(jets > N * 0.1 && devant > N * 0.1); }
  let vus = 0, saufs = 0; for (let k = 0; k < 240; k++) { const g = pose(4 + k % 2, 100, 20, { vx: 400, runT: 30 }, { w: ['sabre', 'fleuret', 'katana', 'deuxmains'][k % 4] }), x = new AI(1, 'difficile'); g.lead = 0; let mort = 0, jet = 0; for (let i = 0; i < 240 && !mort; i++) { const l = g.swords.some(s => s.fly && s.own === 1 && Math.abs(s.x - g.p[0].x) < 150); S.step(g, S.R | (l ? (k % 4 > 1 ? S.J : S.D) : 0), x.think(g), (t, d) => { if (t === 'throw' && d.i === 1) jet = 1; if (t === 'kill' && d.i === 0 && d.how === 'jet') mort = 1; }); } vus += jet; saufs += jet && !mort; }
  console.log(`    lancer dans le dos esquivé (glissade, ou saut pour katana et deux mains) : ${saufs}/${vus}`); assert(saufs > vus * 0.65);
});
T('niveaux : face à des joueurs simulés, chaque niveau est nettement plus dur que le précédent', () => {
  const { humain, STYLES } = require('./humains.js'), part = lv => { let k = 0, d = 0; for (const st in STYLES) for (let n = 0; n < 16; n++) { const g = S.create(false, n % 8), h = humain(st), x = new AI(1, lv); for (let i = 0; i < 7200 && g.phase !== 'finale'; i++) S.step(g, h(g), x.think(g), (t, e) => { if (t === 'kill' && e.how !== 'trou') e.i ? k++ : d++; }); } return 100 * d / (k + d); };
  const p = ['facile', 'normal', 'difficile', 'maitre'].map(part); console.log('    échanges gagnés par l’ordinateur : ' + p.map(x => x.toFixed(0) + ' %').join(', ')); for (let i = 1; i < 4; i++) assert(p[i] > p[i - 1] + 3, p + ''); S.charge(0);
});
T('surfaces : la glace fait déraper, le tapis ramène vers le centre', () => {
  const file = (c, n) => { S.charge(c); const z = S.ZONES.find(q => q.n === n), x = (z.a + z.b) / 2, g = pose(c, x, x + 900, { vx: 500 }); g.cam = x + 300; const x0 = g.p[0].x; run(g, 40); return g.p[0].x - x0; };
  const sec = file(4, 'ruines'), glace = file(4, 'lac'), tapis = file(2, 'tapis'); assert(glace > sec * 2.2 && tapis < sec - 40, [sec, glace, tapis] + ''); S.charge(0);
});
T('mode manga : uniquement des katanas, du début à la fin', () => {
  let morts = 0; for (let n = 0; n < 4; n++) { const g = S.create(true), a = new AI(0, 'normal'), b = new AI(1, 'normal'); for (let i = 0; i < 18000 && g.phase !== 'finale'; i++) { S.step(g, a.think(g), b.think(g), t => { if (t === 'kill') morts++; }); for (const f of g.p) assert(!f.w || f.w === 'katana', f.w); for (const s of g.swords) assert.equal(s.w, 'katana'); } }
  assert(morts > 10); assert.equal(S.create().p[0].w, 'sabre'); assert.equal(S.create(true).p[1].w, 'katana');
});
T('arc : on peut le jeter, au sol ou en l’air ; il sonne sans tuer, se pare, et garde ses flèches', () => {
  for (const [d, air] of [[250, 0], [350, 0], [350, 1]]) { const g = ready(d, { w: 'arc', ammo: 3, ...(air ? { y: -150, vy: -50, ground: false } : {}) }, { st: 0 }), e = []; const ev = t => e.push(t); if (!air) run(g, 16, S.U, 0, ev); run(g, 1, S.U | S.A, 0, ev); assert.equal(g.p[0].s, 'throw'); let son = false; for (let i = 0; i < 70; i++) { run(g, 1, 0, 0, ev); son = son || g.p[1].s === 'stun'; } assert(son, 'sonné ' + d + air); assert(!e.includes('kill')); assert.equal(g.p[0].w, null); const s = g.swords.find(s => s.w === 'arc'); assert(s && s.rest); assert.equal(s.am, 3); g.p[0].x = s.x; g.p[0].y = 0; run(g, 14, S.D); assert.equal(g.p[0].w, 'arc'); assert.equal(g.p[0].ammo, 3); }
  const g = ready(350, { w: 'arc' }, { st: 2 }); run(g, 16, S.U); run(g, 1, S.U | S.A); for (let i = 0; i < 60; i++) { run(g, 1); assert.notEqual(g.p[1].s, 'stun'); }
  const h = ready(400, { w: 'arc', st: 2 }); run(h, 3, S.U); run(h, 1, S.U | S.A); assert.equal(h.p[0].s, 'aim', 'un appui bref sur haut continue de viser');
});
T('arc : aucune garde, le corps à corps le punit', () => { const g = ready(120, {}, { w: 'arc' }); run(g, 1, S.A); run(g, 15); assert.equal(g.p[1].s, 'dead'); });
T('épée à deux mains : parée, elle désarme quand même', () => { const g = ready(135, { w: 'deuxmains' }); run(g, 1, S.A); run(g, 30); assert.equal(g.p[1].w, null); });

for (const [a, b] of [['normal', 'normal'], ['difficile', 'facile']]) {
  let w = [0, 0], fr = 0, k = 0, no = 0; const N = 40;
  for (let n = 0; n < N; n++) {
    const g = S.create(), x = new AI(0, a), y = new AI(1, b); let i = 0;
    for (; i < 60 * 600 && g.phase !== 'finale'; i++) { S.step(g, x.think(g), y.think(g)); for (const p of g.p) assert(isFinite(p.x + p.y)); }
    fr += i; k += g.p[0].kills + g.p[1].kills; if (g.winner < 0) no++; else w[g.winner]++;
  }
  console.log(`IA ${a}/${b} : victoires ${w}, sans fin ${no}, durée moy. ${(fr / N / 60).toFixed(0)}s, éliminations/partie ${(k / N).toFixed(1)}`);
}

T('rollback : 2 joueurs, latence 50-120 ms + gigue, états identiques', () => {
  const q = [[], []]; let now = 0; const ends = [];
  const mk = i => new RB(i, m => q[1 - i].push({ t: now + 3 + Math.random() * 4.2, m: JSON.parse(JSON.stringify(m)) }));
  const r = [mk(0), mk(1)], ai = [new AI(0, 'normal'), new AI(1, 'normal')];
  for (now = 0; now < 6000; now++) for (const i of [0, 1]) {
    if (i === 1 && now < 9) continue;                          // départ décalé
    q[i] = q[i].filter(p => p.t > now || (r[i].receive(p.m), false));
    r[i].tick(ai[i].think(r[i].g)); assert(!r[i].desync, 'désync image ' + now);
  }
  assert(r[0].f > 5500 && r[0].checked > 5000);
  console.log(`    ${r[0].f} images, ${r[0].rolls} corrections, écart ${Math.abs(r[0].f - r[1].f)}`);
});
T('commentaires : chaque mort a sa phrase, courte, et jamais deux fois la même de suite', () => {
  const M = require('../js/mots.js'), tout = Object.values(M.M).flat(2); assert(tout.length > 120); for (const t of tout) assert(t.length <= 34, t);
  for (const how of ['lame', 'empale', 'trou', 'jet', 'fleche', 'finish', 'spec', 'piege', 'inconnu']) for (const cut of ['head', 'half', 'arm', 'leg', 'stab']) { let a = ''; M.neuf(); for (let i = 0; i < 30; i++) { const b = M.mort({ i: i % 2, how, cut, pg: 'lame' }); assert(b && b !== a, how); a = b; } }
  for (let n = 3; n < 12; n++) assert(M.serie(n)); for (const s of [[0, 5, 0, 0], [3, 9, 4, 0], [3, 9, 0, 3], [2, 9, 0, 0], [5, 6, 0, 0], [5, 8, 0, 0]]) { const f = M.fin('Corvin', 0, { tues: s[0], subis: s[1], chutes: s[2], pieges: s[3] }); assert(f && !f.includes('{p}')); }
});
T('Charly : plus rapide que tous les autres avec chaque arme, plus petit, et prévisible en ligne', () => {
  const va = (w, q) => { const g = ready(3000, { w, q, x: 200 }, { x: 3200 }); S.charge(g.map); const x = g.p[0].x; run(g, 32, S.R); return g.p[0].x - x; };
  for (const w of [...S.ORDER, null]) assert(va(w, 1) > va(w, 0) * 1.15, w + ' ' + va(w, 1) + ' ' + va(w, 0));
  let lent = 1e9, autre = 0; for (const w of S.ORDER) { lent = Math.min(lent, va(w, 1)); autre = Math.max(autre, va(w, 0)); } console.log(`    en 32 images : Charly au plus lent ${Math.round(lent)}, les autres au plus vite ${Math.round(autre)}`); assert(lent > autre);
  for (const w in S.COUPS) for (const st of [0, 1, 2]) { const a = S.timing({ w, st, k: 0, q: 1 }), b = S.timing({ w, st, k: 0, q: 0 }); assert(a.wu <= b.wu && a.rec < b.rec); }
  const g = S.create(); g.p[0].q = 1; assert(S.height(g.p[0]) < S.height(g.p[1])); assert.equal(S.clone(g).p[0].q, 1);
});
T('garde tenue : arrête moyen et haut, percée par le bas, la glissade et le saut', () => {
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) {
    for (const st of [0, 1, 2]) { const g = ready(130, { w, st }, { w: 'sabre', st: 1 }); run(g, 30, 0, S.G); run(g, 1, S.A, S.G); run(g, 30, 0, S.G); assert.equal(g.p[1].s === 'dead', st === 0, w + ' garde ' + st); }
    for (const kind of ['saut', 'glisse']) { const r = essai(kind, w, 1, (i, g) => { g.p[1].vb = 0; return S.G; });   // tenue depuis longtemps : plus de parade
      assert.equal(r.g.p[1].s, 'dead', kind + ' ' + w); }
  }
});
T('garde tenue : elle arrête l’épée à deux mains, mais y laisse son arme ; pas contre les autres', () => {
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) { const g = ready(130, { w, st: 1 }, { w: 'sabre', st: 1 }), e = []; run(g, 30, 0, S.G); run(g, 1, S.A, S.G); run(g, 30, 0, S.G, t => e.push(t)); assert.notEqual(g.p[1].s, 'dead', w); assert.equal(e.includes('disarm'), w === 'deuxmains', w); assert.equal(g.p[1].w, w === 'deuxmains' ? null : 'sabre', w); assert(g.p[0].w, w); }
});
T('entraînement : aucune épée ne vole pendant les leçons de garde, et la parade ne vise pas un coup bas', () => {
  for (const kat of [false, true]) for (const l of [1, 2, 4]) { const e = new E(kat, 0); e.va(l); const nom = e.lecon.nom; for (let i = 0; i < 4000 && e.lecon.nom === nom; i++) { const [a, b] = e.g.p; e.pas(l === 1 ? (a.st === b.st || e.n % 8 > 1 ? 0 : a.st < b.st ? S.U : S.D) : l === 2 ? S.G : b.s === 'attack' && b.t === 2 ? S.G : 0, (t, d) => { assert(t !== 'disarm', nom); if (l > 1 && t === 'swing' && d.i === 1) assert(b.st > 0, nom); }); } assert.notEqual(e.lecon.nom, nom); }
});
T('garde tenue : ni course, ni parade en martelant, et le coup part plus tard', () => {
  let g = ready(600); run(g, 60, S.R | S.G); assert(Math.abs(g.p[0].vx) <= S.BLOC.pas);
  const depart = tenu => { const g = ready(135, { w: 'sabre', st: 2 }, { st: 0, w: null }); run(g, 30, tenu ? S.G : 0); let n = 0; run(g, 1, S.A); while (g.p[1].s === 'free' && n++ < 60) run(g, 1); return n; }; assert(depart(1) >= depart(0) + 6, depart(1) + ' ' + depart(0));
  let par = 0; for (let k = 0; k < 24; k++) { const g = ready(130, { st: 0 }, { st: 2 }), e = []; for (let i = 0; i < 40 + k; i++) S.step(g, 0, i % 8 < 4 ? S.G : 0); for (let i = 0; i < 30; i++) S.step(g, i ? 0 : S.A, (i + k) % 8 < 4 ? S.G : 0, t => e.push(t)); if (e.includes('parade')) par++; } assert(par <= 8, 'martelée : ' + par);
});
T('coup en reculant : il touche, et on finit plus loin', () => {
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) { const g = ready(100, { w, st: 1 }, { w: null }), x = g.p[0].x; run(g, 1, S.L | S.A); run(g, 40, S.L); assert.equal(g.p[1].s, 'dead', w); assert(g.p[0].x < x - 25, w + ' ' + (g.p[0].x - x)); }
});
T('poignards : cinq lancers, puis les mains vides ; on refait sa réserve en se baissant', () => {
  const g = ready(900, { w: 'poignard', st: 2, ammo: S.DAGUES }, { w: null }); let n = 0; for (let i = 0; i < 900; i++) { g.p[1].inv = 9; S.step(g, i % 60 < 30 ? S.U : i % 60 === 30 ? S.U | S.A : 0, 0, t => { if (t === 'throw') n++; }); } assert.equal(n, 5); assert.equal(g.p[0].w, null);
  const a = g.p[0]; g.swords = [0, 1].map(k => ({ id: 90 + k, x: a.x + 10 + k * 20, y: a.y - 6, vx: 0, vy: 0, w: 'poignard', am: 1, own: 0, fly: false, rest: true, t: 60 })); run(g, 30, S.D); assert.equal(a.w, 'poignard'); assert.equal(a.ammo, 2); assert.equal(g.swords.length, 0);
  g.swords = [{ id: 99, x: a.x, y: a.y - 6, vx: 0, vy: 0, w: 'sabre', am: 0, own: 0, fly: false, rest: true, t: 60 }]; run(g, 5); run(g, 30, S.D); assert.equal(a.w, 'poignard'); assert.equal(a.ammo, 2);
});
T('attaque sautée : elle ne tue que si la lame passe sur le corps', () => {
  for (const w of melee) { let tue = 0; for (const d of [40, 80, 120, 160, 200]) for (const y0 of [-60, -120, -180, -230]) for (const vx of [0, 380]) {
    const g = ready(d, { w, y: y0, vy: 0, vx, ground: false }, { st: 0, w: null }); let m = null; for (let i = 0; i < 60 && !m; i++) S.step(g, i ? 0 : S.A, 0, (t, x) => { if (t === 'kill') m = x; }); if (!m || m.atk !== 'air') continue; tue++;
    const a = g.p[0], b = g.p[1], n0 = S.penche(a, a.t); let pres = 1e9; for (let r = 26; r <= 34 + S.WEAPONS[w].len; r++) { const x = a.x + S.sinus(n0 + 9) * a.f * r, y = a.y - S.AXE + S.sinus(n0) * r; pres = Math.min(pres, Math.hypot(Math.max(0, Math.abs(x - b.x) - 19), Math.max(0, b.y - 112 - y, y - b.y))); } assert(pres < 16, [w, d, y0, vx, pres] + '');
  } assert(tue >= 8, w + ' ' + tue); }
});
T('attaque en salto : la lame tourne et ne touche que là où elle passe', () => {
  for (const w of ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains']) {
    const R = 34 + S.WEAPONS[w].len; let tue = 0, dos = 0;
    for (const d of [90, 130, 170, 210, 250]) for (let k = 4; k < 40; k += 2) {
      const g = ready(d, { w, vx: 300 }, { w: null }); let m = null; for (let i = 0; i < 70 && !m; i++) S.step(g, i === 0 ? S.R | S.J : i === k ? S.R | S.A : S.R | S.J, 0, (t, x) => { if (t === 'kill') m = x; }); if (!m || m.atk !== 'air') continue;
      const a = g.p[0], b = g.p[1]; if (!a.vault) continue; tue++; if ((b.x - a.x) * a.vault < 0) dos++; let pres = 1e9;
      for (let n = 0; n < Math.max(1, a.fv); n++) for (let r = 26; r <= R; r++) { const x = a.x + S.sinus(a.fl - n + 9) * a.vault * r, y = a.y - S.AXE + S.sinus(a.fl - n) * r; pres = Math.min(pres, Math.hypot(Math.max(0, Math.abs(x - b.x) - 19), Math.max(0, b.y - 112 - y, y - b.y))); } assert(pres < 14, [w, d, k, pres] + '');
    }
    assert(tue >= 6, w + ' ' + tue); console.log(`    ${w} : ${tue} touches en salto, dont ${dos} par derrière`);
  }
});
const F = require('../js/film.js');
T('variantes : poignards, un seul spécial, lancers uniquement', () => {
  const partie = (v, kat, n = 5000) => { const g = S.create(kat, 0, v), ia = [new AI(0, 'normal'), new AI(1, 'normal')], h = {}, w = new Set(); let sp = [0, 0]; for (let i = 0; i < n && g.phase !== 'over'; i++) { S.step(g, ia[0].think(g), ia[1].think(g), (t, d) => { if (t === 'kill') h[d.how] = (h[d.how] || 0) + 1; if (t === 'spec') sp[d.i]++; }); for (const f of g.p) if (f.w) w.add(f.w); } return { g, h, w, sp }; };
  let r = partie(1, false); assert.deepEqual([...r.w], ['poignard']); assert.deepEqual([...partie(1, true).w], ['katana']);
  r = partie(2, false); assert(r.sp[0] <= 1 && r.sp[1] <= 1); assert.equal(S.create(false, 0, 2).p[1].sp, 100);
  for (const kat of [false, true]) { r = partie(3, kat); assert(r.h.jet > 0, JSON.stringify(r.h)); assert(!r.h.lame && !r.h.empale && !r.h.spec, JSON.stringify(r.h)); }
});
T('lancers uniquement : la garde choisit la hauteur, et une autre arme arrive', () => {
  for (const st of [0, 1, 2]) { const g = S.create(false, 0, 3); run(g, 80); Object.assign(g.p[0], { x: -150, st }); Object.assign(g.p[1], { x: 150, w: null }); g.p[1].rm = -999; let k = 0; const ev = (t, d) => { if (t === 'kill') k = d.how; }; run(g, 1, S.A, 0, ev); run(g, 40, 0, 0, ev); assert.equal(k, 'jet', 'garde ' + st); run(g, 60); assert(g.p[0].w, 'réarmé'); }
});
T('ralenti : la dernière mort du perdant est rejouée à l’identique, en local comme en ligne', () => {
  const g = S.create(false, 1), f = new F(), ia = [new AI(0, 'normal'), new AI(1, 'normal')], morts = []; for (let i = 0; i < 2500; i++) { const a = ia[0].think(g), b = ia[1].think(g); f.pas(g, a, b); S.step(g, a, b, (t, d) => { if (t === 'kill') { f.mort(f.n - 1, d.i); morts.push([f.n - 1, d.i]); } }); }
  for (const i of [0, 1]) { const m = morts.filter(x => x[1] === i).pop(); if (!m) continue; const x = f.extrait(i); assert(x && x.k === m[0], 'mort ' + i); assert(x.n <= x.k - 60 || x.n === 0); let vu = 0; for (let n = x.n; n < x.fin; n++) S.step(x.g, x.a[n] | 0, x.b[n] | 0, (t, d) => { if (t === 'kill' && d.i === i && n === x.k) vu = 1; }); assert(vu); }
});
T('entraînement : chaque leçon se réussit, et rater ne bloque rien', () => {
  const { L: G, R: D, U: H, D: B, A, J } = S; for (const kat of [false, true]) {
    const e = new E(kat, 0); let n = 0; const vers = (f, z, i) => f.st === z || i % 8 > 1 ? 0 : f.st < z ? H : B;
    const joue = [(a, b, i) => b.st === [1, 2, 0][e.k % 3] && i > 40 ? a.st === b.st ? vers(a, b.st === 1 ? 2 : 1, i) : b.x - a.x > 132 ? (i % 6 < 2 ? D : 0) : i % 20 === 0 ? A : 0 : 0, (a, b, i) => vers(a, b.st, i), () => S.G, (a, b, i) => a.st ? vers(a, 0, i) : b.x - a.x > 132 ? (i % 6 < 2 ? D : 0) : i % 20 === 0 ? A : 0, (a, b) => b.s === 'attack' && b.t === 2 ? S.G : 0, () => 0, (a, b, i) => a.raised ? i % 10 ? H : H | A : H, (a, b, i) => i === 30 ? A | J : 0];
    for (let l = 0; l < joue.length; l++) { let i = 0; while (e.l === l && i++ < 4000) { const [a, b] = e.g.p; e.pas(joue[l](a, b, e.n), () => {}); } assert.equal(e.l, l + 1, 'leçon ' + (l + 1) + (kat ? ' katana' : '')); n += i; }
    for (let i = 0; i < 600; i++) e.pas(i % 30 ? D : D | A, () => {}); assert.equal(e.l, 8);
  }
});
