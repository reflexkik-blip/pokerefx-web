/* PokerEFX — home page demo: a real chart spot, a random hand, your decision and the solver's answer. */
(function () {
  'use strict';
  const RK = 'AKQJT98765432', SUITS = [['♠', 's'], ['♥', 'h'], ['♦', 'd'], ['♣', 'c']];
  const N = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) N.push(i === j ? RK[i] + RK[j] : i < j ? RK[i] + RK[j] + 's' : RK[j] + RK[i] + 'o');
  const $ = id => document.getElementById(id), box = $('demo');
  if (!box) return;
  const kind = c => c === 'F' ? 'F' : c === 'C' ? 'C' : c === 'L' ? 'L' : c === 'A' ? 'A' : 'R';
  const name = (c, sp) => c === 'C' && sp && (/^bb-vs-limp/.test(sp.slug || '') || /^BB (contra limp|vs (the )?SB limp|vs limp)/.test(sp.t || '')) ? 'Check' : ({ F: 'Fold', C: 'Call', L: 'Limp', A: 'All-in' })[c] || 'Raise to ' + c.slice(1).replace('.', '.');
  const COL = { F: 'var(--k-F)', C: 'var(--k-C)', L: 'var(--k-L)', A: 'var(--k-A)', R: 'var(--k-R)' };
  let D = null, cur = null, score = [0, 0];
  const rnd = n => Math.floor(Math.random() * n);

  function deal() {
    const sp = D[rnd(D.length)];
    // prefer hands near the edge of the range: that is where people make mistakes
    let k, tries = 0;
    do { k = rnd(169); tries++; } while (tries < 40 && Math.max(...sp.F[k]) > .97 && kind(sp.ac[sp.F[k].indexOf(Math.max(...sp.F[k]))]) === 'F' && Math.random() < .8);
    const h = N[k], s1 = rnd(4); let s2 = rnd(4);
    if (h.length === 2) { while (s2 === s1) s2 = rnd(4); } else if (h[2] === 's') s2 = s1; else { while (s2 === s1) s2 = rnd(4); }
    cur = { sp, k, cards: [[h[0], SUITS[s1]], [h[1], SUITS[s2]]] };
    render(null);
  }
  function card([r, s]) { return '<span class="pc ' + s[1] + '">' + (r === 'T' ? '10' : r) + '<small>' + s[0] + '</small></span>'; }
  function grid(sp, k) {
    let h = '<div class="dg" aria-hidden="true">';
    for (let i = 0; i < 169; i++) { const f = sp.F[i]; const m = f.indexOf(Math.max(...f)); h += '<i style="background:' + COL[kind(sp.ac[m])] + (i === k ? ';outline:2px solid var(--accent);outline-offset:-1px;transform:scale(1.35);z-index:2;position:relative' : '') + '"></i>'; }
    return h + '</div>';
  }
  const POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
  function table(sp, cards) {
    const m = sp.slug.match(/^(open|bb|sb|btn|co|hj|utg)-/), hero = (sp.slug.startsWith('open-') ? sp.slug.split('-')[1] : m[1]).toUpperCase();
    const v = sp.slug.match(/vs-(open|all-in|limp)-([a-z]+)/), vil = v ? v[2].toUpperCase() : null, va = v ? { open: 'Raise 2', 'all-in': 'All-in', limp: 'Limp' }[v[1]] : '';
    const h = POS.indexOf(hero), slots = ['s0', 's1', 's2', 's3', 's4', 's5'];
    let seats = '', dslot = 0;
    for (let i = 0; i < 6; i++) {
      const p = POS[(h + i) % 6], pi = POS.indexOf(p); if (p === 'BTN') dslot = i;
      let st = '', cls = 'seat ' + slots[i];
      if (p === hero) { st = 'You'; cls += ' me'; } else if (p === vil) { st = va; cls += ' on'; } else if (pi < h && p !== 'SB' && p !== 'BB') { st = 'Fold'; cls += ' out'; } else if (p === 'SB' && pi < h) { st = 'Fold'; cls += ' out'; } else st = p === 'SB' ? '0,5' : p === 'BB' ? '1' : '';
      seats += '<span class="' + cls + '"><b>' + p + (p === 'BTN' ? ' <i class="btnd" title="Botón del dealer">D</i>' : '') + '</b>' + (st ? '<em>' + st + '</em>' : '') + '</span>';
    }
    return '<div class="tbl" aria-hidden="true"><div class="felt"><div class="dc">' + cards.map(card).join('') + '</div></div>' + seats + '</div>';
  }
  function render(choice) {
    const { sp, k, cards } = cur, f = sp.F[k];
    let v = '';
    if (choice != null) {
      const best = f.indexOf(Math.max(...f)), fr = f[choice];
      const ok = fr >= .5 || choice === best, mix = !ok && fr >= .15;
      score[1]++; if (ok) score[0]++;
      v = '<div class="dv ' + (ok ? 'ok' : mix ? 'mx' : 'ko') + '"><b>' + (ok ? 'Correct' : mix ? 'Acceptable' : 'Mistake') + '</b> — the solver with ' + N[k] + ': ' +
        sp.ac.map((c, a) => f[a] > .005 ? name(c, sp) + ' ' + Math.round(100 * f[a]) + '%' : '').filter(Boolean).join(' · ') + '</div>' +
        grid(sp, k) + '<div class="acts"><button class="btn btn--secondary" type="button" id="dnext">Deal another hand</button><a class="link" href="rangos/' + sp.slug + '/">See the full chart</a></div>';
    }
    box.innerHTML = '<div class="dh"><span class="chip2">ChipEV · ' + sp.S + ' bb</span><span class="small2">' + (score[1] ? 'Correct ' + score[0] + '/' + score[1] : 'Blinds 0.5/1 · ante 1') + '</span></div>' +
      table(sp, cards) + '<p class="dt">' + sp.t + '</p><p class="small2">' + sp.sub + ' What do you do?</p>' +
      (choice == null ? '<div class="acts">' + sp.ac.map((c, a) => '<button class="act" type="button" data-a="' + a + '" style="--c:' + (name(c, sp) === 'Check' ? '#4f7a99' : COL[kind(c)]) + '">' + name(c, sp) + '</button>').join('') + '</div>' : v);
    box.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => render(+b.dataset.a)));
    const nx = $('dnext'); if (nx) nx.addEventListener('click', deal);
  }
  fetch('/data/demo.json').then(r => r.json()).then(d => { D = d; deal(); }).catch(() => { box.innerHTML = '<p class="small2">The demo could not be loaded. <a href="simulador/">Open the simulator</a>.</p>'; });
})();
