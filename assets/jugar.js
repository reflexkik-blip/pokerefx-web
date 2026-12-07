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
    badge: { check: 'Check', call: 'Call', bet: 'Bet', raise: 'Raise', allin: 'All-in', fold: 'Fold' }, totalPot: 'Total pot', settings: 'Settings', feltLbl: 'Table felt', four: '4-colour deck', help: 'Show my hand', anim: 'Animations',
    keys: 'Keys: F fold · C or space check/call · R raise · ↑↓ adjust the raise', preTitle: 'Before your turn:', preCF: 'Check / Fold', preAny: 'Call any', react: 'React', chatEmpty: 'Say hi to the table 👋', pocketPair: 'Pocket pair', suited: 'Suited', cashShort: 'Cash game',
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
    badge: { check: 'Pasa', call: 'Iguala', bet: 'Apuesta', raise: 'Sube', allin: 'All-in', fold: 'Fuera' }, totalPot: 'Bote total', settings: 'Ajustes', feltLbl: 'Tapete', four: 'Baraja de 4 colores', help: 'Ver mi jugada', anim: 'Animaciones',
    keys: 'Teclado: F retirarse · C o espacio pasar/pagar · R subir · ↑↓ ajustar la subida', preTitle: 'Antes de que te toque:', preCF: 'Pasar / Retirarse', preAny: 'Pagar lo que sea', react: 'Reacción', chatEmpty: 'Saluda a la mesa 👋', pocketPair: 'Pareja', suited: 'Mismo palo', cashShort: 'Partida libre',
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
  function ac() { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
  function tone(f, d, v, type, when) { if (!soundOn) return; try { const A = ac(), t = A.currentTime + (when || 0), o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.05, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t + d + 0.03); } catch (e) { /* no audio */ } }
  let NB = null;
  function noise(d, f, v, type, when) { if (!soundOn) return; try { const A = ac(); if (!NB) { const n = A.sampleRate; NB = A.createBuffer(1, n, n); const x = NB.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; }
    const t = A.currentTime + (when || 0), src = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain(); src.buffer = NB; fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = 0.9;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); src.connect(fl); fl.connect(g); g.connect(A.destination); src.start(t, Math.random() * 0.5); src.stop(t + d + 0.02); } catch (e) { /* no audio */ } }
  const SND = {
    turn: () => { tone(784, 0.16, 0.06, 'triangle'); tone(1175, 0.28, 0.05, 'triangle', 0.12); },
    deal: () => noise(0.06, 3000, 0.09, 'highpass'),
    flip: () => { noise(0.05, 2200, 0.12, 'bandpass'); tone(320, 0.05, 0.015, 'triangle', 0.01); },
    chip: () => { noise(0.03, 4600, 0.16, 'bandpass'); tone(3100, 0.05, 0.018, 'triangle', 0.015); noise(0.025, 5200, 0.1, 'bandpass', 0.06); },
    chips: () => { for (let k = 0; k < 6; k++) noise(0.028, 3800 + Math.random() * 1600, 0.12, 'bandpass', k * 0.045 + Math.random() * 0.02); },
    check: () => { tone(150, 0.07, 0.14); tone(140, 0.07, 0.11, 'sine', 0.11); },
    fold: () => noise(0.16, 1400, 0.07, 'lowpass'),
    allin: () => { tone(196, 0.5, 0.05, 'sawtooth'); tone(294, 0.5, 0.035, 'sawtooth', 0.05); noise(0.3, 600, 0.05, 'lowpass'); },
    tick: () => { tone(1320, 0.05, 0.035, 'square'); tone(1320, 0.05, 0.03, 'square', 0.18); },
    win: () => { [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.22, 0.05, 'triangle', k * 0.09)); SND.chips(); }
  };

  // ---------------- app state ----------------
  const app = { code: null, me: null, keys: null, ch: null, isHost: false, hostKey: null, st: null, cards: null, cardsHand: 0, offset: 0, lastRev: -1,
                hostSeenAt: 0, joinedAt: 0, seq: 0, logTab: 'chat', notes: [], migrated: false, seen: {}, chatTs: -1, emoAt: {}, baseTitle: document.title };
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
    host.nextAt = 0; setDeadline(); hostPublish();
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
    ch.on('broadcast', { event: 'emo' }, ({ payload }) => { const id = payload && payload.id; if (!id || !EMO.includes(payload.e) || Date.now() - (app.emoAt[id] || 0) < 700) return; app.emoAt[id] = Date.now(); bubble(id, payload.e, 'pk-emo'); });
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
    const myTurn = hd && !hd.done && hd.toAct === mySeat && mySeat >= 0;
    const turnStart = myTurn && (!prev || !prev.v.hand || prev.v.hand.toAct !== mySeat || prev.v.hand.no !== hd.no || prev.v.hand.street !== hd.street);
    const pre = turnStart && app.pre && app.pre.hand === hd.no && hd.legal ? app.pre : null;
    if (turnStart && !pre) { SND.turn(); if (document.hidden) { if (navigator.vibrate) navigator.vibrate([70, 50, 70]); } }
    document.title = myTurn && document.hidden ? '▶ ' + S.yourTurn + ' · PokerEFX' : app.baseTitle;
    if (hd && app.cardsHand !== hd.no && mySeat >= 0 && !app.isHost) app.cards = null;
    render();
    // pre-selected action (check/fold, call, call any…) fires as soon as it is my turn
    if (pre) { app.pre = null; const L = hd.legal; let a = null;
      if (pre.t === 'cf') a = L.check ? 'check' : 'fold'; else if (pre.t === 'fold') a = L.fold ? 'fold' : 'check'; else if (pre.t === 'chk') a = L.check ? 'check' : null;
      else if (pre.t === 'call') a = L.call && L.call === pre.amt ? 'call' : null; else if (pre.t === 'any') a = L.check ? 'check' : 'call';
      if (a) setTimeout(() => doAct(a), 260); else SND.turn(); }
    // chat messages pop over the player's seat
    const chat = (m.meta.chat || []).filter(c => !c.sys);
    if (app.chatTs >= 0) chat.filter(c => c.ts > app.chatTs).forEach(c => setTimeout(() => bubble(c.id, esc(c.txt.length > 60 ? c.txt.slice(0, 58) + '…' : c.txt), 'pk-say', 4200), 50));
    app.chatTs = chat.reduce((x, c) => Math.max(x, c.ts || 0), Math.max(0, app.chatTs));
  }

  // ================= UI =================
  function note(t) { app.notes.push({ t, at: Date.now() }); render(); }
  const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const RKS = '23456789TJQKA', SUS = 'shdc';
  const cnum = c => RKS.indexOf(c[0]) * 4 + SUS.indexOf(c[1]);
  const PREF = { felt: LS.get('felt', 'green'), four: LS.get('four', false), help: LS.get('help', true), fx: LS.get('fx', true) };
  const FELTS = ['green', 'blue', 'red', 'purple', 'black'];
  const EMO = ['👍', '😂', '😮', '😎', '🔥', '👏', '😭', '😡', '🍀', '🤯'];
  const motionOK = () => PREF.fx && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // card: big corner index (rank + suit) and a large suit, readable at any size; style = inline animation vars
  function cardHTML(c, cls, style) {
    const st = style ? ' style="' + style + '"' : '';
    if (!c) return '<span class="pk-card pk-back ' + (cls || '') + '"' + st + '></span>';
    const r = c[0] === 'T' ? '10' : c[0], u = c[1];
    return '<span class="pk-card pk-' + u + ' ' + (cls || '') + '"' + st + '><b' + (r === '10' ? ' class="x"' : '') + '>' + r + '</b><i>' + SUITS[u] + '</i><em>' + SUITS[u] + '</em></span>';
  }
  // the 5 cards that make the best hand (for highlighting at showdown)
  function bestFive(cards) {
    const sc = H.evalCards(cards.map(cnum)); if (cards.length <= 5) return cards.slice();
    let out = null; const pick = [];
    const rec = i => { if (out) return; if (pick.length === 5) { if (H.evalCards(pick.map(cnum)) === sc) out = pick.slice(); return; }
      for (let j = i; j < cards.length; j++) { pick.push(cards[j]); rec(j + 1); pick.pop(); } };
    rec(0); return out || [];
  }
  // chip stack graphic (side view), biggest denominations at the bottom
  const DEN = [100000, 25000, 5000, 1000, 500, 100, 25, 5, 1];
  function chips(x) {
    const out = []; x = Math.round(x);
    for (let d = 0; d < DEN.length && out.length < 9; d++) { let k = Math.floor(x / DEN[d]); x -= k * DEN[d]; while (k-- > 0 && out.length < 9) out.push(d); }
    return '<span class="pk-chips">' + out.map(d => '<i class="c' + d + '"></i>').join('') + '</span>';
  }
  // entrance animations that survive re-renders: the first time a key is seen we note the time, and every render
  // continues the CSS animation from where it is (negative animation-delay). Returns '' once it has finished.
  function fresh(key, delay, dur, snd) {
    let e = app.seen[key];
    if (!e) { e = app.seen[key] = { t: app.fxReady ? Date.now() : 0, d: delay || 0 }; if (e.t && snd && SND[snd]) setTimeout(SND[snd], e.d); }
    if (!e.t || !motionOK()) return '';
    const el = Date.now() - e.t - e.d; if (el > (dur || 450)) return '';
    return 'animation-delay:' + (-el) + 'ms;';
  }

  function lobbyHTML() {
    const name = esc(LS.get('name', '')), av = LS.get('av', AV[0]), last = LS.get('cfg', {});
    const sel = (n, opts, val) => '<select name="' + n + '">' + opts.map(([v, l]) => '<option value="' + v + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
    return '<div class="pk-lobby">' +
      '<div class="pk-who card-x"><label class="pk-f"><span>' + S.nick + '</span><input id="pk-name" maxlength="18" value="' + name + '" autocomplete="nickname" placeholder="' + (EN ? 'e.g. Alex' : 'p. ej. Lucía') + '"></label>' +
      '<div class="pk-f"><span>' + S.avatar + '</span><div class="pk-avs">' + AV.map(a => '<button type="button" class="pk-av' + (a === av ? ' on' : '') + '" data-av="' + a + '">' + a + '</button>').join('') + '</div></div></div>' +
      '<div class="pk-two">' +
      '<form id="pk-create" class="card-x"><div class="pk-deco" aria-hidden="true">' + cardHTML('As') + cardHTML('Kh') + '</div><h2>' + S.create + '</h2>' +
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

  function seatPos(k, n) {
    const a = Math.PI / 2 + (2 * Math.PI * k) / n, c = Math.cos(a), s = Math.sin(a), a2 = a - 0.34;
    return { x: 50 + 45 * c, y: 50 + 41 * s, bx: 50 + 30 * c, by: 50 + 26 * s, dx: 50 + 33 * Math.cos(a2), dy: 50 + 29 * Math.sin(a2) };
  }

  function render(tickOnly) {
    if (!app.code) { if (!root.dataset.lobby) { root.dataset.lobby = 1; root.innerHTML = lobbyHTML(); bindLobby(); } return; }
    root.dataset.lobby = '';
    if (!app.st || app.closed) app.lastHTML = '';
    if (app.closed) { root.innerHTML = '<div class="pk-room pk-msgroom"><div class="pk-msg"><p>' + S.closed + '</p><a class="btn pri" href="' + location.pathname + '">' + S.create + '</a></div></div>'; return; }
    const st = app.st;
    if (!st) { const late = Date.now() - app.joinedAt > 9000 && app.joinedAt; root.innerHTML = '<div class="pk-room pk-msgroom"><div class="pk-msg">' + (late ? '' : '<div class="pk-spin"></div>') + '<p>' + (late ? S.noHost : S.waitHost) + '</p>' + (late ? '<a class="btn pri" href="' + location.pathname + '">' + S.create + '</a>' : '') + '</div></div>'; return; }
    if (tickOnly) { tickTimers(); return; }
    if (app.ptr) { app.pendingRender = true; return; }           // never rebuild under a finger / mouse button
    const html = tableHTML();
    if (html === app.lastHTML) { tickTimers(); return; }          // nothing visible changed (heartbeats)
    app.lastHTML = html;
    const before = snapFx();
    const focus = document.activeElement && document.activeElement.id; const chatVal = $('#pk-say') ? $('#pk-say').value : '';
    root.innerHTML = html; bindTable();
    if ($('#pk-say')) { $('#pk-say').value = chatVal; if (focus === 'pk-say') $('#pk-say').focus(); }
    const lg = $('#pk-feed'); if (lg) lg.scrollTop = lg.scrollHeight;
    const tb = $('.pk-table'); if (tb) { const r = tb.getBoundingClientRect(); if (r.width) { app.tw = r.width; app.th = r.height; } }
    try { runFx(before, app.rv, st.v); } catch (e) { /* animations are optional */ }
    if (!app.fxReady) { const rm = $('.pk-room'); if (rm && rm.getBoundingClientRect().top > 90) window.scrollTo(0, scrollY + rm.getBoundingClientRect().top - 70); }
    app.rv = st.v; app.fxReady = true;
    tickTimers();
  }
  function now() { return Date.now() + app.offset; }
  function tickTimers() {
    const st = app.st; if (!st) return;
    const ring = $('#pk-ring'), tl = $('#pk-tleft');
    if (st.deadline && (ring || tl)) { const tot = (st.meta.cfg.timer || 20) * 1000, left = Math.max(0, st.deadline - now()), f = Math.min(1, left / tot);
      if (ring) { ring.style.setProperty('--p', f.toFixed(3)); ring.style.setProperty('--rc', f > 0.5 ? '#7fe3a0' : f > 0.25 ? '#ffd166' : '#ff6b6b'); }
      if (tl) { tl.textContent = Math.ceil(left / 1000) + ' s'; tl.classList.toggle('low', left < 6000); }
      const v = st.v, hd = v.hand, ms = v.seats.findIndex(s => s && s.id === (app.me && app.me.id));
      if (hd && hd.toAct === ms && left < 5500 && left > 0 && app.warned !== hd.no + '-' + hd.street + '-' + hd.curBet) { app.warned = hd.no + '-' + hd.street + '-' + hd.curBet; SND.tick(); }
    }
    const nx = $('#pk-next'); if (nx && st.nextAt) nx.textContent = S.nextHand + ' ' + Math.max(0, Math.ceil((st.nextAt - now()) / 1000)) + ' ' + S.sec;
    const lv = $('#pk-lvl'); if (lv && st.meta.levelEndsAt) { const s = Math.max(0, Math.round((st.meta.levelEndsAt - now()) / 1000)); lv.textContent = s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : S.nextHandUp; }
    app.notes = app.notes.filter(n => Date.now() - n.at < 6000);
    const nt = $('#pk-notes'); if (nt) { const h = app.notes.map(n => '<div>' + esc(n.t) + '</div>').join(''); if (nt.innerHTML !== h) nt.innerHTML = h; }
  }
  setInterval(() => { if (app.st && app.st.deadline) tickTimers(); }, 200);

  function logLine(e, v, M) {
    const nm = j => { const s = v.seats[j]; return s ? esc(s.name) : '?'; };
    if (e.a === 'street') return '<div class="pk-ls">— ' + S.street[e.v] + ': ' + e.board.map(c => cardHTML(typeof c === 'number' ? RKS[c >> 2] + SUS[c & 3] : c, 'pk-mini')).join('') + '</div>';
    if (e.a === 'win') return Object.keys(e.won).map(j => '<div><b>' + nm(j) + '</b> ' + S.wins + ' ' + fmt(e.won[j]) + '</div>').join('');
    const t = S.acts[e.a] || e.a; return '<div>' + nm(e.s) + ' ' + t + (e.v != null && e.a !== 'check' && e.a !== 'fold' ? ' ' + fmt(e.v) : '') + '</div>';
  }

  function tableHTML() {
    const st = app.st, v = st.v, M = st.meta, hd = v.hand, n = v.seats.length, cfg = M.cfg, bb = v.cfg.bb || 20;
    const mySeat = v.seats.findIndex(s => s && s.id === app.me.id), meHost = M.hostId === app.me.id;
    const rot = mySeat >= 0 ? mySeat : 0, tw = app.tw || 900, th = app.th || 540;
    const link = location.origin + location.pathname + '?sala=' + app.code;
    if (hd && app.seenHand !== hd.no) { app.seen = {}; app.seenHand = hd.no; }
    if (!hd) app.seen = app.seen || {};
    // ---- board (first: it decides when the showdown is revealed) ----
    let board = '', revealAt = 0;
    const grp = j => j < 3 ? 0 : j - 2;
    if (hd) {
      const fresh0 = hd.board.map((c, j) => j).filter(j => !app.seen['b' + hd.no + '-' + j]);
      const g0 = fresh0.length ? grp(fresh0[0]) : 0;
      hd.board.forEach((c, j) => { const q = fresh0.indexOf(j); const d = q < 0 ? 0 : 280 + (grp(j) - g0) * 950 + (j < 3 ? q * 140 : 0);
        fresh('b' + hd.no + '-' + j, d, 480, 'flip'); const e = app.seen['b' + hd.no + '-' + j]; if (e.t) revealAt = Math.max(revealAt, e.t + e.d + 520); });
    }
    const show = !hd || !hd.done || Date.now() >= revealAt;
    app.show = show;
    if (hd && hd.done && !show) { clearTimeout(app.revT); app.revT = setTimeout(() => { app.lastHTML = ''; render(); }, revealAt - Date.now() + 30); }
    // winning cards at showdown
    const won = hd && hd.done && show && hd.result ? hd.result.won : {};
    const hi = new Set();
    if (hd && hd.done && show && hd.result && hd.result.showdown && hd.shown) for (const j in won) if (hd.shown[j]) bestFive(hd.shown[j].concat(hd.board)).forEach(c => hi.add(c));
    if (hd) board = hd.board.map((c, j) => { const fa = fresh('b' + hd.no + '-' + j); return cardHTML(c, 'pk-bd' + (fa ? ' pk-a-flip' : '') + (hi.size ? (hi.has(c) ? ' pk-hi' : ' pk-lo') : ''), fa); }).join('');
    // ---- last action of each player on this street (badges) ----
    const last = {};
    if (hd) hd.log.forEach((e, ix) => { if (e.a === 'street') { for (const k in last) if (last[k].a !== 'fold' && last[k].a !== 'allin') delete last[k]; }
      else if (e.s != null && S.badge[e.a]) last[e.s] = { a: e.a, ix }; });
    // ---- seats ----
    const inHand = hd ? Object.keys(hd.pl).map(Number).sort((a, b) => ((a - v.button - 1 + n) % n) - ((b - v.button - 1 + n) % n)) : [];
    let seats = '', bets = '', dealer = '';
    for (let i = 0; i < n; i++) {
      const s = v.seats[i], k = (i - rot + n) % n, p = seatPos(k, n);
      if (!s) { const dis = mySeat >= 0 || (cfg.mode === 'torneo' && M.started) || (M.kicked || []).includes(app.me.id);
        seats += '<button class="pk-seat pk-empty" type="button" data-sit="' + i + '" style="left:' + p.x + '%;top:' + p.y + '%"' + (dis ? ' disabled' : '') + '>' + (dis ? '' : '<span>+</span>' + S.sit) + '</button>'; continue; }
      const P = hd && hd.pl[i], acting = hd && !hd.done && hd.toAct === i, w = won[i];
      const slot = inHand.indexOf(i), cdx = Math.round((50 - p.x) / 100 * tw) + 'px', cdy = Math.round((46 - p.y) / 100 * th) + 'px';
      const mk = (c, r, cls) => { const fa = P ? fresh('d' + hd.no + '-' + i + '-' + r, (r * inHand.length + slot) * 90, 430, 'deal') : '';
        return cardHTML(c, cls + (fa ? ' pk-a-deal' : ''), fa ? fa + '--dx:' + cdx + ';--dy:' + cdy : ''); };
      const hcls = c => w && hi.size ? (hi.has(c) ? ' pk-hi' : ' pk-lo') : '';
      let cards = '';
      if (P && !P.folded) {
        const mine = i === mySeat ? 'pk-mine' : '';
        if (i === mySeat && app.cards && app.cardsHand === hd.no) cards = app.cards.map((c, r) => mk(c, r, mine + hcls(c))).join('');
        else if (hd.shown && hd.shown[i]) cards = hd.shown[i].map((c, r) => mk(c, r, mine + hcls(c))).join('');
        else cards = mk(null, 0, mine) + mk(null, 1, mine);
      } else if (hd && hd.done && hd.shown && hd.shown[i]) cards = hd.shown[i].map(c => cardHTML(c, '')).join('');
      // what I hold right now (learning aid)
      let hint = '';
      if (PREF.help && i === mySeat && P && !P.folded && !hd.done && app.cards && app.cardsHand === hd.no) {
        if (hd.board.length >= 3) hint = H.handName(H.evalCards(app.cards.concat(hd.board).map(cnum)), EN ? 'en' : 'es');
        else if (app.cards[0][0] === app.cards[1][0]) hint = S.pocketPair; else if (app.cards[0][1] === app.cards[1][1]) hint = S.suited;
      }
      const la = P && last[i]; let badge = '';
      if (la && !(hd.done && show)) { const fa = fresh('a' + hd.no + '-' + la.ix, 0, 360, la.a === 'fold' ? 'fold' : la.a === 'check' ? 'check' : la.a === 'allin' ? 'allin' : '');
        badge = '<span class="pk-badge b-' + la.a + (fa ? ' pk-a-pop' : '') + '"' + (fa ? ' style="' + fa + '"' : '') + '>' + S.badge[la.a] + '</span>'; }
      const best = hd && hd.done && show && hd.best && hd.best[i] != null ? '<span class="pk-best' + (w ? ' win' : '') + '">' + H.handName(hd.best[i], EN ? 'en' : 'es') + '</span>' : '';
      const tags = (s.id === M.hostId ? '<span class="pk-tag">' + S.hostTag + '</span>' : '') + (s.stack === 0 && !(P && !hd.done) ? '<span class="pk-tag">' + (cfg.mode === 'torneo' && (M.out || []).includes(s.id) ? S.elim + ' · ' + (v.seats.filter(Boolean).length - M.out.indexOf(s.id)) + 'º' : S.busted) + '</span>' : s.sitOut ? '<span class="pk-tag">' + S.out + '</span>' : s.away ? '<span class="pk-tag">' + S.away + '</span>' : '');
      let wonH = ''; if (w) { const fa = fresh('w' + hd.no + '-' + i, 700, 1500); wonH = '<span class="pk-won' + (fa ? ' pk-a-float' : '') + '"' + (fa ? ' style="' + fa + '"' : '') + '>+' + fmt(w) + '</span>'; }
      const cls = (acting ? ' act' : '') + (P && P.folded ? ' fold' : '') + (w ? ' won' : '') + (i === mySeat ? ' me' : '') + (P && P.allin && !hd.done ? ' allin' : '') + (s.sitOut || s.away || s.stack === 0 && !(P && !hd.done) ? ' idle' : '') + (p.y < 30 ? ' top' : '');
      seats += '<div class="pk-seat' + cls + '" data-id="' + esc(s.id) + '" style="left:' + p.x + '%;top:' + p.y + '%">' +
        '<div class="pk-cards" data-fk="cards' + i + '">' + cards + '</div>' +
        '<div class="pk-ava" data-fk="ava' + i + '">' + (acting && st.deadline ? '<i class="pk-ring" id="pk-ring"></i>' : '') + '<span>' + esc(s.av || '🙂') + '</span></div>' +
        '<div class="pk-plate"><span class="pk-nm">' + esc(s.name) + '</span><span class="pk-stk">' + (P && P.allin && !hd.done ? S.allin : fmt(s.stack)) + '</span></div>' +
        '<div class="pk-under">' + badge + (hint ? '<span class="pk-hint">' + hint + '</span>' : '') + best + tags + '</div>' + wonH + '</div>';
      if (P && P.bet > 0 && !hd.done) { const fa = fresh('bet' + hd.no + '-' + hd.street + '-' + i + '-' + P.bet, 0, 380, 'chip');
        bets += '<div class="pk-bet' + (fa ? ' pk-a-bet' : '') + '" data-fk="bet' + i + '" style="left:' + p.bx + '%;top:' + p.by + '%;' + (fa ? fa + '--sx:' + Math.round((p.x - p.bx) / 100 * tw) + 'px;--sy:' + Math.round((p.y - p.by) / 100 * th) + 'px' : '') + '">' + chips(P.bet) + '<span class="pk-amt">' + fmt(P.bet) + '</span></div>'; }
    }
    if (hd && v.button >= 0 && v.seats[v.button]) { const dp = seatPos((v.button - rot + n) % n, n); dealer = '<div class="pk-dealer" data-fk="dealer" style="left:' + dp.dx + '%;top:' + dp.dy + '%">D</div>'; }
    // ---- pot ----
    let pot = '';
    if (hd && !(hd.done && show)) { const inBets = hd.done ? 0 : Object.values(hd.pl).reduce((a, x) => a + x.bet, 0), mid = hd.pot - inBets;
      pot = '<div class="pk-pot" data-fk="pot">' + (mid > 0 ? chips(mid) + '<span class="pk-amt">' + fmt(mid) + '</span>' : '') + '</div>' + (inBets > 0 && hd.pot > 0 ? '<div class="pk-pottot">' + S.totalPot + ': ' + fmt(hd.pot) + '</div>' : ''); }
    let center = '';
    if (M.over) { const wp = M.players[M.over.winner]; center = '<div class="pk-banner pk-champ"><div class="pk-trophy">🏆</div><div>' + S.winner + '</div><b>' + esc(wp ? wp.name : '?') + '</b>' + (meHost ? '<button class="btn pri" data-cmd="rematch">' + S.rematch + '</button>' : '') + '</div>'; }
    else if (!M.started) center = '<div class="pk-banner">' + (v.seats.filter(Boolean).length < 2 ? S.waiting : meHost ? S.hostWait : S.waiting.split('…')[0] + '…') + '</div>';
    else if (M.paused) center = '<div class="pk-banner">⏸ ' + S.paused + '</div>';
    else if (hd && hd.done && show) { const ws = Object.keys(hd.result.won); const ready = v.seats.filter(s => s && s.stack > 0 && !s.sitOut).length >= 2;
      center = '<div class="pk-banner pk-res">' + ws.map(j => '<div><b>' + esc(v.seats[j] ? v.seats[j].name : '?') + '</b> ' + S.wins + ' <b class="pk-gold">' + fmt(hd.result.won[j]) + '</b>' + (hd.best && hd.best[j] != null ? ' ' + S.with + ' ' + H.handName(hd.best[j], EN ? 'en' : 'es').toLowerCase() : '') + '</div>').join('') + (ready ? '<div class="small" id="pk-next"></div>' : '<div class="small">' + S.needTwo + '</div>') + '</div>'; }
    // ---- action bar / pre-actions ----
    let bar = '';
    const meS = mySeat >= 0 ? v.seats[mySeat] : null, myP = hd && mySeat >= 0 ? hd.pl[mySeat] : null;
    if (app.pre && (!hd || hd.done || app.pre.hand !== hd.no || !myP || myP.folded)) app.pre = null;
    if (hd && !hd.done && hd.toAct === mySeat && mySeat >= 0 && !M.paused) {
      const Lg = hd.legal || {}, stck = meS.stack, toCall = Lg.call || 0, maxTo = Lg.maxTo || 0, minTo = Lg.minTo || 0, canRaise = !!Lg.raise;
      const potAfter = hd.pot + toCall, cl = x => Math.max(minTo, Math.min(maxTo, Math.round(x / (v.cfg.sb || 1)) * (v.cfg.sb || 1)));
      let pr;
      if (hd.street === 0 && hd.curBet <= bb) pr = [[EN ? '2.5 BB' : '2,5 BB', cl(2.5 * bb)], ['3 BB', cl(3 * bb)], ['4 BB', cl(4 * bb)], [S.pot, cl(hd.curBet + potAfter)]];
      else if (hd.street === 0) pr = [['3x', cl(3 * hd.curBet)], ['4x', cl(4 * hd.curBet)], [S.pot, cl(hd.curBet + potAfter)]];
      else pr = [['⅓', cl(hd.curBet + potAfter / 3)], ['½', cl(hd.curBet + potAfter / 2)], ['¾', cl(hd.curBet + potAfter * 0.75)], [S.pot, cl(hd.curBet + potAfter)]];
      pr = pr.filter((x, ix) => x[1] < maxTo && pr.findIndex(y => y[1] === x[1]) === ix); pr.push([S.allin, maxTo]);
      app.bar = { toCall, minTo, maxTo, canRaise, bet: hd.curBet === 0, step: v.cfg.sb || Math.max(1, bb / 2) };
      const fa = fresh('bar' + hd.no + '-' + hd.street + '-' + hd.curBet, 0, 320);
      const onlyAll = minTo >= maxTo;
      bar = '<div class="pk-actions' + (fa ? ' pk-a-up' : '') + '"' + (fa ? ' style="' + fa + '"' : '') + '><div class="pk-turn"><span class="pk-dot"></span>' + S.yourTurn + (toCall > 0 ? ' · ' + S.call + ' <b>' + fmt(toCall) + '</b>' : '') + '<span class="pk-tleft" id="pk-tleft"></span></div>' +
        (canRaise && !onlyAll ? '<div class="pk-sizer"><div class="pk-pre">' + pr.map(([l, x]) => '<button type="button" data-to="' + x + '">' + l + '</button>').join('') + '</div>' +
          '<div class="pk-slrow"><button type="button" class="pk-step" data-step="-1" aria-label="-">−</button><input type="range" id="pk-slide" min="' + minTo + '" max="' + maxTo + '" step="' + app.bar.step + '" value="' + minTo + '"><button type="button" class="pk-step" data-step="1" aria-label="+">+</button><input type="number" id="pk-num" min="' + minTo + '" max="' + maxTo + '" value="' + minTo + '" inputmode="numeric"></div></div>' : '') +
        '<div class="pk-btns">' +
        (toCall > 0 ? '<button class="pk-b pk-fold" data-a="fold"><span>' + S.fold + '</span><kbd>F</kbd></button>' : '') +
        (toCall > 0 ? '<button class="pk-b ' + (toCall >= stck ? 'pk-allin' : 'pk-call') + '" data-a="call"><span>' + (toCall >= stck ? S.allin : S.call) + '</span><small>' + fmt(toCall) + '</small><kbd>C</kbd></button>' : '<button class="pk-b pk-check" data-a="check"><span>' + S.check + '</span><kbd>C</kbd></button>') +
        (canRaise ? '<button class="pk-b ' + (onlyAll ? 'pk-allin' : 'pk-raise') + '" data-a="raise"><span>' + (onlyAll ? S.allin : hd.curBet === 0 ? S.bet : S.raise) + '</span><small id="pk-rv">' + fmt(minTo) + '</small><kbd>R</kbd></button>' : '') +
        '</div></div>';
    } else if (hd && !hd.done && myP && !myP.folded && !myP.allin && !M.paused) {
      const toCall = Math.max(0, Math.min(hd.curBet - myP.bet, meS.stack));
      if (app.pre && ((app.pre.t === 'call' && app.pre.amt !== toCall) || (app.pre.t === 'chk' && toCall > 0) || (app.pre.t === 'fold' && toCall === 0))) app.pre = null;
      const opts = toCall === 0 ? [['cf', S.preCF], ['chk', S.check], ['any', S.preAny]] : [['fold', S.fold], ['call', S.call + ' ' + fmt(toCall)], ['any', S.preAny]];
      app.preAmt = toCall;
      bar = '<div class="pk-actions pk-preacts"><div class="pk-turn pk-muted">' + S.preTitle + '</div><div class="pk-btns">' + opts.map(([t, l]) => '<button type="button" class="pk-pa' + (app.pre && app.pre.t === t ? ' on' : '') + '" data-pre="' + t + '" aria-pressed="' + !!(app.pre && app.pre.t === t) + '"><i></i>' + l + '</button>').join('') + '</div></div>';
    }
    // ---- my controls ----
    let mine = '';
    if (meS) {
      if (!M.over && !(cfg.mode === 'torneo' && meS.stack === 0)) mine += meS.sitOut ? '<button class="btn btn--sm pri" data-r="back">' + S.back + '</button>' : meS.sitOutNext ? '<span class="small">' + S.outNext + '</span> <button class="btn btn--sm" data-r="back">' + S.stay + '</button>' : '<button class="btn btn--sm" data-r="sitout">' + S.sitOut + '</button>';
      if (meS.stack === 0 && cfg.mode !== 'torneo' && (!hd || hd.done || !hd.pl[mySeat])) mine += '<button class="btn btn--sm pri" data-r="rebuy">' + S.rebuy + ' ' + fmt(cfg.stack) + '</button>';
      if (hd && hd.done && hd.pl[mySeat] && !(hd.shown && hd.shown[mySeat])) mine += '<button class="btn btn--sm" data-r="show">' + S.show + '</button>';
      if (!(cfg.mode === 'torneo' && M.started)) mine += '<button class="btn btn--sm" data-r="stand">' + S.stand + '</button>';
      mine += '<span class="pk-emow"><button class="btn btn--sm pk-emob" id="pk-emo" type="button" aria-expanded="' + !!app.emoOpen + '" title="' + S.react + '">😊 ' + S.react + '</button>' + (app.emoOpen ? '<span class="pk-emop">' + EMO.map(e => '<button type="button" data-emo="' + e + '">' + e + '</button>').join('') + '</span>' : '') + '</span>';
    } else if ((M.kicked || []).includes(app.me.id)) mine = '<span class="small">' + S.kickedMsg + '</span>';
    else if (M.pending && M.pending.some(x => x.id === app.me.id)) mine = '<span class="small">' + S.pendingSeat + '</span>';
    else mine = '<span class="small">' + (v.seats.every(Boolean) ? S.full : S.spect) + '</span>';
    let hostc = '';
    if (meHost) {
      hostc = '<div class="pk-host">' + (!M.started && !M.over ? '<button class="btn pri pk-startb" data-cmd="start"' + (v.seats.filter(Boolean).length < 2 ? ' disabled' : '') + '>▶ ' + S.start + '</button>' : '') +
        (M.started ? '<button class="btn btn--sm" data-cmd="pause">' + (M.paused ? '▶ ' + S.resume : '⏸ ' + S.pause) + '</button>' : '') +
        (v.seats.some(s => !s) && !(cfg.mode === 'torneo' && M.started) ? '<button class="btn btn--sm" data-cmd="bot">🤖 ' + S.addBot + '</button>' : '') +
        '<button class="btn btn--sm" data-cmd="close">' + S.endGame + '</button></div>';
      if (M.pending && M.pending.length) hostc += '<div class="pk-pend">' + M.pending.map(x => { const p = M.players[x.id]; return '<div>' + esc(p ? (p.av || '') + ' ' + p.name : '?') + ' ' + S.pending + ' <button class="btn btn--sm pri" data-cmd="approve" data-id="' + x.id + '">' + S.approveBtn + '</button><button class="btn btn--sm" data-cmd="deny" data-id="' + x.id + '">' + S.deny + '</button></div>'; }).join('') + '</div>';
    }
    // ---- side panel ----
    const tabs = ['chat', 'log', 'players'];
    let feed = '';
    if (app.logTab === 'chat') feed = (M.chat || []).map(c => c.sys ? '<div class="pk-sys">' + (c.txt === 'lvl' ? '⏫ ' + S.levelUp + ': ' + fmt(c.v[0]) + '/' + fmt(c.v[1]) : c.txt === 'host' ? esc((M.players[c.id] || {}).name || '?') + ' ' + S.newHost : '') + '</div>' : '<div class="pk-msgl"><b>' + esc(((M.players[c.id] || {}).av || '') + ' ' + ((M.players[c.id] || {}).name || '?')) + '</b> ' + esc(c.txt) + '</div>').join('') || '<div class="pk-sys">' + S.chatEmpty + '</div>';
    else if (app.logTab === 'log') feed = hd ? '<div class="pk-ls">' + S.handNo + ' #' + hd.no + '</div>' + hd.log.filter(e => e.a !== 'ante').map(e => logLine(e, v, M)).join('') : '';
    else {
      const rows = Object.keys(M.players).map(id => { const p = M.players[id]; const seat = v.seats.findIndex(s => s && s.id === id); const stack = seat >= 0 ? v.seats[seat].stack : 0;
        const net = cfg.mode === 'torneo' ? null : stack - (p.buyins || 0) * cfg.stack; return { id, p, seat, stack, net }; }).filter(r => r.seat >= 0 || r.p.buyins).sort((a, b) => b.stack - a.stack);
      feed = '<table class="pk-tbl"><tr><th></th><th>' + S.stackCol + '</th>' + (cfg.mode === 'torneo' ? '' : '<th>' + S.net + '</th>') + '<th></th></tr>' + rows.map(r => '<tr><td>' + esc(r.p.av || '') + ' ' + esc(r.p.name) + (r.p.online === false && !r.p.bot ? ' <span class="small">(' + S.away + ')</span>' : '') + '</td><td>' + fmt(r.stack) + '</td>' + (cfg.mode === 'torneo' ? '' : '<td class="' + (r.net >= 0 ? 'pos' : 'neg') + '">' + (r.net > 0 ? '+' : '') + fmt(r.net) + '</td>') + '<td>' + (meHost && r.id !== app.me.id && r.seat >= 0 ? '<button class="btn btn--sm" data-cmd="kick" data-id="' + r.id + '">' + S.kick + '</button>' : '') + '</td></tr>').join('') + '</table>';
    }
    // ---- top bar + settings ----
    const tor = cfg.mode === 'torneo';
    const sets = app.setOpen ? '<div class="pk-setp" id="pk-setp"><b>' + S.settings + '</b><div class="pk-srow"><span>' + S.feltLbl + '</span><div class="pk-sw">' + FELTS.map(f => '<button type="button" class="pk-swb s-' + f + (PREF.felt === f ? ' on' : '') + '" data-felt="' + f + '" aria-label="' + f + '"></button>').join('') + '</div></div>' +
      [['four', S.four], ['help', S.help], ['fx', S.anim]].map(([k, l]) => '<label class="pk-tg"><input type="checkbox" data-pref="' + k + '"' + (PREF[k] ? ' checked' : '') + '><span></span>' + l + '</label>').join('') +
      '<label class="pk-tg"><input type="checkbox" data-pref="sound"' + (soundOn ? ' checked' : '') + '><span></span>' + S.sound + '</label><div class="pk-keys small">' + S.keys + '</div></div>' : '';
    const top = '<div class="pk-top"><div class="pk-pills"><span class="pk-pill pk-codep">' + S.copyCode + ' <b>' + app.code + '</b></span><span class="pk-pill">' + S.blinds + ' <b>' + fmt(v.cfg.sb) + '/' + fmt(v.cfg.bb) + '</b>' + (v.cfg.ante ? ' · ante ' + fmt(v.cfg.ante) : '') + '</span>' +
      (tor ? '<span class="pk-pill">' + S.level + ' <b>' + M.level + '</b>' + (M.started ? ' · <span id="pk-lvl"></span>' : '') + '</span>' : '<span class="pk-pill">' + S.cashShort + '</span>') + '</div>' +
      '<div class="pk-tools"><button class="pk-tool pk-invb" id="pk-copy" data-l="' + esc(link) + '">🔗 ' + S.copy + '</button>' + (navigator.share ? '<button class="pk-tool" id="pk-share">' + S.share + '</button>' : '') +
      '<a class="pk-tool pk-wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent((EN ? 'Join my poker game on PokerEFX: ' : 'Únete a mi partida de póker en PokerEFX: ') + link) + '">' + S.whatsapp + '</a>' +
      '<button class="pk-tool pk-ico" id="pk-snd" aria-pressed="' + soundOn + '" title="' + S.sound + '" aria-label="' + S.sound + '">' + (soundOn ? '🔊' : '🔇') + '</button>' +
      '<button class="pk-tool pk-ico" id="pk-set" aria-expanded="' + !!app.setOpen + '" title="' + S.settings + '" aria-label="' + S.settings + '">⚙️</button>' +
      '<button class="pk-tool" id="pk-leave">' + S.leave + '</button></div>' + sets + '</div>';
    return '<div class="pk-room f-' + PREF.felt + (PREF.four ? ' pk-4c' : '') + (PREF.fx ? '' : ' pk-nofx') + '">' + top +
      '<div class="pk-main"><div class="pk-tablewrap"><div class="pk-table"><div class="pk-rail"><div class="pk-felt"><div class="pk-logo">PokerEFX</div><div class="pk-center"><div class="pk-board">' + board + '</div>' + pot + center + '</div></div></div>' + bets + dealer + seats + '</div>' +
      '<div id="pk-notes" class="pk-notes"></div>' + bar + '<div class="pk-mine">' + mine + '</div>' + hostc + '</div>' +
      '<aside class="pk-side"><div class="pk-tabs">' + tabs.map(t => '<button type="button" data-tab="' + t + '"' + (app.logTab === t ? ' class="on"' : '') + '>' + S[t] + '</button>').join('') + '</div><div class="pk-feed" id="pk-feed">' + feed + '</div>' +
      (app.logTab === 'chat' ? '<form id="pk-chat" class="pk-chatf"><input id="pk-say" maxlength="200" placeholder="' + S.say + '" autocomplete="off"><button class="btn btn--sm pri" type="submit">' + S.send + '</button></form>' : '') + '</aside></div>' +
      '<p class="small pk-legal">' + S.chipsOnly + ' ' + S.rules + '.</p></div>';
  }

  // ---------------- animation layer (lives outside the re-rendered DOM) ----------------
  const fxLayer = document.createElement('div'); fxLayer.className = 'pk-fx'; fxLayer.setAttribute('aria-hidden', 'true'); document.body.appendChild(fxLayer);
  function rc(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
  function snapFx() { const m = {}; root.querySelectorAll('[data-fk]').forEach(el => { m[el.dataset.fk] = rc(el); }); return m; }
  function fly(html, cls, a, b, o) {
    const g = document.createElement('div'); g.className = 'pk-ghost ' + (cls || ''); g.innerHTML = html; g.style.left = a.x + 'px'; g.style.top = a.y + 'px'; fxLayer.appendChild(g);
    const end = 'translate(calc(-50% + ' + (b.x - a.x) + 'px), calc(-50% + ' + (b.y - a.y) + 'px)) scale(' + (o.s1 || 1) + ') rotate(' + (o.rot || 0) + 'deg)';
    const an = g.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: end, opacity: o.o1 == null ? 1 : o.o1 }], { duration: o.d || 450, delay: o.delay || 0, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'both' });
    an.onfinish = () => g.remove(); setTimeout(() => g.remove(), (o.d || 450) + (o.delay || 0) + 400);
  }
  function runFx(before, pv, v) {
    const hd = v.hand, ph = pv && pv.hand; if (!hd || !app.fxReady) return;
    const tbl = $('.pk-table'); if (!tbl) return; const T = rc(tbl), mid = { x: T.x, y: T.y - T.h * 0.04 };
    const after = fk => { const el = root.querySelector('[data-fk="' + fk + '"]'); return el ? rc(el) : null; };
    const potR = after('pot') || before.pot || mid, mySeat = v.seats.findIndex(s => s && s.id === app.me.id);
    // dealer button slides to its new seat
    const d0 = before.dealer, del = root.querySelector('[data-fk="dealer"]');
    if (d0 && del && motionOK()) { const d1 = rc(del), dx = d0.x - d1.x, dy = d0.y - d1.y; if (Math.abs(dx) + Math.abs(dy) > 4) del.animate([{ transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))' }, { transform: 'translate(-50%,-50%)' }], { duration: 700, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
    if (!motionOK()) { if (hd.done && app.show && app.wonFx !== hd.no && hd.result) { app.wonFx = hd.no; if (hd.result.won[mySeat]) SND.win(); } return; }
    if (ph && ph.no === hd.no) {
      // bets are swept into the pot at the end of each street
      if (hd.street !== ph.street || (hd.done && !ph.done)) { let q = 0; for (const s in ph.pl) if (ph.pl[s].bet > 0 && before['bet' + s]) fly(chips(ph.pl[s].bet), 'pk-gchips', before['bet' + s], potR, { d: 420, delay: q++ * 45 }); if (q) setTimeout(SND.chips, 330); }
      // folded cards are thrown to the middle
      for (const s in hd.pl) if (hd.pl[s].folded && ph.pl[s] && !ph.pl[s].folded && before['cards' + s]) fly(cardHTML(null, 'pk-gc') + cardHTML(null, 'pk-gc'), 'pk-gfold', before['cards' + s], mid, { d: 460, o1: 0, s1: 0.55, rot: 35 });
    }
    // the pot goes to the winner(s)
    if (hd.done && app.show && app.wonFx !== hd.no && hd.result) {
      app.wonFx = hd.no; const from = before.pot || potR; let q = 0;
      for (const j in hd.result.won) { const to = after('ava' + j); if (to) fly(chips(hd.result.won[j]), 'pk-gchips pk-gwin', from, to, { d: 720, delay: 420 + q++ * 140, o1: 0.15, s1: 1.15 }); }
      setTimeout(() => (hd.result.won[mySeat] ? SND.win : SND.chips)(), 900);
    }
  }
  function bubble(id, html, cls, dur) {
    const a = root.querySelector('.pk-seat[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"] .pk-ava'); if (!a) return;
    const r = rc(a), g = document.createElement('div'); g.className = 'pk-bub ' + (cls || ''); g.innerHTML = html; g.style.left = r.x + 'px'; g.style.top = (r.y - r.h * 0.45) + 'px'; fxLayer.appendChild(g);
    const an = g.animate([{ transform: 'translate(-50%,-70%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-100%) scale(1.08)', opacity: 1, offset: 0.1 }, { transform: 'translate(-50%,-100%) scale(1)', opacity: 1, offset: 0.82 }, { transform: 'translate(-50%,-135%) scale(1)', opacity: 0 }], { duration: dur || 2600, easing: 'ease-out' });
    an.onfinish = () => g.remove();
  }

  function bindTable() {
    root.querySelectorAll('[data-sit]').forEach(b => b.addEventListener('click', () => trySit(+b.dataset.sit, 0)));
    root.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => request({ k: b.dataset.r })));
    root.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => { if (app.isHost) hostCmd(b.dataset.cmd, b.dataset.id); }));
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { app.logTab = b.dataset.tab; render(); }));
    const cp = $('#pk-copy'); if (cp) cp.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(cp.dataset.l); cp.textContent = '✓ ' + S.copied; });
    const sh = $('#pk-share'); if (sh) sh.addEventListener('click', () => navigator.share({ title: 'PokerEFX', text: EN ? 'Join my poker game' : 'Únete a mi partida de póker', url: $('#pk-copy').dataset.l }).catch(() => {}));
    $('#pk-snd').addEventListener('click', () => { soundOn = !soundOn; LS.set('sound', soundOn); if (soundOn) SND.chip(); render(); });
    $('#pk-set').addEventListener('click', () => { app.setOpen = !app.setOpen; render(); });
    root.querySelectorAll('[data-felt]').forEach(b => b.addEventListener('click', () => { PREF.felt = b.dataset.felt; LS.set('felt', PREF.felt); render(); }));
    root.querySelectorAll('[data-pref]').forEach(b => b.addEventListener('change', () => { const k = b.dataset.pref; if (k === 'sound') { soundOn = b.checked; LS.set('sound', soundOn); } else { PREF[k] = b.checked; LS.set(k, b.checked); } render(); }));
    const eb = $('#pk-emo'); if (eb) eb.addEventListener('click', () => { app.emoOpen = !app.emoOpen; render(); });
    root.querySelectorAll('[data-emo]').forEach(b => b.addEventListener('click', () => { const e = b.dataset.emo; if (Date.now() - (app.emoSent || 0) < 900) return; app.emoSent = Date.now(); send('emo', { id: app.me.id, e }); bubble(app.me.id, e, 'pk-emo'); app.emoOpen = false; render(); }));
    root.querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.pre, hd = app.st && app.st.v.hand; if (!hd) return; app.pre = app.pre && app.pre.t === t ? null : { t, hand: hd.no, amt: app.preAmt }; render(); }));
    $('#pk-leave').addEventListener('click', () => { if (app.isHost && !confirm(EN ? 'You are the host: if you leave, another player will take over. Leave?' : 'Eres el anfitrión: si sales, otro jugador dirigirá la sala. ¿Salir?')) return; if (!app.isHost) request({ k: 'stand' }); setTimeout(() => { location.href = location.pathname; }, 700); });
    const cf = $('#pk-chat'); if (cf) cf.addEventListener('submit', e => { e.preventDefault(); const t = $('#pk-say').value.trim(); if (t) { request({ k: 'chat', txt: t }); $('#pk-say').value = ''; } });
    const sl = $('#pk-slide'), num = $('#pk-num'), rv = $('#pk-rv');
    const setTo = x => { if (!app.bar) return; x = Math.max(app.bar.minTo, Math.min(app.bar.maxTo, Math.round(+x || 0))); if (sl) sl.value = x; if (num) num.value = x; if (rv) rv.textContent = fmt(x); app.raiseTo = x;
      if (sl) sl.style.setProperty('--fill', ((x - app.bar.minTo) / Math.max(1, app.bar.maxTo - app.bar.minTo) * 100).toFixed(1) + '%');
      root.querySelectorAll('[data-to]').forEach(b => b.classList.toggle('on', +b.dataset.to === x));
      const rb = root.querySelector('[data-a="raise"]'); if (rb) { rb.classList.toggle('pk-allin', x >= app.bar.maxTo); rb.classList.toggle('pk-raise', x < app.bar.maxTo); const sp = rb.querySelector('span'); if (sp && app.bar.maxTo > app.bar.minTo) sp.textContent = x >= app.bar.maxTo ? S.allin : app.bar.bet ? S.bet : S.raise; } };
    const rk = app.st && app.st.v.hand ? app.st.v.hand.no + '-' + app.st.v.hand.curBet + '-' + app.st.v.hand.street : '';
    if (app.bar && rk === app.raiseKey && app.raiseTo >= app.bar.minTo && app.raiseTo <= app.bar.maxTo) setTo(app.raiseTo); else { app.raiseTo = app.bar ? app.bar.minTo : 0; if (sl) setTo(app.raiseTo); }
    app.raiseKey = rk;
    if (sl) { sl.addEventListener('input', () => setTo(sl.value)); sl.addEventListener('wheel', e => { e.preventDefault(); setTo(app.raiseTo + (e.deltaY < 0 ? 1 : -1) * app.bar.step); }, { passive: false }); }
    if (num) { num.addEventListener('change', () => setTo(num.value)); num.addEventListener('input', () => { const x = +num.value; if (app.bar && x >= app.bar.minTo && x <= app.bar.maxTo) { app.raiseTo = x; if (rv) rv.textContent = fmt(x); if (sl) sl.value = x; } }); }
    root.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => setTo(app.raiseTo + (+b.dataset.step) * (app.bar ? app.bar.step : 1))));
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
  document.addEventListener('pointerdown', e => { if (root.contains(e.target)) app.ptr = true;
    if (app.setOpen && !e.target.closest('#pk-setp,#pk-set')) { app.setOpen = false; setTimeout(render, 0); }
    if (app.emoOpen && !e.target.closest('.pk-emow')) { app.emoOpen = false; setTimeout(render, 0); } }, true);
  const ptrUp = () => { if (!app.ptr) return; app.ptr = false; if (app.pendingRender) { app.pendingRender = false; setTimeout(render, 0); } };
  document.addEventListener('pointerup', ptrUp, true); document.addEventListener('pointercancel', ptrUp, true);
  document.addEventListener('keydown', e => {
    if (!app.st || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    const k = e.key.toLowerCase(); const btn = s => root.querySelector('[data-a="' + s + '"]');
    if (k === 'f' && btn('fold')) btn('fold').click();
    else if ((k === 'c' || k === ' ') && (btn('call') || btn('check'))) { e.preventDefault(); (btn('call') || btn('check')).click(); }
    else if (k === 'r' && btn('raise')) btn('raise').click();
    else if ((k === 'arrowup' || k === 'arrowdown' || k === '+' || k === '-') && $('#pk-slide')) { e.preventDefault(); const d = (k === 'arrowup' || k === '+') ? 1 : -1; const sl = $('#pk-slide'); sl.value = (+sl.value) + d * (+sl.step); sl.dispatchEvent(new Event('input')); }
    else if (k === 'escape') { app.setOpen = false; app.emoOpen = false; render(); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && app.baseTitle) document.title = app.baseTitle; });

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
