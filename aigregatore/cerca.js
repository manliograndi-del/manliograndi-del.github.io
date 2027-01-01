/* AIgregatore · la ricerca nelle notizie (01/12/2026, Manlio). Finisce nel sito così com'è (cerca.js) e la carica solo cerca.html.

   I dati arrivano da cerca.json (scritto da cerca/cerca.py a ogni giro): tutte le notizie uscite sul sito dall'inizio.
   Ogni notizia: t titolo italiano · c tema · d primo giorno · e ultimo giorno (AAAA-MM-GG) · r riassunto AI ·
   a articoli [testata, titolo originale, link, giorno, accesso L/P/A], dal più recente.
   Si cerca in titolo italiano, titoli originali, testate, riassunto AI e persone importanti che ne hanno scritto (v); a parte i post di quelle persone (post); tutte le parole scritte devono esserci (anche come pezzo di parola:
   «robot» trova anche «robotaxi»), senza badare a maiuscole e accenti. I risultati: una riga per notizia, la più recente in alto, come l'Elenco;
   toccando il titolo si apre sul posto il riassunto AI e la lista degli articoli. La parola cercata resta nell'indirizzo (cerca.html?q=…). */
(function () {
  var box = document.getElementById('q'), out = document.getElementById('trovate'), nota = document.getElementById('cnota');
  if (!box || !out) return;
  var TEMI = { mod: 'Modelli nuovi', app: 'Da provare', age: 'Agenti', rob: 'Robotica', gui: 'Guida autonoma', sic: 'Sicurezza e privacy', ric: 'Ricerca e scienza', soc: 'Società', reg: 'Regole e tribunali', aff: 'Affari e Borsa' };   // come CAT in pagine.py
  var GS = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'], MS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var SUGG = ['Claude', 'ChatGPT', 'Gemini', 'Nvidia', 'robot', 'Europa', 'Italia', 'Waymo'];
  var PAGINA = 30;
  var N = null, POST = [], quante = PAGINA, ultima = '', quantiPost = 10;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function piatto(c) { return c.normalize ? c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’‘`]/g, "'") : c.toLowerCase(); }
  function giornoDi(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function foglietto(s) { var g = giornoDi(s); return '<span class="leaf sm"><b>' + GS[g.getUTCDay()] + '</b><i>' + g.getUTCDate() + '</i></span>'; }
  function corta(s) { var g = giornoDi(s); return g.getUTCDate() + ' ' + MS[g.getUTCMonth()]; }
  function lunga(s) { var g = giornoDi(s); return g.getUTCDate() + ' ' + MESI[g.getUTCMonth()] + ' ' + g.getUTCFullYear(); }

  /* la parola cercata evidenziata: confronto sul testo «piatto» (senza accenti), ma evidenzio il testo vero */
  function evidenzia(testo, parole) {
    testo = String(testo || ''); if (!parole.length) return esc(testo);
    var p = '', mappa = [];
    for (var i = 0; i < testo.length; i++) { var c = piatto(testo[i]); for (var k = 0; k < c.length; k++) { p += c[k]; mappa.push(i); } }
    var segna = new Array(testo.length + 1).join('0').split('');
    parole.forEach(function (w) {
      var da = 0, j;
      while ((j = p.indexOf(w, da)) > -1) { for (var k = j; k < j + w.length; k++) segna[mappa[k]] = '1'; da = j + w.length; }
    });
    var h = '', dentro = false;
    for (var q = 0; q < testo.length; q++) {
      var s = segna[q] === '1';
      if (s && !dentro) { h += '<mark>'; dentro = true; } else if (!s && dentro) { h += '</mark>'; dentro = false; }
      h += esc(testo[q]);
    }
    return h + (dentro ? '</mark>' : '');
  }
  function c_e(testo, parole) { var p = piatto(String(testo || '')); return parole.some(function (w) { return p.indexOf(w) > -1; }); }
  /* un pezzo del riassunto intorno alla parola trovata */
  function pezzo(testo, parole) {
    var p = piatto(testo), j = -1;
    parole.some(function (w) { j = p.indexOf(w); return j > -1; });
    if (j < 0) return '';
    var a = Math.max(0, testo.lastIndexOf(' ', Math.max(0, j - 60))), b = testo.indexOf(' ', Math.min(testo.length, j + 90));
    if (b < 0) b = testo.length;
    return (a > 0 ? '…' : '') + evidenzia(testo.slice(a, b).trim(), parole) + (b < testo.length ? '…' : '');
  }

  function prepara(D) {
    N = D.news;
    N.forEach(function (x) { x.k = piatto([x.t, x.r || '', (x.v || []).join(' · ')].concat(x.a.map(function (r) { return r[0] + ' ' + r[1]; })).join(' \u0001 ')); });
    POST = D.post || []; POST.forEach(function (p) { p.k = piatto(p[0] + ' \u0001 ' + p[1]); });
    var testate = {}; N.forEach(function (x) { x.a.forEach(function (r) { testate[r[0]] = 1; }); });
    if (nota && N.length) nota.innerHTML = 'Cerca nei titoli, nei nomi delle fonti e nei riassunti AI di tutte le <b>' + N.length.toLocaleString('it-IT') +
      '</b> notizie uscite sul sito dal ' + lunga(N[N.length - 1].d) + ' a oggi, da ' + Object.keys(testate).length + ' fonti, e nei post delle ' + (function(){var v={};POST.forEach(function(p){v[p[0]]=1;});return Object.keys(v).length;})() + ' persone dell\'AI che seguiamo.';
  }

  function riga(x, i, parole) {
    var art = x.a, apri = art.length > 1 || !!x.r, primo = art[0];
    var testate = {}; art.forEach(function (r) { testate[r[0]] = 1; }); var nt = Object.keys(testate);
    var dove = '';   // la parola non è nel titolo italiano: dico dove l'ho trovata
    if (parole.length && !parole.every(function (w) { return piatto(x.t).indexOf(w) > -1; })) {
      var tit = art.filter(function (r) { return c_e(r[1], parole); })[0];
      if (tit) dove = '<span class="cdove">' + esc(tit[0]) + ': «' + evidenzia(tit[1], parole) + '»</span>';
      else if (x.r && c_e(x.r, parole)) dove = '<span class="cdove">Riassunto AI: ' + pezzo(x.r, parole) + '</span>';
      else {
        var fo = nt.filter(function (f) { return c_e(f, parole); }), vo = (x.v || []).filter(function (f) { return c_e(f, parole); });
        if (vo.length) dove = '<span class="cdove">Ne ha scritto anche ' + evidenzia(vo.join(', '), parole) + '</span>';
        else if (fo.length) dove = '<span class="cdove">Ne scrive ' + evidenzia(fo.join(' · '), parole) + '</span>';
      }
    }
    var quando = x.d === x.e ? corta(x.d) : corta(x.d) + ' – ' + corta(x.e);
    return '<li class="ar cr" data-i="' + i + '">' + foglietto(x.d) + '<div>' +
      '<a class="ct' + (apri ? ' cx' : '') + '" href="' + esc(primo[2]) + '" target="_blank" rel="noopener"' + (apri ? ' role="button" aria-expanded="false"' : '') + '>' +
      evidenzia(x.t, parole) + (!apri && primo[4] === 'L' ? '\u00a0<span class="gr">gratis</span>' : '') + '</a>' +
      '<span class="src"><b>' + art.length + (art.length === 1 ? ' articolo' : ' articoli') + '</b><i class="dot c-' + x.c + '"></i>' + (TEMI[x.c] || '') + ' · ' + quando +
      ' · ' + esc(nt.length <= 3 ? nt.join(' · ') : nt.slice(0, 2).join(' · ') + ' e altre ' + (nt.length - 2)) + (x.r ? ' · <span class="cra">riassunto AI</span>' : '') + '</span>' +
      dove + '</div></li>';
  }
  function dentro(x, parole) {
    var h = '';
    if (x.r) h += '<div class="crias"><p class="rl"><b>Riassunto AI</b></p><p>' + evidenzia(x.r, parole) + '</p></div>';
    h += '<ol class="arts">' + x.a.map(function (r) {
      return '<li><a href="' + esc(r[2]) + '" target="_blank" rel="noopener"><span class="af">' + esc(r[0]) + (r[4] === 'L' ? ' <span class="gr">gratis</span>' : '') +
        '</span><span class="at">' + evidenzia(r[1] || 'Apri l\'articolo', parole) + '</span><span class="ad">' + corta(r[3]) + '</span></a></li>';
    }).join('') + '</ol>';
    return '<div class="cdentro">' + h + '</div>';
  }

  var trovate = [], postTrovati = [], parole = [];
  function cerca(testo, scorri) {
    testo = (testo || '').trim();
    parole = piatto(testo).split(/[\s,;.:!?"«»()]+/).filter(function (w) { return w.length > 0; });
    parole = parole.filter(function (w, i) { return parole.indexOf(w) === i; });
    try { history.replaceState(history.state, '', testo ? 'cerca.html?q=' + encodeURIComponent(testo) : 'cerca.html'); } catch (e) {}
    if (!N) { out.innerHTML = '<p class="cvuota">Carico le notizie…</p>'; return; }
    if (!parole.length || piatto(testo).length < 2) {
      out.innerHTML = '<div class="csug"><p>Prova con</p>' + SUGG.map(function (s) { return '<button type="button" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>';
      return;
    }
    trovate = N.filter(function (x) { return parole.every(function (w) { return x.k.indexOf(w) > -1; }); });
    postTrovati = POST.filter(function (p) { return parole.every(function (w) { return p.k.indexOf(w) > -1; }); });
    quante = PAGINA; quantiPost = 10; ultima = testo; disegna();
  }
  function disegna() {
    var h = '<header class="cconta"><b>' + trovate.length.toLocaleString('it-IT') + '</b> ' + (trovate.length === 1 ? 'notizia' : 'notizie') + ' con «' + esc(ultima) + '»' +
      (trovate.length > 1 ? '<span>la più recente in alto</span>' : '') + '</header>';
    if (!trovate.length) h += '<p class="cvuota">Nessuna notizia' + (postTrovati.length ? '.' : '. Prova con un\'altra parola, o scrivine una sola.') + '</p>';
    else h += '<ol class="crs">' + trovate.slice(0, quante).map(function (x, i) { return riga(x, i, parole); }).join('') + '</ol>';
    if (trovate.length > quante) h += '<button type="button" class="giu cpiu">Mostra altre ' + Math.min(PAGINA, trovate.length - quante) + ' (di ' + (trovate.length - quante) + ')</button>';
    /* i post delle persone importanti dell'AI che seguiamo (blog, Bluesky, YouTube, podcast): solo nome, titolo, giorno e link */
    if (postTrovati.length) {
      h += '<header class="cconta cpost"><b>' + postTrovati.length.toLocaleString('it-IT') + '</b> ' + (postTrovati.length === 1 ? 'post' : 'post') + ' delle persone che seguiamo</header>';
      h += '<ol class="crs">' + postTrovati.slice(0, quantiPost).map(function (p) {
        return '<li class="ar cr">' + foglietto(p[3]) + '<div><a class="ct" href="' + esc(p[2]) + '" target="_blank" rel="noopener">' + evidenzia(p[1], parole) + '</a>' +
          '<span class="src"><b>' + evidenzia(p[0], parole) + '</b>' + esc(p[4]) + ' · ' + corta(p[3]) + '</span></div></li>';
      }).join('') + '</ol>';
      if (postTrovati.length > quantiPost) h += '<button type="button" class="giu cpiup">Mostra altri ' + Math.min(10, postTrovati.length - quantiPost) + ' (di ' + (postTrovati.length - quantiPost) + ')</button>';
    }
    out.innerHTML = h;
  }

  out.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && b.getAttribute('data-s')) { box.value = b.getAttribute('data-s'); box.dispatchEvent(new Event('input')); return; }   // la sente anche app.js, che mostra gli strumenti
    if (b && b.classList.contains('cpiu')) { quante += PAGINA; disegna(); return; }
    if (b && b.classList.contains('cpiup')) { quantiPost += 10; disegna(); return; }
    var t = e.target.closest('a.cx'); if (!t) return;
    e.preventDefault();
    var li = t.closest('li'), x = trovate[+li.getAttribute('data-i')], aperta = li.classList.toggle('aperta');
    t.setAttribute('aria-expanded', String(aperta));
    var vecchio = li.querySelector('.cdentro'); if (vecchio) vecchio.parentNode.removeChild(vecchio);
    if (aperta) li.lastElementChild.insertAdjacentHTML('beforeend', dentro(x, parole));
  });

  var attesa = null;
  box.addEventListener('input', function () { clearTimeout(attesa); attesa = setTimeout(function () { cerca(box.value); }, 220); });
  box.form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(attesa); cerca(box.value); box.blur(); });

  var chiesto = (/[?&]q=([^&]*)/.exec(location.search) || [])[1];
  if (chiesto) { try { box.value = decodeURIComponent(chiesto.replace(/\+/g, ' ')); } catch (e) {} }
  out.innerHTML = '<p class="cvuota">Carico le notizie…</p>';
  fetch('cerca.json').then(function (r) { return r.json(); }).then(function (D) { prepara(D); cerca(box.value); })
    .catch(function () { out.innerHTML = '<p class="cvuota">Non riesco a caricare l\'archivio delle notizie. Riprova fra poco.</p>'; });
  if (!chiesto && window.matchMedia('(hover:hover) and (pointer:fine)').matches) box.focus();
})();
