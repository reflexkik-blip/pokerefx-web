/* PokerEFX widgets: counts which site shows them, once per load. Only the site's name: no cookies, nothing about the reader. */
(function () {
  if (window.top === window) return; // opened on its own, not inside another site
  let site = '';
  try { site = new URL((location.ancestorOrigins && location.ancestorOrigins[0]) || document.referrer).origin; } catch (e) { /* the site hides its name */ }
  if (/^https?:\/\/((www\.)?pokerefx\.com|localhost|127\.0\.0\.1)(:\d+)?$/.test(site)) return;
  const k = 'widget-visto-' + (location.pathname.includes('push-fold') ? 'push-fold' : 'reto');
  new Image().src = 'https://pokerefx.goatcounter.com/count?p=' + k + '&e=true' + (site ? '&r=' + encodeURIComponent(site) : '') + '&rnd=' + Math.random().toString(36).slice(2, 7);
})();
