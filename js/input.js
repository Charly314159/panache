/* Clavier (touches physiques : ZQSD en AZERTY, WASD en QWERTY) et manettes. */
(function () {
  'use strict';
  const S = Sim, keys = new Set();
  const MAP = [
    { KeyA: S.L, KeyD: S.R, KeyW: S.U, KeyS: S.D, KeyF: S.A, KeyG: S.J, KeyH: S.G, Space: S.J },
    { ArrowLeft: S.L, ArrowRight: S.R, ArrowUp: S.U, ArrowDown: S.D, KeyK: S.A, KeyL: S.J, Semicolon: S.G, Numpad1: S.A, Numpad2: S.J, Numpad3: S.G }
  ];
  const Input = { swap: false, onmenu: null };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.code); if (Input.playing && (MAP[0][e.code] || MAP[1][e.code])) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const kb = i => { let m = 0; for (const k in MAP[i]) if (keys.has(k)) m |= MAP[i][k]; return m; };
  // Firefox sous Linux peut se figer si on interroge les manettes pendant l'ouverture : on attend que la page soit posée
  let eveil = false; addEventListener('load', () => setTimeout(() => { eveil = true; if (Input.onpads) Input.onpads(); }, 1500));
  const pads = () => { if (!eveil) return []; try { return [...navigator.getGamepads()].filter(p => p && p.connected); } catch (e) { return []; } };
  function pad(p) {
    const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5), ax = i => p.axes[i] || 0; let x = ax(0), y = ax(1), m = 0;
    if (p.mapping !== 'standard' && p.axes.length >= 8) { if (Math.abs(ax(6)) > 0.5) x = ax(6); if (Math.abs(ax(7)) > 0.5) y = ax(7); }   // croix directionnelle sous Linux
    if (x < -0.4 || b(14)) m |= S.L; if (x > 0.4 || b(15)) m |= S.R;
    if (b(12) || y < -0.55 && Math.abs(y) > Math.abs(x) * 0.8) m |= S.U; if (b(13) || y > 0.55 && Math.abs(y) > Math.abs(x) * 0.8) m |= S.D;
    if (b(2) || b(1) || b(5) || b(7)) m |= S.A; if (b(0) || b(3) || b(4)) m |= S.J; if (p.mapping === 'standard' ? b(6) : ax(2) > 0.5) m |= S.G; return m;
  }
  const clean = m => (m & 3) === 3 ? m & ~3 : m;              // gauche + droite s'annulent
  Input.count = () => pads().length;
  Input.solo = () => clean(pads().reduce((m, p) => m | pad(p), kb(0) | kb(1)));
  Input.duo = i => { const p = pads()[Input.swap ? 1 - i : i]; return clean(kb(i) | (p ? pad(p) : 0)); };
  Input.rumble = (i, ms, v, solo) => { const p = pads()[solo ? 0 : Input.swap ? 1 - i : i]; try { p && p.vibrationActuator && p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: v, weakMagnitude: v }).catch(() => {}); } catch (e) {} };
  let old = {}, rep = 0;
  Input.pollMenu = () => {                                     // navigation à la manette dans les menus
    const n = {}; for (const p of pads()) { const m = pad(p), b = i => p.buttons[i] && p.buttons[i].pressed; if (m & S.U) n.prev = 1; if (m & S.D) n.next = 1; if (m & S.L) n.left = 1; if (m & S.R) n.right = 1; if (b(0)) n.ok = 1; if (b(1)) n.back = 1; if (b(9)) n.start = 1; }
    for (const k in n) if (!old[k]) Input.onmenu && Input.onmenu(k); old = n;
  };
  window.Input = Input;
})();
