/* PokerEFX /widgets/tu-marca/: muestra del reto diario con la marca que escribe el visitante, y formulario para pedirlo.
   La marca viaja detrás de # (#n=Nombre&c=1457a8&t=oscuro): no llega a ningún servidor. */
(function () {
  'use strict';
  const $ = i => document.getElementById(i), web = $('mk-web'); if (!web) return;
  const EN = document.documentElement.lang === 'en', T = (es, en) => (EN ? en : es);
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cuenta = p => { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: p, event: true }); };
  const now = { nombre: '', color: '#1457a8', tema: 'claro', logo: '' };
  function lee() { // marca que viene en el enlace
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('n') && !h.has('c')) return;
    now.nombre = (h.get('n') || '').trim().slice(0, 28); if (/^[0-9a-f]{6}$/i.test(h.get('c') || '')) now.color = '#' + h.get('c').toLowerCase(); now.tema = h.get('t') === 'oscuro' ? 'oscuro' : 'claro';
  }
  // color: letra legible encima, y versión legible sobre el fondo
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = r => { const f = r.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const encima = h => (con(rgb(h), [255, 255, 255]) >= 4.5 || con(rgb(h), [255, 255, 255]) > con(rgb(h), [17, 19, 22]) ? '#fff' : '#111316');
  const legible = (h, fondo) => { let r = rgb(h); const a = lum(fondo) > .5 ? 0 : 255; for (let i = 0; i < 20 && con(r, fondo) < 4.5; i++) r = r.map(v => v + (a - v) * .1); return 'rgb(' + r.map(Math.round).join(',') + ')'; };
  const pica = c => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="' + c + '"/><path d="M24 9c7 7 12 11 12 17a7 7 0 0 1-11 5l2 8h-6l2-8a7 7 0 0 1-11-5c0-6 5-10 12-17z" fill="' + encima(c) + '"/></svg>');

  function pagina() {
    const o = now.tema === 'oscuro', fondo = o ? [21, 23, 26] : [255, 255, 255], nombre = now.nombre || T('Tu club', 'Your club'), F = "system-ui,-apple-system,'Segoe UI',sans-serif";
    const v = o ? '--bg:#15171a;--card:#1d2024;--ink:#f3f4f6;--ink2:#c8ccd2;--muted:#a3a9b1;--line:rgba(255,255,255,.14);--ok:#7fd49a;--mal:#ff9a86;--h1:rgba(255,255,255,.05);--h2:rgba(255,255,255,.14);--h3:rgba(255,255,255,.5)'
      : '--bg:#fff;--card:#fff;--ink:#17191c;--ink2:#3c4148;--muted:#5d646d;--line:rgba(20,24,30,.16);--ok:#1b7340;--mal:#b4372b;--h1:rgba(20,24,30,.045);--h2:rgba(20,24,30,.13);--h3:rgba(20,24,30,.42)';
    return '<!doctype html><html lang="' + (EN ? 'en' : 'es') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{' + v + ';--marca:' + now.color + ';--tinta:' + encima(now.color) + ';--texto:' + legible(now.color, fondo) + ';--display:' + F + ';--body:' + F + ';color-scheme:' + (o ? 'dark' : 'light') + '}' +
      '*{box-sizing:border-box}html{overflow:hidden}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 var(--body)}h2,h3,h4{line-height:1.2;text-wrap:balance}a{color:var(--texto)}' +
      '.cab{display:flex;align-items:center;gap:12px;padding:12px clamp(12px,4vw,24px);border-bottom:3px solid var(--marca)}.cab img{height:38px;max-width:140px;object-fit:contain}.cab b{font-size:18px;overflow-wrap:anywhere}' +
      'main{padding:16px clamp(12px,4vw,24px)}.pie{padding:0 clamp(12px,4vw,24px) 16px;color:var(--muted);font-size:13px}' +
      '.btn{display:inline-flex;align-items:center;min-height:44px;padding:10px 16px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--ink);font:500 15px/1.2 var(--body);text-decoration:none;cursor:pointer}.btn:hover{border-color:var(--ink2)}.btn.pri{background:var(--marca);border-color:var(--marca);color:var(--tinta)}.btn:focus-visible{outline:3px solid var(--texto);outline-offset:2px}</style>' +
      '<link rel="stylesheet" href="' + web.dataset.css + '"><style>.rt-card{max-width:none}.rt #reto{min-height:0}[hidden]{display:none!important}</style></head><body><header class="cab"><img alt="" src="' + esc(now.logo || pica(now.color)) + '"><b>' + esc(nombre) + '</b></header>' +
      '<main class="rt"><div id="reto" data-reto data-embed aria-live="polite"></div></main><div class="pie">' + T('+18 · juega con responsabilidad', '18+ · play responsibly') + '</div>' +
      '<script>window.MARCA=' + JSON.stringify({ nombre, url: '' }).replace(/</g, '\\u003c') + ';new ResizeObserver(()=>parent.postMessage({marcaAlto:Math.ceil(document.body.getBoundingClientRect().height)},"*")).observe(document.body)<\/script><script src="' + web.dataset.js + '"><\/script></body></html>';
  }
  function pinta() {
    $('mk-n').value = now.nombre; $('mk-c').value = now.color; $('mk-t').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === now.tema));
    web.srcdoc = pagina();
  }
  const enlace = () => location.origin + location.pathname + '#' + new URLSearchParams({ n: now.nombre, c: now.color.slice(1), t: now.tema });
  let probado = false; const cambia = () => { if (!probado) { probado = true; cuenta('marca-probar'); } pinta(); };
  $('mk').addEventListener('submit', e => { e.preventDefault(); $('mk-n').blur(); });
  $('mk-n').addEventListener('change', e => { now.nombre = e.target.value.trim(); cambia(); });
  $('mk-c').addEventListener('change', e => { now.color = e.target.value; cambia(); });
  $('mk-t').addEventListener('click', e => { const t = e.target.dataset.v; if (t && t !== now.tema) { now.tema = t; cambia(); } });
  $('mk-l').addEventListener('change', e => { const f = e.target.files[0]; if (!f) { now.logo = ''; cambia(); return; } const r = new FileReader(); r.onload = () => { now.logo = r.result; cambia(); }; r.readAsDataURL(f); });
  $('mk-e').addEventListener('click', () => {
    const u = enlace(), m = $('mk-em'), ok = () => { m.textContent = T('Copiado. Mándaselo a quien decida.', 'Copied. Send it to whoever decides.'); cuenta('marca-enlace'); }, no = () => { const t = document.createElement('textarea'); t.value = u; t.readOnly = true; t.rows = 2; m.textContent = ''; m.append(t); t.select(); };
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, no); else no();
  });
  window.addEventListener('message', e => { if (e.source === web.contentWindow && e.data && e.data.marcaAlto) web.style.height = (e.data.marcaAlto + 2) + 'px'; });
  $('mk-f').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, d = new FormData(f), m = $('mk-m'), b = f.querySelector('[type=submit]'); if (d.get('extra') || !f.reportValidity()) return;
    m.textContent = T('Enviando…', 'Sending…'); b.disabled = true;
    const texto = 'Web: ' + d.get('sitio') + '\nMarca: ' + (now.nombre || '-') + ' ' + now.color + ' ' + now.tema + (EN ? ' (EN)' : ' (ES)') + '\n\n' + d.get('mensaje') + '\n\n[permiso: 02/01/2027]';
    try {
      const r = await fetch('https://mbbjgprfkmmysjhpyjas.supabase.co/rest/v1/contact', { method: 'POST', headers: { apikey: 'sb_publishable_WybvVuZs_IGCGV1IzgX6uQ_hbfUSTXa', 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ email: d.get('email'), asunto: 'Con tu marca', mensaje: texto }) });
      if (!r.ok) throw new Error(r.status); f.reset(); m.textContent = T('Recibido. Te contestamos por email en unos días.', 'Got it. We will reply by email within a few days.'); cuenta('marca-pedir');
    } catch (x) { m.textContent = T('No se pudo enviar. Tu texto sigue ahí: inténtalo de nuevo en un rato.', 'It could not be sent. Your text is still there: please try again in a while.'); }
    b.disabled = false;
  });
  window.addEventListener('hashchange', () => { lee(); pinta(); });
  lee(); pinta();
})();
