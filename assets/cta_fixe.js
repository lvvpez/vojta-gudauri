/* Bouton de contact collé en bas de l'écran, téléphone seulement.
   Copie le premier bouton de contact de la page ; s'efface dès qu'un autre lien de contact est visible (accueil, bas de page, pied). */
(function () {
  var S = 'a[href*="wa.me"],a[href*="t.me/"],a[href^="viber:"],a[href^="tel:"]', tel = matchMedia('(max-width:760px)');
  var src = document.querySelector('[data-cta]') || [].filter.call(document.querySelectorAll(S), function (a) { return !a.closest('header,footer,nav'); })[0]; if (!src) return;
  var st = document.createElement('style');
  st.textContent = '.ctafixe{display:none}@media(max-width:760px){.ctafixe{display:block;position:fixed;left:14px;right:14px;bottom:max(12px,env(safe-area-inset-bottom));z-index:60;transform:translateY(160%);visibility:hidden;transition:transform .32s cubic-bezier(.2,.8,.2,1),visibility 0s .32s}' +
    '.ctafixe.la{transform:none;visibility:visible;transition-delay:0s}.ctafixe a{display:flex!important;align-items:center;justify-content:center;width:100%;min-height:52px;margin:0!important;box-sizing:border-box;animation:none!important;opacity:1!important;transform:none!important;box-shadow:0 8px 26px rgba(0,0,0,.32)}}' +
    '@media print{.ctafixe{display:none!important}}@media(prefers-reduced-motion:reduce){.ctafixe{transition:none!important}}';
  document.head.appendChild(st);
  var barre = document.createElement('div'), a = src.cloneNode(true); barre.className = 'ctafixe'; a.removeAttribute('id'); a.removeAttribute('style'); a.removeAttribute('data-cta'); barre.appendChild(a); document.body.appendChild(barre);
  function vu(e) {
    var r = e.getBoundingClientRect(); if (!r.width || r.bottom < 24 || r.top > innerHeight - 24) return false;
    for (var n = e, o = 1; n && n.nodeType === 1; n = n.parentElement) { var c = getComputedStyle(n); if (n === e && c.visibility === 'hidden') return false; o *= +c.opacity; if (o < .25) return false; }
    return true;
  }
  var liens = [].filter.call(document.querySelectorAll(S), function (l) { return !l.closest('header,nav,.ctafixe'); }), prevu = 0;
  function etat() { prevu = 0; if (!tel.matches || document.hidden) return; var cache = scrollY < innerHeight * .15 || liens.some(vu); barre.classList.toggle('la', !cache); }
  addEventListener('scroll', function () { if (!prevu) prevu = setTimeout(etat, 90); }, { passive: true }); addEventListener('resize', etat); setInterval(etat, 400); etat();
  a.addEventListener('click', function () { if (src.href) a.href = src.href; });
})();
