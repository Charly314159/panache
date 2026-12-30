/* Tous les sons sont synthétisés : aucun fichier à charger. */
(function () {
  'use strict';
  let ac, out, mus, noise, next = 0, stepN = 0, timer, was = false;
  const Sound = { muted: false };
  Sound.unlock = () => {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = Sound.muted ? 0 : 0.8; out.connect(comp);
    mus = ac.createGain(); mus.gain.value = 0.3; mus.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const vent = ac.createBufferSource(), vf = ac.createBiquadFilter(), vg = ac.createGain(), lfo = ac.createOscillator(), la = ac.createGain(); vent.buffer = noise; vent.loop = true; vf.type = 'bandpass'; vf.frequency.value = 330; vf.Q.value = 1.1; vg.gain.value = 0.05; lfo.frequency.value = 0.11; la.gain.value = 0.035; lfo.connect(la).connect(vg.gain); vent.connect(vf).connect(vg).connect(out); vent.start(); lfo.start();
    next = ac.currentTime + 0.1; timer = setInterval(music, 60);
  };
  Sound.bloque = () => !!ac && ac.state !== 'running';
  Sound.mute = m => { Sound.muted = m; if (out) out.gain.value = m ? 0 : 0.8; };
  function tone(type, f0, f1, len, vol, when = 0, dest = out) {
    if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(dest); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(f, q, len, vol, type = 'bandpass', f1 = f) {
    if (!ac) return; const t = ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5, len + 0.05);
  }
  const S = {
    serie: d => { const n = Math.min(7, d.n || 1), G = [62, 67, 69, 74, 77, 79, 81, 86]; for (let k = 0; k <= n; k++) tone('triangle', hz(G[k]), hz(G[k]), 0.22, 0.2, k * 0.055); if (n > 2) { tone('sine', 98, 40, 0.4, 0.8); tone('square', hz(G[n]), hz(G[n]), 0.4, 0.05, n * 0.055); } },
    parfait: () => { for (const [n, w] of [[86, 0], [93, 0.05], [98, 0.1]]) tone('sine', hz(n), hz(n), 0.7, 0.16, w); },
    pas: d => hiss(170 + Math.random() * 120, 0.9, 0.05, 0.13 + d.v / 4200, 'lowpass', 80), chute: () => { hiss(420, 1.4, 0.12, 0.5, 'lowpass', 120); tone('sine', 120, 60, 0.1, 0.35); },
    impact: () => { tone('sine', 88, 24, 1.1, 1.1); hiss(220, 0.6, 0.7, 0.9, 'lowpass', 50); gong(0.8, 0, out); },
    swing: d => d.e ? hiss(d.w === 'deuxmains' ? 900 : 2600, 2.2, d.w === 'deuxmains' ? 0.2 : 0.09, 0.4, 'bandpass', d.w === 'deuxmains' ? 2600 : 7500) : hiss(d.w === 'deuxmains' ? 500 : 1500, 1.2, d.w === 'deuxmains' ? 0.3 : 0.12, 0.35, 'bandpass', d.w === 'deuxmains' ? 1500 : 4000),
    clang: () => { for (const f of [1870, 2760, 4130, 5480]) tone('triangle', f * (0.97 + Math.random() * 0.06), f * 0.99, 0.35, 0.13); hiss(5000, 1, 0.06, 0.5, 'highpass'); },
    guard: () => hiss(1100, 1.5, 0.12, 0.25, 'bandpass', 2600), parade: () => { tone('triangle', 2300, 2280, 0.5, 0.2); tone('triangle', 3460, 3440, 0.4, 0.14); },
    pique: () => hiss(2400, 2, 0.08, 0.35), slam: () => { tone('sine', 110, 36, 0.3, 0.8); hiss(300, 0.8, 0.2, 0.6, 'lowpass'); },
    vault: () => { hiss(900, 1, 0.3, 0.3, 'bandpass', 2400); tone('sine', 240, 620, 0.2, 0.14); }, bump: () => { tone('sine', 170, 70, 0.14, 0.5); hiss(400, 1, 0.08, 0.4, 'lowpass'); },
    gore: d => { hiss(1000, 1.3, 0.2, 0.8, 'lowpass', 160); hiss(3000, 0.9, 0.06, 0.4); tone('sine', d.w === 'deuxmains' ? 120 : 170, 50, 0.18, 0.6); }, grab: () => hiss(700, 1.2, 0.08, 0.4), climb: () => hiss(500, 0.9, 0.2, 0.25, 'bandpass', 900),
    creak: () => { for (let i = 0; i < 4; i++) tone('sawtooth', 95 + i * 14, 70 + i * 22, 0.2, 0.09, i * 0.17); },
    spec: d => { tone('sine', 70, 280, 0.55, 0.4); tone('triangle', 420, 1700, 0.5, 0.1); hiss(300, 1.5, 0.5, 0.3, 'bandpass', 3000); },
    fumee: () => { hiss(500, 0.7, 0.4, 0.7, 'lowpass', 120); tone('sine', 500, 1400, 0.12, 0.12); }, membre: () => S.gore({ w: 'sabre' }),
    masse: d => { tone('sine', 95, 30, 0.35, 0.7); tone('triangle', 1500, 1480, 0.18, 0.08); hiss(400, 0.8, 0.18, 0.5, 'lowpass', 90); }, estoc: () => { hiss(4200, 1.4, 0.06, 0.5, 'bandpass', 7000); }, rain: () => { for (let i = 0; i < 6; i++) setTimeout(() => hiss(2600, 1, 0.16, 0.25, 'bandpass', 5600), i * 28); }, trait: () => { hiss(3400, 1.2, 0.09, 0.3, 'bandpass', 900); tone('sine', 210, 120, 0.06, 0.25); },
    porte: d => { if (d.fort) { hiss(700, 0.8, 0.22, 0.9, 'lowpass', 180); tone('square', 150, 50, 0.12, 0.35); tone('triangle', 900, 240, 0.08, 0.3); hiss(2600, 1.5, 0.25, 0.25); } else { tone('sawtooth', 210, 330, 0.28, 0.05); hiss(500, 3, 0.25, 0.2, 'bandpass', 900); } }, toc: () => { tone('triangle', 320, 120, 0.07, 0.5); hiss(1500, 1, 0.05, 0.3); },
    lune: () => { hiss(900, 1.2, 0.5, 0.5, 'bandpass', 4200); tone('sine', 300, 900, 0.45, 0.14); },
    dash: () => { hiss(6500, 0.8, 0.28, 0.9, 'highpass', 1500); tone('triangle', 3800, 900, 0.3, 0.2); }, doom: () => tone('sine', 2900, 2880, 0.9, 0.1),
    wave: () => { hiss(180, 0.7, 0.9, 1, 'lowpass', 70); tone('sine', 62, 34, 0.8, 0.9); },
    tink: () => tone('triangle', 3200, 3100, 0.12, 0.1),
    disarm: () => { tone('triangle', 1500, 3800, 0.35, 0.2); S.clang(); },
    kill: d => { if (d.how === 'trou') { tone('sine', 900, 90, 0.7, 0.3); return; } hiss(3200, 0.8, 0.07, 0.6); hiss(950, 1.4, 0.34, 1, 'lowpass', 140); tone('sine', 150, 38, 0.32, 0.9); setTimeout(() => hiss(600, 3, 0.3, 0.5, 'bandpass', 260), 110); },
    bonk: () => { tone('sine', 420, 110, 0.2, 0.6); hiss(700, 1, 0.08, 0.5); },
    jump: () => tone('sine', 260, 520, 0.12, 0.14), land: () => hiss(240, 0.8, 0.09, 0.35, 'lowpass'),
    dive: () => hiss(2600, 1, 0.25, 0.3, 'bandpass', 700), slide: () => hiss(1400, 0.6, 0.3, 0.25, 'bandpass', 400),
    wind: () => hiss(500, 1.5, 0.12, 0.2, 'bandpass', 1100),
    throw: d => { hiss(1000, 2, 0.3, 0.5, 'bandpass', 3600); const T = Sim.THROW[d.w]; if (T && T.spin) for (let i = 1; i < 6; i++) setTimeout(() => hiss(900 + i * 60, 3, 0.06, 0.32 - i * 0.04, 'bandpass', 1900), i * 105 / (T.spin * 2.2)); }, stick: () => { tone('triangle', 700, 380, 0.12, 0.2); },
    pick: () => { tone('triangle', 900, 1500, 0.1, 0.16); }, stance: () => hiss(3500, 3, 0.03, 0.09),
    spawn: () => tone('triangle', 330, 660, 0.14, 0.14), poof: () => hiss(800, 0.5, 0.2, 0.3), caw: () => { tone('sawtooth', 620, 430, 0.13, 0.05); tone('sawtooth', 600, 400, 0.15, 0.05, 0.2); },
    go: () => { tone('sawtooth', 440, 440, 0.12, 0.12); tone('sawtooth', 660, 660, 0.35, 0.14, 0.12); },
    lead: () => { tone('triangle', 520, 520, 0.09, 0.13, 0.15); tone('triangle', 780, 780, 0.18, 0.13, 0.24); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone('sawtooth', f, f, 0.24, 0.13, i * 0.13)),
    draw: () => hiss(420, 4, 0.25, 0.25, 'bandpass', 900), shoot: () => { tone('triangle', 330, 120, 0.16, 0.4); hiss(2600, 1, 0.16, 0.4, 'bandpass', 5200); }, empty: () => tone('triangle', 300, 200, 0.1, 0.12)
  };
  Sound.play = (n, d) => { if (!ac || Sound.muted) return; if (S[n]) S[n](d || {}); };
  Sound.tense = 0; Sound.nuit = 0;
  // Petit clavecin : ré mineur, arpèges et basse
  const CH = [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 61], [43, 50, 58, 62], [50, 57, 62, 65], [45, 52, 61, 64], [50, 57, 62, 69]];
  const PAT = [1, 2, 3, 2, 1, 3, 2, 3], hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const MEL = [74, 0, 77, 76, 74, 0, 69, 0, 72, 0, 76, 74, 72, 0, 67, 0, 70, 0, 74, 72, 70, 69, 67, 65, 69, 0, 73, 0, 76, 0, 73, 0, 70, 0, 74, 0, 79, 77, 76, 74, 77, 0, 74, 0, 69, 0, 0, 0, 76, 74, 73, 71, 73, 0, 76, 0, 74, 0, 0, 0, 0, 0, 0, 0];
  // « Lune d'encre » : air original, gamme ré–mi♭–sol–la–si♭. Huit mesures de 16 pas.
  const GAMME = [62, 63, 67, 69, 70], deg = c => { const d = parseInt(c, 36); return GAMME[d % 5] + 12 * Math.floor(d / 5); }, air = t => [...t.replace(/ /g, '')].map(c => c === '.' ? 0 : deg(c));
  const AIRS = {
    a: air('0..3..4.3...2... 1..2..3.2.1.0... 0..3..5.6.5.4... 3.4.3.2.1...0... 5..6..5.4.3...4. 3..2..1.2.3..... 0.2.3.4.5.4.3.2. 1...2...0.......'),
    b: air('5.5.6.5.3.5.3.2. 3.3.5.3.2...0... 5.5.6.8.6.5.3.5. 6...5...3....... 8.8.9.8.6.8.6.5. 6.6.8.6.5...3... 2.3.5.3.2.3.0.2. 0.......0.......'),
    c: air('a.......8....... 9...8...6....... 5.....6.8....... 6............... a...b...a...8... 6.......5....... 3...5...6...5... 5...............'),
    d: air('0.3.5.8.5.3.0.3. 1.3.6.8.6.3.1.3. 2.5.7.a.7.5.2.5. 3.5.8.a.8.5.3.5. 0.3.5.8.a.8.5.3. 1.3.6.8.b.8.6.3. 8.7.6.5.4.3.2.1. 0...3...5.......'),
    v: air('0............... ................ 3............... ........2.1..... 0............... ................ 4............... 3.3.3.3.5.5.6.6.')
  };
  const BASSES = { a: [38, 39, 38, 43, 46, 43, 38, 38], b: [38, 43, 38, 46, 45, 43, 39, 38], c: [46, 43, 45, 38, 46, 43, 39, 38], d: [38, 39, 43, 45, 38, 39, 43, 38], v: [38, 38, 45, 45, 38, 38, 46, 45] };
  // [air, tambours, flûte] : environ deux minutes et demie avant de revenir au début
  const FORME = [['a', 0, 0], ['a', 1, 1], ['b', 2, 0], ['v', 4, 0], ['c', 1, 2], ['d', 2, 0], ['b', 3, 1], ['c', 0, 2]];
  const TAIKO = ['................', 'O.....o.....o...', 'O..o..O...o.o.o.', 'O.oo..O.o.oo..o.', 'O.o.O.ooO..oO.oo'], ROULE = 'O...o.o.o.ooOOOO';
  const FLUTE = { 0: [81, 10], 12: [79, 4], 16: [75, 12], 32: [81, 6], 38: [82, 6], 44: [81, 4], 48: [79, 8], 56: [74, 8], 64: [86, 8], 72: [82, 8], 80: [81, 6], 86: [79, 10], 96: [75, 6], 102: [79, 6], 108: [81, 4], 112: [79, 6], 118: [74, 10] };
  const CH2 = [[43, 50, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [41, 53, 57, 60], [45, 52, 61, 64], [50, 57, 62, 65]], PAT2 = [1, 3, 2, 3, 1, 2, 3, 2], PAT3 = [3, 2, 1, 2, 3, 1, 2, 1];
  const MEL2 = [70, 0, 0, 74, 79, 0, 77, 0, 76, 0, 73, 0, 69, 0, 0, 0, 77, 0, 76, 74, 0, 0, 69, 0, 70, 72, 74, 0, 77, 0, 0, 0, 76, 0, 0, 72, 79, 0, 76, 0, 77, 0, 72, 0, 69, 0, 0, 0, 73, 0, 76, 0, 79, 76, 73, 76, 74, 0, 0, 0, 0, 0, 0, 0];
  const cordes = {};
  function pinceK(n, vol, when) {                                // corde pincée : bruit bref qui résonne dans une boucle filtrée
    if (!cordes[n]) { const r = ac.sampleRate, N = Math.round(r / hz(n)), b = ac.createBuffer(1, r * 1.7 | 0, r), d = b.getChannelData(0); let s = n * 7919 + 1;
      for (let i = 0; i < N; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } for (let i = N; i < d.length; i++) d[i] = 0.4975 * (d[i - N] + d[i - N + 1]); for (let i = 1; i <= 2000; i++) d[d.length - i] *= i / 2000; cordes[n] = b; }
    const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = cordes[n]; q.playbackRate.value = hz(n) * (Math.round(ac.sampleRate / hz(n)) + 0.5) / ac.sampleRate; g.gain.value = vol; q.connect(g).connect(mus); q.start(ac.currentTime + when);
  }
  function souffle(n, len, vol, when) {                           // souffle : attaque lente, vibrato qui s'installe
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), a = ac.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(hz(n) * 0.975, t); o.frequency.linearRampToValueAtTime(hz(n), t + 0.09); v.frequency.value = 5.2; a.gain.setValueAtTime(0, t + 0.15); a.gain.linearRampToValueAtTime(hz(n) * 0.011, t + 0.5); v.connect(a).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + Math.max(0.09, len - 0.14)); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(mus); o.start(t); v.start(t); o.stop(t + len + 0.02); v.stop(t + len + 0.02);
  }
  // Sous la lune, chaque arène entre dans l'air à un autre endroit, et dans une autre tonalité
  const DEPART = { domaine: 0, horloge: 5, forge: 3, port: 7, dojo: 2, arene: 6, hiver: 1, bal: 4 }, TON = { hiver: -2, bal: 1, horloge: 2, forge: -3, port: -1, dojo: 0, arene: 3 };
  function lune(n, w, dt) {
    const tr = TON[ici] || 0, corde = (a, v, q) => pinceK(a + tr, v, q), flute = (a, l, v, q) => souffle(a + tr, l, v, q);
    const i = n % 128, k = n % 16, bar = i >> 4, [nom, tam, fl] = FORME[(n >> 7) % 8], A = AIRS[nom], hot = Sound.tense > 0.45, R = Math.random();
    let m = A[i];
    if (m && fl !== 2) { if (R < 0.08 && k) m = 0; else if (R < 0.17) m += 12; else if (R < 0.24) corde(m + (GAMME.includes(m % 12 + 62 - 2) ? 1 : 2) - 12, 0.3, w - 0.05 > 0 ? w - 0.05 : w); }
    if (m) { corde(m, fl === 2 ? 0.35 : 0.72, w); if (k === 0) corde(m - 12, 0.42, w + 0.03); } else if (hot && i % 2 === 0) corde(k % 4 ? 69 : 62, 0.24, w);
    if (k === 0) corde(BASSES[nom][bar], 0.95, w); if (k === 10 && tam) corde(BASSES[nom][bar] + 12, 0.5, w);
    if (fl === 1 && FLUTE[i]) flute(FLUTE[i][0], FLUTE[i][1] * dt, 0.2, w);
    if (fl === 2 && A[i]) { let q = 1; while (q < 12 && !A[(i + q) % 128]) q++; flute(A[i] + (n >> 10 & 1 ? 0 : 12), q * dt, 0.2, w); }
    const P = bar === 7 && tam ? ROULE : TAIKO[hot ? Math.max(3, tam) : tam], c = P[k], taiko = v => { tone('sine', 128, 46, 0.42, v, w, mus); tone('triangle', 210, 70, 0.09, v * 0.4, w, mus); };
    if (c === 'O') taiko(1.45); else if (c === 'o') taiko(0.8); if (k === 4 || tam > 1 && k === 12 || i % 32 === 30) tone('square', 900, 620, 0.035, 0.2, w, mus);
    if (i === 0) gong(0.5, w, mus);
  }
  function gong(v, w, dest) { for (const [r, l, a] of [[1, 4, 0.5], [2.02, 3, 0.3], [2.74, 2.2, 0.22], [3.76, 1.6, 0.14], [5.4, 0.9, 0.1]]) tone('sine', 98 * r, 97 * r, l, v * a, w, dest); }
  // Airs propres aux arènes. Notes en demi-tons au-dessus de la tonique (base 36), '.' : silence. Une mesure = « pas » doubles croches.
  const lit = t => [...t.replace(/ /g, '')].map(c => c === '.' ? -1 : parseInt(c, 36));
  const pince = (n, v, l, w) => { v *= 1.45; tone('sawtooth', hz(n), hz(n), l, v * 0.5, w, mus); tone('square', hz(n + 12), hz(n + 12), l * 0.6, v * 0.18, w, mus); };
  const boite = (n, v, l, w) => { v *= 1.6; tone('sine', hz(n + 12), hz(n + 12), l * 2.4, v * 0.8, w, mus); tone('sine', hz(n + 31), hz(n + 31), l * 0.5, v * 0.22, w, mus); };
  const cuivre = (n, v, l, w) => { v *= 2.1; for (const [d, a] of [[0, 0.32], [0.07, 0.26], [12, 0.08]]) tone('sawtooth', hz(n - 12 + d), hz(n - 12 + d), l * 1.5, v * a, w, mus); };
  const anche = (n, v, l, w) => { v *= 1.7; tone('square', hz(n), hz(n), l * 1.25, v * 0.22, w, mus); tone('sawtooth', hz(n) * 1.004, hz(n) * 1.004, l * 1.25, v * 0.26, w, mus); };
  const peau = (v, w) => { tone('sine', 104, 42, 0.32, v, w, mus); tone('triangle', 190, 70, 0.07, v * 0.35, w, mus); };
  const metal = (v, w) => { tone('triangle', 1320, 1310, 0.24, v, w, mus); tone('square', 2210, 2190, 0.09, v * 0.3, w, mus); };
  const AIR = {
    // Valse mécanique : tic-tac, boîte à musique
    horloge: { ton: 57, pas: 12, dt: 0.108, voix: boite, basse: [0, 8, 5, 7, 0, 3, 7, 0], acc: [[0, 3, 7], [0, 3, 8], [0, 5, 8], [2, 7, b11()], [0, 3, 7], [3, 7, 10], [2, 7, b11()], [0, 3, 7]],
      a: lit('7...8.7...3. 0...3.8..... 5...7.8...5. 7.....b..... c...b.c...7. 3...5.7...a. b...8.7...5. 3...2.0.....'), b: lit('f...e.f...c. 8...c.f..... d...c.a...8. 7...b.e..... c.f.c.7.c.7. 3.7.a.f.a.7. e...b.7...8. 7.5.3.0.....'),
      c: lit('0.7.c.7.0... 0.8.c.8.0... 5.8.c.8.5... 2.7.b.7.2... 0.7.c.f.c.7. 3.a.f.a.3... b.e.h.e.b.7. c...........'),
      rythme(k, w, F) { if (k % 2 === 0) tone('square', k % 4 ? 2300 : 1750, 1700, 0.022, 0.07, w, mus); if (F && k === 0) peau(1.1, w); if (F > 1 && (k === 4 || k === 8)) peau(0.45, w); } },
    // Forge : marteau sur l'enclume, basse têtue
    forge: { ton: 50, pas: 16, dt: 0.128, voix: cuivre, basse: [0, 0, 8, 7, 0, 0, 10, 8], acc: [[0, 7, 12], [0, 7, 12], [0, 3, 8], [2, 7, 10], [0, 7, 12], [0, 3, 7], [2, 5, 10], [0, 3, 8]],
      a: lit('0..0..3...0...7. 5..3..5...3..... 8..8..7...3...5. 7............... 0..0..3...0...7. a..8..7...5..... 5..7..a...8...7. 8.......7.......'), b: lit('c..c..f...c..... a..8..7...3..... 8..a..c...8...3. 7.....a...e..... c..f..c...7...3. 0..3..7...c..... a..8..5...2..... 3...2...0.......'),
      c: lit('0.......0....... ............3... 8.......7....... ................ 0.......c....... ............7... a.......8....... 7...............'),
      rythme(k, w, F) { if (k === 4 || k === 12) metal(F ? 0.2 : 0.1, w); if (F > 1 && (k === 7 || k === 15)) metal(0.09, w); if (F && (k === 0 || k === 6 || k === 10)) peau(k ? 0.8 : 1.4, w); if (F > 1 && k % 2) tone('square', 170, 90, 0.03, 0.1, w, mus); } },
    // Port : gigue de marins à trois temps ternaires
    port: { ton: 55, pas: 12, dt: 0.112, voix: anche, basse: [0, 0, 10, 0, 3, 10, 7, 0], acc: [[0, 3, 7], [0, 3, 7], [2, 5, 10], [0, 3, 7], [3, 7, 10], [2, 5, 10], [2, 7, 10], [0, 3, 7]],
      a: lit('7.7.c...a.7. 3.5.7...3.0. 5.5.a...9.5. 2.3.5....... 7.7.c...e.f. e.c.a...7.5. 7.a.7.5.3.2. 0.....0.....'), b: lit('f...f.e.c.e. f.e.c.7..... a...a.9.7.9. a.9.7.5..... f...h.f.e.c. e.c.a.a...5. 7.c.a.7.5.2. 3.2.0.0.....'),
      c: lit('0.3.7.3.0.7. 0.3.7.c.7.3. a.5.2.5.a.5. 0.3.7.3.0... 3.7.a.f.a.7. 2.5.a.e.a.5. 7.a.e.a.7.2. 0...7...c...'),
      rythme(k, w, F) { if (k === 0 || k === 6) peau(F ? 1.15 : 0.6, w); if (F && (k === 4 || k === 10)) tone('square', 700, 420, 0.03, 0.16, w, mus); if (F > 1 && k % 2 === 0) tone('triangle', 5200, 4800, 0.02, 0.09, w, mus); } },
    // Fosse : tambours de foule, appels et réponses
    arene: { ton: 52, pas: 16, dt: 0.122, voix: cuivre, basse: [0, 1, 0, 10, 0, 1, 5, 7], acc: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [2, 5, 10], [0, 4, 7], [1, 5, 8], [0, 5, 8], [2, 7, 11]],
      a: lit('0...4...7...8.7. 5.4.1........... 7...8...a...8.7. 5...2........... 0...4...7...c... d.c.a.8......... 8.7.5.8.7.5.4.5. 7.......b.......'), b: lit('c.c.....c.d.c.a. 8.......d....... c.c.....g.f.d.c. a.......5....... c...g...j...g... h.g.d.8......... c.a.8.7.5.8.7.5. 4...1...0.......'),
      c: lit('................ 8...7...5...4... ................ a...8...7...5... ................ d...c...a...8... 5.5.5...8.8.8... b.b.b.b.........'),
      rythme(k, w, F) { const p = F ? 'O..oO.o.O..oO.oo' : 'O.......O.o.....'; if (p[k] === 'O') peau(1.35, w); else if (p[k] === 'o') peau(0.6, w); if (F > 1 && k % 8 === 4) for (const f of [380, 470, 610]) tone('square', f, f * 0.8, 0.05, 0.07, w, mus); } }
  };
  // Le col reprend la boîte à musique, lente et grave ; le bal, une valse vive à l'anche
  AIR.hiver = { ...AIR.horloge, ton: 53, dt: 0.142, basse: [0, 3, 5, 7, 0, 8, 7, 0], acc: [[0, 3, 7], [3, 7, 10], [0, 5, 8], [2, 7, 11], [0, 3, 7], [0, 3, 8], [2, 7, 11], [0, 3, 7]], a: AIR.horloge.c, b: AIR.horloge.a, c: AIR.port.c, rythme(k, w, F) { if (k === 0 && F) peau(1, w); if (F > 1 && k === 6) peau(0.5, w); if (k % 4 === 2) tone('triangle', 4100, 4080, 0.05, 0.05, w, mus); } };
  AIR.bal = { ...AIR.horloge, ton: 60, dt: 0.094, voix: anche, a: AIR.horloge.b, b: AIR.horloge.a, rythme(k, w, F) { if (k === 0) peau(F ? 1.1 : 0.5, w); if (k === 4 || k === 8) tone('square', 900, 600, 0.025, F ? 0.13 : 0.06, w, mus); } };
  function b11() { return 11; }
  // [air, force du rythme, voix doublée, accompagnement] : chaque passage change d'habit, puis l'ordre lui-même se décale
  const PLAN = [['a', 0, 0, 1], ['a', 1, 0, 1], ['b', 1, 1, 1], ['c', 2, 0, 0], ['a', 2, 1, 2], ['c', 0, 0, 1], ['b', 2, 1, 2], ['', 2, 0, 2], ['b', 0, 0, 1], ['a', 2, 1, 1]];
  function arene(A, n, w) {
    const long = A.pas * 8, tour = Math.floor(n / long), i = n % long, k = i % A.pas, bar = Math.floor(i / A.pas), [nom, f0, dbl, acc] = PLAN[tour % PLAN.length], tr = [0, 0, 2, -2][Math.floor(tour / PLAN.length) % 4], T = A.ton + tr, hot = Sound.tense > 0.45, F = hot ? Math.max(1, f0) + (Sound.tense > 0.8 ? 1 : 0) : f0, m = nom ? A[nom][i] : -1, C = A.acc[bar], tern = A.pas === 12, L = A.dt * 2.2;
    if (m >= 0) { const r = Math.random(), o = r < 0.06 && k ? 12 : 0; A.voix(T + 12 + m + o, 0.42, L, w); if (dbl) pince(T + m, 0.16, L, w); if (r > 0.93) A.voix(T + 12 + m + (r > 0.965 ? 3 : 5), 0.12, L, w + A.dt); }
    if (k === 0) pince(T - 12 + A.basse[bar], 0.42, 0.5, w); if (k === (tern ? 6 : 8) && F) pince(T - 12 + A.basse[bar] + 7, 0.24, 0.3, w);
    if (acc === 1 && (tern ? k === 4 || k === 8 : k % 4 === 2)) for (const q of C) tone('triangle', hz(T + q), hz(T + q), 0.16, 0.11, w, mus);
    if (acc === 2 && (tern ? k % 2 === 0 : k % 2 === 0)) tone('triangle', hz(T + 12 + C[(k >> 1) % 3]), hz(T + 12 + C[(k >> 1) % 3]), 0.18, 0.2, w, mus);
    A.rythme(k, w, F); if (bar === 7 && F && i > long - 6) peau(0.7, w);
  }
  Sound.lieu = ''; let ici = '';
  function music() {
    if (!ac || document.hidden) { if (ac) next = Math.max(next, ac.currentTime + 0.1); return; }
    if (Sound.nuit > 0.2 && Math.random() < 0.05) for (let q = 0; q < 4; q++) tone('sine', 4300, 4250, 0.035, 0.022 * Sound.nuit, q * 0.055);   // grillons
    if (Sound.lieu !== ici) { ici = Sound.lieu; stepN = 0; }
    const lun = window.World && (World.theme === 'lune' || ici === 'dojo'), A = !lun && AIR[ici], dt = A ? A.dt * (1 - Sound.tense * 0.15) : lun ? 0.15 - Sound.tense * 0.024 : 0.158 - Sound.tense * 0.026;
    if (lun !== was) { was = lun; stepN = 0; }
    while (next < ac.currentTime + 0.18) {
      const part = (stepN >> 6) % 8, alt = part === 2 || part === 3 || part === 6, w = Math.max(0, next - ac.currentTime), k = stepN % 8;
      if (A) { arene(A, stepN, w); next += dt; stepN++; continue; }
      if (lun) { lune(stepN + 128 * DEPART[ici] || stepN, w, dt); next += dt; stepN++; continue; }
      const c = (alt ? CH2 : CH)[(stepN >> 3) % 8], nu = part === 4, pat = [PAT, PAT, PAT2, PAT2, PAT, PAT3, PAT2, PAT3][part];
      const pl = (n, v, l) => { tone('sawtooth', hz(n), hz(n), l, v * 0.5, w, mus); tone('square', hz(n + 12), hz(n + 12), l * 0.6, v * 0.18, w, mus); };
      if (!nu || k % 2 === 0) pl(c[pat[k]] + (Math.random() < 0.07 ? 12 : 0), 0.16, 0.22); if (k % 4 === 0) pl(c[0] - 12, 0.3, 0.5);
      const fill = (stepN & 63) > 59; if (fill || (nu ? k === 0 : part % 2 ? k === 0 || k === 3 || k === 6 : k === 0 || k === 4 || k === 7)) tone('sine', 92, 40, 0.3, 1.5, w, mus);   // tambours
      const m = [0, MEL, MEL2, MEL, 0, MEL, MEL2, MEL2][part], q = m && m[stepN % 64]; if (q) pl(q + (part === 7 ? -12 : 0), 0.3, 0.34);
      next += dt; stepN++;
    }
  }
  window.Sound = Sound;
})();
