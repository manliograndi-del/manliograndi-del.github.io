/* AIgregatore · la striscia Ultim'ora (Manlio 9/12: si chiama «Ultim'ora», non «Breaking News»). Legge breaking.json:
   {"t": titolo, "r": riassunto, "n": testate, "ar": [[testata, titolo originale, link], ...], "fino": "AAAA-MM-GGTHH:MMZ"}.
   Niente striscia se il file è vuoto, se manca o se è scaduto («fino»). Il giro del sito pubblica un breaking.json vuoto:
   così la striscia sparisce quando la notizia entra nella classifica. Va sotto il nastro nero, solo sulla prima pagina.
   Un clic NON porta a un sito: la striscia si apre sul posto con il riassunto e l'elenco degli articoli (Manlio 9/12). */
(function () {
  if (!window.fetch || !/(\/|index\.html)$/.test(location.pathname) || !document.querySelector('.barra')) return;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  fetch('breaking.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
    if (!b || !b.t || !b.fino || new Date(b.fino) < new Date()) return;
    var ar = (b.ar || []).filter(function (a) { return a && a[2] && /^https?:/.test(a[2]); });
    if (!ar.length && b.u) ar = [['', b.t, b.u]];
    var d = el('div', 'brk'), box = el('div', 'box');
    var testa = el('button', 'testa'); testa.type = 'button'; testa.setAttribute('aria-expanded', 'false');
    testa.appendChild(el('span', 'et', 'Ultim\'ora'));
    testa.appendChild(el('span', 'tt', b.t));
    var n = b.n || ar.length;
    if (n > 1) { var nn = el('span', 'nn', n); nn.appendChild(el('small', '', 'testate')); testa.appendChild(nn); }
    var corpo = el('div', 'corpo'); corpo.hidden = true;
    if (b.r) { corpo.appendChild(el('p', 'lab', 'Riassunto AI da ' + n + ' fonti')); corpo.appendChild(el('p', 'rr', b.r)); }
    var ul = el('ul', 'lista');
    ar.forEach(function (a) {
      var li = el('li'); if (a[0]) li.appendChild(el('span', 'ts', a[0]));
      var l = el('a', '', a[1] || a[0]); l.href = a[2]; l.target = '_blank'; l.rel = 'noopener'; li.appendChild(l); ul.appendChild(li);
    });
    corpo.appendChild(ul);
    var chiudi = el('button', 'chiudi', '× chiudi'); chiudi.type = 'button'; corpo.appendChild(chiudi);
    function apri(si) { corpo.hidden = !si; testa.setAttribute('aria-expanded', si ? 'true' : 'false'); d.classList.toggle('aperta', si); }
    testa.addEventListener('click', function () { apri(corpo.hidden); });
    chiudi.addEventListener('click', function () { apri(false); testa.focus(); });
    box.appendChild(testa); box.appendChild(corpo); d.appendChild(box);
    var barra = document.querySelector('.clfb') || document.querySelector('.barra'); barra.parentNode.insertBefore(d, barra.nextSibling);   // sotto la barra delle classifiche, se c'è
  }).catch(function () {});
})();
