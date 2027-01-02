/* PokerEFX — embeddable short-stack widget (embed/push-fold/): first-in strategy from 2 to 14 bb by seat, and the BB
   against an SB all-in, from data/embed-pushfold.json (built by make_embed.py). Language from ?lang=en or <html lang>. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), RK = 'AKQJT98765432';
  const EN = /(^|[?&])lang=en\b/.test(location.search) || document.documentElement.lang === 'en';
  const T = EN ? {
    title: 'Push/fold chart', lpos: 'Spot', lstack: 'Effective stack', resp: 'play responsibly', link: 'PokerEFX · free push/fold chart',
    url: 'https://pokerefx.com/en/aprende/rangos-push-fold.html', bb: 'BB vs SB all-in', first: ' first in', act: { F: 'Fold', L: 'Limp', R: 'Raise', A: 'All-in', C: 'Call' }
  } : {
    title: 'Tabla push/fold', lpos: 'Situación', lstack: 'Stack efectivo', resp: 'juega con responsabilidad', link: 'PokerEFX · tabla push/fold gratis',
    url: 'https://pokerefx.com/aprende/rangos-push-fold.html', bb: 'BB contra all-in de la SB', first: ' primero en entrar', act: { F: 'Fold', L: 'Limp', R: 'Subir', A: 'All-in', C: 'Pagar' }
  };
  if (EN) document.documentElement.lang = 'en';
  $('e-title').textContent = T.title; $('e-lpos').textContent = T.lpos; $('e-lstack').textContent = T.lstack; $('e-resp').textContent = T.resp;
  $('e-link').textContent = T.link; $('e-link').href = T.url + '?utm_source=embed&utm_medium=widget';
  const N = [], CMB = [];
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { N.push(i === j ? RK[i] + RK[j] : i < j ? RK[i] + RK[j] + 's' : RK[j] + RK[i] + 'o'); CMB.push(i === j ? 6 : i < j ? 4 : 12); }
  const SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB'];
  let D = null;
  function draw() {
    const pos = +$('e-pos').value, S = $('e-stack').value;
    const s = pos === 5 ? D.bb[S] : D.open[S][pos];
    const tot = {}; let all = 0;
    $('e-grid').innerHTML = N.map((h, k) => { tot[s[k]] = (tot[s[k]] || 0) + CMB[k]; all += CMB[k]; return '<i class="' + s[k] + '">' + h + '</i>'; }).join('');
    $('e-legend').innerHTML = 'ALRCF'.split('').filter(c => tot[c]).map(c => '<span><s class="" style="background:var(--' + { F: 'fold', L: 'limp', R: 'raise', A: 'allin', C: 'call' }[c] + ')"></s>' + T.act[c] + ' ' + Math.round(100 * tot[c] / all) + ' %</span>').join('');
  }
  fetch('/data/embed-pushfold.json').then(r => r.json()).then(d => {
    D = d;
    $('e-pos').innerHTML = SEATS.map((p, i) => '<option value="' + i + '"' + (i === 3 ? ' selected' : '') + '>' + p + T.first + '</option>').join('') + '<option value="5">' + T.bb + '</option>';
    $('e-stack').innerHTML = d.stacks.map(s => '<option value="' + s + '"' + (s === 10 ? ' selected' : '') + '>' + s + ' bb</option>').join('');
    $('e-pos').addEventListener('change', draw); $('e-stack').addEventListener('change', draw); draw();
  }).catch(() => { $('e-grid').textContent = 'Error'; });
})();
