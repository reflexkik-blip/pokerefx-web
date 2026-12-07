/* PokerEFX — "Jugar con amigos": free play-money No-Limit Hold'em rooms (jugar/).
   Networking: Supabase Realtime (broadcast + presence) on channel "fpx-room-<CODE>"; no database tables.
   The room creator's browser is the dealer (host): it runs holdem.js, broadcasts the public table view and sends every
   player their hole cards encrypted with AES-GCM under an ECDH P-256 key shared only with that player. Player actions
   and requests travel encrypted with the same key, so nobody can act for someone else. If the host leaves, the next
   seated player takes over (the hand in progress is cancelled and its chips returned).
   Play chips only: no real money, nothing to buy, nothing to win. */
(function () {
  'use strict';
  const EN = document.documentElement.lang === 'en';
  const SB_URL = 'https://mbbjgprfkmmysjhpyjas.supabase.co', SB_KEY = 'sb_publishable_WybvVuZs_IGCGV1IzgX6uQ_hbfUSTXa';
  const H = window.FPH;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => (Math.round(n) || 0).toLocaleString(EN ? 'en-US' : 'es-ES');
  const AV = ['🦊', '🐻', '🐼', '🐯', '🦁', '🐸', '🐙', '🦉', '🐺', '🦄', '🐲', '🐵', '🐧', '🦈', '🐝', '🦖'];
  const BOTN = ['Bot Ana', 'Bot Leo', 'Bot Sara', 'Bot Max', 'Bot Iris', 'Bot Hugo', 'Bot Nora', 'Bot Teo'];

  const S = EN ? {
    create: 'Create a room', join: 'Join a room', code: 'Room code', joinBtn: 'Join', nick: 'Your name', avatar: 'Avatar',
    mode: 'Game type', cash: 'Free game (rebuys)', tourney: 'Tournament (blinds go up)', chips: 'Starting chips', blinds: 'Blinds',
    levels: 'Blinds go up every', min: 'min', ante: 'Big blind ante', timer: 'Time per decision', noLimit: 'No limit', sec: 's',
    seats: 'Max players', approve: 'I approve each player who sits', createBtn: 'Create room and get the link',
    invite: 'Invite your friends', copy: 'Copy link', copied: 'Copied!', share: 'Share', whatsapp: 'WhatsApp',
    sit: 'Sit here', waitHost: 'Connecting to the room…', noHost: 'This room is not open. Ask your friend for a new link or create your own.',
    start: 'Start game', pause: 'Pause', resume: 'Resume', addBot: 'Add bot', endGame: 'Close room', leave: 'Leave room',
    stand: 'Stand up', sitOut: 'Sit out next hand', outNext: 'You will sit out after this hand.', stay: 'Keep playing', back: 'I\'m back', rebuy: 'Rebuy', show: 'Show cards',
    fold: 'Fold', check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise to', allin: 'All-in', pot: 'Pot', half: '½ pot', tq: '¾ pot',
    yourTurn: 'Your turn', waiting: 'Waiting for players… (2 needed)', hostWait: 'Press «Start game» when everyone is seated.',
    paused: 'Game paused by the host', nextHand: 'Next hand in', wins: 'wins', with: 'with', host: 'host', you: 'you', away: 'away', out: 'sitting out',
    chat: 'Chat', log: 'Hand history', players: 'Players', send: 'Send', say: 'Write a message…', kick: 'Remove', kickedMsg: 'The host removed you from the table. You can keep watching.', approveBtn: 'Accept', deny: 'Deny',
    pending: 'wants to sit', levelUp: 'Blinds up', nextHandUp: 'up next hand', level: 'Level', winner: 'Tournament winner', rematch: 'Rematch', net: 'Result', buyins: 'Buy-ins',
    spect: 'You are watching. Click an empty seat to sit.', full: 'The table is full: you are watching.', sound: 'Sound', hostLeft: 'The host left: you are now the host.',
    newHost: 'is now the host', closed: 'The host closed the room.', handNo: 'Hand', board: 'Board', street: ['Preflop', 'Flop', 'Turn', 'River'],
    acts: { sb: 'small blind', bb: 'big blind', ante: 'ante', fold: 'folds', check: 'checks', call: 'calls', bet: 'bets', raise: 'raises to', allin: 'all-in', return: 'gets back' },
    pendingSeat: 'Waiting for the host to accept you…', approveOn: 'approval', chipsOnly: 'Play chips only: no real money. 18+.',
    yourCards: 'Your cards', noRoom: 'Invalid room code', rules: 'No-Limit Texas Hold\'em', bbLabel: 'bb', mustName: 'Write your name first',
    dup: 'Someone else is using your player in this room: you joined as a new player.', copyCode: 'Room', hostTag: 'Host', busted: 'No chips', elim: 'Out', stackCol: 'Chips', needTwo: 'Waiting for at least 2 active players (with chips and not sitting out)…'
  } : {
    create: 'Crear una sala', join: 'Entrar en una sala', code: 'Código de la sala', joinBtn: 'Entrar', nick: 'Tu nombre', avatar: 'Avatar',
    mode: 'Tipo de partida', cash: 'Partida libre (con recompras)', tourney: 'Torneo (suben las ciegas)', chips: 'Fichas iniciales', blinds: 'Ciegas',
    levels: 'Las ciegas suben cada', min: 'min', ante: 'Ante de la ciega grande', timer: 'Tiempo por decisión', noLimit: 'Sin límite', sec: 's',
    seats: 'Jugadores máximos', approve: 'Apruebo a cada jugador que se sienta', createBtn: 'Crear sala y obtener el enlace',
    invite: 'Invita a tus amigos', copy: 'Copiar enlace', copied: '¡Copiado!', share: 'Compartir', whatsapp: 'WhatsApp',
    sit: 'Sentarse', waitHost: 'Conectando con la sala…', noHost: 'Esta sala no está abierta. Pide a tu amigo un enlace nuevo o crea la tuya.',
    start: 'Empezar la partida', pause: 'Pausar', resume: 'Reanudar', addBot: 'Añadir bot', endGame: 'Cerrar la sala', leave: 'Salir de la sala',
    stand: 'Levantarse', sitOut: 'Ausente la próxima mano', outNext: 'Te sentarás fuera al acabar esta mano.', stay: 'Seguir jugando', back: 'Vuelvo a jugar', rebuy: 'Recomprar', show: 'Enseñar cartas',
    fold: 'Fold', check: 'Pasar', call: 'Pagar', bet: 'Apostar', raise: 'Subir a', allin: 'All-in', pot: 'Bote', half: '½ bote', tq: '¾ bote',
    yourTurn: 'Te toca', waiting: 'Esperando jugadores… (hacen falta 2)', hostWait: 'Pulsa «Empezar la partida» cuando estéis todos sentados.',
    paused: 'Partida pausada por el anfitrión', nextHand: 'Siguiente mano en', wins: 'gana', with: 'con', host: 'anfitrión', you: 'tú', away: 'ausente', out: 'ausente',
    chat: 'Chat', log: 'Historial', players: 'Jugadores', send: 'Enviar', say: 'Escribe un mensaje…', kick: 'Echar', kickedMsg: 'El anfitrión te ha sacado de la mesa. Puedes seguir mirando.', approveBtn: 'Aceptar', deny: 'Rechazar',
    pending: 'quiere sentarse', levelUp: 'Suben las ciegas', nextHandUp: 'suben en la próxima mano', level: 'Nivel', winner: 'Ganador del torneo', rematch: 'Revancha', net: 'Resultado', buyins: 'Compras',
    spect: 'Estás mirando. Pulsa un asiento libre para sentarte.', full: 'La mesa está llena: estás mirando.', sound: 'Sonido', hostLeft: 'El anfitrión se ha ido: ahora diriges tú la sala.',
    newHost: 'es ahora el anfitrión', closed: 'El anfitrión ha cerrado la sala.', handNo: 'Mano', board: 'Mesa', street: ['Preflop', 'Flop', 'Turn', 'River'],
    acts: { sb: 'ciega pequeña', bb: 'ciega grande', ante: 'ante', fold: 'se retira', check: 'pasa', call: 'paga', bet: 'apuesta', raise: 'sube a', allin: 'all-in', return: 'recupera' },
    pendingSeat: 'Esperando a que el anfitrión te acepte…', approveOn: 'aprobación', chipsOnly: 'Solo fichas de juego: no se juega dinero. +18.',
    yourCards: 'Tus cartas', noRoom: 'Código de sala no válido', rules: 'Texas Hold\'em sin límite', bbLabel: 'bb', mustName: 'Escribe primero tu nombre',
    dup: 'Otra persona usa tu jugador en esta sala: has entrado como jugador nuevo.', copyCode: 'Sala', hostTag: 'Anfitrión', busted: 'Sin fichas', elim: 'Eliminado', stackCol: 'Fichas', needTwo: 'Esperando a que haya al menos 2 jugadores activos (con fichas y no ausentes)…'
  };

  // ---------------- storage / identity ----------------
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('fpx.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
               set: (k, v) => { try { localStorage.setItem('fpx.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
  const SS = { get: (k, d) => { try { const v = sessionStorage.getItem('fpx.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
               set: (k, v) => { try { sessionStorage.setItem('fpx.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
  const rid = n => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint32Array(n); crypto.getRandomValues(a); return Array.from(a, x => A[x % A.length]).join(''); };

  // ---------------- crypto ----------------
  const SUB = crypto.subtle;
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function myKeys(code) {
    const st = SS.get('key.' + code);
    if (st) { try { return { id: st.id, priv: await SUB.importKey('jwk', st.priv, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']), pub: st.pub }; } catch (e) { /* regenerate */ } }
    return newKeys(code);
  }
  async function newKeys(code) {
    const kp = await SUB.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
    const pub = await SUB.exportKey('jwk', kp.publicKey), priv = await SUB.exportKey('jwk', kp.privateKey);
    const id = 'u' + rid(10);
    SS.set('key.' + code, { id, pub, priv });
    return { id, priv: kp.privateKey, pub };
  }
  const shared = {};
  async function sharedKey(priv, pubJwk) {
    const k = JSON.stringify(pubJwk); if (shared[k]) return shared[k];
    const pub = await SUB.importKey('jwk', pubJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    return (shared[k] = await SUB.deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
  }
  async function enc(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await SUB.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(obj))); return { iv: b64(iv), ct: b64(ct) }; }
  async function dec(key, m) { const pt = await SUB.decrypt({ name: 'AES-GCM', iv: unb64(m.iv) }, key, unb64(m.ct)); return JSON.parse(new TextDecoder().decode(pt)); }

  // ---------------- sound ----------------
  let AC = null, soundOn = LS.get('sound', true);
  function beep(f, d, v) { if (!soundOn) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = f; g.gain.value = v || 0.05; o.connect(g); g.connect(AC.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch (e) { /* no audio */ } }
  const SND = { turn: () => { beep(660, 0.15); setTimeout(() => beep(880, 0.2), 140); }, chip: () => beep(1200, 0.06, 0.03), win: () => { beep(523, 0.15); setTimeout(() => beep(659, 0.15), 120); setTimeout(() => beep(784, 0.3), 240); } };

  // ---------------- app state ----------------
  const app = { code: null, me: null, keys: null, ch: null, isHost: false, hostKey: null, st: null, cards: null, cardsHand: 0, offset: 0, lastRev: -1,
                hostSeenAt: 0, joinedAt: 0, seq: 0, logTab: 'chat', notes: [], migrated: false };
  const root = document.getElementById('pk-app');
  if (!root || !H) return;

  // ================= HOST =================
  const host = { T: null, meta: null, rev: 0, timer: null, pubTimer: null, keys: {}, seqs: {}, deadline: 0, nextAt: 0, timeouts: {}, shown: {}, botAt: 0, lastLevelAt: 0 };

  function hostInit(cfg, me, restored) {
    app.isHost = true;
    if (restored) { host.T = restored.T; host.meta = restored.meta; host.meta.hostId = me.id; host.meta.hostPub = app.keys.pub; }
    else {
      host.T = H.newTable({ seats: cfg.seats, sb: cfg.sb, bb: cfg.bb, ante: cfg.ante ? cfg.bb : 0, bbAnte: true, stack: cfg.stack });
      host.meta = { code: app.code, hostId: me.id, hostPub: app.keys.pub, cfg, players: {}, started: false, paused: false, level: 1, levelEndsAt: 0, chat: [], pending: [], over: null, out: [] };
    }
    host.meta.players[me.id] = Object.assign(host.meta.players[me.id] || { buyins: 0 }, { name: me.name, av: me.av, pub: app.keys.pub, online: true });
    if (!restored) hostSit(me.id, 0);
    if (restored && host.T.hand && !host.T.hand.done) setDeadline(); // resume the turn clock (and bot turns) after a reload
    clearInterval(host.timer); host.timer = setInterval(hostTick, 400);
    hostPublish();
  }
  function hostSave() { try { sessionStorage.setItem('fpx.host.' + app.code, JSON.stringify({ T: host.T, meta: host.meta })); } catch (e) { /* ignore */ } }
  function seatOf(id) { return host.T.seats.findIndex(s => s && s.id === id); }

  function hostPublish() {
    clearTimeout(host.pubTimer);
    host.pubTimer = setTimeout(async () => {
      host.rev = Math.max(host.rev + 1, Date.now()); host.lastPub = Date.now();
      const v = H.view(host.T);
      if (v.hand && !v.hand.done && v.hand.toAct >= 0) v.hand.legal = H.legal(host.T, v.hand.toAct);
      if (v.hand && host.shown[v.hand.no]) { v.hand.shown = Object.assign({}, v.hand.shown || {}, host.shown[v.hand.no]); }
      const meta = Object.assign({}, host.meta, { players: {} });
      for (const id in host.meta.players) { const p = host.meta.players[id]; meta.players[id] = { name: p.name, av: p.av, pub: p.pub, buyins: p.buyins, online: p.online, bot: p.bot, leaving: p.leaving }; }
      const msg = { rev: host.rev, now: Date.now(), meta, v, deadline: host.deadline, nextAt: host.nextAt };
      onState(msg, true);
      send('state', msg);
      hostSave();
      await hostSendCards();
    }, 30);
  }
  async function hostSendCards() {
    const Hd = host.T.hand; if (!Hd) return;
    for (const j of Hd.order) {
      const s = host.T.seats[j], P = Hd.pl[j]; if (!s || !P || s.bot) continue;
      const key = 'c' + Hd.no + '.' + s.id;
      if (s.id === app.me.id) { if (app.cardsHand !== Hd.no) { app.cards = P.cards.map(H.cardStr); app.cardsHand = Hd.no; render(); } continue; }
      if (host.keys[key]) continue;
      const pl = host.meta.players[s.id]; if (!pl || !pl.pub) continue;
      try { const k = await sharedKey(app.keys.priv, pl.pub); send('priv', Object.assign({ to: s.id, hand: Hd.no }, await enc(k, { hand: Hd.no, cards: P.cards.map(H.cardStr) }))); host.keys[key] = 1; } catch (e) { /* bad key */ }
    }
  }
  function hostResend(id) { for (const k in host.keys) if (k.endsWith('.' + id)) delete host.keys[k]; hostSendCards(); }

  function hostStartHand() {
    const T = host.T, M = host.meta;
    for (let i = 0; i < T.seats.length; i++) { const s = T.seats[i]; if (!s) continue; const p = M.players[s.id];
      if (p && p.leaving) { T.seats[i] = null; p.leaving = false; continue; }
      if (s.sitOutNext) { s.sitOut = true; s.sitOutNext = false; } }
    if (M.cfg.mode === 'torneo') {
      const alive = T.seats.filter(s => s && s.stack > 0);
      if (M.started && alive.length === 1) { M.over = { winner: alive[0].id }; M.started = false; host.deadline = 0; hostPublish(); return; }
      for (const s of T.seats) if (s && s.stack === 0 && !M.out.includes(s.id)) M.out.push(s.id);
    }
    if (!H.canStart(T)) { host.nextAt = 0; hostPublish(); return; }
    H.startHand(T);
    host.nextAt = 0; setDeadline(); hostPublish(); SND.chip();
  }
  function setDeadline() {
    const Hd = host.T.hand, cfg = host.meta.cfg;
    if (!Hd || Hd.done || Hd.toAct < 0) { host.deadline = 0; return; }
    const s = host.T.seats[Hd.toAct]; const p = host.meta.players[s.id];
    let t = cfg.timer ? cfg.timer * 1000 : 0;
    if (s.sitOut || s.away || (p && !p.online && !s.bot)) t = Math.min(t || 20000, 3000);
    if (s.bot) t = 0;
    host.deadline = t ? Date.now() + t : 0;
    host.botAt = s.bot ? Date.now() + (botsOnly() ? 250 : 700 + Math.random() * 900) : 0;
  }
  function botsOnly() { return host.T.seats.every(x => !x || x.bot || x.stack === 0); }
  function hostAct(seat, a) {
    const T = host.T, Hd = T.hand; if (!Hd || Hd.done || Hd.toAct !== seat) return false;
    const ok = H.act(T, seat, a); if (!ok) return false;
    const s = T.seats[seat]; if (s && !a.auto) host.timeouts[s.id] = 0;
    if (Hd.done) { host.deadline = 0; host.nextAt = Date.now() + (botsOnly() ? 1500 : Hd.result && Hd.result.showdown ? 6500 : 3500); afterHand(); }
    else setDeadline();
    hostPublish(); return true;
  }
  function afterHand() {
    const T = host.T, M = host.meta;
    if (M.cfg.mode === 'torneo') { for (const s of T.seats) if (s && s.stack === 0 && !M.out.includes(s.id)) M.out.push(s.id); const alive = T.seats.filter(s => s && s.stack > 0); if (alive.length === 1 && M.started) { M.over = { winner: alive[0].id }; M.started = false; host.nextAt = 0; } }
  }
  function hostTick() {
    const T = host.T, M = host.meta, now = Date.now(); if (!T) return;
    if (now - (host.lastPub || 0) > 4000) hostPublish();
    const Hd = T.hand;
    if (M.paused) return;
    if (Hd && !Hd.done) {
      const s = T.seats[Hd.toAct];
      if (s && s.bot && !host.botAt) host.botAt = now + 700;
      if (s && s.bot && now >= host.botAt) { host.botAt = 0; const seat = Hd.toAct; let ok = false; try { ok = hostAct(seat, botDecide(seat)); } catch (e) { /* fall back below */ }
        if (!ok && Hd.toAct === seat && !Hd.done) { const L = H.legal(T, seat); if (L) hostAct(seat, { t: L.check ? 'check' : 'fold' }); }
        return; }
      if (host.deadline && now >= host.deadline) {
        const L = H.legal(T, Hd.toAct); if (!L) return;
        if (s && !s.bot) { host.timeouts[s.id] = (host.timeouts[s.id] || 0) + 1; if (host.timeouts[s.id] >= 2) s.sitOut = true; }
        hostAct(Hd.toAct, { t: L.check ? 'check' : 'fold', auto: true });
      }
      return;
    }
    if (M.started && M.cfg.mode === 'torneo' && M.levelEndsAt && now >= M.levelEndsAt && (!Hd || Hd.done)) {
      M.level++; const f = 1.5; const nice = x => { const p = Math.pow(10, Math.floor(Math.log10(x))); const m = x / p; return Math.round((m < 1.5 ? 1 : m < 2.25 ? 2 : m < 3.5 ? 3 : m < 4.5 ? 4 : m < 7 ? 5 : 8) * p); };
      T.cfg.bb = nice(T.cfg.bb * f); T.cfg.sb = Math.max(1, Math.floor(T.cfg.bb / 2)); if (M.cfg.ante) T.cfg.ante = T.cfg.bb;
      M.levelEndsAt = now + M.cfg.levelMins * 60000; M.chat.push({ sys: 1, txt: 'lvl', v: [T.cfg.sb, T.cfg.bb], ts: now }); trimChat(); hostPublish();
    }
    if (M.started && !M.over && (!Hd || Hd.done)) {
      if (!host.nextAt) host.nextAt = now + (Hd ? 3000 : 1500);
      if (now >= host.nextAt) hostStartHand();
    }
  }
  function trimChat() { if (host.meta.chat.length > 40) host.meta.chat.splice(0, host.meta.chat.length - 40); }

  function hostSit(id, seat, buy) {
    const T = host.T, M = host.meta, p = M.players[id]; if (!p) return;
    if (seatOf(id) >= 0 || (M.kicked || []).includes(id)) return;
    if (seat == null || seat < 0 || seat >= T.seats.length || T.seats[seat]) seat = T.seats.findIndex(s => !s); if (seat < 0) return;
    if (M.cfg.mode === 'torneo' && M.started) return; // no late registration
    T.seats[seat] = { id, name: p.name, av: p.av, stack: M.cfg.stack, bot: !!p.bot };
    p.buyins = (p.buyins || 0) + 1; p.leaving = false;
    M.pending = M.pending.filter(x => x.id !== id);
  }
  async function hostReq(id, r) {
    const T = host.T, M = host.meta, p = M.players[id]; if (!p) return;
    const seat = seatOf(id);
    switch (r.k) {
      case 'act': if (!(seat >= 0 && T.hand && T.hand.no === r.hand && hostAct(seat, { t: r.t, to: r.to }))) hostPublish(); return;
      case 'sit':
        if (seat >= 0) return;
        if ((M.kicked || []).includes(id)) break;
        if (M.cfg.approve && id !== M.hostId && !p.ok) { if (!M.pending.some(x => x.id === id)) M.pending.push({ id, seat: r.seat }); break; }
        hostSit(id, r.seat); break;
      case 'stand': if (seat >= 0) { const Hd = T.hand; if (Hd && !Hd.done && Hd.pl[seat] && !Hd.pl[seat].folded) { if (Hd.toAct === seat) hostAct(seat, { t: 'fold' }); p.leaving = true; T.seats[seat].sitOut = true; } else T.seats[seat] = null; } break;
      case 'sitout': if (seat >= 0) { const Hd = T.hand; if (Hd && !Hd.done && Hd.pl[seat] && !Hd.pl[seat].folded) T.seats[seat].sitOutNext = true; else T.seats[seat].sitOut = true; } break;
      case 'back': if (seat >= 0) { T.seats[seat].sitOut = false; T.seats[seat].sitOutNext = false; host.timeouts[id] = 0; } break;
      case 'rebuy': if (seat >= 0 && M.cfg.mode !== 'torneo' && M.cfg.rebuy !== false && T.seats[seat].stack === 0 && (!T.hand || T.hand.done || !T.hand.pl[seat])) { T.seats[seat].stack = M.cfg.stack; p.buyins++; T.seats[seat].sitOut = false; } break;
      case 'show': if (seat >= 0 && T.hand && T.hand.done && T.hand.pl[seat]) { (host.shown[T.hand.no] = host.shown[T.hand.no] || {})[seat] = T.hand.pl[seat].cards.map(H.cardStr); } break;
      case 'cards': hostResend(id); return;
      case 'chat': { const txt = String(r.txt || '').slice(0, 200).trim(); if (!txt) return; M.chat.push({ id, txt, ts: Date.now() }); trimChat(); break; }
      default: return;
    }
    if (T.hand && !T.hand.done) setDeadline();
    hostPublish();
  }
  function hostCmd(c, arg) {   // host-only buttons
    const T = host.T, M = host.meta;
    if (c === 'start') { M.started = true; M.over = null; M.paused = false; if (M.cfg.mode === 'torneo') { M.levelEndsAt = Date.now() + M.cfg.levelMins * 60000; M.out = []; } host.nextAt = Date.now() + 1200; }
    if (c === 'pause') { M.paused = !M.paused; if (!M.paused) setDeadline(); else host.deadline = 0; }
    if (c === 'bot') { const used = new Set(Object.values(M.players).map(p => p.name)); const nm = BOTN.find(n => !used.has(n)) || 'Bot ' + rid(2); const id = 'bot-' + rid(6);
      M.players[id] = { name: nm, av: '🤖', bot: true, buyins: 0, online: true }; hostSit(id, -1); }
    if (c === 'kick') { M.kicked = M.kicked || []; if (arg !== M.hostId && !M.kicked.includes(arg)) M.kicked.push(arg); const seat = seatOf(arg); if (seat >= 0) { const Hd = T.hand; if (Hd && !Hd.done && Hd.pl[seat] && !Hd.pl[seat].folded) { M.players[arg].leaving = true; T.seats[seat].sitOut = true; if (Hd.toAct === seat) hostAct(seat, { t: 'fold' }); } else T.seats[seat] = null; } M.pending = M.pending.filter(x => x.id !== arg); }
    if (c === 'approve') { const p = M.players[arg]; const pend = M.pending.find(x => x.id === arg); if (p) { p.ok = true; hostSit(arg, pend ? pend.seat : -1); } }
    if (c === 'deny') M.pending = M.pending.filter(x => x.id !== arg);
    if (c === 'rematch') { for (const s of T.seats) if (s) s.stack = M.cfg.stack; T.cfg.sb = M.cfg.sb; T.cfg.bb = M.cfg.bb; T.cfg.ante = M.cfg.ante ? M.cfg.bb : 0; M.level = 1; M.over = null; T.hand = null; hostCmd('start'); return; }
    if (c === 'close') { send('closed', {}); sessionStorage.removeItem('fpx.host.' + app.code); location.href = location.pathname; return; }
    if (T.hand && !T.hand.done) setDeadline();
    hostPublish();
  }

  // simple bot: preflop hand score + postflop made hand vs pot odds, a little randomness
  function botDecide(seat) {
    const T = host.T, Hd = T.hand, L = H.legal(T, seat), P = Hd.pl[seat]; const R = Math.random();
    const c = P.cards, r1 = c[0] >> 2, r2 = c[1] >> 2, hi = Math.max(r1, r2), lo = Math.min(r1, r2), suited = (c[0] & 3) === (c[1] & 3);
    let st;
    if (Hd.street === 0) { st = (r1 === r2 ? 0.5 + r1 / 24 : (hi + lo) / 26 + (suited ? 0.06 : 0) - (hi - lo > 4 ? 0.08 : 0)); }
    else { const sc = H.evalCards(c.concat(Hd.board)), cat = sc >> 20; const boardCat = Hd.board.length >= 5 ? H.evalCards(Hd.board) >> 20 : -1;
      st = [0.15, 0.45, 0.68, 0.8, 0.86, 0.9, 0.95, 0.99, 1][cat]; if (cat === 1) { const pr = (sc >> 12) & 15; const top = Math.max(...Hd.board.map(x => x >> 2)); if (pr >= top) st += 0.15; else if (pr < 6) st -= 0.12; }
      if (boardCat >= cat) st = 0.2; }
    const pot = L.pot, call = L.call, odds = call ? call / (pot + call) : 0;
    const raiseTo = f => ({ t: 'raise', to: Math.round(Math.max(L.minTo, Math.min(L.maxTo, (Hd.curBet || 0) + f * (pot + call)))) });
    if (L.raise && st > 0.82 && R < 0.75) return raiseTo(0.6 + Math.random() * 0.5);
    if (L.raise && st > 0.6 && R < 0.3) return raiseTo(0.5);
    if (L.check) { if (L.raise && R < 0.12 && Hd.street > 0) return raiseTo(0.45); return { t: 'check' }; }
    if (st - 0.1 > odds || (st > 0.35 && odds < 0.2) || R < 0.06) return { t: 'call' };
    return { t: 'fold' };
  }

  // host migration: rebuild the table from the last public state
  function takeOver() {
    const st = app.st; if (!st) return;
    app.migrated = true;
    const v = st.v, M = JSON.parse(JSON.stringify(st.meta));
    const T = H.newTable(Object.assign({}, v.cfg)); T.button = v.button; T.handNo = v.handNo;
    T.seats = v.seats.map(s => s && { id: s.id, name: s.name, av: s.av, stack: s.stack, sitOut: s.sitOut, bot: s.bot });
    if (v.hand && !v.hand.done) for (const j in v.hand.pl) { if (T.seats[j]) T.seats[j].stack += v.hand.pl[j].total; }
    T.hand = null;
    const old = M.hostId; if (M.players[old]) M.players[old].online = false;
    M.chat.push({ sys: 1, txt: 'host', id: app.me.id, ts: Date.now() });
    hostInit(null, app.me, { T, meta: M });
    note(S.hostLeft);
  }

  // ================= NETWORK =================
  let sbClient = null;
  function send(ev, payload) { if (app.ch) app.ch.send({ type: 'broadcast', event: ev, payload }); }
  // sit, re-announcing ourselves and retrying if the host had not registered us yet (first click right after joining)
  function trySit(seat, n) {
    if (n > 0 && !app.isHost) hello();
    request({ k: 'sit', seat });
    setTimeout(() => { const st = app.st; if (!st || n >= 3) return; const M = st.meta;
      const seated = st.v.seats.some(x => x && x.id === app.me.id), waiting = (M.pending || []).some(x => x.id === app.me.id) || (M.kicked || []).includes(app.me.id);
      if (!seated && !waiting) trySit(seat, n + 1); }, 2000);
  }
  async function request(r) {
    r.seq = Date.now() * 100 + (++app.seq % 100);
    if (app.isHost) return hostReq(app.me.id, r);
    const st = app.st; if (!st || !st.meta.hostPub) return;
    const k = await sharedKey(app.keys.priv, st.meta.hostPub);
    send('req', Object.assign({ id: app.me.id }, await enc(k, r)));
  }
  async function connect(code, asHost, cfg) {
    app.code = code;
    app.keys = await myKeys(code);
    app.me = { id: app.keys.id, name: LS.get('name', ''), av: LS.get('av', AV[0]) };
    if (!window.supabase) { root.innerHTML = '<p class="small">Error: Supabase</p>'; return; }
    sbClient = sbClient || window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });
    const ch = sbClient.channel('fpx-room-' + code, { config: { broadcast: { self: false }, presence: { key: app.me.id } } });
    app.ch = ch;
    ch.on('broadcast', { event: 'state' }, ({ payload }) => onState(payload));
    ch.on('broadcast', { event: 'priv' }, async ({ payload }) => {
      if (payload.to !== app.me.id || !app.st) return;
      try { const k = await sharedKey(app.keys.priv, app.st.meta.hostPub); const m = await dec(k, payload); app.cards = m.cards; app.cardsHand = m.hand; render(); } catch (e) { /* not for us */ }
    });
    ch.on('broadcast', { event: 'hello' }, ({ payload }) => { if (app.isHost) hostHello(payload); });
    ch.on('broadcast', { event: 'req' }, async ({ payload }) => {
      if (!app.isHost) return; const p = host.meta.players[payload.id]; if (!p || !p.pub) return;
      try { const k = await sharedKey(app.keys.priv, p.pub); const r = await dec(k, payload); if ((host.seqs[payload.id] || 0) >= r.seq) return; host.seqs[payload.id] = r.seq; hostReq(payload.id, r); } catch (e) { /* forged */ }
    });
    ch.on('broadcast', { event: 'closed' }, () => { if (!app.isHost) { app.closed = true; render(); } });
    ch.on('broadcast', { event: 'dup' }, async ({ payload }) => { if (payload.id === app.me.id && !app.isHost) { app.keys = await newKeys(code); app.me.id = app.keys.id; note(S.dup); hello(); } });
    ch.on('presence', { event: 'sync' }, () => {
      const ps = ch.presenceState(); const online = new Set(Object.keys(ps));
      if (app.isHost) { let ch2 = false; for (const id in host.meta.players) { const p = host.meta.players[id]; if (p.bot) continue; const on = online.has(id); if (p.online !== on) { p.online = on; ch2 = true; } }
        for (const s of host.T.seats) if (s && !s.bot) s.away = !online.has(s.id); if (ch2) { if (host.T.hand && !host.T.hand.done) setDeadline(); hostPublish(); } }
      else if (app.st && online.has(app.st.meta.hostId)) app.hostSeenAt = Date.now();
      app.online = online;
    });
    ch.subscribe(async status => {
      if (status !== 'SUBSCRIBED') return;
      await ch.track({ name: app.me.name, t: Date.now() });
      app.joinedAt = Date.now();
      if (asHost) { let restored = null; try { restored = JSON.parse(sessionStorage.getItem('fpx.host.' + code) || 'null'); } catch (e) { /* none */ } hostInit(cfg, app.me, restored); }
      else hello();
      render();
    });
    clearInterval(app.watch); app.watch = setInterval(watch, 1000);
    history.replaceState(null, '', location.pathname + '?sala=' + code);
    document.body.classList.add('pk-in-room');
    render();
  }
  function hello() { send('hello', { id: app.me.id, name: app.me.name, av: app.me.av, pub: app.keys.pub }); }
  function hostHello(m) {
    const M = host.meta; if (!m || !m.id || !m.pub) return;
    const name = String(m.name || '').slice(0, 18) || 'Jugador';
    const p = M.players[m.id];
    if (p && p.pub && JSON.stringify(p.pub) !== JSON.stringify(m.pub)) { send('dup', { id: m.id }); return; }
    M.players[m.id] = Object.assign(p || { buyins: 0 }, { name, av: AV.includes(m.av) ? m.av : AV[0], pub: m.pub, online: true });
    const seat = seatOf(m.id); if (seat >= 0) { host.T.seats[seat].name = name; host.T.seats[seat].away = false; }
    hostResend(m.id); hostPublish();
  }
  function watch() {
    if (!app.isHost && app.st && app.st.v.hand && !app.st.v.hand.done) { const v = app.st.v, ms = v.seats.findIndex(s => s && s.id === app.me.id);
      if (ms >= 0 && v.hand.pl[ms] && app.cardsHand !== v.hand.no && Date.now() - (app.askedCards || 0) > 3000 && Date.now() - (app.lastStateAt || 0) < 15000) { app.askedCards = Date.now(); request({ k: 'cards' }); } }
    if (app.isHost || !app.code || app.closed) { render(true); return; }
    const now = Date.now();
    if (!app.st) { if (now - app.joinedAt > 2500 && now - app.joinedAt < 9000 && (now / 1000 | 0) % 3 === 0) hello(); render(true); return; }
    const hostOnline = app.online && app.online.has(app.st.meta.hostId);
    if (!hostOnline && now - (app.lastStateAt || 0) > 12000) {
      // the lowest seat among online humans takes over
      const v = app.st.v; const cands = v.seats.map((s, i) => s && !s.bot && app.online && app.online.has(s.id) ? s.id : null).filter(Boolean);
      const pick = cands[0] || [...(app.online || [])].sort()[0];
      if (pick === app.me.id) takeOver();
    }
    render(true);
  }
  function onState(m, local) {
    if (!local && m.rev <= app.lastRev && app.st && m.meta.hostId === app.st.meta.hostId) return;
    if (!local && app.isHost) { if (m.meta.hostId !== app.me.id) { /* another host appeared: lowest id wins */ if (m.meta.hostId < app.me.id) { app.isHost = false; clearInterval(host.timer); } else return; } else return; }
    const prev = app.st;
    app.st = m; app.lastRev = m.rev; app.offset = m.now - Date.now(); app.lastStateAt = Date.now();
    if (prev && prev.meta.hostId !== m.meta.hostId && !local) { const p = m.meta.players[m.meta.hostId]; note((p ? p.name : '?') + ' ' + S.newHost); }
    if (!app.isHost && app.me && !m.meta.players[app.me.id] && app.ch) hello();
    // sounds
    const v = m.v, hd = v.hand, mySeat = v.seats.findIndex(s => s && s.id === app.me.id);
    if (hd && !hd.done && hd.toAct === mySeat && (!prev || !prev.v.hand || prev.v.hand.toAct !== mySeat || prev.v.hand.no !== hd.no)) SND.turn();
    if (hd && hd.done && prev && prev.v.hand && !prev.v.hand.done && hd.result && hd.result.won[mySeat]) SND.win();
    if (hd && app.cardsHand !== hd.no && mySeat >= 0 && !app.isHost) app.cards = null;
    render();
  }

  // ================= UI =================
  function note(t) { app.notes.push({ t, at: Date.now() }); render(); }
  const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
  function cardHTML(c, cls) { if (!c) return '<span class="pk-card pk-back ' + (cls || '') + '"></span>'; const r = c[0] === 'T' ? '10' : c[0], u = c[1];
    return '<span class="pk-card pk-' + u + ' ' + (cls || '') + '"><b>' + r + '</b><i>' + SUITS[u] + '</i></span>'; }

  function lobbyHTML() {
    const name = esc(LS.get('name', '')), av = LS.get('av', AV[0]), last = LS.get('cfg', {});
    const sel = (n, opts, val) => '<select name="' + n + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    return '<div class="pk-lobby">' +
      '<div class="pk-who card-x"><label class="pk-f"><span>' + S.nick + '</span><input id="pk-name" maxlength="18" value="' + name + '" autocomplete="nickname" placeholder="' + (EN ? 'e.g. Alex' : 'p. ej. Lucía') + '"></label>' +
      '<div class="pk-f"><span>' + S.avatar + '</span><div class="pk-avs">' + AV.map(a => '<button type="button" class="pk-av' + (a === av ? ' on' : '') + '" data-av="' + a + '">' + a + '</button>').join('') + '</div></div></div>' +
      '<div class="pk-two">' +
      '<form id="pk-create" class="card-x"><h2>' + S.create + '</h2>' +
      '<label class="pk-f"><span>' + S.mode + '</span>' + sel('mode', [['libre', S.cash], ['torneo', S.tourney]], last.mode || 'libre') + '</label>' +
      '<div class="pk-row"><label class="pk-f"><span>' + S.chips + '</span>' + sel('stack', [[1000, '1.000'], [1500, '1.500'], [2000, '2.000'], [5000, '5.000'], [10000, '10.000'], [20000, '20.000']].map(x => [x[0], EN ? x[1].replace('.', ',') : x[1]]), last.stack || 1500) + '</label>' +
      '<label class="pk-f"><span>' + S.blinds + '</span>' + sel('bl', [['5/10', '5/10'], ['10/20', '10/20'], ['25/50', '25/50'], ['50/100', '50/100'], ['100/200', '100/200']], last.bl || '10/20') + '</label></div>' +
      '<div class="pk-row"><label class="pk-f pk-tor"><span>' + S.levels + '</span>' + sel('levelMins', [[3, '3 ' + S.min], [5, '5 ' + S.min], [8, '8 ' + S.min], [10, '10 ' + S.min], [15, '15 ' + S.min]], last.levelMins || 8) + '</label>' +
      '<label class="pk-f"><span>' + S.timer + '</span>' + sel('timer', [[15, '15 ' + S.sec], [25, '25 ' + S.sec], [40, '40 ' + S.sec], [60, '60 ' + S.sec], [0, S.noLimit]], last.timer != null ? last.timer : 25) + '</label></div>' +
      '<div class="pk-row"><label class="pk-f"><span>' + S.seats + '</span>' + sel('seats', [[2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8'], [9, '9']], last.seats || 6) + '</label>' +
      '<label class="pk-chk"><input type="checkbox" name="ante"' + (last.ante ? ' checked' : '') + '> ' + S.ante + '</label></div>' +
      '<label class="pk-chk"><input type="checkbox" name="approve"' + (last.approve ? ' checked' : '') + '> ' + S.approve + '</label>' +
      '<button class="btn pri" type="submit">' + S.createBtn + '</button></form>' +
      '<form id="pk-join" class="card-x"><h2>' + S.join + '</h2><label class="pk-f"><span>' + S.code + '</span><input id="pk-code" maxlength="6" autocomplete="off" style="text-transform:uppercase;letter-spacing:.2em;font:600 1.3rem var(--mono)" placeholder="ABC123"></label>' +
      '<button class="btn" type="submit">' + S.joinBtn + '</button><p class="small" id="pk-jerr"></p><p class="small">' + S.chipsOnly + '</p></form></div></div>';
  }
  function bindLobby() {
    root.querySelectorAll('.pk-av').forEach(b => b.addEventListener('click', () => { LS.set('av', b.dataset.av); root.querySelectorAll('.pk-av').forEach(x => x.classList.toggle('on', x === b)); }));
    const nm = $('#pk-name'); nm.addEventListener('input', () => LS.set('name', nm.value.trim().slice(0, 18)));
    const form = $('#pk-create'); const tor = () => form.querySelector('.pk-tor').style.display = form.mode.value === 'torneo' ? '' : 'none'; tor(); form.mode.addEventListener('change', tor);
    form.addEventListener('submit', e => { e.preventDefault(); if (!nm.value.trim()) { nm.focus(); nm.placeholder = S.mustName; return; }
      const f = form; const [sb, bb] = f.bl.value.split('/').map(Number);
      const cfg = { mode: f.mode.value, stack: +f.stack.value, sb, bb, levelMins: +f.levelMins.value, timer: +f.timer.value, seats: +f.seats.value, ante: f.ante.checked, approve: f.approve.checked, rebuy: true };
      LS.set('cfg', { mode: cfg.mode, stack: cfg.stack, bl: f.bl.value, levelMins: cfg.levelMins, timer: cfg.timer, seats: cfg.seats, ante: cfg.ante, approve: cfg.approve });
      const code = rid(6); LS.set('host.' + code, 1); connect(code, true, cfg); });
    $('#pk-join').addEventListener('submit', e => { e.preventDefault(); const c = $('#pk-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!nm.value.trim()) { nm.focus(); nm.placeholder = S.mustName; return; }
      if (c.length !== 6) { $('#pk-jerr').textContent = S.noRoom; return; } connect(c, false); });
  }

  function seatPos(k, n) { const a = Math.PI / 2 + (2 * Math.PI * k) / n; return { x: 50 + 44 * Math.cos(a), y: 50 + 40 * Math.sin(a), bx: 50 + 27 * Math.cos(a), by: 50 + 24 * Math.sin(a) }; }

  function render(tickOnly) {
    if (!app.code) { if (!root.dataset.lobby) { root.dataset.lobby = 1; root.innerHTML = lobbyHTML(); bindLobby(); } return; }
    root.dataset.lobby = '';
    if (!app.st || app.closed) app.lastHTML = '';
    if (app.closed) { root.innerHTML = '<div class="card-x pk-msg"><p>' + S.closed + '</p><a class="btn" href="' + location.pathname + '">' + S.create + '</a></div>'; return; }
    const st = app.st;
    if (!st) { root.innerHTML = '<div class="card-x pk-msg"><p>' + (Date.now() - app.joinedAt > 9000 && app.joinedAt ? S.noHost : S.waitHost) + '</p>' + (Date.now() - app.joinedAt > 9000 && app.joinedAt ? '<a class="btn" href="' + location.pathname + '">' + S.create + '</a>' : '') + '</div>'; return; }
    if (tickOnly) { tickTimers(); return; }
    if (app.ptr) { app.pendingRender = true; return; }           // never rebuild under a finger / mouse button
    const html = tableHTML();
    if (html === app.lastHTML) { tickTimers(); return; }          // nothing visible changed (heartbeats)
    app.lastHTML = html;
    const focus = document.activeElement && document.activeElement.id; const chatVal = $('#pk-say') ? $('#pk-say').value : '';
    root.innerHTML = html; bindTable();
    if ($('#pk-say')) { $('#pk-say').value = chatVal; if (focus === 'pk-say') $('#pk-say').focus(); }
    const lg = $('#pk-feed'); if (lg) lg.scrollTop = lg.scrollHeight;
    tickTimers();
  }
  function now() { return Date.now() + app.offset; }
  function tickTimers() {
    const st = app.st; if (!st) return;
    const bar = $('#pk-tbar'); if (bar && st.deadline) { const cfg = st.meta.cfg; const tot = (cfg.timer || 20) * 1000; const left = Math.max(0, st.deadline - now()); bar.style.width = (100 * Math.min(1, left / tot)) + '%'; bar.classList.toggle('low', left < 5000); }
    const nx = $('#pk-next'); if (nx && st.nextAt) nx.textContent = S.nextHand + ' ' + Math.max(0, Math.ceil((st.nextAt - now()) / 1000)) + ' ' + S.sec;
    const lv = $('#pk-lvl'); if (lv && st.meta.levelEndsAt) { const s = Math.max(0, Math.round((st.meta.levelEndsAt - now()) / 1000)); lv.textContent = s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : S.nextHandUp; }
    app.notes = app.notes.filter(n => Date.now() - n.at < 6000);
    const nt = $('#pk-notes'); if (nt) nt.innerHTML = app.notes.map(n => '<div>' + esc(n.t) + '</div>').join('');
  }

  function logLine(e, v, M) {
    const nm = j => { const s = v.seats[j]; return s ? esc(s.name) : '?'; };
    if (e.a === 'street') return '<div class="pk-ls">— ' + S.street[e.v] + ': ' + e.board.map(c => cardHTML(c, 'pk-mini')).join('') + '</div>';
    if (e.a === 'win') return Object.keys(e.won).map(j => '<div><b>' + nm(j) + '</b> ' + S.wins + ' ' + fmt(e.won[j]) + '</div>').join('');
    const t = S.acts[e.a] || e.a; return '<div>' + nm(e.s) + ' ' + t + (e.v != null && e.a !== 'check' && e.a !== 'fold' ? ' ' + fmt(e.v) : '') + '</div>';
  }

  function tableHTML() {
    const st = app.st, v = st.v, M = st.meta, hd = v.hand, n = v.seats.length, cfg = M.cfg;
    const mySeat = v.seats.findIndex(s => s && s.id === app.me.id), meHost = M.hostId === app.me.id;
    const rot = mySeat >= 0 ? mySeat : 0;
    const link = location.origin + location.pathname + '?sala=' + app.code;
    let seats = '';
    for (let i = 0; i < n; i++) {
      const s = v.seats[i], k = (i - rot + n) % n, p = seatPos(k, n);
      if (!s) { seats += '<button class="pk-seat pk-empty" type="button" data-sit="' + i + '" style="left:' + p.x + '%;top:' + p.y + '%"' + (mySeat >= 0 || (cfg.mode === 'torneo' && M.started) || (M.kicked || []).includes(app.me.id) ? ' disabled' : '') + '>' + (mySeat >= 0 ? '' : S.sit) + '</button>'; continue; }
      const P = hd && hd.pl[i], acting = hd && !hd.done && hd.toAct === i, won = hd && hd.done && hd.result && hd.result.won[i];
      let cards = '';
      if (P && !P.folded) {
        if (i === mySeat && app.cards && app.cardsHand === hd.no) cards = app.cards.map(c => cardHTML(c, 'pk-mine')).join('');
        else if (hd.shown && hd.shown[i]) cards = hd.shown[i].map(c => cardHTML(c)).join('');
        else cards = cardHTML(null) + cardHTML(null);
      } else if (hd && hd.done && hd.shown && hd.shown[i]) cards = hd.shown[i].map(c => cardHTML(c)).join('');
      const best = hd && hd.done && hd.best && hd.best[i] != null ? '<span class="pk-best">' + H.handName(hd.best[i], EN ? 'en' : 'es') + '</span>' : '';
      const tags = (s.id === M.hostId ? '<span class="pk-tag">' + S.hostTag + '</span>' : '') + (s.stack === 0 && !(P && !hd.done) ? '<span class="pk-tag">' + (cfg.mode === 'torneo' && (M.out || []).includes(s.id) ? S.elim + ' · ' + (v.seats.filter(Boolean).length - M.out.indexOf(s.id)) + 'º' : S.busted) + '</span>' : s.sitOut ? '<span class="pk-tag">' + S.out + '</span>' : s.away ? '<span class="pk-tag">' + S.away + '</span>' : '');
      const dealer = v.button === i && hd ? '<span class="pk-dealer">D</span>' : '';
      seats += '<div class="pk-seat' + (acting ? ' act' : '') + (P && P.folded ? ' fold' : '') + (won ? ' won' : '') + (i === mySeat ? ' me' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%">' +
        '<div class="pk-cards">' + cards + '</div><div class="pk-plate"><span class="pk-ava">' + esc(s.av || '🙂') + '</span><span class="pk-nm">' + esc(s.name) + '</span><span class="pk-stk">' + (P && P.allin && !hd.done ? S.allin : fmt(s.stack)) + '</span>' + (acting && st.deadline ? '<span class="pk-tb"><i id="pk-tbar"></i></span>' : '') + '</div>' + tags + best + dealer +
        (won ? '<span class="pk-won">+' + fmt(won) + '</span>' : '') + '</div>';
      if (P && P.bet > 0 && !hd.done) seats += '<div class="pk-bet" style="left:' + p.bx + '%;top:' + p.by + '%">' + fmt(P.bet) + '</div>';
    }
    const board = hd ? hd.board.map(c => cardHTML(c, 'pk-bd')).join('') : '';
    const pot = hd ? (hd.done && hd.pots ? '' : '<div class="pk-pot">' + S.pot + ': ' + fmt(hd.pot) + '</div>') : '';
    let center = '';
    if (M.over) { const w = M.players[M.over.winner]; center = '<div class="pk-banner">🏆 ' + S.winner + ': <b>' + esc(w ? w.name : '?') + '</b>' + (meHost ? '<button class="btn pri" data-cmd="rematch">' + S.rematch + '</button>' : '') + '</div>'; }
    else if (!M.started) center = '<div class="pk-banner">' + (v.seats.filter(Boolean).length < 2 ? S.waiting : meHost ? S.hostWait : S.waiting.split('…')[0] + '…') + '</div>';
    else if (M.paused) center = '<div class="pk-banner">' + S.paused + '</div>';
    else if (hd && hd.done) { const ws = Object.keys(hd.result.won); const ready = v.seats.filter(s => s && s.stack > 0 && !s.sitOut).length >= 2; center = '<div class="pk-banner pk-res">' + ws.map(j => '<div><b>' + esc(v.seats[j] ? v.seats[j].name : '?') + '</b> ' + S.wins + ' ' + fmt(hd.result.won[j]) + (hd.best && hd.best[j] != null ? ' ' + S.with + ' ' + H.handName(hd.best[j], EN ? 'en' : 'es').toLowerCase() : '') + '</div>').join('') + (ready ? '<div class="small" id="pk-next"></div>' : '<div class="small">' + S.needTwo + '</div>') + '</div>'; }
    // action bar
    let bar = '';
    const meS = mySeat >= 0 ? v.seats[mySeat] : null;
    if (hd && !hd.done && hd.toAct === mySeat && mySeat >= 0 && !M.paused) {
      const Lg = hd.legal || {}, stck = meS.stack, toCall = Lg.call || 0, maxTo = Lg.maxTo || 0, minTo = Lg.minTo || 0, canRaise = !!Lg.raise;
      const potAfter = hd.pot + toCall; const pre = f => Math.max(minTo, Math.min(maxTo, Math.round(hd.curBet + f * potAfter)));
      app.bar = { toCall, minTo, maxTo, canRaise, bet: hd.curBet === 0 };
      bar = '<div class="pk-actions"><div class="pk-turn">' + S.yourTurn + (toCall > 0 ? ' · ' + S.call + ' ' + fmt(toCall) : '') + '</div><div class="pk-btns">' +
        (toCall > 0 ? '<button class="pk-b pk-fold" data-a="fold">' + S.fold + ' <kbd>F</kbd></button><button class="pk-b pk-call" data-a="call">' + (toCall >= stck ? S.allin + ' ' + fmt(toCall) : S.call + ' ' + fmt(toCall)) + ' <kbd>C</kbd></button>' : '<button class="pk-b pk-call" data-a="check">' + S.check + ' <kbd>C</kbd></button>') +
        (canRaise ? '<button class="pk-b pk-raise" data-a="raise">' + (hd.curBet === 0 ? S.bet : S.raise) + ' <span id="pk-rv">' + fmt(minTo) + '</span> <kbd>R</kbd></button>' : '') + '</div>' +
        (canRaise && maxTo > minTo ? '<div class="pk-sizer"><div class="pk-pre">' + [[S.half, pre(0.5)], [S.tq, pre(0.75)], [S.pot, pre(1)], [S.allin, maxTo]].map(([l, x]) => '<button type="button" data-to="' + x + '">' + l + '</button>').join('') + '</div>' +
          '<input type="range" id="pk-slide" min="' + minTo + '" max="' + maxTo + '" step="' + Math.max(1, Math.round((v.cfg.bb || 20) / 2)) + '" value="' + minTo + '"><input type="number" id="pk-num" min="' + minTo + '" max="' + maxTo + '" value="' + minTo + '"></div>' : '') + '</div>';
    }
    // my controls
    let mine = '';
    if (meS) {
      if (!M.over && !(cfg.mode === 'torneo' && meS.stack === 0)) mine += meS.sitOut ? '<button class="btn btn--sm pri" data-r="back">' + S.back + '</button>' : meS.sitOutNext ? '<span class="small">' + S.outNext + '</span> <button class="btn btn--sm" data-r="back">' + S.stay + '</button>' : '<button class="btn btn--sm" data-r="sitout">' + S.sitOut + '</button>';
      if (meS.stack === 0 && cfg.mode !== 'torneo' && (!hd || hd.done || !hd.pl[mySeat])) mine += '<button class="btn btn--sm pri" data-r="rebuy">' + S.rebuy + ' ' + fmt(cfg.stack) + '</button>';
      if (hd && hd.done && hd.pl[mySeat] && !(hd.shown && hd.shown[mySeat])) mine += '<button class="btn btn--sm" data-r="show">' + S.show + '</button>';
      if (!(cfg.mode === 'torneo' && M.started)) mine += '<button class="btn btn--sm" data-r="stand">' + S.stand + '</button>';
    } else if ((M.kicked || []).includes(app.me.id)) mine = '<span class="small">' + S.kickedMsg + '</span>';
    else if (M.pending && M.pending.some(x => x.id === app.me.id)) mine = '<span class="small">' + S.pendingSeat + '</span>';
    else mine = '<span class="small">' + (v.seats.every(Boolean) ? S.full : S.spect) + '</span>';
    let hostc = '';
    if (meHost) {
      hostc = '<div class="pk-host">' + (!M.started && !M.over ? '<button class="btn btn--sm pri" data-cmd="start"' + (v.seats.filter(Boolean).length < 2 ? ' disabled' : '') + '>' + S.start + '</button>' : '') +
        (M.started ? '<button class="btn btn--sm" data-cmd="pause">' + (M.paused ? S.resume : S.pause) + '</button>' : '') +
        (v.seats.some(s => !s) && !(cfg.mode === 'torneo' && M.started) ? '<button class="btn btn--sm" data-cmd="bot">' + S.addBot + '</button>' : '') +
        '<button class="btn btn--sm" data-cmd="close">' + S.endGame + '</button></div>';
      if (M.pending && M.pending.length) hostc += '<div class="pk-pend">' + M.pending.map(x => { const p = M.players[x.id]; return '<div>' + esc(p ? p.name : '?') + ' ' + S.pending + ' <button class="btn btn--sm pri" data-cmd="approve" data-id="' + x.id + '">' + S.approveBtn + '</button><button class="btn btn--sm" data-cmd="deny" data-id="' + x.id + '">' + S.deny + '</button></div>'; }).join('') + '</div>';
    }
    // side panel
    const tabs = ['chat', 'log', 'players'];
    let feed = '';
    if (app.logTab === 'chat') feed = (M.chat || []).map(c => c.sys ? '<div class="pk-sys">' + (c.txt === 'lvl' ? S.levelUp + ': ' + fmt(c.v[0]) + '/' + fmt(c.v[1]) : c.txt === 'host' ? esc((M.players[c.id] || {}).name || '?') + ' ' + S.newHost : '') + '</div>' : '<div><b>' + esc((M.players[c.id] || {}).name || '?') + ':</b> ' + esc(c.txt) + '</div>').join('');
    else if (app.logTab === 'log') feed = hd ? '<div class="pk-ls">' + S.handNo + ' #' + hd.no + '</div>' + hd.log.filter(e => e.a !== 'ante').map(e => logLine(e, v, M)).join('') : '';
    else {
      const rows = Object.keys(M.players).map(id => { const p = M.players[id]; const seat = v.seats.findIndex(s => s && s.id === id); const stack = seat >= 0 ? v.seats[seat].stack : 0;
        const net = cfg.mode === 'torneo' ? null : stack - (p.buyins || 0) * cfg.stack; return { id, p, seat, stack, net }; }).filter(r => r.seat >= 0 || r.p.buyins).sort((a, b) => b.stack - a.stack);
      feed = '<table class="pk-tbl"><tr><th></th><th>' + S.stackCol + '</th>' + (cfg.mode === 'torneo' ? '' : '<th>' + S.net + '</th>') + '<th></th></tr>' + rows.map(r => '<tr><td>' + esc(r.p.av || '') + ' ' + esc(r.p.name) + (r.p.online === false && !r.p.bot ? ' <span class="small">(' + S.away + ')</span>' : '') + '</td><td>' + fmt(r.stack) + '</td>' + (cfg.mode === 'torneo' ? '' : '<td class="' + (r.net >= 0 ? 'pos' : 'neg') + '">' + (r.net > 0 ? '+' : '') + fmt(r.net) + '</td>') + '<td>' + (meHost && r.id !== app.me.id && r.seat >= 0 ? '<button class="btn btn--sm" data-cmd="kick" data-id="' + r.id + '">' + S.kick + '</button>' : '') + '</td></tr>').join('') + '</table>';
    }
    const lvl = cfg.mode === 'torneo' ? ' · ' + S.level + ' ' + M.level + (M.started ? ' (<span id="pk-lvl"></span>)' : '') : '';
    return '<div class="pk-room"><div class="pk-top"><div><b>' + S.copyCode + ' ' + app.code + '</b> · ' + S.blinds + ' ' + fmt(v.cfg.sb) + '/' + fmt(v.cfg.bb) + (v.cfg.ante ? ' (ante ' + fmt(v.cfg.ante) + ')' : '') + lvl + '</div>' +
      '<div class="pk-inv"><span class="small">' + S.invite + ':</span><button class="btn btn--sm" id="pk-copy" data-l="' + esc(link) + '">' + S.copy + '</button>' + (navigator.share ? '<button class="btn btn--sm" id="pk-share">' + S.share + '</button>' : '') +
      '<a class="btn btn--sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent((EN ? 'Join my poker game on PokerEFX: ' : 'Únete a mi partida de póker en PokerEFX: ') + link) + '">' + S.whatsapp + '</a>' +
      '<button class="btn btn--sm" id="pk-snd" aria-pressed="' + soundOn + '">' + S.sound + (soundOn ? ' ✓' : '') + '</button><button class="btn btn--sm" id="pk-leave">' + S.leave + '</button></div></div>' +
      '<div class="pk-main"><div class="pk-tablewrap"><div class="pk-table"><div class="pk-felt"><div class="pk-board">' + board + '</div>' + pot + center + '</div>' + seats + '</div>' +
      '<div id="pk-notes" class="pk-notes"></div>' + bar + '<div class="pk-mine">' + mine + '</div>' + hostc + '</div>' +
      '<aside class="pk-side"><div class="pk-tabs">' + tabs.map(t => '<button type="button" data-tab="' + t + '"' + (app.logTab === t ? ' class="on"' : '') + '>' + S[t] + '</button>').join('') + '</div><div class="pk-feed" id="pk-feed">' + feed + '</div>' +
      (app.logTab === 'chat' ? '<form id="pk-chat" class="pk-chatf"><input id="pk-say" maxlength="200" placeholder="' + S.say + '" autocomplete="off"><button class="btn btn--sm" type="submit">' + S.send + '</button></form>' : '') + '</aside></div>' +
      '<p class="small pk-legal">' + S.chipsOnly + ' ' + S.rules + '.</p></div>';
  }

  function bindTable() {
    root.querySelectorAll('[data-sit]').forEach(b => b.addEventListener('click', () => trySit(+b.dataset.sit, 0)));
    root.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => request({ k: b.dataset.r })));
    root.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => { if (app.isHost) hostCmd(b.dataset.cmd, b.dataset.id); }));
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { app.logTab = b.dataset.tab; render(); }));
    const cp = $('#pk-copy'); if (cp) cp.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(cp.dataset.l); cp.textContent = S.copied; });
    const sh = $('#pk-share'); if (sh) sh.addEventListener('click', () => navigator.share({ title: 'PokerEFX', text: EN ? 'Join my poker game' : 'Únete a mi partida de póker', url: $('#pk-copy').dataset.l }).catch(() => {}));
    $('#pk-snd').addEventListener('click', () => { soundOn = !soundOn; LS.set('sound', soundOn); render(); });
    $('#pk-leave').addEventListener('click', () => { if (app.isHost && !confirm(EN ? 'You are the host: if you leave, another player will take over. Leave?' : 'Eres el anfitrión: si sales, otro jugador dirigirá la sala. ¿Salir?')) return; if (!app.isHost) request({ k: 'stand' }); setTimeout(() => { location.href = location.pathname; }, 700); });
    const cf = $('#pk-chat'); if (cf) cf.addEventListener('submit', e => { e.preventDefault(); const t = $('#pk-say').value.trim(); if (t) { request({ k: 'chat', txt: t }); $('#pk-say').value = ''; } });
    const sl = $('#pk-slide'), num = $('#pk-num'), rv = $('#pk-rv');
    const setTo = x => { if (!app.bar) return; x = Math.max(app.bar.minTo, Math.min(app.bar.maxTo, Math.round(+x || 0))); if (sl) sl.value = x; if (num) num.value = x; if (rv) rv.textContent = fmt(x); app.raiseTo = x; };
    const rk = app.st && app.st.v.hand ? app.st.v.hand.no + '-' + app.st.v.hand.curBet + '-' + app.st.v.hand.street : '';
    if (app.bar && rk === app.raiseKey && app.raiseTo >= app.bar.minTo && app.raiseTo <= app.bar.maxTo) setTimeout(() => setTo(app.raiseTo)); else app.raiseTo = app.bar ? app.bar.minTo : 0;
    app.raiseKey = rk;
    if (sl) sl.addEventListener('input', () => setTo(sl.value));
    if (num) { num.addEventListener('change', () => setTo(num.value)); num.addEventListener('input', () => { const x = +num.value; if (app.bar && x >= app.bar.minTo && x <= app.bar.maxTo) { app.raiseTo = x; if (rv) rv.textContent = fmt(x); if (sl) sl.value = x; } }); }
    root.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => setTo(b.dataset.to)));
    root.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => doAct(b.dataset.a)));
  }
  function doAct(a) {
    const st = app.st; if (!st || !st.v.hand) return;
    const r = { k: 'act', hand: st.v.hand.no, t: a };
    if (a === 'raise') r.to = app.raiseTo || (app.bar && app.bar.minTo);
    request(r);
    root.querySelectorAll('[data-a]').forEach(b => { b.disabled = true; });
    clearTimeout(app.reEnable); app.reEnable = setTimeout(() => root.querySelectorAll('[data-a]').forEach(b => { b.disabled = false; }), 2500);
  }
  document.addEventListener('pointerdown', e => { if (root.contains(e.target)) app.ptr = true; }, true);
  const ptrUp = () => { if (!app.ptr) return; app.ptr = false; if (app.pendingRender) { app.pendingRender = false; setTimeout(render, 0); } };
  document.addEventListener('pointerup', ptrUp, true); document.addEventListener('pointercancel', ptrUp, true);
  document.addEventListener('keydown', e => {
    if (!app.st || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    const k = e.key.toLowerCase(); const btn = s => root.querySelector('[data-a="' + s + '"]');
    if (k === 'f' && btn('fold')) btn('fold').click();
    else if (k === 'c' && (btn('call') || btn('check'))) (btn('call') || btn('check')).click();
    else if (k === 'r' && btn('raise')) btn('raise').click();
  });

  // ---------------- boot ----------------
  const qs = new URLSearchParams(location.search); const code = (qs.get('sala') || qs.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length === 6) {
    const hostBack = !!LS.get('host.' + code, 0) && !!sessionStorage.getItem('fpx.host.' + code);
    if (!hostBack && !SS.get('key.' + code)) { // first visit from an invite link in this tab: confirm name and avatar
      root.innerHTML = lobbyHTML(); bindLobby(); root.dataset.lobby = 1;
      $('#pk-code').value = code; $('#pk-create').style.display = 'none'; $('#pk-join').querySelector('h2').textContent = S.join + ' ' + code;
      const nm = $('#pk-name'); if (!nm.value) nm.focus();
    } else if (!LS.get('name', '')) { // ask for a name before joining
      root.innerHTML = lobbyHTML(); bindLobby(); root.dataset.lobby = 1;
      $('#pk-code').value = code; $('#pk-name').focus();
      $('#pk-create').style.display = 'none';
    } else connect(code, !!LS.get('host.' + code, 0) && !!sessionStorage.getItem('fpx.host.' + code), null);
  } else render();
})();
