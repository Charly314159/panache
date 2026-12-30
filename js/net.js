/* Connexion directe entre deux joueurs (WebRTC via PeerJS). Le service public de PeerJS ne sert qu'à la mise en relation. */
(function () {
  'use strict';
  // Premier nombre : règles du jeu, les deux joueurs doivent avoir le même pour jouer en ligne. Second : retouches sans effet sur les règles.
  const VERSION = '27.2', PRE = `panache-duel-v${parseInt(VERSION, 10)}-`, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const Net = { VERSION, peer: null, con: null };
  const ERR = { 'peer-unavailable': 'Aucun salon avec ce code.', 'unavailable-id': 'Ce code est déjà pris, réessaie.', network: 'Service de mise en relation injoignable.', 'server-error': 'Service de mise en relation injoignable.', 'browser-incompatible': 'Ce navigateur ne gère pas WebRTC.' };
  Net.close = () => { const p = Net.peer; Net.peer = Net.con = null; if (p) p.destroy(); };
  Net.send = m => { if (Net.con && Net.con.open) Net.con.send(m); };
  function wire(con, h, me) {
    Net.con = con; con.on('open', () => h.open(me)); con.on('data', m => { if (m && typeof m === 'object') h.data(m); });
    con.on('close', () => { if (Net.con === con) h.lost('L’adversaire est parti.'); });
  }
  function open(id, h) {
    Net.close(); if (typeof Peer === 'undefined') { h.lost('Module réseau absent.'); return null; }
    const p = Net.peer = id ? new Peer(id) : new Peer();
    p.on('error', e => { if (Net.peer === p) h.lost(ERR[e.type] || 'Connexion impossible (' + e.type + ').'); }); return p;
  }
  Net.host = h => { let code = ''; const r = crypto.getRandomValues(new Uint32Array(5)); for (const v of r) code += ABC[v % ABC.length]; const p = open(PRE + code, h); if (!p) return; p.on('open', () => h.code(code)); p.on('connection', c => { if (Net.con) c.close(); else wire(c, h, 0); }); };
  Net.join = (code, h) => { const p = open(null, h); if (!p) return; p.on('open', () => wire(p.connect(PRE + code.toUpperCase(), { reliable: false, serialization: 'json' }), h, 1)); setTimeout(() => { if (Net.peer === p && !(Net.con && Net.con.open)) h.lost('Pas de réponse : code erroné, ou réseau qui bloque la connexion directe.'); }, 15000); };
  window.Net = Net;
})();
