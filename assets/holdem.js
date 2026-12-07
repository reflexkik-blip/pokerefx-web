/* PokerEFX — No-Limit Texas Hold'em table engine for the play-with-friends rooms (jugar/).
   Pure logic, no DOM: the room host runs it and broadcasts the public view. Works in the browser (window.FPH) and in Node
   (module.exports) for tests. Hand strength comes from engine.js (FPE.evalCards) when present, else from the copy below.
   Rules: blinds (+ optional ante), heads-up button posts the small blind and acts first preflop, minimum raise = last full
   raise, an all-in for less than a full raise does not reopen the betting, uncalled bets are returned, side pots,
   split pots with odd chips to the first winner left of the button. */
(function (G) {
  'use strict';
  const RK = '23456789TJQKA', SU = 'shdc';
  const cardStr = c => RK[c >> 2] + SU[c & 3];

  // ---- 7-card evaluator (same encoding as engine.js) ----
  function pop(m) { let n = 0; while (m) { m &= m - 1; n++; } return n; }
  function straightHigh(m) { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h; return (m & 0x100F) === 0x100F ? 3 : -1; }
  function topK(m, k, ex) { let v = 0, n = 0; for (let r = 12; r >= 0 && n < k; r--) if ((m >> r) & 1 && r !== ex[0] && r !== ex[1]) { v = (v << 4) | r; n++; } return v; }
  function evalCards(cs) {
    const CNT = new Array(13).fill(0), SM = [0, 0, 0, 0]; let rm = 0;
    for (const c of cs) { const r = c >> 2; CNT[r]++; SM[c & 3] |= 1 << r; rm |= 1 << r; }
    let fl = 0; for (let s = 0; s < 4; s++) if (pop(SM[s]) >= 5) fl = SM[s];
    if (fl) { const sh = straightHigh(fl); if (sh >= 0) return (8 << 20) | sh; }
    let quad = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
    for (let r = 12; r >= 0; r--) { const k = CNT[r]; if (k === 4) quad = r; else if (k === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; } else if (k === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; } }
    if (quad >= 0) return (7 << 20) | (quad << 4) | topK(rm, 1, [quad, -1]);
    if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return (6 << 20) | (t1 << 4) | Math.max(t2, p1);
    if (fl) return (5 << 20) | topK(fl, 5, [-1, -1]);
    const st = straightHigh(rm); if (st >= 0) return (4 << 20) | st;
    if (t1 >= 0) return (3 << 20) | (t1 << 8) | topK(rm, 2, [t1, -1]);
    if (p2 >= 0) return (2 << 20) | (p1 << 8) | (p2 << 4) | topK(rm, 1, [p1, p2]);
    if (p1 >= 0) return (1 << 20) | (p1 << 12) | topK(rm, 3, [p1, -1]);
    return topK(rm, 5, [-1, -1]);
  }
  const CAT = { es: ['Carta alta', 'Pareja', 'Doble pareja', 'Trío', 'Escalera', 'Color', 'Full', 'Póker', 'Escalera de color'],
                en: ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'] };
  function handName(score, lang) { const c = score >> 20; if (c === 8 && (score & 15) === 12) return lang === 'en' ? 'Royal flush' : 'Escalera real'; return CAT[lang === 'en' ? 'en' : 'es'][c]; }

  // ---- randomness: crypto when available ----
  function rnd(n) {
    const cr = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : null;
    if (cr) { const lim = Math.floor(0x100000000 / n) * n, a = new Uint32Array(1); do cr.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
    return Math.floor(Math.random() * n);
  }
  function shuffled() { const d = []; for (let i = 0; i < 52; i++) d.push(i); for (let i = 51; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; }

  // ---- table ----
  // seat: {id, name, stack, sitOut, away} ; hand player record: {seat, bet, total, folded, allin, acted, canRaise, cards}
  function newTable(cfg) {
    return { cfg: Object.assign({ seats: 6, sb: 10, bb: 20, ante: 0, stack: 1000 }, cfg), seats: Array(cfg.seats || 6).fill(null), button: -1, handNo: 0, hand: null };
  }
  const nextSeat = (T, from, ok) => { const n = T.seats.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (ok(i)) return i; } return -1; };
  const inGame = (T, i) => T.seats[i] && !T.seats[i].sitOut && T.seats[i].stack > 0;
  function canStart(T) { return T.seats.filter((s, i) => inGame(T, i)).length >= 2; }

  function startHand(T, deck) {
    if (!canStart(T)) return null;
    T.handNo++;
    T.button = nextSeat(T, T.button < 0 ? T.seats.length - 1 : T.button, i => inGame(T, i));
    const active = []; for (let k = 0; k < T.seats.length; k++) { const i = (T.button + k) % T.seats.length; if (inGame(T, i)) active.push(i); }
    const H = { no: T.handNo, deck: deck || shuffled(), board: [], street: 0, pl: {}, order: active, toAct: -1, curBet: 0, minRaise: T.cfg.bb,
                pots: [], log: [], done: false, result: null, lastAggr: -1 };
    for (const i of active) H.pl[i] = { seat: i, bet: 0, total: 0, folded: false, allin: false, acted: false, canRaise: true, cards: [] };
    T.hand = H;
    const post = (i, amt, what) => { const P = H.pl[i], s = T.seats[i]; const a = Math.min(amt, s.stack); s.stack -= a; P.bet += a; P.total += a; if (s.stack === 0) P.allin = true; H.log.push({ s: i, a: what, v: a }); return a; };
    const hu = active.length === 2;
    const sbSeat = hu ? T.button : active[1], bbSeat = hu ? active[1] : active[2 % active.length];
    H.sbSeat = sbSeat; H.bbSeat = bbSeat;
    // ante: big blind ante (the BB alone posts it, dead money) when cfg.bbAnte, else every player posts it
    if (T.cfg.ante > 0) for (const i of (T.cfg.bbAnte ? [bbSeat] : active)) { const s = T.seats[i]; const a = Math.min(T.cfg.ante, s.stack); s.stack -= a; H.pl[i].total += a; H.antes = (H.antes || 0) + a; if (s.stack === 0) H.pl[i].allin = true; H.log.push({ s: i, a: 'ante', v: a }); }
    post(sbSeat, T.cfg.sb, 'sb'); post(bbSeat, T.cfg.bb, 'bb');
    H.curBet = Math.max(H.pl[sbSeat].bet, H.pl[bbSeat].bet, T.cfg.bb);
    // deal two cards each, starting left of the button
    for (let r = 0; r < 2; r++) for (let k = 1; k <= active.length; k++) { const i = active[k % active.length]; H.pl[i].cards.push(H.deck.pop()); }
    H.toAct = firstToAct(T, bbSeat);
    if (H.toAct < 0) runOut(T);
    return H;
  }
  const live = (H, i) => H.pl[i] && !H.pl[i].folded && !H.pl[i].allin;
  function firstToAct(T, after) { const H = T.hand; return nextSeat(T, after, i => live(H, i)); }

  function legal(T, i) {
    const H = T.hand; if (!H || H.done || H.toAct !== i) return null;
    const P = H.pl[i], st = T.seats[i].stack, toCall = Math.min(H.curBet - P.bet, st);
    const maxTo = P.bet + st;
    let minTo = H.curBet + H.minRaise; if (H.curBet === 0) minTo = Math.min(T.cfg.bb, maxTo);
    const othersLive = H.order.some(j => j !== i && live(H, j));
    const canRaise = P.canRaise && maxTo > H.curBet && othersLive;
    return { fold: toCall > 0, check: toCall === 0, call: toCall > 0 ? toCall : 0, raise: canRaise, minTo: Math.min(minTo, maxTo), maxTo, bet: H.curBet === 0, pot: potTotal(H) };
  }
  function potTotal(H) { let t = 0; for (const k in H.pl) t += H.pl[k].total; return t; }

  // act: {t:'fold'|'check'|'call'|'raise', to}
  function act(T, i, a) {
    const H = T.hand, L = legal(T, i); if (!L) return false;
    const P = H.pl[i], S = T.seats[i];
    if (a.t === 'fold') { if (!L.fold) a = { t: 'check' }; else { P.folded = true; H.log.push({ s: i, a: 'fold' }); } }
    if (a.t === 'check') { if (!L.check) return false; H.log.push({ s: i, a: 'check' }); }
    if (a.t === 'call') { if (!L.call) { if (L.check) { H.log.push({ s: i, a: 'check' }); } else return false; } else { const c = L.call; S.stack -= c; P.bet += c; P.total += c; if (!S.stack) P.allin = true; H.log.push({ s: i, a: P.allin ? 'allin' : 'call', v: P.bet }); } }
    if (a.t === 'raise') {
      if (!L.raise) return false;
      let to = Math.floor(+a.to || 0); to = Math.max(L.minTo, Math.min(L.maxTo, to));
      const add = to - P.bet; S.stack -= add; P.bet = to; P.total += add; if (!S.stack) P.allin = true;
      const inc = to - H.curBet;
      const full = inc >= H.minRaise;
      for (const k of H.order) if (k !== i) { const Q = H.pl[k]; if (full) Q.canRaise = true; else if (Q.acted) Q.canRaise = false; Q.acted = false; }
      if (full) H.minRaise = inc;   // an all-in for less than a full raise does not reopen the betting for players who already acted
      H.curBet = to; H.lastAggr = i;
      H.log.push({ s: i, a: P.allin ? 'allin' : (L.bet ? 'bet' : 'raise'), v: to });
    }
    P.acted = true;
    advance(T, i);
    return true;
  }

  function advance(T, last) {
    const H = T.hand;
    const notFolded = H.order.filter(j => !H.pl[j].folded);
    if (notFolded.length === 1) return finish(T, notFolded);
    const pending = H.order.filter(j => live(H, j) && (!H.pl[j].acted || H.pl[j].bet < H.curBet));
    if (pending.length) { H.toAct = nextSeat(T, last, j => live(H, j) && (!H.pl[j].acted || H.pl[j].bet < H.curBet)); return; }
    endStreet(T);
  }
  function returnUncalled(T) {
    const H = T.hand; const bets = H.order.filter(j => H.pl[j]).map(j => H.pl[j].bet).sort((a, b) => b - a);
    if (bets.length < 2 || bets[0] === bets[1]) return;
    const top = H.order.find(j => H.pl[j].bet === bets[0]); const back = bets[0] - bets[1];
    H.pl[top].bet -= back; H.pl[top].total -= back; T.seats[top].stack += back; if (T.seats[top].stack > 0) H.pl[top].allin = false;
    H.log.push({ s: top, a: 'return', v: back });
  }
  function endStreet(T) {
    const H = T.hand;
    returnUncalled(T);
    for (const j of H.order) { const P = H.pl[j]; P.bet = 0; P.acted = false; P.canRaise = true; }
    H.curBet = 0; H.minRaise = T.cfg.bb; H.lastAggr = -1;
    if (H.street === 3) return showdown(T);
    dealStreet(T);
    const canAct = H.order.filter(j => live(H, j));
    if (canAct.length < 2) return runOut(T);
    H.toAct = firstToAct(T, T.button);
  }
  function dealStreet(T) {
    const H = T.hand; H.street++; H.deck.pop(); // burn
    const n = H.street === 1 ? 3 : 1; for (let k = 0; k < n; k++) H.board.push(H.deck.pop());
    H.log.push({ a: 'street', v: H.street, board: H.board.slice() });
  }
  function runOut(T) {
    const H = T.hand; returnUncalled(T); H.runout = true;
    for (const j of H.order) H.pl[j].bet = 0;
    while (H.street < 3) dealStreet(T);
    showdown(T);
  }
  function buildPots(H) {
    const contrib = H.order.map(j => ({ j, t: H.pl[j].total, f: H.pl[j].folded }));
    const levels = [...new Set(contrib.filter(c => !c.f).map(c => c.t))].sort((a, b) => a - b);
    const pots = []; let prev = 0;
    for (const lv of levels) {
      let amt = 0; for (const c of contrib) amt += Math.max(0, Math.min(c.t, lv) - prev);
      const elig = contrib.filter(c => !c.f && c.t >= lv).map(c => c.j);
      if (amt > 0) pots.push({ amt, elig }); prev = lv;
    }
    // chips from folded players above the highest live level (can't happen after returnUncalled, but keep them)
    let rest = 0; for (const c of contrib) rest += Math.max(0, c.t - prev); if (rest && pots.length) pots[pots.length - 1].amt += rest;
    return pots;
  }
  function award(T, pots, scores) {
    const H = T.hand, n = T.seats.length, won = {};
    for (const p of pots) {
      let best = -1, win = [];
      for (const j of p.elig) { const s = scores ? scores[j] : 0; if (s > best) { best = s; win = [j]; } else if (s === best) win.push(j); }
      win.sort((a, b) => ((a - T.button - 1 + n) % n) - ((b - T.button - 1 + n) % n));
      const share = Math.floor(p.amt / win.length); let odd = p.amt - share * win.length;
      for (const j of win) { const v = share + (odd > 0 ? 1 : 0); if (odd > 0) odd--; T.seats[j].stack += v; won[j] = (won[j] || 0) + v; }
      p.win = win;
    }
    return won;
  }
  function finish(T, winners) {
    const H = T.hand; returnUncalled(T);
    const pots = buildPots(H); const won = award(T, pots, null);
    H.pots = pots; H.done = true; H.toAct = -1; H.result = { won, showdown: false };
    H.log.push({ a: 'win', won });
  }
  function showdown(T) {
    const H = T.hand; const scores = {}, names = {};
    for (const j of H.order) if (!H.pl[j].folded) { scores[j] = evalCards(H.pl[j].cards.concat(H.board)); }
    const pots = buildPots(H); const won = award(T, pots, scores);
    H.pots = pots; H.done = true; H.toAct = -1; H.result = { won, showdown: true, scores };
    H.log.push({ a: 'win', won });
  }

  // public view of the table for everybody (no hole cards unless shown at showdown)
  function view(T) {
    const H = T.hand;
    const v = { cfg: T.cfg, button: T.button, handNo: T.handNo, seats: T.seats.map(s => s && { id: s.id, name: s.name, av: s.av, stack: s.stack, sitOut: !!s.sitOut, sitOutNext: !!s.sitOutNext, away: !!s.away, bot: !!s.bot }) };
    if (H) {
      v.hand = { no: H.no, board: H.board.map(cardStr), street: H.street, toAct: H.toAct, curBet: H.curBet, minRaise: H.minRaise, pot: potTotal(H), done: H.done, sb: H.sbSeat, bb: H.bbSeat,
                 pl: {}, log: H.log.slice(-40), pots: H.done ? H.pots.map(p => ({ amt: p.amt, win: p.win })) : null };
      for (const j of H.order) { const P = H.pl[j]; v.hand.pl[j] = { bet: P.bet, total: P.total, folded: P.folded, allin: P.allin }; }
      if (H.done && H.result) {
        v.hand.result = { won: H.result.won, showdown: H.result.showdown };
        if (H.result.showdown) { v.hand.shown = {}; v.hand.best = {}; for (const j in H.result.scores) { v.hand.shown[j] = H.pl[j].cards.map(cardStr); v.hand.best[j] = H.result.scores[j]; } }
      }
    }
    return v;
  }

  const API = { newTable, startHand, legal, act, view, canStart, evalCards, handName, cardStr, shuffled, nextSeat, potTotal, inGame };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.FPH = API;
})(typeof window !== 'undefined' ? window : globalThis);
