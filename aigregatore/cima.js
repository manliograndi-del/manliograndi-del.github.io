/* Cima «stile Gates Notes» (PROVA 11/12, Manlio): le notizie più importanti che hanno il riassunto AI
   vanno in cima come in una rivista: una grande con il disegno a fianco, poi file di tre con il disegno sopra.
   Vale sulla prima pagina (Tutte) e nella vista «24 ore» senza altri filtri. Le loro nuvolette sotto si nascondono.
   Un clic apre sul posto il riassunto intero e gli articoli: non porta mai a un articolo a caso.
   Legge riassunti.json, dati.json e ill/indice.json (link della notizia -> disegno); senza disegno usa l'icona del tema. */
(function () {
  var home = document.getElementById('home'), vista = document.getElementById('vista');
  if (!window.fetch || !home || !vista) return;
  var R = null, D = null, I = {}, N = {}, S = {}, attesa = null;
  function j(u) { return fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function frasi(t) { return String(t).split(/(?<=[.!?][»”"’)]?)\s+(?=[A-ZÀ-ÝÈ«"“])/); }   // le frasi: punto + spazio + maiuscola (non spezza «Opus 5.5»)
  function giorno(d) {
    if (!D) return ''; var o = D.today;
    return d === o ? 'oggi' : d === o - 1 ? 'ieri' : (D.wd[d] || '') + ' ' + (D.dn[d] || '');
  }
  var K = 0;
  function unico(t) { K++; return t.replace(/(id="|url\(#)([A-Za-z0-9]+)/g, '$1$2_' + K); }   // ogni copia ha i suoi id: una copia nascosta non spegne le altre
  function decora() {   // in Modelli e Temi le notizie con un'illustrazione la mostrano in cima alla nuvoletta (Manlio 12/12)
    if (!document.body.classList.contains('m-mod') && !document.body.classList.contains('m-tem')) return;
    [].slice.call(vista.querySelectorAll('article.card')).forEach(function (c) {
      if (c.querySelector('.gn-fig')) return;
      var a = c.querySelector('h3 a'); if (!a) return;
      var x = N[a.getAttribute('href')]; if (!x || !I[x.u]) return;
      var d = document.createElement('div'); d.className = 'gn-fig'; d.innerHTML = disegno(x);
      c.insertBefore(d, c.firstChild);
    });
  }
  function disegno(x) {
    var f = I[x.u];
    if (f) {   // «g/x.svg» = disegno messo dentro la pagina (animazioni CSS); «g/x.mp4» = video muto in loop; «g/x.mp4+g/y.svg» = video con segni sopra
      var p = f.split('+'), h = '';
      if (/\.mp4$/.test(p[0])) h = '<video src="ill/' + esc(p[0]) + '" muted loop autoplay playsinline preload="metadata"></video>';
      else if (/\.svg$/.test(p[0]) && S[p[0]]) h = unico(S[p[0]]);
      else if (!/\.svg$/.test(p[0])) h = '<img src="ill/' + esc(p[0]) + '" alt="" loading="lazy">';
      if (p[1] && S[p[1]]) h += unico(S[p[1]]);
      if (h) return h;
    }
    return '<svg viewBox="0 0 800 500" aria-hidden="true"><rect width="800" height="500" class="gf"/><use href="#i-' + esc(x.c) + '" x="290" y="140" width="220" height="220"/></svg>';
  }
  function scelte() {   // tutte le notizie che hanno il riassunto AI, nell'ordine del sito (Manlio 11/12: «metti tutte le notizie che hanno un riassunto»)
    if (document.body.classList.contains('m-mod') || document.body.classList.contains('m-tem')) return [];
    var h24;
    if (!home.hidden) h24 = false;
    else if (!vista.hidden && /^#?g=24h$/.test(location.hash)) h24 = true;
    else return [];
    var DA = (D.ora || 0) - 1440, carte = {};
    [].slice.call((h24 ? vista : home).querySelectorAll('.card, .mcard, li')).forEach(function (c) {
      var a = c.querySelector('h3 a, a[data-p]'); if (a) carte[a.getAttribute('href')] = c;
    });
    return D.news.filter(function (x) {
      if (!R[x.u]) return false;
      return !h24 || (x.ar || []).some(function (r) { return (r[6] || 0) >= DA; });
    }).map(function (x) { return { x: x, r: R[x.u], c: carte[x.u] || null }; });
  }
  function dentro(s, quante) {   // il pezzo che si apre: resto del riassunto, fonte originale, testi letti, articoli
    var x = s.x, r = s.r, resto = frasi(r.t).slice(quante).join(' ');
    var o = (r.o || []).map(function (q) { return '<p class="gn-o"><b>Fonte originale</b> · <a href="' + esc(q[2]) + '" target="_blank" rel="noopener">' + esc(q[0]) + ': ' + esc(q[1]) + '</a></p>'; }).join('');
    var ar = (x.ar || []).slice(0, 12).map(function (a) { return '<li><a href="' + esc(a[2]) + '" target="_blank" rel="noopener"><b>' + esc(a[0]) + '</b> ' + esc(a[1]) + '</a></li>'; }).join('');
    var piu = (x.ar || []).length > 12 ? '<p class="gn-l">e altri ' + (x.ar.length - 12) + ' articoli</p>' : '';
    return '<div class="gn-more" hidden>' + (resto ? '<p class="gn-r">' + esc(resto) + '</p>' : '') + o +
      '<p class="gn-l">Riassunto AI da ' + r.n + ' fonti' + (r.q ? ' · scritto il ' + esc(r.q) : '') + '</p>' +
      (ar ? '<ol class="gn-ar">' + ar + '</ol>' + piu : '') + '</div>';
  }
  function pezzo(s, i) {
    var x = s.x, quante = i === 0 ? 2 : 1, na = (x.ar || []).length || x.n;
    var dek = frasi(s.r.t).slice(0, quante).join(' ');
    return '<article class="gn-' + (i === 0 ? 'lead' : 'card') + ' c-' + esc(x.c) + '" data-i="' + i + '">' +
      '<a class="gn-img" href="#" role="button" aria-label="Apri: ' + esc(x.t) + '">' + disegno(x) + '</a>' +
      '<div class="gn-txt"><p class="gn-k"><span>' + esc((D.cats || {})[x.c] || '') + '</span> · ' + esc(giorno(x.d)) + ' · ' + na + (na === 1 ? ' articolo' : ' articoli') + '</p>' +
      '<h2><a href="#" role="button">' + esc(x.t) + '</a></h2>' +
      '<p class="gn-d">' + esc(dek) + '</p>' +
      '<button type="button" class="gn-b" aria-expanded="false">Leggi tutto</button>' + dentro(s, quante) + '</div></article>';
  }
  function costruisci() {
    attesa = null; if (!R || !D) return;
    var vecchio = document.getElementById('gn'); if (vecchio) vecchio.parentNode.removeChild(vecchio);
    [].slice.call(document.querySelectorAll('.gn-via')).forEach(function (c) { c.classList.remove('gn-via'); });
    var S = scelte(); if (!S.length) return;
    S.forEach(function (s) { if (s.c) s.c.classList.add('gn-via'); });
    var h = pezzo(S[0], 0), resto = S.slice(1);
    for (var k = 0; k < resto.length; k += 3) h += '<div class="gn-row">' + resto.slice(k, k + 3).map(function (s, q) { return pezzo(s, k + q + 1); }).join('') + '</div>';
    var sec = document.createElement('section'); sec.id = 'gn'; sec.className = 'gn'; sec.innerHTML = h;
    vista.parentNode.insertBefore(sec, vista);
  }
  function dopo() { if (!attesa) attesa = setTimeout(function () { costruisci(); decora(); }, 60); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#gn .gn-b, #gn .gn-img, #gn h2 a'); if (!t) return;
    e.preventDefault();
    var art = t.closest('article'), m = art.querySelector('.gn-more'), b = art.querySelector('.gn-b'), apri = m.hidden;
    m.hidden = !apri; b.setAttribute('aria-expanded', String(apri)); b.textContent = apri ? 'Chiudi' : 'Leggi tutto';
    art.classList.toggle('aperto', apri);
  });
  Promise.all([j('riassunti.json'), j('dati.json'), j('ill/indice.json')]).then(function (v) {
    R = v[0]; D = v[1]; I = v[2] || {}; if (!R || !D) return;
    var svg = [];   // i disegni SVG si leggono come testo e si mettono dentro la pagina
    Object.keys(I).forEach(function (k) { I[k].split('+').forEach(function (f) { if (/\.svg$/.test(f) && f.indexOf('g/') === 0 && svg.indexOf(f) < 0) svg.push(f); }); });
    return Promise.all(svg.map(function (f) { return fetch('ill/' + f).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { S[f] = t; }).catch(function () {}); }));
  }).then(function () {
    if (!R || !D) return;
    D.news.forEach(function (x) { N[x.u] = x; });
    costruisci(); decora();
    var oss = new MutationObserver(dopo);
    oss.observe(home, { attributes: true, attributeFilter: ['hidden'] });
    oss.observe(vista, { attributes: true, attributeFilter: ['hidden'], childList: true });
    oss.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('hashchange', dopo);
  });
})();
