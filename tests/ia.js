// node tests/ia.js [parties] [dossier js] : chutes et temps de réaction de l'IA
const D = process.argv[3] || '../js', S = require(D + '/sim.js'), AI = require(D + '/ai.js'), N = +process.argv[2] || 30;
for (const lv of ['facile', 'normal', 'difficile', 'maitre']) {
  let k = 0, trou = 0, fr = 0; const how = {}, pick = [], par = [];
  for (let n = 0; n < N; n++) {
    const g = S.create(!!process.env.KATANA, +process.env.CARTE || 0), a = [new AI(0, lv), new AI(1, lv)], last = ['', ''], near = [0, 0], att = [0, 0];
    for (let i = 0; i < 18000 && g.phase !== 'finale'; i++) {
      const inp = a.map(x => x.think(g));
      for (const f of g.p) { const o = g.p[1 - f.i];
        if (f.ground) last[f.i] = inp[f.i] & S.J && f.s === 'free' ? 'saut' : f.s; else if (['air', 'dive', 'stun', 'throw'].includes(f.s)) last[f.i] = f.s + ' (en l’air)';
        near[f.i] = !f.w && f.s === 'free' && g.swords.some(s => s.rest && s.w !== 'fleche' && Math.abs(s.x - f.x) < 34 && Math.abs(s.y - f.y) < 70) ? near[f.i] + 1 : 0;
        att[f.i] = o.s === 'attack' && Math.abs(o.x - f.x) < 260 ? o.t : 0; }
      const nr = near.slice(), at = att.slice();
      S.step(g, ...inp, (t, d) => { if (t === 'kill') { k++; if (d.how === 'trou') { trou++; how[last[d.i]] = (how[last[d.i]] || 0) + 1; } } if (t === 'pick') pick.push(nr[d.i]); if (t === 'guard' && at[d.i]) par.push(at[d.i]); });
      fr++;
    }
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log(`${lv} : ${(100 * trou / k).toFixed(0)} % de chutes (${(trou / N).toFixed(1)}/partie), ${(k / N).toFixed(0)} morts/partie, ${(fr / N / 60).toFixed(0)} s ; ramassage médian ${med(pick)} images, parade ${med(par)} images après le départ du coup`);
  console.log('   ', JSON.stringify(Object.fromEntries(Object.entries(how).sort((a, b) => b[1] - a[1]).slice(0, 8))));
}
