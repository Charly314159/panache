/* Soirée : tournoi à élimination directe ou « le roi reste ». Logique pure, testable sans navigateur. */
(function (root) {
  'use strict';
  const melange = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // joueurs : [{ nom, perso }]. Les places vides du premier tour sont des exemptions, jamais face à face.
  function tournoi(joueurs, manches, r = Math.random) {
    const n = joueurs.length, taille = 2 ** Math.ceil(Math.log2(Math.max(2, n))), vides = taille - n, o = melange(joueurs.map((_, i) => i), r), T = { genre: 'tableau', joueurs, manches, tours: [[]], champion: -1 };
    for (let m = 0, k = 0; m < taille / 2; m++) { const a = o[k++], b = m < vides ? -1 : o[k++]; T.tours[0].push({ a, b, g: b < 0 ? a : -1, s: [0, 0] }); }
    T.tours[0] = melange(T.tours[0], r);
    for (let c = taille / 4; c >= 1; c /= 2) T.tours.push(Array.from({ length: c }, () => ({ a: -1, b: -1, g: -1, s: [0, 0] })));
    monte(T); return T;
  }
  function monte(T) { T.tours.forEach((t, k) => t.forEach((m, i) => { if (m.g < 0) return; const s = T.tours[k + 1]; if (s) s[i >> 1][i % 2 ? 'b' : 'a'] = m.g; else T.champion = m.g; })); }
  // Le vainqueur garde sa place, le perdant repart au bout de la file. Premier à « but » victoires.
  const roi = (joueurs, manches, but = 3, r = Math.random) => ({ genre: 'roi', joueurs, manches, but, file: melange(joueurs.map((_, i) => i), r), v: joueurs.map(() => 0), suite: 0, n: 0, champion: -1 });
  function prochain(T) {
    if (T.champion >= 0) return null;
    if (T.genre === 'roi') return { a: T.file[0], b: T.file[1], nom: T.suite ? `${T.joueurs[T.file[0]].nom} garde sa place (${T.suite} de suite)` : 'Premier duel' };
    for (let k = 0; k < T.tours.length; k++) for (const m of T.tours[k]) if (m.g < 0 && m.a >= 0 && m.b >= 0) return { a: m.a, b: m.b, m, nom: nomTour(T, k) };
    return null;
  }
  const nomTour = (T, k) => ['Finale', 'Demi-finales', 'Quarts de finale', 'Huitièmes de finale'][T.tours.length - 1 - k] || `Tour ${k + 1}`;
  function resultat(T, gagnant, score = [0, 0]) {              // gagnant : 0 = a, 1 = b
    const p = prochain(T); if (!p) return; const g = gagnant ? p.b : p.a, l = gagnant ? p.a : p.b;
    if (T.genre === 'roi') { T.n++; T.suite = gagnant ? 1 : T.suite + 1; T.v[g]++; T.file = [g, ...T.file.slice(2), l]; if (T.v[g] >= T.but) T.champion = g; return; }
    p.m.g = g; p.m.s = score; monte(T);
  }
  const Soiree = { tournoi, roi, prochain, resultat, nomTour };
  if (typeof module !== 'undefined') module.exports = Soiree; else root.Soiree = Soiree;
})(typeof window !== 'undefined' ? window : globalThis);
