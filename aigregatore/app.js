/* AIgregatore · quello che la pagina fa nel browser. Questo file finisce nel sito così com'è (app.js).

   1. il menù in alto: Home · Modelli + · Temi + · Elenco e, a destra, Tutte | Oggi
   2. le notizie con più articoli: il titolo apre sul posto l'elenco degli articoli e degli sviluppi
   3. le pillole «per testata» in fondo: la nuvoletta della testata si allarga
   4. la vista filtrata: le notizie di un modello, di un tema o di un giorno, al posto della prima pagina
   5. le cose che non hanno bisogno dei dati: l'elenco giorno per giorno e il calendario delle pagine del giorno

   I dati arrivano da dati.json (per la pagina di un giorno da giorno-AAAA-MM-GG.json), scritti da pagine.py. Ogni notizia ha:
   p posizione · t titolo · u link · g gratis (1/0) · d giorno di nascita · n quante testate · f le testate · s le loro sigle
   c tema · a modelli · v vicenda · ar articoli [testata, titolo, link, giorno, accesso] · sv sviluppi [titolo, link, giorno, testate, gratis]
   I giorni sono numeri progressivi (come date.toordinal di Python); wd e dn dicono giorno della settimana e del mese.

   Le pagine dei giorni già chiusi restano con l'HTML di quando sono state scritte, ma caricano questo stesso file
   (e lo stesso stile.css): chi cambia una classe o un attributo qui deve pensare anche a loro. */
/* sul telefono (Manlio, scelto il 5/12): un articolo si apre nella stessa scheda, così «indietro» riporta qui e non su un'altra finestra.
   Sul computer resta la scheda nuova. Vale per tutte le pagine (anche cerca.html), perché tutte caricano questo file.
   Stessa prova di riassunti.js: niente mouse = telefono o tablet. */
