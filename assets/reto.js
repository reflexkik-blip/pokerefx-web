/* PokerEFX reto diario: 5 manos por día, iguales para todos (data/reto.json). fp.reto = {día: "10111"}; los de otro día llevan "a" delante y no cuentan para la racha. */
(function () {
  'use strict';
  const box = document.querySelector('[data-reto]'); if (!box) return; // data-root: ruta a la raíz · data-embed: dentro de otra web · data-lazy: carga al acercarse
  const EN = document.documentElement.lang === 'en', T = (es, en) => (EN ? en : es), num = x => (EN ? String(x) : String(x).replace('.', ','));
  const URL_ = 'https://pokerefx.com/' + (EN ? 'en/' : '') + 'reto/';
  const EMB = box.hasAttribute('data-embed'), ROOT = EMB ? 'https://pokerefx.com/' + (EN ? 'en/' : '') : box.dataset.root == null ? '../' : box.dataset.root;
  const link = (a, p) => { a.href = ROOT + p; if (EMB || /^rangos/.test(p)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
  if (EMB) { const f = document.querySelector('.rt-ft a'); if (f) f.href = URL_ + '?utm_source=embed&utm_medium=widget'; }
  const mem = {};
  const get = () => { try { const d = JSON.parse(localStorage.getItem('fp.reto') || '{}'); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch (e) { return mem; } };
  const save = (k, v) => { const d = get(); d[k] = v; try { localStorage.setItem('fp.reto', JSON.stringify(d)); } catch (e) { Object.assign(mem, d); } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const now = new Date(), today = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 11, 17)) / 864e5) + 1;
  const NAMES = [T('Abrir el bote', 'Opening the pot'), T('Ante una subida', 'Facing a raise'), T('Con pocas ciegas', 'Short stack'), T('Pagar un all-in', 'Calling an all-in'), T('En la burbuja', 'On the bubble')];
  const LESSON = ['avanzado/rangos-segun-tu-stack.html', 'avanzado/defensa-de-la-ciega-grande.html', 'avanzado/push-fold-sin-dudas.html', 'principiante/pot-odds-faciles.html', 'avanzado/icm-y-burbuja.html'];
  const AT = { UTG: T('en UTG', 'under the gun'), HJ: T('en el hijack', 'in the hijack'), CO: T('en el cutoff', 'in the cutoff'), BTN: T('en el botón', 'on the button'), SB: T('en la ciega pequeña', 'in the small blind'), BB: T('en la ciega grande', 'in the big blind') };
  const SEAT = { UTG: 'UTG', HJ: 'hijack', CO: 'cutoff', BTN: T('el botón', 'the button'), SB: T('la ciega pequeña', 'the small blind'), BB: T('la ciega grande', 'the big blind') };
  const act = a => a === 'F' ? T('Tirar', 'Fold') : a === 'C' ? T('Pagar', 'Call') : a === 'L' ? T('Limp (pagar la ciega)', 'Limp') : a === 'A' ? 'All-in' : T('Subir a ', 'Raise to ') + num(a.slice(1)) + T(' ciegas', ' big blinds');
  const lab = h => (h[0] === 'T' || h[1] === 'T' ? h[0] + '-' + h[1] : h.slice(0, 2)).replace(/T/g, '10'); // T8s -> 10-8
  const bb = x => num(x) + (x === 1 ? T(' ciega', ' big blind') : T(' ciegas', ' big blinds'));
  let P, day, marks;

  function cards(h, seed) {
    const s = [['♠', ''], ['♥', ' h'], ['♦', ' d'], ['♣', ' c']], a = seed % 4, b = h[2] === 's' ? a : (a + 1 + (seed >> 2) % 3) % 4, w = el('span', 'lv-cards');
    [[h[0], s[a]], [h[1], s[b]]].forEach(([r, x]) => { const c = el('span', 'pc' + x[1], r === 'T' ? '10' : r); c.appendChild(el('small', '', x[0])); w.appendChild(c); });
    w.setAttribute('role', 'img'); w.setAttribute('aria-label', lab(h) + (h[2] === 's' ? T(' del mismo palo', ' suited') : h[2] === 'o' ? T(' de distinto palo', ' offsuit') : '')); return w;
  }
  const spot = (n, i) => { const b = P[i]; return b[(n - 1 + b.length) % b.length]; };
  const legacy = () => { try { const a = JSON.parse(localStorage.getItem('fp.dailydays') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }; // racha del reto antiguo de la portada (hasta el 17-dic-2026)
  function streak() { const d = get(), old = legacy(), ok = n => (d[n] && d[n][0] !== 'a') || (n <= 1 && old.includes(+new Date(Date.UTC(2026, 11, 16 + n)).toISOString().slice(0, 10).replace(/-/g, ''))); let n = ok(today) ? today : today - 1, c = 0; while (ok(n)) { c++; n--; } return c; }
  function scene(x, i) {
    const [h, v, S, sz] = x, p = [];
    if (i === 4) p.push(T('Estás en la burbuja: el próximo eliminado se va sin premio. El rival tiene más fichas que tú.', 'You are on the bubble: the next player out wins nothing. Your opponent has more chips than you.'));
    p.push(T('Estás ', 'You are ') + AT[h] + T(' con ', ' with ') + bb(S) + '.');
    const V = (EN && (v === 'HJ' || v === 'CO') ? 'the ' : !EN && (v === 'HJ' || v === 'CO') ? 'el ' : '') + (SEAT[v] || ''), U = V.charAt(0).toUpperCase() + V.slice(1);
    p.push(!v ? h === 'UTG' ? T('Hablas el primero.', 'You are first to act.') : T('Todos han tirado hasta ti.', 'Everyone has folded to you.') : sz ? U + T(' sube a ', ' raises to ') + bb(+sz) + T('. Los demás tiran.', '. Everyone else folds.') : U + T(' va all-in. Los demás tiran.', ' moves all-in. Everyone else folds.'));
    return p.join(' ');
  }
  function why(x, i, pick) {
    const [, , , , hand, acts, good, loss, pct, fr] = x, f = fr.length === 2, best = act(acts[good]), p = [];
    const fam = f ? T('De las parejas', 'With pairs') : fr[2] === 's' ? T('Con ' + name(fr[0]) + ' y otra carta del mismo palo', 'With a suited ' + name(fr[0])) : T('Con ' + name(fr[0]) + ' y otra carta de distinto palo', 'With an offsuit ' + name(fr[0]));
    if (pick !== good && i !== 4) p.push((EN ? { F: 'Folding', C: 'Calling', L: 'Limping', A: 'Moving all-in', R: 'Raising' }[acts[pick][0]] : act(acts[pick])) + T(' pierde ', ' loses ') + bb(loss[pick]) + T(' de media frente a la mejor jugada.', ' on average compared with the best play.'));
    if (pick !== good && i === 4) p.push(acts[good] === 'F' ? T('En la burbuja, perder tus fichas cuesta más de lo que ganas al doblarlas.', 'On the bubble, losing your chips costs more than doubling them gains.') : T('La burbuja obliga a tirar mucho, pero esta mano es lo bastante fuerte.', 'The bubble makes you fold a lot, but this hand is strong enough.'));
    p.push(fam + T(', lo más flojo que se juega es ', ', the weakest hand you play is ') + lab(fr) + '.');
    p.push(T('En total se juega el ' + pct + ' % de las manos.', 'Overall you play ' + pct + '% of hands.'));
    return { best, text: p.join(' ') };
  }
  function name(r) { return { A: T('un as', 'ace'), K: T('un rey', 'king'), Q: T('una dama', 'queen'), J: T('una jota', 'jack'), T: T('un diez', 'ten') }[r] || T('un ' + r, r); }
  function dots(i) { const d = el('div', 'rt-dots'); for (let k = 0; k < 5; k++) d.appendChild(el('i', k < marks.length ? (marks[k] === '1' ? 'ok' : 'ko') : k === i ? 'on' : '')); d.setAttribute('role', 'img'); d.setAttribute('aria-label', T('Mano ', 'Hand ') + (i + 1) + T(' de 5', ' of 5')); return d; }

  function play(i) {
    const x = spot(day, i), c = el('div', 'rt-card'), top = el('div', 'rt-top'); box.textContent = '';
    top.append(dots(i), el('span', '', T('Reto n.º ', 'Challenge #') + day)); c.append(top, el('h2', '', (i + 1) + '. ' + NAMES[i]), el('p', 'rt-scene', scene(x, i)), cards(x[4], day * 7 + i * 3));
    const o = el('div', 'rt-opts'), r = el('div', 'rt-why'); r.hidden = true;
    x[5].forEach((a, k) => { const b = el('button', 'btn', act(a)); b.type = 'button'; b.addEventListener('click', () => {
      if (o.classList.contains('did')) return; o.classList.add('did');
      [...o.children].forEach((q, j) => { q.disabled = true; if (j === x[6]) q.classList.add('ok'); }); if (k !== x[6]) b.classList.add('ko'); b.setAttribute('aria-pressed', 'true');
      marks += k === x[6] ? '1' : '0'; top.replaceChild(dots(i), top.firstChild);
      const w = why(x, i, k), h = el('p'); h.append(el('b', k === x[6] ? 'good' : 'bad', k === x[6] ? T('Correcto: ', 'Correct: ') + w.best + '.' : T('La mejor jugada: ', 'Best play: ') + w.best + '.'), ' ' + w.text); r.append(h);
      const n = el('button', 'btn pri', i < 4 ? T('Siguiente mano', 'Next hand') : T('Ver mi resultado', 'See my result')); n.type = 'button'; n.addEventListener('click', () => { if (i < 4) { play(i + 1); if (EMB) window.scrollTo(0, 0); else box.querySelector('h2').scrollIntoView({ block: 'center' }); } else finish(); });
      const row = el('div', 'rt-row'); row.append(n); if (x[10]) { const l = el('a', '', T('Ver la tabla completa', 'See the full chart')); row.append(link(l, 'rangos/' + x[10] + '/')); }
      r.append(row); r.hidden = false; n.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }); o.append(b); });
    c.append(o, r); box.append(c);
  }
  function finish() {
    const first = !get()[day]; if (first) save(day, (day === today ? '' : 'a') + marks);
    if (first && window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'reto-fin', event: true });
    result();
  }
  function shareText() { const n = marks.split('1').length - 1, s = streak(); return T('Reto PokerEFX n.º ', 'PokerEFX Challenge #') + day + ': ' + n + '/5 ' + [...marks].map(m => (m === '1' ? '🟩' : '🟥')).join('') + (day === today && s > 1 ? T('\nRacha: ' + s + ' días', '\nStreak: ' + s + ' days') : ''); }
  function result() {
    const n = marks.split('1').length - 1, s = streak(), c = el('div', 'rt-card rt-end'); box.textContent = '';
    const top = el('div', 'rt-top'); top.append(dots(5), el('span', '', T('Reto n.º ', 'Challenge #') + day));
    c.append(top, el('h2', '', n + T(' de 5', ' out of 5')), el('p', 'rt-scene', n === 5 ? T('Perfecto. Hoy has jugado como el solver.', 'Perfect. Today you played like the solver.') : n >= 3 ? T('Bien. Repasa lo que has fallado y vuelve mañana.', 'Good. Review what you missed and come back tomorrow.') : T('Eran manos de frontera, las más difíciles. Repásalas y vuelve mañana.', 'These were borderline hands, the hardest kind. Review them and come back tomorrow.')));
    if (day === today) c.append(el('p', 'rt-streak', T('Racha: ', 'Streak: ') + s + (s === 1 ? T(' día', ' day') : T(' días', ' days'))));
    const row = el('div', 'rt-row'), sh = el('button', 'btn pri', T('Compartir resultado', 'Share result')), wa = el('a', 'btn', 'WhatsApp'), msg = el('span', 'rt-msg'); sh.type = 'button';
    const full = shareText() + '\n' + URL_; wa.href = 'https://wa.me/?text=' + encodeURIComponent(full); wa.target = '_blank'; wa.rel = 'noopener';
    sh.addEventListener('click', async () => {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'reto-compartir', event: true });
      try { if (navigator.share && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text: full }); return; } await navigator.clipboard.writeText(full); msg.textContent = T('Copiado. Pégalo donde quieras.', 'Copied. Paste it anywhere.'); }
      catch (e) { if (e && e.name === 'AbortError') return; const t = el('textarea'); t.value = full; t.rows = 4; t.readOnly = true; msg.textContent = ''; msg.append(t); t.select(); }
    });
    row.append(sh, wa, msg); c.append(row);
    const ul = el('ul', 'rt-list');
    for (let i = 0; i < 5; i++) { const x = spot(day, i), li = el('li', marks[i] === '1' ? 'ok' : 'ko'), d = el('div'); d.append(el('b', '', NAMES[i] + ': ' + act(x[5][x[6]])), el('span', '', scene(x, i))); if (marks[i] !== '1') { const a = el('a', '', T('Aprender esto en una lección', 'Learn this in a lesson')); d.append(link(a, LESSON[i])); } li.append(cards(x[4], day * 7 + i * 3), d); ul.append(li); }
    c.append(ul);
    const foot = el('div', 'rt-row'), cd = el('span', 'rt-cd'); foot.append(cd);
    if (day !== today) { const b = el('button', 'btn', T('Ir al reto de hoy', "Go to today's challenge")); b.type = 'button'; b.addEventListener('click', () => open(today)); foot.append(b); }
    else if (today > 1 && !get()[today - 1]) { const b = el('button', 'btn', T('Jugar el de ayer', "Play yesterday's")); b.type = 'button'; b.addEventListener('click', () => open(today - 1)); foot.append(b); }
    c.append(foot); box.append(c);
    const tick = () => { const t = new Date(), m = Math.max(0, Math.ceil((new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1) - t) / 6e4)); cd.textContent = T('Próximo reto en ', 'Next challenge in ') + Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }; tick(); clearInterval(result.t); result.t = setInterval(tick, 3e4);
  }
  function open(n) { day = n; const d = get()[day]; marks = typeof d === 'string' && /^a?[01]{5}$/.test(d) ? d.replace('a', '') : ''; if (marks) result(); else play(0); }
  const load = () => fetch('/data/reto.json?v=1').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { P = d; open(Math.max(1, today)); })
    .catch(() => { box.textContent = ''; box.append(el('p', '', T('No se ha podido cargar el reto. Recarga la página.', 'The challenge could not be loaded. Reload the page.'))); });
  if (box.hasAttribute('data-lazy') && 'IntersectionObserver' in window) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '600px' }); io.observe(box); } else load();
})();
