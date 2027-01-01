/* PokerEFX — "Laboratorio": what real tournament tables do (anonymous aggregates). Interactive explorers:
   rival map (VPIP/PFR), bluff checker by street/size/role, c-bet by flop texture, river call-or-fold. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), pc = x => x == null ? '–' : Math.round(100 * x) + '%';
  const TY = { reg: ['Regular', '#5f7c8a'], lag: ['Aggressive (LAG)', '#c8553d'], maniac: ['Maniac', '#7a2e8c'], fish: ['Recreational', '#3b9e8c'], nit: ['Nit', '#b8862f'] };
  const SZ = { 'pequeña': 'Small (≤ 40% of the pot)', media: 'Medium (40-80%)', grande: 'Large (> 80%)', sobreapuesta: 'Overbet (> 130%)' };
  const chips = (el, items, cur, on) => { el.innerHTML = items.map(([v, l]) => '<button type="button" class="chip' + (v === cur ? ' on' : '') + '" data-v="' + v + '">' + l + '</button>').join(''); el.onclick = e => { const b = e.target.closest('[data-v]'); if (b) on(b.dataset.v); }; };
  function gauge(fold, need, label) {
    const good = fold != null && need != null && fold > need, margin = fold != null && need != null ? fold - need : 0;
    return '<div class="gauge"><div class="gtrack"><span class="gfill" style="width:' + (100 * (fold || 0)).toFixed(1) + '%;background:' + (good ? 'var(--good)' : 'var(--bad)') + '"></span><span class="gneed" style="left:' + (100 * (need || 0)).toFixed(1) + '%"><em>needs ' + pc(need) + '</em></span></div>' +
      '<div class="gv"><b style="color:' + (good ? 'var(--good)' : 'var(--bad)') + '">' + pc(fold) + '</b> ' + label + '</div>' +
      '<p class="verd ' + (good ? 'ok' : 'no') + '">' + (good ? (margin > 0.1 ? 'Bluffing clearly wins: bet all your air.' : 'Bluffing earns little: bluff with hands that have some equity (draws).') : (margin > -0.08 ? 'Borderline: the pure bluff loses a little; bet only with draws and value.' : 'Bluffing loses money: bet only for value here.')) + '</p></div>';
  }
  fetch('/data/lab.json').then(r => r.json()).then(D => {
    // ---------------------------------------------------------------- 1. rival map
    const P = D.players.filter(p => p.vpip != null && p.pfr != null && TY[p.k]); let only = null;
    const W = 560, H = 360, X = v => 40 + (W - 60) * Math.min(v, 70) / 70, Y = v => H - 30 - (H - 50) * Math.min(v, 50) / 50;
    function map() {
      const pts = P.map(p => '<circle cx="' + X(p.vpip).toFixed(1) + '" cy="' + Y(p.pfr).toFixed(1) + '" r="' + Math.min(9, 2.5 + Math.sqrt(p.n) / 4).toFixed(1) + '" fill="' + TY[p.k][1] + '" fill-opacity="' + (only && only !== p.k ? 0.08 : 0.6) + '" stroke="' + TY[p.k][1] + '"><title>' + TY[p.k][0] + ' · VPIP ' + p.vpip + ' · PFR ' + p.pfr + ' · ' + p.n + ' hands</title></circle>').join('');
      const ax = [0, 10, 20, 30, 40, 50, 60, 70].map(v => '<line x1="' + X(v) + '" y1="' + (H - 30) + '" x2="' + X(v) + '" y2="20" class="grid"/><text x="' + X(v) + '" y="' + (H - 12) + '" class="tick">' + v + '</text>').join('') +
        [0, 10, 20, 30, 40, 50].map(v => '<line x1="40" y1="' + Y(v) + '" x2="' + (W - 20) + '" y2="' + Y(v) + '" class="grid"/><text x="32" y="' + (Y(v) + 4) + '" class="tick" text-anchor="end">' + v + '</text>').join('');
      $('lab-map').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Opponent map: VPIP vs PFR">' + ax + '<text x="' + (W / 2) + '" y="' + (H - 0) + '" class="axl">VPIP: % of hands played</text><text x="44" y="12" class="axl" style="text-anchor:start">PFR: % raised</text>' + pts + '</svg>';
      const cnt = {}; P.forEach(p => cnt[p.k] = (cnt[p.k] || 0) + 1);
      chips($('lab-types'), Object.keys(TY).map(k => [k, '<i style="background:' + TY[k][1] + '"></i>' + TY[k][0] + ' · ' + Math.round(100 * (cnt[k] || 0) / P.length) + '%']), only, v => { only = only === v ? null : v; map(); });
      const t = only || 'reg', pool = D.pool[t] || {}, avg = k => { const xs = P.filter(p => p.k === t && p[k] != null).map(p => p[k]); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
      const r = (a, b) => pool[b] ? pool[a] / pool[b] : null;
      $('lab-type').innerHTML = '<h3 style="margin:0 0 4px"><i class="dot" style="background:' + TY[t][1] + '"></i>' + TY[t][0] + '</h3><p class="small" style="margin:0 0 10px">' + (only ? 'Average of players of this type.' : 'Tap a type to see its profile.') + '</p>' +
        '<div class="kv"><span>Plays (VPIP)</span><b>' + Math.round(avg('vpip')) + '%</b><span>Raises (PFR)</span><b>' + Math.round(avg('pfr')) + ' %</b><span>3-bet</span><b>' + (avg('three') != null ? Math.round(avg('three')) + '%' : '–') + '</b>' +
        '<span>Calls an open</span><b>' + pc(r('op_c', 'op_n')) + '</b><span>Defends the BB vs a steal</span><b>' + pc(r('st_c', 'st_n')) + '</b><span>Folds to a c-bet</span><b>' + pc(r('fc_f', 'fc_n')) + '</b></div>' +
        '<p class="small" style="margin-top:10px">' + ({ reg: 'Plays close to the chart. Bluff where he folds (flop and turn) and believe his big river bets.', lag: 'Opens and 3-bets a lot. Defend a little wider, bet for value and call more with medium hands.', maniac: 'Raises almost everything. Let him bluff, call more and don\'t bluff him.', fish: 'Plays many hands by calling or limping. Isolate his limps big and thin value bet; don\'t bluff him.', nit: 'Plays very few hands. Steal his blinds and don\'t call his raises without a hand.' })[t] + '</p>';
    }
    map();
    // ---------------------------------------------------------------- 2. does my bluff work? (flop / turn)
    const B = { st: 'flop', role: 'cbet', sz: 'pequeña' };
    function bluff() {
      chips($('lab-bst'), [['flop', 'Flop'], ['turn', 'Turn']], B.st, v => { B.st = v; bluff(); });
      chips($('lab-brole'), [['cbet', 'You are the aggressor (c-bet / barrel)'], ['other', 'They check and you bet']], B.role, v => { B.role = v; bluff(); });
      chips($('lab-bsz'), [['pequeña', 'Small · 1/3'], ['media', 'Medium · 2/3'], ['grande', 'Large · pot or more']], B.sz, v => { B.sz = v; bluff(); });
      const d = (D.street[B.st][B.role] || {})[B.sz];
      $('lab-bout').innerHTML = d ? gauge(d.fold, d.need, 'of the time they fold (' + d.n.toLocaleString('en-US') + ' bets measured)') : '<p class="small">Not enough data.</p>';
      const K = D.street[B.st].kinds || {};
      $('lab-bkinds').innerHTML = '<div class="lab">Fold rate by who faces the bet (all bets)</div>' + ['reg', 'lag', 'maniac', 'fish'].filter(k => K[k]).map(k => '<div class="hb"><span>' + TY[k][0] + '</span><div class="bar"><span style="width:' + (100 * K[k].fold).toFixed(1) + '%;background:' + TY[k][1] + '"></span></div><b>' + pc(K[k].fold) + '</b></div>').join('');
      const cr = D.street.flop.raises && D.street.flop.raises.cr;
      $('lab-bcr').innerHTML = cr ? 'And the flop check-raise bluff? They fold <b>' + pc(cr.fold) + '</b> and you\'d need ' + pc(cr.need) + ': ' + (cr.fold > cr.need ? 'funciona.' : 'loses money; check-raise with value and draws.') : '';
    }
    bluff();
    // ---------------------------------------------------------------- 3. c-bet by flop texture
    const TX = Object.keys(D.tex).filter(k => D.tex[k].pop && D.tex[k].pop.n >= 40); let tx = TX.includes('A alta seca') ? 'A alta seca' : TX[0];
    // nombre del tipo de flop para leer. La clave de los datos no se traduce (en inglés dejaba de encontrarlos); en /en/ se cambia solo lo que se ve
    const TXL = k => document.documentElement.lang !== 'en' ? k : ({ 'A alta seca': 'Ace-high dry', 'K/Q alta seca': 'K/Q-high dry', 'J/T alta seca': 'J/T-high dry', 'baja seca': 'low dry', 'alta conectada': 'high connected', 'media/baja conectada': 'mid/low connected', doblada: 'paired', monocolor: 'monotone' })[k] || k;
    const EX = { 'A alta seca': 'A♠ 7♦ 2♣', 'K/Q alta seca': 'K♥ 8♣ 3♦', 'J/T alta seca': 'J♣ 6♦ 2♥', 'baja seca': '8♦ 4♣ 2♠', 'alta conectada': 'K♦ Q♣ T♥', 'media/baja conectada': '9♠ 8♦ 6♣', 'doblada': 'Q♠ Q♦ 5♣', 'monocolor': 'T♥ 7♥ 3♥' };
    function tex() {
      chips($('lab-tex'), TX.map(k => [k, TXL(k)]), tx, v => { tx = v; tex(); });
      const d = D.tex[tx], s = d.pop_small || {}, b = d.pop_big || {};
      $('lab-tout').innerHTML = '<div class="flop">' + (EX[tx] || '').split(' ').map(c => '<span class="pc ' + ({ '♥': 'h', '♦': 'd', '♣': 'c', '♠': '' })[c.slice(-1)] + '">' + c.slice(0, -1) + '<small>' + c.slice(-1) + '</small></span>').join('') + '<span class="small">example</span></div>' +
        '<div class="two"><div><div class="lab">Small c-bet</div>' + gauge(s.fold, s.need, 'fold') + '</div><div><div class="lab">Large c-bet</div>' + gauge(b.fold, b.need, 'fold') + '</div></div>' +
        '<p class="small">They check-raise ' + pc(d.pop.raise_) + ' of the time · ' + d.pop.n.toLocaleString('en-US') + ' c-bets measured on this flop type.</p>';
    }
    tex();
    // ---------------------------------------------------------------- 4. river: call or fold?
    const RV = { sz: 'media', who: 'pop' };
    function river() {
      chips($('lab-rsz'), D.river.sizes.filter(s => D.river.pop[s]).map(s => [s, SZ[s] || s]), RV.sz, v => { RV.sz = v; river(); });
      chips($('lab-rwho'), [['pop', 'Any villain']].concat(['reg', 'lag', 'maniac', 'fish'].filter(k => D.river.kinds[k]).map(k => [k, TY[k][0]])), RV.who, v => { RV.who = v; river(); });
      const src = RV.who === 'pop' ? D.river.pop : D.river.kinds[RV.who], d = src && (src[RV.sz] && src[RV.sz].sd >= 12 ? src[RV.sz] : src.todas);
      if (!d) { $('lab-rout').innerHTML = ''; return; }
      const parts = [['farol', 'Bluff (nothing)', '#c9cfd6'], ['par_baja', 'Low or middle pair', '#d6a23a'], ['par_alta', 'Top pair', '#3b7d5c'], ['fuerte', 'Two pair or better', '#c8553d']];
      const beatPair = (d.farol || 0) + (d.par_baja || 0);
      $('lab-rout').innerHTML = '<div class="lab">What they show at showdown when they bet like this' + (src[RV.sz] && src[RV.sz].sd >= 12 ? '' : ' (all bets: few samples of this size)') + '</div>' +
        '<div class="stack">' + parts.map(([k, l, c]) => '<span style="flex:' + (d[k] || 0).toFixed(3) + ';background:' + c + '" title="' + l + ' ' + pc(d[k]) + '">' + ((d[k] || 0) > 0.08 ? pc(d[k]) : '') + '</span>').join('') + '</div>' +
        '<div class="legend2">' + parts.map(([k, l, c]) => '<span><i style="background:' + c + '"></i>' + l + ' ' + pc(d[k]) + '</span>').join('') + '</div>' +
        '<p class="verd ' + (beatPair > d.need_call ? 'ok' : 'no') + '">A top pair beats <b>' + pc(beatPair) + '</b> of these bets and to call you need ' + pc(d.need_call) + ': ' + (beatPair > d.need_call + 0.05 ? '<b>call with a pair</b>.' : beatPair > d.need_call - 0.05 ? 'borderline: call with the top part of your pairs.' : '<b>fold your pairs</b>; call with two pair or better.') + '</p>' +
        '<p class="small">' + d.sd + ' hands shown out of ' + d.n.toLocaleString('en-US') + ' river bets measured.</p>';
    }
    river();
  }).catch(() => { document.querySelectorAll('.labout').forEach(e => e.textContent = 'The data could not be loaded.'); });
})();
