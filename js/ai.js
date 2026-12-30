/* L'ordinateur joue avec les mêmes entrées qu'un humain : il renvoie un masque de touches. */
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./sim.js') : root.Sim;
  // lag : retard de perception en images (60/s) ; parry/aggr/wild : probabilités ; pick : hésitation avant de ramasser
  // arme : images d'immobilité qui annoncent son coup ; souffle : pause après un coup ; punit : frappe après un coup dans le vide
  // lit : devine la ligne d'après les habitudes de l'adversaire ; feinte : change de ligne juste avant de frapper ; ruse : coups spéciaux, lancers, bonds
  // para : parades au bon moment ; port : justesse de la distance de frappe ; gliss : course enchaînée en glissade ; mash : appuis par seconde quand les lames se bloquent
  const LEVELS = {
    facile:    { lag: 28, pal: 0, parry: 0.08, aggr: 0.016, wild: 0.001, pick: 48, arme: 24, souffle: 55, punit: 0, lit: 0, feinte: 0, ruse: 0.15, para: 0.2, port: 0, gliss: 0, mash: 4 },
    normal:    { lag: 20, pal: 0.35, parry: 0.45, aggr: 0.050, wild: 0.006, pick: 24, arme: 7, souffle: 14, punit: 0.03, lit: 0.1, feinte: 0, ruse: 0.7, para: 0.5, port: 6, gliss: 0.01, mash: 5.5 },
    difficile: { lag: 14, pal: 0.5, parry: 0.9, aggr: 0.130, wild: 0.006, pick: 13, arme: 0, souffle: 0, punit: 0.2, lit: 0.5, feinte: 0.25, ruse: 1, para: 0.75, port: 14, gliss: 0.05, mash: 7 },
    maitre:    { lag: 12, pal: 0.6, parry: 1, aggr: 0.280, wild: 0.002, pick: 9, arme: 0, souffle: 0, punit: 0.5, lit: 0.9, feinte: 0.4, ruse: 1, para: 0.95, port: 34, gliss: 0.25, mash: 8.2 }
  };
  for (const k in LEVELS) LEVELS[k].react = Math.round(LEVELS[k].lag * 0.7);   // rythme des décisions
  // Où mène un saut ou une chute ? Même physique que le jeu. Vrai si l'on retombe sur du solide ou contre un rebord.
  function lands(x, y, vx, vy, d, o = {}) {
    for (let n = 0; n < 110; n++) {
      if (!o.fixe) { const t = d * Math.max(330, Math.abs(vx)); vx = vx < t ? Math.min(t, vx + 26) : Math.max(t, vx - 26); }
      vy = Math.min(1500, vy + 2600 / 60); if (o.pique && n > o.pique) vy = Math.max(vy, 420);
      let nx = x + vx / 60; const w = S.floorAt(nx + (vx > 0 ? 14 : -14)); if (w !== null && y > w + 14) { nx = x; vx = 0; }
      const ny = y + vy / 60, f = S.floorAt(nx); x = nx;
      if (vy >= 0) { if (f !== null && ny >= f && y <= f + 14) return !o.fixe || [0.05, 0.1, 0.14].every(q => { const h = S.floorAt(x + vx * q); return h !== null && h <= f + 60; }); for (const p of S.PLATS) if (x > p[0] && x < p[1] && y <= p[2] + 1 && ny >= p[2]) return true; }
      y = ny; if (!o.fixe && vy > -260) for (const [lx, ly, side, plat] of S.LEDGES) { if (plat) continue; const h = y - ly, q = (lx - x) * side; if (h > 70 && h < 130 && q > -4 && q < 26 && d !== -side) return true; }
      if (y > 330) return false;
    }
    return false;
  }
  class AI {
    constructor(i, level) { this.i = i; this.c = LEVELS[level] || LEVELS.normal; this.wait = 0; this.tap = 0; this.want = 1; this.seen = 0; this.jump = 0; this.thr = 0; this.rest = 0; this.slide = 0; this.err = 0; this.pk = 0; this.semer = 0; this.pre = 0; this.fe = 0; this.mem = [0, 0, 0]; }
    think(g) { S.charge(g.map); return this.safe(g.p[this.i], this.decide(g), g); }
    // Dernier regard avant d'appuyer : ne pas se jeter dans le vide
    safe(f, m, g) {
      const L = S.L, R = S.R, J = S.J, A = S.A, dir = x => x & R ? 1 : x & L ? -1 : 0, put = (x, d) => (x & ~(L | R)) | (d > 0 ? R : d < 0 ? L : 0), d = dir(m), solid = (x, y) => { const h = S.floorAt(x); return h !== null || S.PLATS.some(p => p[2] >= y - 2 && x > p[0] && x < p[1]); };
      if (f.s === 'slide' && this.vig && f.t > 12 && S.PIEGES.some(p => p.t === 'lame' && Math.abs(p.x - f.x) < 230)) return m & ~(J | A) | S.D;
      if (f.s !== 'free') { if (f.s === 'hang') m &= ~S.D; return m; }
      if (!f.ground) {
        if (m & A) { const w = f.w && f.w !== 'arc' && !(m & S.U) && S.AIR[f.w], vx = w ? f.f * Math.max(w.vx, f.vx * f.f) : m & S.U ? f.vx : f.f * 600; if (!lands(f.x, f.y, vx, w && f.vy < 0 ? f.vy * 0.45 : m & S.U ? f.vy : w ? f.vy : 720, 0, { fixe: true, pique: w ? w.wu : 0 })) m &= ~A; }
        for (const q of [d, f.vx > 0 ? 1 : -1, f.vx > 0 ? -1 : 1, 0]) if (lands(f.x, f.y, f.vx, f.vy, q)) return put(m & ~S.D, q);
        return m & ~S.D;                                         // rien d'atteignable : tant pis
      }
      if (S.PIEGES.length && f.ground) {                         // pièges : se baisser sous la lame, attendre que la masse soit tombée
        const v = Math.abs(f.vx), p = S.PIEGES.reduce((a, b) => Math.abs(a.x - f.x) < Math.abs(b.x - f.x) ? a : b);
        if (Math.abs(p.x - f.x) > 420) this.vig = Math.random() < 0.68 + this.c.parry * 0.34;                 // vigilant, ou distrait, à chaque passage
        else if (this.vig) {
          if (p.t === 'lame') { if (Math.abs(p.x - f.x) < 330 && !(d && (S.floorAt(f.x + d * 60) === null || S.floorAt(f.x + d * 110) === null))) m &= ~J; if ([2, 8, 14, 20].some(n => S.danger(g, f.x + f.vx * n / 60, n, 34))) return (m & ~(J | A | S.U) | S.D) & (v > 200 ? ~0 : ~(L | R)); }
          else {
            const k = f.x >= p.x ? 1 : -1, ici = Math.abs(f.x - p.x) < 100, q = S.piege(p, g.tk), bientot = q.k > -48 && q.k < 8;
            if (ici && bientot) return put(m & ~(J | A | S.D), solid(f.x + k * 120, f.y) ? k : -k);
            if (!ici && d === -k && Math.abs(f.x - p.x) < 150 + v * 0.2 && q.k > -75 && q.k < 8) return put(m & ~(J | A | S.D), v > 200 ? k : 0);
          }
        }
      }
      const hop = q => lands(f.x, f.y, q && (this.vault > 0 || f.dos) ? q * Math.max(410, Math.abs(f.vx)) : f.vx, -960, q);
      if (m & J && !hop(d)) m &= ~J;
      if (m & J) return m;
      const v = Math.abs(f.vx), sens = d || Math.sign(f.vx), brake = 20 + v * v / 6000;
      if (m & A && !(f.w && d === -f.f)) { const r = f.w && f.w !== 'arc' ? S.timing({ ...f, el: S.elan(f), k: d === f.f ? 1 : 0 }) : null, far = r ? 30 + r.step * (r.act + 5) / 60 : f.w ? 0 : 70; if (far && !solid(f.x + f.f * far, f.y)) m &= ~A; }
      if (m & A && f.w && f.w !== 'arc' && d === -f.f && !solid(f.x - f.f * 110, f.y)) m &= ~(L | R);   // pas de coup en reculant au bord du vide
      if (m & S.D && v > 380) for (let q = 40; q < 270; q += 30) if (!solid(f.x + sens * q, f.y)) { m &= ~S.D; break; }
      if (d && !solid(f.x + d * brake, f.y)) {                   // bord : sauter si l'autre rive est atteignable, sinon s'arrêter
        if (d === S.dirOf(this.i) || this.cross === d) { if (hop(d)) return f.prev & J ? put(m, d) & ~J : m | J; }
        m = put(m, v > 120 && d * f.vx > 0 ? -d : 0);
      }
      return m;
    }
    decide(g) {
      const f = g.p[this.i], c = this.c, rnd = Math.random; let m = 0;
      // L'adversaire est vu avec un temps de retard ; seule sa trajectoire est anticipée
      const H = this.vu = this.vu || [], now = g.p[1 - this.i]; if (H.length && H[H.length - 1].fr > g.frame) H.length = 0;
      H.push({ ...now, fr: g.frame }); if (H.length > c.lag + 1) H.shift();
      const o = { ...H[0] }, late = H.length - 1; o.x += Math.max(-110, Math.min(110, o.vx * late / 60)); if (o.s === 'spec') o.t += late + this.err;   // un élan connu se prévoit, à peu près
      else this.err = (rnd() * 9 | 0) - 4;
      if (S.cache(o.x)) {                                        // herbes, brume, pénombre : elle devine la garde plus qu'elle ne la voit
        if (!(--this.gt > 0)) { this.gt = 25 + rnd() * 40 | 0; this.gs = rnd() < 0.4 ? -1 : rnd() * 3 | 0; } if (this.gs >= 0) o.st = this.gs; } else this.gt = 0;
      this.cross = 0;
      if (g.phase !== 'fight' || f.s === 'dead') return 0;
      if (f.s === 'lutte') {                                     // lames bloquées : il martèle à une cadence humaine, propre à son niveau
        if (f.t < 2 || !this.cad) { this.cad = c.mash * (0.85 + rnd() * 0.3) / 60; this.mt = -0.6; } this.mt += this.cad * (0.6 + rnd() * 0.8); if (this.mt >= 1 && !(f.prev & S.A)) { this.mt--; return S.A; } return 0;
      }
      if (f.s === 'hang') return f.t > c.lag ? S.U : 0;
      const dir = S.dirOf(this.i), d = o.x - f.x, ad = Math.abs(d), to = d >= 0 ? 1 : -1;
      const alive = o.s !== 'dead' && Math.abs(o.y - f.y) < 170 && S.cloison(g, f.x, o.x) < 0, lead = g.lead === this.i;
      let go = 0;
      if (this.rest > 0) this.rest--;
      if (o.s === 'attack' && this.os !== 'attack') { this.mem = this.mem.map(q => q * 0.8); this.mem[o.st]++; } this.os = o.s;   // ses habitudes
      const devine = () => rnd() < c.lit && Math.max(...this.mem) > 0.7 ? this.mem.indexOf(Math.max(...this.mem)) : rnd() < c.parry * 0.55 ? o.st : rnd() * 3 | 0;
      if (this.pre > 0) {                                        // coup annoncé : il s'immobilise, puis frappe
        if (f.s !== 'free' || !f.ground) this.pre = 0; else if (--this.pre) return 0; else { this.rest = c.react + 6 + c.souffle; return S.A; }
      }
      if (this.fe > 0) {                                         // feinte : la garde change, le coup part
        if (f.s !== 'free' || !f.ground || !f.w) this.fe = 0; else if (--this.fe === 6) return f.st > 1 || f.st && rnd() < 0.5 ? S.D : S.U; else if (this.fe) return 0; else { this.rest = c.react + 6; return ad < S.lungeReach(f) + 16 ? S.A : 0; }
      }

      // Le meneur est passé et file vers son but : lui lancer l'arme dans le dos, sinon s'arrêter pour réapparaître devant lui
      const sens = S.dirOf(1 - this.i), fuit = g.lead === 1 - this.i && o.s !== 'dead' && d * sens > 70 && o.vx * sens > 180;
      if (!fuit) { this.semer = 0; this.lache = 0; }
      else {
        if (++this.semer === 1) { this.jet = f.w && rnd() < 0.42 + c.parry * 0.3 ? 1 : 0; this.elan = c.react + rnd() * 26 | 0; }
        const av = sens > 0 ? S.R : S.L;
        if (this.jet && f.w && f.s === 'free' && f.ground && ad < 620 && S.cloison(g, f.x, o.x) < 0) {   // en courant : garde haute, puis lancer
          if (this.semer < this.elan) return av; if (f.st < 2) return av | (this.semer % 4 < 2 ? S.U : 0);
          if (f.raised && f.f === sens) { this.jet = 0; return av | S.U | S.A; } return av | S.U;
        }
        if (f.s === 'free' && f.ground && (this.semer > this.elan || this.lache)) { this.lache = 1; this.thr = this.vault = 0; return 0; }
      }
      if (o.dos > 0 && alive && f.s === 'free' && f.w && ad > 60 && rnd() < c.parry * 0.14) return f.w === 'arc' ? S.A : S.U | (f.prev & S.A ? 0 : S.A);   // il montre son dos
      // Coup spécial : le lancer de loin ; le parer ou le sauter quand il arrive
      if (f.sp >= 100 && S.SPEC[f.w] && f.s === 'free' && f.ground && alive && o.s !== 'down' && o.s !== 'doom' && Math.abs(o.y - f.y) < 40 && ad > (f.w === 'fleuret' || f.w === 'sabre' ? 130 : 190) && ad < (f.w === 'fleuret' || f.w === 'sabre' ? 330 : 480) && !(f.prev & (S.A | S.J)) && rnd() < c.aggr * c.ruse) return S.A | S.J;
      const wave = g.waves.find(w => !w.hit && w.own !== this.i && (f.x - w.x) * w.d > 0 && Math.abs(f.x - w.x) < 190 && w.t > c.lag * 0.6);
      if (o.s !== 'spec') this.sv = 0; else if (!this.sv && (this.sv = 1)) this.dodge = rnd() < c.parry ? (rnd() < 0.5 && f.w && f.w !== 'arc' ? 1 : 2) : 0;
      if (this.dodge && f.s === 'free' && o.s === 'spec' && o.w === 'katana' && o.kv === 2) {   // lune fendue : courir dessous, ou parer la descente
        const q = o.t - S.KATA[2].wu; if (this.dodge === 2 && q > 2 && q < 40) return to > 0 ? S.R : S.L; if (this.dodge === 1 && q >= 26 && q < 42 && ad < 190) { this.dodge = 0; this.gd = 6; return S.G; } }
      if (this.dodge && f.s === 'free' && (wave ? Math.abs(f.x - wave.x) < 150 : o.s === 'spec' && (o.w === 'katana' && o.kv === 1 && o.t >= S.SPEC.katana.wu - 3 && o.t < S.SPEC.katana.wu + 6 || o.w === 'fleuret' && o.t >= S.SPEC.fleuret.wu - 3 && ad < 190 || o.w === 'sabre' && o.t >= S.SPEC.sabre.wu - 3 && ad < 150 || o.w === 'poignard' && o.t >= S.SPEC.poignard.wu + 9 && ad < 90))) { const k = this.dodge; this.dodge = 0; if (k === 1) this.gd = 6; return k === 1 ? S.G : S.J; }
      const rain = g.rains.find(r => r.own !== this.i && Math.abs(f.x - r.x) < 190);   // sortir de l'ombre
      if (rain && rain.t === c.lag) this.out = rnd() < c.parry + 0.15;
      if (rain && this.out && rain.t > c.lag && f.s === 'free') { let k = f.x >= rain.x ? 1 : -1; if (S.floorAt(f.x + k * 70) === null) k = -k; return k > 0 ? S.R : S.L; }
      if (this.gd > 0) { this.gd--; if (f.w && f.w !== 'arc' && f.ground && !f.dos && !f.rip && (f.s === 'free' || f.s === 'bloc')) return S.G; }   // tenir la garde
      if (this.vault > 0) { this.vault--; if (f.ground && this.vault < 30) this.vault = 0; else return (this.vdir > 0 ? S.R : S.L) | S.J; }
      if (this.flee > 0 && f.dos) return (f.f > 0 ? S.R : S.L) | (rnd() < 0.03 ? S.J : 0);
      if (f.s === 'slide' && f.w && f.w !== 'arc' && ad < 190 && rnd() < 0.3) return S.A;   // la glissade devient fauchage
      if (this.thr > 0) {                  // lancer : garde haute, maintien, attaque
        this.thr--; if (f.st < 2) return this.thr % 4 < 2 ? S.U : 0;
        return this.thr === 1 ? S.U | S.A : S.U;
      }
      if (f.w === 'arc' && alive && f.s === 'free' && f.ground && ad < 150 && rnd() < c.aggr * 0.5) this.thr = 24;
      const arm = !f.w && g.swords.filter(s => s.rest && s.t > c.lag * 2 && s.w !== 'fleche' && Math.abs(s.x - f.x) < 420 && Math.abs(s.y - f.y) < 65).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0];
      if (f.w) this.pk = 0;
      if (arm && Math.abs(arm.x - f.x) < 22 && f.ground && f.s === 'free' && Math.abs(f.vx) < 200) {   // s'arrêter, repérer l'arme, puis se baisser
        if (!this.pk) this.pk = c.pick * (0.6 + rnd() * 0.9) | 0; if (this.pk > 1) { this.pk--; return 0; } return S.D; }
      if (arm && (ad > 90 || o.s === 'dead')) go = Math.abs(arm.x - f.x) < 14 ? 0 : arm.x > f.x ? 1 : -1;
      else if (!alive || ad > 380) go = lead ? dir : to;
      else if (f.w === 'arc' && (ad > 40 || f.s === 'aim')) {   // archer : garder ses distances, viser à côté de la garde
        go = ad < 250 ? -to : ad > 560 ? to : 0; if (go === -to && S.floorAt(f.x + go * 70) === null) go = 0;
        if (f.s === 'aim') { if (--this.hold > 0) m |= S.A; }
        else if (!this.rest) { m |= S.A; this.hold = ad < 170 ? 18 : 20 + rnd() * 22 | 0; this.rest = c.react + 14; }
        if (--this.wait <= 0) { this.wait = c.react + rnd() * 20 | 0; this.want = rnd() < c.parry ? (o.crouch ? 0 : (o.st + 1 + (rnd() * 2 | 0)) % 3) : rnd() * 3 | 0; }
      }
      else if (o.s === 'down') { go = ad > 60 ? to : 0; if (ad < 110 && f.s === 'free' && !this.rest) { m |= S.A; this.rest = 8; } }
      else {
        const reach = S.lungeReach(f), threat = S.lungeReach(o);
        const keep = Math.max(reach - 6, threat * 0.9);
        go = ad > keep + 14 ? to : ad < keep - 30 ? -to : 0;
        if (rnd() < c.aggr) this.push = 14;
        if (f.ground && f.s === 'free' && ad > 200 && ad < 330 && Math.abs(f.vx) > 400 && rnd() < c.gliss) this.slide = 3;
        if (S.guarding(f) && S.guarding(o) && ad < threat + 6 && !this.rest && rnd() < 0.008) this.par = 1;   // parade d'anticipation
        if (this.push > 0) { this.push--; go = to; }
        if (f.rip > 0 && f.rip < 32 - c.lag * 0.55 && ad < reach + 10) return S.A;                            // riposte
        if (this.par > 0 && --this.par === 0 && f.w && f.s === 'free') { this.rest = 10; this.gd = 7; return S.G; }
        // Lire l'attaque adverse, après un temps de réaction
        if ((o.s === 'attack' && o.w) || o.s === 'aim') { if (++this.seen === 1 && rnd() < c.parry) { if (o.s === 'attack' && f.w && f.w !== 'arc' && rnd() < 0.2) this.gd = 14 + rnd() * 18 | 0; else if (o.s === 'attack' && ad < threat + 40 && rnd() < c.para) this.par = 1 + (rnd() * 3 | 0); else this.want = o.st; } } else this.seen = 0;
        // Coup sauté : garde haute. Glissade : garde basse. Sinon parade.
        const z = ad < 300 && (o.s === 'air' || o.s === 'dive' || !o.ground && o.vx * d < 0) ? 2 : ad < 300 && (o.s === 'slide' || o.s === 'slash') ? 0 : -1;
        if (z < 0) this.sz = 0; else if ((this.sz = (this.sz || 0) + 1) === 1 && rnd() < c.parry) { this.want = z; this.wait = 24; this.tap = 0; if (rnd() < 0.2) this.par = 2; }
        if (--this.wait <= 0) {
          this.wait = c.react + rnd() * 26 | 0;
          this.careful = rnd() < 0.62 + c.parry * 0.42;
          this.want = devine();
          if (o.s === 'bloc' && o.t > c.lag) { if (rnd() < 0.25 + c.parry * 0.7) this.want = 0; else if (rnd() < 0.4 && ad > 90) this.jump = 14; }   // il tient sa garde : passer dessous ou dessus
        }
        // Tenir la pointe : il fonce droit dessus, on garde la lame tendue sur une autre ligne. À lui de prendre la même garde, de sauter ou de s'arrêter
        const fonce = o.s === 'free' && o.ground && !o.crouch && (o.vx * d < -90 || o.imp > 0) && ad < 340;
        if (!fonce) { this.pal = 0; this.pv = 0; } else if (!this.pv && S.guarding(f) && ad > S.idleReach(f)) { this.pv = 1; if (rnd() < c.pal) { this.pal = 60; if (f.st === o.st) this.want = f.st === 1 ? (rnd() < 0.5 ? 0 : 2) : 1; else this.want = f.st; } }
        if (this.pal > 0 && S.guarding(f)) { this.pal--; if (this.tap > 0) this.tap--; else if (f.st !== this.want) { this.tap = 5; return f.st < this.want ? S.U : S.D; } return 0; }
        const open = o.s === 'bloc' && o.t > c.lag && c.parry > 0.2 ? f.st === 0 : !S.guarding(o) || Math.abs(S.bladeY(f) - S.bladeY(o)) > 17;
        if (f.s === 'free' && f.ground && f.w && f.w !== 'arc' && o.s === 'attack' && o.w && o.w !== 'arc' && ad < reach + 8 && o.t > S.timing(o).wu + S.timing(o).act - late && rnd() < c.punit) { this.rest = c.react; return S.A; }   // il a frappé dans le vide
        if (f.s === 'free' && f.ground && f.w && f.w !== 'arc' && !this.rest && ad < reach + 4 && !open && rnd() < c.feinte * 0.12) { this.fe = 8; return 0; }
        if (f.s === 'free' && f.ground && !this.rest && ad < reach + c.port && open && rnd() < c.aggr * 3) {
          if (c.arme) { this.pre = c.arme; return 0; } m |= S.A; if (ad < reach - 8) go = ad < reach - 45 && rnd() < 0.35 ? -to : 0; this.rest = c.react + 6; }
        if (!f.ground && f.vy > -200 && ad < 230 && ad > 60 && rnd() < 0.16) m |= S.A;
        if (!f.ground && f.w && f.w !== 'arc' && Math.abs(f.vy) < 260 && ad > 290 && ad < 480 && rnd() < 0.03 * c.ruse) m |= S.A | S.U;
        if (f.ground && ad > 130 && rnd() < c.wild) this.jump = 14;
        if (f.ground && f.s === 'free' && ad > 110 && ad < 200 && to === dir && S.floorAt(f.x + to * 290) !== null && rnd() < 0.006 * c.ruse) { this.vault = 34; this.vdir = to; this.flee = 1; }
        if (f.w && f.w !== 'arc' && ad > 230 && rnd() < c.wild * (f.w === 'poignard' && f.ammo > 1 ? 7 : 1.4)) this.thr = 24;
        if (Math.abs(f.vx) > 420 && ad < 230 && f.y === o.y && rnd() < 0.05 * c.ruse) this.slide = 3;
      }
      // Ne pas s'embrocher : si la lame d'en face barre la route, prendre sa ligne avant d'avancer
      if (go === to && alive && S.guarding(o) && o.f === -to && this.careful !== false && ad < S.idleReach(o) + (S.court(f) ? 130 : 70) && !(m & S.A) && (S.court(f) || Math.abs(S.bladeY(o) - S.bladeY(f)) > 16)) { go = ad < S.idleReach(o) + 22 ? -to : 0; if (f.w) this.want = o.st; }
      if (this.slide > 0) { this.slide--; m |= S.D; }
      // Porte fermée : se tourner vers elle et frapper
      if (go && f.ground && f.w === 'arc' && S.contre(g, f, go) && (f.s === 'aim' || f.s === 'free')) return (go > 0 ? S.R : S.L) | (f.s === 'free' && f.prev & S.A || f.t > 26 && f.s === 'aim' ? 0 : S.A);
      if (go && f.ground && f.s === 'free' && S.contre(g, f, go)) return (go > 0 ? S.R : S.L) | (f.f !== go || f.prev & S.A || rnd() < 0.7 ? 0 : S.A);
      // Navigation : trous et marches
      if (go && (!alive || ad > 200)) this.cross = go;
      if (go && f.ground) {
        const here = f.y;
        const ahead = S.floorAt(f.x + go * (30 + Math.abs(f.vx) * 0.09)), wall = S.floorAt(f.x + go * 60);
        if (ahead === null || wall !== null && wall < here - 14) this.jump = 26;
        if (alive && ad < 380 && ahead === null && go !== dir && go !== to) { go = 0; this.jump = 0; }  // ne pas reculer dans un trou
      }
      if (!f.ground && S.floorAt(f.x) === null) go = go || (f.vx > 0 ? 1 : -1);
      if (this.jump > 0) { if (this.jump < 26 || !(f.prev & S.J)) m |= S.J; this.jump--; }
      // Garde
      if ((f.s === 'free' || f.s === 'aim') && f.ground && f.w && !this.slide) {
        if (this.tap > 0) this.tap--;
        else if (f.st !== this.want) { m |= f.st < this.want ? S.U : S.D; this.tap = 5; }
      }
      if (go > 0) m |= S.R; if (go < 0) m |= S.L;
      return m;
    }
  }
  AI.LEVELS = LEVELS;
  if (typeof module !== 'undefined') module.exports = AI; else root.AI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
