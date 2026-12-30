/* Rollback : on joue tout de suite en devinant l'entrée distante (= la dernière connue),
   puis on revient en arrière et on rejoue si la devinette était fausse. */
(function (root) {
  'use strict';
  const S = typeof module !== 'undefined' ? require('./sim.js') : root.Sim;
  const DELAY = 2, MAX_BACK = 12;
  class Rollback {
    constructor(me, send, ev, kat, map, v) {
      this.me = me; this.send = send; this.ev = ev || (() => {});
      this.g = S.create(kat, map, v); this.f = 0;                 // f : prochaine image à simuler
      this.mine = []; this.theirs = []; this.used = [];
      for (let i = 0; i < DELAY; i++) this.mine[i] = this.theirs[i] = 0;
      this.got = DELAY - 1;                            // dernière entrée distante reçue sans trou
      this.saves = []; this.dirty = -1; this.fired = new Map();
      this.remoteF = 0; this.skip = 0; this.sums = {}; this.checked = 0; this.desync = false; this.rolls = 0; this.stalled = 0;
    }
    receive(m) {
      m.i.forEach((v, k) => { const n = m.s + k; if (this.theirs[n] === undefined) { this.theirs[n] = v; if (n < this.f && this.used[n] !== v && (this.dirty < 0 || n < this.dirty)) this.dirty = n; } });
      while (this.theirs[this.got + 1] !== undefined) this.got++;
      if (m.f > this.remoteF) this.remoteF = m.f;
      if (m.c) this.sums[m.c[0]] = m.c[1];
    }
    run(n) {
      this.en = n;
      this.saves[n % 32] = { n, g: S.clone(this.g) };
      const t = this.theirs[n] !== undefined ? this.theirs[n] : this.theirs[this.got] & ~(S.A | S.J) | (this.theirs[this.got] & S.J);
      this.used[n] = t;
      const a = this.me ? t : this.mine[n], b = this.me ? this.mine[n] : t;
      S.step(this.g, a, b, (type, d) => {              // un même événement n'est joué qu'une fois
        const k = type + (d.i === undefined ? '' : d.i), last = this.fired.get(k);
        if (last !== undefined && Math.abs(last - n) <= (this.replay ? MAX_BACK : 0)) return;
        this.fired.set(k, n); this.ev(type, d);
      });
    }
    fix() {
      if (this.dirty < 0) return;
      const from = this.dirty; this.dirty = -1; this.rolls++;
      const s = this.saves[from % 32];
      if (!s || s.n !== from) { this.desync = true; return; }
      this.g = S.clone(s.g); this.replay = true;
      for (let n = from; n < this.f; n++) this.run(n);
      this.replay = false;
    }
    tick(input) {                                      // appelé 60 fois par seconde
      this.fix();
      // Si on est en avance sur l'autre, on patiente une image de temps en temps
      const ahead = this.f - this.remoteF;
      if (this.f - this.got > MAX_BACK) { this.stalled++; this.push(); return false; }
      if (ahead > 4 && ++this.skip >= 8) { this.skip = 0; this.push(); return false; }
      this.stalled = 0;
      this.mine[this.f + DELAY] = input;
      this.run(this.f); this.f++;
      this.push(); this.verify();
      return true;
    }
    push() {
      const s = Math.max(0, this.f + DELAY - 14), m = { f: this.f, s, i: this.mine.slice(s) };
      if (this.last) m.c = this.last;
      this.send(m);
    }
    verify() {                                         // somme de contrôle des états confirmés
      const n = Math.floor(Math.min(this.got, this.f - 1) / 60) * 60;
      if (n > this.checked) {
        const s = this.saves[n % 32];
        this.checked = n;
        if (s && s.n === n) { if (this.film) this.film.copie(n, s.g); this.last = [n, S.checksum(s.g)]; this.local = this.local || {}; this.local[n] = this.last[1]; }
      }
      for (const k in this.sums) if (this.local && this.local[k] !== undefined) { if (this.local[k] !== this.sums[k]) this.desync = true; delete this.sums[k]; delete this.local[k]; }
    }
  }
  if (typeof module !== 'undefined') module.exports = Rollback; else root.Rollback = Rollback;
})(typeof window !== 'undefined' ? window : globalThis);
