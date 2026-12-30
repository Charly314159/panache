/* Connexion directe entre deux joueurs (WebRTC via PeerJS). Le service public de PeerJS ne sert qu'à la mise en relation. */
(function () {
  'use strict';
  // Premier nombre : règles du jeu, les deux joueurs doivent avoir le même pour jouer en ligne. Second : retouches sans effet sur les règles.
  const VERSION = '34.0', PRE = `panache-duel-v${parseInt(VERSION, 10)}-`, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const Net = { VERSION, peer: null, con: null };
  const ERR = { 'peer-unavailable': `Aucun salon avec ce code. Vérifiez que vous avez tous les deux la version ${parseInt(VERSION, 10)}.`, 'unavailable-id': 'Ce code est déjà pris, réessaie.', network: 'Service de mise en relation injoignable.', 'server-error': 'Service de mise en relation injoignable.', 'browser-incompatible': 'Ce navigateur ne gère pas WebRTC.' };
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  // Deux relais en même temps : si l'un tousse ou tombe, l'autre continue. pas : un envoi de touches sur combien (le second limite le débit)
  const RELAIS = [{ url: 'wss://broker.hivemq.com:8884/mqtt', pas: 2 }, { url: 'wss://broker.emqx.io:8084/mqtt', pas: 8 }], MUET = 'Pas de réponse. Vérifiez le code, et que vous avez tous les deux la même version du jeu. Regarde aussi le message affiché sur le PC qui a créé le salon.';
  const BARRE = 'Relais injoignable depuis ce PC : autorise broker.hivemq.com ou broker.emqx.io (AdGuard, bloqueur de publicité, pare-feu), puis réessaie.';
  // Réseau local : la page vient de reseau_local.py, qui relie lui-même les deux joueurs
  function local(role, code, h) {
    Net.close(); const F = {}, ws = new WebSocket(`ws://${location.host}/salon?role=${role}&code=${PRE + code}`), con = { open: false, on: (n, f) => { F[n] = f; }, send: m => ws.send(JSON.stringify(m)) }; let dit = false;
    Net.peer = { destroy: () => { con.open = false; ws.close(); } }; const p = Net.peer, perdu = s => { if (Net.peer === p && !dit) { dit = true; h.lost(s); } };
    ws.onmessage = e => { if (Net.peer !== p) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m && m._ === 'pret') h.code(code); else if (m && m._ === 'erreur') perdu(ERR[m.e]); else if (m && m._ === 'ouvert') { wire(con, h, role === 'h' ? 0 : 1); con.open = true; F.open(); } else if (con.open && F.data) F.data(m); };
    ws.onclose = () => { const o = con.open; con.open = false; perdu(o ? 'L’adversaire est parti.' : 'reseau_local.py ne répond plus.'); };
  }
  Net.close = () => { const p = Net.peer; Net.peer = Net.con = null; if (p) p.destroy(); };
  Net.send = m => { if (Net.con && Net.con.open) Net.con.send(m); };
  // Qualité de la liaison : un aller-retour par seconde
  let son = [], coups = 0;
  Net.qualite = () => { const q = son.slice(-5); if (!q.length) return null; const t = Date.now(), pire = Math.max(...q.map(x => x.d === null ? t - x.t : x.d)), ok = q.filter(x => x.d !== null).map(x => x.d).sort((a, b) => a - b); return { ms: ok.length ? ok[ok.length >> 1] : pire, pire, relais: !!(Net.con && Net.con.relais) }; };
  setInterval(() => { if (!Net.con || !Net.con.open) { son = []; return; } const x = { n: ++coups, t: Date.now(), d: null }; son.push(x); if (son.length > 8) son.shift(); Net.send({ t: 'ping', n: x.n }); }, 1000);
  const mesure = m => { if (m.t === 'ping') Net.send({ t: 'pong', n: m.n }); else if (m.t === 'pong') { const x = son.find(q => q.n === m.n); if (x && x.d === null) x.d = Date.now() - x.t; } else return false; return true; };
  addEventListener('pagehide', () => Net.close());
  function wire(con, h, me) {
    Net.con = con; con.on('open', () => { if (Net.con === con) h.open(me); }); con.on('data', m => { if (Net.con === con && m && typeof m === 'object' && !mesure(m)) h.data(m); });
    con.on('close', () => { if (Net.con === con) h.lost('L’adversaire est parti.'); });
  }
  // Relais de secours, quand les deux navigateurs ne se joignent pas directement (box, pare-feu, réseau mobile) :
  // un service public de messagerie (MQTT 3.1.1, sans accusé) fait passer les touches. Client réduit au strict nécessaire.
  const enc = new TextEncoder(), dec = new TextDecoder(), txt = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paquet = (t, b) => { const l = []; let n = b.length; do { const x = n & 127; n >>= 7; l.push(n ? x | 128 : x); } while (n); return new Uint8Array([t, ...l, ...b]); };
  function voie(url, ecoute, F) {
    const w = new WebSocket(url, 'mqtt'); let buf = new Uint8Array(0), ping = 0; w.binaryType = 'arraybuffer';
    const envoie = b => { if (w.readyState === 1) w.send(b); }, V = { pret: false, dit: (s, m) => { if (V.pret) envoie(paquet(48, [...txt(s), ...enc.encode(m)])); }, fin: () => { envoie(paquet(224, [])); w.close(); } };
    w.onopen = () => envoie(paquet(16, [...txt('MQTT'), 4, 2, 0, 40, ...txt('panache' + jeton())]));
    w.onclose = () => { clearInterval(ping); V.pret = false; F.perdu(); };
    w.onmessage = e => {
      const a = new Uint8Array(e.data), n = new Uint8Array(buf.length + a.length); n.set(buf); n.set(a, buf.length); buf = n;
      for (;;) {
        let i = 1, l = 0, k = 1, x; do { if (i >= buf.length) return; x = buf[i++]; l += (x & 127) * k; k *= 128; } while (x & 128 && i < 5);
        if (l > 65536) { w.close(); return; } if (buf.length < i + l) return; const t = buf[0] >> 4, p = buf.slice(i, i + l); buf = buf.slice(i + l);
        if (t === 2) { if (p[1]) { w.close(); return; } envoie(paquet(130, [0, 1, ...txt(ecoute), 0])); ping = setInterval(() => envoie(paquet(192, [])), 25000); }
        else if (t === 9) { V.pret = true; F.pret(); } else if (t === 3) { let m = null; try { m = JSON.parse(dec.decode(p.slice(2 + (p[0] << 8 | p[1])))); } catch (y) { /* illisible */ } if (m && typeof m === 'object') F.recu(m); }
      }
    };
    return V;
  }
  function relais(ecoute, F) {                                    // toutes les voies à la fois ; perdu seulement si aucune ne répond pendant 9 s
    const V = [], attentes = new Set(); let fini = false, dit1 = false, n = 0, bas = Date.now();
    const ouvre = i => { V[i] = voie(RELAIS[i].url, ecoute, { recu: m => { if (!fini) F.recu(m); }, pret: () => { if (!dit1 && !fini) { dit1 = true; F.pret(); } }, perdu: () => { if (!fini) { const t = setTimeout(() => { attentes.delete(t); if (!fini) ouvre(i); }, 2500); attentes.add(t); } } }); };
    const arrete = () => { fini = true; clearInterval(garde); for (const t of attentes) clearTimeout(t); };
    const garde = setInterval(() => { if (V.some(v => v.pret)) bas = Date.now(); else if (Date.now() - bas > 9000) { arrete(); for (const v of V) v.fin(); F.perdu(); } }, 500);
    RELAIS.forEach((r, i) => ouvre(i));
    return { dit: (s, m, touches) => { const j = JSON.stringify(m); if (touches) n++; V.forEach((v, i) => { if (!touches || n % RELAIS[i].pas === 0) v.dit(s, j); }); }, fin: () => { arrete(); setTimeout(() => { for (const v of V) v.fin(); }, 60); } };
  }
  const jeton = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), v => v.toString(36)).join('');
  // Connexion par le relais, avec la même forme qu'une connexion directe. dit(m) envoie à l'autre
  function lien(dit) {
    const F = {}, vus = new Set(); let vu = Date.now(), n = 0; const con = { open: true, relais: true, on: (k, f) => { F[k] = f; }, close: () => { if (!con.open) return; dit({ _: 'fin' }); fini(); },
      send: m => { if (m.t === 'in') dit(m, true); else dit({ ...m, _k: ++n }); },   // chaque envoi de touches répète les précédentes ; le reste est numéroté, car il arrive par deux chemins
      recu: m => { vu = Date.now(); if (m._ === 'fin') fini(); else if (m._k) { if (!vus.has(m._k)) { vus.add(m._k); delete m._k; if (F.data) F.data(m); } } else if (!m._ && F.data) F.data(m); }, ouvre: () => F.open() };
    const fini = () => { if (!con.open) return; con.open = false; clearInterval(bat); if (F.close) F.close(); };
    const bat = setInterval(() => { dit({ _: 'la' }); if (Date.now() - vu > 10000) fini(); }, 2500); return con;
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
    let lui = null, con = null; const R = relais(sujet(code) + 'h', {
      pret, perdu: () => { if (con) con.close(); barre = true; avis(); panne('Service de mise en relation injoignable.'); },
      recu: q => {
        if (s.fini || typeof q.s !== 'string' || !/^[a-z0-9]{4,20}$/.test(q.s) || !q.m || typeof q.m !== 'object') return;
        if (q.m._ === 'salut') { if (Net.con && Net.con.open && q.s !== lui) return; const deja = q.s === lui; lui = q.s; R.dit(sujet(code) + lui, { _: 'ouvert' }); if (deja) return; con = lien((m, x) => R.dit(sujet(code) + q.s, m, x)); s.fins.push(con.close); prend(con); con.ouvre(); }
        else if (q.s === lui && con) con.recu(q.m);
      } });
    s.fins.push(() => R.fin());
  };

  Net.join = (code, h) => {
    code = code.toUpperCase(); if (window.PANACHE_LAN) return local('g', code, h);
    const s = seance(), id = jeton(); let secours = false, p = null, raison = MUET; const ouvert = () => Net.con && Net.con.open;
    const passe = () => {                                         // la voie directe n'a rien donné : relais
      if (secours || s.fini || ouvert()) return; secours = true; if (h.info) h.info('Connexion directe impossible, passage par le relais…'); if (p) p.destroy();
      let con = null, appel = 0, joint = false; const dit = (m, x) => R.dit(sujet(code) + 'h', { s: id, m }, x), stop = () => clearInterval(appel);
      const R = relais(sujet(code) + id, {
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
