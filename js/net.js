/* Connexion directe entre deux joueurs (WebRTC via PeerJS). Le service public de PeerJS ne sert qu'à la mise en relation. */
(function () {
  'use strict';
  // Premier nombre : règles du jeu, les deux joueurs doivent avoir le même pour jouer en ligne. Second : retouches sans effet sur les règles.
  const VERSION = '29.4', PRE = `panache-duel-v${parseInt(VERSION, 10)}-`, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const Net = { VERSION, peer: null, con: null };
  const ERR = { 'peer-unavailable': `Aucun salon avec ce code. Vérifiez que vous avez tous les deux la version ${parseInt(VERSION, 10)}.`, 'unavailable-id': 'Ce code est déjà pris, réessaie.', network: 'Service de mise en relation injoignable.', 'server-error': 'Service de mise en relation injoignable.', 'browser-incompatible': 'Ce navigateur ne gère pas WebRTC.' };
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  const RELAIS = 'wss://broker.hivemq.com:8884/mqtt', MUET = 'Pas de réponse. Vérifiez le code, et que vous avez tous les deux la même version du jeu. Regarde aussi le message affiché sur le PC qui a créé le salon.';
  const BARRE = 'Relais injoignable depuis ce PC : autorise broker.hivemq.com (AdGuard, bloqueur de publicité, pare-feu), puis réessaie.';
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
    Net.con = con; con.on('open', () => { if (Net.con === con) h.open(me); }); con.on('data', m => { if (Net.con === con && m && typeof m === 'object') h.data(m); });
    con.on('close', () => { if (Net.con === con) h.lost('L’adversaire est parti.'); });
  }
  // Relais de secours, quand les deux navigateurs ne se joignent pas directement (box, pare-feu, réseau mobile) :
  // un service public de messagerie (MQTT 3.1.1, sans accusé) fait passer les touches. Client réduit au strict nécessaire.
  const enc = new TextEncoder(), dec = new TextDecoder(), txt = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paquet = (t, b) => { const l = []; let n = b.length; do { const x = n & 127; n >>= 7; l.push(n ? x | 128 : x); } while (n); return new Uint8Array([t, ...l, ...b]); };
  function relais(ecoute, adieu, F) {                             // adieu : [sujet, message] envoyé par le service si on disparaît
    const w = new WebSocket(RELAIS, 'mqtt'); let buf = new Uint8Array(0), ping = 0; w.binaryType = 'arraybuffer';
    const envoie = b => { if (w.readyState === 1) w.send(b); }, R = { dit: (s, m) => envoie(paquet(48, [...txt(s), ...enc.encode(JSON.stringify(m))])), fin: () => { clearInterval(ping); if (w.readyState === 1) { R.dit(...adieu()); envoie(paquet(224, [])); } w.close(); } };
    w.onopen = () => envoie(paquet(16, [...txt('MQTT'), 4, 6, 0, 40, ...txt('panache' + jeton()), ...txt(adieu()[0]), ...txt(JSON.stringify(adieu()[1]))]));
    w.onclose = () => { clearInterval(ping); F.perdu(); };
    w.onmessage = e => {
      const a = new Uint8Array(e.data), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
      for (;;) {
        let i = 1, l = 0, k = 1, x; do { if (i >= buf.length) return; x = buf[i++]; l += (x & 127) * k; k *= 128; } while (x & 128 && i < 5);
        if (l > 65536) { w.close(); return; } if (buf.length < i + l) return; const t = buf[0] >> 4, p = buf.slice(i, i + l); buf = buf.slice(i + l);
        if (t === 2) { if (p[1]) { w.close(); return; } envoie(paquet(130, [0, 1, ...txt(ecoute), 0])); ping = setInterval(() => envoie(paquet(192, [])), 25000); }
        else if (t === 9) F.pret(R); else if (t === 3) { let m = null; try { m = JSON.parse(dec.decode(p.slice(2 + (p[0] << 8 | p[1])))); } catch (y) { /* illisible */ } if (m && typeof m === 'object') F.recu(m); }
      }
    };
    return R;
  }
  const jeton = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), v => v.toString(36)).join('');
  // Connexion par le relais, avec la même forme qu'une connexion directe. dit(m) envoie à l'autre
  function lien(dit) {
    const F = {}; let vu = Date.now(), n = 0; const con = { open: true, on: (k, f) => { F[k] = f; }, close: () => { if (!con.open) return; con.open = false; clearInterval(bat); if (F.close) F.close(); },
      send: m => { if (m.t === 'in' && n++ % 2) return; dit(m); },   // chaque envoi répète les touches pas encore reçues : un sur deux suffit
      recu: m => { vu = Date.now(); if (m._ === 'fin') con.close(); else if (!m._ && F.data) F.data(m); }, ouvre: () => F.open() };
    const bat = setInterval(() => { dit({ _: 'la' }); if (Date.now() - vu > 12000) con.close(); }, 2000); return con;
  }
  const sujet = code => 'panache/' + PRE + code + '/';
  function seance() { Net.close(); const s = { fins: [], fini: false, destroy() { s.fini = true; for (const f of s.fins) f(); } }; return Net.peer = s; }

  Net.host = h => {
    let code = '', montre = false, barre = false; for (const v of crypto.getRandomValues(new Uint32Array(5))) code += ABC[v % ABC.length]; if (window.PANACHE_LAN) return local('h', code, h);
    const s = seance(), pannes = [], pret = () => { if (!s.fini && !montre) { montre = true; h.code(code); avis(); } }, avis = () => { if (barre && montre && !s.fini && !(Net.con && Net.con.open) && h.info) h.info('Salon ouvert, mais sans relais de secours. ' + BARRE); }, panne = m => { pannes.push(m); if (!s.fini && !(Net.con && Net.con.open) && pannes.length > 1) h.lost(pannes[0]); };
    const prend = con => { const v = Net.con; wire(con, h, 0); if (v) v.close(); };   // une tentative ratée ne bloque pas la suivante
    if (typeof Peer === 'undefined') panne('Module réseau absent.'); else {
      const p = new Peer(PRE + code, { config: ICE }); s.fins.push(() => p.destroy()); let mort = false;
      p.on('open', pret); p.on('connection', c => { if (s.fini || Net.con && Net.con.open) c.close(); else prend(c); }); p.on('error', e => { if (!mort) { mort = true; panne(ERR[e.type] || 'Connexion impossible (' + e.type + ').'); } });
    }
    let lui = null, con = null; const R = relais(sujet(code) + 'h', () => [sujet(code) + (lui || 'x'), { _: 'fin' }], {
      pret, perdu: () => { if (con) con.close(); barre = true; avis(); panne('Service de mise en relation injoignable.'); },
      recu: q => {
        if (s.fini || typeof q.s !== 'string' || !/^[a-z0-9]{4,20}$/.test(q.s) || !q.m || typeof q.m !== 'object') return;
        if (q.m._ === 'salut') { if (Net.con && Net.con.open && q.s !== lui) return; const deja = q.s === lui; lui = q.s; R.dit(sujet(code) + lui, { _: 'ouvert' }); if (deja) return; con = lien(m => R.dit(sujet(code) + q.s, m)); s.fins.push(con.close); prend(con); con.ouvre(); }
        else if (q.s === lui && con) con.recu(q.m);
      } });
    s.fins.push(() => R.fin());
  };

  Net.join = (code, h) => {
    code = code.toUpperCase(); if (window.PANACHE_LAN) return local('g', code, h);
    const s = seance(), id = jeton(); let secours = false, p = null, raison = MUET; const ouvert = () => Net.con && Net.con.open;
    const passe = () => {                                         // la voie directe n'a rien donné : relais
      if (secours || s.fini || ouvert()) return; secours = true; if (h.info) h.info('Connexion directe impossible, passage par le relais…'); if (p) p.destroy();
      let con = null, appel = 0, joint = false; const dit = m => R.dit(sujet(code) + 'h', { s: id, m }), stop = () => clearInterval(appel);
      const R = relais(sujet(code) + id, () => [sujet(code) + 'h', { s: id, m: { _: 'fin' } }], {
        pret: () => { joint = true; dit({ _: 'salut' }); appel = setInterval(() => dit({ _: 'salut' }), 1500); }, perdu: () => { stop(); if (con) con.close(); else if (!s.fini) h.lost(joint ? raison : BARRE); },
        recu: m => { if (s.fini) return; if (m._ === 'ouvert') { if (con) return; stop(); con = lien(dit); s.fins.push(con.close); wire(con, h, 1); con.ouvre(); } else if (con) con.recu(m); } });
      s.fins.push(stop, () => R.fin()); setTimeout(() => { if (!con && !s.fini) h.lost(joint ? raison : BARRE); }, 15000);
    };
    if (typeof Peer === 'undefined') return passe();
    p = new Peer({ config: ICE }); s.fins.push(() => p.destroy()); p.on('error', e => { if (e.type === 'peer-unavailable') raison = ERR[e.type]; passe(); });
    p.on('open', () => { if (!secours && !s.fini) wire(p.connect(PRE + code, { reliable: false, serialization: 'json' }), h, 1); }); setTimeout(passe, 6000);
  };
  window.Net = Net;
})();
