/* AIgregatore · la striscia Breaking News (Manlio 9/12). Legge breaking.json: {"t": titolo, "u": link, "n": testate, "fino": "AAAA-MM-GGTHH:MMZ"}.
   Niente striscia se il file è vuoto, se manca o se è scaduto («fino»). Il giro del sito pubblica un breaking.json vuoto:
   così la striscia sparisce quando la notizia entra nella classifica. Va sotto il nastro nero, solo sulla prima pagina. */
(function () {
  if (!window.fetch || !/(\/|index\.html)$/.test(location.pathname) || !document.querySelector('.barra')) return;
  fetch('breaking.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
    if (!b || !b.t || !b.u || !b.fino || new Date(b.fino) < new Date()) return;
    var a = document.createElement('a'); a.href = b.u; a.target = '_blank'; a.rel = 'noopener';
    var et = document.createElement('span'); et.className = 'et'; et.textContent = 'Breaking News';
    var tt = document.createElement('span'); tt.className = 'tt'; tt.textContent = b.t;
    a.appendChild(et); a.appendChild(tt);
    if (b.n > 1) { var nn = document.createElement('span'); nn.className = 'nn'; nn.textContent = b.n;
      var sm = document.createElement('small'); sm.textContent = 'testate'; nn.appendChild(sm); a.appendChild(nn); }
    var d = document.createElement('div'); d.className = 'brk'; d.appendChild(a);
    var barra = document.querySelector('.barra'); barra.parentNode.insertBefore(d, barra.nextSibling);
  }).catch(function () {});
})();
