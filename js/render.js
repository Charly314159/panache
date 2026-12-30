/* Mise en scène : caméra, plumes, chapeaux perdus, bulles, oies et grande Oie finale. */
(function () {
  'use strict';
  const { el, rnd } = World, { SKIN, weapon, hat, INK } = Art;
  const BLOOD = ['#c4121f', '#a00d19', '#e0202c'];
  const pu0 = (r, i) => r.pup[i];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KATA = ['Marée d’encre', 'Nuit tranchée', 'Lune fendue'];
  class Renderer {
    constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.hote = document.getElementById('fond'); this.reset(); this.size(); addEventListener('resize', () => this.size()); }
    size() { const r = this.cv.getBoundingClientRect(); this.k = Math.min(2, Math.max(0.5, r.width * (devicePixelRatio || 1) / 1280)) * (this.q || 1); this.cv.width = Math.round(1280 * this.k); this.cv.height = Math.round(720 * this.k); }
    reset() { Mots.neuf(); this.pup = [new Puppet(0), new Puppet(1)]; this.fe = []; this.hats = []; this.txt = []; this.sp = []; this.shake = 0; this.vy = 0; this.t = this.t || 0; this.win = null; this.trail = [[], []]; this.serie = [0, 0]; this.record = [0, 0]; this.sang = 0; this.mene = -1; this.cri = null;
      this.flash = 0; this.casse = []; this.bois = []; World.fauche = {}; this.moons = []; this.cuts = []; this.dec = []; this.gibs = []; this.bodies = []; this.broches = []; this.jets = []; this.zoom = 1;
      this.geese = []; for (let i = 0; i < 34 && Sim.GOAL; i++) { const x = -Sim.GOAL + i * Sim.GOAL / 17 + rnd(i) * 200, y = Sim.floorAt(x); if (y !== null) this.geese.push({ x, y, f: i % 2 ? 1 : -1, vx: 0, vy: 0, fly: 0 }); } }
    // Gouttes de sang : elles tachent le sol là où elles tombent
    blood(x, y, n, dir, pow = 1, up = 1) { for (let i = 0; i < n; i++) { const a = (Math.random() - 0.5) * 1.5, v = (120 + Math.random() * 620) * pow; this.fe.push({ x, y, vx: dir ? Math.cos(a) * v * dir : (Math.random() - 0.5) * v, vy: Math.sin(a) * v - 210 * up * Math.random(), s: 1.2 + Math.random() * Math.random() * 6.5, col: BLOOD[i % 3] }); } if (this.fe.length > 500) this.fe.splice(0, this.fe.length - 500); }
    stain(x, y, r) { this.dec.push({ x, y, r, d: Math.random() < 0.35 ? r * (1 + Math.random() * 3) : 0, col: BLOOD[Math.random() * 2 | 0] }); if (this.dec.length > 600) this.dec.shift(); }
    say(x, y, s, big) { this.txt.push({ x, y, s, t: 0, big }); }
    event(n, d, g) {
      const p = d.i === undefined ? null : g.p[d.i];
      if (n === 'kill') {
        const pu = this.pup[d.i]; this.shake = 14;
        if (d.how === 'trou') this.say(d.x, Math.min(d.y, -40) - 60, Mots.mort(d));
        if (d.how !== 'trou') {
          pu.cut = d.cut; pu.arrow = d.kw === 'arc'; pu.pal = d.how === 'empale'; pu.lie = d.how === 'finish'; pu.back = d.dos; pu.stuck = d.jw && !Sim.THROW[d.jw].tranche ? d.jw : null; this.star(d.x, d.y, 1.3); this.blood(d.x, d.y - (d.cut === 'head' ? 40 : 0), d.cut === 'stab' ? 46 : 85, d.dir, d.cut === 'stab' ? 0.9 : 1.15);
          this.jets.push({ i: d.i, t: 0, l: d.cut === 'stab' ? 0.7 : 1.3, dir: d.dir }); this.pup[1 - d.i].gore = 1;
          if (d.cut !== 'stab') this.gibs.push({ k: d.cut, i: d.i, x: d.x, y: d.y + ({ head: -44, half: 18, arm: -20, leg: 34 })[d.cut], vx: d.cut === 'half' ? 0 : d.dir * (90 + Math.random() * 190), vy: d.cut === 'half' ? 0 : -430 - Math.random() * 160, r: 0, vr: d.cut === 'half' ? 0 : d.dir * (5 + Math.random() * 7), f: p.f, t: 0 });
          if (d.how === 'finish' && d.cut !== 'stab') { const G = this.gibs[this.gibs.length - 1], by = g.p[1 - d.i], f = by.f; if (d.cut === 'half') Object.assign(G, { lie: true, x: d.x - f * 40, vx: 0 }); else if (d.kw === 'mains') Object.assign(G, { x: by.x + f * 40, y: by.y - 125, vx: f * 60, vy: -520, vr: 7 }); else Object.assign(G, { x: d.x + f * 60, y: d.y + 44, vx: f * 260, vy: -420 }); }
          if (this.gibs.length > 14) this.gibs.shift(); this.say(d.x, d.y - 115, Mots.mort(d));
        }
      }
      if (n === 'disarm') this.say(d.x, d.y - 60, 'Désarmé !');
      if (n === 'clang' || n === 'disarm') { this.star(d.x, d.y, n === 'clang' ? 0.8 : 1.1); this.shake = Math.max(this.shake, 5); }
      if (n === 'spec') { this.banner = { i: d.i, t: 0, s: ({ katana: KATA[d.kv], deuxmains: 'Séisme', fleuret: 'Mille piqûres', arc: 'Averse noire', sabre: 'Moulinet rouge', poignard: 'Dans ton ombre' })[d.w] }; }
      if (n === 'estoc') this.shake = Math.max(this.shake, 4);
      if (n === 'fumee') for (let k = 0; k < 26; k++) this.sp.push({ k: 'f', x: d.x + (Math.random() - 0.5) * 46, y: d.y - Math.random() * 110, vx: (Math.random() - 0.5) * 130, vy: -20 - Math.random() * 60, t: 0, l: 0.45 + Math.random() * 0.4 });
      if (n === 'membre') { const pu = this.pup[d.i]; pu.lost[d.k] = 1; this.shake = 9; this.star(p.x, p.y - (d.k === 'arm' ? 84 : 36), 0.9); this.blood(p.x, p.y - (d.k === 'arm' ? 84 : 36), 34, d.dir, 0.9, 1.6); this.gibs.push({ k: d.k, i: d.i, x: p.x, y: p.y - (d.k === 'arm' ? 84 : 40), vx: d.dir * (120 + Math.random() * 200), vy: -520, r: 0, vr: d.dir * 9, f: p.f, t: 0 }); }
      if (n === 'kill' && d.sw === 'poignard') this.pup[d.i].back = true;
      if (n === 'dash') { this.cuts.push({ i: d.i, x0: p.x - p.f * 60, x1: p.x, y: p.y - 52, t: 0 }); this.shake = 12; }
      if (n === 'porte' && d.fort) { this.casse[d.n] = 1; this.shake = Math.max(this.shake, 11); this.star(d.x, d.y - 90, 1.2); for (let k = 0; k < 11; k++) this.bois.push({ x: d.x, y: d.y - 20 - k * 17, g: d.y - 5, vx: d.dir * (120 + Math.random() * 420), vy: -120 - Math.random() * 330, r: Math.random() * 3, vr: 14 - Math.random() * 28, w: 18 + Math.random() * 40, t: 0 }); }
      if (n === 'masse') { const v = Math.max(0, 1 - Math.abs(d.x - g.cam) / 900); this.shake = Math.max(this.shake, 9 * v); for (let k = 0; k < 10; k++) this.sp.push({ k: 'd', x: d.x + (k - 4.5) * 13, y: d.y - 3, vx: (k - 4.5) * 46, vy: -30 - Math.random() * 70, t: 0, l: 0.5 }); }
      if (n === 'kill') { World.clameur = 1; this.compte(d, g);
        if (!this.demo) for (const f of g.p) if (SKIN[f.i].vif && (this.nf = this.nf || [2, 3]) && Math.random() < 0.6) { const mort = f.i === d.i; if (mort && d.how === 'trou') continue; this.nf[f.i] = 5; this.say(f.x, f.y - 215, Mots.dit(mort ? 'nerfsM' : 'nerfsT')); break; } }
      if (n === 'toc') this.star(d.x, d.y, 0.4);
      if (n === 'lune') { this.moons.push({ i: d.i, f: p.f, x: p.x, y: p.y, t: 0, u: 0 }); this.shake = 8; for (let k = 0; k < 14; k++) this.sp.push({ k: 'd', x: p.x + (k - 7) * 5, y: p.y - 3, vx: (k - 6.5) * 34, vy: -30 - Math.random() * 80, t: 0, l: 0.5 }); }
      if (n === 'doom') this.star(p.x, p.y - 58, 1);
      if (n === 'wave') { this.shake = 26; this.star(p.x + p.f * 80, p.y - 8, 1.8); }
      if (n === 'kill' && d.how === 'spec' || n === 'dash' || n === 'wave') { this.flash = calm ? 0 : 0.085; this.fx = { x: p.x, y: p.y - 58 }; if (n === 'kill' && !this.demo) Sound.play('impact'); }
      if (n === 'kill' && d.how === 'spec') { this.shake = 24; this.blood(d.x, d.y, 90, 0, 1.3, 2.6); if (d.sw === 'arc') { pu0(this, d.i).spines = 1; } if (d.sw === 'fleuret') { pu0(this, d.i).leaks = 1; } if (d.sw === 'deuxmains') for (const k of ['arm', 'leg', 'head']) this.gibs.push({ k, i: d.i, x: d.x, y: d.y - 20, vx: d.dir * (60 + Math.random() * 380), vy: -560 - Math.random() * 380, r: 0, vr: 9 - Math.random() * 18, f: p.f, t: 0 }); }
      if (n === 'parade') { this.say(d.x, d.y - 145, Mots.dit(d.p ? 'parfait' : 'pare')); if (d.p && !this.demo) Sound.play('parfait'); if (d.p) this.star(d.x + p.f * 34, d.y - 80, 1.5); this.star(d.x + p.f * 40, d.y - 74, 1.2); }
      if (n === 'pique') { this.blood(d.x, d.y, 5, 0, 0.3); this.say(d.x, d.y - 60, Mots.dit('pique')); }
      if (n === 'slam') { this.shake = Math.max(this.shake, 9); const x = p.x + p.f * 130; if (Sim.floorAt(x) !== null && Math.abs(Sim.floorAt(x) - p.y) < 20) for (let k = 0; k < 12; k++) this.sp.push({ k: 'd', x: x + (k - 6) * 6, y: p.y - 3, vx: (k - 5.5) * 42, vy: -40 - Math.random() * 90, t: 0, l: 0.5 }); }
      if (n === 'gore') { this.blood(d.x, d.y, d.w === 'deuxmains' ? 70 : 24, 0, 0.6, 2.4); this.blood(d.x, d.y, 14, d.dir, 0.6); this.star(d.x, d.y, 0.5); this.shake = Math.max(this.shake, d.w === 'deuxmains' ? 16 : 6); for (let k = 0; k < 4; k++) this.stain(d.x + (Math.random() - 0.5) * 50, d.y + 13, 5 + Math.random() * 7); this.pup[1 - d.i].gore = 1; }
      if (n === 'bump') { this.star(d.x, d.y, 0.6); this.shake = Math.max(this.shake, 5); }
      if (n === 'choc' && d.n > 1) { this.star(d.x, d.y, 1.5); this.shake = Math.max(this.shake, 8); }
      if (n === 'lutte') { this.star(d.x, d.y, 1.8); this.shake = Math.max(this.shake, 9); }
      if (n === 'chancelle') { this.star(d.x, d.y, 2); this.shake = Math.max(this.shake, 15); this.say(d.x, d.y - 105, Mots.dit('pousse')); if (!this.demo) Sound.play('impact'); }
      if (n === 'tink') this.star(d.x, d.y, 0.35);
      if (n === 'bonk') { this.star(d.x, d.y, 0.8); this.blood(d.x, d.y - 25, 9, 0, 0.5); this.shake = 7; }
      if (n === 'spawn') { const pu = this.pup[d.i]; if (pu.dead && pu.emb && Math.abs(pu.rot) < 1.4) { this.broches.push({ pu, f: pu.emb, n: 0 }); this.pup[d.i] = new Puppet(d.i); } else { if (pu.dead) this.depouille(pu); pu.fresh(); pu.emb = null; } }   // encore sur la lame : le corps y reste, même si le joueur est revenu
      if (n === 'lache') this.blood(p.x, p.y - 50, 26, p.ef, 0.6);
      if (n === 'land' && d.v > 500 || n === 'slide') for (let i = 0; i < 6; i++) this.sp.push({ k: 'd', x: p.x + (i - 2.5) * 9, y: p.y - 3, vx: (i - 2.5) * 45, vy: -40 * Math.random(), t: 0, l: 0.4 });
      if (n === 'win') { this.win = { t: 0, i: d.i }; }
    }
    // Séries, vengeances et sauvetages : ce qu'on se raconte après
    annonce(i, s, fort) { if (!this.demo) { this.cri = { i, s, t: 0 }; Sound.play('serie', { n: fort }); } }
    compte(d, g) {
      const v = d.i, k = 1 - v, S = this.serie, brise = S[v], mene = g.lead === v || this.mene === v, loin = Math.abs(d.x) / Sim.GOAL; S[v] = 0; this.mene = k;
      if (d.how === 'piege' || d.how === 'trou') { if (brise >= 3) this.annonce(k, Mots.dit('casse'), 1); return; }
      S[k]++; this.record[k] = Math.max(this.record[k], S[k]); const premier = !this.sang; this.sang = 1;
      if (mene && loin > 0.72 && d.x * (v ? -1 : 1) > 0) this.annonce(k, Mots.dit('sauve'), 4);
      else if (brise >= 3) this.annonce(k, `Série de ${brise} brisée !`, 3);
      else if (S[k] >= 3) this.annonce(k, Mots.serie(S[k]), S[k]);
      else if (premier) this.annonce(k, Mots.dit('premier'), 1);
    }
    star(x, y, s) { this.sp.push({ k: 's', x, y, s, r: Math.random(), t: 0, l: 0.13 }); for (let i = 0; i < 9 * s; i++) { const a = Math.random() * 6.3, v = 200 + Math.random() * 500; this.sp.push({ k: 'l', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: 0.12 + Math.random() * 0.2 }); } }
    // Machine lente : on baisse la définition par paliers pour garder la fluidité
    // Vise 60 images par seconde. Le navigateur retire parfois l'accélération au dessin et les copies deviennent très lentes :
    // on passe alors tout en mémoire ordinaire, puis on baisse un peu la finesse si cela ne suffit pas.
    adapt(dt, ms) {
      if (dt > 0.09 || dt < 0.001) return; this.n = this.n === undefined ? -90 : this.n + 1; if (this.n <= 0) { this.sd = this.sj = 0; return; }   // le chargement ne compte pas
      this.sd += dt; this.sj += ms; if (this.n < 30) return; const d = this.sd / this.n, j = this.sj / this.n; this.n = 0;
      if (!this.doux && j > 12) {                                // accélération perdue : la relancer deux fois, puis s'en passer
        this.mal = 0; this.essais = (this.essais || 0) + 1; this.n = -4; if (this.essais < 3) this.size(); else { this.q = Math.min(this.q || 1, 0.76); this.logiciel(); } return;
      }
      this.bon = j < 12 ? (this.bon || 0) + 1 : 0; if (this.bon > 6 && this.essais && (this.oublis = (this.oublis || 0) + 1) < 5) this.essais = 0;
      this.mal = d > 0.0188 || j > 14.5 ? (this.mal || 0) + 1 : 0; if (this.mal > 1 && (this.q || 1) > 0.6) { this.mal = 0; this.n = -5; this.q = (this.q || 1) * 0.87; this.size(); }   // lent deux fois de suite : on allège
    }
    logiciel() {
      this.doux = true; Puppet.opt = { willReadFrequently: true }; const v = this.cv, n = v.cloneNode(false); v.replaceWith(n); this.cv = n; this.c = n.getContext('2d', Puppet.opt); this.size();
      for (const p of this.pup) { p.cv = document.createElement('canvas'); p.sil = document.createElement('canvas'); }
    }
    // Fin de partie : salut, regard vers le haut, guillotine, puis un corbeau repart avec la tête
    finale(g, dt) {
      World.fall = null; if (g.winner < 0 || !this.win) return g;
      const W = this.win, i = g.winner, T = g.pt / 60 + (g.phase === 'over' ? 6.7 : 0), l = g.p[i], pu = this.pup[i], snd = (n, d) => this.demo || Sound.play(n, d), s = i ? -1 : 1, D = 2.75;
      pu.bow = T > 0.85 && T < 1.95; pu.look = T >= 1.95 && T < D;
      if (T > 0.9 && !W.a) { W.a = 1; snd('win'); }
      if (T > 1.95 && !W.b) { W.b = 1; snd('creak'); this.say(l.x, l.y - 150, '?'); }
      World.fall = { s, v: T < D - 0.13 ? 0 : Math.min(1, ((T - D + 0.13) / 0.13) ** 2), j: T > 1.95 && T < D ? 1 : 0, red: T >= D };
      if (T < D) return g;
      if (!W.c) {
        W.c = 1; pu.cut = 'head'; pu.gore = 1; this.shake = 24; snd('slam'); snd('gore', { w: 'deuxmains' }); snd('clang');
        this.blood(l.x, l.y - 98, 110, 0, 1.1, 2.4); this.blood(l.x, l.y - 98, 40, -s, 0.9); this.jets.push({ i, t: 0, l: 1.6, dir: 0 }); this.say(l.x, l.y - 190, 'SCHLAK');
        W.h = { k: 'head', i, x: l.x, y: l.y - 108, vx: -s * 125, vy: -560, r: 0, vr: -s * 6, f: l.f, t: 0 }; this.gibs.push(W.h);
        for (let k = 0; k < 16; k++) this.sp.push({ k: 'd', x: l.x + (k - 8) * 15, y: l.y - 3, vx: (k - 7.5) * 30, vy: -50 * Math.random(), t: 0, l: 0.6 });
      }
      // Le corbeau descend, attrape la tête et s'envole
      const u = T - D - 1.35, h = W.h; if (u > 0 && h) {
        if (!W.r) { W.r = { x: h.x - s * 620, y: h.y - 420 }; snd('caw'); }
        const r = W.r; if (u < 0.95) { const z = u / 0.95, e = z * z * (3 - 2 * z); r.px = r.x + (h.x - r.x) * e; r.py = r.y + (h.y - 24 - r.y) * Math.sin(z * Math.PI / 2); }
        else { if (!W.g) { W.g = 1; snd('caw'); this.say(h.x, h.y - 70, 'Croa !'); } const z = Math.max(0, u - 1.2); r.px = h.x0 === undefined ? (h.x0 = h.x, h.y0 = h.y, h.x) : h.x0 + s * -(z * z * 190 + z * 60); r.py = h.y0 - 24 - z * z * 150 - z * 70; h.rest = true; h.held = true; h.x = r.px; h.y = r.py + 24; }
      }
      const p = g.p.slice(); p[i] = { ...l, s: 'dead', t: Math.round((T - D) * 60), w: null, ground: true, vx: 0, vy: 0 }; return { ...g, p };
    }
    raven(c, x, y, f, z, w) { c.save(); c.translate(x, y); c.scale(f * z, z); c.fillStyle = INK; c.beginPath(); c.moveTo(-25, -4); c.lineTo(-6, -14); c.quadraticCurveTo(4, -19, 9, -19); c.quadraticCurveTo(14, -19, 15, -16); c.lineTo(24, -13); c.lineTo(14, -11); c.quadraticCurveTo(9, -4, -4, -4); c.fill(); c.beginPath(); c.moveTo(7, -13); c.quadraticCurveTo(-2, -13 - w * 26, -24, -14 - w * 38); c.lineTo(-12, -8); c.fill(); c.fillStyle = '#e0202c'; el(c, 10, -15, 1.3, 1.3); c.restore(); }
    draw(g0, dt) {
      const g = this.finale(g0, dt);
      const c = this.c; this.t += dt; const t = this.t, P = World.palette(g.cam), k = this.k;
      const alive = g.p.filter(p => p.s !== 'dead'), my = alive.length ? alive.reduce((a, p) => a + Math.min(0, p.y), 0) / alive.length : -this.vy / 0.6; this.vy += (-my * 0.6 - this.vy) * Math.min(1, dt * 4);
      this.shake *= Math.exp(-dt * 11); const q = calm ? 0 : this.shake, ox = Math.sin(t * 91) * q, oy = Math.cos(t * 77) * q;
      c.setTransform(k, 0, 0, k, 0, 0); 
      if (this.hote && !this.plat) { c.clearRect(0, 0, 1280, 720); World.fond(this.hote, g.cam, P, t, this.vy); } else World.back(c, g.cam, P, t, this.vy, k);
      const X = 640 - g.cam + ox, Y = 540 + this.vy + oy; c.setTransform(k, 0, 0, k, X * k, Y * k);
      g.doors.forEach((d, i) => { if (!d) this.casse[i] = 0; }); World.clameur = Math.max(0, (World.clameur || 0) - dt * 0.55); World.play(c, g.cam, P, t, g, this); this.birds(c, g, dt, t); this.debris(c, g, dt);
      // Élan d'un coup spécial : la scène s'assombrit autour du duelliste
      const sf = g.p.find(f => f.s === 'spec' || f.s === 'doom'), dk = sf ? (sf.s === 'doom' ? 0.62 : sf.t < Sim.specOf(sf).wu + 12 ? Math.min(1, sf.t / 10) * 0.62 : 0) : 0; this.dk = (this.dk || 0) + (dk - (this.dk || 0)) * Math.min(1, dt * 14);
      if (this.dk > 0.01) { c.fillStyle = `rgba(6,4,14,${this.dk})`; c.fillRect(g.cam - 760, -1500, 1520, 2600); }
      if (sf && sf.s === 'spec' && sf.t < Sim.specOf(sf).wu) { c.lineCap = 'round'; c.strokeStyle = SKIN[sf.i].plume; for (let n = 0; n < 16; n++) { const a = n * 0.393 + rnd(n) * 0.4, z = 1 - ((sf.t / 22 + rnd(n + 9)) % 1), r = 30 + z * 170; c.globalAlpha = (1 - z) * 0.9; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sf.x + Math.cos(a) * r, sf.y - 58 + Math.sin(a) * r); c.lineTo(sf.x + Math.cos(a) * (r + 26), sf.y - 58 + Math.sin(a) * (r + 26)); c.stroke(); } c.globalAlpha = 1; }
      for (const r of g.rains) {                                 // averse : ombre d'avertissement, flèches qui tombent, puis plantées
        const R = Sim.RAIN, fade = Math.max(0, Math.min(1, (R.warn + R.gap * R.n + 40 - r.t) / 25)), a = Math.min(1, r.t / 10) * fade;
        for (const [x0, x1, fy] of Sim.FLOORS) { const p0 = Math.max(x0, r.x - R.w - 14), p1 = Math.min(x1, r.x + R.w + 14); if (p1 <= p0) continue; const near = r.t < R.warn + R.gap * R.n; if (!near) continue; c.globalAlpha = a * (0.5 + 0.2 * Math.sin(t * 16)); c.fillStyle = INK; c.fillRect(p0, fy - 3, p1 - p0, 11); c.fillStyle = SKIN[r.own].plume; c.fillRect(p0, fy - 5, p1 - p0, 5); const lg = c.createLinearGradient(0, fy - 150, 0, fy); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, SKIN[r.own].plume); c.globalAlpha = a * (0.3 + 0.1 * Math.sin(t * 16)); c.fillStyle = lg; c.fillRect(p0, fy - 150, p1 - p0, 150); c.globalAlpha = 1; }
        for (let n = 0; n < R.n; n++) { const x = Sim.rainX(r, n), q = r.t - R.warn - n * R.gap, fy = Sim.floorAt(x); if (q < -34 || q > 0 && fy === null) continue; const y0 = fy === null ? 0 : fy, y = y0 - 18 + Math.min(0, q) * 27; if (q <= 0) { const gr = c.createLinearGradient(0, y - 130, 0, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.75)'); c.fillStyle = gr; c.fillRect(x - 1.5, y - 130, 3, 130); } c.globalAlpha = q > 0 ? fade : 1; weapon(c, 'fleche', x, y, Math.PI / 2 + (q > 0 ? (rnd(n) - 0.5) * 0.3 : 0)); c.globalAlpha = 1; }
      }
      for (const f of g.p) if (f.s === 'spec' && f.w === 'fleuret' && f.t > Sim.SPEC.fleuret.wu && f.t < Sim.SPEC.fleuret.wu + 41) for (let n = 0; n < 6; n++) { const q = rnd(n * 9 + (t * 24 | 0)), y = f.y - 38 - q * 62, x = f.x + f.f * (66 + rnd(n + (t * 24 | 0)) * 40); c.globalAlpha = 0.75; c.fillStyle = n % 2 ? '#fff' : SKIN[f.i].plume; c.beginPath(); c.moveTo(x, y - 2.2); c.lineTo(x + f.f * 92, y); c.lineTo(x, y + 2.2); c.fill(); c.globalAlpha = 1; }
      for (const w of g.waves) if (w.encre) {                    // marée d'encre : une vague qui s'enroule
        const fy = w.y, a = Math.min(1, w.t / 6) * Math.min(1, (Sim.ENCRE.life - w.t) / 14 + 0.25), H = 78 * a, B = Math.sin(w.t * 0.5) * 3; if (Math.random() < 0.7) this.sp.push({ k: 'd', x: w.x - w.d * 30, y: fy - 40 * a, vx: -w.d * 90 * Math.random(), vy: -160 * Math.random(), t: 0, l: 0.45 });
        c.save(); c.translate(w.x, fy + 4); c.scale(w.d, 1);
        for (const [k, col] of [[1.1, SKIN[w.own].plume], [1, '#f4ecd8'], [0.9, '#10131c']]) { c.fillStyle = col; c.beginPath(); c.moveTo(-190 * k, 0); c.quadraticCurveTo(-90, -14 * k, -52 * k, -H * 0.62 * k); c.quadraticCurveTo(-22, (-H - 12 + B) * k, 22 * k, (-H + 6 + B) * k); c.quadraticCurveTo(44 * k, (-H + 22) * k, 34 * k, (-H + 40) * k); c.quadraticCurveTo(20, (-H + 18) * k, 2, -H * 0.5); c.quadraticCurveTo(-4, -16, 34 * k, 0); c.fill(); }
        c.strokeStyle = '#f4ecd8'; c.lineWidth = 2.2; c.lineCap = 'round'; for (let n = 0; n < 3; n++) { c.globalAlpha = 0.75 - n * 0.2; c.beginPath(); c.moveTo(-120 + n * 26, -5 - n * 3); c.quadraticCurveTo(-60 + n * 14, -12 - n * 6, -34 + n * 12, -H * (0.5 + n * 0.1)); c.stroke(); } c.globalAlpha = 1;
        for (let n = 0; n < 7; n++) { const q = (w.t * 0.05 + rnd(n)) % 1; c.fillStyle = n % 2 ? '#10131c' : '#f4ecd8'; el(c, 20 - q * 120 + rnd(n + 4) * 30, -H - 4 - Math.sin(q * 3.1) * 26, 3.4 * (1 - q) + 1, 3 * (1 - q) + 1); } c.restore();
      } else {                                                   // onde de choc : le sol se soulève
        const fy = w.y, a = 1 - w.t / Sim.WAVE.life * 0.45; if (Math.random() < 0.8) this.sp.push({ k: 'd', x: w.x - w.d * 20, y: fy - 6, vx: -w.d * 60 * Math.random(), vy: -120 * Math.random(), t: 0, l: 0.5 });
        for (let n = 6; n >= 0; n--) { const x = w.x - w.d * n * 25, u = Math.sin(Math.min(1, (7 - n) / 5) * 2.4 + 0.2) * (1 - n / 8), h = (96 * u + rnd(Math.round(x / 25)) * 24) * a, b = 17; if (Sim.floorAt(x) !== fy) continue; c.beginPath(); c.moveTo(x - b, fy + 4); c.lineTo(x + w.d * 13, fy - h); c.lineTo(x + b, fy + 4); c.closePath(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = P.near; c.fill(); c.fillStyle = SKIN[w.own].plume; c.beginPath(); c.moveTo(x - 3, fy + 2); c.lineTo(x + w.d * 13, fy - h); c.lineTo(x + 5, fy + 2); c.fill(); }
      }
      for (const f of g.p) { const y = Sim.floorAt(f.x); if (y !== null && f.y <= y + 5) { c.fillStyle = 'rgba(0,0,0,.35)'; const h = Math.min(1, (y - f.y) / 400); el(c, f.x, y + 3, 32 * (1 - h * 0.6), 6 * (1 - h * 0.6)); } }
      for (const s of g.swords) this.battant(c, g, s.x, () => {
        const T = Sim.THROW[s.w], L = s.w === 'fleche' ? 0 : s.w === 'arc' ? 0 : Sim.WEAPONS[s.w].len; c.save(); c.translate(s.x, s.y);
        if (s.rest) {
          if (s.w !== 'fleche') { c.globalAlpha = 0.35 + Math.sin(t * 5) * 0.12; c.fillStyle = '#fff'; el(c, 0, 4, s.plant ? 18 : 44, 6); c.globalAlpha = 1; }
          if (s.plant && L) { const a = s.vx0 = s.vx0 || (s.id % 2 ? 1.15 : 1.95); c.beginPath(); c.rect(-120, -160, 240, 168); c.clip(); weapon(c, s.w, -Math.cos(a) * (L - 13), 6 - Math.sin(a) * (L - 13), a); }   // plantée dans le sol
          else weapon(c, s.w, 0, 2, s.w === 'fleche' ? (s.id % 2 ? 0.7 : 2.4) : s.id % 2 ? 0.12 : 3.0);
        } else if (s.fly && T && T.spin) {                         // tournoiement autour du centre de gravité, avec rémanence
          c.scale(s.vx < 0 ? -1 : 1, 1); const R = L * 0.58, a = s.t * T.spin; c.lineCap = 'butt';
          for (let n = 0; n < 7; n++) { c.globalAlpha = 0.2 * (1 - n / 7); c.fillStyle = '#fff'; for (const h of [0, Math.PI]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, h ? R * 0.6 : R, a + h - (n + 1) * 0.2, a + h - n * 0.2); c.fill(); } }
          c.globalAlpha = 1; c.rotate(a); weapon(c, s.w, -L * 0.42, 0, 0, { gore: s.spent });
        } else if (s.fly) { c.scale(s.vx < 0 ? -1 : 1, 1); c.rotate(Math.atan2(s.vy, Math.abs(s.vx))); const gr = c.createLinearGradient(-150, 0, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.6)'); c.fillStyle = gr; c.beginPath(); c.moveTo(-150, 0); c.lineTo(0, -2.5); c.lineTo(0, 2.5); c.fill(); weapon(c, s.w, -L * 0.4, 0, 0); }
        else { c.rotate(s.t * 0.42); weapon(c, s.w, -L * 0.42, 0, 0); }
        c.restore();
      });
      for (const f of g.p) if (!f.w && f.s === 'free') for (const s of g.swords) if (s.rest && s.w !== 'fleche' && Math.abs(s.x - f.x) < 70 && Math.abs(s.y - f.y) < 70) {   // invite : se baisser
        const y = s.y - 34 + Math.sin(t * 8) * 4; c.beginPath(); c.moveTo(s.x - 11, y - 9); c.lineTo(s.x + 11, y - 9); c.lineTo(s.x, y + 5); c.closePath(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = SKIN[f.i].plume; c.fill(); }
      for (const f of g.p) if (f.s === 'aim' && f.t >= Sim.WEAPONS.arc.draw) {   // flèche prête : un éclat montre la hauteur du tir
        const x = f.x + f.f * 78, y = f.y - Sim.STANCE_H[f.st], r = 9 + Math.sin(t * 22) * 3; c.fillStyle = '#fff'; c.beginPath(); for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4, q = n % 2 ? r * 0.25 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
      for (const f of g.p) if (f.dos && f.s === 'free') {           // dos exposé : cible au-dessus de la tête
        const y = f.y - 142, a = f.dos / 32; c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(f.x, y, 9, 0, 6.3); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#e0202c'; c.beginPath(); c.arc(f.x, y, 9, -1.57, -1.57 + 6.28 * a); c.stroke(); }
      const order = g.p[0].emb ? [1, 0] : g.p[1].emb ? [0, 1] : g.lead === 0 ? [1, 0] : [0, 1];   // l'embroché par-dessus : la lame entre dans le corps et ressort derrière
      for (const i of order) { const f = g.p[i], pu = this.pup[i], ad = g.p[1 - i]; pu.viser(f, ad); pu.mur = Sim.DOORS.reduce((m, D, n) => { const d = (D - f.x) * f.f; return g.doors[n] < Sim.OUVRE && d > 0 && d < m ? d : m; }, 999); if (f.s === 'dead' && f.emb) { pu.emb = { ...f }; if (Math.random() < dt * 9) this.blood(f.x + f.ef * 4, f.y - Sim.STANCE_H[f.emb - 1], 1, 0, 0.12); } else if (pu.emb) pu.emb = f.s === 'dead' ? { ...f } : null; pu.update(f, dt, t); if (pu.skid && dt > 0.001 && Math.random() < 0.8) this.sp.push({ k: 'd', x: f.x + Math.sign(f.vx) * 34, y: f.y - 3, vx: f.vx * 0.35 * Math.random(), vy: -30 - Math.random() * 90, t: 0, l: 0.45 }); { const st = Math.floor(pu.ph / Math.PI); if (st !== pu.st0 && f.ground && f.s === 'free' && Math.abs(f.vx) > 90 && !this.demo) Sound.play('pas', { v: Math.abs(f.vx) }); pu.st0 = st; } this.battant(c, g, f.x, () => { this.slash(c, f, i, dt); const W = Sim.SPEC.poignard.wu; if (!(f.s === 'spec' && f.w === 'poignard' && f.t > W - 5 && f.t <= W + 1)) pu.draw(c, f, dt, t, k); if (f.s === 'spec' && f.w === 'sabre') this.toupie(c, f, i); }); }
      this.pendus(c, g, dt, t, k);
      // Charly parle tout seul, par écrit
      if (!this.demo && g.phase === 'fight') for (const f of g.p) if (SKIN[f.i].vif && f.s === 'free' && f.ground && !g.lu) { const N = this.nf = this.nf || [2, 3]; if ((N[f.i] -= dt) < 0) { N[f.i] = 5 + Math.random() * 6; this.say(f.x, f.y - 128, Mots.dit('nerfs')); } }
      for (const m of this.moons) {                              // lune fendue : le croissant se dessine pendant la descente, puis s'efface
        const f = g.p[m.i], vole = !m.fin && f.s === 'spec' && f.kv === 2 && !f.ground; if (vole) { m.x = f.x; m.y = f.y; m.u = Math.max(m.u, Sim.ouvert(f)); } else { m.fin = true; m.t += dt; } const a = Math.max(0, 1 - m.t / 0.4), u = m.u; if (u <= 0 || !a) continue;
        c.save(); const Z = Sim.LUNE; c.translate(m.x + m.f * Z.x, m.y + Z.y); c.scale(m.f, 1); c.globalAlpha = a; const a0 = Z.a0, a1 = a0 + Z.a * u;
        for (const [r, w, col] of [[134, 50, INK], [130, 42, SKIN[m.i].plume], [126, 30, '#fff8e2']]) { c.fillStyle = col; c.beginPath(); for (let n = 0; n <= 24; n++) { const q = a0 + (a1 - a0) * n / 24; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } for (let n = 24; n >= 0; n--) { const q = a0 + (a1 - a0) * n / 24, z = r - w * Math.sin(Math.PI * n / 24); c.lineTo(Math.cos(q) * z, Math.sin(q) * z); } c.fill(); }
        c.restore();
      } this.moons = this.moons.filter(m => m.t < 0.4);
      for (const f of g.p) if (f.s === 'attack' && f.w && f.w !== 'arc' && !Sim.coup(f).sweep) {   // estoc : traits de vitesse bien droits, dans l'axe de la lame
        const w = Sim.timing(f), n = f.t - w.wu; if (n < 0 || n > w.act + 3) continue; this.battant(c, g, f.x, () => { const a = 1 - n / (w.act + 4), q = this.pup[f.i].tr.at(-1), y = q ? q[0][1] : Sim.bladeY(f), x = q ? q[0][0] : f.x + f.f * (w.reach + 4); c.strokeStyle = SKIN[f.i].trail && SKIN[f.i].trail !== '#11151f' ? SKIN[f.i].trail : '#fff'; c.lineCap = 'round';
        for (const [dy, l, e] of [[0, 190, 4], [-9, 120, 2], [8, 105, 2]]) { c.globalAlpha = a * (dy ? 0.45 : 0.7); c.lineWidth = e * a + 0.5; c.beginPath(); c.moveTo(x - f.f * (dy ? 34 : 0), y + dy); c.lineTo(x - f.f * (l * (0.7 + 0.9 * (f.el || 0)) + (dy ? 34 : 0)), y + dy); c.stroke(); } c.globalAlpha = 1; }); }
      for (const q of this.cuts) {                               // la coupure traverse l'écran
        q.t += dt; const f = g.p[q.i]; if (f.s === 'spec' && f.t <= Sim.SPEC.katana.wu + Sim.SPEC.katana.act + 1) q.x1 = f.x + f.f * 90; const u = Math.max(0, 1 - q.t / 0.8), m = (q.x0 + q.x1) / 2;
        for (const [h, col] of [[22, SKIN[q.i].plume], [9, '#fff']]) { c.globalAlpha = Math.min(1, u * 1.6); c.fillStyle = col; c.beginPath(); c.moveTo(q.x0, q.y + 10); c.quadraticCurveTo(m, q.y - h * u, q.x1, q.y - 8); c.quadraticCurveTo(m, q.y + h * u, q.x0, q.y + 10); c.fill(); } c.globalAlpha = 1;
      } this.cuts = this.cuts.filter(q => q.t < 0.8);
      for (const f of g.p) if (f.s === 'dead' && this.pup[f.i].leaks && f.t < 60 && Math.random() < 0.8) this.blood(f.x + (Math.random() - 0.5) * 18, f.y - 30 - Math.random() * 60, 2, Math.random() < 0.5 ? 1 : -1, 0.45, 0.6);
      for (const f of g.p) if (f.s === 'doom' && f.dm === Sim.DOOM) { const u = Math.min(1, f.t / 8), y = f.y - 55; c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(f.x - 26 * u, y + 5); c.lineTo(f.x + 26 * u, y - 5); c.stroke(); if (f.t > 24 && Math.random() < 0.4) this.blood(f.x, y, 1, 0, 0.12); }
      if (this.win && this.win.r && this.win.r.px !== undefined) this.raven(c, this.win.r.px, this.win.r.py, g.winner ? (this.win.g ? 1 : -1) : this.win.g ? -1 : 1, 1.9, Math.sin(t * 21));
      World.voile(c, g.cam, P, t, g);
      for (const b of this.bois) { b.t += dt; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.y > b.g && b.vy > 0) { b.y = b.g; b.vy *= -0.3; b.vx *= 0.5; b.vr *= 0.4; } c.save(); c.globalAlpha = Math.min(1, (2.6 - b.t) * 2); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = INK; c.fillRect(-b.w / 2 - 2, -6, b.w + 4, 12); c.fillStyle = World.theme ? '#b5493a' : '#9a6a3c'; c.fillRect(-b.w / 2, -4, b.w, 8); c.restore(); } this.bois = this.bois.filter(b => b.t < 2.6);
      this.sparks(c, dt); this.feathers(c, g, dt, t); this.words(c, dt, g.cam); this.lutte(c, g, dt);
      // Image d'impact : une fraction de seconde en aplat, silhouettes et traits de vitesse
      if (this.flash > 0) {
        this.flash -= dt; c.fillStyle = World.theme ? '#f4ecd8' : '#f2ebdd'; c.fillRect(g.cam - 760, -1500, 1520, 2600); const q = this.fx; c.fillStyle = INK;
        for (let n = 0; n < 34; n++) { const a = n * 0.1848 + rnd(n + (t * 30 | 0)) * 0.12, r0 = 120 + rnd(n * 3) * 130, w = 0.012 + rnd(n * 7) * 0.03; c.beginPath(); c.moveTo(q.x + Math.cos(a) * r0, q.y + Math.sin(a) * r0); c.lineTo(q.x + Math.cos(a - w) * 1500, q.y + Math.sin(a - w) * 1500); c.lineTo(q.x + Math.cos(a + w) * 1500, q.y + Math.sin(a + w) * 1500); c.fill(); }
        // En ombre chinoise aussi, on voit ce qui a tranché
        for (const m of this.moons) if (m.u > 0) { const Z = Sim.LUNE; c.save(); c.translate(m.x + m.f * Z.x, m.y + Z.y); c.scale(m.f, 1); c.beginPath(); for (let n = 0; n <= 48; n++) { const v = n <= 24 ? n / 24 : (48 - n) / 24, r = n <= 24 ? Z.r : Z.r - 46 * Math.sin(Math.PI * v), a = Z.a0 + Z.a * m.u * v; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); }
        for (const w of g.waves) { c.beginPath(); c.moveTo(w.x - w.d * 170, w.y + 4); c.quadraticCurveTo(w.x - w.d * 50, w.y - 12, w.x - w.d * 8, w.y - 92); c.quadraticCurveTo(w.x + w.d * 40, w.y - 70, w.x + w.d * 34, w.y + 4); c.fill(); }
        for (const f of g.p) { const pu = this.pup[f.i], z = pu.sil.getContext('2d', Puppet.opt); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = INK; z.fillRect(0, 0, pu.sil.width, pu.sil.height); c.drawImage(pu.sil, f.x - Puppet.CX, f.y - Puppet.CY, Puppet.SZ, Puppet.SZ); }
      }
      c.setTransform(k, 0, 0, k, 0, 0); World.front(c, g.cam, P, t, 0); if (World.theme) World.LN.air(c, g.cam, t); this.hud(c, g, t, dt);
    }
    toupie(c, f, i) {                                            // anneaux de lame autour du duelliste
      const n = f.t - Sim.SPEC.sabre.wu; if (n <= 0 || n > Sim.SPEC.sabre.act) return; c.lineCap = 'round';
      for (let m = 0; m < 4; m++) { const a = n * 0.62 + m * 1.7, y = f.y - 34 - m * 19 + Math.sin(n * 0.3 + m) * 7; for (let q = 13; q >= 0; q--) { c.globalAlpha = 0.95 * (1 - q / 14); c.strokeStyle = q > 2 ? SKIN[i].trail || (m % 2 ? '#fff' : SKIN[i].plume) : '#fff'; c.lineWidth = 9 - q * 0.55; c.beginPath(); c.ellipse(f.x, y, 104, 20, 0, a - (q + 1) * 0.3, a - q * 0.3 + 0.03); c.stroke(); } } c.globalAlpha = 1;
    }
    depouille(pu) { const k = document.createElement('canvas'); k.width = k.height = pu.cv.width; k.getContext('2d').drawImage(pu.cv, 0, 0); this.bodies.push({ k, x: pu.lx, y: pu.ly }); if (this.bodies.length > 8) this.bodies.shift(); }
    // Corps embrochés dont le joueur est déjà reparu : ils suivent la lame, puis tombent quand elle bouge
    pendus(c, g, dt, t, k) {
      this.broches = this.broches.filter(b => {
        const f = b.f, by = g.p[1 - f.i]; f.t += dt * 60;
        if (f.emb) { if (Sim.tient(by, f)) { f.x += (by.x + by.f * Sim.broche(by) - f.x) * Math.min(1, dt * 13); f.y = by.y; } else { this.blood(f.x, f.y - 50, 26, f.ef, 0.6); f.emb = 0; f.vx = f.ef * 40; } }
        else { b.n += dt; f.x += f.vx * dt; f.vx *= Math.exp(-dt * 5); }
        b.pu.update(f, dt, t); this.battant(c, g, f.x, () => b.pu.draw(c, f, dt, t, k)); if (b.n < 0.9) return true; this.depouille(b.pu); return false;
      });
    }
    // Porte fermée : rien de ce qui est d'un côté ne se dessine de l'autre
    battant(c, g, x, fn) {
      let lo = -1e5, hi = 1e5; Sim.DOORS.forEach((D, i) => { if (g.doors[i] >= Sim.OUVRE || Math.abs(D - x) > 420) return; if (D >= x) hi = Math.min(hi, D + 14); else lo = Math.max(lo, D - 10); });
      if (lo < -9e4 && hi > 9e4) return fn(); c.save(); c.beginPath(); c.rect(lo, -3000, hi - lo, 6000); c.clip(); fn(); c.restore();
    }
    slash(c, f, i, dt) {
      // Traînée : le vrai trajet de la lame, lissé
      const T = this.pup[i].tr, now = this.t; while (T.length && now - T[0][3] > 0.11) T.shift();
      const cr = (n, k, u) => { const q = m => T[Math.max(0, Math.min(T.length - 1, m))][k], [a, b, d, e] = [q(n - 2), q(n - 1), q(n), q(n + 1)]; return [0, 1].map(j => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u * u * u)); };
      const ink = SKIN[i].trail; if (ink && T.length > 1 && T[T.length - 1][2] && f.s !== 'dead') { const q = T[T.length - 1][0]; if (Math.random() < 0.7) this.sp.push({ k: ink !== '#11151f' ? 'b' : 'e', x: q[0], y: q[1], vx: (Math.random() - 0.5) * 120, vy: ink !== '#11151f' ? -60 - Math.random() * 90 : 40 + Math.random() * 90, t: 0, col: ink, l: 0.35 + Math.random() * 0.4, s: 1.5 + Math.random() * 3.5 }); }
      c.fillStyle = ink || '#fff'; for (let n = 1; n < T.length; n++) { const B = T[n], A = T[n - 1]; if (!B[2] || !A[2] || Math.hypot(A[0][0] - B[0][0], A[0][1] - B[0][1]) > 190) continue; c.globalAlpha = (ink ? 0.88 : 0.6) * (1 - (now - B[3]) / 0.11) ** (ink ? 0.8 : 1.5); c.beginPath(); for (let u = 0; u <= 6; u++) c.lineTo(...cr(n, 0, u / 6)); for (let u = 6; u >= 0; u--) c.lineTo(...cr(n, 1, u / 6)); c.fill(); }
      c.globalAlpha = 1;
      if (f.s === 'dive' || f.s === 'slash' || Math.abs(f.vx) > 480 && f.s !== 'dead') { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.lineCap = 'round'; for (let n = 0; n < 3; n++) { const y = f.y - 26 - n * 30, x = f.x - f.f * (34 + rnd(n + (this.t * 20 | 0)) * 30); c.beginPath(); c.moveTo(x, y); c.lineTo(x - f.f * 40, y - (f.s === 'dive' ? 44 : 0)); c.stroke(); } }
    }
    debris(c, g, dt) {
      for (const d of this.dec) if (Math.abs(d.x - g.cam) < 700) { c.fillStyle = d.col; el(c, d.x, d.y, d.r * 1.7, Math.max(1.6, d.r * 0.42)); if (d.d) c.fillRect(d.x - 1, d.y, 2.2, d.d); }
      for (const b of this.bodies) if (Math.abs(b.x - g.cam) < 850) c.drawImage(b.k, b.x - Puppet.CX, b.y - Puppet.CY, Puppet.SZ, Puppet.SZ);
      for (const h of this.gibs) {
        h.t += dt; if (h.held) { Art.gib(c, h); if (Math.random() < 0.3) this.blood(h.x, h.y + 8, 1, 0, 0.1); continue; }
        if (h.k === 'half' && h.lie) { const y = Sim.floorAt(h.x); h.y = y === null ? h.y + 500 * dt : y - 7; h.r = -Math.PI / 2 * h.f; if (h.t < 0.9) this.blood(h.x - h.f * 58, h.y, 2, 0, 0.3, 1.8); }
        else if (h.k === 'half') { h.r = Math.min(1.5, Math.max(0, h.t - 0.75) ** 2 * 9) * h.f; if (h.t < 0.75) h.x += h.f * 130 * dt; const y = Sim.floorAt(h.x); h.y = y === null ? h.y + 500 * dt : y; if (h.t < 1) this.blood(h.x, h.y - 56, 2, 0, 0.45, 2.2); }
        else if (!h.rest) { h.vy += 1700 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.r += h.vr * dt; if (Math.random() < 0.6) this.blood(h.x, h.y, 1, 0, 0.25); const y = Sim.floorAt(h.x); if (y !== null && h.vy > 0 && h.y > y - 8 && h.y < y + 50) { h.y = y - 8; this.stain(h.x, y + 1, 7); if (h.vy > 200 && !this.demo) Sound.play('chute'); if (h.vy > 260) { h.vy *= -0.35; h.vx *= 0.6; } else if (Math.abs(h.vx) < 25 || h.k !== 'head') h.rest = true; else { h.vy = 0; h.vx *= 0.96; h.vr = h.vx / 9; } } }
        if (h.k === 'head' && h.t > 0.7) for (const f of g.p) if (f.s === 'free' && f.ground && Math.abs(f.vx) > 250 && Math.abs(f.x - h.x) < 24 && Math.abs(f.y - h.y) < 40) { h.rest = false; h.t = 0.3; h.vx = f.vx * 1.25; h.vy = -380; h.vr = h.vx / 25; Sound.play(this.demo ? '' : 'bonk'); }   // on peut shooter dedans
        if (Math.abs(h.x - g.cam) < 720) Art.gib(c, h);
      }
      this.gibs = this.gibs.filter(h => h.y < 900);
      for (const j of this.jets) { j.t += dt; const f = g.p[j.i], u = 1 - j.t / j.l; if (u > 0 && f.s === 'dead') { const pu = this.pup[j.i]; this.blood(pu.wx0 || f.x, pu.wy0 || f.y - 60, Math.ceil(5 * u), 0, 0.35 + 0.35 * Math.abs(Math.sin(j.t * 17)), 2.6 * u); if (f.ground && Math.random() < 0.5) this.stain(f.x + (Math.random() - 0.5) * 60, f.y + 1, 4 + j.t * 9); } }
      this.jets = this.jets.filter(j => j.t < j.l);
    }
    feathers(c, g, dt) {
      c.lineCap = 'round';
      for (const p of this.fe) { p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const y = Sim.floorAt(p.x); if (y !== null && p.vy > 0 && p.y > y && p.y < y + 60) { p.gone = 1; this.stain(p.x, y + 1, p.s); continue; } if (Math.abs(p.x - g.cam) > 700) continue; c.strokeStyle = p.col; c.lineWidth = p.s * 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); c.stroke(); }
      this.fe = this.fe.filter(p => !p.gone && p.y < 900);
    }
    sparks(c, dt) { for (const p of this.sp) { p.t += dt; const u = p.t / p.l; if (u >= 1) continue; if (p.k === 's') { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = u < 0.4 ? '#fff' : '#ffe27a'; const R = 62 * p.s * (1 - u * 0.5); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? R * 0.34 : R * (i % 4 ? 0.7 : 1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); } else { p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = 1 - u; if (p.k === 'f') { c.fillStyle = '#2a2733'; c.globalAlpha *= 0.7; el(c, p.x, p.y, 12 + u * 22, 11 + u * 19); } else if (p.k === 'e' || p.k === 'b') { c.fillStyle = p.k === 'e' ? '#11151f' : u < 0.25 ? '#fff4dc' : p.col || '#ff8a2c'; el(c, p.x, p.y, p.s * (1 - u * 0.5), p.s * (1 - u * 0.5)); } else if (p.k === 'l') { c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke(); } else { c.fillStyle = '#fff'; c.globalAlpha *= 0.5; el(c, p.x, p.y, 5 + u * 9, 5 + u * 8); } c.globalAlpha = 1; } } this.sp = this.sp.filter(p => p.t < p.l); }
    // Lames bloquées : une jauge penche vers celui qui martèle le plus vite
    lutte(c, g, dt) {
      const L = g.lu; if (!L) { this.lp = 0; return; } const [a, b] = g.p, x = (a.x + b.x) / 2, y = Math.min(a.y, b.y) - 158, G = a.x <= b.x ? 0 : 1, W = 190, h = 16;
      this.lp += ((L.n[G] - L.n[1 - G]) / 7 - this.lp) * Math.min(1, dt * 14); const u = Math.max(0, Math.min(1, 0.5 + this.lp / 2)), col = i => this.pup[i].s.sash;
      if (Math.random() < 0.3) this.star(x, Sim.bladeY(a), 0.25);
      c.save(); c.translate(x, y); c.fillStyle = '#0c0a14'; c.fillRect(-W / 2 - 4, -4, W + 8, h + 8); c.fillStyle = col(G); c.fillRect(-W / 2, 0, W * u, h); c.fillStyle = col(1 - G); c.fillRect(-W / 2 + W * u, 0, W * (1 - u), h); c.fillStyle = '#fff6e0'; c.fillRect(-W / 2 + W * u - 3, -6, 6, h + 12); c.fillRect(-1, h + 4, 2, 5);
      const z = 1 + 0.09 * Math.sin(L.t * 0.75); c.translate(0, -16); c.scale(z, z); c.font = '30px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#0c0a14'; c.strokeText('Martèle Attaque !', 0, 0); c.fillStyle = '#fff6e0'; c.fillText('Martèle Attaque !', 0, 0); c.restore();
    }
    words(c, dt, cam) { for (const w of this.txt) { w.t += dt; const u = w.t / (w.d || (w.d = 1.1 + w.s.length * 0.025)), z = Math.min(1, w.t * 9) * (w.t < 0.2 ? 1.12 : 1); if (u > 1) continue; const lg = w.s.length * 8 + 20, cx = Math.max(cam - 640 + lg, Math.min(cam + 640 - lg, w.x)); c.save(); c.translate(cx, w.y - 26 * u); c.scale(z, z); c.rotate(-0.05); c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; c.font = `${30}px "Grenze Gotisch", Georgia, serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK; c.strokeText(w.s, 0, 0); c.fillStyle = '#f2ebdd'; c.fillText(w.s, 0, 0); c.restore(); } this.txt = this.txt.filter(w => w.t < (w.d || 2)); }
    birds(c, g, dt, t) {                                         // corbeaux, qui s'envolent à l'approche
      for (const b of this.geese) {
        if (Math.abs(b.x - g.cam) > 800) continue;
        for (const f of g.p) if (!b.fly && f.s !== 'dead' && Math.abs(f.x - b.x) < 135 && Math.abs(f.y - b.y) < 150) { b.fly = 0.01; b.f = f.x < b.x ? 1 : -1; b.vx = b.f * (270 + rnd(b.x) * 150); b.vy = -300; if (!this.demo) Sound.play('caw'); }
        if (b.fly) { b.fly += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.fly > 5) b.fly = -999; if (b.fly < 0) continue; }
        c.save(); c.translate(b.x, b.y); c.scale(b.f, 1); const w = Math.sin(t * 19 + b.x), pk = b.fly ? 0 : Math.max(0, Math.sin(t * 1.7 + b.x)) * 4; c.fillStyle = INK;
        c.beginPath(); c.moveTo(-23, -5); c.lineTo(-6, -14); c.quadraticCurveTo(4, -19, 9, -19 + pk); c.quadraticCurveTo(14, -19 + pk, 15, -16 + pk); c.lineTo(23, -13 + pk); c.lineTo(14, -12 + pk); c.quadraticCurveTo(9, -4, -4, -4); c.fill();
        if (b.fly) { c.beginPath(); c.moveTo(6, -13); c.quadraticCurveTo(-2, -13 - w * 24, -20, -14 - w * 34); c.lineTo(-12, -9); c.fill(); } else c.fillRect(0, -5, 1.6, 6);
        c.restore();
      }
    }
    hud(c, g, t, dt0) {
      c.lineJoin = 'round'; c.textAlign = 'center';
      if (this.demo) return;
      // frise de progression
      const x0 = 400, w = 480, X = x => x0 + (x / Sim.GOAL + 1) / 2 * w; c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = 'rgba(29,18,51,.72)'; c.beginPath(); c.moveTo(x0, 34); c.lineTo(x0 + w, 34); c.stroke();
      if (g.lead >= 0) { c.lineWidth = 6; c.strokeStyle = SKIN[g.lead].cape; c.beginPath(); c.moveTo(X(0), 34); c.lineTo(X(Math.max(-Sim.GOAL, Math.min(Sim.GOAL, g.p[g.lead].x))), 34); c.stroke(); }
      for (const D of Sim.DOORS) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(X(D) - 1, 30, 2, 8); }
      for (const f of g.p) if (f.s !== 'dead') { c.fillStyle = INK; el(c, X(f.x), 34, 11, 11); c.fillStyle = SKIN[f.i].cape; el(c, X(f.x), 34, 8, 8); }
      for (const i of [0, 1]) { const s = SKIN[i], x = i ? 1250 : 30, f = g.p[i]; c.textAlign = i ? 'right' : 'left'; c.font = '600 32px "Grenze Gotisch", Georgia, serif'; c.lineWidth = 6; c.strokeStyle = INK; const nm = (this.names && this.names[i]) || s.nom; c.strokeText(nm, x, 42); c.fillStyle = '#fffaf0'; c.fillText(nm, x, 42); c.font = '700 17px "Alegreya Sans", sans-serif'; c.lineWidth = 5; const l = f.w ? Sim.WEAPONS[f.w].nom : 'Mains nues'; c.strokeText(l, x, 66); c.fillStyle = s.plume; c.fillText(l, x, 66);
        if (f.w && f.s !== 'dead') for (let n = 0; n < 3; n++) { c.fillStyle = INK; c.fillRect(i ? x - 46 : x, 76 + n * 9, 46, 6); c.fillStyle = 2 - n === f.st && !Sim.cache(f.x) ? s.plume : 'rgba(255,255,255,.22)'; c.fillRect(i ? x - 45 : x + 1, 77 + n * 9, 44, 4); }
        if (f.w === 'arc' || f.w === 'poignard') { const q = f.w === 'arc' ? 'Flèches : ' + f.ammo : 'Poignards : ' + Math.min(Sim.DAGUES, f.ammo); c.lineWidth = 5; c.strokeText(q, x, 142); c.fillStyle = '#f2ebdd'; c.fillText(q, x, 142); }
        const W = 150, X0 = i ? x - W : x, full = f.sp >= 100; c.fillStyle = INK; c.fillRect(X0 - 2, 108, W + 4, 12); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(X0, 110, W, 8); c.fillStyle = full && Math.sin(t * 12) > 0 ? '#fff' : s.plume; const z = W * f.sp / 100; c.fillRect(i ? X0 + W - z : X0, 110, z, 8);
        if (full && f.w === 'arc') { c.lineWidth = 5; c.strokeText('Attaque + saut !', x, 162); c.fillStyle = '#f2ebdd'; c.fillText('Attaque + saut !', x, 162); }
        else if (full) { const m = g.kat && f.w ? KATA[Sim.garde(g, f)] + ' : attaque + saut' : Sim.SPEC[f.w] ? 'Attaque + saut !' : f.w ? 'Pas de spécial avec cette arme' : 'Trouve une arme'; c.lineWidth = 5; c.strokeText(m, x, 142); c.fillStyle = '#f2ebdd'; c.fillText(m, x, 142); } }
      if (this.manches) for (const i of [0, 1]) for (let n = 0; n < this.manches.but; n++) { const x = 640 + (i ? 1 : -1) * (22 + n * 22); c.fillStyle = INK; el(c, x, 60, 8, 8); c.fillStyle = n < this.manches.v[i] ? SKIN[i].plume : 'rgba(255,255,255,.2)'; el(c, x, 60, 5.4, 5.4); }
      for (const i of [0, 1]) if (this.serie[i] >= 2) { const x = i ? 1250 : 30; c.textAlign = i ? 'right' : 'left'; c.font = '600 30px "Grenze Gotisch", Georgia, serif'; c.lineWidth = 6; c.strokeStyle = INK; const s = '×' + this.serie[i]; c.strokeText(s, x + (i ? -160 : 160), 121); c.fillStyle = SKIN[i].plume; c.fillText(s, x + (i ? -160 : 160), 121); }
      if (this.cri && !this.banner) { const b = this.cri; b.t += dt0; if (b.t > 1.5) this.cri = null; else { const z = b.t < 0.14 ? 1.7 - b.t * 5 : 1, a = Math.min(1, b.t * 9, (1.5 - b.t) * 4); c.save(); c.translate(640, 168); c.scale(z, z); c.globalAlpha = a; c.font = '600 62px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 9; c.strokeStyle = INK; c.strokeText(b.s, 0, 0); c.fillStyle = SKIN[b.i].plume; c.fillText(b.s, 0, 0); c.restore(); c.globalAlpha = 1; } }
      if (this.banner) { const b = this.banner; b.t += dt0; const u = b.t / 1.1; if (u >= 1) this.banner = null; else { const z = Math.min(1, b.t * 8), x = (b.i ? 1 : -1) * (1 - z) * 500; c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; c.fillStyle = World.theme ? '#10131c' : 'rgba(6,4,14,.72)'; c.beginPath();
        if (World.theme) {                                       // coup annoncé d'un trait de pinceau qui se déroule
          const e = Math.min(1, b.t * 5), X = v => b.i ? 1180 - v : 100 + v, L = 1080 * e; for (let n = 0; n <= 36; n++) c.lineTo(X(L * n / 36), 162 - n * 0.4 + rnd(n) * 9 + (n < 2 ? 22 : 0)); for (let n = 36; n >= 0; n--) c.lineTo(X(L * n / 36 + (n > 30 ? rnd(n + 60) * 60 * e : 0)), 252 - n * 0.4 - rnd(n + 90) * 13); c.fill();
          for (let n = 0; n < 9; n++) el(c, X(L + 20 + rnd(n) * 90 * e), 160 + rnd(n + 5) * 92, 2 + rnd(n + 9) * 6, 2 + rnd(n + 9) * 5);
        } else { c.moveTo(0, 168); c.lineTo(1280, 148); c.lineTo(1280, 246); c.lineTo(0, 266); c.fill(); } c.font = '600 88px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.fillStyle = SKIN[b.i].plume; c.fillText(b.s, 640 + x, 236); c.globalAlpha = 1; } }
      if (g.lead >= 0 && g.phase === 'fight') { const d = g.lead ? -1 : 1, s = SKIN[g.lead], b = Math.sin(t * 8) * 9; c.save(); c.translate(640 + d * (520 + b), 200); c.scale(d, 1); c.beginPath(); c.moveTo(-54, -13); c.lineTo(6, -13); c.lineTo(6, -36); c.lineTo(56, 0); c.lineTo(6, 36); c.lineTo(6, 13); c.lineTo(-54, 13); c.closePath(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.fillStyle = s.cape; c.fill(); c.scale(d, 1); c.restore(); }
      
      const T = g.pt / 60; if (g.phase === 'finale' && T > 0.9 && (T < 2.75 || T > 4.6)) { const s = T < 2.75 ? 'Victoire !' : 'Victoire… posthume'; c.font = '600 72px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = INK; c.strokeText(s, g.winner ? 850 : 430, 230); c.fillStyle = '#f2ebdd'; c.fillText(s, g.winner ? 850 : 430, 230); }
      const big =  g.phase === 'intro' ? 'En garde' : g.phase === 'fight' && g.pt < 42 ? 'Tuez !' : null;
      if (big) { c.font = '600 120px "Grenze Gotisch", Georgia, serif'; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = INK; c.strokeText(big, 640, 260); c.fillStyle = '#f2ebdd'; c.fillText(big, 640, 260); }
    }
  }
  window.Renderer = Renderer;
})();
