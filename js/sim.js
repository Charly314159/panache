/* PANACHE — simulation pure et déterministe (aucun rendu, aucun hasard, aucune trigonométrie).
   L'état est du JSON simple : on peut le copier, revenir en arrière et rejouer (rollback en ligne). */
(function (root) {
  'use strict';
  const DT = 1 / 60;
  const L = 1, R = 2, U = 4, D = 8, A = 16, J = 32, G = 64;           // bits d'entrée
  const VIEW_W = 1280, HALF = 640;
  const STANCE_H = [34, 64, 94];                               // hauteur de lame : basse, moyenne, haute
  const VIF = 1.3, PETIT = 0.88;                                // Charly (f.q) : vitesse et taille
  const BODY_H = 112, CROUCH_H = 66;
  const RUN = 560, WALK = 330, GRAV = 2600, JUMP = 960;

  // len : longueur de lame ; wu/act/rec : préparation, coup, récupération (en images, 60/s)
  // sweep : tolérance de hauteur (taille) ; heavy : désarme même paré ; run : vitesse
  // ext : allonge gagnée par la gestuelle (fente profonde, bond…)
  // guardAll : dévie flèches et lancers à toute hauteur
  const WEAPONS = {
    sabre:     { nom: 'Sabre', len: 58, wu: 6, act: 8, rec: 13, step: 340, sweep: 32, run: 1 },
    fleuret:   { nom: 'Fleuret', len: 74, wu: 4, act: 8, rec: 16, step: 340, ext: 32, sweep: 0, run: 1.04 },
    katana:    { nom: 'Katana', len: 66, wu: 9, act: 7, rec: 18, step: 720, ext: 8, sweep: 32, run: 1, guardAll: true },
    poignard:  { nom: 'Poignard', len: 28, wu: 3, act: 6, rec: 7, step: 640, ext: 12, sweep: 0, run: 1.16 },
    arc:       { nom: 'Arc', len: 0, draw: 17, run: 1.1, bow: true },
    deuxmains: { nom: 'Épée à deux mains', len: 92, wu: 16, act: 9, rec: 23, step: 300, ext: 4, sweep: 64, run: 0.88, heavy: true }
  };
  // Un coup par garde [basse, moyenne, haute], au rythme de chaque arme :
  // basse = glissade par-dessous (on passe sous les lames hautes et moyennes, longue à récupérer) ;
  // moyenne = estoc, tout le corps en ligne droite, portée maximale ; haute = coup tournant, court, large et vite récupéré.
  const COUPS = {
    sabre:     [{ geste: 'dessous', wu: 8, act: 9, rec: 18, step: 520, ext: -8, sweep: 18 }, { geste: 'estoc', wu: 8, act: 7, rec: 18, step: 440, ext: 28, sweep: 0 }, { geste: 'fend', wu: 6, act: 8, rec: 11, step: 340, ext: 0, sweep: 32 }],
    fleuret:   [{ geste: 'dessous', wu: 7, act: 8, rec: 21, step: 480, ext: 8, sweep: 0 }, { geste: 'estoc', wu: 5, act: 8, rec: 18, step: 340, ext: 38, sweep: 0 }, { geste: 'fouette', wu: 4, act: 6, rec: 11, step: 280, ext: -4, sweep: 22 }],
    katana:    [{ geste: 'dessous', wu: 9, act: 9, rec: 18, step: 720, ext: -8, sweep: 20 }, { geste: 'estoc', wu: 10, act: 7, rec: 21, step: 780, ext: 34, sweep: 0 }, { geste: 'fend', wu: 8, act: 7, rec: 14, step: 700, ext: 8, sweep: 32 }],
    poignard:  [{ geste: 'dessous', wu: 5, act: 8, rec: 13, step: 800, ext: 4, sweep: 14 }, { geste: 'estoc', wu: 4, act: 6, rec: 11, step: 720, ext: 28, sweep: 0 }, { geste: 'revers', wu: 2, act: 6, rec: 6, step: 580, ext: 6, sweep: 26 }],
    deuxmains: [{ geste: 'dessous', wu: 14, act: 10, rec: 22, step: 460, ext: -10, sweep: 26 }, { geste: 'estoc', wu: 14, act: 8, rec: 24, step: 440, ext: 32, sweep: 0 }, { geste: 'fend', wu: 15, act: 9, rec: 20, step: 300, ext: 4, sweep: 64 }]
  };
  const coup = f => COUPS[f.w][f.crouch ? 0 : f.st];
  const ORDER = ['sabre', 'fleuret', 'katana', 'poignard', 'arc', 'deuxmains'];
  // Lancers : v vitesse, vy départ vers le haut, g gravité, wu élan (images), spin rotation par image, r rayon balayé, tranche : décapite et poursuit sa course
  const THROW = {
    sabre:     { v: 960, vy: -20, g: 200, wu: 8, spin: 0.44, r: 13, tranche: true },
    fleuret:   { v: 1180, vy: -10, g: 130, wu: 7, spin: 0, r: 2 },
    katana:    { v: 900, vy: -25, g: 210, wu: 9, spin: 0.4, r: 15, tranche: true },
    poignard:  { v: 1400, vy: 0, g: 90, wu: 4, spin: 0.7, r: 5 },
    deuxmains: { v: 740, vy: -130, g: 520, wu: 14, spin: 0.29, r: 22, tranche: true },
    arc:       { v: 780, vy: -70, g: 420, wu: 6, spin: 0.36, r: 14, mou: true }      // ne tue pas : il sonne
  };
  // Attaque sautée : elle tue. wu armé, fwd allonge, vx élan, rec récupération à l'atterrissage. Se pare en garde haute.
  const AIR = {
    sabre:     { wu: 5, fwd: 96, vx: 380, rec: 11 },
    fleuret:   { wu: 4, fwd: 118, vx: 460, rec: 14 },
    katana:    { wu: 7, fwd: 104, vx: 420, rec: 14 },
    poignard:  { wu: 3, fwd: 66, vx: 540, rec: 7 },
    deuxmains: { wu: 11, fwd: 122, vx: 320, rec: 21 }
  };
  // Saut périlleux : fl compte la rotation par crans de 10 degrés. Un coup donné pendant le salto tourne avec le corps, lame tendue :
  // elle passe devant, dessous, derrière puis dessus, et ne touche que là où elle est dessinée.
  const SIN = [0, 0.1736, 0.342, 0.5, 0.6428, 0.766, 0.866, 0.9397, 0.9848, 1], AXE = 62;
  const sinus = n => { n = (n % 36 + 36) % 36; return n <= 9 ? SIN[n] : n <= 18 ? SIN[18 - n] : -sinus(n - 18); };
  const salto = f => f.s === 'air' && !!f.vault && !f.ground;
  // Attaque sautée sans salto : la lame s'abat de l'angle de départ à l'angle final (crans de 10 degrés, un par image), puis reste pointée vers le bas jusqu'au sol
  const CHUTE = { sabre: [-5, 6], fleuret: [1, 5], katana: [-5, 6], poignard: [-3, 6], deuxmains: [-6, 6] };
  const penche = (f, t) => Math.min(CHUTE[f.w][1], CHUTE[f.w][0] + Math.max(0, t - AIR[f.w].wu));
  function balaie(f, o) {
    const s = salto(f), n0 = s ? f.fl : penche(f, f.t), nb = s ? f.fv : n0 - penche(f, f.t - 1), dir = s ? f.vault : f.f;
    const top = o.y - height(o), R = 34 + WEAPONS[f.w].len;
    for (let k = 0; k < Math.max(1, nb); k++) { const c = sinus(n0 - k + 9) * dir, s = sinus(n0 - k); for (let r = 26; ; r = Math.min(R, r + 9)) { const x = f.x + c * r, y = f.y - AXE + s * r; if (Math.abs(x - o.x) < 19 && y > top && y < o.y) return o.y - y; if (r >= R) break; } }
    return 0;                                                  // sinon, hauteur touchée au-dessus des pieds
  }
  const AIR_ACT = 40, SLASH = { wu: 3, act: 12, rec: 11 };     // attaque glissée : elle fauche. Se pare en garde basse.
  // Coups spéciaux : jauge pleine, attaque + saut. wu : élan visible (vulnérable) ; aucune garde ne les arrête, seule la parade active les renvoie
  const SPEC = { katana: { wu: 30, act: 10, end: 96, pas: 62 }, deuxmains: { wu: 34, act: 4, end: 66 }, fleuret: { wu: 22, act: 40, end: 84 }, arc: { wu: 26, act: 2, end: 48 }, sabre: { wu: 24, act: 46, end: 92 }, poignard: { wu: 20, act: 22, end: 62 } };
  const OMBRE = 16;                                            // répit laissé à la victime entre la réapparition et le coup de poignard
  const RAIN = { warn: 36, gap: 4, n: 16, w: 150 };            // averse : délai d'avertissement, rythme, nombre de flèches, demi-largeur
  const rainX = (r, n) => r.x + ((n * 7) % 16 - 7.5) * 20;      // points de chute, toujours les mêmes
  // Mode manga : le spécial du katana dépend de la garde. 0 basse « Marée d'encre », 1 moyenne « Nuit tranchée », 2 haute « Lune fendue »
  const KATA = [{ wu: 28, act: 4, end: 60 }, SPEC.katana, { wu: 24, act: 60, end: 112, vy: -900 }];
  const specOf = f => f.w === 'katana' ? KATA[f.kv] : SPEC[f.w];
  // Lune fendue : le croissant dessiné et la zone qui tranche sont les mêmes. Il s'ouvre du haut vers le bas pendant la chute ; points arrondis pour que tous les navigateurs calculent pareil
  const LUNE = { x: 6, y: -66, a0: -2.5, a: 3.3, r: 134, n: 22 }, CROISSANT = Array.from({ length: LUNE.n + 1 }, (_, i) => { const q = LUNE.a0 + LUNE.a * i / LUNE.n; return [60, 97, 134].map(r => [Math.round(LUNE.x + Math.cos(q) * r), Math.round(LUNE.y + Math.sin(q) * r)]); });
  const ouvert = f => Math.max(0, Math.min(1, (f.vy + 60) / 520));
  const croissant = (f, o) => { const u = ouvert(f), H = height(o); return CROISSANT.some((L, i) => i > 6 && i <= u * LUNE.n && L.some(([x, y]) => Math.abs(f.x + f.f * x - o.x) < 20 && f.y + y > o.y - H && f.y + y < o.y)); };
  const garde = (g, f) => g.kat && f.w === 'katana' ? f.crouch ? 0 : f.st : 1;
  // Bond : aussi loin que l'adversaire, mais jamais vers un trou ou contre un mur
  function bond(f, o) {
    for (let d = Math.max(20, Math.min(430, Math.abs(o.x - f.x) - 50)); d > 0; d -= 20) {
      let ok = [-34, 0, 34, 60].every(q => floorAt(f.x + f.f * (d + q)) !== null); for (let q = 0; ok && q <= d + 40; q += 20) { const h = floorAt(f.x + f.f * q); if (h !== null && h < f.y - 50) ok = false; }
      if (ok) return d;
    }
    return 0;
  }
  const DOOM = 46, WAVE = { v: 800, life: 62 }, ENCRE = { v: 640, life: 90 };                // tranché mais encore debout ; onde de choc au sol
  const gain = (f, n) => { if (!f.sx) f.sp = Math.min(100, f.sp + n); };
  const FISTS = { wu: 3, act: 6, rec: 9, step: 380, sweep: 20 };
  // Garde tenue (bouton maintenu) : arrête de face les coups moyens et hauts. Elle ne couvre ni les jambes (coup bas, glissé) ni le dessus (coup sauté).
  // On ne court plus, on en sort lentement (sortie), et le coup qui en part s'arme plus tard (lourd). Levée au dernier moment (vif), elle vaut une parade ;
  // il faut l'avoir laissée baissée un instant (repos), sinon marteler le bouton parerait tout.
  const BLOC = { vif: 13, sortie: 9, repos: 26, lourd: 8, pas: 110, volte: 14 };
  const pare = o => o.s === 'bloc' && o.vb === 1 && o.t <= BLOC.vif;
  const tenue = o => o.s === 'bloc' && o.t > 2 && !o.bq && !!o.w;
  // Temps et portée du coup en cours : fente = plus loin mais plus longue à récupérer ; riposte = immédiate
  function timing(f) {
    const w = f.w && f.w !== 'arc' ? coup(f) : FISTS, fente = f.k === 1, recul = f.k === 3;
    const el = f.el || 0, plus = f.w ? (fente ? 8 : 0) + 30 * el - (recul ? 12 : 0) : 0;       // l'élan au départ du coup porte plus loin, mais on met plus de temps à s'arrêter
    const vite = (n, k) => f.q ? Math.max(2, Math.round(n * k)) : n;        // Charly arme et se replace plus vite que tout le monde
    return { wu: f.k === 2 ? 1 : vite(w.wu, 0.8) + (fente ? 2 : 0) + (f.lo ? BLOC.lourd : 0), act: w.act, rec: vite(w.rec, 0.7) + (fente ? 3 : 0) + Math.round(7 * el), step: recul ? -RECUL : w.step * ((fente ? 1.15 : 1) + 0.55 * el), sweep: w.sweep, plus, reach: lungeReach(f) + plus };
  }
  const elan = f => Math.round(Math.max(0, Math.min(1, f.vx * f.f / RUN)) * 100) / 100;   // vitesse vers l'avant, de 0 (arrêt) à 1 (pleine course)
  const RAMASSE = 72, aPortee = (g, f, s) => !s.gone && !s.fly && s.t > 26 && s.w !== 'fleche' && Math.abs(f.x - s.x) < RAMASSE && Math.abs(f.y - s.y) < 70 && cloison(g, f.x, s.x) < 0;   // arme au sol à portée de main
  const RECUL = 300;                                           // coup en reculant : vitesse de repli
  const CRAN = 10;                                             // images de maintien avant le cran de garde suivant
  const DOS = 32;                                              // images passées de dos après avoir sauté par-dessus l'autre
  const ARROW = 900, AMMO = 6, DAGUES = 5, dot = w => w === 'poignard' ? DAGUES : AMMO, isBow = f => f.w === 'arc';

  // Terrain : moitié droite, reproduite en miroir. y négatif = plus haut. Les trous sont les vides.
  // pieges : ['lame', x, période, phase] balancier qui tranche (se baisser, glisser, ou passer au bon moment) ; ['marteau', x, période, phase] masse qui tombe
  // Chaque arène est une suite de tableaux [type, longueur, options], assemblée du centre vers le bord puis reproduite en miroir.
  // Options : trous [positions], plats [[début, largeur, hauteur]], voile 'herbes' ou 'brume', piege [type, position, période, phase], marche (dénivelé d'entrée)
  const DEDANS = ['maison', 'salle', 'rouages', 'forge', 'dojo', 'bibliotheque', 'cave', 'bal'], NOIR = ['salle', 'cave'];
  function monte(A) {
    const o = { sol: [], plats: [], portes: [], pieges: [], zones: [], x: 0, y: 0, ...A.debut }, Z = o.zones; let x = o.x, y = o.y, x0 = x;
    if (o.sol.length) { const d = o.sol.pop(); x0 = d[0]; }
    A.suite.forEach(([n, len, q = {}], i) => {
      const dedans = DEDANS.includes(n), avant = i ? DEDANS.includes(A.suite[i - 1][0]) : Z.length && DEDANS.includes(Z[Z.length - 1].n), centre = !x && dedans;
      if (dedans && x || avant) x += 120;                       // parvis devant et derrière chaque bâtiment
      if (q.marche) { o.sol.push([x0, x, y]); x0 = x; y += q.marche; }
      const a = x, b = x + len; Z.push({ n, a: centre ? -b : a, b });
      if (dedans) { if (!centre) o.portes.push(a); o.portes.push(b); }
      for (const t of q.trous || []) { o.sol.push([x0, a + t, y]); x0 = a + t + 150; }
      for (const [d, l, h] of q.plats || []) o.plats.push([a + d, a + d + l, y - h]);
      if (q.voile) Z.push({ n: q.voile, a: a + 110, b: b - 110 });
      if (q.piege) o.pieges.push([q.piege[0], a + q.piege[1], q.piege[2], q.piege[3] || 0]);
      x = b;
    });
    A.goal = x + 120; o.sol.push([x0, A.goal + 1020, y]); return Object.assign(A, o);
  }
  const ARENES = [
    { id: 'domaine', nom: 'Le Vieux Domaine', taille: 'Très longue',
      debut: { x: 8950, y: -90, sol: [[0, 4450, 0], [4600, 5000, 0], [5150, 7050, 0], [7050, 7350, -45], [7350, 7600, -90], [7760, 8950, -90]], plats: [[4700, 4900, -135], [7120, 7290, -180], [7800, 7970, -225]], portes: [3150, 4010, 8150, 8950],
        zones: [['place', 0, 1300], ['foret', 1300, 3000], ['herbes', 1450, 2850], ['maison', 3150, 4010], ['pont', 4130, 5550], ['cimetiere', 5550, 7050], ['brume', 5700, 6950], ['ruines', 7050, 8020], ['salle', 8150, 8950]].map(([n, a, b]) => ({ n, a, b })) },
      suite: [['marche', 1500], ['bibliotheque', 1100], ['champ', 1700, { voile: 'herbes' }], ['aqueduc', 1500, { trous: [680] }], ['camp', 1500], ['cave', 950], ['jardin', 1500], ['allee', 1200]] },
    { id: 'horloge', nom: 'La Grande Horloge', taille: 'Longue',
      suite: [['ville', 1250], ['rouages', 1400, { piege: ['lame', 700, 200] }], ['toits', 1900, { trous: [750], plats: [[860, 220, 135]] }], ['salle', 800], ['marche', 1500], ['cimetiere', 1500, { voile: 'brume' }], ['bibliotheque', 1100], ['aqueduc', 1500, { trous: [700] }], ['bal', 1200], ['ville', 1500, { voile: 'brume' }], ['rouages', 1200], ['toits', 1300], ['allee', 1200]] },
    { id: 'forge', nom: 'La Forge', taille: 'Longue', trou: 'lave',
      suite: [['ruines', 1050], ['forge', 1400, { piege: ['marteau', 700, 190] }], ['lave', 1600, { trous: [420, 1000], plats: [[660, 200, 130]] }], ['fumee', 1300, { voile: 'brume' }], ['tapis', 1500], ['mine', 1400], ['cave', 900], ['grotte', 1700], ['camp', 1400], ['forge', 1300], ['foret', 1500, { voile: 'herbes' }], ['tapis', 1300], ['lave', 1300, { trous: [570] }], ['allee', 1200]] },
    { id: 'port', nom: 'Le Port des Noyés', taille: 'Longue', trou: 'eau', meteo: 'pluie',
      suite: [['quai', 1700], ['navire', 1700, { trous: [0, 1550], plats: [[720, 260, 140]], piege: ['lame', 1180, 200] }], ['quai', 500], ['maison', 700], ['marche', 1500], ['foret', 1600, { voile: 'herbes' }], ['pont', 1300, { trous: [570] }], ['salle', 900], ['epaves', 1600, { voile: 'brume' }], ['navire', 1500], ['ville', 1500], ['cave', 900], ['champ', 1500], ['allee', 1200]] },
    { id: 'hiver', nom: 'Le Col Blanc', taille: 'Longue', trou: 'eau', meteo: 'neige',
      suite: [['camp', 1300], ['lac', 1700], ['sapins', 1500, { voile: 'brume' }], ['maison', 850], ['pont', 1300, { trous: [570] }], ['grotte', 1700], ['ruines', 1300], ['lac', 1500], ['bibliotheque', 1000], ['sapins', 1500], ['cave', 900], ['aqueduc', 1500, { trous: [680] }], ['cimetiere', 1300], ['allee', 1200]] },
    { id: 'bal', nom: 'Le Palais des Masques', taille: 'Longue',
      suite: [['bal', 850], ['jardin', 1600], ['bibliotheque', 1100], ['toits', 1500, { trous: [660] }], ['salle', 850], ['place', 1400], ['champ', 1600, { voile: 'herbes' }], ['cave', 950], ['aqueduc', 1500, { trous: [680] }], ['bal', 1300], ['jardin', 1500, { voile: 'brume' }], ['maison', 850], ['marche', 1400], ['allee', 1200]] },
    { id: 'dojo', nom: 'Le Dojo', taille: 'Moyenne',
      suite: [['dojo', 620], ['bambous', 1500, { voile: 'herbes' }], ['maison', 800], ['pont', 1200, { trous: [520] }], ['jardin', 1400], ['bibliotheque', 900], ['bambous', 1400, { voile: 'brume' }], ['cimetiere', 1100], ['allee', 1100]] },
    { id: 'arene', nom: 'La Fosse', taille: 'Moyenne',
      suite: [['fosse', 1500], ['ruines', 1200, { trous: [100] }], ['salle', 800], ['camp', 1300], ['champ', 1500, { voile: 'herbes' }], ['cave', 850], ['marche', 1300], ['aqueduc', 1300, { trous: [570] }], ['allee', 1100]] }
  ].map(monte);
  const OUVRE = 12, LAME = { l: 238, h: 332, a: 0.95 }, MARTEAU = { w: 104, chute: 150, bas: 156 };
  const mirror = a => a.map(([x0, x1, y]) => [-x1, -x0, y]).reverse();
  let carte = -1, FLOORS, PLATS, DOORS, ZONES, PIEGES, LEDGES, GOAL, GATE, WORLD_END;
  function charge(n) {                                         // pose l'arène demandée ; sans effet si elle l'est déjà
    if (n === carte) return; const A = ARENES[n]; carte = n;
    FLOORS = mirror(A.sol).concat(A.sol); PLATS = mirror(A.plats).concat(A.plats); DOORS = A.portes.map(x => -x).reverse().concat(A.portes); ZONES = A.zones;
    PIEGES = A.pieges.map(([t, x, per, ph]) => ({ t, x: -x, per, ph, s: -1 })).reverse().concat(A.pieges.map(([t, x, per, ph]) => ({ t, x, per, ph, s: 1 })));
    GOAL = A.goal; GATE = GOAL + 100; WORLD_END = GOAL + 220;
    // Rebords où s'accrocher : [x, y, côté du plein, plateforme ?]
    LEDGES = []; FLOORS.forEach((b, i) => { if (!i) return; const a = FLOORS[i - 1]; if (b[0] > a[1]) LEDGES.push([a[1], a[2], -1, 0], [b[0], b[2], 1, 0]); else if (b[2] < a[2]) LEDGES.push([b[0], b[2], 1, 0]); else if (a[2] < b[2]) LEDGES.push([a[1], a[2], -1, 0]); });
    for (const p of PLATS) LEDGES.push([p[0], p[2], 1, 1], [p[1], p[2], -1, 1]);
  }
  // Zones où l'on se voit mal : 1 hautes herbes, 2 brume, 3 obscurité, 0 ailleurs
  const VOILE = { herbes: 1, brume: 2, salle: 3, cave: 3 };
  const cache = x => { x = Math.abs(x); for (const z of ZONES) if (x > z.a && x < z.b && VOILE[z.n]) return VOILE[z.n]; return 0; };
  // Surfaces : la glace fait déraper, le tapis roulant ramène vers le centre
  const surface = x => { x = Math.abs(x); for (const z of ZONES) if (x > z.a && x < z.b) { if (z.n === 'lac') return 1; if (z.n === 'tapis') return 2; } return 0; };
  // Où en est un piège à l'instant tk. Balancier : position du tranchant. Marteau : k image du cycle, h hauteur relevée (0 à 1)
  function piege(p, tk) {
    if (p.t === 'lame') { const a = p.s * LAME.a * Math.sin((tk + p.ph) / p.per * 2 * Math.PI); return { a, x: p.x + Math.sin(a) * LAME.l, y: floorAt(p.x) - LAME.h + Math.cos(a) * LAME.l }; }
    const k = (tk + p.ph) % p.per, B = p.per - 180 + MARTEAU.chute; return { k: k - B, h: k < 34 ? k / 34 : k < B ? 1 : k < B + 6 ? 1 - ((k - B) / 6) ** 2 : 0, x: p.x, tremble: k > B - 34 && k < B, tue: k >= B + 2 && k <= B + 7, bas: k > B + 7 || k < 12 };
  }
  const tranche = (p, q, x, top, y) => p.t === 'lame' ? Math.abs(x - q.x) < 27 && q.y + 22 > top && q.y - 22 < y : q.tue && Math.abs(x - p.x) < MARTEAU.w / 2 + 8 && y > floorAt(p.x) - 190;
  // Pour l'ordinateur : ce point sera-t-il mortel dans n images ?
  const danger = (g, x, n, m = 26) => PIEGES.some(p => { if (Math.abs(p.x - x) > 330) return false; for (const j of [n - 5, n, n + 5]) { const q = piege(p, g.tk + j); if (p.t === 'lame' ? Math.abs(x - q.x) < 27 + m && q.y + 22 > floorAt(p.x) - 112 : (q.tue || q.k > -8 && q.k < 7) && Math.abs(x - p.x) < MARTEAU.w / 2 + m) return true; } return false; });
  function pieges(g, px, ev) {
    for (const p of PIEGES) {
      if (Math.abs(p.x - g.cam) > 1100) continue; const q = piege(p, g.tk);
      if (p.t === 'marteau' && q.k === 5) ev('masse', { x: p.x, y: floorAt(p.x), k: p.x });
      for (const f of g.p) {
        if (f.s === 'dead') continue;
        if (g.phase === 'fight' && !f.inv && f.s !== 'doom' && tranche(p, q, f.x, f.y - height(f), f.y)) { kill(g, f, g.p[1 - f.i], 'piege', ev, p.t); continue; }
        const w = MARTEAU.w / 2 + 14; if (p.t === 'marteau' && q.bas && Math.abs(f.x - p.x) < w && f.y > floorAt(p.x) - 150) { const c = (px[f.i] < p.x ? -1 : 1); f.x = p.x + c * w; if (f.vx * c < 0) f.vx = 0; }
      }
    }
  }
  const HANG = 122, CLIMB = 20;

  // Mises à mort au sol : images des coups, image fatale, fin, distance à la victime, blessure
  const EXEC = {
    sabre:     { hits: [20], kill: 20, end: 46, off: 62, cut: 'head', at: 57 },
    fleuret:   { hits: [10, 20, 32], kill: 32, end: 54, off: 80, cut: 'stab', at: 30 },
    katana:    { hits: [14], kill: 38, end: 58, off: 66, cut: 'half', at: 4 },
    poignard:  { hits: [10, 16, 22, 28, 34, 40], kill: 40, end: 56, off: 26, cut: 'stab', at: 28 },
    deuxmains: { hits: [24], kill: 24, end: 58, off: 84, cut: 'half', at: 4 },
    arc:       { hits: [26], kill: 26, end: 46, off: 70, cut: 'stab', at: 57 },
    mains:     { hits: [12, 24], kill: 36, end: 56, off: 20, cut: 'head', at: 57 }
  };
  function execute(g, f, o, ev) {
    f.s = 'exec'; f.t = 0; f.hit = false; f.crouch = false; f.f = o.x >= f.x ? 1 : -1; o.s = 'pin'; o.t = 0; o.f = -f.f; o.vx = 0;
    ev('exec', { i: f.i, w: f.w || 'mains' });
  }
  const canExec = (f, o, r) => o.s === 'down' && f.ground && o.ground && Math.abs(o.x - f.x) < r && Math.abs(o.y - f.y) < 24;

  function floorAt(x) {                                        // hauteur du sol, ou null au-dessus d'un trou
    for (const f of FLOORS) if (x >= f[0] && x < f[1]) return f[2];
    return null;
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);

  function mkFighter(i, x) {
    return { i, x, y: 0, vx: 0, vy: 0, f: i ? -1 : 1, st: 1, ground: true, crouch: false,
      s: 'free', t: 0, hit: false, w: ORDER[0], ammo: AMMO, next: 1, upT: 0, downT: 0, lev: 0, raised: false,
      runT: 0, inv: 0, off: 0, cool: 0, coyote: 0, jbuf: 0, abuf: 0, k: 0, rip: 0, imp: 0, set: 0, vault: 0, over: false, dos: 0, lx: 0, ly: 0, ls: 0, nog: 0, blk: 0, bz: 1, sp: 0, kv: 1, kx: 0, dm: 0, emb: 0, ef: 0, fu: 0, jt: 99, jy: 0, kills: 0, prev: 0, el: 0, q: 0, sx: 0, rm: 0, vb: 0, bq: 0, gr: 0, bt: 0, lo: 0, fl: 0, fv: 0, fe: 36 };
  }
  // Variantes de soirée : 1 tous au poignard, 2 un seul spécial chacun (jauge pleine au départ, jamais regagnée), 3 lancers uniquement
  const VARIANTES = ['Règles normales', 'Tous au poignard', 'Un seul spécial chacun', 'Lancers uniquement'], JETS = ['sabre', 'fleuret', 'katana', 'poignard', 'deuxmains'];
  const arme = (g, f) => g.kat ? 'katana' : g.v === 1 ? 'poignard' : g.v === 3 ? JETS[f.next % 5] : ORDER[f.next % ORDER.length];
  // kat : mode manga, tout le monde au katana (dans l'état du jeu, donc identique des deux côtés en ligne)
  function create(kat, map = 0, v = 0) {
    if (kat && v === 1) v = 0;                                   // en manga, le katana et rien d'autre
    charge(map);
    const p = [mkFighter(0, -260), mkFighter(1, 260)]; for (const f of p) { if (kat) f.w = 'katana'; else if (v === 1) { f.w = 'poignard'; f.ammo = DAGUES; } if (v > 1) f.sx = 1; if (v === 2) f.sp = 100; }
    return { frame: 0, phase: 'intro', pt: 0, kat: kat ? 1 : 0, v, map, tk: 0, p,
      doors: DOORS.map(() => 0), swords: [], waves: [], rains: [], sid: 1, lead: -1, ch: 0, cht: 0, lu: null, cam: 0, stop: 0, winner: -1 };
  }

  const idleReach = f => f.w && !isBow(f) ? 36 + WEAPONS[f.w].len : 30;
  const lungeReach = f => f.w && !isBow(f) ? 72 + WEAPONS[f.w].len + coup(f).ext : 74;
  const dessous = f => { const w = timing(f); return f.t > w.wu - 2 && f.t <= w.wu + w.act + 3; };   // glissade par-dessous : ramassé tant que le coup dure
  const height = f => f.s === 'hang' ? 160 : f.s === 'down' || f.s === 'pin' || f.s === 'slide' || f.s === 'slash' ? 40 : f.s === 'attack' && f.w && f.st === 0 && dessous(f) ? 58 : f.s === 'attack' && f.w === 'fleuret' && f.st === 1 && f.t > 4 && f.t < 20 ? 84 : f.crouch ? CROUCH_H : f.q ? Math.round(BODY_H * PETIT) : BODY_H;
  const bladeY = f => f.y - (f.crouch ? 34 : STANCE_H[f.st]);
  const dirOf = i => i ? -1 : 1;
  const court = f => f.s === 'free' && f.ground && !f.crouch && f.vx * f.f > 400;   // pleine course : lame rangée derrière soi, la garde ne protège plus et ne menace plus
  const guarding = f => !court(f) && f.w && !isBow(f) && f.s === 'free' && !f.raised && f.ground && !f.dos;

  // Hauteur d'un coup ou d'une garde : 0 basse, 1 moyenne, 2 haute
  const zone = f => f.s === 'air' || f.s === 'dive' ? 2 : f.s === 'slide' || f.s === 'slash' || f.crouch ? 0 : f.st;
  const guards = f => !court(f) && f.w && !isBow(f) && f.s === 'free' && f.ground && !f.dos;   // peut parer (même le bras levé pour lancer)
  const same = (f, o) => Math.abs(bladeY(f) - bladeY(o)) < 17 || zone(f) === zone(o) && Math.abs(f.y - o.y) <= 50;   // même ligne, y compris d'une marche à l'autre
  const engaged = f => f.w && !isBow(f) && (f.s === 'attack' ? f.t <= timing(f).wu + timing(f).act : f.s === 'air' ? f.t <= AIR[f.w].wu + AIR_ACT : f.s === 'slash' && f.t <= SLASH.wu + SLASH.act);
  const block = (o, z) => { o.blk = 16; o.bz = z; };             // geste de parade

  function step(g, in0, in1, ev) {
    ev = ev || (() => {}); charge(g.map);
    g.frame++;
    if (g.stop > 0) { g.stop--; hold(g.p[0], in0); hold(g.p[1], in1); return g; }
    g.pt++; g.tk++;
    if (g.phase === 'intro' && g.pt >= 75) { g.phase = 'fight'; g.pt = 0; ev('go', {}); }
    if (g.phase === 'finale') {                                  // le vainqueur s'avance sous l'arche
      const l = g.p[g.winner], d = dirOf(g.winner), go = l.x * d < GATE - 12 ? (d > 0 ? R : L) : 0; in0 = g.winner ? 0 : go; in1 = g.winner ? go : 0; if (g.pt > 400) g.phase = 'over';
    }
    if (g.phase === 'intro' || g.phase === 'over') in0 = in1 = 0;
    const [a, b] = g.p, px = [a.x, b.x];
    // L'ordre alterne à chaque image : aucun joueur n'est toujours servi en premier
    const odd = g.frame & 1;
    if (odd) { think(g, b, a, in1, ev); think(g, a, b, in0, ev); move(g, b, ev); move(g, a, ev); }
    else { think(g, a, b, in0, ev); think(g, b, a, in1, ev); move(g, a, ev); move(g, b, ev); }
    blades(g, a, b, ev); lutte(g, ev);
    if (g.phase === 'fight') {
      const ha = strike(g, a, b), hb = strike(g, b, a);        // évalués ensemble : le double KO existe
      if (odd) resolve(g, b, a, hb, ha, ev); else resolve(g, a, b, ha, hb, ev);
      flow(g, ev);
    }
    waves(g, ev); rains(g, ev);
    swords(g, ev);
    for (const f of g.p) if (f.ground && f.s !== 'dead' && f.s !== 'hang' && g.phase === 'fight' && surface(f.x) === 2) f.x -= Math.sign(f.x) * 1.5;
    camera(g);
    doors(g, px, ev); pieges(g, px, ev);
    return g;
  }

  // Pendant l'arrêt sur image, on mémorise les appuis pour ne perdre aucune commande
  function hold(f, inp) {
    const press = inp & ~f.prev;
    if (press & A) f.abuf = 7;
    if (press & J) f.jbuf = 7;
    f.prev = (inp & (A | J)) | (f.prev & inp & (U | D | G));
  }

  function think(g, f, o, inp, ev) {
    const press = inp & ~f.prev; f.prev = inp;
    f.t++; f.set = f.s === 'free' && !court(f) ? f.set + 1 : 0;               // depuis quand la garde est stable
    if (f.inv > 0) f.inv--; if (f.cool > 0) f.cool--; if (f.nog > 0) f.nog--; if (f.rip > 0) f.rip--; if (f.blk > 0) f.blk--; if (f.gr > 0) f.gr--;
    if (f.s === 'lutte') { f.vx = 0; f.abuf = f.jbuf = 0; if (press & A && g.lu) g.lu.n[f.i]++; return; }   // lames bloquées : on martèle
    if (f.jbuf > 0) f.jbuf--; if (f.abuf > 0) f.abuf--;
    if (press & J) f.jbuf = 7;
    if (press & A) f.abuf = 7;
    f.coyote = f.ground ? 5 : Math.max(0, f.coyote - 1);
    const dx = (inp & R ? 1 : 0) - (inp & L ? 1 : 0);
    f.jt = f.ground ? 99 : f.jt + 1;
    // Attaque + saut, dans n'importe quel ordre à 5 images près
    if (f.sp >= 100 && SPEC[f.w] && g.phase === 'fight' && o.s !== 'dead' && (f.s === 'free' && f.abuf && (f.ground ? f.jbuf : f.jt <= 5) || (f.s === 'attack' || f.s === 'aim') && f.ground && f.t <= 5 && f.jbuf)) {
      if (!f.ground) { f.y = f.jy; f.ground = true; }
      f.kv = garde(g, f); free(f); f.s = 'spec'; f.sp = 0; f.abuf = f.jbuf = 0; f.vx = f.vy = 0; f.vault = 0; f.over = false; f.dos = 0; f.f = o.x >= f.x ? 1 : -1; ev('spec', { i: f.i, w: f.w, kv: f.kv }); return;
    }

    if (f.s === 'dead') return;
    if (f.vault && !f.ground && (o.x - f.x) * f.vault < 0 && !f.over && o.s !== 'dead') { f.over = true; ev('over', { i: f.i }); }
    if (f.vault && !f.ground) { const but = f.s === 'air' ? f.fe : 36; f.fv = Math.max(0, Math.min(f.s === 'free' || f.s === 'air' && f.t <= AIR[f.w].wu ? 1 : 3, but - f.fl)); f.fl += f.fv; }
    if (f.ground && f.vault) { if (f.over) { f.dos = DOS; f.runT = 15; } f.vault = 0; f.over = false; }
    if (f.dos > 0) f.dos--;
    if ((f.s === 'free' || f.s === 'air' && f.t > AIR[f.w].wu + 14) && !f.ground && !f.vault && !f.nog && f.vy > -260 && !(inp & D)) for (const [lx, ly, side, plat] of LEDGES) {   // attraper un rebord
      if (plat && !(inp & U)) continue;                          // plateforme : seulement si on le demande, pour pouvoir passer dessous
      const h = f.y - ly, d = (lx - f.x) * side;
      if (h > 66 && h < 136 && d > -6 && d < 30 && dx !== -side) { f.s = 'hang'; f.t = 0; f.lx = lx; f.ly = ly; f.ls = side; f.f = side; f.vx = f.vy = 0; f.upT = 0; ev('grab', { i: f.i }); return; }
    }
    if (g.v === 3 && !f.w && f.s === 'free' && ++f.rm > 50) { f.rm = 0; f.w = arme(g, f); f.ammo = dot(f.w); f.next++; ev('pick', { i: f.i }); }   // lancers uniquement : une autre arme arrive
    if (f.s === 'free' && inp & G && f.ground && f.w && !isBow(f) && !f.dos && !f.jbuf && !(f.rip && f.abuf)) { const neuf = press & G && !f.gr; free(f); f.s = 'bloc'; f.vb = neuf ? 1 : 0; f.bq = f.bt = 0; ev('guard', { i: f.i }); return; }
    if (f.s === 'free') {
      f.upT = inp & U ? f.upT + 1 : 0; f.downT = inp & D ? f.downT + 1 : 0;
      if (f.ground) {
        // Glissade : bas en pleine course
        if ((press & D) && (Math.abs(f.vx) > 400 || f.dos && dx === f.f)) {
          f.s = 'slide'; f.t = 0; f.hit = false; f.vx = f.f * 640; ev('slide', { i: f.i }); return;
        }
        const old = f.st;
        // Un appui : un cran. Maintenu : le cran suivant arrive tout seul, puis le bras s'arme pour lancer
        if (press & U || f.upT === CRAN) f.st = Math.min(2, f.st + 1);
        if (press & D || f.downT === CRAN) f.st = Math.max(0, f.st - 1);
        f.lev = f.st === 2 && inp & U ? f.lev + 1 : 0;
        if (f.st !== old) { f.set = 0; ev('stance', { i: f.i }); tryDisarm(g, f, o, ev); }
        f.crouch = !!(inp & D) && f.downT > 9;
        f.raised = !!f.w && f.st === 2 && f.lev > 12;
        // On fait face à l'adversaire proche, sinon au sens de la marche
        const near = g.phase !== 'finale' && Math.abs(o.x - f.x) < 330 && o.s !== 'dead' && Math.abs(o.y - f.y) < 160;
        // Un tir ou une onde arrive : on reste face au danger, sinon reculer pour parer ferait tourner le dos
        const menace = o.s === 'aim' || o.s === 'spec' || o.s === 'throw' || g.swords.some(s => s.fly && !s.spent && s.own !== f.i && (f.x - s.x) * s.vx > 0) || g.rains.some(r => r.own !== f.i) || g.waves.some(w => w.own !== f.i && (f.x - w.x) * w.d > 0);
        // Le meneur qui a passé l'adversaire et tient sa direction tourne les talons et court, au lieu de reculer face à lui
        f.fu = g.lead === f.i && dx && dx === dirOf(f.i) && (o.x - f.x) * dx < -40 && !f.crouch ? f.fu + 1 : 0; const file = f.fu > 9;
        if (file || dx && Math.abs(o.x - f.x) > 200 && contre(g, f, dx)) f.f = dx; else if (f.dos) f.f = f.x >= o.x ? 1 : -1;                    // réception : dos à l'adversaire
        else if ((near || menace && o.s !== 'dead') && Math.abs(f.vx) < 430) f.f = o.x >= f.x ? 1 : -1; else if (dx) f.f = dx;
        f.runT = dx && dx === f.f && !f.crouch ? f.runT + 1 : 0;
        const run = f.runT > (f.q ? 6 : near && !file ? 20 : 14), max = f.crouch ? 130 : (run ? RUN : near && f.w && !file ? 250 : WALK) * (f.q ? VIF * Math.max(1, f.w ? WEAPONS[f.w].run : 1.08) : f.w ? WEAPONS[f.w].run : 1.08);   // aucune arme ne ralentit Charly
        f.vx = approach(f.vx, dx * max, (f.q ? 78 : dx ? 48 : 58) * (surface(f.x) === 1 ? 0.25 : 1));
      } else {
        f.crouch = false; f.raised = false; f.runT = dx ? f.runT : 0;
        f.vx = approach(f.vx, dx * Math.max(WALK, Math.abs(f.vx)), 26);
        if (!(inp & J) && f.vy < -350 && !f.vault) f.vy = -350;             // saut court si on relâche
        if (dx && Math.abs(o.x - f.x) > 60) f.f = dx;
      }
      if (f.jbuf && f.coyote) {
        f.jbuf = 0; f.coyote = 0; f.jt = 0; f.jy = f.y; f.vy = -JUMP; f.vault = 0;
        if (dx && f.ground && !f.dos && o.s !== 'dead' && (o.x - f.x) * dx > 0 && Math.abs(o.x - f.x) < 300 && Math.abs(o.y - f.y) < 60) { f.vault = dx; f.fl = f.fv = 0; f.vx = dx * Math.max(410, Math.abs(f.vx)); ev('vault', { i: f.i }); }   // saut périlleux
        f.ground = false; f.crouch = false; f.raised = false; ev('jump', { i: f.i });
      } else if (f.abuf && f.ground && o.s === 'down' && !o.ground && Math.abs(o.x - f.x) < 190) f.abuf = 2;   // il tombe : la mise à mort part dès qu'il touche le sol
      else if (f.abuf) {
        f.abuf = 0;
        if (!f.ground && f.w && inp & U) windThrow(g, f, o, ev);   // lancer plongeant
        else if (!f.ground && f.w && g.v === 3) windThrow(g, f, o, ev);
        else if (!f.ground && f.w && !isBow(f)) { f.s = 'air'; f.t = 0; f.hit = false; if (f.vault) { f.f = f.vault; f.fe = Math.ceil((f.fl + 24) / 36) * 36; } f.vx = f.f * Math.max(AIR[f.w].vx, f.vx * f.f); if (f.vy < 0) f.vy *= 0.45; ev('swing', { i: f.i, w: f.w }); }
        else if (!f.ground) { f.s = 'dive'; f.t = 0; f.hit = false; f.vx = f.f * 600; f.vy = 720; ev('dive', { i: f.i }); }
        else if (canExec(f, o, 150) && cloison(g, f.x, o.x) < 0) execute(g, f, o, ev);
        else if (f.raised || g.v === 3 && f.w || (inp & U) && o.dos && f.w && !isBow(f)) windThrow(g, f, o, ev);
        else if (isBow(f)) { f.s = 'aim'; f.t = 0; f.crouch = false; ev('draw', { i: f.i }); }
        else { f.s = 'attack'; f.t = 0; f.hit = false; f.crouch = false; f.lo = 0; f.el = elan(f); f.k = f.rip ? 2 : f.w && dx === f.f ? 1 : f.w && dx === -f.f && !f.dos ? 3 : 0; f.rip = 0; ev('swing', { i: f.i, w: f.w, e: f.w && !coup(f).sweep }); }
      }
    } else if (f.s === 'attack') {
      const w = timing(f);
      if (f.t <= w.wu) { if (press & U) f.st = Math.min(2, f.st + 1); if (press & D) f.st = Math.max(0, f.st - 1); }   // feinte : changer de ligne pendant l'armé
      const act = f.t > w.wu && f.t <= w.wu + w.act;
      f.vx = approach(f.vx, act || f.k === 3 && f.t <= w.wu ? f.f * w.step : 0, act ? 200 : 45);
      if (f.w === 'deuxmains' && f.st === 2 && f.t === w.wu + 3) ev('slam', { i: f.i });
      if (f.t > w.wu + w.act + w.rec) free(f);
    } else if (f.s === 'spec') {
      const P = specOf(f); f.vx = 0;
      if (f.t === P.wu) g.stop = 6;
      if (f.w === 'katana' && f.kv === 0 && f.t === P.wu + 1) { g.waves.push({ x: f.x + f.f * 60, y: f.y, d: f.f, own: f.i, t: 0, encre: 1 }); ev('wave', { i: f.i, encre: 1 }); }
      if (f.w === 'katana' && f.kv === 2 && f.t > P.wu && f.t < P.wu + P.act) {   // bond, puis coup en croissant pendant la descente
        if (f.t === P.wu + 1) { f.kx = bond(f, o) * GRAV / (2 * -P.vy); f.vy = P.vy; f.ground = false; ev('lune', { i: f.i }); }
        else if (f.ground) { f.t = P.wu + P.act; ev('slam', { i: f.i }); }
        if (!f.ground) f.vx = f.f * f.kx;
        if (!f.ground && f.vy > 0 && !f.hit && !o.inv && o.s !== 'dead' && o.s !== 'doom' && croissant(f, o) && cloison(g, f.x, o.x) < 0) {
          f.hit = true;
          if (pare(o) && o.f === -f.f) { ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', at(f, o)); free(o); gain(o, 30); kill(g, f, o, 'spec', ev, 'katana'); return; }
          kill(g, o, f, 'spec', ev, 'croissant');
        }
        if (!f.ground) return;
      }
      if (f.w === 'katana' && f.kv === 1 && f.t > P.wu && f.t <= P.wu + P.act) {
        const x0 = f.x; rush(f, P.pas);
        if (f.t === P.wu + 1) ev('dash', { i: f.i });
        const lo = Math.min(x0, f.x) - 24, hi = Math.max(x0, f.x) + 24;
        if (!f.hit && !o.inv && o.s !== 'dead' && o.s !== 'doom' && o.x > lo && o.x < hi && o.y > f.y - 46 && o.y - height(o) < f.y - 46) {   // la lame passe à 46 du sol
          f.hit = true;
          if (pare(o) && o.f === -f.f) { ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', at(f, o)); free(o); gain(o, 30); kill(g, f, o, 'spec', ev, 'katana'); return; }
          o.s = 'doom'; o.t = 0; o.dm = DOOM; o.vx = o.vy = 0; o.crouch = o.raised = false; ev('doom', { i: o.i });
        }
      }
      if (f.w === 'fleuret' && f.t > P.wu && f.t <= P.wu + P.act) {
        const d = (o.x - f.x) * f.f, k = f.t - P.wu; if (!(d > 0 && d < 104)) rush(f, 6);
        if (k % 4 === 1) ev('estoc', { i: f.i });
        if (!f.hit && !o.inv && o.s !== 'dead' && o.s !== 'doom' && d > -10 && d < 158 && Math.abs(o.y - f.y) < 60 && cloison(g, f.x, o.x) < 0) {
          f.hit = true;
          if (pare(o) && o.f === -f.f) { ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', at(f, o)); free(o); gain(o, 30); kill(g, f, o, 'spec', ev, 'fleuret'); return; }
          o.s = 'doom'; o.t = 0; o.dm = Math.max(16, P.act - k); o.vx = o.vy = 0; o.crouch = o.raised = false;
        }
        if (f.hit && o.s === 'doom' && k % 4 === 1) ev('gore', { i: o.i, x: o.x, y: o.y - 40 - (k * 7 % 50), dir: f.f, w: 'fleuret', k });
      }
      if (f.w === 'sabre' && f.t > P.wu && f.t <= P.wu + P.act) {   // toupie : bras, jambe, puis tête
        const d = (o.x - f.x) * f.f, k = f.t - P.wu; if (!f.hit || o.s !== 'doom') rush(f, 6);
        if (k % 9 === 1) ev('swing', { i: f.i, w: 'sabre' });
        if (!f.hit && !o.inv && o.s !== 'dead' && o.s !== 'doom' && d > -70 && d < 104 && Math.abs(o.y - f.y) < 60 && cloison(g, f.x, o.x) < 0) {
          f.hit = true;
          if (pare(o) && o.f === -f.f) { ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', at(f, o)); free(o); gain(o, 30); kill(g, f, o, 'spec', ev, 'sabre'); return; }
          o.s = 'doom'; o.t = 0; o.dm = 32; o.vx = o.vy = 0; o.crouch = o.raised = false; f.t = Math.min(f.t, P.wu + 14);
        }
      }
      if (f.w === 'poignard') {                                  // fumée, puis on surgit derrière l'autre
        if (f.t === P.wu - 6) { f.inv = 7; ev('fumee', { x: f.x, y: f.y }); }
        if (f.t === P.wu + 1) {
          for (const side of [-o.f, o.f]) { const x = o.x + side * 46, y = floorAt(x), py = PLATS.some(p => p[2] === o.y && x > p[0] && x < p[1]) ? o.y : y; if (o.s !== 'dead' && o.ground && Math.abs(o.x - f.x) < 560 && py !== null && Math.abs(py - o.y) <= 14) { f.x = x; f.y = py; f.f = -side; break; } }
          ev('fumee', { x: f.x, y: f.y });
        }
        const d = (o.x - f.x) * f.f;
        if (f.t > P.wu + OMBRE && f.t <= P.wu + P.act && !f.hit && !o.inv && o.s !== 'dead' && o.s !== 'doom' && d > -20 && d < 76 && Math.abs(o.y - f.y) < 50) {
          f.hit = true;
          if (pare(o) && o.f === -f.f) { ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', at(f, o)); free(o); gain(o, 30); kill(g, f, o, 'spec', ev, 'poignard'); return; }
          kill(g, o, f, 'spec', ev, 'poignard');
        }
      }
      if (f.w === 'arc' && f.t === P.wu + 1) { g.rains.push({ x: o.x, own: f.i, t: 0 }); ev('rain', { i: f.i }); }
      if (f.w === 'deuxmains' && f.t === P.wu + 1) { g.waves.push({ x: f.x + f.f * 70, y: f.y, d: f.f, own: f.i, t: 0 }); ev('slam', { i: f.i }); ev('wave', { i: f.i }); }
      if (f.t > P.end || f.t > P.wu + P.act + 24 && f.w === 'katana' && f.kv === 1 && !f.hit) free(f);
    } else if (f.s === 'doom') {                               // tranché net, il ne le sait pas encore
      f.vx = 0; if (o.w === 'sabre' && o.s === 'spec' && (f.t === 10 || f.t === 21)) { g.stop = 3; ev('membre', { i: f.i, k: f.t === 10 ? 'arm' : 'leg', dir: o.f }); }
      if (f.t === f.dm) kill(g, f, o, 'spec', ev, o.w); else if (f.t > f.dm + 10) free(f);
    } else if (f.s === 'hang') {                               // suspendu : haut, saut ou vers le mur pour se hisser ; bas ou arrière pour lâcher
      if (press & D || dx === -f.ls && f.t > 6) { free(f); f.nog = 22; f.vx = dx === -f.ls ? dx * 260 : 0; f.jbuf = 0; f.vy = f.vx ? -300 : 0; }
      else if (f.t > 7 && (inp & (U | J) || dx === f.ls)) { f.s = 'climb'; f.t = 0; f.jbuf = 0; ev('climb', { i: f.i }); }
    } else if (f.s === 'climb') {
      if (f.t >= CLIMB) { f.x = f.lx + f.ls * 17; f.y = f.ly; f.vy = 0; f.ground = true; free(f); }
    } else if (f.s === 'exec') {
      const E = EXEC[f.w || 'mains'], want = o.x - f.f * E.off, d = clamp(want - f.x, -9, 9), fy = floorAt(f.x + d);
      f.vx = 0; if (o.s === 'pin' && fy !== null && Math.abs(fy - f.y) < 4 && floorAt(f.x + d + (d > 0 ? 14 : -14)) === fy) f.x += d;
      if (o.s === 'pin' && E.hits.includes(f.t)) { g.stop = f.t === E.kill ? 7 : 3; ev('gore', { i: o.i, x: o.x + f.f * E.at, y: o.y - 12, dir: f.f, w: f.w || 'mains', k: E.hits.indexOf(f.t) }); if (f.w === 'deuxmains') ev('slam', { i: f.i }); }
      if (o.s === 'pin' && f.t === E.kill) { kill(g, o, f, 'finish', ev); if (f.w === 'arc' && --f.ammo <= 0) { f.w = null; f.s = 'stun'; f.t = 0; ev('empty', { i: f.i }); } }
      if (f.t > E.end || o.s !== 'pin' && f.t < E.kill) free(f);
    } else if (f.s === 'pin') {
      f.vx = 0; if (o.s !== 'exec') { free(f); f.inv = 14; }
    } else if (f.s === 'throw') {                              // élan, lâcher, puis accompagnement du bras
      if (f.ground) f.vx = approach(f.vx, f.w ? 0 : f.f * 60, 40);
      if (f.w && f.t < 40 && f.t >= THROW[f.w].wu) { throwSword(g, f, ev); f.t = 40; } else if (f.t > 54) free(f);
    } else if (f.s === 'bloc') {
      f.vx = approach(f.vx, f.bq ? 0 : dx * BLOC.pas, 45);
      if (press & U) f.st = Math.min(2, f.st + 1); if (press & D) f.st = Math.max(0, f.st - 1);
      f.bt = o.s !== 'dead' && (o.x - f.x) * f.f < 0 ? f.bt + 1 : 0; if (f.bt > BLOC.volte) { f.f = -f.f; f.bt = 0; }   // qui passe par-dessus a un instant pour frapper dans le dos
      if (!f.ground || !f.w) free(f);
      else if (f.bq) { if (--f.bq === 0) { free(f); f.gr = BLOC.repos; } }
      else if (f.jbuf) { const j = f.jbuf; free(f); f.jbuf = j; f.gr = BLOC.repos; }
      else if (f.abuf) {
        f.abuf = 0; f.gr = BLOC.repos; if (g.v === 3) { free(f); windThrow(g, f, o, ev); return; }
        f.s = 'attack'; f.t = 0; f.hit = false; f.el = 0; f.k = f.rip ? 2 : 0; f.lo = f.rip ? 0 : 1; f.rip = 0; ev('swing', { i: f.i, w: f.w, e: !coup(f).sweep });
      } else if (!(inp & G) && f.t > 5) f.bq = BLOC.sortie;
    } else if (f.s === 'aim') {                                // arc : maintenir pour viser, relâcher pour tirer
      f.vx = approach(f.vx, dx * 210, 50); if (dx && contre(g, f, dx)) f.f = dx; else if (o.s !== 'dead') f.f = o.x >= f.x ? 1 : -1;
      if (press & U) f.st = Math.min(2, f.st + 1); if (press & D) f.st = Math.max(0, f.st - 1);
      if (f.jbuf || !f.ground) free(f);
      else if (f.t >= WEAPONS.arc.draw && !(inp & A)) {
        const pi = cloison(g, f.x, f.x + f.f * 80); if (pi >= 0) defonce(g, pi, f.f, ev);   // à bout portant, la flèche fait sauter la porte
        g.swords.push({ id: g.sid++, x: f.x + f.f * 34, y: bladeY(f), vx: f.f * ARROW, vy: 0, w: 'fleche', own: f.i, fly: true, rest: false, t: 0 });
        ev('shoot', { i: f.i }); f.s = 'stun'; f.t = 7; f.vx = -f.f * 340; if (--f.ammo <= 0) { f.w = null; ev('empty', { i: f.i }); } trim(g);
      }
    } else if (f.s === 'dive') {
      if (f.ground) { f.s = 'stun'; f.t = 6; f.vx *= 0.4; }
    } else if (f.s === 'air') {
      const A = AIR[f.w]; if (!f.ground && f.t > A.wu) f.vy = Math.max(f.vy, 420);
      if (f.ground) f.vx = approach(f.vx, 0, 40);
      if (f.ground && f.t > A.wu + 2) { f.s = 'land'; f.t = 0; if (f.w === 'deuxmains') ev('slam', { i: f.i }); }
    } else if (f.s === 'land') {
      f.vx = approach(f.vx, 0, 40); if (f.t > (f.w ? AIR[f.w].rec : 10)) free(f);
    } else if (f.s === 'slash') {
      f.vx = approach(f.vx, 0, 17); if (f.t > SLASH.wu + SLASH.act + SLASH.rec || !f.ground) free(f);
    } else if (f.s === 'slide') {
      f.vx = approach(f.vx, 0, 13);
      if (f.abuf && o.s === 'down') { if (!o.ground) f.abuf = 2; else if (canExec(f, o, 150)) { f.abuf = 0; execute(g, f, o, ev); return; } }
      else if (f.abuf && f.w && !isBow(f) && g.v !== 3) { f.abuf = 0; f.s = 'slash'; f.t = 0; f.hit = false; ev('swing', { i: f.i, w: f.w }); return; }
      if (f.t > 26 || !f.ground) { free(f); if (inp & D) { f.downT = 10; f.crouch = true; } };
    } else if (f.s === 'stun') {
      f.vx = approach(f.vx, 0, 26); if (f.t > 16) free(f);
    } else if (f.s === 'down') {
      f.vx = approach(f.vx, 0, 22); if (f.t > 46) { free(f); f.inv = 14; }
    }
  }
  // Traversée éclair : suit les marches, s'arrête au bord d'un trou ou d'une plateforme
  function rush(f, dist) {
    const plat = floorAt(f.x) !== f.y;
    for (let n = 0; n < dist; n += 6) {
      const x = f.x + f.f * 6, a = floorAt(x + f.f * 14);
      if (Math.abs(x) > WORLD_END || (plat ? !PLATS.some(p => p[2] === f.y && x > p[0] && x < p[1]) : a === null || Math.abs(a - f.y) > 50)) return;
      f.x = x; if (!plat && floorAt(x) !== null) f.y = floorAt(x);
    }
  }
  // Averse : l'ombre au sol prévient, il faut en sortir ; une parade la renvoie sur l'archer
  function rains(g, ev) {
    for (const r of g.rains) {
      r.t++; const k = r.t - RAIN.warn, n = k / RAIN.gap, o = g.p[1 - r.own];
      if (k > RAIN.gap * RAIN.n + 40) { r.gone = true; continue; }
      if (g.phase !== 'fight' || k < 0 || k % RAIN.gap || n >= RAIN.n) continue;
      const x = rainX(r, n); ev('trait', { x });
      if (o.s === 'dead' || o.s === 'doom' || o.inv) continue;
      if (pare(o) && Math.abs(o.x - r.x) < RAIN.w) { r.own = o.i; r.x = g.p[1 - o.i].x; r.t = 8; gain(o, 30); g.stop = 6; ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', { x: o.x, y: o.y - 110 }); continue; }
      if (Math.abs(o.x - x) < 24) kill(g, o, g.p[r.own], 'spec', ev, 'arc');
    }
    g.rains = g.rains.filter(r => !r.gone);
  }
  // Portes : on les pousse au pas, on les défonce en courant ou d'un coup d'arme. Elles arrêtent lames et projectiles.
  const contre = (g, f, d) => f.ground && cloison(g, f.x, f.x + d * 60) >= 0;   // porte fermée juste devant
  const cloison = (g, x0, x1) => DOORS.findIndex((D, i) => g.doors[i] < OUVRE && (x0 - D) * (x1 - D) < 0);
  function defonce(g, i, dir, ev) {
    g.doors[i] = OUVRE; ev('porte', { n: i, x: DOORS[i], y: floorAt(DOORS[i]), dir, fort: 1 });
    for (const o of g.p) { const d = (o.x - DOORS[i]) * dir; if (d > 0 && d < 74 && o.ground && !o.inv && ['free', 'attack', 'bloc', 'aim', 'throw'].includes(o.s)) { free(o); o.s = 'stun'; o.t = -8; o.vx = dir * 300; ev('bonk', { x: o.x, y: o.y - 70 }); } }
  }
  const LINTEAU = 98;                                          // au-delà, la tête cogne le mur au-dessus de la porte
  function doors(g, px, ev) {
    for (let i = 0; i < DOORS.length; i++) {
      const D = DOORS[i];
      if (g.doors[i] >= OUVRE && g.p.every(f => Math.abs(f.x - D) > 950)) g.doors[i] = 0;   // hors de vue, elle se referme
      const ouverte = g.doors[i] >= OUVRE;
      let force = 0, pousse = 0;
      for (const f of g.p) {
        const x0 = px[f.i], side = x0 < D ? -1 : 1; if (Math.abs(f.x - x0) > 95 || Math.abs(f.x - D) > 260 && Math.abs(x0 - D) > 260) continue;   // réapparition
        if (f.y < floorAt(D) - LINTEAU) { if ((f.x - D) * side < 16) { f.x = D + side * 16; if (f.vx * side < 0) f.vx = 0; } continue; }   // au-dessus de l'ouverture, c'est un mur
        if (ouverte) continue;
        const d = (D - f.x) * f.f, w = f.s === 'attack' ? timing(f) : null;
        if (w && f.t > w.wu && f.t <= w.wu + w.act && d > 0 && d < w.reach || f.s === 'slash' && d > 0 && d < 70) { force = -side; f.hit = true; }   // la porte encaisse le coup
        if ((f.x - D) * side >= 16) continue;
        if (f.s !== 'dead' && ['spec', 'dive', 'air', 'slash'].includes(f.s)) force = -side;   // un coup la défonce ; sinon on bute dessus, et elle s'ouvre quand on pousse
        else { f.x = D + side * 16; if (f.vx * side < 0) { if (Math.abs(f.vx) > 420 && f.s !== 'dead') ev('toc', { x: D, y: f.y - 70 }); if (f.s === 'free') pousse = 1; f.vx = 0; } }
      }
      if (ouverte) continue;
      if (force) defonce(g, i, force, ev);
      else if (pousse && ++g.doors[i] >= OUVRE) ev('porte', { n: i, x: D, y: floorAt(D), fort: 0 });
    }
  }
  function waves(g, ev) {
    for (const w of g.waves) {
      const W = w.encre ? ENCRE : WAVE; w.t++; const x = w.x + w.d * W.v * DT, y = floorAt(x);
      if (w.t > W.life || g.phase !== 'fight' || y === null || Math.abs(y - w.y) > 50 && w.y === floorAt(w.x)) { w.gone = true; continue; }
      const pi = cloison(g, w.x, x); if (pi >= 0) defonce(g, pi, w.d, ev);
      w.x = x; w.y = Math.abs(y - w.y) <= 50 ? y : w.y;
      const o = g.p[1 - w.own];
      if (w.hit || o.s === 'dead' || o.s === 'doom' || o.inv || Math.abs(o.x - w.x) > 42 || o.y < w.y - 34 || o.y > w.y + 34) continue;
      if (pare(o) && o.f === -w.d) { w.d = -w.d; w.own = o.i; w.t = 0; gain(o, 30); block(o, 0); g.stop = 6; ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); ev('clang', { x: o.x + o.f * 40, y: o.y - 30 }); continue; }
      w.hit = 1; kill(g, o, g.p[w.own], 'spec', ev, w.encre ? 'encre' : 'deuxmains');
    }
    g.waves = g.waves.filter(w => !w.gone);
  }
  function free(f) { f.hit = false; f.imp = 0; f.s = 'free'; f.t = 0; f.runT = 0; f.upT = 0; f.downT = 0; f.lev = 0; f.raised = false; f.crouch = false; }

  // Embroché : le corps reste sur la lame tant que celui qui la tient ne la bouge pas (garde, pas, coup, saut, demi-tour).
  // Un court répit laisse finir le pas pendant lequel l'autre s'est empalé.
  const tient = (by, o) => guarding(by) && by.st === o.emb - 1 && by.f === o.ef && (Math.abs(by.vx) < 60 || o.t < 14 && by.vx * by.f > 0);
  const broche = by => Math.max(46, 36 + WEAPONS[by.w].len * 0.55);
  function move(g, f, ev) {
    if (f.s === 'dead' && f.emb) {
      const by = g.p[1 - f.i];
      if (tient(by, f)) { f.x += (by.x + by.f * broche(by) - f.x) * 0.2; f.y = approach(f.y, by.y, 3); f.vx = f.vy = 0; f.ground = true; return; }
      f.emb = 0; f.vx = f.ef * 40; f.vy = 0; f.ground = false; ev('lache', { i: f.i });
    }
    if (f.s === 'dead' && f.y > 900) return;
    if (f.s === 'hang' || f.s === 'climb') {
      const u = f.s === 'climb' ? Math.min(1, f.t / CLIMB) : 0, up = Math.min(1, u / 0.65), side = Math.max(0, (u - 0.5) / 0.5);
      f.x = f.lx - f.ls * 14 + f.ls * 31 * side; f.y = f.s === 'hang' ? approach(f.y, f.ly + HANG, 11) : f.ly + HANG * (1 - up); f.vx = f.vy = 0; f.ground = false; return;
    }
    f.vy = Math.min(f.vy + (f.s === 'dive' ? 0 : GRAV * DT), 1500);
    let nx = f.x + f.vx * DT;
    // Marches : elles bloquent comme un mur si on est plus bas (petite tolérance)
    const fl = floorAt(nx + (f.vx > 0 ? 14 : -14));
    if (fl !== null && f.y > fl + 14 && f.vx !== 0) { nx = f.x; if (f.s === 'dead') f.vx *= -0.4; else f.vx = 0; }
    f.x = clamp(nx, -WORLD_END, WORLD_END);
    const ny = f.y + f.vy * DT; let land = null;
    const fy = floorAt(f.x);
    if (fy !== null && ny >= fy && f.y <= fy + 14) land = fy;
    if (f.vy >= 0 && f.s !== 'dead') for (const p of PLATS)
      if (f.x > p[0] && f.x < p[1] && f.y <= p[2] + 1 && ny >= p[2] && !(f.crouch && f.downT > 20)) land = p[2];
    if (land !== null && f.vy >= 0) {
      if (!f.ground && f.vy > 300) ev('land', { i: f.i, v: f.vy });
      f.y = land; f.ground = true;
      if (f.s === 'dead') { f.vy = f.vy > 380 ? -f.vy * 0.4 : 0; f.vx *= 0.72; if (f.vy) f.ground = false; } else f.vy = 0;
    } else { f.y = ny; f.ground = false; }
    if (f.s !== 'dead' && f.y > 330) kill(g, f, g.p[1 - f.i], 'trou', ev);
  }

  function blades(g, a, b, ev) {
    if (a.s === 'dead' || b.s === 'dead' || cloison(g, a.x, b.x) >= 0) return;
    const l = a.x <= b.x ? a : b, r = l === a ? b : a, d = r.x - l.x;
    // Saut mal dosé : on percute le corps au lieu de passer au-dessus
    for (const [p, q] of [[l, r], [r, l]]) if (!p.ground && p.s === 'free' && q.ground && q.s !== 'down' && d < 30 && p.y > q.y - height(q) + 22 && (q.x - p.x) * p.vx > 0) { p.vx *= -0.35; p.x += p === l ? -4 : 4; if (p.vault) { p.vault = 0; ev('bump', at(p, q)); } }
    if (Math.abs(l.y - r.y) > 90) return;
    const face = l.f === 1 && r.f === -1;
    let min = 0;
    if (face && guarding(l) && guarding(r) && same(l, r))
      min = Math.max(idleReach(l), idleReach(r)) * 0.82;       // lames croisées : on ne passe pas
    else if (face && [[l, r], [r, l]].some(([p, q]) => guarding(p) && !guarding(q) && (q.s === 'free' || q.s === 'bloc') && q.ground && bladeY(p) > q.y - height(q)))
      min = Math.max(l.w && guarding(l) ? idleReach(l) : 0, guarding(r) ? idleReach(r) : 0) - 2;   // tenu en respect par la pointe
    else if (l.ground && r.ground && l.s !== 'slide' && r.s !== 'slide' && l.s !== 'slash' && r.s !== 'slash' && l.s !== 'spec' && r.s !== 'spec' && l.s !== 'down' && r.s !== 'down' && l.s !== 'pin' && r.s !== 'pin') min = 34;
    if (d < min) {
      const push = Math.min((min - d) / 2, 7);
      for (const [f, s] of [[l, -1], [r, 1]]) {
        const nx = f.x + s * push, fy = floorAt(nx + s * 14);
        if (fy === null || f.y <= fy + 14) f.x = nx;
        if (f.vx * s < 0 && f.s === 'free') f.vx *= 0.5;
      }
      if (min > 40 && Math.abs(l.vx - r.vx) > 330 && !l.cool && !r.cool) { l.cool = r.cool = 18; ev('tink', at(l, r)); }
    }
  }
  const at = (a, b) => ({ x: (a.x + b.x) / 2, y: (bladeY(a) + bladeY(b)) / 2 });

  // Changer de garde DANS la lame adverse la fait sauter des mains
  function tryDisarm(g, f, o, ev) {
    if (cloison(g, f.x, o.x) >= 0 || !guarding(f) || !guarding(o) || f.cool || f.f === o.f || WEAPONS[o.w].heavy && !WEAPONS[f.w].heavy) return;
    const d = (o.x - f.x) * f.f;
    if (d > 0 && d < idleReach(f) + idleReach(o) - 30 && Math.abs(bladeY(f) - bladeY(o)) < 16) {
      f.cool = 24; gain(f, 25); ev('disarm', at(f, o)); drop(g, o, f.f * 170, -760); o.s = 'stun'; o.t = 6;
    }
  }
  function trim(g) { if (g.swords.length > 12) g.swords.shift(); }
  const encore = (f, s) => f.w === 'poignard' && s.w === 'poignard' && f.ammo < DAGUES;   // on complète ses poignards en se baissant sur d'autres
  function drop(g, f, vx, vy) {
    if (!f.w) return;
    g.swords.push({ id: g.sid++, x: f.x, y: f.y - 70, vx, vy, w: f.w, am: f.w === 'poignard' ? Math.min(DAGUES, f.ammo) : 0, own: f.i, fly: false, rest: false, t: 0 });
    f.w = null;
    trim(g);
  }
  function windThrow(g, f, o, ev) { f.s = 'throw'; f.t = o.dos || !f.ground ? Math.max(0, THROW[f.w].wu - (o.dos ? 3 : 7)) : 0; f.raised = false; f.crouch = false; ev('wind', { i: f.i }); }
  function throwSword(g, f, ev) {
    const T = THROW[f.w]; ev('throw', { i: f.i, w: f.w });
    g.swords.push({ id: g.sid++, x: f.x + f.f * 40, y: f.y - (g.v === 3 && f.ground ? [40, 66, 92][f.st] : 92), am: f.w === 'poignard' ? 1 : f.ammo, vx: f.f * T.v, vy: f.ground ? T.vy : T.v * 0.44, haut: !f.ground, w: f.w, own: f.i, fly: true, rest: false, t: 0 });
    if (f.w === 'poignard') f.ammo = Math.min(DAGUES, f.ammo) - 1;
    if (f.w !== 'poignard' || f.ammo <= 0) f.w = null;            // poignard : le suivant est déjà en main
    trim(g);
  }

  // Renvoie null, 'kill', 'parry', 'clash', 'knock'
  function strike(g, f, o) {
    if (f.s === 'dead' || o.s === 'dead' || o.inv || f.hit || o.s === 'pin' || o.s === 'doom' || f.s === 'exec' || cloison(g, f.x, o.x) >= 0) return null;
    const d = (o.x - f.x) * f.f, top = o.y - height(o), down = o.s === 'down', armed = f.w && !isBow(f);
    // 1. Le coup touche-t-il ?
    let touch = null;
    if (f.s === 'dive') touch = d > -25 && d < 48 && f.y > top - 10 && f.y - 50 < o.y;
    else if (salto(f)) touch = f.t > AIR[f.w].wu && balaie(f, o) > 0;
    else if (f.s === 'air') touch = f.t > AIR[f.w].wu && f.t <= AIR[f.w].wu + AIR_ACT && !(o.s === 'slide' && o.t <= 20) && balaie(f, o) > 0;
    else if (f.s === 'slide') touch = !down && d > -10 && d < 56 && Math.abs(f.y - o.y) < 30 && o.ground;
    else if (f.s === 'slash') touch = f.t > SLASH.wu && f.t <= SLASH.wu + SLASH.act && d > -10 && d < 44 + WEAPONS[f.w].len * 0.8 && Math.abs(f.y - o.y) < 24;
    else if (f.s === 'attack') {
      const w = timing(f), y = bladeY(f);
      touch = f.t > w.wu && f.t <= w.wu + w.act && d >= -12 && d <= w.reach + 14 && (down || y + w.sweep >= top && y - w.sweep <= o.y);
    }
    if (touch === false) return null;
    if (touch) {
      if (down) return f.s === 'air' ? 'kill' : canExec(f, o, 150) ? 'exec' : null;
      // 2. Est-il arrêté ? La même règle vaut pour tous les coups : bonne hauteur, face à l'attaque
      const face = o.f === -f.f || !f.ground;
      if (pare(o) && face) return 'riposte';
      const line = f.s === 'attack' ? same(f, o) : zone(f) === zone(o);
      if (face && (line && guards(o) || tenue(o) && f.s === 'attack' && f.st > 0)) return 'parry';
      if (face && line && armed && engaged(o)) return 'clash';
      return armed && f.s !== 'slide' ? 'kill' : 'knock';
    }
    // Empalement : au sol, au même niveau, et la pointe en plein corps. Par-dessus (saut) ou par-dessous (accroupi), on passe.
    const adv = -o.vx * f.f, gap = o.y - bladeY(f);
    if (g.v !== 3 && guarding(f) && f.set > 4 && o.ground && Math.abs(o.y - f.y) < 20 && gap > 20 && gap < height(o) - 12 && (o.s === 'free' || o.s === 'attack' && !o.hit)
      && adv > 40 && d > 14 && d < idleReach(f) + 2 + (adv > 400 ? adv / 60 : 0) && !(guarding(o) && o.f === -f.f && same(f, o))) {
      o.imp++;
      if (court(o)) return 'empale';                             // en pleine course : aussitôt, quelle que soit sa garde
      if (adv > 400) return o.imp > 2 ? 'empale' : null;
      if (o.s === 'free') o.vx = -f.f * 70;                      // au pas : piqué et freiné, on peut encore reculer
      return o.imp > 14 ? 'empale' : o.imp === 1 ? 'pique' : null;
    }
    if (o.imp && f.s === 'free') o.imp = 0;
    return null;
  }
  // Lames qui se répondent sans résultat : au 3e choc rapproché elles se bloquent, et chacun martèle Attaque pour repousser l'autre
  const CHOCS = 3, CHOC_T = 130, LUTTE = { t: 110, ecart: 7 };
  function choc(g, x, y, ev) {
    const [a, b] = g.p; g.ch = g.frame - g.cht < CHOC_T ? g.ch + 1 : 1; g.cht = g.frame; ev('choc', { n: g.ch, x, y });
    if (g.ch < CHOCS || !a.w || !b.w || isBow(a) || isBow(b) || !a.ground || !b.ground || Math.abs(a.y - b.y) > 20) return false;
    const z = zone(a); g.ch = 0; g.lu = { t: 0, n: [0, 0] }; g.stop = 5;
    for (const f of [a, b]) { free(f); f.s = 'lutte'; f.st = z; f.vx = 0; f.abuf = f.jbuf = 0; f.f = (f === a ? b : a).x >= f.x ? 1 : -1; }
    ev('clang', { x, y }); ev('lutte', { x, y }); return true;
  }
  function lutte(g, ev) {
    const [a, b] = g.p, L = g.lu; if (!L) return;
    if (a.s !== 'lutte' || b.s !== 'lutte' || g.phase !== 'fight') { g.lu = null; for (const f of g.p) if (f.s === 'lutte') free(f); return; }   // interrompu
    L.t++; const e = L.n[0] - L.n[1], sens = a.f, but = Math.max(idleReach(a), idleReach(b)) + 6, serre = Math.max(-5, Math.min(5, (Math.abs(b.x - a.x) - but) / 2));
    const va = (px, d) => { const f = floorAt(px + Math.sign(d) * 16); return f !== null && Math.abs(f - a.y) < 14 ? d : 0; }, pousse = Math.max(-1.6, Math.min(1.6, e * 0.35)) * sens;
    const da = va(a.x, serre * sens + pousse), db = va(b.x, -serre * sens + pousse); a.x += da; b.x += db;
    if (Math.abs(e) < LUTTE.ecart && L.t < LUTTE.t) return;
    g.lu = null; const p = at(a, b); ev('clang', p); g.stop = 6;
    for (const [f, k] of [[a, e], [b, -e]]) { if (k > 0) { free(f); f.abuf = 0; f.vx = 0; gain(f, 20); } else chancelle(g, f, -f.f, ev); }
  }
  function chancelle(g, o, dir, ev) { ev('chancelle', { i: o.i, x: o.x, y: bladeY(o) }); o.s = 'stun'; o.t = -4; o.vx = dir * 420; o.crouch = false; }
  function resolve(g, a, b, ha, hb, ev) {
    if (ha === 'clash' || hb === 'clash') {
      const p = at(a, b); if (choc(g, p.x, p.y, ev)) return;
      a.hit = b.hit = true; a.vx = -a.f * 420; b.vx = -b.f * 420; a.s = b.s = 'stun'; a.t = b.t = 6; g.stop = 4; ev('clang', at(a, b)); return;
    }
    for (const [f, o, h] of [[a, b, ha], [b, a, hb]]) {
      if (!h || h !== 'kill' && h !== 'empale' && (f.s === 'dead' || o.s === 'dead' || h === 'parry' && !o.w)) continue;   // déjà réglé par l'autre coup
      if (h === 'exec') { execute(g, f, o, ev); continue; }
      if (h === 'pique') { ev('pique', { i: o.i, x: o.x - (o.x - f.x > 0 ? 8 : -8), y: bladeY(f) }); continue; }
      if (h === 'empale') { kill(g, o, f, 'empale', ev); continue; }
      f.hit = true;
      if (!f.ground) f.vy = -260;
      const z = zone(f);
      if (h === 'riposte') { g.ch = 0; ev('clang', at(f, o)); ev('parade', { i: o.i, p: parfait(o), x: o.x, y: o.y }); g.stop = 6; f.s = 'stun'; f.t = -14; f.vx = -f.f * 120; free(o); o.rip = 32; gain(o, 30); o.st = z; block(o, z); }
      else if (h === 'parry' && choc(g, at(f, o).x, at(f, o).y, ev)) return;
      else if (h === 'parry') {
        ev('clang', at(f, o)); g.stop = 3; f.vx = -f.f * 330; o.vx = f.f * 260; f.s = 'stun'; f.t = 4; block(o, z); gain(o, o.s === 'bloc' ? 5 : 15);
        if (f.w && WEAPONS[f.w].heavy && !WEAPONS[o.w].heavy) { ev('disarm', at(f, o)); drop(g, o, f.f * 260, -700); }
      } else if (h === 'knock') {
        ev('bonk', { x: o.x, y: o.y - 70 }); g.stop = 4;
        drop(g, o, f.f * 200, -650); o.s = 'down'; o.t = 0; o.vx = f.f * 330; o.vy = -260; o.crouch = false;
        if (f.s === 'dive') { f.vy = -380; f.vx = f.f * 60; free(f); }
      } else kill(g, o, f, 'lame', ev);
    }
  }
  // Parade au tout dernier moment : elle remplit davantage la jauge
  const parfait = o => { const p = o.t <= 4 ? 1 : 0; if (p) gain(o, 25); return p; };
  function kill(g, o, by, how, ev, jw) {
    if (o.s === 'dead' || g.phase !== 'fight') { if (how === 'trou' && o.s !== 'dead') { o.y = -300; o.vy = 0; } return; }
    const dir = how === 'trou' ? 0 : by.x <= o.x ? 1 : -1; g.ch = 0;
    // Type de blessure : dépend de l'arme et de la hauteur du coup
    let cut = 'stab';
    if (how === 'lame' && by.w && WEAPONS[by.w].sweep && by.s === 'slash') cut = 'leg';
    else if (how === 'lame' && by.w && WEAPONS[by.w].sweep && by.s === 'air') { const h = balaie(by, o); cut = h > 82 ? 'head' : h > 48 ? (by.w === 'sabre' ? 'arm' : 'half') : 'leg'; }
    else if (how === 'lame' && by.w && by.s === 'attack' && coup(by).sweep) { const h = o.y - bladeY(by); cut = o.crouch || h > 82 ? 'head' : h > 48 ? (by.w === 'deuxmains' || by.w === 'katana' ? 'half' : 'arm') : 'leg'; }
    if (how === 'jet' && THROW[jw].tranche) cut = 'head';
    if (how !== 'trou') { if (how !== 'spec' && how !== 'piege') gain(by, 25); gain(o, 10); }
    if (how === 'finish') cut = EXEC[by.w || 'mains'].cut; else if (o.s === 'hang' || o.s === 'climb') cut = 'arm';   // suspendu : on tranche le bras
    if (how === 'spec') cut = jw === 'fleuret' || jw === 'arc' || jw === 'poignard' ? 'stab' : jw === 'sabre' || jw === 'croissant' ? 'head' : jw === 'encre' ? 'leg' : 'half';
    if (how === 'piege') cut = jw === 'lame' ? 'half' : 'head';
    const dos = o.dos > 0 && how !== 'trou' && how !== 'empale'; o.dos = 0; o.vault = 0; o.over = false;
    const vw = o.w || 'mains', kw = how === 'jet' ? how : how === 'fleche' ? 'arc' : by.w || 'mains';
    drop(g, o, dir * 120, -620);
    o.s = 'dead'; o.t = 0; // Le corps reste debout un instant : le rendu joue l'agonie (voir fighters.js)
    o.vx = how === 'finish' ? 0 : how === 'empale' ? -dir * 250 : dir * (cut === 'half' ? 150 : 260);   // l'empalé glisse le long de la lame
    o.vy = cut === 'half' && how !== 'trou' && how !== 'finish' ? -220 : 0; o.ground = false; o.crouch = false; o.raised = false;
    if (how === 'finish') o.ground = true;
    if (how === 'empale' && by.s !== 'dead') { o.emb = by.st + 1; o.ef = by.f; }
    g.stop = how === 'trou' ? 2 : 7;
    ev('kill', { i: o.i, x: o.x, y: o.y - 60, dir, how, cut, kw, vw, dos, atk: by.s, sw: how === 'spec' ? jw : null, pg: how === 'piege' ? jw : null, jw: how === 'jet' ? jw : null });
    if (by.s !== 'dead') { by.kills++; if (g.lead !== by.i) { g.lead = by.i; ev('lead', { i: by.i }); } }
    else g.lead = -1;                                          // double KO : personne n'a l'avantage
  }

  function respawn(g, f, x, ev) {
    x = clamp(x, 120 - GOAL, GOAL - 120);
    for (const p of PIEGES) if (Math.abs(x - p.x) < 200) x = p.x + (x >= p.x ? 200 : -200);
    for (let k = 0; k < 12 && (floorAt(x - 50) === null || floorAt(x + 50) === null); k++) x += x > g.cam ? -40 : 40;
    for (const D of DOORS) if (Math.abs(x - D) < 50) x = D + (x > g.cam ? -50 : 50);
    f.w = arme(g, f); f.rm = 0; f.next++; f.ammo = dot(f.w);
    f.x = x; f.y = floorAt(x) === null ? -300 : floorAt(x) - 330; f.vx = 0; f.vy = 200; f.ground = false; f.st = 1; f.vault = 0; f.over = false; f.dos = 0; f.inv = 32; f.off = 0; f.emb = 0;
    f.f = g.p[1 - f.i].x >= x ? 1 : -1; free(f);
    ev('spawn', { i: f.i, x: f.x, y: f.y });
  }
  // Plus le duel dure, plus le vaincu tarde à revenir : le meneur gagne du terrain et la partie finit par se conclure
  const retour = g => 80 + Math.min(290, Math.max(0, Math.floor((g.frame - 1800) / 24)));
  function flow(g, ev) {
    const [a, b] = g.p;
    if (g.lead >= 0) {
      const l = g.p[g.lead], o = g.p[1 - g.lead], dir = dirOf(g.lead);
      if (l.s !== 'dead' && l.x * dir > GOAL && l.ground) {
        g.phase = 'finale'; g.pt = 0; g.winner = g.lead; free(l); l.vx = 0; l.f = dir; ev('win', { i: l.i }); return;
      }
      if (o.s === 'dead') { if (o.t > retour(g)) respawn(g, o, l.x + dir * 590, ev); }
      else {
        o.off = (l.x - o.x) * dir > 540 && o.s !== 'doom' ? o.off + 1 : 0;       // semé : il réapparaît devant
        if (o.off > 50) { ev('poof', { i: o.i, x: o.x, y: o.y - 60 }); respawn(g, o, l.x + dir * 590, ev); }
      }
      if (l.s === 'dead' && l.t > 80) respawn(g, l, o.x - dirOf(o.i) * 300, ev);
    } else for (const f of g.p) if (f.s === 'dead' && f.t > 80) respawn(g, f, g.cam - dirOf(f.i) * 300, ev);
  }

  function swords(g, ev) {
    for (const s of g.swords) {
      s.t++;
      if (!s.rest) {
        s.vy += (s.spent && s.fly ? 900 : s.fly ? (THROW[s.w] ? THROW[s.w].g : 30) : 2200) * DT; const x0 = s.x; s.x += s.vx * DT; s.y += s.vy * DT;
        const pi = s.y < -300 ? -1 : DOORS.findIndex((D, i) => (x0 - D) * (s.x - D) < 0 && (g.doors[i] < OUVRE || s.y < floorAt(D) - 206)); if (pi >= 0) { s.x = DOORS[pi] - Math.sign(s.vx) * 12; if (s.fly) { s.vy = -220; ev('toc', { x: s.x, y: s.y }); } s.fly = false; s.vx *= -0.22; }
        const fy = floorAt(s.x);
        if (fy !== null && s.y >= fy - 6 && s.vy >= 0) {
          if (s.y > fy + 30) { s.vx = -s.vx * 0.3; s.x += s.vx * DT * 2; s.fly = false; }
          else { s.y = fy - 6; s.rest = true; s.plant = s.fly; s.fly = false; s.vx = 0; ev('stick', { x: s.x, y: s.y }); }
        } else if (fy !== null && s.fly && s.y > fy) { s.fly = false; s.vx *= -0.3; }
      }
      if (g.phase !== 'fight') continue;
      const o = g.p[1 - s.own];
      if (s.fly && !s.spent && o.s !== 'dead' && o.s !== 'doom' && !o.inv && Math.abs(s.x - o.x) < 34) {
        const top = o.y - height(o), T = THROW[s.w] || { r: 2 };
        if (s.y + T.r > top && s.y - T.r < o.y) {
          const dir = s.vx > 0 ? 1 : -1, w = o.w && WEAPONS[o.w], tw = timing(o);
          const swat = o.w && o.f === -dir && (guards(o) && (w.guardAll || (s.haut ? zone(o) === 2 : Math.abs(bladeY(o) - s.y) < 17)) || tenue(o) && !s.haut && o.y - s.y > 48 || pare(o) || o.s === 'attack' && o.t <= tw.wu + tw.act);
          if (swat) s.fly = false;
          if (swat) { gain(o, 15); block(o, s.haut || o.y - s.y > 78 ? 2 : o.y - s.y > 48 ? 1 : 0); s.vx = -dir * 260; s.vy = -700; g.stop = 3; ev('clang', { x: s.x, y: s.y }); }
          else if (T.mou) {
            s.fly = false; s.vx = -dir * 130; s.vy = -420; g.stop = 4; ev('bonk', { x: s.x, y: s.y });
            if (o.s !== 'down' && o.s !== 'pin') { o.s = 'stun'; o.t = -4; o.vx = dir * 260; o.crouch = o.raised = false; o.vault = 0; o.over = false; }
          } else { if (T.tranche) { s.vx *= 0.6; s.own = 1 - s.own; s.spent = true; } else { s.fly = false; s.gone = true; } kill(g, o, g.p[1 - o.i], s.w === 'fleche' ? 'fleche' : 'jet', ev, s.w); }
        }
      }
      if (!s.fly && s.t > 26 && s.w !== 'fleche') for (const f of g.p)
        if ((!f.w || encore(f, s)) && f.s === 'free' && f.ground && f.downT > 5 && aPortee(g, f, s) && !g.swords.some(q => q !== s && (!f.w || encore(f, q)) && aPortee(g, f, q) && Math.abs(f.x - q.x) < Math.abs(f.x - s.x))) {   // la plus proche d'abord
          if (f.w) f.ammo = Math.min(DAGUES, f.ammo + (s.am || 1)); else { f.w = s.w; f.ammo = s.am || (s.w === 'poignard' ? 1 : 2); } s.gone = true; ev('pick', { i: f.i });
        }
    }
    g.swords = g.swords.filter(s => !s.gone && s.y < 700);
  }

  function camera(g) {
    const [a, b] = g.p; let t = g.cam;
    if (g.lead >= 0) { const l = g.p[g.lead]; if (l.s !== 'dead') t = l.x + dirOf(g.lead) * 170; }
    else if (a.s !== 'dead' && b.s !== 'dead') t = (a.x + b.x) / 2;
    const lim = WORLD_END - HALF + (g.winner >= 0 ? 370 : 0); t = clamp(t, -lim, lim);
    g.cam += (t - g.cam) * 0.085;
    for (const f of g.p) {
      if (f.s === 'dead') continue;
      const lo = g.cam - HALF + 30, hi = g.cam + HALF - 30, dir = g.lead >= 0 ? dirOf(g.lead) : 0;
      if (f.i === g.lead || !dir) f.x = clamp(f.x, lo, hi);
      else f.x = dir > 0 ? Math.min(f.x, Math.max(hi, f.x - 12)) : Math.max(f.x, Math.min(lo, f.x + 12));
    }
  }

  const clone = g => JSON.parse(JSON.stringify(g));
  function checksum(g) {
    const s = JSON.stringify(g); let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  charge(0);
  const Sim = { ARENES, VARIANTES, salto, AXE, sinus, balaie, penche, DAGUES, G, BLOC, tenue, pare, charge, piege, danger, LAME, MARTEAU, OUVRE, cache, surface, NOIR,
    get carte() { return carte; }, get ZONES() { return ZONES; }, get DOORS() { return DOORS; }, get PIEGES() { return PIEGES; }, get LEDGES() { return LEDGES; }, get FLOORS() { return FLOORS; }, get PLATS() { return PLATS; }, get GOAL() { return GOAL; }, get GATE() { return GATE; }, get WORLD_END() { return WORLD_END; },
    cloison, tient, broche, KATA, ENCRE, specOf, garde, RAIN, rainX, SPEC, DOOM, WAVE, AIR, SLASH, zone, guards, THROW, HANG, CLIMB, EXEC, DT, L, R, U, D, A, J, VIEW_W, HALF, STANCE_H, WEAPONS, ORDER, RUN,
    VIF, PETIT, LUNE, ouvert, contre, COUPS, coup, elan, court, create, step, clone, checksum, floorAt, timing, idleReach, lungeReach, bladeY, height, dirOf, guarding };
  if (typeof module !== 'undefined') module.exports = Sim; else root.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
