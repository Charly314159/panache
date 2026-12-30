/* Thème « Lune d'encre » : héros, décors et effets propres au jeu. Purement visuel, aucune règle ne change. */
(function () {
  'use strict';
  const { el, rnd } = World;
  const poly = (c, col, a) => { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.fill(); };
  const SKINS = [
    { nom: 'Kaze', look: 'paille', trail: '#11151f', skin: '#c08d68', coat: '#4d5a3c', coat2: '#363f2b', trim: '#c9b26a', leg: '#2d3040', leg2: '#20222f', boot: '#171620', hair: '#191720', sash: '#cdb873', sash2: '#8d7a43', glove: '#5a4632', cape: '#cdb873', plume: '#dcc987', rim: '#f0e3b4' },
    { nom: 'Hibana', look: 'heron', trail: '#ff9838', skin: '#e4bfa2', coat: '#54406f', coat2: '#3b2c51', trim: '#e58a3c', leg: '#33364a', leg2: '#242637', boot: '#15141d', hair: '#e9e4dc', sash: '#e58a3c', sash2: '#a75a22', glove: '#d8cfc2', cape: '#e58a3c', plume: '#ffb36b', rim: '#ffffff' }
  ];
  const PAL = [
    ['#7fa7a3', '#efe6cb', '#fffaf0', '#b9cdbf', '#8bab9f', '#5b7f76', '#33504d', '#ffe2a0', '#1b2a2b', '#0f191b', '#86a58a'],
    ['#6f8fa3', '#efdcc0', '#fffaf0', '#b5bfc0', '#8597a0', '#566b7b', '#334354', '#ffe2a0', '#1b2430', '#0f151e', '#8a9b96'],
    ['#64789c', '#f0cdb0', '#fff6e6', '#b3a9b6', '#857f9b', '#565676', '#34365a', '#ffdc96', '#1c1e34', '#10111f', '#93889c'],
    ['#56609a', '#f0b79d', '#fff3e0', '#a992ae', '#786a96', '#4c4672', '#2e2b50', '#ffd68c', '#1a1830', '#0f0e1c', '#96789a'],
    ['#444f8c', '#cf9fb0', '#fff5ea', '#8f82ac', '#635e92', '#403d6c', '#28274b', '#ffd68c', '#17172d', '#0d0d1a', '#7e6f9c'],
    ['#33457d', '#9fa3c6', '#fdf8f0', '#7180ac', '#4d5c8c', '#323f69', '#202a4a', '#ffd996', '#131a2d', '#0a0f1b', '#6478a0'],
    ['#26406c', '#88b3c4', '#fbfbf4', '#5c86a2', '#3e6484', '#294663', '#1a2f46', '#ffdc9c', '#0f1b2a', '#080f18', '#578a9c']
  ].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))));
  // Toit recourbé, commun aux pagodes et aux maisons
  const roof = (c, x, y, w, h) => { c.beginPath(); c.moveTo(x - w * 0.62, y - h * 0.18); c.quadraticCurveTo(x - w * 0.3, y - h * 0.12, x - w * 0.16, y - h); c.lineTo(x + w * 0.16, y - h); c.quadraticCurveTo(x + w * 0.3, y - h * 0.12, x + w * 0.62, y - h * 0.18); c.lineTo(x + w * 0.5, y + 4); c.lineTo(x - w * 0.5, y + 4); c.fill(); };
  const L = {
    SKINS, PAL,
    castle(c, x, y, s, col, lit) { for (let k = 0; k < 4; k++) { const w = (104 - k * 19) * s, yy = y - k * 40 * s; c.fillStyle = col; c.fillRect(x - w * 0.34, yy - 34 * s, w * 0.68, (k ? 40 : 90) * s); roof(c, x, yy - 30 * s, w * 1.12, 17 * s); c.fillStyle = lit; for (const d of [-0.15, 0.08]) c.fillRect(x + d * w, yy - 21 * s, 6 * s, 10 * s); } c.fillStyle = col; c.fillRect(x - 2 * s, y - 196 * s, 4 * s, 34 * s); el(c, x, y - 184 * s, 5 * s, 3 * s); },
    mill(c, x, y, s, col, lit, t) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 1.4; const kx = x + Math.sin(t * 0.7) * 26, ky = y - 190 * s + Math.sin(t * 1.1) * 12; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 90 * s, kx, ky); c.stroke(); poly(c, col, [kx - 15, ky, kx, ky - 21, kx + 15, ky, kx, ky + 25]); c.beginPath(); c.moveTo(kx, ky + 24); c.quadraticCurveTo(kx + 14, ky + 42, kx + Math.sin(t * 3) * 9, ky + 62); c.stroke(); },
    cypress(c, x, y, h, col) { const a = (rnd(h) - 0.5) * 0.16, n = Math.max(3, h / 26 | 0); c.fillStyle = col; c.save(); c.translate(x, y); c.rotate(a); const w = Math.max(1.6, h * 0.022); for (let i = 0; i < n; i++) c.fillRect(-w, -h * (i + 1) / n + 1.6, w * 2, h / n - 1.6); for (let i = 1; i <= n; i++) { const yy = -h * i / n, d = i % 2 ? 1 : -1; for (const k of [0.7, 1.15]) { c.beginPath(); c.moveTo(0, yy); c.quadraticCurveTo(d * h * 0.09 * k, yy - h * 0.04, d * h * 0.17 * k, yy + h * 0.035 * k); c.quadraticCurveTo(d * h * 0.07, yy + 3, 0, yy); c.fill(); } } c.restore(); },
    tree(c, x, y, h, col) { const d = rnd(h) > 0.5 ? 1 : -1; c.save(); c.translate(x, y); c.scale(d, 1); c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = h * 0.055; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(h * 0.16, -h * 0.3, -h * 0.2, -h * 0.5, h * 0.06, -h * 0.84); c.stroke(); c.lineWidth = h * 0.026; c.beginPath(); c.moveTo(-h * 0.02, -h * 0.46); c.lineTo(h * 0.3, -h * 0.56); c.moveTo(-h * 0.04, -h * 0.6); c.lineTo(-h * 0.28, -h * 0.68); c.stroke(); for (const [a, b, r] of [[0.3, 0.58, 0.19], [-0.28, 0.71, 0.18], [0.07, 0.88, 0.22]]) { el(c, a * h, -b * h, r * h, r * h * 0.3); el(c, (a - 0.05) * h, -(b + 0.04) * h, r * h * 0.6, r * h * 0.3); } c.restore(); },
    house(c, x, y, s, r, col, rf, lit) { const w = (130 + r * 70) * s, h = 78 * s; c.fillStyle = col; c.fillRect(x - w / 2, y - h, w, h); c.fillStyle = lit; c.globalAlpha = 0.9; c.fillRect(x - w * 0.36, y - h + 16, w * 0.3, h - 26); c.fillRect(x + w * 0.05, y - h + 16, w * 0.3, h - 26); c.globalAlpha = 1; c.fillStyle = col; for (const k of [-0.28, -0.2, -0.12, 0.13, 0.21, 0.29]) c.fillRect(x + k * w, y - h + 14, 2.4, h - 22); c.fillRect(x - w * 0.4, y - h * 0.52, w * 0.8, 2.6); c.fillStyle = rf; roof(c, x, y - h, w * 1.18, 54 * s); c.fillStyle = col; c.fillRect(x - w * 0.19, y - h - 58 * s, w * 0.38, 7); },
    statue(c, x, y, s, f, col, lit) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.fillRect(-34, -13, 68, 13); c.fillRect(-11, -96, 22, 86); c.fillRect(-29, -108, 58, 13); c.fillRect(-21, -146, 42, 40); roof(c, 0, -144, 78, 30); el(c, 0, -181, 6, 9); c.fillStyle = lit; c.fillRect(-10, -138, 20, 23); c.globalAlpha = 0.14; el(c, 0, -126, 56, 50); c.globalAlpha = 1; c.fillStyle = col; c.fillRect(-1.5, -138, 3, 23); c.restore(); },
    column(c, x, y, h, P, i) { if (i % 4 === 0) return L.statue(c, x, y, 0.8, 1, P.prop, P.lit); L.torii(c, x, y, h * 0.36, h * 0.8, P.prop); },
    torii(c, x, y, w, h, col) { c.fillStyle = col; for (const k of [-1, 1]) { poly(c, col, [x + k * w - 8, y, x + k * w * 0.94 - 6, y - h, x + k * w * 0.94 + 6, y - h, x + k * w + 8, y]); c.fillRect(x + k * w - 12, y - 14, 24, 14); } c.fillRect(x - w * 1.14, y - h * 0.8, w * 2.28, 9); c.fillRect(x - 6, y - h, 12, h * 0.2); c.beginPath(); c.moveTo(x - w * 1.42, y - h - 21); c.quadraticCurveTo(x, y - h - 7, x + w * 1.42, y - h - 21); c.lineTo(x + w * 1.32, y - h - 1); c.quadraticCurveTo(x, y - h + 7, x - w * 1.32, y - h - 1); c.fill(); },
    lantern(c, x, y, P, t, s) { c.fillStyle = P.prop; c.fillRect(x - 4, y - 196, 8, 196); c.fillRect(x - (s < 0 ? 46 : 4), y - 196, 50, 6); c.save(); c.translate(x + s * 36, y - 192); c.rotate(Math.sin(t * 1.3) * 0.08); c.fillRect(-1, 0, 2, 14); c.fillStyle = P.lit; c.globalAlpha = 0.15; el(c, 0, 38, 62, 62); c.globalAlpha = 1; el(c, 0, 37, 17, 23); c.fillStyle = P.prop; c.fillRect(-9, 11, 18, 5); c.fillRect(-9, 58, 18, 5); c.globalAlpha = 0.35; for (let k = 0; k < 5; k++) c.fillRect(-16, 21 + k * 8, 32, 1.4); c.globalAlpha = 1; c.restore(); },
    tomb(c, x, y, q, P) { c.save(); c.translate(x, y + 2); c.rotate((q - 0.5) * 0.12); c.fillStyle = P.prop; const h = 42 + q * 30; c.fillRect(-20, -11, 40, 11); c.fillRect(-11, -h, 22, h); if (q > 0.5) { c.fillRect(15, -h - 26, 4, h + 26); c.fillRect(23, -h - 16, 4, h + 16); } c.fillStyle = P.lit; c.globalAlpha = 0.18; c.fillRect(-1.5, -h + 8, 3, h - 26); c.restore(); },
    fountain(c, x, y, P, t) {                                    // grosse cloche de bronze sous son abri
      c.fillStyle = P.prop; for (const k of [-104, 92]) c.fillRect(x + k, y - 214, 12, 214); c.fillRect(x - 128, y - 12, 256, 12); c.fillRect(x - 122, y - 190, 244, 10); roof(c, x, y - 212, 292, 62);
      c.save(); c.translate(x, y - 180); c.rotate(Math.sin(t * 0.9) * 0.025); c.fillRect(-3, 0, 6, 18); c.beginPath(); c.moveTo(-26, 26); c.quadraticCurveTo(0, 2, 26, 26); c.quadraticCurveTo(31, 78, 42, 108); c.lineTo(-42, 108); c.quadraticCurveTo(-31, 78, -26, 26); c.fill(); c.fillStyle = P.lit; c.globalAlpha = 0.22; c.fillRect(-31, 58, 62, 3); c.fillRect(-36, 86, 72, 3); el(c, 0, 73, 7, 7); c.restore(); c.globalAlpha = 1; },
    // Têtes, dessinées de profil autour du crâne
    head(c, s, dead, mad) {
      if (s.look === 'paille') {
        poly(c, s.hair, [-9, -7, 4, -8, -3, 3, -5, 11, -11, 13, -8, 4]); poly(c, s.hair, [1, 5, 8, 4, 7, 10, 3, 14, 0, 9]);
        c.strokeStyle = '#8d7a43'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-4, -6); c.quadraticCurveTo(-3, 6, 3, 11); c.stroke();
        poly(c, s.sash, [-25, -2, 0, -22, 26, -3, 0, -6]); poly(c, s.sash2, [-25, -2, 0, -22, -4, -5]); c.strokeStyle = '#a08c50'; c.lineWidth = 0.8; for (const k of [-14, -6, 5, 13]) { c.beginPath(); c.moveTo(0, -21); c.lineTo(k * 1.4, -4); c.stroke(); }
      } else {
        c.fillStyle = s.hair; c.beginPath(); c.moveTo(7, -10); c.quadraticCurveTo(-3, -18, -11, -7); c.quadraticCurveTo(-14, 6, -9, 14); c.lineTo(-5, 7); c.lineTo(-3, -4); c.fill();
        c.fillStyle = '#f6f1e6'; c.beginPath(); c.moveTo(-3, -10); c.quadraticCurveTo(7, -13, 11, -4); c.lineTo(31, 5); c.lineTo(10, 5); c.quadraticCurveTo(4, 9, -3, 4); c.fill();
        poly(c, s.trim, [11, -1, 31, 5, 10, 5]); poly(c, '#22202c', [-3, -10, 5, -11.4, 1, -7, -16, -11, -19, -15]); c.fillStyle = '#f6f1e6';
      }
    },
    straw(c) { for (let k = 0; k < 9; k++) { const x = -15 + k * 3.7, d = 24 + (k * 5 % 9); poly(c, k % 2 ? '#a9934f' : '#cdb873', [x * 0.6 - 2, -43, x * 0.6 + 3, -43, x + 3, -43 + d, x, -39 + d, x - 2, -43 + d]); } poly(c, '#8d7a43', [-10, -45, 11, -46, 11, -41, -10, -40]); },
    // Dans l'air : feuilles d'érable et bouts de papier
    air(c, cam, t) { for (let i = 0; i < 26; i++) { const z = 0.5 + rnd(i) * 0.8, x = ((rnd(i + 40) * 1500 - t * 46 * z - cam * z) % 1420 + 1420) % 1420 - 70, y = (rnd(i + 80) * 760 + t * 34 * z) % 760 - 20, a = t * (0.8 + rnd(i + 7)) + i; c.save(); c.translate(x + Math.sin(a) * 16, y); c.rotate(a); c.scale(z, z * Math.cos(a * 1.3)); c.globalAlpha = 0.8; if (i % 3) { c.fillStyle = i % 2 ? '#d9853b' : '#c9a24a'; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 2.6 : 7, b = k * 0.628; c.lineTo(Math.cos(b) * r, Math.sin(b) * r); } c.fill(); } else { c.fillStyle = '#f4ecd8'; c.fillRect(-4, -3, 8, 6); } c.restore(); } c.globalAlpha = 1; }
  };
  World.LN = L; World.theme = null;
})();
