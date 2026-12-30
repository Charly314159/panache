/* Les duellistes : sept par thème. Ils changent l'allure, jamais la force... sauf Charly (vif), plus petit et plus rapide, tant pis pour l'équilibre. */
(function () {
  'use strict';
  const { el } = World, INK = '#0d0a10';
  const poly = (c, col, a) => { c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.fill(); };
  const col = (sash, sash2, plume) => ({ sash, sash2, cape: sash, plume });
  const [CORVIN, ISAURE] = Art.SKIN.map(s => ({ ...s })), [KAZE, HIBANA] = World.LN.SKINS;
  // tete : dessin de la tête ; queue : cheveux au vent au lieu d'une écharpe ; sombre : liseré clair pour rester lisible
  const LISTE = {
    classique: [
      { id: 'corvin', titre: 'le Corbeau', tete: 'chapeau', sombre: 1, ...CORVIN },
      { id: 'isaure', titre: 'l’Intrépide', tete: 'bandeau', queue: 1, ...ISAURE },
      { id: 'ambroise', titre: 'le Docteur', tete: 'bec', sombre: 1, traine: 1.35, nom: 'Ambroise', skin: '#d8cdb4', coat: '#2c3a34', coat2: '#1c2722', trim: '#7fbf6a', leg: '#1f2624', leg2: '#141a18', boot: '#0f1311', hair: '#12100f', glove: '#6b5a3c', rim: '#cfeac0', ...col('#6fae58', '#44763a', '#a6db8c') },
      { id: 'roxane', titre: 'la Tempête', tete: 'beret', queue: 1, nom: 'Roxane', skin: '#e6b795', coat: '#8e1f2f', coat2: '#5e1322', trim: '#f0c25a', leg: '#3a2b33', leg2: '#271c23', boot: '#1c1418', hair: '#c4521f', glove: '#f0e4d0', rim: '#ffd0c0', ...col('#e0394a', '#94202f', '#ff7f86') },
      { id: 'gontran', titre: 'l’Enclume', tete: 'heaume', epaules: 1, nom: 'Gontran', skin: '#c9a184', coat: '#8b93a0', coat2: '#5b626e', trim: '#efeee6', leg: '#5d6472', leg2: '#414753', boot: '#2f343e', hair: '#3a3f49', glove: '#6e7683', rim: '#ffffff', ...col('#e8e4da', '#9d998f', '#ffffff') },
      { id: 'fauvel', titre: 'le Fou', tete: 'grelots', nom: 'Fauvel', grelots: 1, skin: '#f0dcc8', coat: '#7a2f8e', coat2: '#e0b13a', trim: '#f4d568', leg: '#e0b13a', leg2: '#5a2169', boot: '#3b1646', hair: '#5a2169', glove: '#f6efe0', rim: '#f6c8ff', ...col('#c94fd6', '#81308c', '#ef9df6') },
      { id: 'charly', titre: 'la Pile', tete: 'blond', survet: 1, vif: 1, nom: 'Charly', skin: '#f3cfb4', coat: '#858c98', coat2: '#666d79', trim: '#c9ced7', leg: '#7a818d', leg2: '#5e6570', boot: '#eceae4', hair: '#ecc65a', glove: '#f3cfb4', rim: '#d5dbe6', ...col('#7f93ad', '#5a6a80', '#a9bdd6') }
    ],
    lune: [
      { id: 'kaze', titre: 'le Vent', tete: 'paille', ...KAZE },
      { id: 'hibana', titre: 'l’Étincelle', tete: 'heron', queue: 1, ...HIBANA },
      { id: 'yoru', titre: 'le Démon', look: 'yoru', tete: 'cornes', sombre: 1, traine: 1.3, nom: 'Yoru', trail: '#ff3b46', skin: '#d9b59c', coat: '#26222c', coat2: '#17141b', trim: '#d3283a', leg: '#2a2530', leg2: '#1a171e', boot: '#121016', hair: '#0f0d13', glove: '#3a2a2e', rim: '#ff9aa0', ...col('#d3283a', '#821824', '#ff6b74') },
      { id: 'suzu', titre: 'la Clochette', look: 'suzu', tete: 'chignon', queue: 1, nom: 'Suzu', trail: '#7ff0b4', skin: '#f1cfb8', coat: '#dfe8d8', coat2: '#a9bda6', trim: '#3f9f74', leg: '#4b6a5c', leg2: '#354d43', boot: '#20302a', hair: '#231a22', glove: '#f3ead9', rim: '#ffffff', ...col('#3fa877', '#286b4c', '#8fe6bb') },
      { id: 'tetsu', titre: 'le Moine', look: 'tetsu', tete: 'moine', epaules: 2, nom: 'Tetsu', trail: '#ffd84a', skin: '#b98360', coat: '#a5602a', coat2: '#713f1b', trim: '#f0d27a', leg: '#4a3527', leg2: '#33241b', boot: '#211812', hair: '#2a1c16', glove: '#b98360', rim: '#ffe6b0', ...col('#f0c93a', '#9c7f1e', '#ffe680') },
      { id: 'shiro', titre: 'l’Orage', look: 'shiro', tete: 'epis', nom: 'Shiro', trail: '#6fc4ff', skin: '#ecc8ae', coat: '#2c4674', coat2: '#1d2f52', trim: '#dfe9f5', leg: '#d9dfe8', leg2: '#a5afbe', boot: '#1b2132', hair: '#eef2f7', glove: '#dfe9f5', rim: '#cfe6ff', ...col('#4b9be0', '#2b629a', '#9ad2ff') },
      { id: 'charly', titre: 'le Survolté', look: 'charly', trail: '#ffe45c', tete: 'pikachu', survet: 1, kigu: 1, vif: 1, nom: 'Charly', skin: '#f3cfb4', coat: '#f7d02c', coat2: '#d9a916', trim: '#f7d02c', leg: '#f7d02c', leg2: '#d9a916', boot: '#eceae4', hair: '#ecc65a', glove: '#f7d02c', rim: '#fff6c2', ...col('#f2b90f', '#b98a0c', '#ffe45c') }
    ]
  };
  const TETES = {
    pikachu(c, s, dead) {                                       // capuche jaune à longues oreilles, joues rouges, le visage de Charly dedans
      for (const [x, y, k] of [[-14, -33, s.coat2], [9, -37, s.coat]]) { const bx = x < 0 ? -7 : 2, ux = (x - bx) * 0.42, uy = (y + 12) * 0.42; poly(c, k, [bx - 4.6, -10, bx + ux * 1.25 - 5, -12 + uy * 1.2, x, y, bx + ux * 1.25 + 5, -12 + uy * 1.2, bx + 4.6, -10]); poly(c, '#17120c', [x, y, bx + (x - bx) * 0.62 - 3.8, -12 + (y + 12) * 0.6, bx + (x - bx) * 0.62 + 3.8, -12 + (y + 12) * 0.6]); }
      c.fillStyle = s.coat; c.beginPath(); c.moveTo(8, -9); c.quadraticCurveTo(0, -18, -9, -11); c.quadraticCurveTo(-16, -2, -10, 11); c.lineTo(3, 13); c.quadraticCurveTo(-1, 8, 0, 2); c.quadraticCurveTo(0, -6, 9, -6.4); c.fill();
      poly(c, s.hair, [1, -6, 9.4, -7.4, 8, -3.4, 5.6, -5, 4, -2.4, 2.4, -4.6]); c.fillStyle = '#e2402f'; el(c, 2.6, 5, 2.9, 2.7);
      if (!dead) { c.fillStyle = '#fff'; el(c, 6.6, -0.6, 2.3, 2.6); c.fillStyle = INK; el(c, 7.4, -0.4, 1, 1.2); c.strokeStyle = INK; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(5.8, 5.6); c.quadraticCurveTo(7.4, 7, 8.4, 5); c.stroke(); return 1; }
    },
    blond(c, s, dead) {                                         // blond en pétard, oreille, œil écarquillé, bouche crispée
      poly(c, s.hair, [9, -5, 13, -13, 6, -11, 7, -20, 1, -13, -3, -22, -6, -12, -13, -17, -11, -8, -18, -6, -11, -1, -13, 5, -7, 4, -5, -4]); poly(c, '#fff0a8', [5, -10, 6, -17, 1, -11, -3, -18, -4, -10]);
      c.fillStyle = s.skin; el(c, -4.4, 0.6, 2.4, 3.2);
      if (!dead) { c.fillStyle = '#fff'; el(c, 6, -0.8, 2.7, 2.9); c.fillStyle = INK; el(c, 7, -0.6, 0.9, 1); poly(c, '#fff', [4, 4.6, 8.2, 4, 7.8, 6.6, 4.2, 6.8]); c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath(); c.moveTo(5.4, 4.4); c.lineTo(5.5, 6.7); c.moveTo(6.8, 4.2); c.lineTo(6.9, 6.7); c.stroke(); poly(c, INK, [2.8, -5, 8.8, -2.9, 8.6, -4.2, 3.2, -6.2]); return 1; }
    },
    bec(c, s) {                                                 // masque à long bec et chapeau plat
      poly(c, s.hair, [-10, -8, 4, -9, 4, 11, -9, 13]); poly(c, '#e4d9bd', [-2, -8, 8, -8, 12, -2, 33, 9, 11, 9, 4, 11, -3, 6]); poly(c, '#b9ab8a', [11, 4, 33, 9, 11, 9, 4, 11, -1, 7]);
      c.fillStyle = INK; el(c, 5.5, -2.2, 4, 4); c.fillStyle = s.plume; el(c, 6, -2.4, 2.3, 2.3); poly(c, s.hair, [-19, -8, 20, -8, 20, -11, -19, -11]); poly(c, s.hair, [-10, -10, -8, -23, 8, -23, 10, -10]); poly(c, s.trim, [-9.8, -11, -9.3, -14, 9.3, -14, 9.8, -11]);
    },
    beret(c, s) { c.fillStyle = s.hair; c.beginPath(); c.moveTo(7, -7); c.quadraticCurveTo(-3, -16, -12, -6); c.quadraticCurveTo(-17, 5, -11, 14); c.quadraticCurveTo(-7, 9, -5, 3); c.lineTo(0, -5); c.fill(); el(c, -12, 6, 5, 6); c.fillStyle = s.coat2; c.beginPath(); c.ellipse(-3, -12, 17, 6.5, -0.22, 0, 7); c.fill(); poly(c, s.trim, [-11, -7, 9, -9, 9, -6.4, -11, -4.6]); c.strokeStyle = '#fff4e4'; c.lineCap = 'round'; c.lineWidth = 4; c.beginPath(); c.moveTo(-6, -14); c.quadraticCurveTo(-18, -30, -31, -19); c.stroke(); c.lineWidth = 1; c.strokeStyle = s.sash; c.stroke(); },
    heaume(c, s) { poly(c, '#aeb6c2', [-11, -13, 9, -13, 12, -3, 11, 11, -9, 13, -12, 0]); poly(c, '#7d8592', [-11, -13, -3, -13, -4, 12, -9, 13, -12, 0]); poly(c, INK, [1, -4, 12.4, -4, 12, -1, 1, -1]); c.fillStyle = INK; for (const [x, y] of [[4, 4], [8, 4], [4, 8], [8, 8]]) el(c, x, y, 1.1, 1.1); poly(c, '#d7dde6', [2, -13, 4.4, -13, 4.4, 12, 2, 12.4]); c.strokeStyle = s.sash; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(1, -14); c.quadraticCurveTo(-8, -29, -25, -13); c.stroke(); return 1; },
    grelots(c, s) { for (const [x, y, k] of [[-20, -10, s.coat], [22, -14, s.coat2]]) { c.strokeStyle = k; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x > 0 ? 3 : -4, -11); c.quadraticCurveTo(x * 0.7, -27, x, y); c.stroke(); c.fillStyle = '#ffe9a0'; el(c, x, y + 5, 3.6, 3.6); c.fillStyle = INK; el(c, x, y + 6, 1, 1.4); } poly(c, s.coat, [-11, -6, -9, -14, 1, -16, 1, -6]); poly(c, s.coat2, [1, -6, 1, -16, 8, -13, 9.4, -6]); poly(c, s.coat, [-10, -7, -5, -7, -5, 6, -8, 9]); c.fillStyle = '#d23a5a'; el(c, 10.6, 1.4, 2.6, 2.4); poly(c, '#d23a5a', [3.4, 5, 8.4, 3, 7, 6.4]); },
    cornes(c, s) {                                              // demi-masque cornu, longue mèche
      c.fillStyle = s.hair; c.beginPath(); c.moveTo(8, -8); c.quadraticCurveTo(-2, -19, -12, -8); c.quadraticCurveTo(-18, 6, -12, 20); c.lineTo(-7, 9); c.lineTo(-3, -3); c.fill(); poly(c, s.hair, [2, -11, 10, -8, 9, 2, 5, -5]);
      poly(c, s.sash, [-3, 2, 11, 2.6, 13, 6, 8, 12, -1, 11]); poly(c, '#f6efe0', [5, 6, 7, 10, 8.4, 6]); poly(c, '#f6efe0', [9, 6, 10.4, 9, 11.4, 5.6]); for (const [x, l] of [[-1, 15], [6, 18]]) poly(c, '#e9dcc0', [x - 2.6, -11, x + 2.6, -12, x + 7, -12 - l]);
    },
    chignon(c, s) { c.fillStyle = s.hair; c.beginPath(); c.moveTo(8, -5); c.quadraticCurveTo(6, -15, -3, -14); c.quadraticCurveTo(-14, -11, -11, 4); c.lineTo(-6, 6); c.lineTo(-3, -3); c.lineTo(4, -7); c.fill(); el(c, -8, -17, 7.4, 6.6); c.strokeStyle = s.trim; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-20, -23); c.lineTo(4, -13); c.moveTo(-17, -12); c.lineTo(1, -24); c.stroke(); c.fillStyle = '#ffd86a'; el(c, 4.4, -12, 2.6, 2.6); el(c, -20, -20, 2.4, 3); c.fillStyle = '#e88a8a'; el(c, 6.4, 3.4, 2, 1.2); },
    moine(c, s) { c.fillStyle = s.skin; c.beginPath(); c.ellipse(-1, -7, 10, 7.4, 0, 0, 7); c.fill(); c.fillStyle = s.hair; c.globalAlpha = 0.28; c.beginPath(); c.ellipse(-3, -8.6, 9, 5.6, 0, 0, 7); c.fill(); c.globalAlpha = 1; poly(c, s.hair, [-3, 5, 8, 5, 8, 11, 3, 18, -4, 11]); c.fillStyle = s.skin; el(c, -4, 0, 2.6, 3.6); c.fillStyle = s.sash; for (let k = 0; k < 6; k++) el(c, -11 + k * 4.4, 14 + Math.sin(k * 0.63) * 4.6, 2.9, 2.9); },
    epis(c, s) { poly(c, s.hair, [9, -7, 14, -14, 6, -13, 7, -23, 0, -16, -5, -25, -7, -15, -17, -19, -12, -9, -20, -4, -12, -1, -15, 8, -8, 5, -5, -3, 0, -6, 3, -2, 5, -7]); poly(c, s.sash, [-11, -4.6, 9, -7.4, 9.2, -4.4, -11, -1.6]); c.strokeStyle = '#b5524a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(5, 0.5); c.lineTo(7, 5.4); c.stroke(); }
  };
  // Détails du buste, dans le repère du torse
  function buste(c, s) {
    if (s.survet) {                                             // col zippé, et la sacoche banane à la taille
      if (s.kigu) {                                              // queue en éclair et rayures dans le dos
        poly(c, INK, [-6, 0, -20, -8, -15, -13, -31, -22, -25, -28, -46, -47, -21, -40, -26, -32, -11, -23, -16, -16, -6, -9]); poly(c, '#7a4a1e', [-7, -2, -17, -8, -12.6, -13, -9, -10]); poly(c, s.coat, [-17, -8, -12, -13.4, -27.6, -22.4, -21.6, -28, -41, -44, -23.4, -38.6, -28, -31, -13.4, -22, -18, -15.6, -9, -10]);
        for (const y of [-33, -24]) poly(c, '#7a4a1e', [-12, y, -4, y + 1, -4.6, y + 4.4, -12, y + 4]);
      }
      poly(c, s.coat2, [-7, -46, 8, -47, 9.4, -41, -6, -40]); poly(c, '#17181c', [-9.8, -8.4, 9.8, -8.4, 9.4, -4.6, -9.6, -4.6]);
      c.save(); c.translate(8, -4); c.rotate(0.1); c.fillStyle = '#0c0d10'; c.beginPath(); c.ellipse(0, 0, 10.6, 6.8, 0, 0, 7); c.fill(); c.fillStyle = '#2a2d34'; c.beginPath(); c.ellipse(0.4, -0.6, 9, 5.2, 0, 0, 7); c.fill(); c.strokeStyle = '#c3c7ce'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6.4, -2.4); c.lineTo(6.6, -2.4); c.stroke(); c.fillStyle = '#e3e5e9'; c.fillRect(5.8, -3, 1.8, 3.8); c.restore();
    }
    if (s.epaules === 1) { c.fillStyle = '#c3cad4'; el(c, 2, -38, 12, 7); c.fillStyle = '#7d8592'; c.fillRect(-9, -33, 20, 1.6); poly(c, '#a5adba', [-7, -30, 10, -30, 8, -9, -6, -9]); poly(c, '#c9d0da', [2, -30, 10, -30, 8, -9, 2, -9]); }
    if (s.epaules === 2) { c.strokeStyle = s.sash; c.lineCap = 'round'; c.setLineDash([0.1, 6.2]); c.lineWidth = 5.4; c.beginPath(); c.moveTo(-9, -39); c.quadraticCurveTo(4, -8, 11, -38); c.stroke(); c.setLineDash([]); }
    if (s.grelots) { for (let k = 0; k < 4; k++) poly(c, k % 2 ? s.coat : s.coat2, [-11 + k * 6.4, -44, -5 + k * 6.4, -44, -8 + k * 6.4, -33]); for (let k = 0; k < 4; k++) { c.fillStyle = '#ffe9a0'; el(c, -8 + k * 6.4, -32, 1.8, 1.8); } }
  }
  const set = th => LISTE[(th === undefined ? World.theme : th) === 'lune' ? 'lune' : 'classique'];
  const Persos = {
    LISTE, set, TETES, buste, choix: { classique: ['corvin', 'isaure'], lune: ['kaze', 'hibana'] },
    connu: (id, th) => set(th).find(s => s.id === id),
    // Habille les deux côtés. Deux fois le même : le second change de couleurs pour qu'on ne se confonde pas
    pose(a, b) {
      const L = set(), A = L.find(s => s.id === a) || L[0], B = L.find(s => s.id === b) || L[1];
      [A, B].forEach((s, i) => { const d = Art.SKIN[i]; for (const k in d) delete d[k]; Object.assign(d, s); if (i && A === B) Object.assign(d, { coat: s.coat2, coat2: s.coat, ...(s.id === 'gontran' ? col('#d8783a', '#8a4818', '#ffae78') : col('#e8e4da', '#9d998f', '#ffffff')) }); });
    }
  };
  World.setTheme = name => { World.theme = name === 'lune' ? 'lune' : null; const c = Persos.choix[World.theme || 'classique']; Persos.pose(c[0], c[1]); };
  window.Persos = Persos;
})();
