/* PokerEFX — cloud accounts (Supabase): Google sign-in and progress sync. The plan is told by premium.js, when Premium is on.
   Inactive until FP_CFG.supabaseUrl and FP_CFG.supabaseKey are filled in; the anon key is public by design and every
   table is protected by row-level security (see supabase.sql). */
(function () {
  'use strict';
  const CFG = window.FP_CFG = Object.assign({
    supabaseUrl: 'https://mbbjgprfkmmysjhpyjas.supabase.co', supabaseKey: 'sb_publishable_WybvVuZs_IGCGV1IzgX6uQ_hbfUSTXa',
    google: true,                      // true once the Google provider is enabled in Supabase
  }, window.FP_CFG || {});
  const KEYS = /^(sim|fp)\./;
  const $ = id => document.getElementById(id);
  const FP = window.FP || {};
  let sb = null, user = null, tag = '';

  function snapshot() {
    const data = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (KEYS.test(k) && !k.startsWith('fp.consent') && k !== 'fp.theme') data[k] = localStorage.getItem(k); } } catch (e) { /* storage blocked */ }
    return data;
  }
  function restore(data) { try { Object.entries(data || {}).forEach(([k, v]) => { if (KEYS.test(k)) localStorage.setItem(k, v); }); } catch (e) { /* storage blocked */ } }
  function histLen(data) { try { return JSON.parse(data['sim.hist'] || '[]').length; } catch (e) { return 0; } }

  // lessons done on any device count: union of both copies, best score of each lesson
  function mergeLessons(a, b) {
    const read = s => { try { const d = JSON.parse(s || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
    const x = read(a), y = read(b); Object.keys(y).forEach(k => { if (!x[k] || (y[k] && y[k].ok > x[k].ok)) x[k] = y[k]; });
    return Object.keys(x).length ? JSON.stringify(x) : null;
  }

  // daily challenge: every day played on any device counts
  function mergeDays(a, b) {
    const read = s => { try { const d = JSON.parse(s || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
    const x = Object.assign(read(b), read(a)); return Object.keys(x).length ? JSON.stringify(x) : null;
  }

  async function sync() {
    if (!sb || !user) return;
    const { data: row, error } = await sb.from('progress').select('data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;   // without the cloud copy nothing is saved: an empty browser would wipe it
    const local = snapshot();
    // keep whichever copy has more training; then save the merged result
    const lessons = mergeLessons(local['fp.lecc'], row && row.data && row.data['fp.lecc']);
    if (row && histLen(row.data) > histLen(local)) restore(row.data);
    else if (row && row.data && row.data['fp.nivel'] && !local['fp.nivel']) restore({ 'fp.nivel': row.data['fp.nivel'] });
    if (lessons) restore({ 'fp.lecc': lessons });
    const days = mergeDays(local['fp.reto'], row && row.data && row.data['fp.reto']); if (days) restore({ 'fp.reto': days });
    const r = await sb.from('progress').upsert({ user_id: user.id, data: snapshot(), updated_at: new Date().toISOString() }); if (r.error) throw r.error;
    try { localStorage.setItem('fp.lastsync', JSON.stringify(Date.now())); } catch (e) { /* storage blocked */ }
  }
  // premium.js says which plan this account has; until it does, the card does not mention one
  function plan(p) { if (p) tag = p; const t = $('acc-plan'); if (t && tag) { t.hidden = false; t.querySelector('.tag').textContent = tag === 'premium' ? 'Premium' : 'Gratis'; } }
  const wantsNews = () => { try { const n = JSON.parse(localStorage.getItem('fp.news') || 'null'); return !!(n && n.opt); } catch (e) { return false; } };
  // syncs and says so in the card; if it fails, the local copy stays as it was
  async function trySync(msg) {
    const say = t => { const m = $('acc-cmsg'); if (m) m.textContent = t; };
    try { await sync(); say(msg || ''); const n = $('acc-news'); if (n) n.checked = wantsNews(); } catch (e) { say('No hemos podido sincronizar. Tu progreso sigue guardado en este navegador; prueba otra vez en un minuto.'); }
  }

  // a brand-new account counts once, as an anonymous event (no email, no id), so sign-ups can be counted per week
  function countNew(u) {
    const first = Date.parse(u.last_sign_in_at) - Date.parse(u.created_at) < 6e4; let n = 0;
    try { if (!first || localStorage.getItem('fp.alta')) return; localStorage.setItem('fp.alta', '1'); } catch (e) { return; }
    const id = setInterval(() => { const g = window.goatcounter, up = g && g.count; if (up) g.count({ path: 'cuenta-nueva', event: true }); if (up || ++n > 40) clearInterval(id); }, 250);
  }

  function paint() {
    const box = $('acc-cloud'); if (!box) return;
    if (!CFG.supabaseUrl || !CFG.google) { box.innerHTML = '<p class="small">Las cuentas con Google llegan muy pronto. Mientras tanto tu progreso se guarda en este navegador.</p>'; return; }
    if (!user) {
      box.innerHTML = '<p>Guarda tu progreso en la nube y úsalo en el móvil y en el ordenador.</p><button class="btn pri" type="button" id="acc-google">' +
        '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Entrar con Google</button>';
      $('acc-google').addEventListener('click', () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }));
      return;
    }
    box.innerHTML = '<p>Has entrado como <b></b>. <span id="acc-plan" hidden>Plan: <span class="tag"></span></span></p><div class="row"><button class="btn" type="button" id="acc-sync">Sincronizar ahora</button><button class="btn" type="button" id="acc-out">Cerrar sesión</button></div><p class="small" id="acc-cmsg" role="status"></p>';
    box.querySelector('b').textContent = user.email || '';
    $('acc-sync').addEventListener('click', async () => { $('acc-cmsg').textContent = 'Sincronizando…'; await trySync('Progreso guardado en la nube.'); });
    $('acc-out').addEventListener('click', async () => { await sb.auth.signOut(); try { localStorage.removeItem('fp.plan'); } catch (e) { /* storage blocked */ } location.reload(); });
    // Email news opt-in: unticked by default (GDPR). Saved in fp.news, which travels with the synced progress.
    box.insertAdjacentHTML('beforeend', '<label class="small news-opt"><input type="checkbox" id="acc-news"> ' + 'Quiero recibir novedades de PokerEFX por email: herramientas y guías nuevas, como mucho dos al mes. Puedes darte de baja cuando quieras.' + '</label>');
    $('acc-news').checked = wantsNews();
    $('acc-news').addEventListener('change', async ev => {
      try { localStorage.setItem('fp.news', JSON.stringify({ opt: ev.target.checked, at: new Date().toISOString(), lang: document.documentElement.lang || 'es' })); } catch (e) { /* storage blocked */ }
      $('acc-cmsg').textContent = 'Guardando tu preferencia…'; await trySync(ev.target.checked ? 'Listo: te avisaremos de las novedades.' : 'Listo: no te enviaremos novedades.');
    });
  }

  async function start() {
    if (!CFG.supabaseUrl || !CFG.google || !window.supabase) { paint(); return; }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
    const { data } = await sb.auth.getSession(); user = data.session ? data.session.user : null;
    paint(); plan(); if (user) { countNew(user); trySync(); }
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' && !user) { user = s.user; countNew(user); paint(); plan(); trySync(); } });
  }
  FP.auth = { sync, plan };
  start();
})();
