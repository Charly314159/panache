/* Décor : un seul long paysage, de l'aube (à gauche) à la nuit (à droite). Tout est dessiné par le code. */
(function () {
  'use strict';
  const K = ['top', 'bot', 'sun', 'far', 'mid', 'near', 'prop', 'lit', 'soil', 'soil2', 'grass'];
  const PAL = [
    ['#5d7f93', '#e9e3d2', '#fffdf2', '#b4c2c4', '#8a9fa5', '#5b737c', '#3f555f', '#fff1c4', '#1d2a31', '#10181d', '#6f8a86'],
    ['#5a6f8e', '#ecd9c6', '#fff8e6', '#b3b4c0', '#8a8a9f', '#5d5f78', '#42445c', '#ffe9b8', '#1f2130', '#12131d', '#78809a'],
    ['#54577f', '#efc4a2', '#fff0cc', '#b99a9f', '#8d7284', '#5e4c65', '#43364d', '#ffdc9a', '#201a2a', '#130f1a', '#94788a'],
    ['#46395f', '#f0a070', '#ffe9bd', '#b9776f', '#875061', '#56364f', '#3c273d', '#ffd083', '#1c1220', '#100a13', '#a8675f'],
    ['#332f57', '#d07f72', '#ffe0c0', '#8f5a6c', '#663f5d', '#41294a', '#2d1d38', '#ffc67a', '#170f1f', '#0c0812', '#87505f'],
    ['#1f2747', '#8f7c98', '#f1ecf6', '#5f5a7c', '#444164', '#2c2b49', '#1f1f38', '#ffc981', '#10101f', '#090912', '#5c5a80'],
    ['#121c33', '#6d8ba3', '#f3f8fb', '#49637d', '#334a63', '#203248', '#172538', '#ffcf8d', '#0b131f', '#060b13', '#4d7085']
  ].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))));
  // Couleurs propres à une arène : au centre, puis au bord
  const AMBIANCE = {
    horloge: [['#141a3a', '#6b5a92', '#f4efff', '#50487a', '#3a3562', '#28244a', '#1a1734', '#ffd27a', '#0f0e20', '#080812', '#5a4f86'], ['#1c2c3f', '#7fa0a0', '#f4fff8', '#55787c', '#3c5a62', '#264048', '#172a31', '#ffd98f', '#0d181c', '#070d10', '#5c8a84']],
    forge: [['#2a0f16', '#d8552a', '#ffd9a0', '#8a3526', '#642423', '#44191d', '#2b1117', '#ffb347', '#190a0d', '#0e0507', '#a0452c'], ['#1b1420', '#9a5f58', '#ffe6cc', '#694048', '#4c2f3a', '#34212b', '#21151d', '#ffb96a', '#130d12', '#0a070a', '#7a4c4c']],
    port: [['#16323d', '#8fc0b4', '#fbfff2', '#5d9189', '#41716f', '#2b5254', '#1a363a', '#ffe09a', '#0f2024', '#081214', '#5f9a8c'], ['#18253f', '#8c8fb8', '#f6f4ff', '#5f658e', '#454b74', '#2f3557', '#1d2140', '#ffdc98', '#101327', '#080a16', '#6870a0']],
    hiver: [['#2c4668', '#c3d6e8', '#ffffff', '#93adc8', '#6f8bab', '#4d6886', '#334a66', '#ffe2a6', '#24384f', '#12202f', '#dbe7f3'], ['#1b2547', '#8d9ccb', '#ffffff', '#6a7bab', '#4e5e8e', '#364471', '#232e52', '#ffdd9c', '#1b2643', '#0c1224', '#b9c6e6']],
    bal: [['#3a1836', '#d98a94', '#fff0e0', '#9c5670', '#74405c', '#4e2a44', '#331b30', '#ffd88a', '#1c0f1c', '#0f080f', '#a85a74'], ['#16203f', '#7f86bd', '#f8f6ff', '#5a5f97', '#43477a', '#2e3159', '#1d1f3e', '#ffd992', '#111226', '#080914', '#6467a0']],
    dojo: [['#4a3560', '#f6b295', '#fff4de', '#c28590', '#94607c', '#614064', '#402a48', '#ffe4a8', '#1f1527', '#120c18', '#b07486'], ['#2b3a63', '#a99cc4', '#fbf6ff', '#7472a0', '#545482', '#3a3a62', '#252542', '#ffdf9e', '#14142a', '#0b0b18', '#7272a4']],
    arene: [['#3a2420', '#e2b27a', '#fff4d8', '#a67c5a', '#785642', '#523a30', '#33241f', '#ffd68c', '#1a1210', '#0e0a09', '#a27a56'], ['#241c30', '#a27f86', '#fff0e2', '#70586a', '#523f52', '#392c3c', '#241c28', '#ffd090', '#141018', '#0b090e', '#7e6472']]
  };
  for (const k in AMBIANCE) AMBIANCE[k] = AMBIANCE[k].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))));
  const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  function palette(x) {
    const A = Sim.ARENES[Sim.carte], M = AMBIANCE[A.id];
    if (M) { const t = Math.min(1, Math.abs(x) / A.goal), o = {}; K.forEach((k, j) => o[k] = css(M[0][j].map((v, n) => v + (M[1][j][n] - v) * t))); o.u = A.id === 'horloge' ? 5 + t * 0.9 : 3 + t * (A.id === 'port' ? 2.4 : 1.6) * (x < 0 && A.id !== 'port' ? -1 : 1); return o; }
    const u = Math.max(0, Math.min(5.999, x / 3000 + 3)), i = u | 0, t = u - i, o = {}, PL = World.theme ? World.LN.PAL : PAL;
    K.forEach((k, j) => o[k] = css(PL[i][j].map((v, n) => v + (PL[i + 1][j][n] - v) * t)));
    o.u = u; return o;
  }
  const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const ridge = (x, a, b, c, s) => Math.sin(x * a + s) * 0.5 + Math.sin(x * b + s * 2.3) * 0.3 + Math.sin(x * c + s * 4.1) * 0.2;
  function hills(c, cam, par, base, amp, col, a, b, d, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-10, 740);
    for (let sx = -10; sx <= 1300; sx += 14) c.lineTo(sx, base - ridge(sx + cam * par, a, b, d, seed) * amp);
    c.lineTo(1300, 740); c.fill();
  }
  // Éléments placés à intervalle régulier sur un plan de parallaxe
  function strew(cam, par, gap, seed, fn) {
    const o = cam * par, i0 = Math.floor((o - 300) / gap), i1 = Math.ceil((o + 1580) / gap);
    for (let i = i0; i <= i1; i++) fn(i * gap + (rnd(i + seed) - 0.5) * gap * 0.7 - o, rnd(i * 1.7 + seed), i, i * gap);
  }
  const el = (c, x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill(); };
  function cypress(c, x, y, h, col) { if (World.theme) return World.LN.cypress(c, x, y, h, col); c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h); c.bezierCurveTo(x + h * 0.17, y - h * 0.55, x + h * 0.15, y - h * 0.1, x + 3, y); c.lineTo(x - 3, y); c.bezierCurveTo(x - h * 0.15, y - h * 0.1, x - h * 0.17, y - h * 0.55, x, y - h); c.fill(); }
  function mist(c, P, y, a) { const g = c.createLinearGradient(0, y, 0, y + 190); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, P.bot); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, y, 1280, 720 - y); c.globalAlpha = 1; }
  // Arbres morts : branches calculées une fois, puis réutilisées
  const DEAD = [1, 2, 3, 4, 5].map(seed => {
    const p = new Path2D(); let n = seed * 50;
    const br = (x, y, a, l, w, d) => { const b = a + (rnd(n++) - 0.5) * 0.5, x1 = x + Math.cos(b) * l, y1 = y + Math.sin(b) * l, w1 = w * 0.62, nx = -Math.sin(b), ny = Math.cos(b); p.moveTo(x + nx * w, y + ny * w); p.lineTo(x1 + nx * w1, y1 + ny * w1); p.lineTo(x1 - nx * w1, y1 - ny * w1); p.lineTo(x - nx * w, y - ny * w); p.closePath();
      if (d) { const k = d > 3 ? 2 : 2 + (rnd(n++) > 0.6 ? 1 : 0); for (let i = 0; i < k; i++) br(x1, y1, b + (i - (k - 1) / 2) * (0.75 + rnd(n++) * 0.4), l * (0.66 + rnd(n++) * 0.18), w1, d - 1); } };
    br(0, 0, -Math.PI / 2, 27, 3.4, 5); return p; });
  function tree(c, x, y, h, col, lit, i = 0) { if (World.theme) return World.LN.tree(c, x, y, h, col, lit, i);
    c.fillStyle = col; const v = Math.floor(rnd(h) * 97);
    if (v % 3) { c.save(); c.translate(x, y + 2); c.scale((v % 2 ? 1 : -1) * h / 100, h / 100); c.fill(DEAD[v % 5]); c.restore(); return; }
    c.fillRect(x - h * 0.012, y - h, h * 0.024, h);                                       // pin élagué, en étages
    for (let k = 0; k < 6; k++) { const yy = y - h * (1 - k * 0.115), w = h * (0.05 + k * 0.034) * (0.8 + rnd(v + k) * 0.5), o = (rnd(v * 3 + k) - 0.5) * w * 0.7; c.beginPath(); c.moveTo(x + o - w, yy + h * 0.05); c.quadraticCurveTo(x + o - w * 0.3, yy - h * 0.045, x + o, yy - h * 0.05); c.quadraticCurveTo(x + o + w * 0.5, yy - h * 0.02, x + o + w, yy + h * 0.05); c.quadraticCurveTo(x + o, yy + h * 0.02, x + o - w, yy + h * 0.05); c.fill(); }
  }
  function castle(c, x, y, s, col, lit) { if (World.theme) return World.LN.castle(c, x, y, s, col, lit);
    c.fillStyle = col;
    for (const [dx, w, h, r] of [[-62, 26, 92, 1], [-36, 72, 58, 0], [-12, 30, 136, 1], [36, 24, 104, 1], [60, 40, 44, 0]]) {
      c.fillRect(x + dx * s, y - h * s, w * s, h * s + 60);
      if (r) { c.beginPath(); c.moveTo(x + (dx - 5) * s, y - h * s); c.lineTo(x + (dx + w / 2) * s, y - (h + w * 1.7) * s); c.lineTo(x + (dx + w + 5) * s, y - h * s); c.fill(); }
      else for (let k = 0; k < w; k += 12) c.fillRect(x + (dx + k) * s, y - (h + 6) * s, 7 * s, 8 * s);
    }
    c.fillStyle = lit; for (const [a, b] of [[0, -112], [2, -84], [-52, -70], [46, -82], [-20, -36], [12, -36]]) c.fillRect(x + a * s, y + b * s, 5 * s, 9 * s);
  }
  function mill(c, x, y, s, col, lit, t) { if (World.theme) return World.LN.mill(c, x, y, s, col, lit, t);
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 34 * s, y); c.lineTo(x - 22 * s, y - 130 * s); c.lineTo(x + 22 * s, y - 130 * s); c.lineTo(x + 34 * s, y); c.fill();
    el(c, x, y - 130 * s, 24 * s, 22 * s); c.fillStyle = lit; c.fillRect(x - 5 * s, y - 84 * s, 10 * s, 16 * s);
    c.save(); c.translate(x, y - 134 * s); c.rotate(t * 0.35); c.strokeStyle = c.fillStyle = col; c.lineWidth = 4 * s;
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -104 * s); c.stroke(); c.globalAlpha = 0.75; c.fillRect(2 * s, -100 * s, 20 * s, 76 * s); c.globalAlpha = 1; } c.restore();
  }
  function house(c, x, y, s, r, col, roof, lit) { if (World.theme) return World.LN.house(c, x, y, s, r, col, roof, lit);
    const w = (90 + r * 60) * s, h = (90 + r * 90) * s;
    c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h + 200);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - w / 2 - 12, y - h); c.lineTo(x - w * 0.12, y - h - 74 * s); c.lineTo(x + w * 0.12, y - h - 74 * s); c.lineTo(x + w / 2 + 12, y - h); c.fill(); c.fillRect(x + w * 0.2, y - h - 78 * s, 14 * s, 50 * s);
    c.fillStyle = lit; for (let i = 0; i < 2; i++) for (let j = 0; j < h / 62 - 0.6; j++) if (rnd(i * 3 + j * 7 + r * 99) > 0.3) { const wx = x - w * 0.27 + i * w * 0.36, wy = y - h + 20 + j * 56; c.beginPath(); c.roundRect(wx, wy, 17 * s, 27 * s, [9 * s, 9 * s, 0, 0]); c.fill(); }
  }
  function statue(c, x, y, s, f, col, lit) { if (World.theme) return World.LN.statue(c, x, y, s, f, col, lit);
    c.save(); c.translate(x, y); c.scale(f * s, s); c.fillStyle = col; c.fillRect(-46, -40, 92, 40); c.fillRect(-54, -50, 108, 11);
    c.beginPath(); c.moveTo(-34, -48); c.quadraticCurveTo(-24, -130, -27, -182); c.quadraticCurveTo(-26, -206, -12, -210); c.quadraticCurveTo(-14, -240, 6, -244); c.quadraticCurveTo(22, -238, 19, -211); c.quadraticCurveTo(32, -204, 31, -180); c.quadraticCurveTo(28, -120, 36, -48); c.fill();
    c.fillRect(24, -166, 5, 118); c.fillRect(12, -152, 29, 5); c.globalAlpha = 0.14; c.fillStyle = lit; c.beginPath(); c.moveTo(-30, -52); c.quadraticCurveTo(-20, -130, -22, -182); c.lineTo(-12, -190); c.quadraticCurveTo(-12, -120, -18, -52); c.fill(); c.restore();
  }
  const World = { palette, rnd, el };
  // Lointains : dessinés une seule fois par morceaux de 320, gardés en mémoire, puis simplement recopiés
  const PLANS = [
    { f: 0.1, v: 0.1, y: 270, peint(c, cam, P) { hills(c, cam, 0.1, 400, 95, P.far, 0.0052, 0.013, 0.031, 1); mist(c, P, 330, 0.5); } },
    { f: 0.24, v: 0.22, y: 40, peint(c, cam, P) {
      const by = x => 462 - ridge(x + cam * 0.24, 0.0041, 0.011, 0.023, 7) * 62;
      strew(cam, 0.24, 520, 3, (x, q, i) => { if (i % 3 === 0) castle(c, x, by(x) + 8, 0.95 + q * 0.4, P.mid, P.lit); });
      strew(cam, 0.24, 74, 21, (x, q) => cypress(c, x, by(x) + 6, 34 + q * 46, P.mid));
      hills(c, cam, 0.24, 462, 62, P.mid, 0.0041, 0.011, 0.023, 7); mist(c, P, 400, 0.42); } },
    { f: 0.5, v: 0.5, y: 120, peint(c, cam, P) {
      const ny = x => 528 - ridge(x + cam * 0.5, 0.0033, 0.009, 0.02, 3) * 46;
      strew(cam, 0.5, 150, 40, (x, q, i) => { if (q > 0.45) tree(c, x, ny(x) + 8, 120 + q * 90, P.near, P.lit); else cypress(c, x, ny(x) + 8, 110 + q * 170, P.near); });
      hills(c, cam, 0.5, 528, 46, P.near, 0.0033, 0.009, 0.02, 3); mist(c, P, 440, 0.34); } }
  ];
  const TL = 320, BAS = 736; let memo = '', tuiles = new Map(), halos = new Map();
  function neuf(k) { const m = `${Sim.carte}/${World.theme}/${k}`; if (m !== memo) { memo = m; tuiles.clear(); halos.clear(); } }
  // La teinte change avec la position : chaque morceau garde celle de son étape, et on les repeint un par un quand elle avance
  const etape = cam => Math.round(cam / (AMBIANCE[Sim.ARENES[Sim.carte].id] ? 600 : 220)), teinte = e => e * (AMBIANCE[Sim.ARENES[Sim.carte].id] ? 600 : 220);
  function tuile(n, j, k, cam, frais) {
    const id = n + ':' + j, e = etape(cam); let T = tuiles.get(id); if (T && (!frais || T.e === e) && Math.abs(T.e - e) < 5) { T.vu = tuiles.tic; return T.cv; }
    const L = PLANS[n], z = Math.round(TL * k) / TL; if (!T) { T = { cv: document.createElement('canvas') }; T.cv.width = Math.round(TL * k); T.cv.height = Math.ceil((BAS - L.y) * z); tuiles.set(id, T); }
    const c = T.cv.getContext('2d', { willReadFrequently: true }); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, T.cv.width, T.cv.height); c.setTransform(z, 0, 0, z, 0, -L.y * z); L.peint(c, j * TL / L.f, palette(teinte(e)), TL); T.e = e; T.vu = tuiles.tic; return T.cv;
  }
  function plan(c, n, cam, vy, k) {
    const L = PLANS[n], o = cam * L.f, W = Math.round(TL * k), j0 = Math.floor(o / TL), x0 = Math.round((j0 * TL - o) * k), y = Math.round((L.y + vy * L.v) * k); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    for (let j = j0, x = x0; x < 1280 * k; j++, x += W) c.drawImage(tuile(n, j, k, cam), x, y);
    const fin = y + Math.ceil((BAS - L.y) * W / TL); if (fin < 720 * k) { c.fillStyle = palette(cam)[['far', 'mid', 'near'][n]]; c.fillRect(0, fin - 1, 1280 * k, 720 * k - fin + 1); } c.restore();
  }
  // Un seul morceau préparé d'avance par image, pour ne jamais faire d'à-coup ; les plus anciens sont oubliés
  function avance(cam, k) {
    tuiles.tic = (tuiles.tic || 0) + 1;
    const e = etape(cam); let v = null;
    for (let n = 2; n >= 0 && !v; n--) { const o = cam * PLANS[n].f, a = Math.floor(o / TL) - 1, b = Math.floor((o + 1280) / TL) + 1; for (let j = a; j <= b && !v; j++) { const T = tuiles.get(n + ':' + j); if (T) T.vu = tuiles.tic; if (!T || T.e !== e) v = [n, j]; } }
    if (v) tuile(v[0], v[1], k, cam, true);
    if (tuiles.size > 34) { let i0 = null, m = Infinity; for (const [i, T] of tuiles) if (T.vu < m) { m = T.vu; i0 = i; } tuiles.delete(i0); }
  }
  function halo(cam, r) {
    const j = Math.round(cam / 150); let h = halos.get(j); if (h) return h;
    if (halos.size > 8) halos.delete(halos.keys().next().value);
    h = document.createElement('canvas'); h.width = h.height = 256; const c = h.getContext('2d'), P = palette(j * 150), g = c.createRadialGradient(128, 128, 20.5, 128, 128, 128); g.addColorStop(0, P.sun); g.addColorStop(0.12, P.bot); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); halos.set(j, h); return h;
  }
  World.back = (c, cam, P, t, vy, k = 1) => {
    neuf(k); const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, P.top); g.addColorStop(1, P.bot); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    const night = Math.max(0, (P.u - 4) / 2), day = Math.max(0, 1 - P.u / 3);
    if (night > 0) { c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = night * (0.35 + 0.5 * Math.abs(Math.sin(t * 0.8 + i))); const r = rnd(i) * 1.7 + 0.5; c.fillRect(rnd(i + 50) * 1280, rnd(i + 99) * 380, r, r); } c.globalAlpha = 1; }
    // Astre : bas au couchant, haut à midi et la nuit
    const sx = 640 - cam * 0.03, sy = 330 - Math.abs(P.u - 3) * 62, r = 74 - Math.abs(P.u - 3) * 9;
    c.globalAlpha = 0.55; c.drawImage(halo(cam, r), sx - r * 5, sy - r * 5, r * 10, r * 10); c.globalAlpha = 1; c.fillStyle = P.sun; el(c, sx, sy, r, r);
    strew(cam + t * 40, 0.06, 420, 5, (x, q, i) => { const y = 70 + q * 230, w = 170 + q * 190; c.fillStyle = i % 2 ? P.top : P.bot; c.globalAlpha = 0.32; c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 0.4, y - 13, x + w * 0.2, y - 9, x + w, y + 3); c.bezierCurveTo(x + w * 0.3, y + 9, x - w * 0.4, y + 6, x - w, y); c.fill(); }); c.globalAlpha = 1;
    plan(c, 0, cam, vy, k);
    const by = x => 462 + vy * 0.22 - ridge(x + cam * 0.24, 0.0041, 0.011, 0.023, 7) * 62;
    strew(cam, 0.24, 520, 3, (x, q, i) => { if (i % 3 === 1 && x > -160 && x < 1440) mill(c, x, by(x) + 6, 0.62 + q * 0.2, P.mid, P.lit, t + i); });   // seules les ailes des moulins bougent
    plan(c, 1, cam, vy, k); plan(c, 2, cam, vy, k); avance(cam, k);
  };
  // Même décor, mais en couches de la page : la carte graphique les déplace sans rien redessiner, quel que soit le navigateur
  const NUAGES = { f: 0.06, v: 0, y: 40, h: 300, peint(c, cam, P) { strew(cam, 0.06, 420, 5, (x, q, i) => { const y = 70 + q * 230, w = 170 + q * 190; c.fillStyle = i % 2 ? P.top : P.bot; c.globalAlpha = 0.32; c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 0.4, y - 13, x + w * 0.2, y - 9, x + w, y + 3); c.bezierCurveTo(x + w * 0.3, y + 9, x - w * 0.4, y + 6, x - w, y); c.fill(); }); c.globalAlpha = 1; } };
  let F = null;
  function couches(hote) {
    const mk = (tag, p, z) => { const e = document.createElement(tag); e.style.cssText = 'position:absolute;left:0;top:0;width:auto;aspect-ratio:auto;' + (z || ''); p.append(e); return e; }, W = 'will-change:transform;';
    F = { hote, m: '', jeux: [], moulins: new Map(), n: 0 }; F.ciel = mk('canvas', hote, 'width:100%;height:100%;'); F.ciel.width = 1; F.ciel.height = 180; F.etoiles = [0, 1].map(() => mk('canvas', hote, 'width:100%;height:100%;will-change:opacity;'));
    F.halo = mk('canvas', hote, W + 'transform-origin:0 0;opacity:.55;'); F.halo.width = F.halo.height = 256; F.astre = mk('div', hote, W + 'transform-origin:0 0;width:200px;height:200px;border-radius:50%;');
    F.g = {}; for (const n of ['nuages', 0, 'moulins', 1, 2]) F.g[n] = mk('div', hote, W);
  }
  function jeu(cam, o) { const G = { cam, o, vus: new Map(), el: {} }; for (const n of ['nuages', 0, 1, 2]) { const e = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;mix-blend-mode:plus-lighter;opacity:' + (o ? '' : 0.004); F.g[n].style.isolation = 'isolate'; F.g[n].append(e); G.el[n] = e; } return G; }
  function oublie(G) { for (const n in G.el) G.el[n].remove(); F.jeux.splice(F.jeux.indexOf(G), 1); }
  World.fond = (hote, cam, P, t, vy) => {
    if (!F) couches(hote); const w = hote.clientWidth, d = devicePixelRatio || 1; if (!w) return; const k = Math.min(2, w * d / 1280), s = w / 1280, m = `${w}/${d}/${Sim.carte}/${World.theme}`, X = (e, v) => { if (e.x !== v) { e.x = v; e.style.transform = v; } }; F.n++;
    if (m !== F.m) { F.m = m; F.e = null; while (F.jeux.length) oublie(F.jeux[0]); for (const M of F.moulins.values()) M.remove(); F.moulins.clear();
      F.etoiles.forEach((e, j) => { e.width = Math.round(1280 * k); e.height = Math.round(720 * k); const c = e.getContext('2d', { willReadFrequently: true }); c.scale(k, k); c.fillStyle = '#fff'; for (let i = j; i < 90; i += 2) { c.globalAlpha = 0.5 + rnd(i + 7) * 0.5; const r = rnd(i) * 1.7 + 0.5; c.fillRect(rnd(i + 50) * 1280, rnd(i + 99) * 380, r, r); } }); }
    const e = Math.round(cam / 150), fin = Math.round(cam / 60), Wd = Math.round(TL * k), px = Wd / TL, Wc = TL * s;
    if (F.fin !== fin || F.e === null) { F.fin = fin; const c = F.ciel.getContext('2d', { willReadFrequently: true }), g = c.createLinearGradient(0, 0, 0, 140); g.addColorStop(0, P.top); g.addColorStop(1, P.bot); c.fillStyle = g; c.fillRect(0, 0, 1, 180); F.astre.style.background = P.sun; }
    if (F.e !== e) { F.e = e; const c = F.halo.getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, 256, 256); c.drawImage(halo(cam), 0, 0); }
    const nuit = Math.max(0, (P.u - 4) / 2); F.etoiles.forEach((q, j) => { const o = (nuit * (0.65 + 0.25 * Math.sin(t * 0.8 + j * 2.4))).toFixed(2); if (q.o !== o) { q.o = o; q.style.opacity = o; } });
    const sx = 640 - cam * 0.03, sy = 330 - Math.abs(P.u - 3) * 62, r = 74 - Math.abs(P.u - 3) * 9; X(F.halo, `translate3d(${(sx - r * 5) * s}px,${(sy - r * 5) * s}px,0) scale(${r * 10 * s / 256})`); X(F.astre, `translate3d(${(sx - r) * s}px,${(sy - r) * s}px,0) scale(${r * 2 * s / 200})`);
    // Les morceaux forment un jeu d'une seule teinte. Quand la lumière a assez changé, un second jeu se prépare hors de vue, un morceau par image, puis les deux se fondent
    const L4 = [['nuages', NUAGES, cam + t * 40], [2, PLANS[2], cam], [1, PLANS[1], cam], [0, PLANS[0], cam]], pas = AMBIANCE[Sim.ARENES[Sim.carte].id] ? 1100 : 500, J = F.jeux;
    if (!J.length || J.length === 1 && Math.abs(J[0].cam - cam) > pas * 6) { while (J.length) oublie(J[0]); J.push(jeu(cam, 1)); } else if (J.length === 1 && Math.abs(J[0].cam - cam) > pas) J.push(jeu(cam, 0));
    let reste = 1, manque = 0;
    for (const G of J) for (const [n, L, q] of L4) {
      const o = q * L.f, j0 = Math.floor(o / TL), j1 = Math.floor((o + 1280) / TL), ici = L.v ? Math.round(vy * L.v * k) / d : 0; X(F.g[n], `translate3d(${Math.round(-o * px) / d}px,${ici}px,0)`);
      for (let j = j0 - 1; j <= j1 + 1; j++) {
        const id = n + ':' + j, T = G.vus.get(id), vu = j >= j0 && j <= j1; if (T) { T.n = F.n; continue; } if (reste <= 0 && !(vu && G.o > 0)) { if (vu) manque++; continue; } reste--;
        const H = L.h || BAS - L.y, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Math.ceil(H * px); cv.style.cssText = `position:absolute;left:${j * Wd / d}px;top:${Math.round(L.y * k) / d}px;width:${Wd / d}px;height:${cv.height / d}px;aspect-ratio:auto`;
        const c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(px, 0, 0, px, 0, -L.y * px); L.peint(c, j * TL / L.f, palette(G.cam), TL); G.vus.set(id, { cv, n: F.n }); G.el[n].append(cv);
      }
    }
    if (J.length > 1 && (J[1].o > 0 || !manque && reste > 0)) {   // fondu exact : ce que l'un perd, l'autre le gagne
      const N = J[1]; N.o = Math.min(1, N.o + 1 / 45); for (const n in N.el) { N.el[n].style.opacity = N.o; J[0].el[n].style.opacity = 1 - N.o; } if (N.o >= 1) { oublie(J[0]); for (const n in N.el) N.el[n].style.opacity = ''; }
    }
    if (F.n % 30 === 0) for (const G of J) for (const [i, T] of G.vus) if (F.n - T.n > 60) { T.cv.remove(); G.vus.delete(i); }
    // Moulins : petites images animées, glissées entre deux couches
    const om = cam * 0.24; X(F.g.moulins, `translate3d(${Math.round(-om * px) / d}px,${Math.round(vy * 0.22 * k) / d}px,0)`); const la = new Set();
    strew(cam, 0.24, 520, 3, (x, q, i) => {
      if (i % 3 !== 1 || x < -160 || x > 1440) return; la.add(i); let M = F.moulins.get(i); const y = 468 - ridge(x + om, 0.0041, 0.011, 0.023, 7) * 62;
      if (!M) { M = document.createElement('canvas'); M.width = Math.ceil(210 * k); M.height = Math.ceil(225 * k); M.style.cssText = `position:absolute;left:${Math.round((x + om) * px - 105 * k) / d}px;top:${Math.round((y - 215) * k) / d}px;width:${M.width / d}px;height:${M.height / d}px;aspect-ratio:auto`; F.moulins.set(i, M); F.g.moulins.append(M); M.n = -9; }
      if (F.n - M.n < 3) return; M.n = F.n; const c = M.getContext('2d', { willReadFrequently: true }); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, M.width, M.height); c.setTransform(k, 0, 0, k, 0, 0); mill(c, 105, 215, 0.62 + q * 0.2, P.mid, P.lit, t + i);
    }); for (const [i, M] of F.moulins) if (!la.has(i)) { M.remove(); F.moulins.delete(i); }
  };
  // Plan de jeu : coordonnées du monde (y = 0 au sol)
  World.play = (c, cam, P, t, g, R) => {
    const lo = cam - 760, hi = cam + 760, inn = (x, w) => x + w > lo && x - w < hi;
    const Z = Sim.ZONES, A = Sim.ARENES[Sim.carte], GY = Sim.floorAt(Sim.GATE - 10), deco = Z.filter(z => z.n !== 'herbes' && z.n !== 'brume');
    const lieu = z => { for (const q of deco) if (z >= q.a && z < q.b) return q.n; return ''; };
    // Zones d'un type visibles à l'écran, des deux côtés : [début, fin, côté]
    const vus = (n, m = 120) => { const L = []; for (const z of Z) if (z.n === n) for (const s of z.a < 0 ? [1] : [1, -1]) { const a = s > 0 ? z.a : -z.b, b = s > 0 ? z.b : -z.a; if (b + m > lo && a - m < hi) L.push([a, b, s]); } return L; };
    for (const [a, b] of vus('grotte')) grotte(c, a, b, lo, hi, P, t);
    for (let i = Math.floor((lo - 300) / 146); i <= Math.ceil((hi + 300) / 146); i++) {
      const x = i * 146 + (rnd(i + 300) - 0.5) * 60, q = rnd(i + 200), z = Math.abs(x), fl = Sim.floorAt(x), s = x > 0 ? 1 : -1; if (!inn(x, 220) || fl === null || Sim.floorAt(x - 50) !== fl || Sim.floorAt(x + 50) !== fl) continue;
      const n = lieu(z), bord = lieu(z - 90) !== n || lieu(z + 90) !== n;
      if (n === 'place') { if (i % 2 === 0) column(c, x, fl, 250, P, i); }
      else if (n === 'foret') { if (i % 3 === 0) continue; if (q > 0.4) tree(c, x, fl + 3, 210 + q * 120, P.prop, P.lit); else cypress(c, x, fl + 3, 190 + q * 200, P.prop); }
      else if (n === 'pont') lantern(c, x, fl, P, t + i, s);
      else if (n === 'cimetiere') { if (q > 0.72) tree(c, x, fl + 3, 190 + q * 90, P.prop, P.lit); else if (q < 0.12) statue(c, x, fl, 0.6, s, P.prop, P.lit); }
      else if (n === 'ruines') { if (q > 0.6) column(c, x, fl, 230, P, 4); else if (q > 0.25) house(c, x, fl, 0.9, q, P.prop, P.near, P.lit); }
      else if (n === 'ville') { if (z < 200 || bord) continue; if (i % 2) house(c, x, fl, 1.1, q, P.prop, P.near, P.lit); else lantern(c, x, fl, P, t + i, s); }
      else if (n === 'toits') { c.fillStyle = P.prop; const h = 70 + q * 90; if (q > 0.45) { c.fillRect(x - 20, fl - h, 40, h); c.fillRect(x - 26, fl - h - 9, 52, 12); c.fillStyle = P.sun; for (let k = 0; k < 5; k++) { const u = (t * 0.22 + k / 5 + q) % 1; c.globalAlpha = 0.16 * (1 - u); el(c, x + Math.sin(u * 5 + k) * 12 + u * 40, fl - h - 14 - u * 130, 10 + u * 24, 8 + u * 18); } c.globalAlpha = 1; } else lantern(c, x, fl, P, t + i, s); }
      else if (n === 'quai') { if (i % 3 === 0) lantern(c, x, fl, P, t + i, s); else if (q > 0.4) caisses(c, x, fl, q, P); else { c.fillStyle = P.prop; c.fillRect(x - 9, fl - 34, 18, 34); c.fillRect(x - 14, fl - 40, 28, 9); c.strokeStyle = P.prop; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + 9, fl - 24); c.quadraticCurveTo(x + 76, fl + 14, x + 140, fl - 22); c.stroke(); } }
      else if (n === 'lave' || n === 'fumee') { if (q > 0.5) { c.fillStyle = P.prop; const h = 150 + q * 160; c.beginPath(); c.moveTo(x - 32, fl); c.lineTo(x - 21, fl - h); c.lineTo(x + 21, fl - h); c.lineTo(x + 32, fl); c.fill(); c.fillRect(x - 27, fl - h - 8, 54, 13); c.fillStyle = P.lit; c.globalAlpha = 0.6 + Math.sin(t * 5 + i) * 0.2; el(c, x, fl - 30, 9, 13); c.globalAlpha = 1; } else caisses(c, x, fl, q, P); }
      else if (n === 'mine') { c.fillStyle = P.prop; c.fillRect(x - 60, fl - 236, 14, 236); c.fillRect(x + 46, fl - 236, 14, 236); c.fillRect(x - 74, fl - 250, 148, 18); if (i % 2) lantern(c, x, fl, P, t + i, s); }
      else if (n === 'marche') { if (i % 2) etal(c, x, fl, q, P, t); else lantern(c, x, fl, P, t + i, s); }
      else if (n === 'champ') { if (i % 7 === 0) mill(c, x, fl + 3, 1.15, P.prop, P.lit, t); else if (q > 0.35) meule(c, x, fl, q, P); if (i % 5 === 2) epouvantail(c, x + 70, fl, P, t); }
      else if (n === 'aqueduc') { c.fillStyle = P.prop; c.fillRect(x - 15, fl - 262, 30, 262); c.fillRect(x - 22, fl - 18, 44, 18); }
      else if (n === 'camp') { if (i % 3 === 0) feu(c, x, fl, P, t + i); else if (q > 0.3) tente(c, x, fl, q, P, t); else { c.fillStyle = P.prop; c.fillRect(x - 3, fl - 190, 6, 190); c.fillStyle = q > 0.15 ? '#a3222c' : P.lit; const w = Math.sin(t * 3 + i) * 7; c.beginPath(); c.moveTo(x + 3, fl - 188); c.quadraticCurveTo(x + 34, fl - 196 + w, x + 66, fl - 180 + w); c.lineTo(x + 50, fl - 158 + w); c.lineTo(x + 66, fl - 134 + w); c.quadraticCurveTo(x + 34, fl - 144 + w, x + 3, fl - 134); c.fill(); } }
      else if (n === 'jardin') { if (i % 5 === 0) statue(c, x, fl, 0.7, s, P.prop, P.lit); else if (i % 5 === 3) lantern(c, x, fl, P, t + i, s); else { c.fillStyle = P.prop; c.fillRect(x - 4, fl - 60, 8, 60); if (q > 0.5) for (const [h, k] of [[62, 34], [112, 25], [150, 16]]) el(c, x, fl - h, k, k); else { c.beginPath(); c.moveTo(x - 40, fl - 12); c.lineTo(x, fl - 170); c.lineTo(x + 40, fl - 12); c.fill(); } c.fillRect(x - 74, fl - 34, 148, 34); } }
      else if (n === 'bambous') for (let k = 0; k < 5; k++) { const X = x + k * 30 - 60, H = 300 + rnd(i * 5 + k) * 160, w = Math.sin(t * 0.8 + X * 0.01) * 14; c.strokeStyle = k % 2 ? P.near : P.prop; c.lineWidth = 7; c.beginPath(); c.moveTo(X, fl); c.quadraticCurveTo(X, fl - H * 0.6, X + w, fl - H); c.stroke(); c.fillStyle = c.strokeStyle; for (let j = 2; j < 7; j++) { const u = j / 7, Y = fl - H * u, W = X + w * u * u; c.fillRect(W - 5, Y, 10, 2.5); if (j > 3) { const e = j % 2 ? 1 : -1; c.beginPath(); c.moveTo(W, Y); c.quadraticCurveTo(W + e * 24, Y - 14, W + e * 46, Y + 8); c.quadraticCurveTo(W + e * 20, Y - 2, W, Y); c.fill(); } } }
      else if (n === 'sapins') for (const k of [0, 1]) { const X = x + k * 66 - 30, H = 190 + rnd(i * 2 + k) * 170; for (let j = 0; j < 4; j++) { const Y = fl - H * (0.16 + j * 0.2), W = H * (0.24 - j * 0.045); c.fillStyle = k ? P.near : P.prop; c.beginPath(); c.moveTo(X - W, Y); c.lineTo(X, Y - H * 0.32); c.lineTo(X + W, Y); c.fill(); c.fillStyle = '#eef3fb'; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(X - W * 0.5, Y - H * 0.16); c.lineTo(X, Y - H * 0.32); c.lineTo(X + W * 0.42, Y - H * 0.185); c.quadraticCurveTo(X, Y - H * 0.15, X - W * 0.5, Y - H * 0.16); c.fill(); c.globalAlpha = 1; } }
      else if (n === 'lac') { if (i % 4 === 0) { c.fillStyle = P.prop; c.fillRect(x - 5, fl - 92, 10, 92); c.save(); c.translate(x, fl - 78); c.rotate(-0.07); c.fillRect(-36, -13, 72, 28); c.restore(); } else if (q > 0.45) { c.fillStyle = '#dfeaf6'; c.globalAlpha = 0.35; const h = 50 + q * 90; c.beginPath(); c.moveTo(x - 34, fl); c.lineTo(x - 12, fl - h); c.lineTo(x + 6, fl - h * 0.7); c.lineTo(x + 20, fl - h * 0.86); c.lineTo(x + 40, fl); c.fill(); c.globalAlpha = 1; } }
      else if (n === 'tapis') { if (i % 2) caisses(c, x, fl, q, P); else { c.fillStyle = P.prop; c.fillRect(x - 6, fl - 210, 12, 210); c.fillRect(x - 74, fl - 216, 160, 9); c.save(); c.translate(x + 52, fl - 210); c.rotate(Math.sin(t * 1.4 + i) * 0.12); c.fillRect(-1.5, 0, 3, 50); c.beginPath(); c.arc(0, 62, 13, -1.2, 2.6); c.lineWidth = 6; c.strokeStyle = P.prop; c.stroke(); c.restore(); } }
      else if (n === 'epaves') { c.strokeStyle = P.prop; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { const X = x + k * 44 - 44, H = 120 + rnd(i * 3 + k) * 130; c.lineWidth = 11 - k * 2; c.beginPath(); c.moveTo(X, fl); c.quadraticCurveTo(X - 40, fl - H * 0.6, X + 22, fl - H); c.stroke(); } if (q > 0.6) caisses(c, x, fl, q, P); }
      else if (n === 'fosse') { if (i % 3 === 0) lantern(c, x, fl, P, t + i, s); }
      else if (n === 'allee') { if (i % 2) statue(c, x, fl, 0.8, s, P.prop, P.lit); else column(c, x, fl, 300, P, i); }
    }
    if (Z[0].n === 'fosse') gradins(c, Z[0].b, lo, hi, P, t);
    for (const [a, b] of vus('navire')) { const x0 = Math.max(a, Sim.FLOORS.filter(f => f[0] < b && f[1] > a).reduce((m, f) => Math.min(m, f[0]), 1e9)), x1 = Math.min(b, Sim.FLOORS.filter(f => f[0] < b && f[1] > a).reduce((m, f) => Math.max(m, f[1]), -1e9)); navire(c, (x0 + x1) / 2, (x1 - x0) / 2, P, t); }
    if (A.id === 'horloge' && inn(0, 260)) beffroi(c, 0, 0, P, t);
    for (const [a, b] of vus('aqueduc')) arches(c, a, b, lo, hi, P);
    for (const zn of ['pont', 'cimetiere']) for (const [za, zb] of vus(zn)) for (const f of Sim.FLOORS) {   // parapet du pont, tombes et grille du cimetière
      const x0 = Math.max(f[0], za), x1 = Math.min(f[1], zb), y = f[2]; if (x1 - x0 < 60 || x1 < lo || x0 > hi) continue; c.fillStyle = P.prop;
      if (zn === 'pont') { c.fillRect(x0, y - 46, x1 - x0, 9); for (let x = x0 + 8; x < x1 - 10; x += 27) c.fillRect(x, y - 40, 10, 40); for (const x of [x0, x1 - 22]) c.fillRect(x, y - 60, 22, 60); }
      else { c.fillRect(x0, y - 62, x1 - x0, 3); c.fillRect(x0, y - 16, x1 - x0, 3); for (let x = x0 + 6; x < x1; x += 19) { c.fillRect(x, y - 72, 2.5, 72); c.beginPath(); c.moveTo(x - 3, y - 71); c.lineTo(x + 1.2, y - 82); c.lineTo(x + 5.5, y - 71); c.fill(); } for (let x = x0 + 46, k = 0; x < x1 - 30; x += 88, k++) tomb(c, x + rnd(x) * 22, y, rnd(x + 5), P); }
    }
    for (const n of ['maison', 'salle', 'rouages', 'forge', 'dojo', 'bibliotheque', 'cave', 'bal']) for (const [a, b] of vus(n)) batisse(c, a, b - a, Sim.floorAt(a + 9), P, t, n);
    for (const p of Sim.PIEGES) if (inn(p.x, 260)) { const y = Sim.floorAt(p.x); c.fillStyle = P.lit; if (p.t === 'lame') { c.globalAlpha = 0.2; for (let k = -4; k <= 4; k++) c.fillRect(p.x + k * 34 - 9, y - 1.5, 18, 3); } else { const q = Sim.piege(p, g ? g.tk : 0); c.globalAlpha = q.tremble ? 0.55 + Math.sin(t * 40) * 0.35 : 0.2; c.fillRect(p.x - Sim.MARTEAU.w / 2, y - 3, Sim.MARTEAU.w, 5); } c.globalAlpha = 1; }
    Sim.DOORS.forEach((x, i) => { if (inn(x, 140)) porte(c, x, Sim.floorAt(x), P, g ? g.doors[i] / Sim.OUVRE : 0, R && R.casse[i], 1); });
    for (const [a, b] of vus('herbes', 30)) herbes(c, a, b, lo, hi, P, t, null, 0);
    for (const s of [1, -1]) if (inn(s * Sim.GATE, 420)) gate(c, s * Sim.GATE, GY, s, P, t, World.fall && World.fall.s === s ? World.fall : { v: 0, j: 0 });
    if (Z[0].n === 'place' && inn(0, 200)) fountain(c, 0, 0, P, t);
    for (let i = 1; i < Sim.FLOORS.length; i++) {            // trous : un gouffre qui s'assombrit
      const a = Sim.FLOORS[i - 1], b = Sim.FLOORS[i]; if (b[0] - a[1] < 5 || b[0] < lo || a[1] > hi) continue;
      const y = Math.max(a[2], b[2]), v = A.trou, x0 = a[1] - 4, x1 = b[0] + 4, G = c.createLinearGradient(0, y, 0, y + 170);
      if (v) { G.addColorStop(0, v === 'lave' ? '#ffb53a' : P.mid); G.addColorStop(0.35, v === 'lave' ? '#e0471b' : P.near); G.addColorStop(1, v === 'lave' ? '#5a0f12' : P.soil2); c.fillStyle = G; const niv = v === 'lave' ? 62 : 48; for (let k = 0; k < 2; k++) { c.globalAlpha = k ? 1 : 0.6; c.beginPath(); c.moveTo(x0, y + 700); for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + niv - k * -9 + Math.sin(x * 0.05 + t * (v === 'lave' ? 1.3 : 2.4) + k * 2) * 5); c.lineTo(x1, y + 700); c.fill(); } c.globalAlpha = 1;
        c.fillStyle = v === 'lave' ? '#ffe08a' : P.sun; for (let k = 0; k < 7; k++) { const u = (t * (0.3 + rnd(k) * 0.3) + rnd(k + 3)) % 1; c.globalAlpha = (1 - u) * 0.8; el(c, x0 + 14 + rnd(k + 8 + i) * (x1 - x0 - 28), y + niv - (v === 'lave' ? u * 90 : -6), v === 'lave' ? 2.4 : 10 * u + 2, v === 'lave' ? 2.4 : 1.4); } c.globalAlpha = 1; continue; }
      G.addColorStop(0, 'rgba(12,6,32,0)'); G.addColorStop(1, 'rgba(12,6,32,.94)'); c.fillStyle = G; c.fillRect(x0, y, x1 - x0, 700);
    }
    for (const [x0, x1, y] of Sim.FLOORS) {
      if (x1 < lo || x0 > hi) continue; const a = Math.max(x0, lo - 20), b = Math.min(x1, hi + 20);
      const g = c.createLinearGradient(0, y, 0, y + 260); g.addColorStop(0, P.soil); g.addColorStop(1, P.soil2);
      c.fillStyle = g; c.fillRect(x0, y, x1 - x0 + (x1 === 0 ? 1 : 0), 700);
      c.fillStyle = P.soil2; for (let k = Math.ceil(a / 74); k * 74 < b - 70; k++) { const q = rnd(k + y), x = k * 74, z = y + 34 + q * 90; c.beginPath(); c.moveTo(x, z); c.lineTo(x + 30 + q * 40, z - 9); c.lineTo(x + 52 + q * 30, z + 5); c.lineTo(x + 20, z + 14 + q * 8); c.fill(); }
      c.fillStyle = P.grass; c.fillRect(x0, y - 2, x1 - x0, 5); c.globalAlpha = 0.35; c.fillRect(x0, y + 3, x1 - x0, 6); c.globalAlpha = 1;
      c.beginPath(); for (let k = Math.ceil(a / 7); k * 7 < b - 3; k++) { const q = rnd(k), x = k * 7; if (x < x0 + 3 || rnd(Math.floor(k / 9)) < 0.45) continue; const h = 5 + q * 15, w = Math.sin(t * 1.6 + k * 0.3) * 2 + (q - 0.5) * 9; c.moveTo(x - 1.6, y); c.lineTo(x + w, y - h); c.lineTo(x + 1.6, y); } c.fill();
    }
    for (const [x0, x1, y] of Sim.PLATS) {
      if (x1 < lo || x0 > hi) continue; c.fillStyle = P.soil; c.fillRect(x0 + 16, y + 6, 9, 24); c.fillRect(x1 - 25, y + 6, 9, 24);
      c.beginPath(); c.roundRect(x0, y, x1 - x0, 15, 6); c.fill(); c.fillStyle = P.grass; c.beginPath(); c.roundRect(x0 - 3, y - 3, x1 - x0 + 6, 8, 4); c.fill();
    }
  };
  function lantern(c, x, y, P, t, s) { if (World.theme) return World.LN.lantern(c, x, y, P, t, s);
    c.fillStyle = P.prop; c.fillRect(x - 4, y - 190, 8, 190); c.fillRect(x - 12, y - 12, 24, 12); c.fillRect(x - (s < 0 ? 40 : 4), y - 192, 44, 6);
    const lx = x + s * 34, a = Math.sin(t * 1.3) * 0.07; c.save(); c.translate(lx, y - 188); c.rotate(a); c.fillRect(-1, 0, 2, 14); c.fillRect(-11, 13, 22, 5); c.fillRect(-9, 42, 18, 4);
    c.fillStyle = P.lit; c.globalAlpha = 0.13; el(c, 0, 30, 58, 58); c.globalAlpha = 0.2; el(c, 0, 30, 30, 30); c.globalAlpha = 1; c.fillRect(-7, 18, 14, 24); c.fillStyle = P.prop; c.fillRect(-1, 18, 2, 24); c.restore();
  }
  function tomb(c, x, y, q, P) { if (World.theme) return World.LN.tomb(c, x, y, q, P);
    c.save(); c.translate(x, y + 2); c.rotate((q - 0.5) * 0.24); c.fillStyle = P.prop; const h = 48 + q * 34;
    if (q < 0.4) { c.fillRect(-5, -h - 24, 10, h + 24); c.fillRect(-21, -h - 4, 42, 10); } else { c.beginPath(); c.roundRect(-20, -h, 40, h, [20, 20, 0, 0]); c.fill(); c.fillStyle = P.lit; c.globalAlpha = 0.16; c.fillRect(-10, -h + 21, 20, 3); c.fillRect(-7, -h + 29, 14, 3); }
    c.restore();
  }
  function column(c, x, y, h, P, i) { if (World.theme) return World.LN.column(c, x, y, h, P, i);
    c.fillStyle = P.prop; const b = i % 4 === 0 ? 0.62 : 1; h *= b;
    c.fillRect(x - 24, y - 16, 48, 20); c.fillRect(x - 16, y - h, 32, h); if (b === 1) c.fillRect(x - 25, y - h - 12, 50, 14); else { c.beginPath(); c.moveTo(x - 16, y - h); c.lineTo(x - 5, y - h - 15); c.lineTo(x + 5, y - h - 4); c.lineTo(x + 16, y - h - 22); c.lineTo(x + 16, y - h); c.fill(); }
    c.globalAlpha = 0.12; c.fillStyle = P.lit; c.fillRect(x - 16, y - h, 7, h - 16); c.globalAlpha = 1;
    
  }
  function fountain(c, x, y, P, t) { if (World.theme) return World.LN.fountain(c, x, y, P, t);
    c.fillStyle = P.prop; c.fillRect(x - 13, y - 126, 26, 126); c.beginPath(); c.moveTo(x - 62, y - 130); c.quadraticCurveTo(x, y - 74, x + 62, y - 130); c.fill();
    statue(c, x, y - 96, 0.52, 1, P.prop, P.lit); c.beginPath(); c.roundRect(x - 128, y - 36, 256, 40, [10, 10, 0, 0]); c.fill(); c.fillRect(x - 138, y - 42, 276, 11);
    c.strokeStyle = P.sun; c.lineWidth = 3; c.globalAlpha = 0.5; c.setLineDash([16, 9]); c.lineDashOffset = -t * 130;
    for (const s of [-1, 1]) for (const k of [0, 16]) { c.beginPath(); c.moveTo(x + s * (56 - k), y - 128); c.quadraticCurveTo(x + s * (92 - k), y - 130, x + s * (98 - k), y - 42); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1;
  }
  function gate(c, x, y, s, P, t, F) {
    if (World.theme) World.LN.torii(c, x, y, 186, 372, P.prop);
    // La lame, suspendue sous l'étoffe… puis au sol
    const by = y - 262 + F.v * 226 + F.j * Math.sin(t * 70) * 3, bx = x + F.j * Math.sin(t * 83) * 2;
    c.strokeStyle = P.prop; c.lineWidth = 3; for (const k of [-70, 70]) { c.beginPath(); c.moveTo(bx + k, by); c.lineTo(bx + k + (F.v > 0.05 ? 9 * Math.sin(t * 3 + k) : 0), F.v > 0.05 ? by - 46 : y - 326); c.stroke(); }
    const sg = c.createLinearGradient(0, by, 0, by + 64); sg.addColorStop(0, '#59646e'); sg.addColorStop(0.62, '#a9b6bf'); sg.addColorStop(1, '#f1f6f8'); c.fillStyle = sg; c.beginPath(); c.moveTo(bx - 122, by - 6); c.lineTo(bx + 122, by - 6); c.lineTo(bx + 122, by + 62); c.lineTo(bx - 122, by + 24); c.fill();
    c.fillStyle = '#353b43'; c.fillRect(bx - 124, by - 14, 248, 14); if (F.red) { c.fillStyle = '#b00f1b'; c.beginPath(); c.moveTo(bx - 50, by + 35); c.lineTo(bx + 62, by + 53); c.quadraticCurveTo(bx + 30, by + 14, bx + 4, by + 27); c.quadraticCurveTo(bx - 22, by + 8, bx - 50, by + 35); c.fill(); }
    c.fillStyle = P.prop; for (const k of [-150, 150]) { c.fillRect(x + k - 27, y - 330, 54, 330); c.fillRect(x + k - 37, y - 344, 74, 18); c.fillRect(x + k - 37, y - 18, 74, 20); statue(c, x + k, y - 340, 0.42, k < 0 ? 1 : -1, P.prop, P.lit); }
    const col = s > 0 ? '#c98a2b' : '#2f6f93';
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 124, y - 322); c.lineTo(x + 124, y - 322); for (let i = 8; i >= 0; i--) { const px = x - 124 + i * 31; c.lineTo(px, y - 250 + (i % 2 ? 24 : 0) + Math.sin(t * 2 + i) * 4); } c.fill();
  }
  // Grande salle traversée par le chemin : mur du fond, fenêtres éclairées, toit
  function batisse(c, x, w, y, P, t, genre) {
    const H = 322, noir = genre === 'salle' || genre === 'forge' || genre === 'cave', papier = genre === 'dojo' || World.theme && ['maison', 'salle'].includes(genre); c.fillStyle = noir ? P.near : P.mid; c.fillRect(x, y - H, w, H);
    if (genre === 'rouages') {                                 // engrenages géants qui tournent derrière les duellistes
      for (let k = 0; k < 6; k++) { const r = 62 + rnd(k + 4) * 74, X = x + w * (k + 0.5) / 6, Y = y - 150 - (k % 2 ? 62 : -26), n = Math.round(r / 7), a = t * (k % 2 ? -26 : 26) / r; c.fillStyle = k % 2 ? P.near : P.far; c.beginPath(); for (let j = 0; j < n * 4; j++) { const q = a + j * Math.PI / (n * 2), R = j % 4 < 2 ? r : r - 13; c.lineTo(X + Math.cos(q) * R, Y + Math.sin(q) * R); } c.fill(); c.fillStyle = P.mid; for (let j = 0; j < 5; j++) { const q = a + j * 1.2566; el(c, X + Math.cos(q) * r * 0.5, Y + Math.sin(q) * r * 0.5, r * 0.17, r * 0.17); } c.fillStyle = P.lit; c.globalAlpha = 0.7; el(c, X, Y, 7, 7); c.globalAlpha = 1; }
    } else if (genre === 'forge') {                            // fours rougeoyants
      for (let k = 0; k < 4; k++) { const X = x + w * (k + 0.5) / 4 + 60, b = 0.7 + Math.sin(t * 6 + k * 2) * 0.12 + Math.sin(t * 17 + k) * 0.06; c.fillStyle = P.prop; c.beginPath(); c.roundRect(X - 74, y - 196, 148, 196, [60, 60, 0, 0]); c.fill(); c.fillRect(X - 26, y - H, 52, 130); const fg = c.createRadialGradient(X, y - 40, 6, X, y - 60, 150); fg.addColorStop(0, '#fff0a8'); fg.addColorStop(0.25, '#ff9a2e'); fg.addColorStop(0.6, 'rgba(220,60,20,.7)'); fg.addColorStop(1, 'rgba(160,30,10,0)'); c.globalAlpha = b; c.fillStyle = fg; c.beginPath(); c.roundRect(X - 46, y - 124, 92, 100, [42, 42, 0, 0]); c.fill(); c.globalAlpha = b * 0.35; el(c, X, y - 60, 170, 130); c.globalAlpha = 1; c.fillStyle = P.prop; for (let j = -2; j <= 2; j++) c.fillRect(X + j * 18 - 2, y - 124, 4, 100); }
    } else if (genre === 'bibliotheque') {                     // rayonnages, échelle et chandelles
      const T = ['#7c2f35', '#3f5f6e', '#8a6a35', '#4d5a3c', '#5a4470', P.near], n = Math.round(w / 150); for (let k = 0; k < n; k++) { const X = x + 14 + k * (w - 28) / n, W = (w - 28) / n - 14; c.fillStyle = P.prop; c.fillRect(X, y - 236, W, 214); for (let e = 0; e < 5; e++) for (let b = 0, u = X + 6; u < X + W - 9; b++) { const q = rnd(k * 31 + e * 7 + b * 3.1), l = 5 + q * 6, h = 24 + rnd(b + e * 5 + k) * 9; if (q > 0.07) { c.fillStyle = T[Math.floor(q * 83) % 6]; c.globalAlpha = 0.72; c.fillRect(u, y - 26 - e * 42 - h, l, h); c.globalAlpha = 1; } u += l + 1.5; } }
      c.strokeStyle = P.near; c.lineWidth = 5; const E = x + w * 0.62; c.beginPath(); c.moveTo(E, y); c.lineTo(E + 44, y - 236); c.moveTo(E + 26, y); c.lineTo(E + 70, y - 236); for (let k = 1; k < 9; k++) { c.moveTo(E + k * 4.8, y - k * 26); c.lineTo(E + 26 + k * 4.8, y - k * 26); } c.stroke();
    } else if (genre === 'cave') {                             // voûtes et tonneaux
      for (let k = 0; k < 4; k++) { const X = x + w * (k + 0.5) / 4; c.fillStyle = P.prop; c.beginPath(); c.roundRect(X - w / 9, y - 238, w / 4.5, 216, [90, 90, 0, 0]); c.fill(); for (const [a, b] of [[-38, 0], [38, 0], [0, 58]]) { c.fillStyle = '#4a3222'; el(c, X + a, y - 54 - b, 34, 32); c.fillStyle = '#2f1f16'; el(c, X + a, y - 54 - b, 27, 25); c.fillStyle = '#7a6248'; el(c, X + a, y - 48 - b, 4, 4); } }
    } else if (genre === 'bal') {                              // lustres, tentures et danseurs masqués
      for (let k = 0; k < 6; k++) { const X = x + w * (k + 0.5) / 6; c.fillStyle = P.lit; c.globalAlpha = 0.5; c.beginPath(); c.roundRect(X - 40, y - 236, 80, 212, [40, 40, 0, 0]); c.fill(); c.globalAlpha = 1; c.fillStyle = '#8e1f2f'; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(X + e * 58, y - 246); c.lineTo(X + e * 6, y - 246); c.quadraticCurveTo(X + e * 16, y - 150, X + e * 50, y - 110); c.lineTo(X + e * 58, y - 24); c.fill(); } }
      for (let k = 0; k < 7; k++) { const a = t * (1.1 + rnd(k) * 0.5) + k * 2, X = x + 80 + k * (w - 160) / 6 + Math.sin(a) * 34, B = Math.abs(Math.sin(a * 2)) * 6; c.fillStyle = k % 2 ? P.near : P.prop; for (const e of [-1, 1]) { const u = X + e * (8 + 5 * Math.cos(a)); el(c, u, y - 104 - B, 9, 11); c.beginPath(); c.moveTo(u - 6, y - 96 - B); c.lineTo(u + 6, y - 96 - B); c.lineTo(u + (e > 0 ? 26 : 9), y - 20); c.lineTo(u - (e > 0 ? 9 : 14), y - 20); c.fill(); } }
      for (let k = 0; k < 3; k++) { const X = x + w * (k + 0.5) / 3, Y = y - 262; c.fillStyle = P.prop; c.fillRect(X - 2, y - H, 4, 62); c.fillRect(X - 46, Y, 92, 5); for (let j = -2; j <= 2; j++) { c.fillStyle = '#fff2c0'; el(c, X + j * 21, Y - 9, 3.4, 7 + Math.sin(t * 9 + j + k)); } c.fillStyle = P.lit; c.globalAlpha = 0.16; el(c, X, Y, 105, 60); c.globalAlpha = 1; }
    } else if (papier) for (let k = 0; k < Math.floor(w / 100); k++) {        // cloisons de papier
      const X = x + 30 + k * (w - 60) / Math.floor(w / 100), W = (w - 60) / Math.floor(w / 100) - 12, on = noir ? 0 : rnd(k + x) > 0.25;
      c.fillStyle = on ? P.lit : P.near; c.globalAlpha = on ? 0.62 : 0.6; c.fillRect(X, y - 222, W, 196); c.globalAlpha = 1; c.fillStyle = P.near; for (let j = 1; j < 4; j++) c.fillRect(X + W * j / 4 - 1.5, y - 222, 3, 196); for (let j = 1; j < 5; j++) c.fillRect(X, y - 222 + 196 * j / 5 - 1.5, W, 3); }
    else for (let k = 0; k < 5; k++) { const X = x + w * (k + 0.5) / 5, on = !noir; c.fillStyle = on ? P.lit : P.prop; c.globalAlpha = on ? 0.6 : 0.5; c.beginPath(); c.roundRect(X - 34, y - 226, 68, 150, [34, 34, 0, 0]); c.fill(); c.globalAlpha = 1; c.fillStyle = P.near; c.fillRect(X - 2, y - 226, 4, 150); c.fillRect(X - 34, y - 160, 68, 4); }
    c.fillStyle = P.prop; c.fillRect(x, y - 252, w, 12); c.fillRect(x, y - 24, w, 24); for (let k = 1; k < 4; k++) c.fillRect(x + w * k / 4 - 9, y - H, 18, H);
    if (genre === 'dojo') { for (let k = 0; k < 11; k++) { const X = x + 60 + k * (w - 120) / 10, B = Math.max(0, (World.clameur || 0)) * Math.abs(Math.sin(t * 12 + k * 1.7)) * 9; c.fillStyle = P.near; c.beginPath(); c.ellipse(X, y - 20, 19, 23, 0, 0, 7); c.fill(); el(c, X, y - 52 - B, 9.5, 11); if (k % 3 === 0) el(c, X, y - 65 - B, 4, 4); } }
    c.fillStyle = P.prop; if (papier || World.theme) { c.beginPath(); c.moveTo(x - 96, y - H - 6); c.quadraticCurveTo(x + 20, y - H - 40, x + w * 0.16, y - H - 128); c.lineTo(x + w * 0.84, y - H - 128); c.quadraticCurveTo(x + w - 20, y - H - 40, x + w + 96, y - H - 6); c.lineTo(x + w + 70, y - H + 18); c.lineTo(x - 70, y - H + 18); c.fill(); c.fillRect(x + w * 0.14, y - H - 140, w * 0.72, 14); }
    else { c.beginPath(); c.moveTo(x - 46, y - H + 14); c.lineTo(x + 60, y - H - 116); c.lineTo(x + w - 60, y - H - 116); c.lineTo(x + w + 46, y - H + 14); c.fill(); c.fillRect(x + w * 0.7, y - H - 176, 40, 80); }
  }
  // Porte vue de profil : battant épais fermé, qui pivote vers nous en s'ouvrant ; éclats quand on la défonce
  function porte(c, x, y, P, u, casse, s) {
    const h = 206; c.fillStyle = P.prop; c.fillRect(x - 15, y - 322, 30, 322 - h); c.fillRect(x - 21, y - h - 12, 42, 14); c.fillRect(x - 21, y - 6, 42, 8);
    if (casse) { c.fillStyle = P.lit; c.globalAlpha = 0.55; for (const [dx, a, b] of [[-7, 34, 1], [1, 22, 1], [7, 42, 1], [-5, 18, 0], [4, 26, 0]]) { c.beginPath(); const Y = b ? y - h : y - 4, d = b ? 1 : -1; c.moveTo(x + dx - 4, Y); c.lineTo(x + dx + 1, Y + d * a); c.lineTo(x + dx + 4, Y); c.fill(); } c.globalAlpha = 1; return; }
    const o = Math.min(1, u), W = 9 + o * 62, k = o * 15; c.fillStyle = '#17121c'; c.beginPath(); c.moveTo(x - 10, y - h); c.lineTo(x - 10 + (W + 11) * 1, y - h - k); c.lineTo(x - 10 + W + 11, y + k * 0.6); c.lineTo(x - 10, y); c.fill();
    c.fillStyle = World.theme ? '#b5493a' : '#9a6a3c'; c.beginPath(); c.moveTo(x - 7, y - h + 4); c.lineTo(x - 7 + W + 5, y - h + 4 - k); c.lineTo(x - 7 + W + 5, y - 4 + k * 0.6); c.lineTo(x - 7, y - 4); c.fill();
    c.fillStyle = 'rgba(0,0,0,.32)'; for (const q of [0.2, 0.5, 0.8]) c.fillRect(x - 7, y - h * q - 4 - k * 0.3, W + 5, 8); c.fillStyle = P.lit; el(c, x + (o ? W - 8 : 0), y - 92, 3.4, 5);
  }
  function etal(c, x, y, q, P, t) { const T = ['#a3222c', '#2f6f86', '#b8862f', '#4e7a48'][Math.floor(q * 40) % 4]; c.fillStyle = P.prop; for (const k of [-56, 50]) c.fillRect(x + k, y - 132, 6, 132); c.fillRect(x - 60, y - 54, 120, 54); for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#e9dfcc' : T; c.globalAlpha = 0.85; const X = x - 72 + k * 24; c.beginPath(); c.moveTo(X + 6, y - 158); c.lineTo(X + 26, y - 158); c.lineTo(X + 24, y - 122); c.quadraticCurveTo(X + 12, y - 110 + Math.sin(t * 2 + k) * 2, X, y - 122); c.fill(); } c.globalAlpha = 1; for (let k = 0; k < 9; k++) { c.fillStyle = [T, P.lit, '#7f9a4a'][k % 3]; c.globalAlpha = 0.8; el(c, x - 46 + k * 11.5, y - 58 - (k % 2) * 7, 6, 6); } c.globalAlpha = 1; }
  function meule(c, x, y, q, P) { c.fillStyle = P.prop; c.beginPath(); c.moveTo(x - 46, y); c.quadraticCurveTo(x - 44, y - 62 - q * 26, x, y - 88 - q * 30); c.quadraticCurveTo(x + 44, y - 62 - q * 26, x + 46, y); c.fill(); }
  function epouvantail(c, x, y, P, t) { c.fillStyle = P.prop; c.fillRect(x - 3, y - 150, 6, 150); c.fillRect(x - 46, y - 118, 92, 6); el(c, x, y - 156, 13, 15); c.beginPath(); c.moveTo(x - 26, y - 162); c.lineTo(x + 26, y - 162); c.lineTo(x + 8, y - 170); c.lineTo(x + 3, y - 192); c.lineTo(x - 10, y - 170); c.fill(); const w = Math.sin(t * 2.4) * 6; c.beginPath(); c.moveTo(x - 44, y - 122); c.lineTo(x + 44, y - 122); c.lineTo(x + 34 + w, y - 84); c.lineTo(x + 18, y - 98); c.lineTo(x + 10 + w, y - 56); c.lineTo(x - 12 + w, y - 62); c.lineTo(x - 18, y - 98); c.lineTo(x - 36 + w, y - 80); c.fill(); }
  function tente(c, x, y, q, P, t) { const W = 74 + q * 26, H = 108 + q * 40; c.fillStyle = P.prop; c.beginPath(); c.moveTo(x - W, y); c.lineTo(x, y - H); c.lineTo(x + W, y); c.fill(); c.fillStyle = P.lit; c.globalAlpha = 0.45 + Math.sin(t * 4 + q * 9) * 0.08; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x, y - H * 0.62); c.lineTo(x + 17, y); c.fill(); c.globalAlpha = 1; c.fillStyle = P.prop; c.fillRect(x - 2, y - H - 20, 4, 24); }
  function feu(c, x, y, P, t) { c.fillStyle = P.lit; c.globalAlpha = 0.13 + Math.sin(t * 9) * 0.02; el(c, x, y - 34, 105, 82); c.globalAlpha = 1; for (const [h, col, k] of [[62, '#d8401c', 0], [44, '#ff9a2e', 1], [25, '#ffe9a0', 2]]) { const w = Math.sin(t * 8 + k * 2) * 7, H = h * (1 + Math.sin(t * 13 + k) * 0.1); c.fillStyle = col; c.beginPath(); c.moveTo(x - h * 0.33, y - 8); c.quadraticCurveTo(x - h * 0.4, y - H * 0.55, x + w, y - 8 - H); c.quadraticCurveTo(x + h * 0.42, y - H * 0.45, x + h * 0.33, y - 8); c.fill(); } c.fillStyle = P.prop; c.save(); c.translate(x, y - 7); for (const a of [-0.22, 0.22]) { c.save(); c.rotate(a); c.fillRect(-38, -5, 76, 10); c.restore(); } c.restore(); }
  function arches(c, a, b, lo, hi, P) { const n = Math.max(1, Math.round((b - a) / 190)), W = (b - a) / n, y = Sim.floorAt(a + 5); c.fillStyle = P.near; c.beginPath(); c.rect(a, y - 372, b - a, 372); for (let k = 0; k < n; k++) { const x = a + k * W; if (x > hi || x + W < lo) continue; c.moveTo(x + 24, y); c.lineTo(x + 24, y - 178); c.arc(x + W / 2, y - 178, W / 2 - 24, Math.PI, 0); c.lineTo(x + W - 24, y); c.closePath(); c.moveTo(x + 40, y - 300); c.arc(x + W * 0.32, y - 306, 26, Math.PI, 0); c.lineTo(x + W * 0.32 + 26, y - 290); c.lineTo(x + W * 0.32 - 26, y - 290); c.closePath(); c.moveTo(x + W * 0.7 + 26, y - 306); c.arc(x + W * 0.7, y - 306, 26, 0, Math.PI, true); c.lineTo(x + W * 0.7 - 26, y - 290); c.lineTo(x + W * 0.7 + 26, y - 290); c.closePath(); } c.fill('evenodd'); c.fillStyle = P.prop; c.fillRect(a - 8, y - 384, b - a + 16, 16); c.fillRect(a, y - 268, b - a, 6); }
  function grotte(c, a, b, lo, hi, P, t) {                     // voûte, stalactites et cristaux qui luisent
    const y = Sim.floorAt(a + 5), x0 = Math.max(a, lo), x1 = Math.min(b, hi); c.fillStyle = P.near; c.fillRect(x0, y - 700, x1 - x0, 700); c.fillStyle = P.mid; c.globalAlpha = 0.5; for (let k = Math.floor(x0 / 260); k * 260 < x1 + 200; k++) { const X = k * 260 + rnd(k) * 80; if (X > a + 150 && X < b - 150) el(c, X, y - 90, 130, 150 + rnd(k + 2) * 60); } c.globalAlpha = 1;
    c.fillStyle = P.prop; c.beginPath(); c.moveTo(x0, y - 720); for (let k = Math.floor(x0 / 34); k <= Math.ceil(x1 / 34); k++) { const X = Math.max(x0, Math.min(x1, k * 34)), q = rnd(k + 900), e = Math.min(1, Math.min(X - a, b - X) / 200); c.lineTo(X, y - 330 - 60 * e + (k % 2 ? q * q * 150 : 0) + (1 - e) * 60); } c.lineTo(x1, y - 720); c.fill();
    for (let k = Math.floor(x0 / 120); k * 120 < x1; k++) { const q = rnd(k + 77), X = k * 120 + q * 60; if (X < a + 40 || X > b - 60 || q < 0.35) continue; const col = q > 0.7 ? '#7fe3ff' : '#c79bff', h = 34 + q * 52; c.fillStyle = col; c.globalAlpha = 0.12 + Math.sin(t * 1.4 + k) * 0.04; el(c, X, y - h * 0.6, 62, 62); c.globalAlpha = 0.85; for (const [d, u] of [[-12, 0.6], [0, 1], [13, 0.7]]) { c.beginPath(); c.moveTo(X + d - 7, y); c.lineTo(X + d * 1.6 - 5, y - h * u * 0.8); c.lineTo(X + d * 1.8, y - h * u); c.lineTo(X + d * 1.6 + 6, y - h * u * 0.75); c.lineTo(X + d + 7, y); c.fill(); } c.globalAlpha = 1; }
  }
  function caisses(c, x, y, q, P) { c.fillStyle = P.prop; const w = 46 + q * 20; c.fillRect(x - w, y - w * 0.8, w, w * 0.8); c.fillRect(x + 3, y - w * 0.66, w * 0.8, w * 0.66); if (q > 0.6) c.fillRect(x - w * 0.6, y - w * 1.45, w * 0.85, w * 0.62); c.fillStyle = P.lit; c.globalAlpha = 0.13; c.fillRect(x - w + 4, y - w * 0.8 + 4, w - 8, 3); c.fillRect(x - w + 4, y - 10, w - 8, 3); c.globalAlpha = 1; }
  function beffroi(c, x, y, P, t) {                            // tour de l'horloge
    c.fillStyle = P.prop; c.fillRect(x - 74, y - 430, 148, 430); c.fillRect(x - 88, y - 446, 176, 20); c.fillRect(x - 86, y - 22, 172, 22); c.beginPath(); c.moveTo(x - 92, y - 444); c.lineTo(x, y - 610); c.lineTo(x + 92, y - 444); c.fill();
    c.fillStyle = P.lit; c.globalAlpha = 0.16; el(c, x, y - 350, 92, 92); c.globalAlpha = 1; el(c, x, y - 350, 54, 54); c.fillStyle = P.prop; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; el(c, x + Math.cos(a) * 45, y - 350 + Math.sin(a) * 45, k % 3 ? 2 : 4, k % 3 ? 2 : 4); }
    c.strokeStyle = P.prop; c.lineCap = 'round'; for (const [a, l, w] of [[t * 0.35, 40, 4], [t * 0.029, 26, 6]]) { c.lineWidth = w; c.beginPath(); c.moveTo(x, y - 350); c.lineTo(x + Math.sin(a) * l, y - 350 - Math.cos(a) * l); c.stroke(); }
    c.fillStyle = P.near; c.beginPath(); c.roundRect(x - 30, y - 124, 60, 102, [30, 30, 0, 0]); c.fill();
  }
  function navire(c, x, w, P, t) {                             // trois-mâts amarré : mâts, voiles, haubans, bastingage
    for (const [k, h] of [[-0.62, 400], [0, 520], [0.62, 420]]) { const X = x + k * w, b = Math.sin(t * 0.8 + k) * 8; c.fillStyle = P.prop; c.fillRect(X - 8, -h, 16, h); for (const [v, l] of [[0.93, 0.62], [0.58, 0.9]]) { const Y = -h * v, L = 150 * l; c.fillStyle = P.prop; c.fillRect(X - L - 8, Y - 5, L * 2 + 16, 8); c.globalAlpha = 0.8; c.fillStyle = P.near; c.beginPath(); c.moveTo(X - L, Y + 3); c.lineTo(X + L, Y + 3); c.quadraticCurveTo(X + L + 14 + b, Y + h * 0.15, X + L - 8, Y + h * 0.27); c.quadraticCurveTo(X, Y + h * 0.21, X - L + 8, Y + h * 0.27); c.quadraticCurveTo(X - L + 14 + b, Y + h * 0.15, X - L, Y + 3); c.fill(); c.globalAlpha = 1; }
      c.strokeStyle = P.prop; c.lineWidth = 2; for (const s of [-1, 1]) for (const q of [90, 130]) { c.beginPath(); c.moveTo(X, -h * 0.9); c.lineTo(X + s * q, 0); c.stroke(); } }
    c.fillStyle = P.prop; c.fillRect(x - w, -44, w * 2, 8); for (let X = x - w + 6; X < x + w - 8; X += 34) c.fillRect(X, -38, 7, 38);
    c.fillStyle = '#c0392b'; const f = Math.sin(t * 5) * 6; c.beginPath(); c.moveTo(x, -520); c.quadraticCurveTo(x + 30, -530 + f, x + 58, -512 + f); c.lineTo(x, -496); c.fill();
  }
  function gradins(c, W, lo, hi, P, t) {                       // la foule, qui se lève à chaque mort
    const C = Math.max(0, World.clameur || 0), a = Math.max(lo, -W), b = Math.min(hi, W); if (b < a) return;
    for (let r = 3; r >= 0; r--) { const y = -46 - r * 44; c.fillStyle = r % 2 ? P.near : P.prop; for (let k = Math.ceil(a / 31); k * 31 < b; k++) { const q = rnd(k * 3.7 + r * 11), X = k * 31 + (r % 2) * 15 + (q - 0.5) * 8, B = Math.sin(t * (7 + q * 5) + k) * (1.4 + C * 13); el(c, X, y - 20 - Math.abs(B), 7.4 + q * 2, 9); c.beginPath(); c.ellipse(X, y + 6 - Math.abs(B) * 0.7, 13, 19, 0, 0, 7); c.fill(); if (C > 0.15 && q > 0.35) { c.fillRect(X - 13, y - 36 - Math.abs(B) * 1.5, 4, 32); c.fillRect(X + 9, y - 36 - Math.abs(B) * 1.5, 4, 32); } } c.fillRect(a, y + 14, b - a, 34); c.fillStyle = P.lit; c.globalAlpha = 0.1; c.fillRect(a, y + 14, b - a, 2); c.globalAlpha = 1; }
  }
  // Pièges : dessinés devant les duellistes, leur ombre au sol prévient
  function engin(c, p, P, tk, t) {
    const y = Sim.floorAt(p.x), q = Sim.piege(p, tk);
    if (p.t === 'lame') {
      const py = y - Sim.LAME.h, port = Sim.ARENES[Sim.carte].trou === 'eau'; c.fillStyle = P.prop; c.fillRect(p.x - 64, py - 12, 128, 14); c.fillRect(p.x - 9, py - 60, 18, 60);
      for (let k = 5; k >= 0; k--) { const b = Sim.piege(p, tk - k * 1.7); c.save(); c.translate(p.x, py); c.rotate(-b.a); c.globalAlpha = k ? 0.09 * (6 - k) / 3 : 1; if (!k) { c.fillStyle = '#1b1720'; c.fillRect(-4, 0, 8, Sim.LAME.l - 18); }
        c.translate(0, Sim.LAME.l); c.lineWidth = 5; c.strokeStyle = '#0d0a10';
        if (port) { c.lineCap = 'round'; for (const [w, col] of [[15, '#0d0a10'], [9, '#8fa3a8']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, -46); c.lineTo(0, 12); c.moveTo(-44, -14); c.quadraticCurveTo(-34, 16, 0, 17); c.quadraticCurveTo(34, 16, 44, -14); c.moveTo(-20, -34); c.lineTo(20, -34); c.stroke(); } }
        else { c.beginPath(); c.moveTo(-58, -20); c.quadraticCurveTo(0, -6, 58, -20); c.quadraticCurveTo(40, 22, 0, 24); c.quadraticCurveTo(-40, 22, -58, -20); c.stroke(); c.fillStyle = '#8b98a3'; c.fill(); c.fillStyle = '#eef4f7'; c.beginPath(); c.moveTo(-56, -14); c.quadraticCurveTo(-36, 22, 0, 24); c.quadraticCurveTo(36, 22, 56, -14); c.quadraticCurveTo(30, 12, 0, 13); c.quadraticCurveTo(-30, 12, -56, -14); c.fill(); }
        c.restore(); } c.globalAlpha = 1;
      const m = Math.min(1, Math.max(0, 1 - Math.abs(q.a) * 1.1)); c.fillStyle = 'rgba(0,0,0,.45)'; c.globalAlpha = 0.3 + m * 0.6; el(c, q.x, y + 2, 34, 5); c.globalAlpha = 1;
    } else {
      const W = Sim.MARTEAU.w, by = y - q.h * 178 + (q.tremble ? Math.sin(t * 70) * 2 : 0), X = p.x + (q.tremble ? Math.sin(t * 57) * 2.5 : 0); c.fillStyle = '#1b1720'; c.fillRect(X - 13, y - 420, 26, 420 - (y - by) - 96); c.fillStyle = '#0d0a10'; c.fillRect(X - W / 2 - 3, by - 101, W + 6, 103); c.fillStyle = '#5c6069'; c.fillRect(X - W / 2, by - 98, W, 98); c.fillStyle = '#8a9099'; c.fillRect(X - W / 2, by - 98, W, 14); c.fillStyle = q.tremble ? '#ffb347' : '#3a3d45'; c.fillRect(X - W / 2, by - 12, W, 12); c.fillStyle = '#0d0a10'; for (const k of [-1, 1]) for (const j of [-72, -34]) el(c, X + k * (W / 2 - 13), by + j, 4, 4);
      c.fillStyle = 'rgba(0,0,0,.5)'; c.globalAlpha = 0.25 + (1 - q.h) * 0.5; el(c, p.x, y + 2, W / 2 + 6, 6); c.globalAlpha = 1;
    }
  }
  // Hautes herbes : une rangée derrière les duellistes, une devant ; elles s'écartent au passage et se coupent à la lame
  World.fauche = {};
  function herbes(c, ha, hb, lo, hi, P, t, ps, av) {
    const a = Math.max(lo, ha), b = Math.min(hi, hb), plumes = [], yb = Sim.floorAt(ha + 5); c.save(); c.translate(0, yb);
    for (const [pas, haut, col, gr] of av ? [[8, 112, P.near, 3], [11, 88, P.soil, 9]] : [[10, 138, P.prop, 5]]) {
      c.fillStyle = col; c.beginPath();
      for (let k = Math.ceil(a / pas); k * pas < b; k++) {
        const q = rnd(k * 1.3 + gr), x = k * pas + (q - 0.5) * 6, bord = Math.min(1, (Math.min(x - ha, hb - x) + 40) / 150);
        let h = haut * (0.78 + q * 0.42) * bord, w = Math.sin(t * 1.5 + x * 0.013) * 9 + (q - 0.5) * 26; const cu = av && World.fauche[Math.floor(x / 8)]; if (cu) h *= Math.max(0.3, Math.min(1, 0.3 + (t - cu - 9) / 5));
        if (ps) for (const f of ps) { const d = x - f.x; if (Math.abs(d) < 52 && Math.abs(f.y - yb) < 90 && f.s !== 'dead') { const z = 1 - Math.abs(d) / 52; w += (d < 0 ? -1 : 1) * z * 20 + f.vx * 0.045 * z; } }
        const e = 3.4 + q * 2.6; c.moveTo(x - e, 4); c.quadraticCurveTo(x - e * 0.5 + w * 0.25, -h * 0.6, x + w, -h); c.quadraticCurveTo(x + e + w * 0.25, -h * 0.55, x + e, 4); if (World.theme && h > 70 && k % 5 === 0) plumes.push([x + w, -h, w]);
      } c.fill();
    }
    if (plumes.length) { c.fillStyle = P.lit; c.globalAlpha = av ? 0.75 : 0.4; for (const [x, y, w] of plumes) { c.beginPath(); c.ellipse(x + w * 0.12, y + 6, 4, 17, w * 0.02, 0, 7); c.fill(); } c.globalAlpha = 1; }
    c.restore();
  }
  let nuee = null;
  function brume() { if (nuee) return nuee; nuee = document.createElement('canvas'); nuee.width = 256; nuee.height = 128; const q = nuee.getContext('2d'); q.scale(1, 0.5); const g = q.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(214,218,230,.95)'); g.addColorStop(0.55, 'rgba(208,212,226,.6)'); g.addColorStop(1, 'rgba(205,210,225,0)'); q.fillStyle = g; q.fillRect(0, 0, 256, 256); return nuee; }
  // Ce qui passe DEVANT les duellistes et gêne la vue
  World.voile = (c, cam, P, t, g) => {
    const lo = cam - 760, hi = cam + 760, inn = (x, w) => x + w > lo && x - w < hi;
    for (const z of Sim.ZONES) if (z.n === 'lac' || z.n === 'tapis') for (const s of [1, -1]) {   // surfaces : glace et tapis roulant
      const a = s > 0 ? z.a : -z.b, b = s > 0 ? z.b : -z.a, y = Sim.floorAt(a + 5), x0 = Math.max(a, lo), x1 = Math.min(b, hi); if (x1 <= x0) continue;
      if (z.n === 'lac') { c.fillStyle = '#bfe6ff'; c.fillRect(x0, y, x1 - x0, 20); c.fillStyle = '#ffffff'; c.fillRect(x0, y, x1 - x0, 3); c.globalAlpha = 0.8; for (let k = Math.floor(x0 / 74); k * 74 < x1; k++) { const X = k * 74 + rnd(k) * 30; c.beginPath(); c.moveTo(X, y + 17); c.lineTo(X + 22, y + 5); c.lineTo(X + 34, y + 5); c.lineTo(X + 12, y + 17); c.fill(); } }
      else { const o = -s * (g.tk * 1.5 % 60); c.fillStyle = '#15121a'; c.fillRect(x0, y, x1 - x0, 20); c.fillStyle = P.lit; for (let x = Math.floor(x0 / 60) * 60 + o; x < x1; x += 60) if (x > a + 14 && x < b - 14) { c.beginPath(); c.moveTo(x - s * 10, y + 10); c.lineTo(x + s * 4, y + 3); c.lineTo(x + s * 13, y + 3); c.lineTo(x - s, y + 10); c.lineTo(x + s * 13, y + 17); c.lineTo(x + s * 4, y + 17); c.fill(); } }
      c.globalAlpha = 1; }
    for (const p of Sim.PIEGES) if (inn(p.x, 320)) engin(c, p, P, g.tk, t);
    for (const z of Sim.ZONES) for (const s of z.a < 0 ? [1] : [1, -1]) {
      const za = s > 0 ? z.a : -z.b, zb = s > 0 ? z.b : -z.a; if (zb < lo - 230 || za > hi + 230) continue;
      if (z.n === 'herbes') {
        for (const f of g.p) if (Sim.cache(f.x) === 1 && f.w && f.w !== 'arc' && f.y > Sim.floorAt(za + 5) - 40 && (f.s === 'attack' && f.st < 2 && f.t > 4 && f.t < 20 || f.s === 'slash' || f.s === 'spec' && f.t > 24 && f.t < 60)) { const n = Math.floor(f.x / 8); for (let k = 0; k < 15; k++) { const i = n + f.f * k; if (!(t - World.fauche[i] < 9)) World.fauche[i] = t; } }
        herbes(c, za, zb, lo, hi, P, t, g.p, 1);
      }
      if (z.n === 'brume') {                                  // brume : des nappes qui dérivent, avec des trouées
        const a = za, W = zb - za, im = brume(), nb = Math.round(W / 74), yb = Sim.floorAt(za + 5);
        for (let k = 0; k < nb; k++) { const q = rnd(k + 60), u = (((k + q * 0.6) / nb * W + t * (20 + rnd(k) * 14)) % W + W) % W, x = a + u, e = Math.min(1, Math.min(u, W - u) / 160); if (!inn(x, 330)) continue; const w = 300 + q * 200, h = 120 + rnd(k + 9) * 90; c.globalAlpha = e * (0.5 + 0.26 * Math.sin(t * 0.6 + k * 2)); c.drawImage(im, x - w / 2, yb - 56 - h / 2 - rnd(k + 30) * 50, w, h); } c.globalAlpha = 1;
      }
      if (Sim.NOIR.includes(z.n)) {                                  // salle obscure : seules les lampes percent le noir
        const x0 = za, SW = zb - za, nl = Math.round(SW / 262), y = Sim.floorAt(x0 + 9); c.save(); c.beginPath(); c.rect(x0 + 15, y - 322, SW - 30, 322); const L = [];
        for (let k = 0; k < nl; k++) { const X = x0 + SW * (k + 0.5) / nl, A = Math.sin(t * 0.9 + k * 1.7) * 0.2, hx = X + Math.sin(A) * 90, hy = y - 322 + Math.cos(A) * 90, bx = X + Math.sin(A) * 400; L.push([X, hx, hy, A]); c.moveTo(hx - 13, hy + 8); c.lineTo(bx - 92, y); c.lineTo(bx + 92, y); c.lineTo(hx + 13, hy + 8); c.closePath(); }
        c.fillStyle = 'rgba(6,5,14,.86)'; c.fill('evenodd');
        for (const [X, hx, hy, A] of L) { const lg = c.createLinearGradient(0, hy, 0, y); lg.addColorStop(0, P.lit); lg.addColorStop(1, 'rgba(255,220,150,0)'); c.globalAlpha = 0.3; c.fillStyle = lg; const bx = X + Math.sin(A) * 400; c.beginPath(); c.moveTo(hx - 13, hy + 8); c.lineTo(bx - 92, y); c.lineTo(bx + 92, y); c.lineTo(hx + 13, hy + 8); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#0c0a14'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X, y - 322); c.lineTo(hx, hy); c.stroke(); c.fillStyle = '#0c0a14'; c.beginPath(); c.moveTo(hx - 7, hy - 8); c.lineTo(hx + 7, hy - 8); c.lineTo(hx + 20, hy + 9); c.lineTo(hx - 20, hy + 9); c.fill(); c.fillStyle = P.lit; el(c, hx, hy + 10, 9, 4); }
        c.restore();
      }
    }
    const M = Sim.ARENES[Sim.carte].meteo; if (M) {              // neige ou pluie, sauf à l'abri
      const abri = Sim.ZONES.filter(z => Sim.DOORS.includes(z.b) || z.n === 'grotte').flatMap(z => z.a < 0 ? [[z.a, z.b]] : [[z.a, z.b], [-z.b, -z.a]]); c.fillStyle = '#f2f6ff'; c.strokeStyle = '#b9cbe0'; c.lineWidth = 1.5;
      c.beginPath(); for (let k = 0; k < (M === 'neige' ? 110 : 90); k++) { const v = 0.6 + rnd(k) * 0.8, L = 1520, x = lo + (((rnd(k + 200) * L - cam * 1 + (M === 'neige' ? Math.sin(t * v + k) * 30 - t * 60 * v : -t * 190)) % L) + L) % L, y = (rnd(k + 400) * 760 + t * (M === 'neige' ? 80 : 1150) * v) % 760 - 640; if (abri.some(a => x > a[0] - 90 && x < a[1] + 90)) continue; if (M === 'neige') { c.globalAlpha = 0.75; el(c, x, y, 1.5 + v * 1.6, 1.5 + v * 1.6); } else { c.moveTo(x, y); c.lineTo(x - 5, y + 26 * v); } }
      if (M === 'pluie') { c.globalAlpha = 0.4; c.stroke(); } c.globalAlpha = 1; }
  };
  World.front = (c, cam, P, t, vy) => {   // herbes floues tout devant
    c.fillStyle = P.soil2; strew(cam, 1.35, 230, 77, (x, q, i) => { for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.2 + Math.sin(t + i + k) * 0.04, h = 42 + rnd(i * 9 + k) * 52; c.beginPath(); c.moveTo(x + k * 8 - 5, 730); c.quadraticCurveTo(x + k * 8 + a * 20, 730 - h * 0.6, x + k * 8 + a * h, 724 - h); c.quadraticCurveTo(x + k * 8 + a * 26 + 6, 730 - h * 0.5, x + k * 8 + 7, 730); c.fill(); } });
  };
  window.World = World;
})();
