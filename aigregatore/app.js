/* AIgregatore · tutto quello che il sito fa nel browser, in un file solo (pulizia del 12/12/2026).
   Questo file finisce nel sito così com'è (app.js) e lo caricano tutte le pagine. In più ci sono solo cerca.js (la ricerca,
   solo su cerca.html) e voti.js (i voti di Manlio, solo sul suo browser).

   0. gli attrezzi comuni
   1. sul telefono un articolo si apre nella stessa scheda
   2. il menù in alto: Home · Da provare + · Temi + · Elenco e, a destra, Tutte | 24 ore
   3. la cima a rivista della prima pagina: i disegni, come segue la vista, come si apre una notizia
   4. i riassunti AI nelle nuvolette e nelle righe
   5. quello che ha bisogno dei dati: a. una notizia si apre sul posto (e il tasto indietro) · b. «per testata» · c. la vista filtrata
      (le notizie di un tema, delle ultime 24 ore o di un giorno, al posto della prima pagina)
   6. solo sulla prima pagina: la barra delle classifiche e la striscia Ultim'ora
   7. l'elenco giorno per giorno e il calendario delle pagine del giorno
   8. gli strumenti e le guide: i filtri del catalogo, le schede trovate in cerca.html, il tasto «Copia»; i modelli: i prodotti, «24H», una notizia si apre sul posto
   9. all'apertura: che cosa parte, e in che ordine

   Come le parti si parlano: chi cambia la vista (parti 2 e 5c) chiama vistaCambiata(), e la cima si rimette a posto PRIMA che la pagina
   si sposti; chi scrive notizie nuove nella pagina chiama prepara(), che in fondo chiama riassumi(). Non ci sono «osservatori» della
   pagina né attese a tempo per tenere insieme le parti: ogni cosa succede quando chi la provoca la chiama.

   I dati arrivano da dati.json (per la pagina di un giorno da giorno-AAAA-MM-GG.json), scritti da pagine.py. Ogni notizia ha:
   p posizione · t titolo · u link · g gratis (1/0) · d giorno di nascita · n quante testate · f le testate · s le loro sigle
   c tema · v vicenda · ar articoli [testata, titolo, link, giorno, accesso] · sv sviluppi [titolo, link, giorno, testate, gratis]
   I giorni sono numeri progressivi (come date.toordinal di Python); wd e dn dicono giorno della settimana e del mese.

   Le pagine dei giorni già chiusi restano con l'HTML di quando sono state scritte, ma caricano questo stesso file
   (e lo stesso stile.css): chi cambia una classe o un attributo qui deve pensare anche a loro. */
