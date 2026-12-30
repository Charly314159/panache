/* Connexion directe entre deux joueurs (WebRTC via PeerJS). Le service public de PeerJS ne sert qu'à la mise en relation. */
(function () {
  'use strict';
  // Premier nombre : règles du jeu, les deux joueurs doivent avoir le même pour jouer en ligne. Second : retouches sans effet sur les règles.
  const VERSION = '29.2', PRE = `panache-duel-v${parseInt(VERSION, 10)}-`, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const Net = { VERSION, peer: null, con: null };
  const ERR = { 'peer-unavailable': `Aucun salon avec ce code. Vérifiez que vous avez tous les deux la version ${parseInt(VERSION, 10)}.`, 'unavailable-id': 'Ce code est déjà pris, réessaie.', network: 'Service de mise en relation injoignable.', 'server-error': 'Service de mise en relation injoignable.', 'browser-incompatible': 'Ce navigateur ne gère pas WebRTC.' };
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  const BLOQUE = 'Les deux PC ne se joignent pas directement. Sur le même réseau, lance reseau_local.py sur l’un des deux (voir la page GitHub).';
  // Réseau local : la page vient de reseau_local.py, qui relie lui-même les deux joueurs
  function local(role, code, h) {
    Net.close(); const F = {}, ws = new WebSocket(`ws://${location.host}/salon?role=${role}&code=${PRE + code}`), con = { open: false, on: (n, f) => { F[n] = f; }, send: m => ws.send(JSON.stringify(m)) }; let dit = false;
    Net.peer = { destroy: () => { con.open = false; ws.close(); } }; const p = Net.peer, perdu = s => { if (Net.peer === p && !dit) { dit = true; h.lost(s); } };
    ws.onmessage = e => { if (Net.peer !== p) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m && m._ === 'pret') h.code(code); else if (m && m._ === 'erreur') perdu(ERR[m.e]); else if (m && m._ === 'ouvert') { wire(con, h, role === 'h' ? 0 : 1); con.open = true; F.open(); } else if (con.open) F.data(m); };
    ws.onclose = () => { const o = con.open; con.open = false; perdu(o ? 'L’adversaire est parti.' : 'reseau_local.py ne répond plus.'); };
  }
  Net.close = () => { const p = Net.peer; Net.peer = Net.con = null; if (p) p.destroy(); };
  Net.send = m => { if (Net.con && Net.con.open) Net.con.send(m); };
  function wire(con, h, me) {
    Net.con = con; con.on('open', () => h.open(me)); con.on('data', m => { if (m && typeof m === 'object') h.data(m); });
    con.on('close', () => { if (Net.con === con) h.lost('L’adversaire est parti.'); });
  }
  function open(id, h) {
    Net.close(); if (typeof Peer === 'undefined') { h.lost('Module réseau absent.'); return null; }
    const p = Net.peer = id ? new Peer(id, { config: ICE }) : new Peer({ config: ICE });
    p.on('error', e => { if (Net.peer === p && !(Net.con && Net.con.open)) h.lost(ERR[e.type] || 'Connexion impossible (' + e.type + ').'); }); return p;
  }
  Net.host = h => { let code = ''; const r = crypto.getRandomValues(new Uint32Array(5)); for (const v of r) code += ABC[v % ABC.length]; if (window.PANACHE_LAN) return local('h', code, h); const p = open(PRE + code, h); if (!p) return; p.on('open', () => h.code(code)); p.on('connection', c => { if (Net.con && Net.con.open) c.close(); else { const v = Net.con; wire(c, h, 0); if (v) v.close(); } }); };
  Net.join = (code, h) => { if (window.PANACHE_LAN) return local('g', code.toUpperCase(), h); const p = open(null, h); if (!p) return; p.on('open', () => wire(p.connect(PRE + code.toUpperCase(), { reliable: false, serialization: 'json' }), h, 1)); setTimeout(() => { if (Net.peer === p && !(Net.con && Net.con.open)) h.lost(BLOQUE); }, 15000); };
  window.Net = Net;
})();