(function () {
  if (window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null;
    if (!a) return;
    a.removeAttribute('target');
    try {   // al ritorno la pagina riparte da dove si era (lo rimette il tasto indietro più sotto, con q.y)
      var q = history.state; if (q && q.aig) { q.y = window.pageYOffset; history.replaceState(q, '', location.href); }
    } catch (x) {}
  }, true);
})();
(function () {
  function tutti(sel, dove) { return [].slice.call((dove || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var vista = document.getElementById('vista'), casa = document.getElementById('home');
  var filtrabile = !!(vista && casa);   // la prima pagina e le pagine del giorno; l'elenco (tutte.html) no
  var filtri = null;                    // i comandi della vista filtrata (parte 4): ci sono quando sono arrivati i dati

  /* ------------------------------------------------------------ 1. il menù in alto */
  var tasti = tutti('.nastro .apri'), linkHome = document.querySelector('.nastro a[data-s]'), logo = document.querySelector('.nastro .logo');
  var MODO = null;   // 'mod' = la pagina con una nuvoletta per modello, 'tem' = quella dei temi, null = la prima pagina
  function tendina(tasto) { return document.getElementById('r-' + tasto.getAttribute('data-r')); }
  function pillolaAccesa() { return document.querySelector('#r-mod [aria-pressed="true"],#r-tem [aria-pressed="true"]'); }
  function premi(pillola) { if (pillola && filtri) filtri.premi(pillola); }

  function modo(m) {
    MODO = m;
    document.body.classList.toggle('m-mod', m === 'mod'); document.body.classList.toggle('m-tem', m === 'tem');
    tasti.forEach(function (b) {
      var acceso = b.getAttribute('data-r') === m, segno = b.querySelector('i'), riga = tendina(b);
      b.setAttribute('aria-expanded', String(acceso)); b.classList.toggle('qui', acceso);
      if (segno) segno.textContent = acceso ? '−' : '+';
      if (riga) riga.hidden = !acceso;
    });
    if (linkHome && filtrabile) linkHome.classList.toggle('qui', !m);
  }

  /* Tutte | 24 ore e la riga dei giorni seguono il giorno scritto nell'indirizzo (#g=24h, #g=oggi, #g=2026-11-27) */
  function segnaGiorno() {
    var m = /(?:^|[#&])g=([a-z0-9-]+)/.exec(location.hash), g = m ? m[1] : '';
    tutti('.og [data-og]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-og') === '' ? !g : g === b.getAttribute('data-og'))); });
    var riga = document.getElementById('r-gio'); if (riga) riga.hidden = !g || g === '24h';
    tutti('[data-gg]').forEach(function (p) { p.setAttribute('aria-pressed', String(p.getAttribute('data-gg') === g)); });
  }

  /* Modelli + e Temi +: aprono la loro pagina d'insieme e la riga di pillole; un secondo clic richiude */
  tasti.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var m = b.getAttribute('data-r');
      if (!filtrabile) { location.href = 'index.html#' + m; return; }
      var scelta = tendina(b).querySelector('[aria-pressed="true"]');
      if (MODO === m && !scelta) modo(null);
      else {
        if (MODO && MODO !== m) premi(pillolaAccesa());   // si cambia tendina: il filtro dell'altra si spegne
        modo(m);
        if (!vista.hidden && scelta) premi(scelta);       // c'era una pillola accesa: si torna alla pagina d'insieme
      }
      window.scrollTo(0, 0);
    });
  });

  /* Home (la prima voce del menù) e il logo: via il filtro per modello o tema, si torna in cima alla prima pagina */
  function aCasa(e) {
    if (!filtrabile) return;
    e.preventDefault();
    premi(pillolaAccesa()); modo(null); window.scrollTo(0, 0);
  }
  if (linkHome) linkHome.addEventListener('click', aCasa);
  if (logo && filtrabile) logo.addEventListener('click', aCasa);

  /* «Tutte le notizie di … →» in fondo alla nuvoletta di un modello */
  tutti('[data-vai]').forEach(function (l) {
    l.addEventListener('click', function (e) { e.preventDefault(); premi(document.querySelector('#r-mod [data-fv="' + l.getAttribute('data-vai') + '"]')); });
  });
  /* Tutte | Oggi e le pillole dei giorni */
  tutti('.og [data-og]').forEach(function (b) { b.addEventListener('click', function () { if (filtri) filtri.giorno(b.getAttribute('data-og')); }); });
  tutti('[data-gg]').forEach(function (p) { p.addEventListener('click', function (e) { e.preventDefault(); if (filtri) filtri.giorno(p.getAttribute('data-gg')); }); });

  /* all'apertura: #mod e #tem (dall'elenco) aprono la pagina d'insieme; #a=… e #c=… anche la loro tendina */
  var indirizzo = location.hash;
  modo(/(^|[#&])(a=|mod$)/.test(indirizzo) ? 'mod' : /(^|[#&])(c=|tem$)/.test(indirizzo) ? 'tem' : null);
  if (/^#(mod|tem)$/.test(indirizzo)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  segnaGiorno(); window.addEventListener('hashchange', segnaGiorno);

  /* La voce del menù «si accende» (classe on) quando la sua sezione passa a metà schermo. Con il menù di oggi c'è solo Home,
     e lo stile tiene Home verde finché la prima pagina non si è vista (classe qui senza on): succede quando si arriva con un filtro. */
  (function () {
    var voci = tutti('.nastro a[data-s]'); if (!voci.length || !('IntersectionObserver' in window)) return;
    var occhio = new IntersectionObserver(function (viste) {
      viste.forEach(function (v) { if (v.isIntersecting) voci.forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-s') === v.target.id); }); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    voci.forEach(function (a) { var sezione = document.getElementById(a.getAttribute('data-s')); if (sezione) occhio.observe(sezione); });
  })();

  /* ------------------------------------------------------------ con i dati: parti 2, 3 e 4 */
  function avvia(D) {
    var N = D.news, TEMI = D.cats, GIORNO = D.wd, DEL_MESE = D.dn || {}, OGGI = D.today, DI_UN_GIORNO = !!D.giorno, CHIUSO = !!D.chiuso;
    var PERIODO = DI_UN_GIORNO ? 'quel giorno' : 'nella settimana';
    var perPosizione = {}; N.forEach(function (x) { perPosizione[x.p] = x; });

    /* i mattoncini di una notizia */
    function foglietto(d, piccolo) { return '<span class="leaf' + (piccolo ? ' sm' : '') + '"><b>' + GIORNO[d] + '</b><i>' + (DEL_MESE[d] || d) + '</i></span>'; }
    function quando(d) {
      var k = OGGI - d;
      if (CHIUSO) return k === 0 ? 'quel giorno' : k === 1 ? 'il giorno prima' : k + ' giorni prima';
      return k === 0 ? 'oggi' : k === 1 ? 'ieri' : k + ' giorni fa';
    }
    function settimana(d) { var s = '<span class="week" aria-hidden="true">'; for (var k = OGGI - 6; k <= OGGI; k++) s += '<i' + (k === d ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
    function fonti(f, n) { return f.length <= n + 1 ? f.join(' · ') : f.slice(0, n).join(' · ') + ' e altre ' + (f.length - n); }
    function titolo(x) { return '<a href="' + esc(x.u) + '" data-p="' + x.p + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>' + (x.g ? '<span class="gr">gratis</span>' : ''); }
    function giornoCorto(d) { return GIORNO[d] + ' ' + (DEL_MESE[d] || d); }

    /* ---------------------------------------------------------- 2. una notizia con più articoli si apre sul posto */
    function quanti(x) {
      var sv = (x.sv || []).length;
      return (x.ar.length ? x.ar.length + ' articoli di ' + x.n + ' testate' : '') + (sv ? (x.ar.length ? ' e ' : '') + sv + (sv === 1 ? ' sviluppo' : ' sviluppi') : '');
    }
    function sviluppi(x) {
      if (!x.sv || !x.sv.length) return '';
      return '<div class="svil"><p class="svl">Sviluppi</p><ol>' + x.sv.map(function (r) {
        return '<li><a href="' + esc(r[1]) + '" target="_blank" rel="noopener"><span class="at">' + esc(r[0]) + '</span><span class="ad">' + giornoCorto(r[2]) +
          (r[3] > 1 ? ' · ' + r[3] + ' testate' : '') + (r[4] ? ' <span class="gr">gratis</span>' : '') + '</span></a></li>';
      }).join('') + '</ol></div>';
    }
    function articoli(x) {
      return sviluppi(x) + '<ol class="arts">' + x.ar.map(function (r) {
        // la fonte originale va per prima, sottolineata, col bollino; l'esclusiva dice chi l'ha data (Manlio, 1/12)
        var o = r[5] === 'O' ? ' class="orig"' : r[5] === 'E' ? ' class="escl"' : '';
        var bol = r[5] === 'O' ? '<span class="bo">📌 fonte originale</span>' : r[5] === 'E' ? '<span class="bo">esclusiva di ' + esc(r[0]) + '</span>' : '';
        return '<li' + o + '><a href="' + esc(r[2]) + '" target="_blank" rel="noopener"><span class="af">' + bol + esc(r[0]) + (r[4] === 'L' ? ' <span class="gr">gratis</span>' : '') +
          '</span><span class="at">' + esc(r[1]) + '</span><span class="ad">' + giornoCorto(r[3]) + '</span></a></li>';
      }).join('') + '</ol>';
    }
    /* i titoli che si possono aprire diventano tasti; nelle nuvolette grandi compare anche il tasto «Apri i … articoli» */
    function prepara(dove) {
      // il bollino «gratis» non va a capo da solo: entra nel titolo, legato all'ultima parola (Manlio, 29/11)
      tutti('.gr', dove).forEach(function (g) {
        var a = g.previousElementSibling; if (!a || a.tagName !== 'A' || !a.lastChild || a.lastChild.nodeType !== 3) return;
        var t = a.lastChild.nodeValue, k = t.replace(/\s+$/, '').search(/\S+$/); if (k < 0) return;
        var nw = document.createElement('span'); nw.className = 'nw'; nw.textContent = t.slice(k).replace(/\s+$/, '');
        a.lastChild.nodeValue = t.slice(0, k); nw.appendChild(g); a.appendChild(nw);
      });
      tutti('a[data-p]', dove).forEach(function (l) {
        var x = perPosizione[l.getAttribute('data-p')]; if (!x || !(x.ar.length || x.sv) || l.classList.contains('multi')) return;
        l.classList.add('multi'); l.setAttribute('role', 'button'); l.setAttribute('aria-expanded', 'false');
        var nuvola = l.closest('.card,.mcard');
        if (nuvola && !nuvola.querySelector('.more')) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'more'; b.setAttribute('data-p', x.p);
          b.textContent = 'Apri i ' + quanti(x); (nuvola.querySelector('.src') || l.parentNode).insertAdjacentElement('afterend', b);
        }
      });
    }
    function apriChiudi(p, da) {
      var x = perPosizione[p]; if (!x || !(x.ar.length || x.sv)) return false;
      var nuvola = da.closest('.card,.mcard'), posto = nuvola || da.closest('li') || da.parentNode;
      var aperta = posto.classList.toggle('open');
      tutti('.arts,.svil', posto).forEach(function (o) { o.parentNode.removeChild(o); });
      if (aperta) {
        // nelle nuvolette con il riassunto AI la lista degli articoli va dopo il riassunto (Manlio, 29/11)
        var dopo = nuvola ? (nuvola.querySelector('.rias') || nuvola.querySelector('.more') || nuvola.lastElementChild) : (posto.querySelector('div') || posto);
        dopo.insertAdjacentHTML(nuvola ? 'afterend' : 'beforeend', articoli(x));
      }
      var tasto = posto.querySelector('.more'); if (tasto) tasto.textContent = aperta ? '× chiudi' : 'Apri i ' + quanti(x);
      tutti('a.multi', posto).forEach(function (l) { l.setAttribute('aria-expanded', String(aperta)); });
      if (aperta) setTimeout(function () {
        var r = posto.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.6) window.scrollTo(0, r.top + window.pageYOffset - 90);
      }, 60);
      return true;
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('a.multi,button.more') : null; if (!t) return;
      if (apriChiudi(t.getAttribute('data-p'), t)) e.preventDefault();
    });

    /* il «× chiudi» che galleggia (Manlio, 29/11): quando una notizia aperta è lunga e il suo tasto è uscito dallo schermo,
       in basso compare un «× chiudi» che resta sempre visibile; chiude la notizia e riporta in cima a lei */
    var galla = document.createElement('button'); galla.type = 'button'; galla.className = 'galla'; galla.textContent = '× chiudi'; galla.hidden = true;
    document.body.appendChild(galla);
    var sotto = null, inAttesa = false;
    function guardaGalla() {
      inAttesa = false; sotto = null;
      var alto = 70, basso = window.innerHeight;
      tutti('.card.open,.mcard.open,li.open').forEach(function (o) {
        if (sotto) return;
        var r = o.getBoundingClientRect(); if (r.bottom < alto + 40 || r.top > basso - 40) return;   // la notizia aperta non si vede
        var t = o.querySelector('.more') || o.querySelector('a.multi'); if (!t) return;
        var q = t.getBoundingClientRect(); if (q.bottom > alto && q.top < basso) return;              // il suo tasto si vede già
        sotto = o;
      });
      galla.hidden = !sotto;
    }
    function presto() { if (!inAttesa) { inAttesa = true; requestAnimationFrame(guardaGalla); } }
    window.addEventListener('scroll', presto, { passive: true }); window.addEventListener('resize', presto);
    document.addEventListener('click', function () { setTimeout(presto, 80); });
    galla.addEventListener('click', function (e) {
      e.stopPropagation(); if (!sotto) return;
      var o = sotto, t = o.querySelector('.more') || o.querySelector('a.multi');
      apriChiudi(t.getAttribute('data-p'), t); o.classList.remove('rs');
      var r = o.getBoundingClientRect(); window.scrollTo(0, r.top + window.pageYOffset - 90); presto();
    });
    prepara(document);

    /* il tasto indietro (Manlio, 29/11): ogni passo fatto dentro la pagina (Modelli +, Temi +, un modello o un tema, Tutte | Oggi,
       una notizia aperta, una testata) diventa un passo della cronologia; «indietro» del telefono o del browser lo disfa invece di uscire */
    var dentro = false, y0 = 0;
    function aperte() {
      return tutti('.card.open,.mcard.open,li.open').map(function (o) { var t = o.querySelector('a.multi') || o.querySelector('[data-p]'); return t ? t.getAttribute('data-p') : ''; }).filter(Boolean).join(',');
    }
    function adesso() {
      var tp = document.querySelector('[data-fk="f"][aria-pressed="true"]');
      return { aig: 1, m: MODO || '', f: location.hash, a: aperte(), t: tp ? tp.getAttribute('data-fv') : '', u: location.href, y: window.pageYOffset };
    }
    function uguale(s, q) { return !!q && q.aig && s.m === q.m && s.f === q.f && s.a === q.a && s.t === q.t; }
    function ricorda() {
      if (dentro) return;
      var s = adesso(), q = history.state;
      if (uguale(s, q)) return;
      try {
        if (q && q.aig) { q.y = y0; history.replaceState(q, '', q.u); history.pushState(s, '', s.u); }
        else history.replaceState(s, '', s.u);   // un passo che il browser ha già messo in cronologia da solo (un link #…)
      } catch (e) {}
    }
    function rimetti(s) {
      dentro = true;
      if (filtri) filtri.applica(s.f);
      modo(s.m || null);
      if (s.t) { var tp = document.querySelector('[data-fk="f"][data-fv="' + s.t + '"]'); if (tp && tp.getAttribute('aria-pressed') !== 'true') apriTestata(s.t, tp.getAttribute('data-fl')); }
      else chiudiTestata();
      tutti('.card.open,.mcard.open,li.open').forEach(function (o) { var t = o.querySelector('a.multi') || o.querySelector('[data-p]'); if (t) apriChiudi(t.getAttribute('data-p'), t); o.classList.remove('rs'); });
      (s.a ? s.a.split(',') : []).forEach(function (p) {
        var dove = (vista && !vista.hidden) ? vista : document, t = dove.querySelector('a.multi[data-p="' + p + '"]'); if (!t) return;
        var o = t.closest('.card,.mcard,li'); if (o && o.classList.contains('open')) return;
        apriChiudi(p, t); if (o) o.classList.add('rs');
      });
      setTimeout(function () { window.scrollTo(0, s.y || 0); dentro = false; presto(); }, 90);
    }
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    document.addEventListener('click', function () { y0 = window.pageYOffset; }, true);
    document.addEventListener('click', function () { setTimeout(ricorda, 0); });
    window.addEventListener('popstate', function (e) {
      var s = e.state && e.state.aig ? e.state : { aig: 1, m: '', f: location.hash, a: '', t: '', y: 0 };
      rimetti(s);
    });
    setTimeout(function () {   // all'apertura: se la pagina torna con un passo già in cronologia (ricaricata), lo rimette; se no segna dove si è
      var q = history.state; if (q && q.aig && q.u === location.href) rimetti(q); else ricorda();
    }, 0);

    /* ---------------------------------------------------------- 3. «per testata»: la nuvoletta nera si allarga
       con i numeri della testata, le notizie che ha dato insieme ad altre e il link al suo sito */
    var nera = document.querySelector('.mg.dark'), testate = tutti('[data-fk="f"]');
    function chiudiTestata() {
      if (!nera) return; var o = nera.querySelector('.fpanel'); if (o) o.parentNode.removeChild(o);
      nera.classList.remove('grown'); testate.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
    }
    function apriTestata(sigla, nome) {
      chiudiTestata();
      var sue = N.filter(function (x) { return x.s.indexOf(sigla) > -1; });
      var insieme = sue.filter(function (x) { return x.n >= 2; }).sort(function (p, q) { return q.n - p.n || q.d - p.d || p.p - q.p; });
      var sole = sue.filter(function (x) { return x.n < 2; }).sort(function (p, q) { return q.d - p.d || p.p - q.p; });
      var mostra = insieme.slice(0, 8); if (mostra.length < 3) mostra = mostra.concat(sole.slice(0, 3 - mostra.length));
      var sito = '';   // l'indirizzo del sito della testata, preso da un suo articolo
      sue.some(function (x) {
        var u = ''; if (x.ar.length) { x.ar.some(function (r) { if (r[0] === nome) { u = r[2]; return true; } return false; }); } else if (x.f[0] === nome) u = x.u;
        if (u) { try { sito = new URL(u).origin; } catch (e) {} } return !!sito;
      });
      var h = '<div class="fpanel"><div class="fhead"><h3>' + esc(nome) + '</h3><button type="button" class="fclose">× chiudi</button></div>' +
        '<div class="fnums"><span><b>' + sue.length + '</b>' + (sue.length === 1 ? 'notizia' : 'notizie') + ' ' + PERIODO + '</span><span><b>' + insieme.length + '</b>date anche da altre testate</span><span><b>' + sole.length + '</b>date solo da lei</span></div>' +
        '<ol class="rows">' + mostra.map(function (x) {
          return '<li>' + foglietto(x.d, true) + '<div>' + titolo(x) + '<span class="src">' + (x.n > 1 ? '<b>' + x.n + ' testate</b> · ' : '') + TEMI[x.c] + '</span></div></li>';
        }).join('') + '</ol>' +
        (sito ? '<a class="all fgo" href="' + esc(sito) + '" target="_blank" rel="noopener">Vai al sito di ' + esc(nome) + ' <i>→</i></a>' : '') + '</div>';
      nera.insertAdjacentHTML('beforeend', h); nera.classList.add('grown'); prepara(nera);
      testate.forEach(function (p) { p.setAttribute('aria-pressed', String(p.getAttribute('data-fv') === sigla)); });
      nera.querySelector('.fclose').addEventListener('click', chiudiTestata);
      var pannello = nera.querySelector('.fpanel');
      setTimeout(function () { var r = pannello.getBoundingClientRect(); if (r.top > window.innerHeight * 0.5 || r.top < 0) window.scrollTo(0, r.top + window.pageYOffset - 110); }, 60);
    }
    testate.forEach(function (p) {
      p.addEventListener('click', function (e) {
        e.preventDefault();
        if (p.getAttribute('aria-pressed') === 'true') chiudiTestata(); else apriTestata(p.getAttribute('data-fv'), p.getAttribute('data-fl'));
      });
    });

    /* ---------------------------------------------------------- 4. la vista filtrata
       F = il modello o il tema scelto: ['a', sigla] o ['c', tema]; G = il giorno scelto (numero), oppure 'h' = le ultime 24 ore
       (Manlio 5/12: prima dell'ora dell'aggiornamento, D.ora, contando gli articoli usciti in quelle 24 ore), solo sulla prima pagina.
       I due filtri si sommano. Con un giorno scelto restano le notizie con almeno un articolo uscito quel giorno,
       contate con le sole testate di quel giorno. In cima le più raccontate, grandi; poi le medie; poi le righe. */
    if (!filtrabile) return;
    var pillole = tutti('[data-fk="a"],[data-fk="c"]');
    /* sottomenù dei prodotti (Manlio 11/12): PRODOTTI in prodotti.js; filtro ['p', chiave] = notizie del marchio che parlano di quel prodotto */
    var PR = window.PRODOTTI || {};
    function prodotto(k) {
      var m = String(k).split('-')[0], L = PR[m] || []; if (L.length && k === m + '-generali') return [k, 'Generali', /$^/, '', ''];
      for (var i = 0; i < L.length; i++) if (L[i][0] === k) return L[i]; return null;
    }
    function testoDi(x) { if (!x._tx) x._tx = x.t + ' ' + x.ar.map(function (r) { return r[1]; }).join(' '); return x._tx; }
    function generale(x, m) { return (PR[m] || []).every(function (p) { return !p[2].test(testoDi(x)); }); }   // del marchio ma di nessun prodotto
    function delProdotto(x, k) {
      var m = k.split('-')[0]; if (x.a.indexOf(m) < 0) return false;
      if (k === m + '-generali') return generale(x, m);
      var p = prodotto(k); return !!p && p[2].test(testoDi(x));
    }
    function sottomenu(tipo, chiave) {   // la fila delle sottovoci: solo i prodotti con notizie (nel giorno scelto), col numero
      var v = document.getElementById('sotto'); if (v) v.parentNode.removeChild(v);
      var marca = tipo === 'a' ? chiave : tipo === 'p' ? String(chiave).split('-')[0] : '', L = PR[marca];
      var pill = marca && document.querySelector('#r-mod [data-fk="a"][data-fv="' + marca + '"]'); if (!L || !pill) return;
      var base = delGiorno().filter(function (x) { return x.a.indexOf(marca) > -1; });
      var conti = L.map(function (p) { return [p, base.filter(function (x) { return delProdotto(x, p[0]); }).length]; })
        .filter(function (c) { return c[1] > 0 || (tipo === 'p' && c[0][0] === chiave); }).sort(function (p, q) { return q[1] - p[1]; });
      if (!conti.length) return;
      var scelto = tipo === 'p' ? prodotto(chiave) : null;
      // i link ufficiali subito dopo la sottovoce scelta (Manlio 11/12): con «Tutto» Usa/Blog/Release del marchio (ufficiali.js), con un prodotto la sua pagina e le sue novità
      function li(u, t) { return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + ' <span aria-hidden="true">↗</span></a>' : ''; }
      var U = (window.UFFICIALI || {})[marca], link = '';
      if (tipo === 'a' && U) link = li(U[1], 'Usa') + li(U[2], 'Blog') + li(U[3], 'Release');
      if (scelto) link = li(scelto[3], 'Pagina') + li(scelto[4], 'Novità');
      link = link ? '<span class="pl">' + link + '</span>' : '';
      var h = '<div id="sotto" class="sotto"><a class="sp tutto" href="#vista" role="button" data-pr="' + marca + '-tutto" aria-pressed="' + (tipo === 'a') + '">Tutto ' + esc(pill.textContent) + ' <b>' + base.length + '</b></a>' + (tipo === 'a' ? link : '') + conti.map(function (c) {
        var su = !!scelto && scelto[0] === c[0][0];
        return '<a class="sp" href="#vista" role="button" data-pr="' + c[0][0] + '" aria-pressed="' + su + '">' + esc(c[0][1]) + ' <b>' + c[1] + '</b></a>' + (su ? link : '');
      }).join('') + '</div>';
      pill.parentNode.parentNode.insertAdjacentHTML('beforeend', h);
    }
    document.addEventListener('click', function (e) {
      var p = e.target.closest && e.target.closest('[data-pr]'); if (!p) return; e.preventDefault();
      var k = p.getAttribute('data-pr'), m = k.split('-')[0];
      if (/-tutto$/.test(k) || p.getAttribute('aria-pressed') === 'true') mostra('a', m); else mostra('p', k);
    });
    var F = null, G = null;
    var LARGHEZZE = { 1: ['s8'], 2: ['s7', 's5'], 3: ['s5', 's3', 's4'], 4: ['s7', 's5', 's5', 's7'], 5: ['s5', 's3', 's4', 's6', 's6'] };
    var FORME = ['', 'blob', 'ticket', 'tail', 'blob2'], ROTAZIONI = [-1.4, 2, 1.1, -1.2, 1.5], DISCESE = [0, 36, 8, 0, 28];
    function dataScritta(g) { return new Date((g - 719163) * 864e5).toISOString().slice(0, 10); }   // numero del giorno -> AAAA-MM-GG
    function nomeGiorno(g) { return g === 'h' ? 'ultime 24 ore' : g === OGGI ? 'oggi' : g === OGGI - 1 ? 'ieri' : GIORNO[g] + ' ' + DEL_MESE[g]; }
    function oreFa(m) { var k = Math.round((Math.max(D.ora || 0, Date.now() / 6e4) - m) / 60); return k < 1 ? 'da poco' : k === 1 ? '1 ora fa' : k + ' ore fa'; }
    var DA = (D.ora || 0) - 1440;   // le ultime 24 ore: i minuti da cui partono
    function nelG(r) { return G === 'h' ? (r[6] || 0) >= DA : r[3] === G; }   // un articolo (riga di x.ar) cade nel giorno scelto?

    function grande(x, i, quante) {
      // nel tondo nero gli articoli, non le testate (Manlio, 29/11); con un giorno scelto, solo quelli di quel giorno
      var na = Math.max(1, G === null ? x.ar.length : x.ar.filter(nelG).length);
      var larga = LARGHEZZE[quante][i], misura = (larga === 's8' || larga === 's7') ? 'xl' : (larga === 's3' ? 'm' : 'l');
      return '<article class="card c-' + x.c + ' ' + larga + ' ' + FORME[i % 5] + ' ' + misura + '" style="--r:' + ROTAZIONI[i % 5] + 'deg;--y:' + DISCESE[i % 5] + 'px">' +
        '<span class="n" style="--d:' + (58 + Math.min(na, 12) * 6) + 'px"><b>' + na + '</b><i>' + (na === 1 ? 'articolo' : 'articoli') + '</i></span>' +
        '<div class="when">' + foglietto(x.d) + '<span class="whentxt">' + (G === 'h' && x.h ? 'ultimo articolo<br><strong>' + oreFa(x.h) : 'uscita<br><strong>' + quando(x.d)) + '</strong></span>' + settimana(x.d) + '</div>' +
        '<p class="cat">' + TEMI[x.c] + '</p>' +
        '<h3>' + titolo(x) + '</h3><p class="src">' + esc(fonti(x.f, 3)) + '</p>' +
        '<svg class="ill" viewBox="0 0 96 96" aria-hidden="true"><use href="#i-' + x.c + '"/></svg></article>';
    }
    function media(x, i) {
      return '<article class="mcard c-' + x.c + '" style="--r:' + [-.7, .6, -.4, .8][i % 4] + 'deg"><div class="mh">' + foglietto(x.d, true) + '<span class="cat">' + TEMI[x.c] + '</span><b class="mn">' + x.n + ' testate</b></div>' +
        '<h3>' + titolo(x) + '</h3><p class="src">' + esc(fonti(x.f, 3)) + '</p></article>';
    }
    function riga(x) { return '<li class="ar vr">' + foglietto(x.d, true) + '<div>' + titolo(x) + '<span class="src"><i class="dot c-' + x.c + '"></i>' + TEMI[x.c] + ' · ' + esc(x.f[0]) + '</span></div></li>'; }

    function testateDelGiorno(x) {
      if (!x.ar.length) return (G === 'h' ? (x.h || 0) >= DA : x.d === G) ? x.n : 0;
      var viste = {}, k = 0; x.ar.forEach(function (r) { if (nelG(r) && !viste[r[0]]) { viste[r[0]] = 1; k++; } }); return k;
    }
    function delGiorno() {
      if (G === null) return N;
      var o = []; N.forEach(function (x) { var k = testateDelGiorno(x); if (k) { var y = {}; for (var q in x) y[q] = x[q]; y.n = k; o.push(y); } }); return o;
    }
    function scegliNotizie(tipo, chiave) {
      var L = delGiorno().filter(function (x) { return !tipo ? true : tipo === 'c' ? x.c === chiave : tipo === 'p' ? delProdotto(x, chiave) : x.a.indexOf(chiave) > -1; });
      L.sort(function (p, q) { return q.n - p.n || q.d - p.d || p.p - q.p; });
      var perVicenda = {};   // fra le grandi al massimo 2 della stessa vicenda
      var grandi = L.filter(function (x) { if (x.n < 3) return false; if (x.v) { perVicenda[x.v] = (perVicenda[x.v] || 0) + 1; if (perVicenda[x.v] > 2) return false; } return true; }).slice(0, 5);
      if (!grandi.length) grandi = L.slice(0, L.length >= 8 ? 2 : 1);
      var resto = L.filter(function (x) { return grandi.indexOf(x) < 0; });
      return { tutte: L, grandi: grandi, medie: resto.filter(function (x) { return x.n >= 2; }), righe: resto.filter(function (x) { return x.n < 2; }).sort(function (p, q) { return q.d - p.d || p.p - q.p; }) };
    }

    function mostra(tipo, chiave, scorri) {
      F = tipo ? [tipo, chiave] : null;
      var S = scegliNotizie(tipo, chiave), k = S.grandi.length, h = '';
      if (!S.tutte.length) h += '<p class="vvuota">Nessuna notizia ' + (G === null ? '' : G === 'h' ? 'nelle ultime 24 ore ' : nomeGiorno(G) === 'oggi' || nomeGiorno(G) === 'ieri' ? nomeGiorno(G) + ' ' : 'quel giorno ') + 'per questa scelta.</p>';
      h += '<div class="g12 mosaic vtop">' + S.grandi.map(function (x, i) { return grande(x, i, k); }).join('') +
        (k === 1 ? '<div class="vstat" style="--r:5deg"><b>' + S.tutte.length + '</b><span>' + (S.tutte.length === 1 ? 'notizia' : 'notizie') + '<br>' + (G === null ? PERIODO : nomeGiorno(G)) + '</span></div>' : '') + '</div>';
      if (S.medie.length) h += '<div class="vmid">' + S.medie.map(media).join('') + '</div>';
      if (S.righe.length) h += '<ol class="vrest">' + S.righe.map(riga).join('') + '</ol>';
      vista.innerHTML = h; vista.hidden = false; casa.hidden = true; prepara(vista);
      var tp = tipo === 'p' ? 'a' : tipo, ch = tipo === 'p' ? String(chiave).split('-')[0] : chiave;
      pillole.forEach(function (p) { p.setAttribute('aria-pressed', String(!!tp && p.getAttribute('data-fk') === tp && p.getAttribute('data-fv') === ch)); });
      sottomenu(tipo, chiave);
      var pezzi = []; if (G !== null) pezzi.push('g=' + (G === 'h' ? '24h' : G === OGGI ? 'oggi' : dataScritta(G))); if (F) pezzi.push(tipo + '=' + chiave);
      try { history.replaceState(history.state, '', '#' + pezzi.join('&')); } catch (e) {}
      if (scorri !== false) { var br = document.querySelector('.barra'); window.scrollTo(0, Math.max(0, vista.getBoundingClientRect().top + window.pageYOffset - (br ? br.getBoundingClientRect().bottom : 134) - 24)); }
      segnaGiorno();
    }
    function tornaATutto(scorri) {
      G = null; F = null;
      vista.hidden = true; vista.innerHTML = ''; casa.hidden = false;
      pillole.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
      sottomenu('', '');
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
      if (scorri) window.scrollTo(0, 0);
      segnaGiorno();
    }
    function ridisegna(scorri) { if (G === null && !F) tornaATutto(scorri); else mostra(F ? F[0] : '', F ? F[1] : '', scorri); }
    function premiPillola(p) {   // una pillola di modello o di tema accende il suo filtro; se era già accesa lo spegne
      if (p.getAttribute('aria-pressed') === 'true' && F && F[0] === 'p') { mostra('a', p.getAttribute('data-fv')); return; }   // col prodotto acceso, la pillola del marchio torna a tutto il marchio
      if (p.getAttribute('aria-pressed') === 'true') { F = null; ridisegna(true); }
      else mostra(p.getAttribute('data-fk'), p.getAttribute('data-fv'));
    }
    function giornoDaTesto(v) {   // '' = tutti, 'oggi', oppure AAAA-MM-GG (solo gli ultimi 7 giorni); undefined se non è una data
      if (!v) return null; if (v === '24h') return 'h'; if (v === 'oggi') return OGGI;
      var t = Date.parse(v + 'T00:00:00Z'); if (isNaN(t)) return undefined;
      var g = Math.round(t / 864e5) + 719163; return (g > OGGI || g < OGGI - 6) ? null : g;
    }

    pillole.forEach(function (p) { p.addEventListener('click', function (e) { e.preventDefault(); premiPillola(p); }); });
    /* le voci del menù che portano a una sezione della prima pagina (Home): se c'è una vista filtrata, prima si toglie */
    tutti('.nastro a[data-s]').forEach(function (l) { l.addEventListener('click', function () { if (casa.hidden) tornaATutto(false); }); });
    filtri = {
      premi: premiPillola,
      giorno: function (v) { if (DI_UN_GIORNO) return; var g = giornoDaTesto(v); if (g === undefined) return; G = g; ridisegna(true); },
      applica: function (h) {   // rimette giorno e filtro scritti in un indirizzo (#g=oggi&a=openai): serve al tasto indietro
        var g = null, f = null;
        (h || '').slice(1).split('&').forEach(function (s) { var m = /^([gacp])=([a-z0-9-]+)$/.exec(s); if (!m) return; if (m[1] === 'g') g = m[2]; else f = [m[1], m[2]]; });
        if (!DI_UN_GIORNO) { var g1 = g ? giornoDaTesto(g) : null; G = g1 === undefined ? null : g1; }
        F = f && (f[0] === 'p' ? prodotto(f[1]) : document.querySelector('[data-fk="' + f[0] + '"][data-fv="' + f[1] + '"]')) ? f : null;
        ridisegna(false);
      }
    };

    /* all'apertura: l'indirizzo può già chiedere un giorno (#g=oggi), un modello (#a=openai) o un tema (#c=mod) */
    var chiesto = null, giornoChiesto = null;
    (location.hash || '').slice(1).split('&').forEach(function (s) { var m = /^([gacp])=([a-z0-9-]+)$/.exec(s); if (!m) return; if (m[1] === 'g') giornoChiesto = m[2]; else chiesto = m; });
    if (giornoChiesto && !DI_UN_GIORNO) { var g0 = giornoDaTesto(giornoChiesto); if (g0 !== undefined) G = g0; }
    var pillola = chiesto && document.querySelector('[data-fk="' + chiesto[1] + '"][data-fv="' + chiesto[2] + '"]');
    if (chiesto && chiesto[1] === 'p' && prodotto(chiesto[2])) mostra('p', chiesto[2]); else if (pillola) mostra(chiesto[1], chiesto[2]); else if (G !== null) ridisegna(true);
  }
  if (window.fetch) fetch(document.body.getAttribute('data-dati') || 'dati.json').then(function (r) { return r.json(); }).then(avvia).catch(function () {});

  /* ------------------------------------------------------------ 5. senza dati */
  /* l'elenco giorno per giorno: al massimo 10 notizie per giorno, poi un tasto per vederle tutte */
  tutti('.days .day').forEach(function (giorno) {
    var voci = tutti('ol>li', giorno), n = voci.length; if (n <= 10) return;
    voci.slice(10).forEach(function (x) { x.hidden = true; });
    var tasto = document.createElement('button'); tasto.type = 'button'; tasto.className = 'giu'; tasto.textContent = 'Mostra tutte le ' + n + ' notizie';
    tasto.addEventListener('click', function () {
      var chiuso = voci[10].hidden; voci.slice(10).forEach(function (x) { x.hidden = !chiuso; });
      tasto.textContent = chiuso ? 'Mostra solo le prime 10' : 'Mostra tutte le ' + n + ' notizie';
      if (!chiuso) giorno.scrollIntoView({ block: 'start' });
    });
    giorno.appendChild(tasto);
  });

  /* le pagine del giorno: il calendario porta al giorno scelto; la freccia «dopo» si accende quando il giorno dopo esiste (giorni.json) */
  (function () {
    var cal = document.getElementById('scegli-giorno'); if (!cal) return;
    cal.addEventListener('change', function () { if (/^\d{4}-\d\d-\d\d$/.test(cal.value) && cal.value !== document.body.getAttribute('data-giorno')) location.href = 'giorno-' + cal.value + '.html'; });
    if (window.fetch) fetch('giorni.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (J) {
      if (!J || !J.giorni || !J.giorni.length) return; cal.min = J.giorni[0]; cal.max = J.giorni[J.giorni.length - 1];
      var spenta = document.getElementById('g-dopo');
      if (spenta && J.giorni.indexOf(spenta.getAttribute('data-href').slice(7, 17)) > -1) {
        var a = document.createElement('a'); a.className = 'gfr'; a.href = spenta.getAttribute('data-href'); a.textContent = spenta.getAttribute('data-l'); a.title = 'Il giorno dopo';
        spenta.parentNode.replaceChild(a, spenta);
      }
    }).catch(function () {});
  })();
})();
