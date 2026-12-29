/* PokerEFX — «¿Es all-in tu mano?» (aprende/rangos-push-fold.html): una mano y todos los stacks, de 5 a 25 ciegas.
   Datos: data/pushfold.json (lo hace pushfold_tool.py con la librería del solver). Pruebas: tests_pushfold.py.
   Un enlace puede abrir una respuesta concreta: …/rangos-push-fold.html#pf=BTN-10-K5s */
(function () {
  'use strict';
  const RK = 'AKQJT98765432', SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB'], ST = [5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 25], H = [];
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) H.push(i === j ? RK[i] + RK[j] : i < j ? RK[i] + RK[j] + 's' : RK[j] + RK[i] + 'o');

  // 'AAAFFRR' y sus stacks -> tramos seguidos con la misma jugada: [{a:'A', f:5, t:7}, …]
  function runs(s, st) {
    const r = [];
    [...s].forEach((a, i) => { const l = r[r.length - 1]; if (l && l.a === a) l.t = st[i]; else r.push({ a, f: st[i], t: st[i] }); });
    return r;
  }
  function say(r, en) {
    const V = en ? { A: 'all-in', R: 'raise small', L: 'just call the blind (limp)', F: 'fold' } : { A: 'all-in', R: 'sube pequeño', L: 'solo paga la ciega (limp)', F: 'tírala' };
    const bb = en ? ' big blinds' : ' ciegas', x = r[0];
    if (r.length === 1) {
      if (x.a === 'F') return en ? 'Fold: not an all-in even with 5 big blinds.' : 'Tírala: ni con 5 ciegas es all-in.';
      return en ? 'Always ' + V[x.a] + ', from ' + x.f + ' to ' + x.t + bb + '.' : V[x.a][0].toUpperCase() + V[x.a].slice(1) + ' siempre, de ' + x.f + ' a ' + x.t + bb + '.';
    }
    return r.map((z, i) => {
      const uno = z.f === z.t;
      if (i) return (uno ? (en ? 'With ' : 'Con ') + z.f : en ? 'From ' + z.f + ' to ' + z.t : 'De ' + z.f + ' a ' + z.t) + ', ' + V[z.a] + '.';
      if (z.a === 'A') return 'All-in ' + (uno ? (en ? 'with ' : 'con ') : en ? 'up to ' : 'hasta ') + z.t + bb + '.';
      return (uno ? (en ? 'With ' : 'Con ') : en ? 'Up to ' : 'Hasta ') + z.t + bb + ', ' + V[z.a] + '.';
    }).join(' ');
  }
  function parse(hash) {
    const m = /^#pf=([A-Z]+)-(\d+)-(\w{2,3})$/.exec(hash || ''); if (!m) return null;
    const p = SEATS.indexOf(m[1]), s = +m[2];
    return p < 0 || !ST.includes(s) || !H.includes(m[3]) ? null : { p, s, h: m[3] };
  }
  if (typeof module === 'object' && module.exports) { module.exports = { runs, say, parse }; return; }

  const box = document.getElementById('pf'); if (!box) return;
  const en = document.documentElement.lang === 'en';
  const T = en ? {
    seat: ['Under the gun (first to act)', 'Hijack', 'Cutoff', 'Button', 'Small blind'], act: { A: 'All-in', R: 'Raise small', L: 'Limp', F: 'Fold' },
    pos: 'Your position', bb: ' big blinds', mine: 'Your big blinds: tap a number', hand: 'Your hand', all: n => 'All hands: ' + n + '% go all-in here', err: 'The chart could not load. Reload the page to try again.'
  } : {
    seat: ['UTG (el primero en hablar)', 'Hijack', 'Cutoff', 'Botón', 'Ciega pequeña'], act: { A: 'All-in', R: 'Sube pequeño', L: 'Limp', F: 'Tírala' },
    pos: 'Tu posición', bb: ' ciegas', mine: 'Tus ciegas: toca un número', hand: 'Tu mano', all: n => 'De todas las manos, aquí van all-in el ' + n + ' %', err: 'No se ha podido cargar la tabla. Recarga la página para probar otra vez.'
  };
  box.setAttribute('data-no-tr', '');
  const now = parse(location.hash) || { p: 3, s: 10, h: 'K5s' };
  const btn = (attr, txt) => '<button type="button" ' + attr + '>' + txt + '</button>';

  function start(D) {
    box.innerHTML = '<div class="pf-seats" role="group" aria-label="' + T.pos + '">' + SEATS.map((x, i) => btn('data-p="' + i + '" title="' + T.seat[i] + '"', x)).join('') + '</div>' +
      '<div class="pf-out"><div class="pf-h"><b></b><span></span></div><div class="pf-act"></div><p class="pf-say" aria-live="polite"></p>' +
      '<div><div class="pf-strip" role="group" aria-label="' + T.mine + '">' + ST.map(s => btn('data-s="' + s + '"', s)).join('') + '</div><div class="pf-k">' + T.mine + '</div></div>' +
      '<div class="pf-lg"></div></div><div class="pf-grid" role="group" aria-label="' + T.hand + '">' + H.map(h => btn('data-h="' + h + '"', h)).join('') + '</div>';
    const q = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)];
    const seats = all('[data-p]'), strip = all('[data-s]'), cells = all('[data-h]');
    const on = (b, v) => b.setAttribute('aria-pressed', v);
    function draw() {
      const i = ST.indexOf(now.s), k = H.indexOf(now.h), spot = D.o[now.p][i], mine = D.o[now.p].map(x => x[k]).join(''), a = mine[i];
      seats.forEach((b, j) => on(b, j === now.p));
      strip.forEach((b, j) => { b.className = mine[j]; on(b, j === i); });
      cells.forEach((b, j) => { b.className = spot[j]; on(b, j === k); b.tabIndex = j === k ? 0 : -1; });
      q('.pf-h b').textContent = now.h; q('.pf-h span').textContent = T.seat[now.p] + ' · ' + now.s + T.bb;
      const p = q('.pf-act'); p.className = 'pf-act ' + a; p.textContent = T.act[a];
      q('.pf-say').textContent = say(runs(mine, ST), en);
      q('.pf-lg').innerHTML = 'ARLF'.split('').filter(c => spot.includes(c)).map(c => '<span><i class="' + c + '"></i>' + T.act[c] + '</span>').join('') + '<span>' + T.all(D.p[now.p][i]) + '</span>';
    }
    let used = false;
    function set(o) {
      Object.assign(now, o); draw();
      history.replaceState(null, '', '#pf=' + SEATS[now.p] + '-' + now.s + '-' + now.h);
      if (!used && window.goatcounter && window.goatcounter.count) { used = true; window.goatcounter.count({ path: 'pf-mano', event: true }); }
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset; set(d.p ? { p: +d.p } : d.s ? { s: +d.s } : { h: d.h });
    });
    q('.pf-grid').addEventListener('keydown', e => {
      const m = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -13, ArrowDown: 13 }[e.key], n = H.indexOf(now.h) + (m || 0);
      if (!m || n < 0 || n > 168) return;
      e.preventDefault(); set({ h: H[n] }); cells[n].focus();
    });
    draw();
  }
  fetch('/data/pushfold.json?v=1').then(r => { if (!r.ok) throw r.status; return r.json(); }).then(start).catch(() => { box.innerHTML = '<p class="small" style="grid-column:1/-1">' + T.err + '</p>'; });
})();
