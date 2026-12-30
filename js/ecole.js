/* Entraînement : des leçons courtes face à un mannequin. Aucune règle ici, seulement la mise en place et les touches du mannequin. */
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./sim.js') : root.Sim, { L, R, U, D, A, G } = S;
  const cran = (f, z, n) => f.st === z || n % 8 > 1 ? 0 : f.st < z ? U : D;                    // amène la garde à la hauteur voulue
  const rentre = (f, x) => Math.abs(f.x - x) < 14 ? 0 : f.x < x ? R : L;
  const HAUT = [1, 2, 0], NOM = ['basse', 'moyenne', 'haute'];
  // Le mannequin annonce sa garde, attend, frappe, puis revient à sa place
  const frappe = (g, f, n, k) => { const z = HAUT[k % 3], q = n % 120; if (f.s !== 'free') return 0; if (q === 85 && f.st === z && Math.abs(f.x - g.p[0].x) < 210) return A; return q < 20 ? rentre(f, 76) : cran(f, z, q); };
  const LECONS = [
    { nom: 'Trouver l’ouverture', but: 3, x: [-190, 70], dit: k => `Sa garde est ${NOM[HAUT[k % 3]]}. Change la tienne avec haut ou bas, puis attaque à une autre hauteur, sans marcher sur sa lame.`, lui: (g, f, n, k) => cran(f, HAUT[k % 3], n), ok: (n, d) => n === 'kill' && d.i === 1 && d.how === 'lame' },
    { nom: 'Bloquer', but: 3, x: [-76, 76], dit: k => `Il va frapper en garde ${NOM[HAUT[k % 3]]}. Reste sur place et mets ta garde à la même hauteur : le coup s’arrête sur ta lame.`, lui: frappe, bloc: true },
    { nom: 'Tenir la garde', but: 3, x: [-76, 76], dit: () => 'Maintiens le bouton de garde (H, M, 3 du pavé ou gâchette gauche) : il arrête les coups moyens et hauts sans choisir la hauteur. Mais tu ne cours plus, et ton coup part plus lentement.', lui: (g, f, n, k) => frappe(g, f, n, k % 2), tenir: true },
    { nom: 'Percer la garde', but: 3, x: [-190, 80], dit: () => 'Il ne lâche plus sa garde. Elle ne couvre ni les jambes ni le dessus : attaque en garde basse, en glissade, ou en sautant.', lui: (g, f, n) => n < 5 ? 0 : G, ok: (n, d) => n === 'kill' && d.i === 1 && d.how === 'lame' },
    { nom: 'La parade', but: 3, x: [-76, 76], dit: () => 'Lève ta garde au moment où son coup part : son arme est rejetée et il reste ouvert. Riposte aussitôt. Garde-la baissée entre deux essais.', lui: (g, f, n, k) => frappe(g, f, n, k % 2), ok: (n, d) => n === 'parade' && d.i === 0 },
    { nom: 'Tenir la pointe', but: 2, x: [-160, 400], dit: () => 'Il fonce sur toi. Ne bouge plus et garde ta lame tendue vers lui.', lui: (g, f, n) => n < 70 ? 0 : L, ok: (n, d) => n === 'kill' && d.i === 1 && d.how === 'empale', max: 330 },
    { nom: 'Lancer son arme', but: 2, x: [-190, 200], nu: true, dit: () => 'Maintiens haut jusqu’à ce que ton bras se lève, puis attaque.', lui: () => 0, ok: (n, d) => n === 'kill' && d.i === 1 && d.how === 'jet' },
    { nom: 'Le coup spécial', but: 2, x: [-140, 130], sp: true, dit: () => 'Ta jauge est pleine. Appuie sur attaque + saut en même temps, sans trop t’éloigner.', lui: (g, f, n) => cran(f, 1, n), ok: (n, d) => n === 'kill' && d.i === 1 && d.how === 'spec' },
    { nom: 'Entraînement libre', but: 0, x: [-190, 110], sp: true, dit: () => 'Tout est permis, le mannequin change de garde. Pause pour quitter.', lui: (g, f, n) => cran(f, HAUT[(n / 170 | 0) % 3], n) }
  ];
  class Ecole {
    constructor(kat, map) { this.kat = kat; this.map = map; this.l = 0; this.k = 0; this.fin = 0; this.mot = ''; this.g = S.create(kat, map); this.g.phase = 'fight'; this.g.pt = 99; this.place(); }
    get lecon() { return LECONS[this.l]; }
    place(ev) {
      const g = this.g, l = this.lecon, q = g.p.map(p => p.q), p = S.create(this.kat, this.map).p; g.p = p; g.swords = []; g.waves = []; g.rains = []; g.lead = -1; g.lu = null; g.stop = 0; g.ch = 0; this.n = 0; this.att = 0; this.nu = 0; this.mot = '';
      p.forEach((f, i) => { f.x = l.x[i]; f.y = S.floorAt(f.x) || 0; f.q = q[i]; f.prev = 127; if (ev) ev('spawn', { i, x: f.x, y: f.y }); }); if (l.nu) p[1].w = null;
    }
    va(d, ev) { this.l = Math.max(0, Math.min(LECONS.length - 1, this.l + d)); this.k = 0; this.fin = 0; this.place(ev); }
    reussi() { if (this.att && this.gagne) return; this.gagne = true; this.k++; this.mot = 'Bien !'; if (this.lecon.but && this.k >= this.lecon.but) { this.mot = 'Acquis !'; this.fin = 1; } }
    pas(touches, ev) {
      const g = this.g, l = this.lecon, [a, b] = g.p; let clang = false; this.n++; g.ch = 0; g.lead = -1; if (l.sp && a.s === 'free' || !l.but) a.sp = 100;
      if (!this.att) this.gagne = false;
      const lui = b.s === 'dead' || this.fin ? 0 : l.lui(g, b, this.n, this.k); if (l.nu) b.w = null; else if (!b.w && b.s === 'free') b.w = this.kat ? 'katana' : 'sabre';   // désarmé : il reprend une lame aussitôt
      if (!a.w && a.s === 'free' && ++this.nu > 80) { this.nu = 0; a.w = this.kat ? 'katana' : 'sabre'; ev('pick', { i: 0 }); }
      if (l.but) a.cool = b.cool = 2;                              // pas de désarmement pendant les leçons : une épée volerait sans raison
      S.step(g, touches, lui, (n, d) => {
        ev(n, d); if (n === 'clang') clang = true;
        if (l.ok && l.ok(n, d)) this.reussi();
        if (n === 'kill') { if (!this.gagne && l.but) this.mot = d.i === 0 ? 'Raté, on recommence.' : 'Mort, oui, mais pas comme demandé.'; this.att = 1; }
      });
      if ((l.bloc && a.s === 'free' || l.tenir && a.s === 'bloc') && clang && a.blk > 13 && !this.att) { this.reussi(); }
      if (this.att || this.fin) this.att++; else if (l.max && this.n > l.max) this.place(ev);
      if (this.att > 74) { if (this.fin) this.va(1, ev); else this.place(ev); }
      return g;
    }
  }
  Ecole.LECONS = LECONS; if (typeof module !== 'undefined') module.exports = Ecole; else root.Ecole = Ecole;
})(typeof window !== 'undefined' ? window : globalThis);
