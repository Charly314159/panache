/* Garde de quoi revoir la dernière mise à mort : quelques copies de l'état et toutes les touches. La simulation étant exacte, on la rejoue. */
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./sim.js') : root.Sim, AVANT = 62, APRES = 46;
  class Film {
    constructor() { this.n = 0; this.a = []; this.b = []; this.copies = []; this.morts = []; }
    copie(n, g) { this.copies.push({ n, g }); if (this.copies.length > 12) this.copies.shift(); }   // état avant l'image n
    pas(g, a, b) { if (this.n % 30 === 0) this.copie(this.n, S.clone(g)); this.a[this.n] = a; this.b[this.n] = b; this.n++; }
    mort(n, i) { let c = this.copies[0]; for (const q of this.copies) if (q.n <= n - AVANT - 12) c = q; if (!c) return; this.morts.push({ n, i, c }); if (this.morts.length > 8) this.morts.shift(); }
    // La dernière mort de ce joueur, vérifiée en la rejouant (en ligne, une mort devinée peut avoir été annulée)
    extrait(i) {
      for (let k = this.morts.length - 1; k >= 0; k--) {
        const m = this.morts[k], g = S.clone(m.c.g); let vu = -1, n = m.c.n; if (m.i !== i) continue;
        for (; n < m.n + 16 && vu < 0; n++) S.step(g, this.a[n] | 0, this.b[n] | 0, (t, d) => { if (t === 'kill' && d.i === i && n > m.n - 16) vu = n; });
        if (vu < 0) continue;
        const h = S.clone(m.c.g); for (n = m.c.n; n < vu - AVANT; n++) S.step(h, this.a[n] | 0, this.b[n] | 0);
        return { g: h, n, k: vu, fin: vu + APRES, a: this.a, b: this.b };
      }
      return null;
    }
  }
  if (typeof module !== 'undefined') module.exports = Film; else root.Film = Film;
})(typeof window !== 'undefined' ? window : globalThis);
