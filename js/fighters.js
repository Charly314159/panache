/* Duellistes : squelette procédural (cinématique inverse), pans de manteau et écharpe simulés. */
(function () {
  'use strict';
  const { el } = World, INK = '#0d0a10', CX = 180, CY = 230, SZ = 360, RED = '#b00f1b', RED2 = '#7d0912';
  const SKIN = [
    { nom: 'Corvin', skin: '#c99878', coat: '#2b2a33', coat2: '#1b1a22', trim: '#d99a35', leg: '#23222b', leg2: '#16151c', boot: '#100e14', hair: '#141118', sash: '#e0a03a', sash2: '#a86f1f', glove: '#4a3a30', cape: '#e0a03a', plume: '#e8b45c', rim: '#e9c690' },
    { nom: 'Isaure', skin: '#ecc9b0', coat: '#e6dfd2', coat2: '#b3aba6', trim: '#2f7ba3', leg: '#5a5a69', leg2: '#42424f', boot: '#26252e', hair: '#1a1620', sash: '#3489b4', sash2: '#205b7c', glove: '#38353f', cape: '#3489b4', plume: '#7dbbd8', rim: '#ffffff' }
  ];
  const FALL = { head: 46, leg: 44, arm: 46, stab: 34, half: 0 };   // image où le corps s'effondre
  // Angle de la lame par arme et par garde [basse, moyenne, haute]. La pointe reste toujours à la vraie hauteur de coup.
  // Hauteur montrée de la lame, volontairement exagérée par rapport à celle des règles (34, 64, 94) pour se lire de loin
  const VUE = [13, 78, 114], GUARD = { sabre: [0.12, 0, 0.2], fleuret: [0.12, 0, 0.16], katana: [0.14, 0, 0.2], poignard: [0.2, 0, 0.3], deuxmains: [0.12, 0, 0.16] };
  // Gestuelle de frappe : penché, hanches, pieds, bras arrière, saut
  const ATT = {
    fleuret:   { le: 0.74, hx: 27, hy: -26, ax: 68, bx: -27, qx: -30, qy: -58, hop: 0, wind: [-0.3, -14, -50] },   // fente profonde, presque à genoux
    sabre:     { le: 0.44, hx: 14, hy: -42, ax: 48, bx: -30, qx: -36, qy: -86, hop: 5, wind: [-0.34, -10, -52] },   // moulinet
    katana:    { le: 0.56, hx: 20, hy: -31, ax: 63, bx: -31, qx: -40, qy: -60, hop: 0, wind: [0.3, -10, -34] },     // ramassé, puis glissade tranchante
    poignard:  { le: 0.92, hx: 25, hy: -42, ax: 52, bx: -24, qx: -34, qy: -76, hop: 17, wind: [0.5, -12, -33] },    // bond de fauve
    deuxmains: { le: 0.74, hx: 18, hy: -33, ax: 58, bx: -30, qx: -40, qy: -84, hop: 24, wind: [-0.46, -14, -51] },  // saut et écrasement
    poing:     { le: 0.5, hx: 14, hy: -44, ax: 44, bx: -28, qx: -10, qy: -70, hop: 0, wind: [-0.2, -10, -50] }
  };
  // Gestes d'attaque. K : main [x, y, angle] au départ, au passage, à l'impact, en fin de course (e : allonge, h : hauteur). M : corps à l'impact, wind : corps à l'armé
  const GESTE = {
    estoc: (w, st, e, h) => { const bas = st === 0, d = w === 'deuxmains'; return {            // translation : la lame reste droite, tout le corps part derrière elle
      K: [[-26, -h - (bas ? 10 : 2), 0], [18, -h, 0], [72 + e, -h, 0], [74 + e, -h, 0]], droit: 1,
      M: bas ? { le: 1.02, hx: 30, hy: -20, ax: 78, bx: -46, qx: -44, qy: -34, hop: 0 } : { le: d ? 0.8 : 0.72, hx: 30, hy: -36, ax: 70, bx: -44, qx: -46, qy: -78, hop: w === 'poignard' ? 12 : 0 }, wind: [bas ? 0.1 : -0.36, -20, bas ? -32 : -46] }; },
    fend: (w, st, e, h) => ({ K: [[-22, -118, w === 'sabre' ? -3.3 : -2.9], [26, -146, -1.35], [72 + e, -h, 0.02], w === 'deuxmains' ? [58, -34, 0.62] : [50, -44, 1.15]], wind: [-0.42, -14, -56] }),   // du ciel au sol
    dessous: (w, st, e, h) => ({ K: w === 'fleuret' ? [[-20, -22, -0.1], [22, -20, -0.12], [72 + e, -h, -0.05], [70 + e, -h - 26, -0.5]] : [[-36, -34, 2.8], [18, -8, 1.3], [70 + e, -h, 0], [56, -104, -1.2]],   // glissade jambe en avant, la lame remonte du sol
      M: { le: -0.62, hx: 46, hy: -15, ax: 104, bx: -2, qx: -14, qy: -6, hop: 0 }, wind: [0.62, -10, -29] }),
    fouette: (w, st, e, h) => ({ K: [[16, -112, -3.1], [44, -122, -1.5], [72 + e, -h, 0], [60, -84, 0.95]], M: { le: 0.16, hx: 10, hy: -50, ax: 40, bx: -26, qx: -34, qy: -108, hop: 0 }, wind: [-0.12, -6, -54] }),   // coup de fouet du poignet
    revers: (w, st, e, h) => ({ K: [[-18, -92, -3.3], [36, -104, -1.6], [72 + e, -h, 0], [30, -48, 1.7]], M: { le: 0.62, hx: 22, hy: -44, ax: 48, bx: -24, qx: -36, qy: -70, hop: 6 }, wind: [0.1, -8, -44] })
  };
  // Mises à mort : étapes [image, main x, y, angle, penché, hanches x, y, pied avant x, y]
  const FIN = {
    sabre: [[0, 30, -80, -0.4, 0.1, 0, -52, 30, 0], [9, 12, -122, -2.3, -0.15, 6, -54, 54, -20], [16, 8, -126, -2.5, -0.2, 6, -55, 54, -20], [20, 76, -46, 0.75, 0.75, 20, -44, 54, -18], [32, 74, -46, 0.78, 0.7, 20, -44, 54, -18], [46, 40, -70, 0.3, 0.15, 4, -52, 40, 0]],
    fleuret: [[0, 26, -76, 0.3, 0.1, 0, -52, 36, 0], [6, 18, -80, 0.42, -0.05, -2, -50, 44, 0], [10, 48, -46, 0.5, 0.5, 14, -42, 50, 0], [15, 18, -80, 0.42, 0, 0, -48, 48, 0], [20, 50, -46, 0.5, 0.55, 16, -42, 52, 0], [27, 6, -92, 0.42, -0.25, -8, -52, 48, 0], [32, 74, -44, 0.52, 0.85, 28, -30, 66, 0], [44, 72, -45, 0.52, 0.82, 28, -30, 66, 0], [54, 34, -64, 0, 0.1, 0, -52, 30, 0]],
    katana: [[0, 20, -60, 0, 0.1, 0, -48, 30, 0], [9, -6, -46, 2.95, 0.35, 4, -30, 46, 0], [12, -6, -46, 2.95, 0.4, 4, -30, 46, 0], [14, 62, -32, 0.1, 0.55, 20, -31, 60, 0], [36, 66, -42, -0.25, 0.5, 20, -31, 60, 0], [40, 66, -44, -0.28, 0.48, 20, -31, 60, 0], [48, 30, -48, 1.1, 0.1, 4, -46, 34, 0], [58, 26, -56, 0.2, 0.06, 0, -50, 26, 0]],
    poignard: [[0, 22, -84, 0.9, 0.3, 6, -40, 48, 0], [6, 24, -108, 1.2, 0.05, 10, -30, 52, 0], [40, 46, -40, 1.35, 0.8, 14, -28, 52, 0], [48, 46, -44, 1.3, 0.6, 14, -30, 52, 0], [56, 30, -70, 0, 0.2, 0, -48, 28, 0]],
    deuxmains: [[0, 20, -70, -0.4, 0, 0, -52, 30, 0], [12, -6, -126, -2.35, -0.3, -4, -54, 34, 0], [20, -4, -132, -2.45, -0.36, 0, -72, 34, -20], [24, 28, -52, 0.56, 0.68, 14, -36, 50, 0], [32, 28, -51, 0.57, 0.68, 14, -36, 50, 0], [38, 26, -54, 0.55, 0.3, 0, -44, 56, 0], [42, 28, -52, 0.56, 0.55, 8, -38, 56, 0], [48, 22, -58, 0.5, 0.05, -6, -46, 54, 0], [58, 22, -66, -0.2, 0.05, 0, -52, 28, 0]],
    arc: [[0, 26, -70, 0.4, 0, 0, -48, 30, 0], [10, 40, -62, 0.5, 0.05, 4, -30, 42, 0], [26, 40, -62, 0.52, 0, 4, -30, 42, 0], [30, 34, -68, 0.3, -0.12, 2, -31, 42, 0], [46, 26, -70, 0.4, 0, 0, -50, 28, 0]],
    mains: [[0, 30, -70, 0, 0.3, 4, -46, 40, 0], [8, 74, -20, 0, 1.02, 14, -36, 40, 0], [12, 70, -34, 0, 0.9, 14, -38, 40, 0], [16, 76, -16, 0, 1.05, 14, -34, 40, 0], [24, 68, -36, 0, 0.88, 12, -38, 40, 0], [30, 77, -16, 0, 1.08, 14, -33, 40, 0], [36, 40, -112, 0, -0.18, 0, -54, 34, 0], [48, 36, -120, 0, -0.14, 0, -54, 30, 0], [56, 26, -80, 0, 0.1, 0, -52, 24, 0]]
  };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, inout = v => v * v * (3 - 2 * v), out3 = v => 1 - (1 - v) ** 3;
  const lerp = (a, b, t) => a + (b - a) * t;
  const poly = (c, col, a) => { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.fill(); };
  function weapon(c, w, x, y, a, o = {}) {
    if (!w) return; const L = w === 'fleche' ? 46 : Sim.WEAPONS[w].len;
    c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round'; c.lineJoin = 'round';
    const steel = '#dfe6ea', dark = '#8896a0', grip = '#2a1d1a', brass = '#b88a45';
    const line = (x0, y0, x1, y1, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    const curve = (x0, y0, mx, my, x1, y1, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); };
    if (w === 'fleche') { line(-L / 2, 0, L / 2, 0, 1.8, '#4b3a2c'); poly(c, steel, [L / 2 + 8, 0, L / 2 - 2, -3.4, L / 2 - 2, 3.4]); poly(c, '#e9e3d6', [-L / 2 - 5, -4, -L / 2 + 8, 0, -L / 2 - 5, 4]); }
    else if (w === 'arc') {
      const pull = o.pull || 0; c.strokeStyle = '#e8e2d4'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9 - pull * 5, -46 + pull * 4); c.lineTo(-9 - pull * 25, 0); c.lineTo(-9 - pull * 5, 46 - pull * 4); c.stroke();
      c.strokeStyle = '#5b3a24'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(-9 - pull * 5, -46 + pull * 4); c.quadraticCurveTo(9, -27, 2, 0); c.quadraticCurveTo(9, 27, -9 - pull * 5, 46 - pull * 4); c.stroke(); line(3, -7, 3, 7, 6, grip);
      if (o.pull !== undefined) weapon(c, 'fleche', 16 - pull * 25, 0, 0);
    } else if (w === 'fleuret') { line(-15, 0, 0, 0, 4, grip); poly(c, steel, [2, -1.7, L, -0.5, L, 0.5, 2, 1.7]); c.fillStyle = brass; c.beginPath(); c.ellipse(1, 0, 3.6, 8.5, 0, 0, 7); c.fill(); curve(-14, 1, -7, 12, 1, 6, 1.6, brass); }
    else if (w === 'sabre') { line(-13, 0, 0, 0, 4.6, grip); c.fillStyle = steel; c.beginPath(); c.moveTo(1, 3); c.quadraticCurveTo(L * 0.6, 9, L, -5); c.quadraticCurveTo(L * 0.55, -1, 1, -3.4); c.fill(); curve(4, -1.6, L * 0.55, 1.5, L - 4, -4, 1, dark); curve(-14, 0, -8, 14, 3, 5, 2.4, brass); line(2, -6, 2, 6, 2.6, brass); }
    else if (w === 'katana') { line(-25, -1.8, 0, 0, 4.6, '#17131a'); for (let i = 0; i < 4; i++) line(-22 + i * 5.4, -2.8, -20 + i * 5.4, 0.6, 1, '#cfc4ae'); c.fillStyle = steel; c.beginPath(); c.moveTo(2, 2.6); c.quadraticCurveTo(L * 0.6, 7.5, L, -2.4); c.lineTo(L - 5, -3.4); c.quadraticCurveTo(L * 0.55, 1.5, 2, -2.4); c.fill(); curve(4, -1, L * 0.55, 3, L - 6, -2.4, 1, dark); c.fillStyle = brass; c.beginPath(); c.ellipse(1, 0, 2.2, 6, 0, 0, 7); c.fill(); }
    else if (w === 'poignard') { line(-12, 0, 0, 0, 4.6, grip); poly(c, steel, [2, -3.4, L * 0.7, -3, L, 0, L * 0.7, 3, 2, 3.4]); line(4, 0, L - 5, 0, 1, dark); line(1, -6.5, 1, 6.5, 2.8, brass); c.fillStyle = brass; el(c, -13, 0, 2.6, 2.6); }
    else { line(-32, 0, 0, 0, 4.8, grip); poly(c, steel, [2, -4.6, L - 9, -3.2, L, 0, L - 9, 3.2, 2, 4.6]); line(4, 0, L * 0.68, 0, 1.8, dark); line(1, -15, 1, 15, 4, '#767f86'); c.fillStyle = brass; el(c, -34, 0, 4, 4); }
    if (o.gore && L > 20) { c.globalAlpha = 0.9; c.strokeStyle = RED; c.lineWidth = w === 'fleuret' ? 2 : 3.4; c.beginPath(); c.moveTo(L * 0.42, -1); c.lineTo(L * 0.62, 0.5); c.lineTo(L - 4, 0.4); c.stroke(); c.globalAlpha = 1; }
    c.restore();
  }
  // Membre fuselé à deux segments
  function limb(c, x0, y0, x1, y1, l, bend, w0, w1, w2, col) {
    let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1; if (d > l * 1.97) { x1 = x0 + dx / d * l * 1.97; y1 = y0 + dy / d * l * 1.97; dx = x1 - x0; dy = y1 - y0; d = l * 1.97; }
    const h = Math.sqrt(Math.max(0, l * l - d * d / 4)) * bend, mx = (x0 + x1) / 2 - dy / d * h, my = (y0 + y1) / 2 + dx / d * h; seg(c, x0, y0, mx, my, w0, w1, col); seg(c, mx, my, x1, y1, w1, w2, col); return [x1, y1, mx, my];
  }
  function seg(c, x0, y0, x1, y1, a, b, col) { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; a /= 2; b /= 2; poly(c, col, [x0 + nx * a, y0 + ny * a, x1 + nx * b, y1 + ny * b, x1 - nx * b, y1 - ny * b, x0 - nx * a, y0 - ny * a]); el(c, x0, y0, a, a); el(c, x1, y1, b, b); }
  function head(c, s, i, dead, mad) {                             // profil, origine au centre du crâne
    c.fillStyle = s.skin; c.fillRect(-4, 5, 7, 9);
    c.beginPath(); c.moveTo(-7, -8); c.quadraticCurveTo(0, -13, 7, -8); c.lineTo(8.4, -2.4); c.lineTo(11, 1.6); c.lineTo(8.4, 2.8); c.lineTo(8, 6.5); c.quadraticCurveTo(5, 10.5, 1, 9.5); c.lineTo(-6, 4); c.fill();
    let clos = 0; const T = window.Persos && Persos.TETES[s.tete]; if (T) clos = T(c, s, dead, mad); else if (s.look) World.LN.head(c, s, dead, mad);
    c.fillStyle = s.hair;
    if (T || s.look) ; else if (!s.queue) {                                                // chapeau à large bord, bas du visage masqué
      poly(c, s.sash, [-8, 2, 10.5, 2.4, 8.6, 9, 2, 12, -7, 11]); poly(c, s.sash2, [-8, 2, -1, 2.2, -2, 12, -7, 11]);
      c.fillStyle = s.hair; poly(c, s.hair, [-9, -6, -3, -6, -5, 4, -10, 7]); c.beginPath(); c.moveTo(-23, -5.5); c.quadraticCurveTo(0, -11, 25, -5); c.quadraticCurveTo(0, -4.5, -23, -5.5); c.fill(); poly(c, s.hair, [-9.5, -7, -8, -17, 6, -18.5, 9, -7]); poly(c, s.trim, [-9.4, -7.4, -9, -10, 8.4, -10.4, 9, -7.4]);
    } else {                                                      // cheveux tirés, bandeau
      c.beginPath(); c.moveTo(8, -6); c.quadraticCurveTo(6, -14, -2, -13.5); c.quadraticCurveTo(-13, -12, -11, 0); c.lineTo(-7, 5); c.lineTo(-4, -2); c.lineTo(1, -6); c.fill(); poly(c, s.sash, [-11, -5.4, 8.6, -6.6, 8.8, -3.6, -11, -2]);
    }
    if (clos || s.tete === 'bec') return;
    c.strokeStyle = INK; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); if (dead) { c.moveTo(4.4, -1.4); c.lineTo(7.6, 0.8); c.moveTo(7.6, -1.4); c.lineTo(4.4, 0.8); } else { c.moveTo(4, -0.9); c.lineTo(8, 0); } c.stroke();
    if (!dead) { c.beginPath(); c.lineWidth = 1.3; c.moveTo(3.4, mad ? -4.4 : -3.6); c.lineTo(8.6, mad ? -1.8 : -3); c.stroke(); }
  }
  const stump = (c, x, y, r) => { c.fillStyle = RED2; el(c, x, y, r, r * 0.75); c.fillStyle = '#eadfce'; el(c, x, y, r * 0.34, r * 0.3); };
  function gib(c, h) {
    const s = SKIN[h.i]; c.save(); c.translate(h.x, h.y); c.scale(h.f, 1); c.rotate(h.r * h.f);
    if (h.k === 'head') { head(c, s, h.i, h.rest || h.t % 0.5 < 0.12, h.t < 0.3); stump(c, 0, 14, 5); }
    else if (h.k === 'arm') { seg(c, -17, 0, 3, -5, 9, 8, s.coat); seg(c, 3, -5, 21, 2, 8, 6, s.coat); c.fillStyle = s.glove; el(c, 23, 3, 4.6, 4.2); stump(c, -18, 0, 5); }
    else if (h.k === 'leg') { seg(c, -20, 0, 2, -5, 12, 9, s.leg); seg(c, 2, -5, 22, 2, 9, 7, s.boot); poly(c, s.boot, [19, -2, 26, -9, 29, -8, 26, 6, 19, 6]); stump(c, -21, 0, 6); }
    else { const run = h.t < 0.75 ? Math.sin(h.t * 24) * 20 : 0; for (const [x, cl] of [[-13 + run, s.leg2], [11 - run, s.leg]]) { seg(c, 0, -52, x * 0.8 + 3, -28, 14, 10, cl); seg(c, x * 0.8 + 3, -28, x, -5, 10, 7, s.boot); poly(c, s.boot, [x - 5, -8, x + 5, -8, x + 13, 0, x - 5, 0]); } poly(c, s.coat, [-10, -61, 10, -60, 15, -40, 0, -44, -15, -40]); poly(c, s.sash, [-10, -60, 10, -59, 10, -53, -10, -54]); stump(c, 0, -61, 9); }
    c.restore();
  }
  class Puppet {
    constructor(i) { this.i = i; this.s = SKIN[i]; this.cv = document.createElement('canvas'); this.sil = document.createElement('canvas'); this.pose = null; this.ph = 0; this.sq = 1; this.f = i ? -1 : 1; this.fresh(); }
    fresh() { this.rot = 0; this.cut = null; this.arrow = false; this.lie = false; this.back = false; this.stuck = null; this.spines = this.leaks = 0; this.lost = {}; this.bow = this.look = false; this.pal = false; this.tr = []; this.gore = 0; this.dead = false; this.tail = this.scarf = null; }
    target(f, t) {
      const h = f.crouch ? 34 : Sim.STANCE_H[f.st], b = Math.sin(t * 2.6 + this.i * 2), run = Math.min(1, Math.max(0, (Math.abs(f.vx) - 60) / 300)), two = f.w === 'katana' || f.w === 'deuxmains', bow = f.w === 'arc';
      const P = { hx: -3, hy: -53 + b * 0.8, le: 0.1, ax: 21, ay: 0, bx: -22, by: 0, px: 36, py: -h, pa: 0, qx: -25, qy: -84 + b * 2, hd: 0, nr: 0 };
      const guard = () => { const L = Sim.WEAPONS[f.w].len, a = (f.crouch ? 0.1 : GUARD[f.w][f.st]) + Math.sin(t * 2.6 + this.i) * 0.015; return [36 + L * (1 - Math.cos(a)) - (two ? 5 : 0), -(f.crouch ? 18 : VUE[f.st]) - L * Math.sin(a), a]; };
      if (f.w && !bow) { [P.px, P.py, P.pa] = guard();
        // Maintien du corps propre à chaque arme
        if (f.w === 'fleuret') { P.le = 0.02; P.ax = 25; P.bx = -21; P.qx = -27; P.qy = -104 + b * 2; }
        else if (f.w === 'sabre') { P.le = 0.08; P.qx = -17; P.qy = -60; }
        else if (f.w === 'poignard') { P.le = 0.3; P.hy = -46 + b; P.ax = 24; P.bx = -25; P.qx = 20; P.qy = -76 + b * 2; P.hd = -0.12; }
        else if (f.w === 'katana') { P.le = 0.06; P.hy = -49 + b * 0.8; P.ax = 24; P.bx = -27; }
        else { P.le = f.st === 2 ? -0.02 : 0.2; P.hy = -48 + b * 0.8; P.ax = 25; P.bx = -30; }
        // Trois silhouettes bien distinctes : basse ramassée et large, moyenne droite, haute dressée lame au-dessus de la tête
        if (f.st === 0) { P.hy = -35 + b * 0.5; P.ax = 39; P.bx = -47; P.le = 0.62; P.hd = -0.3; P.qx = -34; P.qy = -72 + b * 2; }
        else if (f.st === 1) { P.hy = -53 + b * 0.8; P.ax = 19; P.bx = -21; P.le = 0.03; }
        else { P.hy = -58 + b * 0.5; P.ax = 11; P.bx = -15; P.le = -0.12; P.hd = 0.06; P.qx = 30; P.qy = -80 + b * 2; } }
      if (!f.w) { P.px = 25 + b * 2; P.py = -84; P.qx = 15; P.qy = -76 - b * 2; }
      if (bow) { P.px = 26; P.py = -h * 0.55 - 22; P.pa = 0.5; P.qx = 4; P.qy = -60; }
      if (f.raised) { P.px = -30; P.py = -108; P.pa = -0.3; P.le = -0.32; P.hy = -50; P.ax = 28; P.bx = -24; P.qx = 46; P.qy = -98; P.hd = 0.1; }
      if (f.s === 'free' && f.ground && run > 0) {
        const step = run < 0.75 && f.w ? 0.62 : 1, c1 = Math.cos(this.ph), s1 = Math.sin(this.ph), st = (14 + run * 25) * step, back = f.vx * f.f < 0 ? -1 : 1;
        const pose = f.w && !bow && step < 1, off = pose ? [20, 12, 6][f.st] : step < 1 ? 12 : 0, le0 = P.le; P.ax = off + c1 * st * back; P.ay = -Math.max(0, -s1) * (8 + run * 22) * step; P.bx = -off - c1 * st * back; P.by = -Math.max(0, s1) * (8 + run * 22) * step; P.hy = (step < 1 ? P.hy : -52) - Math.abs(s1) * 4 * run; P.le = back > 0 ? 0.1 + run * 0.32 * step : -0.05; P.qx = -16 - c1 * 18 * run; P.qy = -66 + s1 * 6; P.hd = -P.le * 0.5; if (pose) P.le = le0 + (back > 0 ? 0.1 : -0.08) * run;
        if (this.dem > 0 && back < 0) {                         // demi-tour lancé : on dérape, pied planté, déjà penché vers l'autre côté
          const q = Math.min(1, Math.abs(f.vx) / 330); this.skid = q > 0.3; P.ax = lerp(P.ax, 10, q); P.ay = 0; P.bx = lerp(P.bx, -46, q); P.by = 0; P.hy = lerp(P.hy, -37, q); P.le = lerp(P.le, 0.62, q); P.hd = -0.3 * q; if (!f.w) { P.px = 34; P.py = -52; } P.qx = -44; P.qy = -88; }
      }
      if (this.s.vif && f.s === 'free' && f.ground && !f.crouch && run < 0.3) {   // incapable de tenir en place
        const z = Math.abs(Math.sin(t * 13)), k = Math.floor(t * 1.7) % 4; P.hy += 3 - z * 7; P.ay = k === 1 ? -Math.abs(Math.sin(t * 26)) * 7 : 0; P.by = k === 3 ? -Math.abs(Math.sin(t * 26)) * 9 : 0; P.hd += Math.sin(t * 31) * 0.05 + (k === 2 ? -0.3 : k === 0 ? 0.16 : 0); P.px += Math.sin(t * 37) * 1.3; P.py += Math.sin(t * 29) * 1.1; if (f.w !== 'katana' && f.w !== 'deuxmains') { P.qx += Math.sin(t * 22) * 7; P.qy += Math.cos(t * 19) * 6; }
      }
      if (f.crouch) { P.hy = -28; P.le = 0.62; P.ax = 27; P.bx = -25; P.hd = -0.4; P.qy = -44; P.qx = -30; if (!f.w) { P.hy = -24; P.le = 0.95; P.px = 24; P.py = -7; P.qx = -14; P.qy = -34; P.hd = -0.2; } }
      if (!f.ground && f.s === 'free') { const up = f.vy < 0; P.hy = -58; P.ax = up ? 20 : 13; P.ay = up ? -30 : -6; P.bx = up ? -20 : -22; P.by = up ? -4 : -22; P.qx = -28; P.qy = up ? -70 : -112; P.le = 0.14; if (f.vault) { P.hy = -60; P.le = 0.75; P.ax = 20; P.ay = -40; P.bx = 2; P.by = -34; P.px = 34; P.py = -66; P.pa = 0.5; P.qx = 18; P.qy = -52; P.hd = 0.3; } }
      // Porte fermée devant : la lame se redresse au lieu de traverser le battant ; la main garde la hauteur de la garde
      if (f.w && !bow && f.s === 'free' && !f.raised && this.mur < 52 + Sim.WEAPONS[f.w].len) {
        const k = inout(clamp01((52 + Sim.WEAPONS[f.w].len - this.mur) / 34)); P.px = lerp(P.px, 12, k); P.py = lerp(P.py, f.crouch ? -40 : [-52, -72, -92][f.st], k); P.pa = lerp(P.pa, -1.62, k);
      }
      // Pleine course : la lame part derrière, on voit que la garde ne protège plus. Même seuil que la règle (Sim.court)
      const file = Sim.court(f) && !f.raised && !f.blk;
      if (file && f.w && !bow && !this.s.look) { const m = Math.cos(this.ph) * 5; if (f.w === 'deuxmains') { P.px = 14 + m * 0.5; P.py = -80; P.pa = -2.72; } else { P.px = -16 + m; P.py = -58; P.pa = f.w === 'poignard' ? 2.5 : 2.86; } P.le = 0.5; P.hd = -0.25; }
      // Course ninja (thème manga) : buste plongé, bras tendus derrière
      if (this.s.look && (file || !f.ground && f.s === 'free' && !f.raised && !f.vault && !f.blk && f.vx * f.f > 340 && this.pose && this.pose.nr > 0.3)) {
        const w = Math.sin(this.ph * 2) * 1.5; P.nr = 1; P.le = 0.8; P.hd = -0.42; if (f.ground) P.hy = -49 - Math.abs(Math.sin(this.ph)) * 3;
        const x = P.hx + Math.sin(P.le) * 38, y = P.hy - Math.cos(P.le) * 38; P.px = x - 45; P.py = y + 1 + w; P.qx = x - 50; P.qy = y - 8 - w; P.pa = bow ? -0.25 : -2.98;
      }
      if (f.s === 'attack') {                                     // coup continu : armé, frappe, retour en garde
        const w = Sim.timing(f), cutting = f.w && w.sweep > 0, far = f.k === 1 ? 1 : 0, G = [P.px, P.py, P.pa, P.le, P.hx, P.hy, P.ax, P.bx, P.qx, P.qy];
        const t0 = w.wu * 0.5, u = clamp01(f.t / t0), v = clamp01((f.t - t0) / (w.wu - t0 + 1))   /* la lame arrive pile à l'impact */, r = inout(clamp01((f.t - w.wu - w.act - 1) / w.rec)), M = { ...(ATT[f.w] || ATT.poing), ...(f.w ? GESTE[Sim.coup(f).geste](f.w, f.st, 0, 0).M : null) }, ext = f.w ? w.reach - 72 - Sim.WEAPONS[f.w].len - w.plus * 0.4 : 0;
        // [main x, y, angle] : départ, passage, impact, fin de course
        const Q = f.w ? GESTE[Sim.coup(f).geste](f.w, f.st, ext, h) : null, K = Q ? Q.K : [[6, -h - 4, 0], [40, -h, 0], [72 + ext + far * 14, -86, 0], [70 + ext + far * 14, -84, 0]];
        const q = (i, z) => { const [a, b1, c1] = [K[0][i], K[1][i], K[2][i]]; return (1 - z) ** 2 * a + 2 * (1 - z) * z * b1 + z * z * c1; };
        const hit = [0, 0, 0, M.le + (f.el || 0) * 0.1 + far * 0.03, M.hx + (f.el || 0) * 10, M.hy + far * 3, M.ax + far * 5, M.bx - (f.el || 0) * 8, M.qx, M.qy];
        const wa = Q ? Q.wind : M.wind, wind = [0, 0, 0, wa[0], wa[1], wa[2], 16, -26, -30, -92];
        for (const [n, i] of [['le', 3], ['hx', 4], ['hy', 5], ['ax', 6], ['bx', 7], ['qx', 8], ['qy', 9]]) P[n] = v > 0 ? lerp(lerp(wind[i], hit[i], out3(v)), G[i], r) : lerp(G[i], wind[i], inout(u));
        const ps = ['px', 'py', 'pa']; for (let i = 0; i < 3; i++) { if (v <= 0) P[ps[i]] = lerp(G[i], K[0][i], inout(u)); else { const z = out3(v), end = clamp01((f.t - w.wu - w.act * 0.7) / (w.act * 0.3 + w.rec * 0.35)); P[ps[i]] = lerp(lerp(q(i, z), K[3][i], inout(end)), G[i], inout(clamp01((r - 0.25) / 0.75))); } }
        const air = clamp01((f.t - t0) / (w.wu - t0 + (f.w === 'poignard' ? w.act : 2))), hop = Math.sin(air * Math.PI) * M.hop; P.hy -= hop; P.ay = -hop - (v > 0 && v < 0.6 ? 7 * (1 - v) : 0); P.by = -hop * 0.8; P.hd = -P.le * 0.6;
        const T = f.w && this.cible;                              // la lame va au corps visé : bras retenu de près, tendu de loin, main montée ou baissée à sa hauteur
        if (T && T.d > -16 && T.d < w.reach + 30) {
          const e = this.s.vif ? Sim.PETIT : 1, L = Sim.WEAPONS[f.w].len / e, d = T.d / e, z = out3(v) * (1 - inout(clamp01(r * 2))), x = P.px + L < d - 4 ? Math.min(P.px + 30, d - 4 - L) : Math.min(P.px, Math.max(-16, d - 10)), dx = (x - P.px) * z, m = Math.min(1, Math.max(0, -dx) / 90);
          const y = Math.max(T.haut / e + 14, Math.min(T.bas / e - 10, P.py)); P.py += Math.max(-46, Math.min(46, y - P.py)) * z; P.px += dx;
          P.hx += dx * 0.55; P.ax += dx * 0.45; P.le *= 1 - 0.75 * m; P.hy += (-46 - P.hy) * 0.5 * m;
        }
      }
      if (f.s === 'throw') {                                      // élan du corps entier puis bras lancé vers l'avant
        const T = f.w && f.t < 40 && Sim.THROW[f.w], big = f.w === 'deuxmains', u = T ? inout(clamp01(f.t / T.wu)) : 1, r = T ? 0 : clamp01((f.t - 40) / 14);
        if (T) Object.assign(P, f.w === 'fleuret' ? { px: lerp(P.px, -26, u), py: lerp(P.py, -106, u), pa: lerp(P.pa, 0.02, u) } : f.w === 'poignard' ? { px: lerp(P.px, -14, u), py: lerp(P.py, -116, u), pa: lerp(P.pa, -2.4, u) } : { px: lerp(P.px, big ? -18 : -24, u), py: lerp(P.py, big ? -112 : -104, u), pa: lerp(P.pa, -2.75, u) }, { le: lerp(P.le, big ? -0.5 : -0.34, u), hx: lerp(P.hx, -13, u), ax: lerp(P.ax, 32, u), ay: -Math.sin(u * 3.1) * 14, bx: -26, qx: lerp(P.qx, 36, u), qy: lerp(P.qy, -92, u), hd: 0.1 });
        else { const k = inout(r), a = Math.min(1, r * 5); Object.assign(P, { px: lerp(lerp(40, 66, a), 26, k), py: lerp(lerp(-108, -78, a) + a * 22 * r, -80, k), le: lerp(0.62, 0.12, k), hx: lerp(18, -2, k), hy: lerp(-42, -52, k), ax: lerp(46, 21, k), bx: lerp(-30, -22, k), by: -Math.sin((1 - k) * 1.5) * 12, qx: lerp(-40, 10, k), qy: lerp(-70, -76, k), hd: lerp(-0.3, 0, k) }); }
      }
      if (f.s === 'spec') {
        const W = Sim.specOf(f) || Sim.SPEC.katana, n = f.t, j = n < W.wu ? Math.sin(n * 2.1) * 1.3 * (n / W.wu) : 0, u = inout(clamp01(n / 12)), v = out3(clamp01((n - W.wu + 1) / 4)), G = { ...P };
        if (f.w === 'deuxmains') { const e = inout(clamp01((n - 50) / 16)); const A = { px: -6, py: -128, pa: -2.45, le: -0.36, hx: -6, hy: -56, ax: 32, ay: 0, bx: -26, by: 0, qx: -20, qy: -90, hd: 0.1 }, B = { px: 44, py: -40, pa: 0.42, le: 0.86, hx: 16, hy: -30, ax: 52, ay: 0, bx: -34, by: 0, qx: 20, qy: -40, hd: -0.3 }; for (const k in A) P[k] = lerp(lerp(lerp(G[k], A[k], u), B[k], v), G[k], e); P.px += j; }
        else if (f.w === 'fleuret') {                             // salut, puis rafale d'estocs à toutes les hauteurs
          const k = n - W.wu, i = Math.floor(k / 4), z = Math.abs((k % 4) / 2 - 1), h = 46 + (i * 23) % 52, e = k > W.act ? inout(clamp01((k - W.act) / 20)) : 0;
          const A = { px: 14, py: -92, pa: -1.5, le: -0.12, hx: -8, hy: -52, ax: 18, ay: 0, bx: -26, by: 0, qx: -28, qy: -96, hd: 0.05 }, B = { px: lerp(34, 82, z), py: -h, pa: (h - 70) * 0.004, le: lerp(0.3, 0.6, z), hx: lerp(8, 18, z), hy: -36, ax: 56, ay: 0, bx: -34, by: 0, qx: -40, qy: -88, hd: -0.25 };
          for (const m in A) P[m] = lerp(k <= 0 ? lerp(G[m], A[m], u) : B[m], G[m], e); }
        else if (f.w === 'sabre') { const k = n - W.wu, e = inout(clamp01((k - W.act) / 18)), A = { px: -22, py: -74, pa: -2.9, le: 0.2, hx: -4, hy: -42, ax: 28, ay: 0, bx: -26, by: 0, qx: 30, qy: -80, hd: 0 }, B = { px: 62, py: -70 + Math.sin(k * 0.3) * 26, pa: 0, le: 0.12, hx: 0, hy: -46, ax: 20, ay: 0, bx: -20, by: 0, qx: -44, qy: -84, hd: 0 }; for (const m in A) P[m] = lerp(lerp(lerp(G[m], A[m], u), B[m], v), G[m], e); }
        else if (f.w === 'poignard') { const k = n - W.wu, z = out3(clamp01((k - 15) / 4)), e = inout(clamp01((n - 48) / 14)), A = { px: 14, py: -78, pa: -1.5, le: 0.1, hx: 0, hy: -44, ax: 16, ay: 0, bx: -16, by: 0, qx: 12, qy: -70, hd: 0.2 }, B = { px: 16, py: -134, pa: 0.9, le: -0.1, hx: 0, hy: -56, ax: 20, ay: 0, bx: -18, by: 0, qx: 34, qy: -86, hd: 0.1 }, C = { px: 46, py: -62, pa: 0.8, le: 0.6, hx: 10, hy: -44, ax: 34, ay: 0, bx: -26, by: 0, qx: 38, qy: -80, hd: -0.1 }; for (const m in A) P[m] = lerp(k <= 0 ? lerp(G[m], A[m], u) : lerp(B[m], C[m], z), G[m], e); }
        else if (f.w === 'arc') { const e = inout(clamp01((n - W.wu - 8) / 14)), A = { px: 20, py: -104, pa: -1.2, le: -0.3, hx: -4, hy: -42, ax: 28, ay: 0, bx: -28, by: 0, hd: -0.55 }; for (const m in A) P[m] = lerp(lerp(G[m], A[m], u), G[m], e); P.px += j * 0.6; }
        else if (f.kv === 0) {                                    // marée d'encre : lame rasante, puis grand balayage vers le haut
          const e = inout(clamp01((n - 42) / 16)), A = { px: -18, py: -34, pa: 2.75, le: 0.62, hx: -4, hy: -27, ax: 36, ay: 0, bx: -34, by: 0, qx: -26, qy: -32, hd: -0.35 }, B = { px: 56, py: -98, pa: -1.0, le: 0.12, hx: 14, hy: -38, ax: 52, ay: 0, bx: -36, by: 0, qx: 40, qy: -90, hd: -0.1 }; for (const m in A) P[m] = lerp(lerp(lerp(G[m], A[m], u), B[m], v), G[m], e); P.hx += j; }
        else if (f.kv === 2) {                                    // lune fendue : ramassé, bond lame au-dessus de la tête, puis abattue
          const k = n - W.wu, q = out3(clamp01(k / 8)), d = f.ground ? 1 : clamp01((f.vy - 40) / 420), r = f.ground && k > 4 ? out3(clamp01((k - W.act + 1) / 5)) : 0, e = inout(clamp01((k - W.act - 12) / 16));
          const A = { px: 0, py: -52, pa: 2.5, le: 0.55, hx: -4, hy: -27, ax: 30, ay: 0, bx: -30, by: 0, qx: -10, qy: -50, hd: -0.4 }, B = { px: -10, py: -128, pa: -2.5, le: -0.3, hx: -4, hy: -60, ax: 26, ay: -40, bx: -20, by: -16, qx: -22, qy: -120, hd: 0.15 }, C = { px: 60, py: -70, pa: 0.5, le: 0.6, hx: 6, hy: -56, ax: 30, ay: -22, bx: -34, by: -26, qx: 40, qy: -76, hd: -0.3 }, D = { px: 56, py: -32, pa: 0.38, le: 0.85, hx: 12, hy: -30, ax: 50, ay: 0, bx: -36, by: 0, qx: 36, qy: -36, hd: -0.35 };
          for (const m in A) P[m] = k <= 0 ? lerp(G[m], A[m], u) : lerp(lerp(lerp(lerp(A[m], B[m], q), C[m], d), D[m], r), G[m], e); if (k <= 0) P.hx += j; }
        else { const e = inout(clamp01((n - 62) / 22)); const A = { px: -8, py: -46, pa: 2.95, le: 0.46, hx: 2, hy: -29, ax: 40, ay: 0, bx: -30, by: 0, qx: -20, qy: -44, hd: -0.2 }, B = { px: 64, py: -46, pa: -0.12, le: 0.6, hx: 18, hy: -29, ax: 60, ay: 0, bx: -36, by: 0, qx: -40, qy: -60, hd: -0.3 }, C = { px: 14, py: -52, pa: 1.2, le: 0, hx: 0, hy: -54, ax: 14, ay: 0, bx: -14, by: 0, qx: -8, qy: -52, hd: 0.2 }; for (const k in A) P[k] = lerp(lerp(lerp(G[k], A[k], u), B[k], v), C[k], e); P.hx += j; }
      }
      if (f.s === 'doom' && f.dm < Sim.DOOM) { const q = Math.sin(f.t * 1.57), r = Math.cos(f.t * 2.3); Object.assign(P, { le: -0.2 + q * 0.12, px: 20 + r * 12, py: -96 + q * 14, pa: -0.9, qx: -24 - q * 10, qy: -104 + r * 14, hy: -53, hx: -4 + q * 3, ax: 12, ay: 0, bx: -15, by: 0, hd: -0.3 + r * 0.2 }); }
      else if (f.s === 'doom') { const q = f.t > 26 ? Math.sin(f.t * 1.6) * 2 : 0; Object.assign(P, { le: 0.04 + q * 0.01, px: 26, py: -58 + q, pa: 0.7, qx: -14, qy: -62, hy: -54, ax: 13, ay: 0, bx: -13, by: 0, hd: f.t > 24 ? 0.55 : 0 }); }   // baisse les yeux vers la coupure
      if (f.s === 'air' || f.s === 'land') {                      // coup sauté : armé au-dessus, abattu en tombant, réception fléchie
        const A = Sim.AIR[f.w] || { wu: 4, rec: 10 }, K = f.w === 'fleuret' ? [[2, -98, 0.35], [66, -60, 0.66], [62, -46, 0.4]] : f.w === 'poignard' ? [[8, -134, 0.7], [44, -58, 1.12], [42, -40, 1.0]] : [[-14, -126, -2.55], [60, -72, 0.3], [50, -32, 0.42]];
        const u = f.s === 'land' ? 1 : inout(clamp01(f.t / (A.wu * 0.6))), v = f.s === 'land' ? 1 : out3(clamp01((f.t - A.wu * 0.6) / (A.wu * 0.4 + 3))), e = f.s === 'land' ? 1 : 0, r = f.s === 'land' ? inout(clamp01((f.t - A.rec * 0.45) / (A.rec * 0.55))) : 0, G = { ...P };
        const p = n => v > 0 ? lerp(lerp(K[0][n], K[1][n], v), K[2][n], e) : lerp([G.px, G.py, G.pa][n], K[0][n], u);
        Object.assign(P, { px: p(0), py: p(1) - (v > 0 && v < 1 && f.w !== 'fleuret' ? Math.sin(v * 3.1) * 26 : 0), pa: p(2), le: lerp(lerp(-0.34, 0.62, v), 0.58, e), hx: lerp(-4, 2, v), hy: lerp(-62, -36, e), ax: lerp(lerp(16, 30, v), 34, e), ay: lerp(-34, 0, e), bx: lerp(lerp(-14, -34, v), -30, e), by: lerp(-30, 0, e), qx: lerp(-30, -44, v), qy: lerp(-104, -88, v), hd: -0.25 });
        if (f.s === 'air' && Sim.AIR[f.w] && f.t > A.wu * 0.6) {      // la lame tombe exactement où la règle frappe
          const e = this.s.vif ? Sim.PETIT : 1, a = (Sim.penche(f, Math.floor(f.t)) + (Sim.penche(f, Math.ceil(f.t)) - Sim.penche(f, Math.floor(f.t))) * (f.t % 1)) * Math.PI / 18, k = clamp01((f.t - A.wu * 0.6) / (A.wu * 0.4)), b = clamp01((a + 0.9) / 2);
          const B = { px: Math.cos(a) * 34, py: -Sim.AXE / e + Math.sin(a) * 34, pa: a, le: lerp(0.05, 0.55, b), hx: -3, hy: lerp(-58, -49, b) }; for (const n in B) P[n] = lerp(P[n], B[n], k);
        }
        if (r) for (const n in G) P[n] = lerp(P[n], G[n], r);
      }
      if (f.blk > 0 && f.s === 'free' && f.w && !bow) {             // la garde arrête un coup : la lame va le chercher puis revient
        const u = Math.sin(clamp01(f.blk / 16) * 2.2), z = f.bz;
        if (z === 2) { P.py -= 20 * u; P.px -= 12 * u; P.pa = lerp(P.pa, -0.75, u); P.le -= 0.2 * u; P.hy += 7 * u; P.hd -= 0.25 * u; }
        else if (z === 1) { P.px -= 9 * u; P.py -= 6 * u; P.pa = lerp(P.pa, -0.95, u); P.le -= 0.2 * u; P.hx -= 6 * u; }
        else { P.px -= 6 * u; P.py = lerp(P.py, -46, u); P.pa = lerp(P.pa, 0.72, u); P.le += 0.1 * u; P.hy += 8 * u; P.hx -= 5 * u; }
      }
      if (Sim.salto(f)) { const v = this.s.vif ? Sim.PETIT : 1; Object.assign(P, { hx: -4, hy: -58, le: 0.28, ax: 18, ay: -34, bx: -4, by: -28, px: 34, py: -Sim.AXE / v, pa: 0, qx: -22, qy: -78, hd: 0.2 }); }   // salto : la lame part du centre de rotation, comme dans la règle
      if (f.s === 'bloc') {                                      // garde tenue : ramassé derrière la lame dressée, l'autre main en appui dessus
        const k = f.bq ? f.bq / Sim.BLOC.sortie : 1, z = f.blk > 0 ? f.blk / 16 : 0, m = Math.min(1, Math.abs(f.vx) / 90), q = Math.sin(this.ph), L = f.w ? Sim.WEAPONS[f.w].len : 30, a = -1.22 + [0.16, 0, -0.12][f.st], x = 25 - z * 9, y = [-44, -52, -60][f.st], e = Math.min(L * 0.55, 30);
        const B = { hy: -43 + z * 3, hx: -5 - z * 5, le: 0.2 - z * 0.24, ax: 24 + q * 9 * m, bx: -27 - q * 9 * m, ay: -Math.max(0, -Math.cos(this.ph)) * 6 * m, by: -Math.max(0, Math.cos(this.ph)) * 6 * m, px: x, py: y, pa: a - z * 0.14, qx: x + Math.cos(a) * e, qy: y + Math.sin(a) * e, hd: 0.12 };
        for (const n in B) P[n] = lerp(P[n], B[n], k);
      }
      if (f.s === 'aim') { P.px = 38; P.py = -h; P.pa = 0; P.le = -0.08; P.ax = 26; P.bx = -26; P.hy = f.st ? -50 : -34; }
      if (f.s === 'dive') { P.hy = -60; P.le = -0.5; P.ax = 42; P.ay = -8; P.bx = -4; P.by = -42; P.px = 8; P.py = -112; P.pa = -0.9; P.qx = -42; P.qy = -100; P.hd = 0.3; }
      if (f.s === 'slide') { P.hy = -17; P.le = -0.95; P.ax = 54; P.ay = -7; P.bx = 24; P.by = -2; P.px = -8; P.py = -56; P.pa = -0.5; P.qx = -46; P.qy = -5; P.hd = 0.7; }
      if (f.s === 'slash') {                                      // fauchage : buste relevé, lame au ras du sol
        const W = Sim.SLASH, v = out3(clamp01((f.t - 1) / (W.wu + 3))), e = inout(clamp01((f.t - W.wu - W.act) / W.rec)), cut = Sim.WEAPONS[f.w].sweep > 0, m = Math.sin(v * 3.1);
        Object.assign(P, { hy: lerp(-19, -40, e), hx: -4, le: lerp(lerp(-0.7, 0.12, v), 0.3, e), ax: lerp(52, 28, e), ay: -5 * (1 - e), bx: lerp(-20, -26, e), by: 0, px: cut ? lerp(-26, 48, v) : lerp(8, 60, v), py: cut ? lerp(-52, -21, v) - m * 14 : lerp(-34, -23, v), pa: cut ? lerp(-2.7, 0.1, v) : 0.04, qx: -40, qy: lerp(-14, -50, e), hd: 0.15 });
      }
      if (f.s === 'lutte') { const q = Math.sin(f.t * 1.3) * 1.6; P.le = 0.42; P.hd = -0.16; P.hy = -46; P.ax = 30; P.bx = -36; P.px = 34 + q; P.py = -h - 6; P.pa = -0.32 + q * 0.02; P.qx = 28 + q; P.qy = -h + 2; }
      if (f.s === 'stun' && !bow) { P.le = -0.24; P.hd = -0.1; P.px = 20; P.py = -h - 10; P.pa = -0.5; P.hx = -8; }
      if (f.s === 'down') { P.hy = -12; P.hx = -6; P.le = -1.45; P.ax = 42; P.ay = -5; P.bx = 46; P.by = -2; P.px = -46; P.py = -4; P.qx = -34; P.qy = -3; P.hd = 0.1; if (f.t > 34) { P.le = -0.3; P.hy = -28; P.ax = 20; P.ay = 0; P.bx = -22; P.by = 0; } }
      if (f.s === 'hang') { const w = Math.sin(t * 3.4) * 5; Object.assign(P, { hx: -5, hy: -46, le: 0.04, ax: 4 + w, ay: -2, bx: -9 + w * 0.6, by: 3, qx: 16, qy: (f.ly - f.y) - 2, px: 0, py: -58, pa: 1.25, hd: -0.35 }); }
      if (f.s === 'climb') { const u = clamp01(f.t / Sim.CLIMB), ex = (f.lx - f.x) * f.f + 8, ey = f.ly - f.y, k = inout(clamp01(u * 1.5)); Object.assign(P, { hx: -4 + k * 4, hy: -48 + k * 12, le: 0.15 + Math.sin(u * 3.1) * 0.75, ax: 6 + k * 14, ay: -Math.sin(u * 3.1) * 34, bx: -10 - k * 8, by: -Math.sin(u * 3.1) * 6, qx: ex + 3, qy: ey - 3, px: ex + 14, py: ey - 7, pa: -0.15, hd: -0.3 }); }
      if (f.s === 'exec') {
        const K = FIN[f.w || 'mains']; let i = 0; while (i < K.length - 2 && f.t >= K[i + 1][0]) i++;
        const A = K[i], B = K[i + 1], z = clamp01((f.t - A[0]) / (B[0] - A[0])), e = B[0] - A[0] < 6 ? z * z : inout(z), m = A.map((v, n) => lerp(v, B[n], e));
        Object.assign(P, { px: m[1], py: m[2], pa: m[3], le: m[4], hx: m[5], hy: m[6], ax: m[7], ay: m[8], bx: -20, by: 0, qx: -26, qy: -72, hd: 0.25 });
        if (f.w === 'poignard' && f.t > 6 && f.t < 40) { const q = (f.t - 10) / 6, dn = f.t < 10 ? inout((f.t - 6) / 4) : 0.5 + 0.5 * Math.cos(q * Math.PI * 2); P.px = lerp(24, 46, dn); P.py = lerp(-106, -38, dn); P.pa = lerp(1.15, 1.36, dn); P.le = lerp(0.1, 0.82, dn); P.qx = 40; P.qy = -30; P.bx = -4; }
        if (f.w === 'fleuret') { P.qx = -34; P.qy = -84; } if (!f.w) { P.qx = P.px - 8; P.qy = P.py + 3; P.bx = -14; } if (f.w === 'sabre') P.hd = 0.35;
      }
      if (f.s === 'pin' || f.s === 'dead' && this.lie) {               // au sol : supplie, se débat, puis plus rien
        const z = f.s === 'pin' ? 1 : Math.max(0, 1 - f.t / 26), j = Math.sin(t * 27) * 5 * z, m = Math.sin(t * 19) * 7 * z;
        Object.assign(P, { hx: -6, hy: -12, le: -1.45, ax: 42 + m, ay: -5 - Math.max(0, m) * 1.6, bx: 44 - m, by: -2 - Math.max(0, -m) * 1.6, px: lerp(-44, -26, z), py: lerp(-5, -46, z) + j, qx: lerp(-36, -34, z), qy: lerp(-4, -44, z) - j, hd: 0.1 + j * 0.04 });
      } else if (f.s === 'dead' && f.emb) {                            // embroché : pend sur la lame, la plaie à sa hauteur
        const tl = this.s.vif ? Sim.PETIT : 1, H = Sim.STANCE_H[f.emb - 1] / tl, le = [0.5, 0.42, 0.24][f.emb - 1], w = f.emb === 3 ? 36 : 26, z = Math.max(0, 1 - f.t / 60), j = Math.sin(t * 24) * 7 * z, b = Math.sin(t * 1.7) * 2.5;
        P.le = le + j * 0.006; P.hx = -Math.sin(le) * w; P.hy = -(H - Math.cos(le) * w); const X = P.hx + Math.sin(le) * 38, Y = P.hy - Math.cos(le) * 38;
        Object.assign(P, { px: X + 8 + b + j, py: Y + 47, qx: X - 2 + b * 0.7 - j, qy: Y + 47, hd: 0.62 + b * 0.012, ax: [22, 9, 3][f.emb - 1] + j * 0.5, bx: [-42, -20, -14][f.emb - 1] - j * 0.5, ay: 0, by: 0 }); this.pal = false;
      } else if (f.s === 'dead' && this.cut && f.t < FALL[this.cut]) this.agony(P, f);
      else if (f.s === 'dead') { const q = t * 13, k = f.ground ? 0 : 1; P.hy = -53; P.le = -0.12; P.ax = 12 + Math.sin(q) * 8 * k; P.ay = -4; P.bx = -10; P.by = -5; P.px = 9 + Math.sin(q) * 14 * k; P.py = -44 - 40 * k; P.qx = 3 - 22 * k; P.qy = -128 + 40 * k; P.hd = 0.35; }
      if (this.look) { P.hd = -0.75; P.le = -0.1; P.px = 24; P.py = -60; P.pa = 0.9; }
      if (this.bow) { P.le = 0.02; P.ax = 15; P.bx = -14; P.hy = -56; P.px = 22; P.py = -56; P.pa = 1.12; P.qx = -8; P.qy = -56; P.hd = 0.16; }
      // Collé à une porte fermée, on se tient droit et en retrait : ni la tête ni le genou ne passent de l'autre côté
      if (this.mur < 44 && (f.s === 'free' || f.s === 'attack' || f.s === 'bloc')) {
        const tete = P.hx + Math.sin(P.le) * 38, le = Math.min(P.le, 0.12); if (P.le > le) { P.hx += (tete - P.hx - Math.sin(le) * 38) * 0.2; P.le = le; P.hd = Math.max(-0.1, P.hd); }
        const av = Math.max(P.hx + Math.sin(P.le) * 53 + 14, P.ax + 13, P.hx + 16) - this.mur + 2; if (av > 0) for (const n of ['hx', 'ax', 'bx', 'px', 'qx']) P[n] -= Math.min(av, 60);
      }
      return P;
    }
    // Adversaire devant soi, vu de la main : gardé tel qu'au moment du contact pendant que le coup finit
    viser(f, o) {
      if (f.s === 'attack' && f.hit && this.cible) return;
      this.cible = o.s === 'dead' || Math.abs(o.y - f.y) > 170 ? null : { d: (o.x - f.x) * f.f, haut: o.y - Sim.height(o) - f.y, bas: o.y - f.y };
    }
    // Agonies, avant la chute
    agony(P, f) {
      const n = f.t, q = n * 0.42, z = Math.sin(n * 1.9) * 2.2;
      if (this.cut === 'head') { Object.assign(P, { ax: Math.cos(q) * 17, ay: -Math.max(0, -Math.sin(q)) * 13, bx: -Math.cos(q) * 17, by: -Math.max(0, Math.sin(q)) * 13, le: Math.sin(q * 0.5) * 0.24, px: 9 + z * 2, py: -113 - z * 2, qx: -9 - z, qy: -112 + z * 2 }); if (n > 27) { P.px = 34; P.py = -70 + z * 4; P.qx = 25; P.qy = -76 - z * 4; } }   // cherche sa tête à tâtons
      else if (this.cut === 'leg') { const h = Math.abs(Math.sin(n * 0.21)) * 17; Object.assign(P, { hy: -52 - h, bx: 2, by: -h, le: Math.sin(n * 0.3) * 0.32, px: 28 + z * 3, py: -98 + Math.sin(q) * 26, qx: -30, qy: -98 - Math.sin(q) * 26, hd: 0.2 }); }   // sautille sur une jambe
      else if (this.cut === 'arm') { Object.assign(P, { le: 0.05 + z * 0.02, qx: n < 18 ? -20 : 11, qy: n < 18 ? -100 + z * 3 : -86 + z, hd: n < 20 ? 0.45 : -0.5, ax: 16, bx: -16 }); if (n > 20) { P.ax = 16 + Math.cos(q * 2) * 9; P.bx = -16 - Math.cos(q * 2) * 9; } }   // regarde le moignon, puis panique
      else { const k = Math.min(1, n / 24); Object.assign(P, { le: 0.1 + k * 0.42, hy: -52 + k * 16, px: 14, py: -74 + k * 12 + z, qx: 10, qy: -68 + k * 12 - z, hd: 0.3 + k * 0.3, ax: 17, bx: -20 }); }   // se tient le ventre, genoux qui lâchent
    }
    update(f, dt, t) {
      this.skid = false; if (this.f0 !== undefined && this.f0 !== f.f && Math.abs(f.vx) > 180) this.dem = 0.32; this.f0 = f.f; this.dem = Math.max(0, (this.dem || 0) - dt);
      const T = this.target(f, t), near = f.w && Math.abs(f.vx) < 290; this.ph += Math.abs(f.vx) * dt * (near ? 0.047 : 0.03);
      if (!this.pose) { this.pose = T; this.vel = {}; for (const n in T) this.vel[n] = 0; }
      // Ressort à amortissement critique : aucune cassure de vitesse entre deux poses
      const fast = f.s === 'attack' || f.s === 'throw' || f.s === 'air' || f.s === 'slash' || f.s === 'spec' ? 90 : f.blk > 5 && f.s === 'free' ? 75 : f.s === 'exec' ? 80 : f.s === 'climb' || f.s === 'hang' ? 50 : f.s === 'bloc' ? 60 : 0, w0 = fast || (f.s === 'dead' ? 17 : f.s === 'dive' || f.s === 'slide' ? 34 : 24);
      for (const n in T) { const w = !fast && (n === 'px' || n === 'py' || n === 'pa') && f.s === 'free' ? 30 : !fast && /^[ab][xy]$/.test(n) && Math.abs(f.vx) > 60 ? 48 : w0, e = this.pose[n] - T[n], k = (this.vel[n] + w * e) * dt, x = Math.exp(-w * dt); this.vel[n] = (this.vel[n] - w * k) * x; this.pose[n] = T[n] + (e + k) * x; }
      if (this.turn === undefined) this.turn = f.f; const vt = dt * (f.s === 'free' ? 11 : 24); this.turn += Math.max(-vt, Math.min(vt, f.f - this.turn));
      this.f = (this.turn < 0 || !this.turn && f.f < 0 ? -1 : 1) * Math.max(0.45, Math.min(1, 0.3 + Math.abs(this.turn)));
      // Pivot : on se rassemble sur ses appuis, lame à la verticale, et on se déplie de l'autre côté
      const tw = this.dead || f.s === 'dead' ? 0 : 1 - Math.abs(this.turn), pv = tw * tw * (3 - 2 * tw), P0 = this.pose; this.vue = P0;
      if (pv > 0.001) { const M = { px: 11, py: -80, pa: f.w === 'arc' ? 0 : -1.52, qx: 5, qy: -66, le: 0.03, hx: 0, hd: 0, nr: 0 }; if (f.ground) Object.assign(M, { ax: 7, ay: -7, bx: -7, by: 0, hy: Math.min(-44, P0.hy + 4) }); this.vue = { ...P0 }; for (const n in M) this.vue[n] = lerp(P0[n], M[n], pv); }
      if (f.s === 'spec' && f.w === 'sabre') { const k = f.t - Sim.SPEC.sabre.wu; if (k > 0 && k < Sim.SPEC.sabre.act) { const q = Math.cos(k * 0.62) * f.f; this.f = Math.abs(q) < 0.14 ? 0.14 * Math.sign(q || 1) : q; } }
      if (f.s === 'dead' && this.lie) { this.dead = true; this.rot = 0; }
      else if (f.s === 'dead') { this.dead = true; const g = (f.vx * f.f <= 0 ? -1 : 1) * f.f * Math.PI / 2 * (this.pal ? -1 : 1); if (f.emb) { this.rot = 0; this.fall = 0; } else if (!this.fall) this.fall = g; if (!f.emb && (!this.cut || f.t >= FALL[this.cut])) this.rot = lerp(this.rot, this.fall, 1 - Math.exp(-dt * (f.ground ? 13 : 3.2))); } else { this.fall = 0; this.flip = f.vault && !f.ground ? (f.fl - f.fv * (Math.ceil(f.t) - f.t)) * Math.PI / 18 : 0; this.rot = this.flip * (f.vault || 1); }
      this.sq = lerp(this.sq, 1 + (f.ground ? 0 : Math.min(0.06, Math.abs(f.vy) / 14000)), 0.3);
    }
    chain(old, n, x, y, seg, fx, fy, dt) {                       // chaîne de Verlet en coordonnées monde
      if (!old || Math.abs(old[0].x - x) > 150 || Math.abs(old[0].y - y) > 150) { old = []; for (let i = 0; i < n; i++) old.push({ x: x + fx * i * 0.004, y: y + fy * i * 0.004, ox: x + fx * i * 0.004, oy: y + fy * i * 0.004 }); }
      const q = Math.min(1, dt * 60); old[0].x = x; old[0].y = y;
      for (let i = 1; i < n; i++) { const p = old[i], vx = (p.x - p.ox) * 0.86, vy = (p.y - p.oy) * 0.86; p.ox = p.x; p.oy = p.y; p.x += (vx + fx * dt * dt) * q; p.y += (vy + fy * dt * dt) * q; }
      for (let it = 0; it < 4; it++) for (let i = 1; i < n; i++) { const a = old[i - 1], b = old[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - seg) / d; if (i === 1) { b.x -= dx * m; b.y -= dy * m; } else { a.x += dx * m / 2; a.y += dy * m / 2; b.x -= dx * m / 2; b.y -= dy * m / 2; } }
      return old;
    }
    draw(main, f, dt, t, dpr) {
      const P = this.vue || this.pose, s = this.s, F = this.f, cv = this.cv, sil = this.sil, px = Math.ceil(SZ * dpr), cut = this.cut; if (cv.width !== px) cv.width = cv.height = sil.width = sil.height = px;
      const c = cv.getContext('2d', Puppet.opt); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, SZ, SZ);
      const tl = s.vif ? Sim.PETIT : 1, PIV = cut === 'half' ? 58 : this.dead ? 7 : 62, body = () => { c.translate(CX, CY); if (this.rot) { c.translate(0, -PIV); c.rotate(this.rot); c.translate(0, PIV); if (cut === 'half') c.translate(0, 0); } c.scale(F * (2 - this.sq) * tl, this.sq * tl); };
      const drop = cut === 'half' && !this.lie ? Math.min(50, f.t * 2.4) : 0;
      const wx = (x, y) => { let X = x * F * tl, Y = y * tl; if (this.rot) { const a = Math.cos(this.rot), b = Math.sin(this.rot), yy = Y + PIV; [X, Y] = [X * a - yy * b, X * b + yy * a - PIV]; } return [f.x + X, f.y + Y + drop]; };
      const sn = Math.sin(P.le), cs = Math.cos(P.le), sx = P.hx + sn * 38, sy = P.hy - cs * 38, hx = sx + sn * 15 + 3, hy = sy - cs * 15 - 3, ha = P.hd + P.le * 0.35, wind = Math.sin(t * 2.4 + this.i) * 240;
      [this.wx0, this.wy0] = cut === 'head' ? wx(sx, sy - 6) : cut === 'half' ? wx(P.hx, P.hy) : cut === 'leg' ? wx(P.hx, P.hy + 10) : wx(sx, sy + 12);
      const [tx, ty] = wx(P.hx - 7, P.hy - 4), [nx, ny] = s.queue ? wx(hx - 9, hy - 5) : wx(sx - 4, sy - 5);
      this.tail = this.chain(this.tail, 5, tx, ty, 9, -F * 420 + wind * 0.6, 1900, dt); if (f.ground) for (const p of this.tail) p.y = Math.min(p.y, f.y - 5); this.scarf = this.chain(this.scarf, 7, nx, ny, s.queue ? 6 : 7, -F * (s.queue ? 1300 : 620) + wind, s.queue ? 1100 : 950, dt); if (f.ground) for (const p of this.scarf) p.y = Math.min(p.y, f.y - 3);
      const rib = (ch, w, col) => { c.fillStyle = col; const A = [], B = []; ch.forEach((p, i) => { const q = ch[Math.min(i + 1, ch.length - 1)], o = ch[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, h = w(i / (ch.length - 1)); A.push([p.x - dy / d * h, p.y + dx / d * h]); B.unshift([p.x + dy / d * h, p.y - dx / d * h]); }); const Q = A.concat(B); c.beginPath(); c.moveTo(...Q[0]); for (let i = 1; i < Q.length - 1; i++) c.quadraticCurveTo(...Q[i], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); c.lineTo(...Q[Q.length - 1]); c.fill(); };
      c.save(); c.translate(0, drop);
      c.save(); c.translate(CX - f.x, CY - f.y - drop); if (cut !== 'half' && !s.survet) rib(this.tail, u => (7 + u * 6) * (s.traine || 1), s.coat2); if (cut !== 'head' && !s.survet) s.queue ? rib(this.scarf, u => 3.6 * (1 - u * 0.75), s.hair) : rib(this.scarf, u => 2.6 + Math.sin(u * 5 + t * 6) * 0.9 - u * 0.8, s.sash2); c.restore();
      c.save(); body();
      const aim = f.s === 'aim' || f.s === 'exec' && f.w === 'arc' && f.t < 26 || f.s === 'spec' && f.w === 'arc' && f.t <= Sim.SPEC.arc.wu, pull = Math.min(1, f.t / (f.s === 'exec' ? 24 : 18));
      // Arme à deux mains : la poignée est ramenée là où les DEUX bras l'atteignent
      const duo = (f.w === 'katana' || f.w === 'deuxmains') && !this.dead && !f.raised && !['hang', 'climb', 'pin', 'down'].includes(f.s), GR = f.w === 'deuxmains' ? 23 : 17, S1 = [sx + 3, sy + 5], S2 = [sx - (duo ? 1 : 4), sy + 5];
      let gx = P.px, gy = P.py; const ox = -Math.cos(P.pa) * GR, oy = -Math.sin(P.pa) * GR;
      if (duo) for (let n = 0; n < 6; n++) for (const [S, dx, dy, R] of [[S1, 0, 0, 48.5], [S2, ox, oy, 48.5]]) { const x = gx + dx - S[0], y = gy + dy - S[1], d = Math.hypot(x, y); if (d > R) { gx -= x * (1 - R / d); gy -= y * (1 - R / d); } }
      const nr = Math.max(0, Math.min(1, P.nr)); if (duo) { gx = lerp(gx, P.px, nr); gy = lerp(gy, P.py, nr); }   // en course ninja, la seconde main lâche la poignée
      const back = limb(c, S2[0], S2[1], aim ? P.px - 8 * Math.cos(P.pa) - pull * 28 * Math.cos(P.pa) : duo ? lerp(gx + ox, P.qx, nr) : P.qx, aim ? P.py - (8 + pull * 28) * Math.sin(P.pa) : duo ? lerp(gy + oy, P.qy, nr) : P.qy, 25, 1, 9, s.look ? 13 : 7.5, s.look ? 11 : 6, s.coat2); const farHand = () => { c.fillStyle = s.glove; el(c, back[0], back[1], 4.2, 4.2); }; if (!duo) farHand();
      const leg = (x, y, a, col) => { const q = limb(c, P.hx + a, P.hy, x, y - 6, 29, -1, 14, s.look ? 15 : 10, s.look ? 12 : 7, col); x = q[0]; y = q[1] + 6; if (s.survet) { seg(c, P.hx + a, P.hy, q[2], q[3], 2.4, 2.2, s.trim); seg(c, q[2], q[3], q[0], q[1], 2.2, 2, s.trim); } else seg(c, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, q[0], q[1], 10.5, 8, s.boot); poly(c, s.boot, [x - 5, y - 9, x + 4, y - 9, x + 13, y - 1.5, x + 13, y, x - 5, y]); if (s.survet) { poly(c, '#b8443c', [x - 5, y - 8.6, x - 1.6, y - 8.6, x - 2.4, y - 4, x - 5, y - 4]); poly(c, '#b9b6ae', [x - 5.4, y - 1.8, x + 13.4, y - 1.8, x + 13.4, y + 0.6, x - 5.4, y + 0.6]); c.strokeStyle = '#6d7078'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y - 7); c.lineTo(x + 5, y - 4.4); c.moveTo(x + 5, y - 6); c.lineTo(x + 7.6, y - 3.4); c.stroke(); } };
      if (cut !== 'half') { leg(P.bx, P.by, -4, s.leg2); if (cut === 'leg' || this.lost.leg) { seg(c, P.hx + 4, P.hy, P.hx + 11, P.hy + 16, 14, 12, s.leg); stump(c, P.hx + 12, P.hy + 18, 6.5); } else leg(P.ax, P.ay, 4, s.leg); }
      // Buste
      c.save(); c.translate(P.hx, P.hy); c.rotate(P.le); const co = cut === 'half' || s.survet; poly(c, s.coat, [-10, -41, 10, -42, 14, -30, 9, -4, co ? 8 : 15, co ? 2 : 17, 2, co ? 5 : 11, co ? -8 : -14, co ? 1 : 16, -9, -4, -13, -30]); poly(c, s.coat2, [-10, -41, -2, -41, -5, -20, -3, 0, co ? -6 : -8, co ? 3 : 12, co ? -8 : -14, co ? 1 : 16, -9, -4, -13, -30]);
      c.strokeStyle = s.trim; c.lineWidth = 1.6; c.beginPath(); c.moveTo(4, -41); c.lineTo(7, -25); c.lineTo(3, -5); if (!co) c.lineTo(5, 12); c.stroke(); poly(c, s.sash, [-9.6, -8, 9.6, -8, 9, -2, -9.4, -2]); poly(c, s.coat2, [-9, -44, 9, -45, 11, -38, -9, -37]);
      if (s.look === 'paille') World.LN.straw(c); if (window.Persos) Persos.buste(c, s);
      if (this.dead && (!cut || cut === 'stab')) { c.fillStyle = RED; el(c, 2, -26, 7, 9); c.fillRect(-1, -24, 4, 21); } if (cut === 'half') { stump(c, 0, 3, 9); c.strokeStyle = '#b5535a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(1, 5); c.quadraticCurveTo(9, 12, 1, 18); c.quadraticCurveTo(-6, 23, 3, 29); c.stroke(); }
      if (this.stuck) weapon(c, this.stuck, this.back ? -4 - Sim.WEAPONS[this.stuck].len * 0.72 : 4 + Sim.WEAPONS[this.stuck].len * 0.72, -33, this.back ? 0.06 : Math.PI + 0.12);
      if (this.spines) for (let n = 0; n < 7; n++) weapon(c, 'fleche', -9 + n * 3, -44 + (n * 5 % 9) * 4, 1.95 - n * 0.13);
      if (this.arrow) this.lie ? weapon(c, 'fleche', 4, -56, Math.PI * 0.62) : weapon(c, 'fleche', this.back ? -5 : 5, -24, this.back ? 0 : Math.PI);
      if (this.gore) { c.fillStyle = RED; for (const [x, y, r] of [[4, -32, 2.8], [8, -24, 1.8], [0, -20, 2.2], [6, -14, 1.4], [-3, -34, 1.5]]) el(c, x, y, r, r); } c.restore();
      if (cut === 'head') stump(c, sx + 1, sy - 5, 5.5); else { c.save(); c.translate(hx, hy); c.rotate(ha); c.scale(s.vif ? 1.24 : 1.12, s.vif ? 1.24 : 1.12); head(c, s, this.i, this.dead || f.s === 'down', f.s === 'exec' || f.s === 'attack' || f.s === 'air' || f.s === 'slash' || f.s === 'dive'); if (this.gore) { c.fillStyle = RED; el(c, 5, 4, 1.8, 1.4); el(c, 2, 7, 1.1, 1.6); } c.restore(); }
      if (cut === 'arm' || this.lost.arm) stump(c, sx + 5, sy + 6, 5.5); else { const fr = limb(c, S1[0], S1[1], gx, gy, 25, 1, 10, s.look ? 14.5 : 8, s.look ? 12 : 6.4, s.coat); if (s.survet) { seg(c, S1[0], S1[1], fr[2], fr[3], 2.2, 2, s.trim); seg(c, fr[2], fr[3], fr[0], fr[1], 2, 1.6, s.trim); } if (f.w && f.w !== 'arc') { const L = Sim.WEAPONS[f.w].len / tl, tip = l => wx(fr[0] + Math.cos(P.pa) * l, fr[1] + Math.sin(P.pa) * l); this.tr.push([tip(L), tip(L * 0.35), f.s === 'exec' || f.s === 'spec' && f.w !== 'fleuret' && (Math.abs(f.t - Sim.specOf(f).wu - 3) < 5 || !f.ground) || f.s === 'air' && f.t > 2 || f.s === 'slash' && f.t < 14 || f.blk > 8 || f.s === 'attack' && f.t > Sim.timing(f).wu * 0.6, t]); } else this.tr = [];
        if (tl !== 1) { c.save(); c.translate(fr[0], fr[1]); c.scale(1 / tl, 1 / tl); weapon(c, f.w, 0, 0, P.pa, { gore: this.gore, pull: aim ? pull : undefined }); c.restore(); } else weapon(c, f.w, fr[0], fr[1], P.pa, { gore: this.gore, pull: aim ? pull : undefined }); if (duo) farHand(); c.fillStyle = s.glove; el(c, fr[0], fr[1], 4.4, 4.2); }
      c.restore(); c.restore();
      // Contour d'encre, puis liseré de lumière venant du ciel
      const q = sil.getContext('2d', Puppet.opt), tint = col => { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(cv, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, px, px); };
      const X = f.x - CX, Y = f.y - CY; this.lx = f.x; this.ly = f.y; tint(f.inv && f.inv % 8 > 3 ? '#fff' : INK); for (const [a, b] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]]) main.drawImage(sil, X + a, Y + b, SZ, SZ);
      if (s.sombre || s.look === 'paille') { tint(s.rim); main.globalAlpha = 0.75; main.drawImage(sil, X - 0.7, Y - 1.2, SZ, SZ); main.globalAlpha = 1; } main.drawImage(cv, X, Y, SZ, SZ);
    }
  }
  Object.assign(Puppet, { CX, CY, SZ }); window.Puppet = Puppet; window.Art = { SKIN, weapon, gib, INK };
})();
