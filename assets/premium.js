/* PokerEFX Premium: abre la parte de pago a quien tiene suscripción y lleva el alta, la cancelación y el desistimiento. Lo publica poker/premium/premium.py.
   Lo cerrado NO está en esta web: vive en el almacén privado «premium» de Supabase, y allí se decide quién lo lee (supabase_premium.sql).
   Pruebas, como un cliente y en los dos idiomas: poker/premium/recorrido.mjs */
(function () {
  'use strict';
  const EN = document.documentElement.lang === 'en', T = (es, en) => (EN ? en : es), B = location.origin + (EN ? '/en/' : '/');
  const SB = 'https://mbbjgprfkmmysjhpyjas.supabase.co', KEY = 'sb_publishable_WybvVuZs_IGCGV1IzgX6uQ_hbfUSTXa';
  const LIB = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.min.js', 'sha384-UagCvVPT5XXA0Hx+nJYUAGBFseHT9zBgpJMSebsAxl9lciTwbT+39j5VfRjdP5Tp'];
  const $ = s => document.querySelector(s), hueco = $('#prem'), panel = $('#prem-cuenta'), venta = $('[data-prem="suscribir"]'), raiz = document.documentElement.classList;   // lección cerrada · Mi cuenta · página de precio
  const guarda = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const lee = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const haySesion = () => { try { return Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k)); } catch (e) { return false; } };
  const cuenta = n => { const g = window.goatcounter; if (g && g.count) g.count({ path: 'premium-' + n, event: true }); };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const NOMBRES = {"en_avanzado.json.gz": "en_avanzado-v4ea45a8e.json.gz", "en_experto.json.gz": "en_experto-ve37056d5.json.gz", "en_herramientas.json.gz": "en_herramientas-veeeb0f0a.json.gz", "en_principiante.json.gz": "en_principiante-v0cdd0d93.json.gz", "es_avanzado.json.gz": "es_avanzado-v2d5055b4.json.gz", "es_experto.json.gz": "es_experto-vac92a433.json.gz", "es_herramientas.json.gz": "es_herramientas-v24b8bbb4.json.gz", "es_principiante.json.gz": "es_principiante-v7168b2b5.json.gz", "model.json.gz": "model-v04a0b802.json.gz"};   // lo rellena premium.py: lo que ha cambiado está en el almacén con otro nombre (paquete.py)
  const real = n => NOMBRES[n] || n;
  let sb = null, user = null, P = null, fallo = false, recibo = null;   // P: la ficha de la cuenta; fallo: no se ha podido comprobar

  const script = (src, sri) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; if (sri) { s.integrity = sri; s.crossOrigin = 'anonymous'; } s.onload = ok; s.onerror = () => mal(new Error(src)); document.body.appendChild(s); });
  async function conecta() {
    if (sb) return;
    if (!window.supabase) await script(LIB[0], LIB[1]);
    // sin «lock»: la librería pide turno al navegador y, si otra página lo tiene cogido, espera 5 s cada vez (medido el 31-dic: hasta 15 s para abrir una tabla)
    const c = window.supabase.createClient(SB, KEY, { auth: { autoRefreshToken: false, detectSessionInUrl: false, lock: (n, t, f) => f() } });
    const { data } = await c.auth.getSession(); if (!data.session && haySesion()) throw new Error('sesion');   // hay sesión guardada pero no se ha podido renovar: no es lo mismo que no haber entrado
    user = data.session ? data.session.user : null; sb = c;
  }
  const vale = p => !!p && (p.regalo || (p.plan !== 'free' && Date.parse(p.plan_until) > Date.now()));
  // lo que leen las demás páginas para su botón de arriba; en esta se corrige al momento
  function plan(v) {
    const p = v ? 'premium' : 'free', a = window.FP && window.FP.auth; try { localStorage.setItem('fp.plan', JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ }
    if (a && a.plan) a.plan(p);
    document.querySelectorAll(`a.fp-cta[href$="${v ? 'premium' : 'simulador'}/"]`).forEach(x => { x.href = B + (v ? 'simulador/' : 'premium/'); x.firstChild.data = v ? T('Empezar a entrenar', 'Start training') : T('Probar Premium', 'Try Premium'); });
  }
  async function pagos(accion) {
    const { data } = await sb.auth.getSession(); if (!data.session) throw new Error('sesion');
    const r = await fetch(SB + '/functions/v1/pagos', { method: 'POST', headers: { Authorization: 'Bearer ' + data.session.access_token, apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ accion, en: EN }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'error'), { pedido: j.pedido });
    return j;
  }
  // la ficha; si no hay acceso o hace más de un día que no se mira, antes se pregunta a Stripe
  async function perfil(forzar) {
    const mira = async () => { const { data, error } = await sb.from('profiles').select('plan, plan_until, regalo, stripe_customer, sub_estado, sub_fin, sub_cancela, comprobado, desiste, desistio, desiste_pide').eq('user_id', user.id).maybeSingle(); if (error) throw error; return data; };
    P = await mira(); fallo = false;
    if (P && P.stripe_customer && !P.regalo && (forzar || !vale(P) || Date.now() - Date.parse(P.comprobado || 0) > 864e5)) {
      try { await pagos('estado'); } catch (e) { fallo = true; /* Stripe no contesta: si había acceso, sigue */ }
      P = await mira();
    }
    sabe();
  }
  // sin poder comprobarlo no se dice qué plan tiene: quien acaba de pagar leería «Gratis»
  function sabe() { plan(vale(P)); const t = $('#acc-plan'); if (t && como() === 'duda') t.hidden = true; }
  // cómo está: fuera (sin entrar) · nunca · regalo · prueba · activa · cancelada · debe · fin · duda (no se ha podido comprobar)
  function como() {
    if (!user) return fallo ? 'duda' : 'fuera';
    if (vale(P)) return P.regalo ? 'regalo' : P.sub_estado === 'past_due' ? 'debe' : P.sub_cancela ? 'cancelada' : P.sub_estado === 'trialing' ? 'prueba' : 'activa';
    if (fallo) return 'duda'; if (!P || !P.sub_estado) return 'nunca';
    return P.sub_cancela || P.sub_estado === 'canceled' ? 'fin' : ['past_due', 'unpaid', 'paused'].includes(P.sub_estado) ? 'debe' : 'duda';
  }

  /* ---- abrir lo cerrado ---- */
  async function privado(n) {
    const { data, error } = await sb.storage.from('premium').download(real(n)); if (error) throw error;
    return n.endsWith('.gz') ? new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(data);
  }
  const fetch0 = window.fetch.bind(window), DATOS = /^(?:https?:\/\/[^/]+)?\/data\/(lib-[\w-]+|srs|model|lab|unreached|real_spots)\.json$/;
  window.fetch = (u, o) => { const m = sb && DATOS.exec(typeof u === 'string' ? u : (u && u.url) || ''); return m ? privado(m[1] + '.json.gz') : fetch0(u, o); };
  // los vídeos de las lecciones están en el almacén; los de manos (media/niveles/manos/) son públicos, como en las redes
  async function videos(caja) {
    for (const v of caja.querySelectorAll('video')) {
      const de = q => { const x = v.querySelector(q), m = x && /^\/media\/niveles\/([\w-]+\.(?:mp4|vtt))$/.exec(x.getAttribute('src')); return m ? [x, m[1]] : []; }, [s, a] = de('source'), [t, b] = de('track');
      if (s) { const { data, error } = await sb.storage.from('premium').createSignedUrl(real(a), 6 * 3600); if (error) throw error; s.src = data.signedUrl; }
      if (t) { try { t.src = URL.createObjectURL(new Blob([await (await privado(b)).text()], { type: 'text/vtt' })); } catch (e) { t.remove(); } }
    }
  }
  async function abre() {
    const [n, k] = hueco.dataset.f.split('#'), x = (await (await privado(n)).json())[k]; if (!x) throw new Error('falta ' + k);
    const t = document.createElement('template'); t.innerHTML = x.h; await videos(t.content);
    hueco.replaceWith(t.content); if (x.c) document.body.insertAdjacentHTML('beforeend', x.c); raiz.add('prem-abierto'); raiz.remove('prem-espera');
    for (const s of x.js) { if (s.src) await script(s.src); else { const e = document.createElement('script'); e.textContent = s.t; document.body.appendChild(e); } }
    if (/^#[\w-]+$/.test(location.hash)) { const e = $(location.hash); if (e) { e.scrollIntoView(); setTimeout(() => e.scrollIntoView(), 900); } }
  }

  /* ---- textos según la situación ---- */
  const fecha = f => new Date(f).toLocaleDateString(EN ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }), eur = c => (EN ? '€' + (c / 100).toFixed(2) : (c / 100).toFixed(2).replace('.', ',') + ' €');
  const boton = (hace, es, en, pri) => `<button class="btn${pri ? ' pri' : ''}" type="button" data-prem="${hace}">${T(es, en)}</button>`, ver = (es, en) => `<a class="btn pri" href="${B}premium/">${T(es, en)}</a>`;
  const TARJETA = ['gestionar', 'Cambiar la tarjeta', 'Change card', true], OTRA = ['otra', 'Volver a probar', 'Try again', true];
  // el aviso sale junto al botón que se ha pulsado
  function di(t, b) { const f = b && b.closest('.row'), n = f && f.nextElementSibling, m = n && n.matches('[data-prem-msg]') ? n : $('[data-prem-msg]'); if (m) { m.textContent = t; m.hidden = false; } }
  function caja(titulo, textos, botones, resto) {
    panel.innerHTML = '<div class="prem-caja"><h2></h2>' + textos.map(() => '<p></p>').join('') + `<p class="row">${botones}</p><p class="small" data-prem-msg role="status" hidden></p>${resto || ''}</div>`;
    panel.querySelector('h2').textContent = titulo; panel.querySelectorAll('.prem-caja > p').forEach((p, i) => { if (i < textos.length) p.textContent = textos[i]; });
  }

  // Mi cuenta
  function pinta() {
    if (!panel) return;
    const c = como(), ok = T('Premium activo', 'Premium is active'), gest = boton('gestionar', 'Tarjeta y facturas', 'Card and invoices') + boton('cancelar', 'Cancelar la suscripción', 'Cancel subscription'), f = P && P.sub_fin && fecha(P.sub_fin), dejar = boton('dejarlo', 'Dejar Premium', 'Leave Premium');
    // pide: desistió y no se ha podido terminar. Se ve siempre, también con Stripe caído o pasado el plazo
    const pide = P && !P.regalo && P.desiste_pide && !(Date.parse(P.desistio) >= Date.parse(P.desiste_pide)) ? P.desiste_pide : null, abajo = (t, b) => `<div class="prem-desiste"><p class="small">${t}</p><p class="row">${b}</p></div>`, justo = ['recibo', 'Guardar el justificante', 'Save the receipt'];
    const d = pide ? abajo(T(`Pediste desistir el ${cuando(pide)}. Está apuntado y vale desde ese momento, pero no hemos podido terminarlo. Lo acabaremos nosotros; si quieres, prueba tú ahora.`, `You asked to withdraw on ${cuando(pide)}. It is on record and counts from that moment, but we could not finish it. We will complete it for you; you can also try now.`), boton('desistir-si', 'Terminarlo ahora', 'Finish it now') + boton(...justo))
      : P && !P.regalo && Date.parse(P.desiste) > Date.now() ? abajo(P.desistio ? T(`Hasta el ${fecha(P.desiste)}, incluido, puedes echarte atrás otra vez: te devolvemos la parte de los días que no hayas usado.`, `You can change your mind again until the end of ${fecha(P.desiste)}: we refund the part for the days you have not used.`)
        : T(`Hasta el ${fecha(P.desiste)}, incluido, puedes echarte atrás y recuperar lo que hayas pagado.`, `You can change your mind and get back what you paid until the end of ${fecha(P.desiste)}.`), boton('desistir', 'Desistir del contrato aquí', 'Withdraw from contract here')) : '', hecho = P && !pide && P.desistio;
    ({
      fuera: () => caja('Premium', [T('Entra con Google para suscribirte o para ver tu suscripción.', 'Sign in with Google to subscribe or to see your subscription.')], boton('entrar', 'Entrar con Google', 'Sign in with Google', true) + ver('Ver Premium', 'See Premium').replace(' pri', '')),
      nunca: () => caja(T('Tienes la cuenta gratis', 'You have a free account'), [T('Con Premium se abren los cursos con vídeo, el simulador, las tablas y el entrenador de rangos.', 'Premium opens the video courses, the simulator, the charts and the range trainer.')], ver('Ver Premium', 'See Premium')),
      regalo: () => caja(ok, [T('Tu cuenta tiene acceso completo, sin fecha de fin.', 'Your account has full access, with no end date.')], ''),
      prueba: () => caja(ok, [T(`Estás en la semana gratis. El primer cobro es el ${f}; si cancelas antes, no pagas nada.`, `You are in your free week. The first charge is on ${f}; cancel before then and you pay nothing.`)], gest, d),
      activa: () => caja(ok, [T(`Se renueva el ${f}.`, `It renews on ${f}.`)], gest, d),
      cancelada: () => caja(ok, [T(`Has cancelado. Conservas el acceso hasta el ${f} y no se te cobrará más.`, `You have cancelled. You keep access until ${f} and will not be charged again.`)], boton('gestionar', 'Reactivar o ver facturas', 'Resume or see invoices'), d),
      debe: () => (vale(P) ? caja(T('Premium activo, con un cobro pendiente', 'Premium is active, with a payment pending'), [T(`No hemos podido cobrar este mes. Cambia la tarjeta antes del ${fecha(P.plan_until)} para no perder el acceso.`, `This month’s payment failed. Change your card before ${fecha(P.plan_until)} to keep your access.`)], boton(...TARJETA) + dejar, d)
        : caja(T('Tienes un cobro pendiente', 'You have a payment pending'), [T('El acceso está cerrado hasta que se pague. Cambia la tarjeta y se abre otra vez, o deja Premium y no se te cobrará nada más.', 'Access is closed until it is paid. Change your card and it opens again, or leave Premium and you will not be charged any more.')], boton(...TARJETA) + dejar, d)),
      fin: () => caja(T('Tu suscripción ha terminado', 'Your subscription has ended'), [T('Tu progreso está guardado: si vuelves, sigues donde lo dejaste. Se cobra desde el primer día, porque ya usaste la semana gratis.', 'Your progress is saved: if you come back, you carry on where you left off. You are charged from the first day, because you have already used your free week.'),
        ...(hecho ? [T(`Desististe del contrato el ${fecha(hecho)}.`, `You withdrew from the contract on ${fecha(hecho)}.`)] : [])], ver('Volver a Premium', 'Come back to Premium') + boton('gestionar', 'Ver mis facturas', 'See my invoices') + (hecho ? boton(...justo) : ''), d),
      duda: () => caja(T('No hemos podido comprobar tu suscripción', 'We could not check your subscription'), [T('Prueba otra vez en un minuto. Si acabas de pagar, no pagues otra vez.', 'Try again in a minute. If you have just paid, do not pay again.')], boton(...OTRA), d),
    })[c]();
    if (pide || (c === 'fin' && hecho)) recibo = { f: pide || hecho };
  }

  // la caja de una lección, tabla o herramienta cerrada
  function cierra(c) {
    raiz.remove('prem-espera'); if (!hueco) return; c = c || como(); if (c === 'fuera') return;
    const p = hueco.querySelector('[data-prem-txt]'), fila = hueco.querySelector('.row'), e = hueco.querySelector('[data-prem="entrar"]'); if (e) e.hidden = true;   // ya ha entrado
    raiz.toggle('prem-sinprueba', c === 'fin'); raiz.toggle('prem-ya', ['debe', 'duda', 'roto'].includes(c));
    const t = { fin: T('Tu suscripción ha terminado. Tu progreso está guardado: si vuelves, sigues donde lo dejaste.', 'Your subscription has ended. Your progress is saved: if you come back, you carry on where you left off.'), debe: T('Está cerrada porque no hemos podido cobrar tu último mes. Cambia la tarjeta y se abre otra vez.', 'It is closed because we could not charge your last month. Change your card and it opens again.'),
      duda: T('No hemos podido comprobar tu suscripción. Prueba otra vez en un minuto; si acabas de pagar, no pagues otra vez.', 'We could not check your subscription. Try again in a minute; if you have just paid, do not pay again.'), roto: T('No hemos podido abrir tu contenido. Comprueba la conexión y prueba otra vez.', 'We could not open your content. Check your connection and try again.') }[c];
    if (t) p.textContent = t;
    if (c === 'debe') fila.innerHTML = boton(...TARJETA); else if (c === 'duda' || c === 'roto') fila.innerHTML = boton(...OTRA);
  }

  // la página de precio, según quién la mira
  function vende() {
    const c = como(), pon = (hace, t) => document.querySelectorAll('[data-prem="suscribir"]').forEach(b => { b.dataset.prem = hace; b.textContent = t; });
    raiz.toggle('prem-sinprueba', c === 'fin'); raiz.toggle('prem-ya', vale(P) || c === 'debe'); raiz.remove('prem-espera');
    if (c === 'debe') { pon('gestionar', T('Cambiar la tarjeta', 'Change card')); di(T('Tienes un cobro pendiente. Cambia la tarjeta y todo se abre otra vez: no hace falta suscribirse de nuevo.', 'You have a payment pending. Change your card and everything opens again: you do not need to subscribe again.')); }
    else if (vale(P)) { pon('cuenta', T('Ir a Mi cuenta', 'Go to My account')); di(T('Ya tienes Premium: todo está abierto.', 'You already have Premium: everything is open.')); }
  }

  /* ---- alta, panel de Stripe y desistimiento ---- */
  async function entrar(volver) { guarda('prem.volver', volver); await conecta(); await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: B + 'cuenta/' } }); }
  // mientras se espera, el botón no se puede pulsar otra vez; si falla, vuelve a como estaba y se explica al lado
  async function conBoton(b, hace, mal) {
    const x = b.innerHTML; b.disabled = true; b.textContent = T('Un momento…', 'One moment…');
    try { await hace(); } catch (e) { console.error('premium:', e); b.disabled = false; b.innerHTML = x; di(mal(e), b); }
  }
  async function ir(accion) {
    await conecta(); if (!user) { cuenta('entrar'); return entrar(accion === 'suscribir' ? 'alta' : location.href); }
    cuenta(accion); location.href = (await pagos(accion)).url;
  }
  const noVa = e => (e.message === 'sin_cobro' ? T('Los pagos todavía no están abiertos. Vuelve a probar en unas horas.', 'Payments are not open yet. Please try again in a few hours.') : T('No hemos podido conectar con el sistema de pago. No se te ha cobrado nada. Prueba otra vez en un minuto.', 'We could not reach the payment system. You have not been charged. Please try again in a minute.'));
  const noAcaba = () => T('No hemos podido terminarlo. Prueba otra vez en un minuto.', 'We could not finish this. Please try again in a minute.');
  const noApunta = () => T('No hemos podido apuntarlo. Prueba otra vez en un minuto o escríbenos desde Contacto: vale lo mismo.', 'We could not record it. Try again in a minute or write to us from the Contact page: it counts just the same.'), CONTRATO = T('Contrato: PokerEFX Premium, suscripción mensual.', 'Contract: PokerEFX Premium, monthly subscription.');
  const cuando = f => new Date(f).toLocaleString(EN ? 'en-GB' : 'es-ES', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Madrid' }) + T(' (hora de Madrid)', ' (Madrid time)');
  const devuelto = c => (c ? T(`Te devolvemos ${eur(c)} a la misma tarjeta. El banco puede tardar unos días en mostrarlo.`, `We are refunding ${eur(c)} to the same card. Your bank may take a few days to show it.`) : T('No se te había cobrado nada, así que no hay nada que devolver.', 'You had not been charged, so there is nothing to refund.'));
  const confirma = () => caja(T('Desistir del contrato', 'Withdraw from the contract'), [CONTRATO + ' ' + T('Cuenta: ', 'Account: ') + user.email + '.', P.desistio ? T('Premium se cierra ahora mismo y no se te cobra nada más. Te devolvemos la parte de los días que no has usado, a la misma tarjeta.', 'Premium closes right now and you are not charged any more. We refund the part for the days you have not used, to the same card.')
    : T('Premium se cierra ahora mismo y no se te cobra nada más. Te devolvemos todo lo que hayas pagado, a la misma tarjeta.', 'Premium closes right now and you are not charged any more. We refund everything you have paid, to the same card.')], boton('desistir-si', 'Confirmar desistimiento', 'Confirm withdrawal', true) + boton('seguir', 'No, sigo con Premium', 'No, I will stay'));
  async function desiste() {
    let r; try { r = await pagos('desistir'); } catch (e) { if (e.message === 'plazo') { await perfil(true); return pinta(); } if (!e.pedido) throw e; r = { desistido: e.pedido }; }   // «plazo»: ya no hay de qué desistir, quizá se hizo en otra pestaña
    cuenta('desiste'); recibo = { f: r.desistido, c: r.devuelto }; await perfil().catch(() => { fallo = true; });
    caja(T('Desistimiento recibido', 'Withdrawal received'), [T('Lo hemos recibido el ', 'We received it on ') + cuando(recibo.f) + '. ' + (r.devuelto == null ? T('Ahora mismo no podemos terminarlo, pero ya vale: cerraremos Premium y te devolveremos el dinero en 14 días como máximo. No tienes que hacer nada más.', 'We cannot finish it right now, but it already counts: we will close Premium and refund you within 14 days. You do not have to do anything else.')
      : T('Premium queda cerrado y no se te cobrará nada más.', 'Premium is now closed and you will not be charged any more.')), ...(r.devuelto == null ? [] : [devuelto(r.devuelto)])], boton('recibo', 'Guardar el justificante', 'Save the receipt', true));
  }
  function guardaRecibo() {
    const t = [T('PokerEFX Premium · Justificante de desistimiento', 'PokerEFX Premium · Receipt of withdrawal'), '', T('Recibido: ', 'Received: ') + cuando(recibo.f), CONTRATO, T('Cuenta: ', 'Account: ') + user.email, T('Declaración: desisto del contrato.', 'Statement: I withdraw from the contract.'), ...(recibo.c == null ? [] : [devuelto(recibo.c)]), '', 'https://pokerefx.com'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' })); a.download = `pokerefx-${T('desistimiento', 'withdrawal')}-${new Date(recibo.f).toISOString().slice(0, 10)}.txt`; document.body.appendChild(a); a.click(); a.remove();
  }
  let seguro = 0;   // «Dejar Premium» pide una segunda pulsación
  function dejarlo(b) {
    if (Date.now() > seguro) { const x = b.textContent; seguro = Date.now() + 6000; b.textContent = T('Pulsa otra vez para dejarlo', 'Press again to leave'); setTimeout(() => { if (Date.now() >= seguro && !b.disabled) b.textContent = x; }, 6100); return; }
    seguro = 0; conBoton(b, async () => { await pagos('dejarlo'); await perfil(); pinta(); }, noAcaba);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-prem]'); if (!b) return; e.preventDefault(); const h = b.dataset.prem;
    if (h === 'entrar') conBoton(b, () => { cuenta('entrar'); return entrar(hueco ? location.href : ''); }, () => T('No hemos podido abrir la entrada con Google. Prueba otra vez en un minuto.', 'We could not open the Google sign-in. Please try again in a minute.'));
    else if (h === 'otra') location.reload(); else if (h === 'cuenta') location.href = B + 'cuenta/'; else if (h === 'desistir') confirma(); else if (h === 'seguir') pinta(); else if (h === 'recibo') guardaRecibo(); else if (h === 'dejarlo') dejarlo(b);
    else if (h === 'desistir-si') conBoton(b, desiste, noApunta); else conBoton(b, () => ir(h), noVa);
  });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });   // «atrás» desde Stripe: el navegador enseña la página congelada, con el botón en espera

  (async function () {
    const pago = new URLSearchParams(location.search).get('pago');
    if (venta && pago === 'no') di(T('No has terminado el alta y no se te ha cobrado nada.', 'You did not finish signing up and have not been charged.'));
    if (panel && /access_token=|[?&]code=/.test(location.hash + location.search)) for (let i = 0; i < 40 && !haySesion(); i++) await espera(200);   // vuelta de Google: auth.js guarda la sesión
    if (!haySesion()) { plan(false); pinta(); return cierra(); }
    if (!hueco && !panel && !venta) return;
    if (panel) panel.innerHTML = `<p class="small" role="status">${T('Comprobando tu suscripción…', 'Checking your subscription…')}</p>`;
    try {
      await conecta(); if (!user) plan(false); else await perfil(!!(panel && pago));
      for (let i = 0; user && panel && pago === 'ok' && !vale(P) && !fallo && i < 4; i++) { await espera(1500); await perfil(true); }
      if (panel && pago === 'ok' && !vale(P)) fallo = true;   // dice que ha pagado y no nos consta: no se le puede decir que no tiene nada
    } catch (e) { console.error('premium:', e); fallo = true; }
    if (venta) return vende();
    if (hueco) { if (!vale(P)) return cierra(); try { return await abre(); } catch (e) { console.error('premium:', e); return cierra('roto'); } }
    pinta(); const v = lee('prem.volver'), c = como(); guarda('prem.volver', null);
    if (v === 'alta' && c === 'nunca') return ir('suscribir').catch(e => { console.error('premium:', e); di(noVa(e)); });
    if (v === 'alta' && (c === 'fin' || c === 'debe')) return location.replace(B + 'premium/');   // pulsó «gratis» sin haber entrado, y la semana gratis ya la usó: que lea el precio
    if (v && v !== 'alta' && v.startsWith(location.origin)) return location.replace(v);
    if (pago === 'ok' && vale(P)) { cuenta('alta-ok'); di(T('¡Hecho! Ya tienes todo abierto. Empieza por tu nivel en «Niveles».', 'Done! Everything is open. Start with your level under “Levels”.')); }
    if (pago && !fallo) history.replaceState(null, '', location.pathname);
  })();
})();
