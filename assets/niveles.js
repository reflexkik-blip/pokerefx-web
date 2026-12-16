/* PokerEFX niveles: nivel elegido, pruebas, exámenes, test de nivel y progreso.
   fp.nivel = "principiante" | "avanzado" | "experto"; fp.lecc = {p1: {ok, n, t}, …, px: examen}. El prefijo fp. hace que
   la cuenta lo sincronice (assets/auth.js). Sin localStorage todo funciona igual, solo que no se recuerda. */
(function () {
  'use strict';
  const EN = document.documentElement.lang === 'en', T = (es, en) => (EN ? en : es);
  const mem = {};
  const get = (k, d) => { try { const v = localStorage.getItem('fp.' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem('fp.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  const LV = { principiante: { k: 'p', n: T('Principiante', 'Beginner') }, avanzado: { k: 'a', n: T('Avanzado', 'Advanced') }, experto: { k: 'e', n: T('Experto', 'Expert') } };
  const level = () => { const l = get('nivel', null); return Object.prototype.hasOwnProperty.call(LV, l) ? l : null; };
  const done = () => { const d = get('lecc', {}); return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; };
  const passed = (d, k, p) => !!(d[k] && d[k].n && 100 * d[k].ok / d[k].n >= (p || 50));
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  document.documentElement.classList.add('lv-js');

  function paint() {
    const d = done(), cur = level();
    $$('[data-l]').forEach(a => { const k = a.dataset.l; a.classList.toggle('done', passed(d, k, k.endsWith('x') ? 80 : 50)); });
    $$('.lv-pick [data-set], .lv-quick [data-set]').forEach(a => a.classList.toggle('on', a.dataset.set === cur));
    const P = document.querySelector('.lv-prog');
    if (P) {
      const ls = $$('.lv-list [data-l]'), les = ls.filter(a => !a.dataset.l.endsWith('x')), c = les.filter(a => a.classList.contains('done')).length;
      const nx = ls.find(a => !a.classList.contains('done')); ls.forEach(a => a.classList.toggle('next', a === nx && c > 0));
      P.querySelector('.lv-bar i').style.width = Math.round(100 * c / les.length) + '%';
      if (c) {
        P.querySelector('.lv-cnt').textContent = T(c + ' de ' + les.length + ' lecciones hechas', c + ' of ' + les.length + ' lessons done');
        const go = P.querySelector('[data-go]');
        if (nx) { go.href = nx.getAttribute('href'); go.textContent = nx.dataset.l.endsWith('x') ? T('Hacer el examen final', 'Take the final exam') : T('Seguir por la lección ', 'Continue with lesson ') + (ls.indexOf(nx) + 1); }
        else { go.textContent = T('Repasar desde la lección 1', 'Review from lesson 1'); }
      }
    }
    // portada: quien ya eligió ve por dónde seguir
    const H = document.querySelector('.lv-pick[data-home] .lv-cont');
    if (H && cur) {
      const k = LV[cur].k, n = Object.keys(d).filter(x => x[0] === k && x !== k + 'x' && passed(d, x)).length;
      H.textContent = T('Tu nivel: ', 'Your level: ') + LV[cur].n + (n ? T(' · ' + n + (n === 1 ? ' lección hecha. ' : ' lecciones hechas. '), ' · ' + n + (n === 1 ? ' lesson done. ' : ' lessons done. ')) : '. ');
      const a = document.createElement('a'); a.href = cur + '/'; a.textContent = T('Seguir donde lo dejaste', 'Pick up where you left off'); H.appendChild(a); H.hidden = false;
    }
  }

  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-set]'); if (a) set('nivel', a.dataset.set); });

  function quiz(box) {
    const qs = $$('.lv-q', box), res = box.querySelector('.lv-res'), kind = box.dataset.kind, key = box.dataset.key;
    let ok = 0, n = 0;
    const btn = (t, cls, fn, href) => { const b = document.createElement(href ? 'a' : 'button'); b.className = 'btn' + (cls ? ' ' + cls : ''); b.textContent = t; if (href) b.href = href; else b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
    function reset() {
      ok = n = 0; res.hidden = true; res.textContent = ''; res.className = 'lv-res';
      qs.forEach(q => { q.classList.remove('did'); $$('button', q).forEach(b => { b.disabled = false; b.className = ''; b.removeAttribute('aria-pressed'); }); });
      qs[0].scrollIntoView({ block: 'center' }); const f = qs[0].querySelector('button'); if (f) f.focus({ preventScroll: true });
    }
    function finish() {
      const tot = qs.length, pc = 100 * ok / tot, b = document.createElement('b'), p = document.createElement('p'), acts = [];
      b.textContent = ok + T(' de ', ' out of ') + tot;
      if (kind === 'test') {
        const l = ok <= 4 ? 'principiante' : ok <= 7 ? 'avanzado' : 'experto'; set('nivel', l);
        p.textContent = T('Te recomendamos empezar por ', 'We recommend starting at ') + LV[l].n + '.'; res.classList.add('good');
        acts.push(btn(T('Ir a ', 'Go to ') + LV[l].n, 'pri', null, '../' + l + '/'));
      } else {
        const need = kind === 'exam' ? +box.dataset.pass : 50, good = pc >= need, d = done();
        if (!d[key] || ok >= d[key].ok) { d[key] = { ok, n: tot, t: Date.now() }; set('lecc', d); }
        res.classList.toggle('good', good);
        p.textContent = kind === 'exam' ? (good ? (document.querySelector('[data-level=experto]') ? T('Aprobado. Has llegado al final del curso: sigue con tu plan de 12 semanas.', 'Passed. You have reached the end of the course: carry on with your 12-week plan.') : T('Aprobado. Ya puedes pasar al siguiente nivel.', 'Passed. You can move on to the next level.')) : T('Te falta poco. Repasa lo que has fallado y vuelve a intentarlo.', 'Not yet. Review what you missed and try again.'))
          : pc === 100 ? T('Todo bien. Lección completada.', 'All correct. Lesson complete.') : good ? T('Lección completada. Repasa la explicación de lo que has fallado.', 'Lesson complete. Read the explanation for what you missed.') : T('Vuelve a leer la lección y repite la prueba.', 'Read the lesson again and retake the quiz.');
        paint();
      }
      acts.push(btn(T('Repetir', 'Try again'), '', reset)); res.append(b, p, ...acts); res.hidden = false;
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'nivel-' + key + '-fin', event: true });
    }
    qs.forEach(q => q.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || q.classList.contains('did')) return;
      const a = +q.dataset.a, o = +b.dataset.o; q.classList.add('did'); n++; if (o === a) ok++;
      $$('button', q).forEach(x => { x.disabled = true; if (+x.dataset.o === a) x.classList.add('ok'); }); if (o !== a) b.classList.add('ko'); b.setAttribute('aria-pressed', 'true');
      if (n === qs.length) finish();
    }));
  }

  function hand(h) {
    const ls = $$('li', h), b = h.querySelector('[data-next]'); if (ls.length < 2 || !b) return;
    let i = 0; ls.forEach((l, k) => { l.hidden = k > 0; }); b.hidden = false;
    b.addEventListener('click', () => { i++; ls[i].hidden = false; if (i === ls.length - 1) b.hidden = true; });
  }

  function start() {
    const les = document.querySelector('.lv-lesson'); if (les && !level()) set('nivel', les.dataset.level);
    const side = document.querySelector('.lv-side details'); if (side && window.matchMedia('(min-width: 961px)').matches) { side.open = true; side.querySelector('summary').addEventListener('click', e => { if (window.matchMedia('(min-width: 961px)').matches) e.preventDefault(); }); }
    $$('.lv-quiz').forEach(quiz); $$('.lv-hand').forEach(hand); paint();
    window.addEventListener('storage', paint); window.addEventListener('fp-sync', paint);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