(function () {
  /* ------------------------------------------------------------ 0. gli attrezzi comuni */
  function tutti(sel, dove) { return [].slice.call((dove || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(tag, classe, testo) { var e = document.createElement(tag); if (classe) e.className = classe; if (testo != null) e.textContent = testo; return e; }
  /* un file di dati si legge una volta sola, anche se lo chiedono più parti; se non arriva vale null, e alla richiesta dopo si riprova */
  var letti = {};
  function leggi(file, fresco) {
    return letti[file] || (letti[file] = fetch(file, fresco ? { cache: 'no-store' } : {}).then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; }).then(function (J) { if (!J) delete letti[file]; return J; }));
  }
  var SENZA_MOUSE = !(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches);   // telefono o tablet
  var FILE_DATI = document.body.getAttribute('data-dati') || 'dati.json';
  var vista = document.getElementById('vista'), casa = document.getElementById('home');
  var filtrabile = !!(vista && casa);   // la prima pagina e le pagine del giorno; l'elenco (tutte.html) no
  var filtriFrasi = null;               // riempie le frasi di «La settimana in 5 notizie» quando arrivano i riassunti (parte 5c)
  var filtri = null;                    // i comandi della vista filtrata (parte 5c): ci sono quando sono arrivati i dati
  var cima = null;                      // la cima a rivista (parte 3): c'è solo sulla prima pagina
  /* la vista è cambiata (un'altra tendina, un filtro, il ritorno a Home): la cima si rimette a posto. Va chiamata PRIMA di spostare
     la pagina, così le misure per lo spostamento si prendono con la pagina già com'è alla fine */
  function vistaCambiata() { if (cima) cima.segui(); }

  /* ------------------------------------------------------------ 1. sul telefono un articolo si apre nella stessa scheda
     (Manlio, scelto il 5/12): così «indietro» riporta qui e non su un'altra finestra. Sul computer resta la scheda nuova.
     Vale per tutte le pagine, anche cerca.html. Niente mouse = telefono o tablet. */
  if (SENZA_MOUSE) document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null;
    if (!a) return;
    a.removeAttribute('target');
    try {   // al ritorno la pagina riparte da dove si era (lo rimette il tasto indietro più sotto, con q.y)
      var q = history.state; if (q && q.aig) { q.y = window.pageYOffset; history.replaceState(q, '', location.href); }
    } catch (x) {}
  }, true);

  /* ------------------------------------------------------------ 2. il menù in alto */
  var tasti = tutti('.nastro .apri[data-r]'), linkHome = document.querySelector('.nastro a[data-s]'), logo = document.querySelector('.nastro .logo');
  var inCasa = !!linkHome && linkHome.getAttribute('href').charAt(0) === '#';   // la prima pagina; da quella di un giorno Home e il logo ci portano
  var MODO = null;   // 'tem' = la pagina dei temi, null = la prima pagina (i modelli hanno le loro pagine: parte 8)
  function tendina(tasto) { return document.getElementById('r-' + tasto.getAttribute('data-r')); }
  function pillolaAccesa() { return document.querySelector('[data-fk="c"][aria-pressed="true"]'); }   // anche un tema senza tasto nel menù (#c=mod da un vecchio indirizzo)
  function premi(pillola) { if (pillola && filtri) filtri.premi(pillola); }

  function modo(m) {
    MODO = m;
    document.body.classList.toggle('m-tem', m === 'tem');
    tasti.forEach(function (b) {
      var acceso = b.getAttribute('data-r') === m, segno = b.querySelector('i'), riga = tendina(b);
      b.setAttribute('aria-expanded', String(acceso)); b.classList.toggle('qui', acceso);
      if (segno) segno.textContent = acceso ? '−' : '+';
      if (riga) riga.hidden = !acceso;
    });
    if (inCasa) linkHome.classList.toggle('qui', !m);
    if (filtri && filtri.rifai) filtri.rifai();   // con 24H: Temi aperto mostra la sua pagina d'insieme con le sole notizie di quelle ore (Manlio 14/12)
    vistaCambiata();
  }

  /* Tutte | 24 ore seguono il giorno scritto nell'indirizzo (#g=24h; un indirizzo può chiedere anche #g=oggi o #g=2026-11-27) */
  function segnaGiorno() {
    var m = /(?:^|[#&])g=([a-z0-9-]+)/.exec(location.hash), g = m ? m[1] : '';
    tutti('.og [data-og]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-og') === '' ? !g : g === b.getAttribute('data-og'))); });
    tutti('.fila a.lg[href*="model"]').forEach(function (a) { a.hash = g === '24h' ? 'g=24h' : ''; });   // «24H» resta scelto passando ai modelli
  }

  /* Temi +: apre la sua pagina d'insieme e la riga di pillole; un secondo clic richiude */
  tasti.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var m = b.getAttribute('data-r');
      if (!filtrabile) { location.href = 'index.html#' + m; return; }
      var scelta = pillolaAccesa();
      if (MODO === m && !scelta) modo(null);
      else {
        modo(m);
        if (!vista.hidden && scelta) premi(scelta);       // c'era una pillola accesa: si torna alla pagina d'insieme
      }
      window.scrollTo(0, 0);
    });
  });

  /* Home (la prima voce del menù) e il logo: via il filtro per tema, si torna in cima alla prima pagina */
  function aCasa(e) {
    e.preventDefault();
    premi(pillolaAccesa()); modo(null); window.scrollTo(0, 0);
  }
  if (inCasa) { linkHome.addEventListener('click', aCasa); if (logo) logo.addEventListener('click', aCasa); }

  /* Tutte | 24 ore */
  tutti('.og [data-og]').forEach(function (b) { b.addEventListener('click', function () { if (filtri) filtri.giorno(b.getAttribute('data-og')); }); });

  /* il movimento «Cassetto» (Manlio 29/12): la riga che un tocco apre scorre fuori da sotto la barra, quella che chiude rientra. Si misura prima del tocco
     e subito dopo, prima che lo schermo si ridisegni. Da una pagina all'altra ci pensa lo stile (parte 27) */
  (function () {
    var barra = document.querySelector('.barra'), moto = null;
    if (!barra || !barra.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    barra.addEventListener('click', function () {
      var prima = barra.offsetHeight;
      requestAnimationFrame(function () {
        if (moto) moto.cancel();
        var dopo = barra.offsetHeight; if (dopo === prima) return;
        moto = barra.animate([{ height: prima + 'px', overflow: 'hidden' }, { height: dopo + 'px', overflow: 'hidden' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
    }, true);
  })();

  /* ------------------------------------------------------------ 3. la cima «a rivista» (Manlio 12/12)
     Le notizie che hanno il riassunto AI stanno in cima come in una rivista: una grande con il disegno a fianco, poi file di tre
     con il disegno sopra. La cima è GIÀ SCRITTA nella pagina da pagine.py (Pagina.cima): la pagina arriva subito com'è. Qui:
     a. si mettono i disegni: gli SVG dentro la pagina (segnaposto data-svg) e i video, quando stanno per entrare nello schermo;
     b. la cima segue la vista: tutte in Home, solo quelle delle ultime 24 ore in «24 ore», nascosta con gli altri filtri;
     c. un clic apre sul posto il resto del riassunto e gli articoli: non porta mai a un articolo a caso.
     Ogni notizia della cima porta: data-u il link della notizia, data-h i minuti dell'articolo più recente, data-ill se ha un disegno vero. */
  /* (Manlio 24/12) mamma e figli: il collegamento alla notizia mamma, e gli sviluppi divisi in novità e commenti */
  function mamma(x) {
    if (!x || !x.mm) return '';
    return '<p class="mam">Fa parte di: <a href="' + (x.mm[1] ? 'tutte.html?apri=' + encodeURIComponent(x.mm[1]) : 'cerca.html?q=' + encodeURIComponent(x.mm[0])) + '" data-mamma="' + esc(x.mm[1]) + '">' + esc(x.mm[0]) + '</a></p>';
  }
  function figli(x, giorno) {   // i figli della mamma: si vedono già a notizia chiusa, un tocco apre il figlio
    if (!x || !x.fg) return '';
    function lista(L) { return '<ul>' + L.map(function (r) { return '<li><a href="tutte.html?apri=' + encodeURIComponent(r[1]) + '" data-mamma="' + esc(r[1]) + '">' + esc(r[0]) + '</a> <small>' + giorno(r[2]) + (r[3] > 1 ? ' · ' + r[3] + ' fonti' : '') + '</small></li>'; }).join('') + '</ul>'; }
    return '<div class="figli"><p>' + (x.fg.length === 1 ? 'La sua notizia figlia' : 'Le sue ' + x.fg.length + ' notizie figlie') + '</p>' + lista(x.fg.slice(0, 3)) +
      (x.fg.length > 3 ? '<details><summary>' + (x.fg.length === 4 ? 'Un’altra' : 'Altre ' + (x.fg.length - 3)) + '</summary>' + lista(x.fg.slice(3)) + '</details>' : '') + '</div>';
  }
  function vicenda(x, giorno) {
    if (!x || !x.sv || !x.sv.length) return '';
    function voce(r) {
      return '<li><a href="' + esc(r[1]) + '" target="_blank" rel="noopener"><span class="at">' + esc(r[0]) + '</span><span class="ad">' + giorno(r[2]) +
        (r[3] > 1 ? ' · ' + r[3] + ' fonti' : '') + (r[4] ? ' <span class="gr">gratis</span>' : '') + '</span></a></li>';
    }
    function lista(L) { return '<ol>' + L.map(voce).join('') + '</ol>'; }
    if (!x.sv.some(function (r) { return r[5]; })) return '<div class="svil"><p class="svl">Sviluppi</p>' + lista(x.sv) + '</div>';
    var suoi = (x.fg || []).map(function (r) { return r[1]; });   // i figli sono già elencati sopra
    var nov = x.sv.filter(function (r) { return r[5] !== 'c' && suoi.indexOf(r[1]) < 0; }), com = x.sv.filter(function (r) { return r[5] === 'c'; }), h = '';
    if (nov.length) h += '<p class="svl">' + (suoi.length ? 'Altre novità' : 'Novità') + '</p>' + lista(nov.slice(0, 4)) + (nov.length > 4 ? '<details><summary>Altre ' + (nov.length - 4) + ' novità</summary>' + lista(nov.slice(4)) + '</details>' : '');
    if (com.length) h += '<details' + (nov.length ? '' : ' open') + '><summary>Prove e commenti (' + com.length + ')</summary>' + lista(com) + '</details>';
    return h ? '<div class="svil">' + h + '</div>' : '';
  }

  /* un disegno SVG prende il posto del suo segnaposto (data-svg): dentro la pagina usa i caratteri e le animazioni del sito */
  var testi = {}, K = 0;
  function unico(t) { K++; return t.replace(/(id="|url\(#)([A-Za-z0-9]+)/g, '$1$2_' + K); }   // ogni copia ha i suoi id: una copia nascosta non spegne le altre
  function testo(u) { return testi[u] || (testi[u] = fetch(u).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })); }
  function metti(e) { testo(e.getAttribute('data-svg')).then(function (t) { if (t && e.parentNode) e.outerHTML = unico(t); }); }

  cima = (function () {
    var gn = document.getElementById('gn'); if (!gn || !filtrabile) return null;
    var TUTTE = tutti('article', gn), ORA = +gn.getAttribute('data-ora') || 0;
    var stato = 't', ORE_CIMA = 3;
    TUTTE.forEach(function (a) { a._fig = a.querySelector('.gn-img').innerHTML; });   // il disegno com'è scritto nella pagina: serve anche alle nuvolette dei Temi
    function modoMenu() { var c = document.body.classList; return c.contains('m-tem'); }

    /* ---------------------------------------------------------- 3a. i disegni */
    function avvia(v) { if (!v.getAttribute('src')) v.src = v.getAttribute('data-src'); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    var occhio = 'IntersectionObserver' in window ? new IntersectionObserver(function (viste) {
      viste.forEach(function (x) {
        var e = x.target;
        if (e.tagName === 'VIDEO') { if (x.isIntersecting) avvia(e); else if (e.getAttribute('src')) e.pause(); }   // un video gira solo mentre si vede
        else if (x.isIntersecting) { occhio.unobserve(e); metti(e); }
      });
    }, { rootMargin: '500px 0px' }) : null;
    function disegni(dove) {
      tutti('i[data-svg], video[data-src]', dove).forEach(function (e) {
        if (occhio) occhio.observe(e); else if (e.tagName === 'VIDEO') avvia(e); else metti(e);
      });
    }

    /* ---------------------------------------------------------- 3b. la cima segue la vista */
    function impagina(L) {   // la prima grande, le altre in file di tre; dopo le prime dieci l'illustrazione resta a chi ha quella originale, gli altri solo il titolo (come cima() in pagine.py)
      gn.textContent = '';
      var orig = function (a) { return a.hasAttribute('data-orig'); }, resto = L.slice(10),
          con = resto.filter(orig), soli = resto.filter(function (a) { return !orig(a); });
      L = L.slice(0, 10).concat(con, soli.splice(0, (3 - con.length % 3) % 3)); var illustrate = L.length; L = L.concat(soli);
      L.forEach(function (a, i) { a.classList.toggle('gn-lead', !i); a.classList.toggle('gn-card', !!i); });
      if (L.length) gn.appendChild(L[0]);
      for (var k = 1; k < L.length; k += 3) {
        var fila = document.createElement('div'); fila.className = 'gn-row' + (k >= illustrate ? ' gn-soli' : '');
        L.slice(k, k + 3).forEach(function (a) { fila.appendChild(a); });
        gn.appendChild(fila);
      }
      gn.hidden = !L.length;
    }
    function decora() {   // nei Temi le notizie con un'illustrazione la mostrano in cima alla nuvoletta (Manlio 12/12)
      if (!modoMenu() || vista.hidden) return;
      var per = {}; TUTTE.forEach(function (a) { if (a.hasAttribute('data-ill')) per[a.getAttribute('data-u')] = a; });
      tutti('article.card', vista).forEach(function (c) {
        if (c.querySelector('.gn-fig')) return;
        var l = c.querySelector('h3 a'), a = l && per[l.getAttribute('href')]; if (!a) return;
        var d = document.createElement('div'); d.className = 'gn-fig'; d.innerHTML = a._fig;
        c.insertBefore(d, c.firstChild); disegni(d);
      });
    }
    function segui() {
      // chi apre il sito già su «24 ore» non deve vedere prima la cima intera: finché i dati non arrivano (e la vista filtrata non c'è) vale l'indirizzo
      var ore = /^#?g=(24|36)h$/.exec(location.hash);
      var inCasa = filtri ? !casa.hidden : !ore;
      var q = modoMenu() ? '' : inCasa ? 't' : ore ? 'h' : '';
      // «24H», contata sulle ultime 36 ore (Manlio 21/12): in cima solo le notizie di cui in quelle ore hanno scritto almeno ORE_CIMA testate,
      // in ordine di testate di quelle ore pesate con l'età della notizia; le altre restano nell'elenco sotto
      var L = q === 't' ? TUTTE : /^h/.test(q) ? TUTTE.filter(function (a) { return +a.getAttribute('data-h') >= ORA - 60 * 36; }) : [];   // «24H» conta 36 ore (Manlio 21/12 sera)
      if (/^h/.test(q) && filtri && filtri.conta) {
        L = L.filter(function (a) { return filtri.conta(a.getAttribute('data-u')) >= ORE_CIMA; })
          .sort(function (a, b) { return filtri.valore(b.getAttribute('data-u')) - filtri.valore(a.getAttribute('data-u')); });
        q += 'd';   // con i dati: la cima si rifà una volta, quando arrivano
      }
      if (q !== stato) { stato = q; impagina(L); }
      if (/^h/.test(q)) {   // in «24 ore» le nuvolette delle notizie già in cima non si ripetono sotto
        var qui = {}; L.forEach(function (a) { qui[a.getAttribute('data-u')] = 1; });
        tutti('.card, .mcard, li', vista).forEach(function (c) {
          var l = c.querySelector('h3 a, a[data-p]'); if (l && qui[l.getAttribute('href')]) c.classList.add('gn-via');
        });
      }
      decora();
    }

    /* ---------------------------------------------------------- 3c. un clic apre la notizia sul posto */
    function carica() {   // i riassunti e gli articoli: la pagina li ha già chiesti, qui si aspetta che ci siano
      return Promise.all([leggi('riassunti.json'), leggi(FILE_DATI), leggi('impara.json')]).then(function (v) {
        var N = {}; ((v[1] || {}).news || []).forEach(function (x) { N[x.u] = x; });
        return { R: v[0] || {}, N: N, D: v[1] || {}, I: v[2] || {} };
      });
    }
    function dentro(art, d) {   // il pezzo che si apre: resto del riassunto, fonte originale, articoli
      var u = art.getAttribute('data-u'), r = d.R[u], x = d.N[u] || {}, h = '';
      if (r) {
        var p = art.querySelector('.gn-d'), sp = p.querySelector('span'), f1 = p.firstChild ? p.firstChild.nodeValue || '' : '', f2 = sp ? sp.textContent.trim() : '';
        var t = String(r.t).trim(), fin = f2 || f1, i = t.indexOf(fin, f2 ? f1.length : 0), resto = '';
        if (!fin || t.indexOf(f1) !== 0 || i < 0) p.textContent = t;   // il riassunto è cambiato dopo che la pagina è stata scritta: si mostra intero
        else resto = t.slice(i + fin.length).trim();
        if (resto) h += '<p class="gn-r">' + esc(resto) + '</p>';
        h += mamma(x);
        h += '<p class="gn-l">Riassunto AI da ' + esc(r.n) + ' fonti' + (r.q ? ', scritto il ' + esc(r.q) : '') + (r.l && r.l.length ? ' · i testi letti per scriverlo sono segnati con ✓' : '') + '</p>';
      }
      h += figli(x, function (k) { return d.D.wd[k] + ' ' + d.D.dn[k]; }) + vicenda(x, function (k) { return d.D.wd[k] + ' ' + d.D.dn[k]; });
      var ar = x.ar || [], orig = {}, letti = {};
      ((r && r.o) || []).forEach(function (q) { orig[q[2]] = 1; });
      ((r && r.l) || []).forEach(function (q) { letti[q[1]] = 1; letti[q[0]] = letti[q[0]] || 0; });
      ar = ar.filter(function (a) { return orig[a[2]]; }).concat(ar.filter(function (a) { return !orig[a[2]]; }));
      ((r && r.o) || []).forEach(function (q) { if (!ar.some(function (a) { return a[2] === q[2]; })) ar.unshift([q[0], q[1], q[2], 0]); });
      if (!ar.length && x.u) ar = [[(x.f || [''])[0], x.t, x.u, x.d, x.g ? 'L' : '', '']];   // un articolo solo: il link è quello
      if (ar.length) {
        var giorno = function (k) { return d.D && d.D.wd && d.D.wd[k] ? d.D.wd[k] + ' ' + d.D.dn[k] : ''; };
        h += '<section class="gn-fonti"><h3>Le fonti <small>' + ar.length + (ar.length === 1 ? ' articolo' : ' articoli') + '</small></h3><ol>' +
          ar.slice(0, 30).map(function (a) {
            var o = orig[a[2]], e = !o && a[5] === 'E';   // e: la testata che ha dato la notizia per prima, se un originale non c'è (Manlio 16/12)
            return '<li' + (o || e ? ' class="o"' : '') + '><a href="' + esc(a[2]) + '" target="_blank" rel="noopener"><span class="ft">' + esc(a[0]) +
              (o ? ' <em>fonte originale</em>' : e ? ' <em>data per primo</em>' : '') + (letti[a[2]] ? ' <i title="letto per il riassunto">✓</i>' : '') + '</span><span class="tt">' + esc(a[1]) + '</span>' +
              (giorno(a[3]) ? '<span class="dd">' + esc(giorno(a[3])) + '</span>' : '') + '</a></li>';
          }).join('') + '</ol>' + (ar.length > 30 ? '<p class="gn-l">e altri ' + (ar.length - 30) + ' articoli</p>' : '') + '</section>';
      }
      var m = document.createElement('div'); m.className = 'gn-more'; m.hidden = true;
      var im = d.I[u]; if (im) h = im[0] + h + im[1];   // «Impara a usarlo», sotto le fonti (impara/impara.py)
      m.innerHTML = h;
      art.querySelector('.gn-txt').appendChild(m); return m;
    }
    function apriChiudi(art, m) {
      var b = art.querySelector('.gn-b'), apri = m.hidden;
      m.hidden = !apri; b.setAttribute('aria-expanded', String(apri)); b.textContent = apri ? 'Chiudi' : 'Leggi tutto';
      art.classList.toggle('aperto', apri);
      if (apri && !TEL.matches) setTimeout(function () { art.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
    }
    /* sul telefono (Manlio 12/12) la notizia si apre e si chiude al suo posto: nessuno scorrimento automatico,
       e se sopra si chiude un'altra notizia la pagina viene corretta perché quella toccata resti ferma sullo schermo */
    var TEL = window.matchMedia('(max-width:700px)');
    function fermo(art) {
      if (!TEL.matches) return function () {};
      var y0 = art.getBoundingClientRect().top;
      return function () {
        var y = art.getBoundingClientRect().top, d = y - (y0 < 0 && !art.classList.contains('aperto') ? 0 : y0);
        if (d) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
      };
    }
    function cambia(art) {   // apre una notizia chiusa, chiude una notizia aperta
      var resta = fermo(art);
      if (!art.classList.contains('aperto')) TUTTE.forEach(function (b) { if (b !== art && b.classList.contains('aperto')) apriChiudi(b, b.querySelector('.gn-more')); });
      var m = art.querySelector('.gn-more');
      if (m) { apriChiudi(art, m); resta(); }
      else carica().then(function (d) { apriChiudi(art, art.querySelector('.gn-more') || dentro(art, d)); resta(); });
    }
    /* per il tasto indietro (parte 5a): quali notizie della cima sono aperte, e come rimetterle */
    function aperte() { return TUTTE.map(function (a, i) { return a.classList.contains('aperto') ? i : ''; }).filter(String).join(','); }
    function rimetti(lista) {
      var su = {}; (lista ? lista.split(',') : []).forEach(function (i) { su[i] = 1; });
      TUTTE.forEach(function (a, i) { if (a.classList.contains('aperto') !== !!su[i]) cambia(a); });
    }
    gn.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.gn-b, .gn-img, h2 a'); if (!t) return;
      e.preventDefault();
      cambia(t.closest('article'));
    });
    disegni(gn);
    return { segui: segui, aperte: aperte, rimetti: rimetti };
  })();

  /* ------------------------------------------------------------ 4. i riassunti AI (Manlio, 29/11 e 6/12)
     I testi stanno in riassunti.json (scritto da pagine.py), letto a parte: la pagina principale resta leggera. Per ogni notizia,
     cercata con il suo link: t il testo · n quante fonti · q quando è stato scritto · o la fonte originale · l i testi letti.
     Nelle nuvolette grandi il riassunto sta subito sotto il tasto «Apri», prima della lista degli articoli. Nelle righe e nelle
     nuvolette medie compare il tasto «Riassunto AI», che apre e chiude il testo sotto il titolo. In cerca.html fa tutto cerca.js. */
  var R = null;   // i riassunti, quando sono arrivati
  function riassunto(r, classe) {
    var d = el('div', 'rias' + (classe ? ' ' + classe : ''));
    d.innerHTML = '<p class="rl"><b>Riassunto AI</b> da ' + r.n + ' fonti' + (r.q ? ' · scritto il ' + esc(r.q) : '') + '</p><p>' + esc(r.t) + '</p>' +
      (r.p ? '<p class="gn-p"><b>In pratica:</b> ' + esc(r.p) + '</p>' : '') +   // che cosa cambia per chi legge (Manlio 25/12)
      (r.o || []).map(function (x) { return '<p class="ro"><b>Fonte originale</b> · <a href="' + esc(x[2]) + '" target="_blank" rel="noopener">' + esc(x[0]) + ': ' + esc(x[1]) + '</a></p>'; }).join('') +   // Manlio 9/12
      (r.l && r.l.length ? '<p class="rf">Testi letti: ' + r.l.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join(' · ') + '</p>' : '');
    return d;
  }
  function sottoIlTasto(nuvola) {   // il riassunto va subito sotto il tasto «Apri»
    var r = nuvola.querySelector('.rias'), tasto = nuvola.querySelector('button.more');
    if (r && tasto && tasto.nextSibling !== r) tasto.parentNode.insertBefore(r, tasto.nextSibling);
    var mm = nuvola.querySelector('.mam'); if (r && mm && r.nextSibling !== mm) r.insertAdjacentElement('afterend', mm);
  }
  /* mette i riassunti nelle notizie di un pezzo di pagina; lo chiama prepara() (parte 5a) ogni volta che scrive delle notizie */
  function riassumi(dove) {
    tutti('.card', dove).forEach(function (c) {
      var a = c.querySelector('h3 a'), r = R && a && R[a.getAttribute('href')];
      if (r && !c.querySelector('.rias')) c.insertBefore(riassunto(r), c.querySelector('svg.ill'));
      sottoIlTasto(c);
    });
    if (!R) return;
    tutti('li a[data-p]:not([data-rd]), .mcard h3 a:not([data-rd])', dove).forEach(function (a) {
      a.setAttribute('data-rd', '1');   // questa riga è già stata guardata
      if (a.closest('.arts,.svil,.rias,.card,.rt')) return;
      var r = R[a.getAttribute('href')]; if (!r) return;
      var posto = a.closest('.mcard') || a.parentNode, sotto = posto.querySelector(':scope > .src');
      var b = el('button', 'rb', 'Riassunto AI'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var aperto = posto.querySelector(':scope > .rias.rr');
        if (aperto) posto.removeChild(aperto); else posto.appendChild(riassunto(r, 'rr'));
        var mm = posto.querySelector(':scope > .mam'); if (mm && !aperto) posto.querySelector(':scope > .rias.rr').insertAdjacentElement('afterend', mm);   // la mamma sta in fondo alla descrizione
        b.setAttribute('aria-expanded', String(!aperto));
      });
      (sotto || posto).appendChild(b);
    });
  }
  /* sul telefono il primo tocco su una nuvoletta grande apre il riassunto e la lista degli articoli */
  if (SENZA_MOUSE) document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.card');
    if (!c || !c.querySelector('.rias') || e.target.closest('.arts a,.svil a')) return;
    if (!c.classList.contains('rs')) {
      e.preventDefault(); e.stopPropagation();
      c.classList.add('rs'); sottoIlTasto(c);
      var tasto = c.querySelector('button.more'); if (tasto && !c.classList.contains('open')) tasto.click();
    } else if (e.target.closest('button.more,a.multi')) {
      setTimeout(function () { if (!c.classList.contains('open')) c.classList.remove('rs'); }, 0);
    }
  }, true);

  /* ------------------------------------------------------------ 5. quello che ha bisogno dei dati */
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
    function titolo(x) { return '<a href="' + esc(x.u) + '" data-p="' + x.p + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>' + (x.g ? '<span class="gr">gratis</span>' : '') + segni(x); }
    // istituti di ricerca (Manlio 16/12): quanto fidarsi e il PDF originale (stesso disegno di pagine.py, funzione segni)
    var AVVISI = { lavoro: ['da verificare', 'Documento di lavoro: non è ancora stato controllato da altri studiosi'],
                   causa: ['parte in causa', "Ricerca di un'azienda sulla propria tecnologia: è parte in causa"],
                   italia: ['Ora anche in Italia', 'Prima non si poteva usare in Italia: adesso è arrivato'] };   // Manlio 22/12
    function segni(x) {
      return (x.k || []).map(function (a) { return '<span class="av' + (a === 'italia' ? ' it' : '') + '" title="' + esc(AVVISI[a][1]) + '">' + AVVISI[a][0] + '</span>'; }).join('') +
        (x.pdf ? '<a class="pdf" href="' + esc(x.pdf) + '" target="_blank" rel="noopener" title="Il documento originale in PDF">PDF</a>' : '');
    }
    function giornoCorto(d) { return GIORNO[d] + ' ' + (DEL_MESE[d] || d); }

    /* ---------------------------------------------------------- 5a. una notizia con più articoli si apre sul posto */
    function quanti(x) {
      var sv = (x.sv || []).length;
      return (x.ar.length ? x.ar.length + ' articoli da ' + x.n + ' fonti' : '') + (sv ? (x.ar.length ? ' e ' : '') + sv + (sv === 1 ? ' sviluppo' : ' sviluppi') : '');
    }
    function sviluppi(x) {
      return vicenda(x, giornoCorto);
    }
    function articoli(x) {
      return sviluppi(x) + '<ol class="arts">' + x.ar.map(function (r) {
        // la fonte originale va per prima, sottolineata, col bollino; l'esclusiva dice chi l'ha data per primo (Manlio, 1/12 e 16/12)
        var o = r[5] === 'O' ? ' class="orig"' : r[5] === 'E' ? ' class="escl"' : '';
        var bol = r[5] === 'O' ? '<span class="bo">📌 fonte originale</span>' : r[5] === 'E' ? '<span class="bo">data per primo da ' + esc(r[0]) + '</span>' : '';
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
      tutti('a[data-p]:not([data-nv])', dove).forEach(function (l) {   // (Manlio 24/12) la riga della novità e il collegamento alla mamma
        l.setAttribute('data-nv', '1');
        var x = perPosizione[l.getAttribute('data-p')]; if (!x || !(x.nv || x.mm || x.fg)) return;
        var c = l.closest('.card,.mcard') || l.parentNode, sotto = c.querySelector(':scope > .src') || l.parentNode;
        sotto.insertAdjacentHTML('afterend', (x.nv && !(x.fg || []).some(function (r) { return r[0] === x.nv[0]; }) ? '<p class="nov"><b>Novità, ' + giornoCorto(x.nv[1]) + '</b> ' + esc(x.nv[0]) + '</p>' : '') + mamma(x) + figli(x, giornoCorto));
      });
      riassumi(dove);   // i riassunti AI delle notizie appena preparate (parte 4)
    }
    function apriChiudi(p, da) {
      var x = perPosizione[p]; if (!x || !(x.ar.length || x.sv)) return false;
      var nuvola = da.closest('.card,.mcard'), posto = nuvola || da.closest('li') || da.parentNode;
      var aperta = posto.classList.toggle('open');
      tutti('.arts,.svil', posto).forEach(function (o) { o.parentNode.removeChild(o); });
      var inRett = posto.closest('.rt'); if (inRett) tutti('.rias', posto).forEach(function (o) { o.remove(); });
      if (aperta) {
        if (inRett && R && R[x.u]) posto.appendChild(riassunto(R[x.u], 'rr'));   // nei rettangoli il riassunto si apre insieme agli articoli
        // nelle nuvolette con il riassunto AI la lista degli articoli va dopo il riassunto (Manlio, 29/11)
        var dopo = nuvola ? (nuvola.querySelector('.rias') || nuvola.querySelector('.more') || nuvola.lastElementChild) : (posto.querySelector('div:not(.figli)') || posto);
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
    /* (Manlio 24/12) «Fa parte di»: apre la mamma sul posto se è in questa pagina, se no nell'elenco di tutte (tutte.html?apri=…) */
    function vaiAllaMamma(u, liscio) {
      var a = tutti('#gn article').filter(function (q) { return q.getAttribute('data-u') === u && q.offsetParent; })[0];
      if (a) { if (!a.classList.contains('aperto')) a.querySelector('.gn-b').click(); setTimeout(function () { a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); return true; }
      var l = tutti('a[data-p]').filter(function (q) { return q.getAttribute('href') === u; }), li = l[0] && l[0].closest('.day li');
      if (li) li.hidden = false;
      l = l.filter(function (q) { return q.offsetParent; })[0]; if (!l) return false;
      var o = l.closest('.card,.mcard,li'); if (l.classList.contains('multi') && !o.classList.contains('open')) apriChiudi(l.getAttribute('data-p'), l);
      setTimeout(function () { o.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (o.offsetHeight > window.innerHeight) o.scrollIntoView({ block: 'start' }); }, 150);
      return true;
    }
    document.addEventListener('click', function (e) {
      var m = e.target.closest && e.target.closest('a[data-mamma]'); if (!m) return;
      e.stopPropagation();
      if (m.getAttribute('data-mamma') && vaiAllaMamma(m.getAttribute('data-mamma'))) e.preventDefault();
    }, true);
    var daAprire = (/[?&]apri=([^&]*)/.exec(location.search) || [])[1];
    if (daAprire) setTimeout(function () { vaiAllaMamma(decodeURIComponent(daAprire)); }, 400);

    /* il tasto indietro (Manlio, 29/11): ogni passo fatto dentro la pagina (Temi +, un tema, Tutte | Oggi,
       una notizia aperta, una testata) diventa un passo della cronologia; «indietro» del telefono o del browser lo disfa invece di uscire */
    var dentro = false, y0 = 0;
    function aperte() {
      return tutti('.card.open,.mcard.open,li.open').map(function (o) { var t = o.querySelector('a.multi') || o.querySelector('[data-p]'); return t ? t.getAttribute('data-p') : ''; }).filter(Boolean).join(',');
    }
    function adesso() {
      var tp = document.querySelector('[data-fk="f"][aria-pressed="true"]');
      return { aig: 1, m: MODO || '', f: location.hash, a: aperte(), g: cima ? cima.aperte() : '', t: tp ? tp.getAttribute('data-fv') : '', u: location.href, y: window.pageYOffset };
    }
    function uguale(s, q) { return !!q && q.aig && s.m === q.m && s.f === q.f && s.a === q.a && s.g === (q.g || '') && s.t === q.t; }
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
      if (cima) cima.rimetti(s.g || '');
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
      var segno = document.getElementById(location.hash.slice(1)),   // un link #… a un punto della pagina: si va lì, non in cima
        s = e.state && e.state.aig ? e.state : { aig: 1, m: '', f: location.hash, a: '', t: '', y: segno ? segno.getBoundingClientRect().top + window.pageYOffset - 70 : 0 };
      rimetti(s);
    });
    setTimeout(function () {   // all'apertura: se la pagina torna con un passo già in cronologia (ricaricata), lo rimette; se no segna dove si è
      var q = history.state; if (q && q.aig && q.u === location.href) rimetti(q); else ricorda();
    }, 0);

    /* ---------------------------------------------------------- 5b. «per testata»: la nuvoletta nera si allarga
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
        '<div class="fnums"><span><b>' + sue.length + '</b>' + (sue.length === 1 ? 'notizia' : 'notizie') + ' ' + PERIODO + '</span><span><b>' + insieme.length + '</b>date anche da altre fonti</span><span><b>' + sole.length + '</b>date solo da lei</span></div>' +
        '<ol class="rows">' + mostra.map(function (x) {
          return '<li>' + foglietto(x.d, true) + '<div>' + titolo(x) + '<span class="src">' + (x.n > 1 ? '<b>' + x.n + ' fonti</b> · ' : '') + TEMI[x.c] + '</span></div></li>';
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

    /* ---------------------------------------------------------- 5c. la vista filtrata
       F = il tema scelto: ['c', tema]; G = il giorno scelto (numero), oppure 'h' = le ultime 24 ore
       (Manlio 5/12: prima dell'ora dell'aggiornamento, D.ora, contando gli articoli usciti in quelle 24 ore), solo sulla prima pagina.
       I due filtri si sommano. Con un giorno scelto restano le notizie con almeno un articolo uscito quel giorno,
       contate con le sole testate di quel giorno. In cima le più raccontate, grandi; poi le medie; poi le righe. */
    if (!filtrabile) return;
    var pillole = tutti('[data-fk="c"]');
    var F = null, G = null;
    var LARGHEZZE = { 1: ['s8'], 2: ['s7', 's5'], 3: ['s5', 's3', 's4'], 4: ['s7', 's5', 's5', 's7'], 5: ['s5', 's3', 's4', 's6', 's6'] };
    var FORME = ['', 'blob', 'ticket', 'tail', 'blob2'], ROTAZIONI = [-1.4, 2, 1.1, -1.2, 1.5], DISCESE = [0, 36, 8, 0, 28];
    function dataScritta(g) { return new Date((g - 719163) * 864e5).toISOString().slice(0, 10); }   // numero del giorno -> AAAA-MM-GG
    function inOre(g) { return g === 'h'; }   // la vista «24H»
    function nomeGiorno(g) { return g === 'h' ? 'ultime 24 ore' : g === OGGI ? 'oggi' : g === OGGI - 1 ? 'ieri' : GIORNO[g] + ' ' + DEL_MESE[g]; }
    function oreFa(m) { var k = Math.round((Math.max(D.ora || 0, Date.now() / 6e4) - m) / 60); return k < 1 ? 'da poco' : k === 1 ? '1 ora fa' : k + ' ore fa'; }
    function daOre() { return (D.ora || 0) - 2160; }   // «24H» conta gli articoli delle ultime 36 ore: le testate riprendono le notizie in ritardo (Manlio 21/12 sera)
    function nelG(r) { return inOre(G) ? (r[6] || 0) >= daOre() : r[3] === G; }   // un articolo (riga di x.ar) cade nel giorno (o nelle ore) scelto?
    /* l'età della notizia (Manlio 21/12), come classifica.fattore_eta: piena il primo giorno, poi giù fino a 0,45 a 7 giorni */
    function fattoreEta(x) {
      var t = x.ar.reduce(function (m, r) { return r[6] && r[6] < m ? r[6] : m; }, x.h || D.ora || 0);
      var g = ((D.ora || 0) - t) / 1440;
      return g <= 1 ? 1 : g <= 7 ? 1 - 0.55 * (g - 1) / 6 : g <= 14 ? 0.2 : 0.05;
    }   // un articolo (riga di x.ar) cade nel giorno scelto?

    /* I tre disegni di una notizia nella vista filtrata: nuvoletta grande, media, riga.
       nuvoletta() è la gemella di Pagina.nuvoletta in pagine.py, che scrive le nuvolette della prima pagina: stesse classi e stessi pezzi
       nello stesso ordine. Chi cambia l'una cambi l'altra: la prova gemelle.js controlla che coincidano. */
    function nuvoletta(x, i, quante) {
      // nel tondo nero gli articoli, non le testate (Manlio, 29/11); con un giorno scelto, solo quelli di quel giorno
      var na = Math.max(1, G === null ? x.ar.length : x.ar.filter(nelG).length);
      var larga = LARGHEZZE[quante][i], misura = (larga === 's8' || larga === 's7') ? 'xl' : (larga === 's3' ? 'm' : 'l');
      return '<article class="card c-' + x.c + ' ' + larga + ' ' + FORME[i % 5] + ' ' + misura + '" style="--r:' + ROTAZIONI[i % 5] + 'deg;--y:' + DISCESE[i % 5] + 'px">' +
        '<span class="n" style="--d:' + (58 + Math.min(na, 12) * 6) + 'px"><b>' + na + '</b><i>' + (na === 1 ? 'articolo' : 'articoli') + '</i></span>' +
        '<div class="when">' + foglietto(x.d) + (inOre(G) && x.h ? '<span class="whentxt ore">ultimo articolo<br><strong>' + oreFa(x.h) : '<span class="whentxt">uscita<br><strong>' + quando(x.d)) + '</strong></span>' + settimana(x.d) + '</div>' +
        '<p class="cat">' + TEMI[x.c] + '</p>' +
        '<h3>' + titolo(x) + '</h3><p class="src">' + esc(fonti(x.f, 3)) + '</p>' +
        '<svg class="ill" viewBox="0 0 96 96" aria-hidden="true"><use href="#i-' + x.c + '"/></svg></article>';
    }
    function media(x, i) {
      return '<article class="mcard c-' + x.c + '" style="--r:' + [-.7, .6, -.4, .8][i % 4] + 'deg"><div class="mh">' + foglietto(x.d, true) + '<span class="cat">' + TEMI[x.c] + '</span><b class="mn">' + (x.ar.length || 1) + (x.ar.length > 1 ? ' articoli' : ' articolo') + '</b></div>' +
        '<h3>' + titolo(x) + '</h3><p class="src">' + esc(fonti(x.f, 3)) + '</p></article>';
    }
    function riga(x) { return '<li class="ar vr">' + foglietto(x.d, true) + '<div>' + titolo(x) + '<span class="src"><i class="dot c-' + x.c + '"></i>' + TEMI[x.c] + ' · ' + esc(x.f[0]) + '</span></div></li>'; }

    function testateDelGiorno(x) {
      if (!x.ar.length) return (inOre(G) ? (x.h || 0) >= daOre() : x.d === G) ? x.n : 0;
      var viste = {}, k = 0; x.ar.forEach(function (r) { if (nelG(r) && !viste[r[0]]) { viste[r[0]] = 1; k++; } }); return k;
    }
    function delGiorno() {
      if (G === null) return N;
      var o = []; N.forEach(function (x) { var k = testateDelGiorno(x); if (k) { var y = {}; for (var q in x) y[q] = x[q]; y.n = k; o.push(y); } }); return o;
    }
    function scegliNotizie(tipo, chiave) {
      var L = delGiorno().filter(function (x) { return !tipo || x.c === chiave; });
      if (inOre(G)) L.sort(function (p, q) { return q.n * fattoreEta(q) - p.n * fattoreEta(p) || q.d - p.d || p.p - q.p; });   // nelle 24/36 ore pesa anche l'età
      else L.sort(function (p, q) { return q.n - p.n || q.d - p.d || p.p - q.p; });
      var perVicenda = {};   // fra le grandi al massimo 2 della stessa vicenda
      var grandi = L.filter(function (x) { if (x.n < 3) return false; if (x.v) { perVicenda[x.v] = (perVicenda[x.v] || 0) + 1; if (perVicenda[x.v] > 2) return false; } return true; }).slice(0, 5);
      if (!grandi.length) grandi = L.slice(0, L.length >= 8 ? 2 : 1);
      var resto = L.filter(function (x) { return grandi.indexOf(x) < 0; });
      return { tutte: L, grandi: grandi, medie: resto.filter(function (x) { return x.n >= 2; }), righe: resto.filter(function (x) { return x.n < 2; }).sort(function (p, q) { return q.d - p.d || p.p - q.p; }) };
    }

    /* «La settimana in 5 notizie» (Manlio 1/1/2027), in cima a un tema del menù, sulla settimana intera: le più riprese con almeno due fonti, il numero delle fonti
       e la prima frase del riassunto quando c'è. Sotto le altre, giorno per giorno. Con meno di due notizie così, o con «24H», resta la vista di prima. */
    var NUMERI = { 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque' };
    function prima(x) { var r = R && R[x.u], m = r && /^.{40,}?[.!?](?=\s+[A-ZÈÀ«]|\s*$)/.exec(r.t); return m ? m[0] : r ? r.t : ''; }
    function frasi() { tutti('.t5 [data-fr]').forEach(function (p) { var x = perPosizione[p.getAttribute('data-fr')], t = x && prima(x); if (t) { p.textContent = t; p.removeAttribute('data-fr'); } }); }
    function cinque(chiave) {
      if (G !== null || DI_UN_GIORNO || !document.querySelector('#r-tem .c-' + chiave)) return '';
      var L = scegliNotizie('c', chiave).tutte, C = L.filter(function (x) { return x.n > 1; }).slice(0, 5); if (C.length < 2) return '';
      function voce(x) { return '<li><b>' + x.n + '</b><div><h3>' + titolo(x) + '</h3><p data-fr="' + x.p + '"></p><span class="src">' + giornoCorto(x.d) + ' ' + MESI[new Date((x.d - 719163) * 864e5).getUTCMonth()] + '. ' + esc(fonti(x.f, 3)) + '</span></div></li>'; }
      var giorni = {}, h = '<section class="t5 c-' + chiave + '"><header><h2>' + esc(document.querySelector('#r-tem .c-' + chiave).textContent) + ': la settimana in ' + NUMERI[C.length] + ' notizie</h2><p>Il numero dice quante fonti ne hanno parlato.</p></header>' +
        '<div class="t5-g"><ol class="t5-1">' + voce(C[0]) + '</ol><ol>' + C.slice(1).map(voce).join('') + '</ol></div></section>';
      L.forEach(function (x) { if (C.indexOf(x) < 0) (giorni[x.d] = giorni[x.d] || []).push(x); });
      h += '<section class="t5-a c-' + chiave + '"><h2>Le altre, giorno per giorno</h2>' + Object.keys(giorni).sort(function (a, b) { return b - a; }).map(function (g) {
        return '<h3>' + giornoCorto(g) + ' ' + MESI[new Date((g - 719163) * 864e5).getUTCMonth()] + '</h3><ul>' + giorni[g].map(function (x) { return '<li><div>' + titolo(x) + '<span class="src">' + esc(fonti(x.f, 3)) + '</span></div></li>'; }).join('') + '</ul>';
      }).join('') + '</section>';
      return h;
    }
    var MESI = 'gen feb mar apr mag giu lug ago set ott nov dic'.split(' ');
    filtriFrasi = frasi;

    function mostra(tipo, chiave, scorri) {
      F = tipo ? [tipo, chiave] : null;
      var S = scegliNotizie(tipo, chiave), k = S.grandi.length, h = '';
      if (!S.tutte.length) h += '<p class="vvuota">Nessuna notizia ' + (G === null ? '' : inOre(G) ? 'nelle ' + nomeGiorno(G) + ' ' : nomeGiorno(G) === 'oggi' || nomeGiorno(G) === 'ieri' ? nomeGiorno(G) + ' ' : 'quel giorno ') + 'per questa scelta.</p>';
      h += '<div class="g12 mosaic vtop">' + S.grandi.map(function (x, i) { return nuvoletta(x, i, k); }).join('') +
        (k === 1 ? '<div class="vstat" style="--r:5deg"><b>' + S.tutte.length + '</b><span>' + (S.tutte.length === 1 ? 'notizia' : 'notizie') + '<br>' + (G === null ? PERIODO : nomeGiorno(G)) + '</span></div>' : '') + '</div>';
      if (S.medie.length) h += '<div class="vmid">' + S.medie.map(media).join('') + '</div>';
      if (S.righe.length) h += '<ol class="vrest">' + S.righe.map(riga).join('') + '</ol>';
      if (tipo === 'c') h = cinque(chiave) || h;
      vista.innerHTML = h; vista.hidden = false; casa.hidden = true; prepara(vista); frasi();
      pillole.forEach(function (p) { p.setAttribute('aria-pressed', String(!!tipo && p.getAttribute('data-fv') === chiave)); });
      var pezzi = []; if (G !== null) pezzi.push('g=' + (inOre(G) ? '24h' : G === OGGI ? 'oggi' : dataScritta(G))); if (F) pezzi.push(tipo + '=' + chiave);
      try { history.replaceState(history.state, '', '#' + pezzi.join('&')); } catch (e) {}
      vistaCambiata();
      if (scorri !== false) {   // solo un giorno o «24 ore», senza tema: si riparte dall'inizio della pagina; con un filtro, dall'inizio delle sue notizie
        if (!tipo) window.scrollTo(0, 0);
        else { var br = document.querySelector('.barra'); window.scrollTo(0, Math.max(0, vista.getBoundingClientRect().top + window.pageYOffset - (br ? br.getBoundingClientRect().bottom : 134) - 24)); }
      }
      segnaGiorno();
    }
    function tornaATutto(scorri) {
      rimettiRiquadri(); G = null; F = null;
      vista.hidden = true; vista.innerHTML = ''; casa.hidden = false;
      pillole.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
      vistaCambiata();
      if (scorri) window.scrollTo(0, 0);
      segnaGiorno();
    }
    /* Temi aperto senza pillola: i rettangoli della settimana o, con 24H, quelli delle ultime 36 ore (Manlio 14/12 e 26/12). Li scrive tutti e due pagine.py */
    function riquadri(ore) { var s = document.getElementById('rt-7'), o = document.getElementById('rt-24'); if (s && o) { s.hidden = ore; o.hidden = !ore; } }
    function rimettiRiquadri() { riquadri(false); }
    function insieme(scorri) {
      riquadri(true);
      F = null; vista.hidden = true; vista.innerHTML = ''; casa.hidden = false;
      pillole.forEach(function (p) { p.setAttribute('aria-pressed', 'false'); });
      try { history.replaceState(history.state, '', '#g=' + (inOre(G) ? '24h' : G === OGGI ? 'oggi' : dataScritta(G))); } catch (e) {}
      vistaCambiata();
      if (scorri) window.scrollTo(0, 0);
      segnaGiorno();
    }
    function inMenu() { var c = document.body.classList; return c.contains('m-tem'); }
    function ridisegna(scorri) {
      if (G !== null && !F && inMenu()) { insieme(scorri); return; }
      rimettiRiquadri();
      if (G === null && !F) tornaATutto(scorri); else mostra(F ? F[0] : '', F ? F[1] : '', scorri);
    }
    function premiPillola(p) {   // la pillola di un tema accende il suo filtro; se era già accesa lo spegne
      if (p.getAttribute('aria-pressed') === 'true') { F = null; ridisegna(true); }
      else mostra(p.getAttribute('data-fk'), p.getAttribute('data-fv'));
    }
    function giornoDaTesto(v) {   // '' = tutti, 'oggi', oppure AAAA-MM-GG (solo gli ultimi 7 giorni); undefined se non è una data
      if (!v) return null; if (v === '24h') return 'h'; if (v === '36h') return 'h'; if (v === 'oggi') return OGGI;   // '36h': vecchi indirizzi del tasto 36H (21/12)
      var t = Date.parse(v + 'T00:00:00Z'); if (isNaN(t)) return undefined;
      var g = Math.round(t / 864e5) + 719163; return (g > OGGI || g < OGGI - 6) ? null : g;
    }

    pillole.forEach(function (p) { p.addEventListener('click', function (e) { e.preventDefault(); premiPillola(p); }); });
    /* le voci del menù che portano a una sezione della prima pagina (Home): se c'è una vista filtrata, prima si toglie */
    tutti('.nastro a[data-s]').forEach(function (l) { l.addEventListener('click', function () { if (casa.hidden) tornaATutto(false); }); });
    var perU = {}; N.forEach(function (x) { perU[x.u] = x; });
    filtri = {
      premi: premiPillola,
      conta: function (u) { var x = perU[u]; return x && inOre(G) ? testateDelGiorno(x) : 0; },   // testate nelle 24/36 ore (per la cima)
      valore: function (u) { var x = perU[u]; return x ? filtri.conta(u) * fattoreEta(x) : 0; },
      rifai: function () { if (G !== null && !F) ridisegna(false); },
      giorno: function (v) { if (DI_UN_GIORNO) return; var g = giornoDaTesto(v); if (g === undefined) return; G = g; ridisegna(true); },
      applica: function (h) {   // rimette giorno e filtro scritti in un indirizzo (#g=oggi&c=mod): serve al tasto indietro
        var g = null, f = null;
        (h || '').slice(1).split('&').forEach(function (s) { var m = /^([gc])=([a-z0-9-]+)$/.exec(s); if (!m) return; if (m[1] === 'g') g = m[2]; else f = [m[1], m[2]]; });
        if (!DI_UN_GIORNO) { var g1 = g ? giornoDaTesto(g) : null; G = g1 === undefined ? null : g1; }
        F = f && document.querySelector('[data-fk="c"][data-fv="' + f[1] + '"]') ? f : null;
        ridisegna(false);
      }
    };

    /* all'apertura: l'indirizzo può già chiedere un giorno (#g=oggi) o un tema (#c=mod) */
    var chiesto = null, giornoChiesto = null;
    (location.hash || '').slice(1).split('&').forEach(function (s) { var m = /^([gc])=([a-z0-9-]+)$/.exec(s); if (!m) return; if (m[1] === 'g') giornoChiesto = m[2]; else chiesto = m; });
    if (giornoChiesto && !DI_UN_GIORNO) { var g0 = giornoDaTesto(giornoChiesto); if (g0 !== undefined) G = g0; }
    var pillola = chiesto && document.querySelector('[data-fk="' + chiesto[1] + '"][data-fv="' + chiesto[2] + '"]');
    if (pillola) mostra(chiesto[1], chiesto[2]); else if (G !== null) ridisegna(true);
    else vistaCambiata();   // nessun filtro: la cima si regola sulla pagina com'è
  }

  /* ------------------------------------------------------------ 6. solo sulla prima pagina: la barra delle classifiche e la striscia Ultim'ora
     Sulla prima pagina pagine.py scrive, sotto il menù nero, il posto della barra (button.clfb, vuoto). Nelle altre pagine non c'è,
     e allora non c'è nemmeno la striscia (Manlio 11/12: nelle altre pagine la barra «fa solo confusione»). */
  var barraClassifiche = document.querySelector('.clfb');

  /* Le classifiche dei modelli (Manlio 10/12): la barra che scorre sotto il menù nero e, con un clic, la finestra
     grande per sfogliarle con un menù a sinistra. Legge classifiche.json, un elenco di classifiche:
     {"k": chiave, "n": nome, "g": "t" (test: gli indici di Epoch AI e Artificial Analysis, Manlio 13/12) | "v" (voti, LM Arena) | "u" (uso, OpenRouter),
      "b": etichetta nella barra (se manca: il nome), "a": avviso in un riquadro sopra la spiegazione (Manlio 13/12: OpenRouter non è l'uso nel mondo), "sp": spiegazione, "h": [3 intestazioni],
      "c": [{"n": pillola, "r": [[nome, sotto, valore per la barretta, testo, testo a destra], ...]}], "f": "Fonte|link|testo del link|resto",
      "z": 1 = barretta da zero, "p": 1 = nella barra mostra la seconda pillola}.
     Il file lo aggiorna ogni ora il lavoro gratuito .github/classifiche/ nel repo del sito. Se manca, la barra non compare.
     La riga «Fonte: …» sotto ogni tabella è un obbligo delle licenze delle fonti (CC BY 4.0, e la citazione di Artificial Analysis): non toglierla.
     Il posto della barra è già nella pagina: se le classifiche non arrivano, si toglie. */
  function classifiche() {
    var b = barraClassifiche;
    leggi('classifiche.json?t=' + Math.floor(Date.now() / 6e5)).then(function (A) {
    if (!A || !A.length) { b.remove(); return; }
    var sez = A[0].k, sub = 0, velo, menu, foglio, chiudi;
    function trova(k) { for (var i = 0; i < A.length; i++) if (A[i].k === k) return A[i]; }
    function predef(s) { return s.p && s.c.length > 1 ? 1 : 0; }
    // la barra: i primi tre di alcune classifiche, due volte di fila per farla girare senza salti
    var et = el('span', 'clf-et'); et.appendChild(el('i', '', '▲')); et.firstChild.style.fontStyle = 'normal'; et.appendChild(el('span', '', 'Classifiche'));
    var fin = el('span', 'clf-fin'), giro = el('span', 'clf-giro'); fin.appendChild(giro); b.appendChild(et); b.appendChild(fin);
    var ordine = ['eci', 'usati', 'text', 'aa', 'crescita', 'webdev', 'app', 'text_to_image', 'text_to_video', 'case', 'search'];
    for (var volta = 0; volta < 2; volta++) ordine.forEach(function (k) {
      var s = trova(k); if (!s) return; var u = s.g === 'u', c = s.c[predef(s)];
      var v = el('span', 'clf-v'); v.setAttribute('data-k', k); v.appendChild(el('b', '', s.b || (u ? s.n : 'Più votati · ' + s.n)));
      c.r.slice(0, 3).forEach(function (x, i) { var p = el('span', '', (i + 1) + '° '); p.appendChild(el('em', '', x[0])); p.appendChild(document.createTextNode(' ')); p.appendChild(el('small', '', u ? x[4] : x[3])); v.appendChild(p); });
      giro.appendChild(v);
    });
    function costruisci() {
      velo = el('div', 'clfv'); var box = el('div', 'clf-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Le classifiche dei modelli');
      var testa = el('div', 'clf-testa'); testa.appendChild(el('h2', '', 'Le classifiche dei modelli')); chiudi = el('button', 'clf-chiudi', '× chiudi'); chiudi.type = 'button'; testa.appendChild(chiudi);
      var corpo = el('div', 'clf-corpo'); menu = el('nav', 'clf-menu'); menu.setAttribute('aria-label', 'Classifiche'); foglio = el('div', 'clf-vista');
      corpo.appendChild(menu); corpo.appendChild(foglio); box.appendChild(testa); box.appendChild(corpo); velo.appendChild(box); document.body.appendChild(velo);
      chiudi.addEventListener('click', chiudila); velo.addEventListener('click', function (e) { if (e.target === velo) chiudila(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && velo.classList.contains('su')) chiudila(); });
    }
    function voce(s) {
      var x = el('button', '', s.n); x.type = 'button'; x.setAttribute('aria-current', s.k === sez ? 'true' : 'false');
      x.addEventListener('click', function () { sez = s.k; sub = predef(s); fai_menu(); fai_vista(); }); return x;
    }
    function fai_menu() {
      menu.textContent = '';
      [['t', 'I test', 'indici indipendenti · Epoch AI, Artificial Analysis'], ['v', 'I più votati', 'dalle persone · LM Arena'], ['u', 'I più usati su OpenRouter', 'solo chi passa da OpenRouter · non è l\'uso nel mondo']].forEach(function (g) {
        var q = A.filter(function (s) { return s.g === g[0]; }); if (!q.length) return;
        var h = el('h3', '', g[1]); h.appendChild(el('small', '', g[2])); menu.appendChild(h); q.forEach(function (s) { menu.appendChild(voce(s)); });
      });
      var qui = menu.querySelector('[aria-current=true]'); if (qui && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = qui.offsetLeft - 40;
    }
    function fai_vista() {
      var s = trova(sez), c = s.c[sub] || s.c[0]; foglio.textContent = '';
      foglio.appendChild(el('h4', '', s.n)); if (s.a) foglio.appendChild(el('p', 'clf-av', s.a)); foglio.appendChild(el('p', 'clf-sp', s.sp));
      if (s.c.length > 1) { var p = el('div', 'clf-sotto'); s.c.forEach(function (x, i) { var y = el('button', '', x.n); y.type = 'button'; y.setAttribute('aria-pressed', i === sub ? 'true' : 'false'); y.addEventListener('click', function () { sub = i; fai_vista(); }); p.appendChild(y); }); foglio.appendChild(p); }
      var vv = c.r.map(function (r) { return r[2]; }), mx = Math.max.apply(null, vv), ul = Math.min.apply(null, vv), mn = s.z ? 0 : ul - (mx - ul) * .35;
      var t = el('table'), th = el('tr'); [['', 'p'], [s.h[0], 'm'], [s.h[1], 's'], [s.h[2], 'n']].forEach(function (h) { th.appendChild(el('th', h[1], h[0])); });
      var thead = el('thead'); thead.appendChild(th); t.appendChild(thead); var tb = el('tbody');
      c.r.forEach(function (r, i) {
        var tr = el('tr'); tr.appendChild(el('td', 'p', i + 1)); var m = el('td', 'm'); m.appendChild(el('b', '', r[0])); if (r[1]) m.appendChild(el('span', '', r[1])); tr.appendChild(m);
        var sd = el('td', 's'), d = el('div'), tr1 = el('i'), u = el('u'); u.style.width = Math.max(3, (r[2] - mn) / ((mx - mn) || 1) * 100) + '%'; tr1.appendChild(u); d.appendChild(tr1); d.appendChild(document.createTextNode(r[3])); sd.appendChild(d); tr.appendChild(sd);
        tr.appendChild(el('td', 'n', r[4])); tb.appendChild(tr);
      });
      t.appendChild(tb); foglio.appendChild(t);
      var q = s.f.split('|'), f = el('p', 'clf-fonte'); f.appendChild(document.createTextNode('Fonte: ' + q[0] + ' ('));
      var l = el('a', '', q[2]); l.href = q[1]; l.target = '_blank'; l.rel = 'noopener'; f.appendChild(l); f.appendChild(document.createTextNode(')' + (q[3] || ''))); foglio.appendChild(f);
    }
    function apri(k) {
      if (!velo) costruisci();
      if (k && trova(k)) { sez = k; sub = predef(trova(k)); }
      velo.classList.add('su'); document.documentElement.style.overflow = 'hidden'; fai_menu(); fai_vista(); velo.scrollTop = 0; chiudi.focus();
    }
    function chiudila() { velo.classList.remove('su'); document.documentElement.style.overflow = ''; b.focus(); }
    b.addEventListener('click', function (e) { var v = e.target.closest ? e.target.closest('.clf-v') : null; apri(v ? v.getAttribute('data-k') : null); });
    });
  }

  /* La striscia Ultim'ora (Manlio 9/12: si chiama «Ultim'ora», non «Breaking News»). Legge breaking.json:
     {"t": titolo, "r": riassunto, "n": testate, "ar": [[testata, titolo originale, link], ...], "fino": "AAAA-MM-GGTHH:MMZ"}.
     Niente striscia se il file è vuoto, se manca o se è scaduto («fino»). Il giro del sito pubblica un breaking.json vuoto:
     così la striscia sparisce quando la notizia entra nella classifica. Va sotto il nastro nero, solo sulla prima pagina.
     Un clic NON porta a un sito: la striscia si apre sul posto con il riassunto e l'elenco degli articoli (Manlio 9/12). */
  function ultimora() {
    leggi('breaking.json?t=' + Date.now(), true).then(function (b) {
    if (!b || !b.t || !b.fino || new Date(b.fino) < new Date()) return;
    var ar = (b.ar || []).filter(function (a) { return a && a[2] && /^https?:/.test(a[2]); });
    if (!ar.length && b.u) ar = [['', b.t, b.u]];
    var d = el('div', 'brk'), box = el('div', 'box');
    var testa = el('button', 'testa'); testa.type = 'button'; testa.setAttribute('aria-expanded', 'false');
    testa.appendChild(el('span', 'et', 'Ultim\'ora'));
    testa.appendChild(el('span', 'tt', b.t));
    var n = b.n || ar.length;
    if (n > 1) { var nn = el('span', 'nn', n); nn.appendChild(el('small', '', 'fonti')); testa.appendChild(nn); }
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
    });
  }

  /* ------------------------------------------------------------ 7. l'elenco giorno per giorno e le pagine del giorno */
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
    leggi('giorni.json?t=' + Date.now(), true).then(function (J) {
      if (!J || !J.giorni || !J.giorni.length) return; cal.min = J.giorni[0]; cal.max = J.giorni[J.giorni.length - 1];
      var spenta = document.getElementById('g-dopo');
      if (spenta && J.giorni.indexOf(spenta.getAttribute('data-href').slice(7, 17)) > -1) {
        var a = document.createElement('a'); a.className = 'gfr'; a.href = spenta.getAttribute('data-href'); a.textContent = spenta.getAttribute('data-l'); a.title = 'Il giorno dopo';
        spenta.parentNode.replaceChild(a, spenta);
      }
    });
  })();

  /* ------------------------------------------------------------ 8. gli strumenti e le guide (Manlio 25/12)
     Le schede sono già scritte nelle pagine (strumenti/strumenti.py). Qui: i filtri del catalogo, le schede trovate dalla ricerca, il tasto «Copia». */
  function parole(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean); }
  function tieni(dove, buona) {   // lascia in vista le schede buone e i gruppi che ne hanno almeno una; ritorna quante
    var n = 0;
    tutti('.st-c', dove).forEach(function (c) { var si = buona(c); c.hidden = !si; n += si; });
    tutti('.st-gruppo', dove).concat(dove.matches && dove.matches('.st-gruppo') ? dove : []).forEach(function (g) { g.hidden = !g.querySelector('.st-c:not([hidden])'); });
    return n;
  }
  function contiene(c, P) { var t = ' ' + parole(c.getAttribute('data-t')).join(' '); return P.every(function (p) { return t.indexOf(' ' + p) > -1; }); }
  /* strumenti.html: il lavoro scelto sta nell'indirizzo (#fare=video), così «indietro» torna al precedente e un link può portare già a un lavoro.
     I tasti dei lavori stanno sotto il nastro (26/12): qui scelgono senza cambiare pagina, e un secondo tocco sullo stesso lo spegne. */
  var catalogo = document.getElementById('strumenti');
  if (catalogo) (function () {
    var lavori = tutti('.st-lav [data-fare]');
    function mostra() {
      var fare = new URLSearchParams(location.hash.slice(1)).get('fare') || '', scelti = null;
      lavori.forEach(function (b) {   // un tasto può raccogliere più lavori: «Testi» si accende anche con gli indirizzi di prima (#fare=tradurre)
        var suoi = b.getAttribute('data-lavori').split(' '), acceso = !!fare && (b.getAttribute('data-fare') === fare || suoi.indexOf(fare) > -1);
        b.setAttribute('aria-pressed', String(acceso)); if (acceso) scelti = suoi;
      });
      var altra = catalogo.querySelector('.pe-t a:not([aria-current])'); if (altra) altra.hash = fare ? 'fare=' + fare : '';
      tieni(catalogo, function (c) { return !scelti || c.getAttribute('data-l').split(' ').some(function (l) { return scelti.indexOf(l) > -1; }); });
    }
    lavori.forEach(function (b) { b.addEventListener('click', function (e) {
      e.preventDefault();
      var fare = b.getAttribute('aria-pressed') === 'true' ? '' : b.getAttribute('data-fare');
      history.pushState(null, '', location.pathname + (fare ? '#fare=' + fare : '')); mostra(); window.scrollTo(0, 0);
    }); });
    window.addEventListener('popstate', mostra); window.addEventListener('hashchange', mostra); mostra();
  })();
  /* cerca.html: sopra le notizie, gli strumenti che hanno le parole cercate */
  var trovati = document.getElementById('trovati'), casella = document.getElementById('q');
  if (trovati && casella) (function () {
    function cerca() { var P = parole(casella.value); tieni(trovati, function (c) { return P.length > 0 && casella.value.trim().length > 1 && contiene(c, P); }); }
    casella.addEventListener('input', cerca); window.addEventListener('popstate', cerca);
    if (!casella.value) casella.value = new URLSearchParams(location.search).get('q') || '';
    cerca();
  })();
  /* i modelli (Manlio 26/12): modelli.html (un rettangolo per casa) e la pagina di un modello, già scritte per intero da modelli/modelli.py. Ogni scelta sta
     nell'indirizzo, così «indietro» la disfa: p il prodotto · g=24h le ultime 36 ore · s la notizia aperta (una alla volta) · altri la seconda fila di tasti ·
     t e i gli elenchi allungati. Con un prodotto o con «24H» restano solo le notizie giuste, e lo stile rimette in file piene quelle con l'immagine. */
  var modelli = document.querySelector('.mo');
  if (modelli) (function () {
    var griglia = modelli.querySelector('.mo-gn'), grandi = griglia ? tutti('.mo-n', griglia) : [], altre = tutti('.mo-l .mo-n'), tastoAltri = document.querySelector('.mo-altri');
    var barra = document.querySelector('.barra'), APERTI = tastoAltri.getAttribute('aria-expanded'), aperta = '';
    tutti('i[data-svg]', modelli).forEach(metti);
    function scelte() { return new URLSearchParams(location.hash.slice(1)); }
    function vai(voce, valore, passo) {
      var q = scelte(); if (valore) q.set(voce, valore); else q.delete(voce);
      if (voce === 'p' || voce === 'g') q.delete('s');   // cambiando scelta si richiude la notizia
      history.replaceState({ y: window.pageYOffset }, '');
      history[passo === false ? 'replaceState' : 'pushState'](null, '', '#' + q);
      mostra();
    }
    function apri(n, si) {
      n.classList.toggle('su', si);
      var b = n.querySelector('.mo-b'); if (b) { b.textContent = si ? 'Chiudi' : 'Leggi tutto'; b.setAttribute('aria-expanded', String(si)); }
    }
    function mostra() {
      var q = scelte(), p = q.get('p') || '', ore = q.get('g') === '24h', s = q.get('s') || '', filtro = !!p || ore, da = +modelli.getAttribute('data-ora') - 2160;
      function buona(n) { return (!p || (n.getAttribute('data-p') || '').split(' ').indexOf(p) > -1) && (!ore || +n.getAttribute('data-h') >= da); }
      segnaGiorno();
      tastoAltri.setAttribute('aria-expanded', q.has('altri') ? String(q.get('altri') === '1') : APERTI);
      var chiusi = tastoAltri.getAttribute('aria-expanded') !== 'true'; document.getElementById('mo-altri').hidden = chiusi; tastoAltri.querySelector('i').textContent = chiusi ? '+' : '−';
      if (!griglia) { document.getElementById('mo-mese').hidden = ore; document.getElementById('mo-ore').hidden = !ore; return; }
      var breve = modelli.querySelector('.mo-m'); if (breve) breve.hidden = filtro;   // il mese in poche righe
      tutti('#sotto [data-p]').forEach(function (a) { a.setAttribute('aria-pressed', String(a.getAttribute('data-p') === p)); });
      tutti('#sotto [data-di]').forEach(function (l) { l.hidden = l.getAttribute('data-di') !== p; });
      var G = grandi.filter(buona); grandi.forEach(function (n) { if (G.indexOf(n) < 0) n.remove(); }); G.forEach(function (n) { griglia.appendChild(n); });
      altre.forEach(function (n) { n.hidden = !buona(n); });
      var tutte = filtro || q.has('t') || altre.some(function (n) { return n.getAttribute('data-s') === s && n.closest('[data-dopo]'); });
      tutti('.mo-g').forEach(function (g) { g.hidden = !g.querySelector('.mo-n:not([hidden])') || (g.hasAttribute('data-dopo') && !tutte); });
      var elenco = modelli.querySelector('.mo-l'), impara = modelli.querySelector('.mo>.imp'), restano = altre.some(buona);
      if (elenco) elenco.hidden = !restano;
      if (impara) impara.hidden = filtro;
      tutti('.mo-piu').forEach(function (b) { b.hidden = q.has(b.getAttribute('data-piu')) || (b.getAttribute('data-piu') === 't' && tutte); });
      modelli.querySelector('.mo-vuota').hidden = G.length > 0 || restano;
      if (s !== aperta) { grandi.concat(altre).forEach(function (n) { var k = n.getAttribute('data-s'); if (k === s || k === aperta) apri(n, k === s); }); aperta = s; }
    }
    function dove(n) { return n.getBoundingClientRect().top; }
    function ferma() {   // quanto è alto il menù che resta in vista: la barra, la fascia gialla o, sul telefono, la sua riga
      var f = document.getElementById('gial') || barra; return getComputedStyle(f).position === 'sticky' ? f.offsetHeight : f === barra ? 0 : 52;
    }
    function scendi(y, liscio) { window.scrollTo({ top: Math.max(0, y), behavior: liscio ? 'smooth' : 'instant' }); }
    function porta(n, liscio) { scendi(dove(n) + window.pageYOffset - ferma() - 16, liscio); }

    modelli.addEventListener('click', function (e) {
      var piu = e.target.closest('.mo-piu'); if (piu) return vai(piu.getAttribute('data-piu'), '1', false);
      var riga = e.target.closest('.mo-m a'); if (riga) {   // una riga del mese porta alla sua notizia, più sotto
        e.preventDefault(); var kk = riga.hash.slice(3), sua = grandi.concat(altre).filter(function (n) { return n.getAttribute('data-s') === kk; })[0];
        vai('s', kk); if (sua) porta(sua); return;
      }
      var n = e.target.closest('.mo-n'), a = e.target.closest('a'); if (!n || e.target.closest('.mo-a, .impara, .im-giu') || (a && !/^#/.test(a.getAttribute('href')))) return;
      if (window.getSelection && String(window.getSelection())) return;   // sta copiando un pezzo di testo
      e.preventDefault();
      var k = n.getAttribute('data-s'), y = dove(n); vai('s', k === aperta ? '' : k);
      scendi(window.pageYOffset + dove(n) - y);   // se sopra se n'è chiusa un'altra, la pagina non salta
      if (!SENZA_MOUSE && n.closest('.mo-gn') && aperta === k) porta(n, true);
    });
    [barra, document.querySelector('.bsub')].forEach(function (b) { if (b) b.addEventListener('click', function (e) {
      var p = e.target.closest('#sotto [data-p]'), g = e.target.closest('.og [data-og]');
      if (p) { e.preventDefault(); var k = p.getAttribute('data-p'); vai('p', k === scelte().get('p') ? '' : k); scendi(0); }
      else if (g) { vai('g', g.getAttribute('data-og')); scendi(0); }
      else if (e.target.closest('.mo-altri')) vai('altri', tastoAltri.getAttribute('aria-expanded') === 'true' ? '0' : '1');
    }); });
    history.scrollRestoration = 'manual';
    window.addEventListener('pagehide', function () { history.replaceState({ y: window.pageYOffset }, ''); });
    window.addEventListener('popstate', function (e) { mostra(); scendi(e.state ? e.state.y : 0); });
    var y = history.state && history.state.y; mostra();
    var qui = aperta && grandi.concat(altre).filter(function (n) { return n.getAttribute('data-s') === aperta; })[0];
    if (y != null) scendi(y); else if (qui) porta(qui);
  })();
  /* le guide ai modelli (Manlio 1/1/2027; modelli/guide.py). La parte aperta sta nell'indirizzo (#capire). Sul telefono, scelta una casa, la fila delle case è chiusa
     e la riapre «Cambia modello»; quando la fascia gialla esce dallo schermo resta una riga che dice dove sei */
  var fascia = document.getElementById('gial'), guida = document.getElementById('guida');
  if (fascia) (function () {
    var mini = document.querySelector('.g-mini'), scritta = mini.querySelector('strong'), cambia = fascia.querySelector('.gt-c'), caselle = tutti('.gv a', fascia), fila = document.getElementById('r-mod');
    cambia.addEventListener('click', function () { fila.classList.remove('chiusa'); cambia.setAttribute('aria-expanded', 'true'); window.scrollTo(0, 0); });
    mini.querySelector('button').addEventListener('click', function () { window.scrollTo(0, fascia.getBoundingClientRect().top + window.pageYOffset); });
    if (window.IntersectionObserver) new IntersectionObserver(function (v) { var e = v[v.length - 1]; mini.hidden = e.isIntersecting || e.boundingClientRect.top > 0; }).observe(fascia);
    if (!guida) return;   // la pagina con tutte le notizie: le caselle sono link
    tutti('i[data-svg]', guida).forEach(metti);
    var parti = tutti('[data-v]', guida), altri = document.querySelector('.mo-altri'), dueFile = document.getElementById('mo-altri');
    if (altri) altri.addEventListener('click', function () { var apre = dueFile.hidden; dueFile.hidden = !apre; altri.setAttribute('aria-expanded', String(apre)); altri.querySelector('i').textContent = apre ? '−' : '+'; });
    function apri(su) {
      var v = location.hash.slice(1); if (!parti.some(function (p) { return p.getAttribute('data-v') === v; })) v = 'notizie';
      parti.forEach(function (p) { p.hidden = p.getAttribute('data-v') !== v; });
      caselle.forEach(function (a) { if (a.getAttribute('data-g') === v) { a.setAttribute('aria-current', 'page'); scritta.textContent = scritta.getAttribute('data-nome') + ': ' + a.querySelector('b').textContent; } else a.removeAttribute('aria-current'); });
      if (su) { var y = fascia.offsetTop; if (getComputedStyle(fascia).position === 'sticky') y = document.querySelector('.barra').offsetHeight; if (window.pageYOffset > y) window.scrollTo(0, y); }
    }
    caselle.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); apri(true); }); });
    window.addEventListener('popstate', function () { apri(false); }); window.addEventListener('hashchange', function () { apri(false); }); apri(false);
  })();
  /* le imprese (Manlio 1/1/2027): i tasti dei lavori scelgono qui come nel catalogo; «Copia la frase» */
  var imprese = document.getElementById('imprese');
  if (imprese) (function () {
    var tastiFare = tutti('.st-lav [data-fare]');
    function mostra() {
      var fare = new URLSearchParams(location.hash.slice(1)).get('fare') || '';
      tastiFare.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fare') === fare)); });
      tutti('[data-v]', imprese).forEach(function (n) { n.hidden = !!fare && n.getAttribute('data-v') !== fare; });
      var altra = imprese.querySelector('.pe-t a:not([aria-current])'); if (altra) altra.hash = fare ? 'fare=' + fare : '';
    }
    tastiFare.forEach(function (b) { b.addEventListener('click', function (e) {
      e.preventDefault(); var fare = b.getAttribute('aria-pressed') === 'true' ? '' : b.getAttribute('data-fare');
      history.pushState(null, '', location.pathname + (fare ? '#fare=' + fare : '')); mostra(); window.scrollTo(0, 0);
    }); });
    imprese.addEventListener('click', function (e) {
      var b = e.target.closest('details button'); if (!b) return; var p = b.previousElementSibling;
      function torna(t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copia la frase'; }, 2500); }
      function scegli() { var r = document.createRange(), s = getSelection(); r.selectNodeContents(p); s.removeAllRanges(); s.addRange(r); torna('Selezionata: ora copiala'); }
      if (navigator.clipboard) navigator.clipboard.writeText(p.textContent).then(function () { torna('Copiata'); }, scegli); else scegli();
    });
    window.addEventListener('popstate', mostra); window.addEventListener('hashchange', mostra); mostra();
  })();
  /* «Impara a usarlo» in fondo a una notizia di lancio (Manlio 26/12): il tasto rosso porta giù */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.im-giu'); if (b) b.closest('article').querySelector('.impara').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  /* le guide: «Copia» mette il testo negli appunti */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.st-copia button'); if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.nextElementSibling.textContent).then(function () { b.textContent = 'Copiato'; setTimeout(function () { b.textContent = 'Copia'; }, 1800); }, function () {});
  });

  /* ------------------------------------------------------------ 9. all'apertura */
  /* l'indirizzo può già chiedere la pagina d'insieme dei temi: #tem (dall'elenco) la apre, #c=… apre anche la sua tendina */
  var indirizzo = location.hash;
  if (/[#&](a=|p=[a-z]+-|mod$)/.test(indirizzo) && filtrabile) location.replace('modelli.html');   // indirizzi di prima del 26/12
  // nelle pagine Sviluppo (Manlio 20/12) e Modelli (26/12) la riga dei Temi resta aperta, col suo tasto acceso
  modo(/(^|[#&])(c=|tem$)/.test(indirizzo) || document.querySelector('#r-tem [aria-current]') ? 'tem' : null);
  if (indirizzo === '#tem') { try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  segnaGiorno(); window.addEventListener('hashchange', segnaGiorno);
  /* i dati e i riassunti si chiedono subito, insieme; ognuno fa la sua parte quando arriva */
  if (!modelli) leggi(FILE_DATI).then(function (D) { if (D) avvia(D); });   // le pagine dei modelli hanno già tutto scritto dentro
  if (!modelli && !document.body.classList.contains('pcerca')) leggi('riassunti.json').then(function (J) { if (J) { R = J; riassumi(document); if (filtriFrasi) filtriFrasi(); } });
  if (barraClassifiche) { classifiche(); ultimora(); }
  /* i voti di Manlio: voti.js si carica solo sul browser dove li ha accesi (aprendo una volta il sito con #voto-manlio) */
  try {
    if (/^#voto-(manlio|esci)$/.test(indirizzo) || localStorage.getItem('aig-voto') === '1') document.head.appendChild(el('script')).src = 'voti.js';
  } catch (e) {}
})();
