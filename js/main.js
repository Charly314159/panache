/* Boucle principale, modes de jeu et menus. */
(function () {
  'use strict';
  const $ = i => document.getElementById(i), R = new Renderer($('cv')), STEP = 1000 / 60, esc = 'textContent';
  const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem('panache-' + k)); return v === null ? d : v; } catch (e) { return d; } };
  const ecrire = (k, v) => { try { localStorage.setItem('panache-' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } };
  let mode = 'demo', g, ai = [], rb = null, me = 0, epoch = 0, ready = [false, false], paused = false, acc = 0, last = performance.now(), level = 'normal', shown = '', queue = [], ralenti = 0;
  const boxed = window.top !== window;                        // page intégrée : WebRTC y est bloqué
  const show = id => { shown = id; document.body.classList.remove('souris'); for (const s of document.querySelectorAll('.panel')) s.hidden = s.id !== id; Input.playing = !id; document.body.classList.toggle('play', !id); const b = id && $(id).querySelector('[data-focus],button:not([disabled]),input'); if (b) b.focus({ preventScroll: true }); if (id) $(id).scrollTop = 0; veille(); };

  // Réglages choisis par le joueur, gardés d'une fois sur l'autre
  const reg = Object.assign({ carte: -1, manches: 1, genre: 'tableau', perso: {}, variante: 0 }, lire('reglages', {}));
  if (!Number.isInteger(reg.carte) || reg.carte >= Sim.ARENES.length) reg.carte = -1; if (![1, 3, 5].includes(reg.manches)) reg.manches = 1; if (!Sim.VARIANTES[reg.variante]) reg.variante = 0;
  let film = null, F = null, ecole = null;                      // film : de quoi rejouer ; F : ralenti en cours ; ecole : entraînement
  for (const th of ['classique', 'lune']) { const c = reg.perso && reg.perso[th]; if (Array.isArray(c) && c.length === 2 && c.every(id => Persos.connu(id, th))) Persos.choix[th] = c.slice(); }
  let garde0 = ''; const garde = () => { reg.perso = Persos.choix; const v = JSON.stringify(reg); if (garde0 && v !== garde0) ecrire('reglages', reg); garde0 = v; };   // n'écrit que ce qui change
  let derniere = -1; const tire = () => { if (reg.carte >= 0) return reg.carte; let n; do n = Math.random() * Sim.ARENES.length | 0; while (n === derniere); return derniere = n; };

  // Statistiques de la partie en cours et séries de manches
  const zero = () => [0, 1].map(() => ({ parades: 0, parfaites: 0, desarmes: 0, jets: 0, acheves: 0, dos: 0, speciaux: 0, pieges: 0, chutes: 0 }));
  let st = zero(), temps = 0, V = [0, 0], total = [0, 0], S = null, T = null, duel = null;   // S : ascension ; T : tournoi
  function note(n, d) {
    if (n === 'parade') { st[d.i].parades++; if (d.p) st[d.i].parfaites++; } else if (n === 'disarm' && d.i !== undefined) st[1 - d.i].desarmes++;
    else if (n === 'kill') { const a = st[1 - d.i], v = st[d.i]; if (d.how === 'piege') v.pieges++; else if (d.how === 'trou') v.chutes++; else if (d.how === 'jet') a.jets++; else if (d.how === 'finish') a.acheves++; else if (d.how === 'spec') a.speciaux++; if (d.dos) a.dos++; }
  }
  const TITRES = [['chutes', 2.6, 'Pierre qui coule'], ['pieges', 2.4, 'Chair à piège'], ['parfaites', 2.6, 'Métronome'], ['parades', 1.1, 'Le Mur'], ['desarmes', 1.6, 'Pickpocket'], ['jets', 2, 'Lanceur fou'], ['acheves', 1.3, 'Boucher'], ['dos', 2, 'Traître'], ['speciaux', 1.6, 'Grand spectacle']];
  const titre = (i, pris) => TITRES.map(([k, c, t]) => [st[i][k] >= 2 ? st[i][k] * c - st[1 - i][k] * c * 0.5 : 0, t]).filter(x => x[0] > 1 && x[1] !== pris).sort((a, b) => b[0] - a[0]).map(x => x[1])[0] || (g.winner === i ? 'Fine lame' : 'Mauvais perdant');

  const ev = (n, d) => {
    R.event(n, d, rb ? rb.g : g); if (mode === 'demo') return; note(n, d); if (n === 'kill' && film) film.mort(rb ? rb.en : film.n - 1, d.i); if (n !== 'win') Sound.play(n, d);
    if (n === 'kill') { Input.rumble(d.i, 220, 1, mode !== 'duo'); if (mode !== 'net' && d.how !== 'trou' && (d.how === 'spec' || R.serie[1 - d.i] >= 4 || Math.abs(d.x) > Sim.GOAL * 0.72)) ralenti = 0.5; }
    if (n === 'parade' && d.p && mode !== 'net') ralenti = Math.max(ralenti, 0.16);
    if (n === 'clang' && mode === 'duo') { Input.rumble(0, 60, 0.4); Input.rumble(1, 60, 0.4); }
  };
  const noms = i => (R.names && R.names[i]) || Art.SKIN[i].nom;
  function habille(a, b) { Persos.pose(a, b); R.reset(); if (g && (mode === 'demo' || !g.frame)) for (const i of [0, 1]) g.p[i].q = Art.SKIN[i].vif ? 1 : 0; }
  function start(m, panneau) {
    coupe(); ecole = null; $('lecon').hidden = $('lecon2').hidden = true;
    if ((World.theme || '') !== pref) theme(pref, true);       // après une partie en ligne, on retrouve son propre thème
    const c = Persos.choix[World.theme || 'classique'];
    mode = m; g = Sim.create(World.theme === 'lune', m === 'solo' && S ? S.carte : tire(), m === 'solo' && !S || m === 'duo' ? reg.variante : 0); film = m === 'demo' ? null : new Film(); rb = null; old = null; R.demo = m === 'demo'; paused = false; acc = 0; ralenti = 0; st = zero(); temps = 0;
    if (m === 'solo' && S) habille(c[0], S.rival); else if (m === 'duo' && duel) habille(perso(T.joueurs[duel.a]), perso(T.joueurs[duel.b])); else habille(c[0], c[1]);
    R.names = m === 'solo' ? [Art.SKIN[0].nom, S ? Art.SKIN[1].nom : 'Ordinateur'] : m === 'duo' && duel ? [T.joueurs[duel.a].nom, T.joueurs[duel.b].nom] : null;
    const but = m === 'duo' ? Math.ceil((duel ? T.manches : reg.manches) / 2) : 1; R.manches = but > 1 ? { but, v: V } : null;
    ai = m === 'demo' ? [new AI(0, 'normal'), new AI(1, 'normal')] : m === 'solo' ? [null, new AI(1, S ? S.niveau : level)] : [];
    if (m === 'demo') { g.phase = 'fight'; g.pt = 99; show(panneau || 'menu'); } else { show(''); lieu(); }
  }
  // Entraînement : le mannequin porte le deuxième personnage choisi
  function apprend() {
    start('demo'); const c = Persos.choix[World.theme || 'classique']; ecole = new Ecole(World.theme === 'lune', Math.max(0, Sim.ARENES.findIndex(a => a.id === 'dojo'))); g = ecole.g; g.frame = 0; mode = 'ecole'; film = null; R.demo = false; old = null; habille(c[0], c[1]);
    R.names = ['Toi', 'Mannequin']; R.manches = null; $('lecon2').hidden = false; $('lieu').hidden = true; show(''); tableauNoir();
  }
  function tableauNoir() {
    const l = ecole.lecon, E = $('lecon'), k = Math.min(ecole.k, l.but), T = [`${ecole.l + 1}. ${l.nom}`, ecole.mot || l.dit(ecole.k), l.but ? '● '.repeat(k) + '○ '.repeat(l.but - k) : '']; E.hidden = false;
    ['b', 'p', 'span'].forEach((q, i) => { const e = E.querySelector(q); if (e[esc] !== T[i]) e[esc] = T[i]; });
  }

  // Dernière mise à mort revue au ralenti, de près. Le rendu de la partie est mis de côté puis remis exactement.
  function projette() {
    const x = film && film.extrait(1 - g.winner); film = null; if (!x) return false;
    const garde = { ...R }; for (const k of ['cv', 'c', 'q', 'k', 'n', 'sd', 'sj', 'mal', 'bon', 'doux', 'essais', 'oublis']) delete garde[k];
    F = { ...x, debut: performance.now(), garde, fauche: World.fauche, acc: 0, old: null, t: 0, z: 0, fx: null, mot: '' }; R.reset(); R.demo = true; $('film').querySelector('b')[esc] = ''; $('film').hidden = false; show(''); return true;
  }
  function coupe() { if (!F) return; Object.assign(R, F.garde); World.fauche = F.fauche; F = null; $('film').hidden = true; $('scene').style.transform = ''; }
  const passe = () => { if (F && F.t > 0.6) { coupe(); over(); } };
  function defile(dt) {
    if (performance.now() - F.debut > 9000) { coupe(); over(); return; }   // ordinateur lent : ne pas faire attendre
    F.t += dt / 1000; const d = F.n - F.k, v = d < -24 ? 0.6 : d < 16 ? 0.24 : 0.55; F.acc += dt * v;
    while (F.acc >= STEP) {
      F.acc -= STEP; F.old = snap(F.g); Sim.step(F.g, F.a[F.n] | 0, F.b[F.n] | 0, (n, e) => { if (n === 'win') return; R.event(n, e, F.g); if (n !== 'spawn') Sound.play(n, e); if (n === 'kill' && e.i === 1 - g.winner) { const m = R.txt[R.txt.length - 1]; $('film').querySelector('b')[esc] = m ? m.s : ''; } });
      if (++F.n > F.fin) { coupe(); over(); return; }
    }
    R.txt = []; const q = vue(F.g, F.old, F.acc / STEP); R.draw(q, dt * v / 1000);
    const [a, b] = q.p, y = Math.min(a.y, b.y) > 400 ? 0 : Math.max(-200, (a.y + b.y) / 2), X = (640 + Math.max(-420, Math.min(420, (a.x + b.x) / 2 - q.cam))) / 1280, Y = (500 + y) / 720, e = Math.min(1, dt / 160);
    if (F.fx === null) { F.fx = X; F.fy = Y; } F.fx += (X - F.fx) * e; F.fy += (Y - F.fy) * e; F.z += (Math.min(1, F.t / 1.1) - F.z) * e; const s = 1 + 0.75 * F.z, bord = (c, w) => Math.max(1 - s, Math.min(0, w - c * s)) * 100;
    $('scene').style.transformOrigin = '0 0'; $('scene').style.transform = `translate(${bord(F.fx, 0.5)}%,${bord(F.fy, 0.58)}%) scale(${s})`;
  }
  addEventListener('keydown', e => { if (F && !e.repeat && /^(Enter|Escape|Space|Key[FGKL]|Numpad[12])$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); passe(); } }, true);
  addEventListener('pointerdown', () => passe());

  // Qualité de la connexion, en bas à gauche pendant une partie en ligne
  setInterval(() => { const E = $('liaison'), q = mode === 'net' && !F && Net.qualite(); E.hidden = !q; if (!q) return; E.className = q.pire > 450 || q.ms > 220 ? 'faible' : q.pire > 200 || q.ms > 110 ? 'moyen' : ''; E[esc] = `${window.PANACHE_LAN ? 'Réseau local' : q.relais ? 'Relais' : 'Directe'}, ${Math.round(q.ms)} ms` + (E.className === 'faible' ? ' : liaison instable' : ''); }, 1000);

  const lieu = () => { const e = $('lieu'); e[esc] = Sim.ARENES[g.map].nom; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };

  // En ligne, l'hôte fixe le thème (donc les armes) et l'arène ; l'invité suit le temps de la partie
  let lui = null;
  const moi = () => ({ classique: Persos.choix.classique[0], lune: Persos.choix.lune[0] });
  const go = () => { const m = { t: 'go', th: World.theme || '', c: tire(), v: reg.variante, p: moi() }; Net.send(m); online(m); };
  function online(m) {
    coupe(); ecole = null; $('lecon').hidden = $('lecon2').hidden = true;
    if (me) theme(m.th === 'lune' ? 'lune' : null, true); const k = World.theme || 'classique', P = me ? [m.p, moi()] : [moi(), lui];
    mode = 'net'; epoch++; ready = [false, false]; R.demo = false; R.manches = null; paused = false; acc = 0; ralenti = 0; st = zero(); temps = 0; old = null;
    rb = new Rollback(me, q => { q.t = 'in'; q.e = epoch; Net.send(q); }, ev, World.theme === 'lune', Number.isInteger(m.c) && Sim.ARENES[m.c] ? m.c : 0, Sim.VARIANTES[m.v] ? m.v : 0); g = rb.g;
    habille(P[0] && P[0][k], P[1] && P[1][k]); film = rb.film = new Film(); film.a = me ? rb.theirs : rb.mine; film.b = me ? rb.mine : rb.theirs; film.copie(0, Sim.clone(g)); R.names = me ? ['Adversaire', 'Toi'] : ['Toi', 'Adversaire'];
    for (const q of queue) if (q.e === epoch) rb.receive(q); queue = []; show(''); lieu();
  }
  const net = {
    code: c => { $('code')[esc] = c; $('netmsg')[esc] = 'Donne ce code à ton adversaire. La partie démarre dès sa connexion.'; },
    open: i => { me = i; epoch = 0; queue = []; lui = null; total = [0, 0]; if (me) Net.send({ t: 'moi', p: moi() }); $('netmsg')[esc] = 'Connecté !'; },
    data: m => {
      if (m.t === 'moi' && me === 0 && mode !== 'net') { lui = m.p; go(); }
      else if (m.t === 'go') { if (me === 1) online(m); }
      else if (m.t === 'in' && Array.isArray(m.i)) { if (rb && m.e === epoch) rb.receive(m); else if (m.e === epoch + 1 && queue.length < 300) queue.push(m); }
      else if (m.t === 're') { ready[1 - me] = true; again(); }
    },
    info: s => { $('netmsg')[esc] = s; },
    lost: s => { const was = mode === 'net'; Net.close(); if (was) start('demo'); $('wait').hidden = true; if (was || shown === 'net') { show('net'); lobby(true); $('netmsg')[esc] = s; } }
  };
  function lobby(on) { $('code')[esc] = ''; $('lobby').hidden = !on; $('netmsg')[esc] = boxed ? 'Le jeu en ligne est bloqué dans cette page intégrée : ouvre le fichier index.html du jeu.' : 'L’un crée le salon, l’autre entre le code. Arène et thème : ceux de l’hôte.'; $('host').disabled = $('join').disabled = boxed; }
  function again() { if (!ready[me]) { $('again')[esc] = 'Il veut sa revanche !'; return; } $('again')[esc] = 'En attente…'; if (ready[0] && ready[1] && me === 0) go(); }

  // Palmarès local : noms, victoires, éliminations. Rien ne quitte l'ordinateur.
  const pal = lire('palmares', null) || {}; if (!Array.isArray(pal.joueurs)) pal.joueurs = []; if (!pal.temps || typeof pal.temps !== 'object') pal.temps = {}; pal.ascension = pal.ascension | 0; pal.serie = pal.serie | 0;
  const fiche = nom => { let f = pal.joueurs.find(j => j.nom === nom); if (!f) pal.joueurs.push(f = { nom, v: 0, d: 0, k: 0, t: 0, s: 0 }); return f; };
  const mmss = s => `${s / 60 | 0} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

  function ligne(tb, ...c) { const r = tb.insertRow(); for (const x of c) r.insertCell()[esc] = x; return r; }
  function over() {
    const w = g.winner, l = 1 - w, toi = noms(w) === 'Toi'; V[w]++; let but = R.manches ? R.manches.but : 1, fini = V[w] >= but, msg = '', bouton = 'Revanche';
    $('who')[esc] = toi ? 'Tu l’emportes… et tu perds la tête !' : `${noms(w)} l’emporte… et perd la tête !`;
    if (but > 1) msg = fini ? `Victoire ${V[w]} manches à ${V[l]}.` : `${V[0]} à ${V[1]} : il faut ${but} manches.`;
    if (!fini) bouton = 'Manche suivante';
    if (mode === 'solo') {
      const rec = Math.max(pal.serie, R.record[0]), neuf = R.record[0] > pal.serie && R.record[0] > 2; pal.serie = rec;
      if (S) { if (!w) { S.n++; bouton = 'Rival suivant'; msg = `${S.n} ${S.n > 1 ? 'rivaux' : 'rival'} vaincu${S.n > 1 ? 's' : ''}.`; if (S.n > pal.ascension) { pal.ascension = S.n; msg += ' Nouveau record !'; } } else { msg = `Fin de l’ascension : ${S.n} ${S.n > 1 ? 'rivaux' : 'rival'} vaincu${S.n > 1 ? 's' : ''}. Record : ${pal.ascension}.`; bouton = 'Recommencer'; } S.perdu = !!w; }
      else if (!w && g.v) msg = `Gagné en ${mmss(temps / 60)}, avec la variante « ${Sim.VARIANTES[g.v].toLowerCase()} ».`;
      else if (!w) { const k = `${level}/${Sim.ARENES[g.map].id}/${Sim.GOAL}`, b = pal.temps[k]; msg = `Gagné en ${mmss(temps / 60)}.`; if (!b || temps / 60 < b) { pal.temps[k] = temps / 60; msg += b ? ` Record battu (${mmss(b)}) !` : ' Premier record ici.'; } else msg += ` Ton record : ${mmss(b)}.`; }
      else { const d = Math.abs(Math.round(100 * loin / Sim.GOAL)); msg = d > 45 ? `Tu étais à ${100 - d} % du but.` : ''; }
      if (neuf) msg += ` Meilleure série : ${rec} !`; ecrire('palmares', pal);
    } else if (fini) { total[w]++; if (!duel && total[0] + total[1] > 1) msg += ` Depuis le début : ${total[0]} à ${total[1]}.`; }
    if (duel) {
      for (const i of [0, 1]) { const f = fiche(R.names[i]); f.k += g.p[i].kills; f.s = Math.max(f.s, R.record[i]); if (fini) f[i === w ? 'v' : 'd']++; }
      if (fini) { Soiree.resultat(T, w, V.slice()); if (T.champion >= 0) fiche(T.joueurs[T.champion].nom).t++; sauve(); bouton = T.champion >= 0 ? 'Couronner !' : 'Suite du tournoi'; } ecrire('palmares', pal);
    }
    if (fini) { const nl = noms(l); msg += ' ' + Mots.fin(nl === 'Toi' || nl === 'Adversaire' ? Art.SKIN[l].nom : nl, l, { tues: g.p[l].kills, subis: g.p[w].kills, chutes: st[l].chutes, pieges: st[l].pieges }); }
    const tb = $('bilan'), t0 = titre(w), t1 = titre(l, t0), q = w ? [t1, t0] : [t0, t1]; tb.replaceChildren(); const h = ligne(tb, '', noms(0), noms(1)); h.className = 'tete'; ligne(tb, 'Titre', ...q).className = 'titre';
    ligne(tb, 'Éliminations', g.p[0].kills, g.p[1].kills); ligne(tb, 'Meilleure série', ...R.record); ligne(tb, 'Parades (parfaites)', ...st.map(s => `${s.parades} (${s.parfaites})`)); ligne(tb, 'Morts ridicules', ...st.map(s => s.pieges + s.chutes));
    $('score')[esc] = msg.trim(); $('score').hidden = !msg.trim(); $('again')[esc] = bouton; show('over'); Sound.play('serie', { n: fini ? 6 : 3 }); if (mode === 'net' && ready[1 - me]) again();
  }

  // --- Soirée ---
  const perso = j => (j.p[World.theme || 'classique']);
  const neufJ = n => ({ nom: 'Joueur ' + n, p: { classique: Persos.LISTE.classique[(n - 1) % 6].id, lune: Persos.LISTE.lune[(n - 1) % 6].id } });
  let J = lire('joueurs', null); if (!Array.isArray(J) || !J.every(j => j && typeof j.nom === 'string' && j.p && Persos.connu(j.p.classique, '') && Persos.connu(j.p.lune, 'lune'))) J = [1, 2, 3, 4].map(neufJ);
  const sauve = () => { ecrire('joueurs', J); ecrire('tournoi', T && T.champion < 0 ? T : null); };
  T = lire('tournoi', null); try { if (!T || !Soiree.prochain(T)) T = null; } catch (e) { T = null; }
  const bouton = (txt, f, cls) => { const b = document.createElement('button'); b[esc] = txt; b.className = cls || ''; b.onclick = f; return b; };
  function inscrits(foc) {
    const L = $('joueurs'); L.replaceChildren();
    J.forEach((j, i) => {
      const r = document.createElement('div'), n = document.createElement('input'); r.className = 'joueur'; n.value = j.nom; n.maxLength = 14; n.className = 'nom'; n.setAttribute('aria-label', 'Nom du joueur ' + (i + 1)); n.spellcheck = false; n.autocomplete = 'off';
      n.oninput = () => { j.nom = n.value; sauve(); }; n.onfocus = () => n.select();
      const k = World.theme || 'classique', b = bouton('', () => tourne(1), 'low'), tourne = d => { const A = Persos.set(), q = (A.findIndex(s => s.id === j.p[k]) + d + A.length) % A.length; j.p[k] = A[q].id; b[esc] = A[q].nom; b.style.borderLeftColor = A[q].sash; sauve(); apercu(j.p[k]); }; b.tourne = tourne;
      const s = Persos.connu(j.p[k]); b[esc] = s.nom; b.style.borderLeft = '8px solid ' + s.sash; const x = bouton('×', () => { if (J.length > 2) { J.splice(i, 1); sauve(); inscrits(); } }, 'low x'); x.setAttribute('aria-label', 'Retirer ' + j.nom); x.disabled = J.length <= 2;
      r.append(n, b, x); L.append(r); if (foc === i) n.focus();
    });
    $('plus').disabled = J.length >= 16; $('reprise').hidden = !T; $('soirmsg')[esc] = '';
  }
  const apercu = id => { if (mode === 'demo') { const c = Persos.choix[World.theme || 'classique']; habille(id, c[1] === id ? c[0] : c[1]); } };
  function tableau() {
    const p = Soiree.prochain(T), B = $('arbre'); B.replaceChildren(); duel = null;
    $('tourtitre')[esc] = p ? p.nom : `${T.joueurs[T.champion].nom} est sacré !`; $('tourtxt')[esc] = p ? `${T.joueurs[p.a].nom} (à gauche, manette 1) contre ${T.joueurs[p.b].nom} (à droite, manette 2)` : 'La couronne lui revient. Qui osera la lui reprendre ?';
    $('duel2')[esc] = p ? 'En garde !' : 'Nouveau tournoi, mêmes joueurs';
    if (T.genre === 'roi') { const tb = document.createElement('table'); ligne(tb, 'File d’attente', `Victoires (but : ${T.but})`).className = 'tete'; T.file.forEach((i, k) => { ligne(tb, (k < 2 && p ? '⚔ ' : '') + T.joueurs[i].nom, T.v[i]); }); B.append(tb); return; }
    T.tours.forEach((t, k) => { const c = document.createElement('div'); c.className = 'tour'; const h = document.createElement('b'); h[esc] = Soiree.nomTour(T, k); c.append(h);
      for (const m of t) { const d = document.createElement('div'); d.className = 'match' + (p && p.m === m ? ' vif' : ''); for (const [i, s] of [[m.a, m.s[0]], [m.b, m.s[1]]]) { const e = document.createElement('span'); e[esc] = i >= 0 ? T.joueurs[i].nom + (m.g >= 0 && m.b >= 0 ? ' ' + s : '') : m.b < 0 && m.g >= 0 ? 'exempté' : '…'; e.className = m.g >= 0 ? (m.g === i ? 'g' : 'p') : ''; d.append(e); } c.append(d); } B.append(c); });
  }
  function lance() {
    const n = J.map(j => j.nom.trim().replace(/\s+/g, ' ')); if (n.some(x => !x)) return $('soirmsg')[esc] = 'Il manque un nom.'; if (new Set(n.map(x => x.toLowerCase())).size < n.length) return $('soirmsg')[esc] = 'Deux joueurs ont le même nom.';
    J.forEach((j, i) => j.nom = n[i]); const js = JSON.parse(JSON.stringify(J)); T = reg.genre === 'roi' ? Soiree.roi(js, reg.manches) : Soiree.tournoi(js, reg.manches); sauve(); show('tour'); tableau();
  }
  function honneur() {
    const tb = $('honneur'); tb.replaceChildren(); const L = pal.joueurs.slice().sort((a, b) => b.t - a.t || b.v - a.v || a.d - b.d).slice(0, 12);
    if (L.length) { ligne(tb, 'Joueur', 'Couronnes', 'Victoires', 'Défaites', 'Morts infligées', 'Série').className = 'tete'; for (const f of L) ligne(tb, f.nom, f.t, f.v, f.d, f.k, f.s); }
    const q = Object.entries(pal.temps).map(([k, v]) => { const [n, a, long] = k.split('/'), A = Sim.ARENES.find(x => x.id === a && x.goal === +long); return A ? `${A.nom}, ${n === 'maitre' ? 'maître' : n} : ${mmss(v)}` : ''; }).filter(Boolean).sort();
    $('solorec')[esc] = `Ascension : ${pal.ascension} ${pal.ascension > 1 ? 'rivaux' : 'rival'} d’affilée. Meilleure série contre l’ordinateur : ${pal.serie}.` + (L.length ? '' : ' Les duels de soirée rempliront le classement.'); $('temps').replaceChildren(...q.map(x => { const e = document.createElement('li'); e[esc] = x; return e; })); $('efface')[esc] = 'Effacer le palmarès';
  }

  // --- Ascension : des rivaux de plus en plus forts, une seule défaite et tout s'arrête ---
  const ROUTE = ['dojo', 'arene', 'forge', 'hiver', 'port', 'bal', 'horloge', 'domaine'];
  function rival() { const L = Persos.set(pref).filter(s => s.id !== Persos.choix[pref || 'classique'][0]), n = S.n; S.rival = L[n % L.length].id; S.niveau = n < 1 ? 'facile' : n < 3 ? 'normal' : n < 6 ? 'difficile' : 'maitre'; S.carte = Sim.ARENES.findIndex(a => a.id === ROUTE[n % ROUTE.length]); }

  // Mise en veille : l'écran reste allumé tant qu'on joue (une manette ne compte pas comme une activité)
  let verrou = null, demande = false;
  function veille() {
    const veut = (mode !== 'demo' || shown === 'tour') && !document.hidden;
    if (!veut) { if (verrou) { verrou.release().catch(() => {}); verrou = null; } return; }
    if (verrou || demande) return; if (!navigator.wakeLock) { $('veille').hidden = false; return; }
    demande = true; navigator.wakeLock.request('screen').then(v => { demande = false; verrou = v; $('veille').hidden = true; v.addEventListener('release', () => { if (verrou === v) verrou = null; }); if (mode === 'demo' && shown !== 'tour') veille(); }, () => { demande = false; $('veille').hidden = false; });
  }
  // Le navigateur garde le son bloqué jusqu'à un vrai clic ou une vraie touche : on réessaie à chaque geste, et on le dit
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => Sound.unlock(), true);
  let muet = 0; setInterval(() => { if (Sound.bloque()) { muet++; Sound.unlock(); } else muet = 0; $('sonbloque').hidden = muet < 3 || Sound.muted; }, 500);
  document.addEventListener('visibilitychange', veille); setInterval(veille, 15000);

  // Interpolation : l'image montre l'instant exact entre deux pas de simulation (fluide à 60, 120, 144 Hz…)
  let old = null, loin = 0;
  const snap = g => ({ cam: g.cam, p: g.p.map(p => [p.x, p.y, p.t]), s: new Map(g.swords.map(s => [s.id, [s.x, s.y, s.t]])) });
  function vue(g, old, a) {
    if (!old) return g; const mix = (o, n) => Math.abs(n - o) > 110 ? n : o + (n - o) * a;
    return { ...g, tk: g.tk - 1 + a, cam: mix(old.cam, g.cam), p: g.p.map((p, i) => ({ ...p, x: mix(old.p[i][0], p.x), y: mix(old.p[i][1], p.y), t: p.t === old.p[i][2] + 1 ? p.t - 1 + a : p.t })), swords: g.swords.map(s => { const o = old.s.get(s.id); return o ? { ...s, x: mix(o[0], s.x), y: mix(o[1], s.y), t: s.t === o[2] + 1 ? s.t - 1 + a : s.t } : s; }) };
  }
  function tick() {
    old = snap(g); if (g.phase === 'fight') { temps++; if (g.lead === 0) loin = Math.max(0, g.p[0].x); }
    if (mode === 'net') { rb.tick(shown ? 0 : Input.solo()); g = rb.g; $('wait').hidden = rb.stalled < 30; if (rb.stalled > 600) net.lost('L’adversaire ne répond plus.'); else if (rb.desync) net.lost('Parties désynchronisées : relance un salon.'); }
    else if (mode === 'ecole') { ecole.pas(shown ? 0 : Input.solo(), ev); tableauNoir(); }
    else { const a = ai[0] ? ai[0].think(g) : mode === 'solo' ? Input.solo() : Input.duo(0), b = ai[1] ? ai[1].think(g) : Input.duo(1); if (film && g.phase !== 'finale') film.pas(g, a, b); Sim.step(g, a, b, ev); }
    if (mode === 'demo') { if (g.phase === 'over') start('demo', shown); }
    else if (g.phase === 'over' && shown === '' && !F && !projette()) over();
  }
  let rythme = STEP, cout = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(100, now - last);
    // L'horloge du navigateur tremble d'une milliseconde ou deux : sur un écran à 60 Hz, une image = un pas de jeu, sinon une image sur quelques-unes saute ou se répète
    if (dt < 40) rythme += (dt - rythme) * 0.05; if (Math.abs(rythme - STEP) < 0.5 && Math.abs(dt - STEP) < 4) dt = STEP;
    const v = ralenti > 0 ? 0.32 : 1; last = now; ralenti = Math.max(0, ralenti - dt / 1000); Input.pollMenu();
    if (!paused && (!F || mode === 'net')) { acc += dt * v; let n = 0; while (acc >= STEP && n++ < 6) { acc -= STEP; tick(); } if (acc > STEP) acc = 0; }
    Sound.nuit = mode === 'demo' ? 0 : Math.max(0, Math.min(1, World.theme ? 0.6 + g.cam / Sim.GOAL * 0.8 : (g.cam / Sim.GOAL - 0.25) * 2.5));
    Sound.tense = g.lead >= 0 ? Math.min(1, Math.abs(g.p[g.lead].x) / Sim.GOAL) : 0; Sound.lieu = mode === 'demo' ? '' : Sim.ARENES[g.map].id;
    // Régler la finesse efface l'image : toujours avant de dessiner, jamais après, sinon l'écran clignote
    if (!paused) R.adapt(dt / 1000, cout); const t0 = performance.now(); if (F) defile(dt); else R.draw(vue(g, old, Math.min(1, acc / STEP)), paused ? 0.0001 : dt * v / 1000); cout = performance.now() - t0;
  }
  const quit = () => { const t = duel; Net.close(); $('wait').hidden = true; S = null; V = [0, 0]; duel = null; if (t && T) { start('demo', 'tour'); tableau(); } else start('demo'); };
  const pause = () => { if (F) return passe(); if (mode === 'demo' || g.phase === 'over') return; if (shown === 'pause') { paused = false; show(''); } else if (!shown) { paused = mode !== 'net'; show('pause'); } };
  // Boutons à choix : clic ou droite pour avancer, gauche pour reculer
  const cycle = {
    carte: d => { const n = Sim.ARENES.length + 1; reg.carte = (reg.carte + 1 + d + n) % n - 1; start('demo', shown); },
    p1: d => choisit(0, d), p2: d => choisit(1, d), manches: d => { const L = [1, 3, 5]; reg.manches = L[(L.indexOf(reg.manches) + d + 3) % 3]; }, genre: () => { reg.genre = reg.genre === 'roi' ? 'tableau' : 'roi'; }, variante: d => { const n = Sim.VARIANTES.length; reg.variante = (reg.variante + d + n) % n; if (World.theme && reg.variante === 1) reg.variante = (1 + d + n) % n; }, theme: () => { theme(World.theme ? null : 'lune'); start('demo', shown); if (shown === 'soiree') inscrits(); }
  };
  function choisit(i, d) { const c = Persos.choix[World.theme || 'classique'], L = Persos.set(); let n = L.findIndex(s => s.id === c[i]); do n = (n + d + L.length) % L.length; while (L[n].id === c[1 - i]); c[i] = L[n].id; habille(c[0], c[1]); }
  function etiquettes() {
    const A = Sim.ARENES[reg.carte], c = Persos.choix[World.theme || 'classique'], P = i => { const s = Persos.connu(c[i]); return `${s.nom} ${s.titre}`; };
    const X = { carte: 'Arène : ' + (A ? `${A.nom} (${A.taille.toLowerCase()})` : 'au hasard'), p1: P(0), p2: P(1), manches: reg.manches === 1 ? 'Une seule manche' : `En ${reg.manches} manches`, variante: Sim.VARIANTES[World.theme && reg.variante === 1 ? 0 : reg.variante], genre: reg.genre === 'roi' ? 'Le roi reste (3 victoires)' : 'Élimination directe', theme: 'Thème : ' + (World.theme ? 'Lune d’encre (katanas)' : 'Classique (toutes les armes)') };
    for (const b of document.querySelectorAll('[data-c]')) { const k = b.dataset.c; b[esc] = (b.dataset.t || '') + X[k]; if (k === 'p1' || k === 'p2') b.style.borderLeft = '8px solid ' + Persos.connu(c[k === 'p1' ? 0 : 1]).sash; }
    for (const e of document.querySelectorAll('[data-n]')) e[esc] = Persos.connu(c[e.dataset.n]).nom; pads(); garde();
  }
  const tourne = (b, d) => { if (b.tourne) b.tourne(d); else { cycle[b.dataset.c](d); etiquettes(); b.focus(); } };
  const act = {
    solo: () => { S = null; show('levels'); }, duo: () => show('duel'), online: () => { show('net'); lobby(true); }, help: () => show('aide'), ecole: apprend, lecon: () => { ecole.va(1, ev); pause(); tableauNoir(); }, back: () => { Net.close(); show('menu'); }, quit, resume: pause,
    versus: () => { V = [0, 0]; total = [0, 0]; duel = null; start('duo'); }, ascension: () => { S = { n: 0 }; rival(); start('solo'); },
    soiree: () => { show('soiree'); inscrits(); }, plus: () => { let n = J.length + 1; while (J.some(j => j.nom === 'Joueur ' + n)) n++; J.push(neufJ(n)); sauve(); inscrits(J.length - 1); }, lance, reprise: () => { show('tour'); tableau(); },
    duel: () => { const p = Soiree.prochain(T); if (!p) { T = Soiree[T.genre === 'roi' ? 'roi' : 'tournoi'](T.joueurs, T.manches); sauve(); tableau(); return; } duel = p; V = [0, 0]; start('duo'); },
    palmares: () => { show('palmares'); honneur(); }, efface: () => { const b = $('efface'); if (b[esc] !== 'Tout effacer ? Appuie encore') { b[esc] = 'Tout effacer ? Appuie encore'; return; } pal.joueurs = []; pal.temps = {}; pal.ascension = pal.serie = 0; ecrire('palmares', pal); honneur(); },
    again: () => {
      if (mode === 'net') { ready[me] = true; Net.send({ t: 're' }); again(); return; }
      const but = R.manches ? R.manches.but : 1, fini = V[0] >= but || V[1] >= but; if (duel && fini) return quit(); if (fini) V = [0, 0]; if (S) { if (S.perdu) S = { n: 0 }; rival(); } start(mode);
    },
    host: () => { $('lobby').hidden = true; $('netmsg')[esc] = 'Création du salon…'; Net.host(net); },
    join: () => { const c = $('codein').value.trim(); if (c.length !== 5) { $('netmsg')[esc] = 'Le code fait 5 lettres.'; return; } $('lobby').hidden = true; $('netmsg')[esc] = 'Connexion…'; Net.join(c, net); },
    swap: () => { Input.swap = !Input.swap; pads(); }, mute: () => { Sound.mute(!Sound.muted); for (const b of document.querySelectorAll('[data-a=mute]')) b[esc] = Sound.muted ? 'Son coupé' : 'Son activé'; },
    full: () => { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p && p.catch && p.catch(() => {}); }
  };
  let pref = '';
  function theme(n, temp) { World.setTheme(n); if (!temp) { pref = World.theme || ''; try { localStorage.setItem('panache-theme', pref); } catch (e) { /* stockage indisponible */ } } etiquettes(); }
  $('version')[esc] = `Version ${Net.VERSION}`;
  function pads() { const n = Input.count(); $('swap')[esc] = n === 0 ? 'Aucune manette détectée : appuie sur un bouton' : n === 1 ? `1 manette : elle joue ${Input.swap ? 'à droite' : 'à gauche'}` : `${n} manettes${Input.swap ? ', côtés inversés' : ''}`; }
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Sound.unlock(); Sound.play('pick'); if (b.dataset.lv) { level = b.dataset.lv; S = null; V = [0, 0]; start('solo'); } else if (b.dataset.c) tourne(b, 1); else if (act[b.dataset.a]) act[b.dataset.a](); });
  addEventListener('keydown', e => {
    Sound.unlock(); if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { if (e.target.id === 'codein') act.join(); else { const L = [...document.querySelectorAll('.nom')], i = L.indexOf(e.target); (L[i + 1] || $('lance')).focus(); } } else if (e.key === 'Escape') act.back(); else if (/^Arrow(Up|Down)$/.test(e.code)) { e.preventDefault(); Input.onmenu(e.code === 'ArrowUp' ? 'prev' : 'next'); } return; }
    if (e.code === 'Escape') { if (mode !== 'demo') pause(); else if (shown !== 'menu') act.back(); } else if (e.code === 'KeyM' && shown) act.mute(); else if (shown && /^Arrow/.test(e.code)) { e.preventDefault(); Input.onmenu({ ArrowUp: 'prev', ArrowDown: 'next', ArrowLeft: 'left', ArrowRight: 'right' }[e.code]); }
  });
  // Un seul bouton coloré à la fois : la souris déplace la sélection, la manette et les flèches la reprennent
  addEventListener('mousemove', e => { if (!e.movementX && !e.movementY) return; document.body.classList.add('souris'); const b = e.target.closest && e.target.closest('button:not([disabled])'), A = document.activeElement; if (b && b !== A && A.tagName !== 'INPUT') b.focus({ preventScroll: true }); });
  Input.onmenu = k => {
    document.body.classList.remove('souris'); if (F) { if (k === 'ok' || k === 'start' || k === 'back') passe(); return; }
    if (k === 'start') return shown && mode === 'demo' ? 0 : pause(); if (!shown) return; const A = document.activeElement; if (k === 'left' || k === 'right') { if (A && (A.dataset.c || A.tourne)) return tourne(A, k === 'left' ? -1 : 1); k = k === 'left' ? 'prev' : 'next'; }
    const L = [...$(shown).querySelectorAll('button:not([disabled])' + (Input.count() ? '' : ',input'))].filter(b => b.offsetParent), i = L.indexOf(A); if (!L.length) return; if (k === 'next') L[(i + 1) % L.length].focus(); if (k === 'prev') L[(i - 1 + L.length) % L.length].focus(); if (k === 'ok' && i >= 0) L[i].click(); if (k === 'back' && mode === 'demo' && shown !== 'menu') act.back();
  };
  Input.onpads = () => { pads(); addEventListener('gamepadconnected', pads); addEventListener('gamepaddisconnected', () => { pads(); if (mode === 'solo' || mode === 'duo' || mode === 'ecole') if (!shown && !F) pause(); }); };
  addEventListener('blur', () => { if ((mode === 'solo' || mode === 'duo' || mode === 'ecole') && !shown && !F) pause(); });
  window.Game = { start, get g() { return g; }, set g(v) { g = v; }, R, get rb() { return rb; }, get mode() { return mode; }, get film() { return F; }, get ecole() { return ecole; }, get shown() { return shown; }, get T() { return T; }, get verrou() { return !!verrou; }, reg };
  if (document.fonts) for (const f of ['30px "Grenze Gotisch"', '700 17px "Alegreya Sans"']) document.fonts.load(f).catch(() => {});   // le canvas ne les charge pas seul
  let saved = null; try { saved = localStorage.getItem('panache-theme'); } catch (e) { /* stockage indisponible */ }
  theme(saved); start('demo'); requestAnimationFrame(frame);
})();
