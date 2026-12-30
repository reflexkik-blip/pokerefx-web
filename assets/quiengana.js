/* PokerEFX — «¿Quién gana esta mano?» (aprende/ranking-manos-poker.html): dos manos y la mesa, quién gana y por qué.
   Todo se calcula aquí, sin pedir datos. Una carta es un número de 0 a 51: valor = c >> 2 (0 = dos … 12 = as), palo = c & 3.
   Textos y estilos de la página: quiengana_tool.py. Pruebas: tests_quiengana.py. */
(function () {
  'use strict';
  const V = '23456789TJQKA', P = 'shdc', PAL = ['♠', '♥', '♦', '♣'];

  // jugada de cinco cartas: [tipo, valores que desempatan…]; tipo de 0 (carta alta) a 9 (escalera real)
  function five(c) {
    const v = c.map(x => x >> 2).sort((a, b) => b - a), n = {}; v.forEach(x => { n[x] = (n[x] || 0) + 1; });
    const g = Object.keys(n).map(Number).sort((a, b) => n[b] - n[a] || b - a), k = g.map(x => n[x]).join('');
    const col = c.every(x => (x & 3) === (c[0] & 3));
    const top = g.length < 5 ? -1 : v[0] - v[4] === 4 ? v[0] : v[0] === 12 && v[1] === 3 ? 3 : -1;  // A-2-3-4-5: manda el cinco
    if (top >= 0) return col ? (top === 12 ? [9, 12] : [8, top]) : [4, top];
    if (col) return [5, ...v];
    return [{ 41: 7, 32: 6, 311: 3, 221: 2, 2111: 1, 11111: 0 }[k], ...g];
  }
  function cmp(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
  // las cinco mejores de siete
  function best(c) {
    let r = null;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      const q = c.filter((_, k) => k !== i && k !== j), e = five(q);
      if (!r || cmp(e, r.e) > 0) r = { e, c: q };
    }
    return r;
  }

  const UNO = { es: ['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'jota', 'dama', 'rey', 'as'], en: ['deuce', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king', 'ace'] };
  const VAR = { es: ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'damas', 'reyes', 'ases'], en: ['twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'jacks', 'queens', 'kings', 'aces'] };
  const TIPO = { es: ['carta alta', 'una pareja', 'dobles parejas', 'un trío', 'una escalera', 'un color', 'un full', 'un póker', 'una escalera de color', 'la escalera real'], en: ['high card', 'one pair', 'two pair', 'three of a kind', 'a straight', 'a flush', 'a full house', 'four of a kind', 'a straight flush', 'a royal flush'] };
  function name(e, l) {
    const u = UNO[l], m = VAR[l], a = e[1], b = e[2];
    return (l === 'en'
      ? [() => u[a] + ' high', () => 'a pair of ' + m[a], () => 'two pair, ' + m[a] + ' and ' + m[b], () => 'three ' + m[a], () => art(u[a]) + u[a] + '-high straight', () => art(u[a]) + u[a] + '-high flush', () => 'a full house, ' + m[a] + ' over ' + m[b], () => 'four ' + m[a], () => art(u[a]) + u[a] + '-high straight flush', () => 'a royal flush']
      : [() => 'carta alta, ' + u[a], () => 'pareja de ' + m[a], () => 'dobles parejas de ' + m[a] + ' y ' + m[b], () => 'trío de ' + m[a], () => 'escalera ' + al(u[a]), () => 'color ' + al(u[a]), () => 'full de ' + m[a] + ' y ' + m[b], () => 'póker de ' + m[a], () => 'escalera de color ' + al(u[a]), () => 'escalera real'])[e[0]]();
  }
  const art = x => (/^[aeiou]/.test(x) ? 'an ' : 'a '), al = x => (x === 'jota' || x === 'dama' ? 'a la ' : 'al ') + x;
  const con = x => (x === 'jota' || x === 'dama' ? 'la ' : 'el ') + x;

  // a = tu mano, b = la del rival, m = mesa -> { w: 1 ganas, -1 pierdes, 0 empate, a, b, why }
  function judge(a, b, m, l) {
    const x = best([...a, ...m]), y = best([...b, ...m]), d = cmp(x.e, y.e), w = Math.sign(d), en = l === 'en';
    const g = w < 0 ? y.e : x.e, p = w < 0 ? x.e : y.e, u = UNO[l]; let why;
    if (!w) {
      why = cmp(five(m), x.e) === 0 ? (en ? 'The best five cards are all on the board, so nobody improves and the pot is split.' : 'Las cinco mejores cartas están en la mesa: nadie mejora y el bote se reparte.')
        : (en ? 'Your best five cards have the same values. Suits never break a tie, so the pot is split.' : 'Vuestras cinco mejores cartas valen lo mismo. Los palos no desempatan: el bote se reparte.');
    } else if (g[0] !== p[0]) {
      const G = TIPO[l][g[0]], Q = TIPO[l][p[0]];
      why = en ? G[0].toUpperCase() + G.slice(1) + ' beats ' + Q + '.' : G[0].toUpperCase() + G.slice(1) + (g[0] === 2 ? ' ganan a ' : ' gana a ') + Q + '.';
    } else {
      const i = g.findIndex((z, k) => k && z !== p[k]), s = en ? art(u[g[i]]) + u[g[i]] + ' against ' + art(u[p[i]]) + u[p[i]] : con(u[g[i]]) + ' contra ' + con(u[p[i]]), t = g[0];
      const lado = i > ({ 1: 1, 2: 2, 3: 1, 7: 1 }[t] || 9);  // lo que decide ya no es la jugada, sino la carta de al lado
      why = lado ? (en ? 'You both have the same ' + ({ 1: 'pair', 2: 'two pair', 3: 'three of a kind', 7: 'four of a kind' }[t]) + '. The side card (kicker) decides: ' : 'Tenéis ' + ({ 1: 'la misma pareja', 2: 'las mismas dobles parejas', 3: 'el mismo trío', 7: 'el mismo póker' }[t]) + '. Decide la carta de al lado (kicker): ') + s + '.'
        : t === 6 ? (i === 1 ? (en ? 'Two full houses: the three of a kind decides: ' : 'Dos fulls: decide el trío: ') : (en ? 'Two full houses with the same three of a kind: the pair decides: ' : 'Dos fulls con el mismo trío: decide la pareja: ')) + s + '.'
        : t === 2 && i === 2 ? (en ? 'The top pair is the same, so the second pair decides: ' : 'La pareja más alta es la misma: decide la segunda: ') + s + '.'
        : (en ? 'Same kind of hand: the highest card that differs decides: ' : 'Es el mismo tipo de jugada: decide la carta más alta que no coincide: ') + s + '.';
    }
    return { w, a: x, b: y, why };
  }
  // reparto para adivinar: solo manos en las que se duda (mismo tipo, tipos vecinos o empate)
  function deal(rnd) {
    for (;;) {
      const s = new Set(); while (s.size < 9) s.add(Math.floor(rnd() * 52));
      const c = [...s], a = c.slice(0, 2), b = c.slice(2, 4), m = c.slice(4), x = best([...a, ...m]).e, y = best([...b, ...m]).e;
      const d = Math.abs(x[0] - y[0]), alto = Math.max(x[0], y[0]);
      if (alto >= 1 && (d === 0 ? x[0] > 1 || rnd() < .4 : d === 1 && alto >= 3)) return { a, b, m };
    }
  }
  if (typeof module === 'object' && module.exports) { module.exports = { five, cmp, best, name, judge, deal, UNO }; return; }

  const box = document.getElementById('qg'); if (!box) return;
  const l = document.documentElement.lang === 'en' ? 'en' : 'es', en = l === 'en';
  const T = en ? { you: 'You', riv: 'Your rival', mesa: 'Board', g: 'Guess', p: 'Enter your cards', yo: 'I win', el: 'Rival wins', emp: 'Split pot', otra: 'Another hand', ask: 'Who wins this hand?', ok: 'Correct. ', ko: 'Not this time. ', w: ['Your rival wins', 'Split pot', 'You win'],
    pick: 'Tap a gap and then the card. You need all nine.', clear: 'Clear', suits: ['spades', 'hearts', 'diamonds', 'clubs'], of: ' of ', gap: 'empty card', have: 'You: ', hr: 'Rival: ' }
    : { you: 'Tú', riv: 'Tu rival', mesa: 'Mesa', g: 'Adivina', p: 'Pon tus cartas', yo: 'Gano yo', el: 'Gana el rival', emp: 'Empate', otra: 'Otra mano', ask: '¿Quién gana esta mano?', ok: 'Correcto. ', ko: 'Esta vez no. ', w: ['Gana tu rival', 'Empate: se reparte', 'Ganas tú'],
      pick: 'Toca un hueco y después la carta. Hacen falta las nueve.', clear: 'Borrar', suits: ['picas', 'corazones', 'diamantes', 'tréboles'], of: ' de ', gap: 'carta vacía', have: 'Tú: ', hr: 'Rival: ' };
  const id = s => V.indexOf(s[0]) * 4 + P.indexOf(s[1]);
  const lbl = c => { const x = UNO[l][c >> 2]; return x[0].toUpperCase() + x.slice(1) + T.of + T.suits[c & 3]; };
  let modo = 'g', nueve = ['Ah', '4h', 'Td', '9c', 'Kh', '8h', '7h', 'Js', '2c'].map(id), sel = 0, dicho = null, usado = false;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const boton = (x, f, c) => { const b = mk('button', c || '', x); b.type = 'button'; b.addEventListener('click', f); return b; };
  function uso() { if (usado) return; usado = true; if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'quien-gana', event: true }); }
  function pinta(foco) {
    const lleno = nueve.every(c => c != null), ver = modo === 'p' ? lleno : dicho != null, r = lleno ? judge(nueve.slice(0, 2), nueve.slice(2, 4), nueve.slice(4), l) : null;
    box.textContent = '';
    const tabs = mk('div', 'qg-tabs'); [['g', T.g], ['p', T.p]].forEach(([k, x]) => { const b = boton(x, () => { if (modo === k) return; modo = k; dicho = null; sel = 0; if (k === 'p') nueve = Array(9).fill(null); else nueva(); pinta('.qg-tabs [aria-pressed=true]'); }); b.setAttribute('aria-pressed', modo === k); tabs.append(b); });
    const gana = r && ver ? (r.w >= 0 ? r.a.c : []).concat(r.w <= 0 ? r.b.c : []) : null;
    const grupo = (t, i, n, c) => {
      const g = mk('div', 'qg-gr ' + c); g.append(mk('span', 'qg-l', t)); const f = mk('div', 'qg-cs');
      for (let k = i; k < i + n; k++) {
        const x = nueve[k], e = modo === 'p' ? boton('', () => { sel = k; pinta('.qg-c.sel'); }) : mk('span');
        e.className = 'qg-c' + (x == null ? ' no' : ' s' + (x & 3)) + (modo === 'p' && sel === k ? ' sel' : '') + (gana && !gana.includes(x) ? ' off' : '');
        if (x != null) { e.append(mk('b', '', V[x >> 2] === 'T' ? '10' : V[x >> 2]), mk('i', '', PAL[x & 3])); }
        if (modo !== 'p') e.setAttribute('role', 'img');
        e.setAttribute('aria-label', x == null ? t + ': ' + T.gap : lbl(x)); f.append(e);
      }
      g.append(f); return g;
    };
    const tab = mk('div', 'qg-t'); tab.append(grupo(T.you, 0, 2, 'yo'), grupo(T.riv, 2, 2, 'ri'), grupo(T.mesa, 4, 5, 'me'));
    const out = mk('div', 'qg-o'); out.setAttribute('aria-live', 'polite');
    if (ver) {
      const h = mk('p', 'qg-r ' + (r.w > 0 ? 'si' : r.w < 0 ? 'no' : 'eq')); if (modo === 'g') h.append(mk('span', '', dicho === r.w ? T.ok : T.ko)); h.append(T.w[r.w + 1] + '.');
      out.append(h, mk('p', 'qg-y', r.why), mk('p', 'qg-n', T.have + name(r.a.e, l) + '. ' + T.hr + name(r.b.e, l) + '.'));
    } else out.append(mk('p', 'qg-r', modo === 'g' ? T.ask : T.pick));
    const ac = mk('div', 'qg-a');
    if (modo === 'g') {
      if (ver) ac.append(boton(T.otra, () => { nueva(); pinta('.qg-a button'); }, 'pri'));
      else [[1, T.yo], [-1, T.el], [0, T.emp]].forEach(([v, x]) => ac.append(boton(x, () => { dicho = v; uso(); pinta('.qg-a button'); })));
    } else {
      const g = mk('div', 'qg-g');
      for (let s = 0; s < 4; s++) for (let v = 12; v >= 0; v--) {
        const c = v * 4 + s, b = boton('', () => { uso(); nueve[sel] = c; const h = nueve.indexOf(null); if (h >= 0) sel = h; pinta(h >= 0 ? '.qg-c.sel' : '.qg-a button'); }, 's' + s);
        b.append(mk('b', '', V[v] === 'T' ? '10' : V[v]), mk('i', '', PAL[s])); b.setAttribute('aria-label', lbl(c)); b.disabled = nueve.includes(c); g.append(b);
      }
      ac.append(boton(T.clear, () => { nueve = Array(9).fill(null); sel = 0; pinta('.qg-c.sel'); })); out.append(g);
    }
    box.append(tabs, tab, out, ac);
    if (foco) { const f = box.querySelector(foco); if (f) f.focus({ preventScroll: true }); }
  }
  function nueva() { const d = deal(Math.random); nueve = [...d.a, ...d.b, ...d.m]; dicho = null; }
  box.setAttribute('data-no-tr', ''); pinta();
})();
