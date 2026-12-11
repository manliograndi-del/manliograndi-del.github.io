/* AIgregatore · le classifiche dei modelli (Manlio 10/12): la barra che scorre sotto il menù nero e, con un clic, la finestra
   grande per sfogliarle con un menù a sinistra. Legge classifiche.json, un elenco di classifiche:
   {"k": chiave, "n": nome, "g": "v" (voti, LM Arena) | "u" (uso, OpenRouter), "sp": spiegazione, "h": [3 intestazioni],
    "c": [{"n": pillola, "r": [[nome, sotto, valore per la barretta, testo, testo a destra], ...]}], "f": "Fonte|link|testo del link|resto",
    "z": 1 = barretta da zero, "p": 1 = nella barra mostra la seconda pillola}.
   Il file lo aggiorna ogni ora il lavoro gratuito .github/classifiche/ nel repo del sito. Se manca, la barra non compare.
   La riga «Fonte: …» sotto ogni tabella è un obbligo della licenza CC BY 4.0 delle due fonti: non toglierla. */
(function () {
  // solo sulla prima pagina (Manlio 11/12: nelle altre pagine «fa solo confusione»)
  var barra = document.querySelector('.barra'); if (!window.fetch || !barra || !/(\/|index\.html)$/.test(location.pathname)) return;
  function E(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var b = E('button', 'clfb'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', 'Apri le classifiche dei modelli');
  barra.parentNode.insertBefore(b, barra.nextSibling);   // subito, vuota: così la striscia Ultim'ora si mette sotto di lei
  fetch('classifiche.json?t=' + Math.floor(Date.now() / 6e5)).then(function (r) { return r.ok ? r.json() : null; }).then(function (A) {
    if (!A || !A.length) { b.remove(); return; }
    var sez = A[0].k, sub = 0, velo, menu, vista, chiudi;
    function trova(k) { for (var i = 0; i < A.length; i++) if (A[i].k === k) return A[i]; }
    function predef(s) { return s.p && s.c.length > 1 ? 1 : 0; }
    // la barra: i primi tre di alcune classifiche, due volte di fila per farla girare senza salti
    var et = E('span', 'clf-et'); et.appendChild(E('i', '', '▲')); et.firstChild.style.fontStyle = 'normal'; et.appendChild(E('span', '', 'Classifiche'));
    var fin = E('span', 'clf-fin'), giro = E('span', 'clf-giro'); fin.appendChild(giro); b.appendChild(et); b.appendChild(fin);
    var ordine = ['usati', 'text', 'crescita', 'webdev', 'app', 'text_to_image', 'text_to_video', 'case', 'search'];
    for (var volta = 0; volta < 2; volta++) ordine.forEach(function (k) {
      var s = trova(k); if (!s) return; var u = s.g === 'u', c = s.c[predef(s)];
      var v = E('span', 'clf-v'); v.setAttribute('data-k', k); v.appendChild(E('b', '', u ? s.n : 'Più votati · ' + s.n));
      c.r.slice(0, 3).forEach(function (x, i) { var p = E('span', '', (i + 1) + '° '); p.appendChild(E('em', '', x[0])); p.appendChild(document.createTextNode(' ')); p.appendChild(E('small', '', u ? x[4] : x[3])); v.appendChild(p); });
      giro.appendChild(v);
    });
    function costruisci() {
      velo = E('div', 'clfv'); var box = E('div', 'clf-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Le classifiche dei modelli');
      var testa = E('div', 'clf-testa'); testa.appendChild(E('h2', '', 'Le classifiche dei modelli')); chiudi = E('button', 'clf-chiudi', '× chiudi'); chiudi.type = 'button'; testa.appendChild(chiudi);
      var corpo = E('div', 'clf-corpo'); menu = E('nav', 'clf-menu'); menu.setAttribute('aria-label', 'Classifiche'); vista = E('div', 'clf-vista');
      corpo.appendChild(menu); corpo.appendChild(vista); box.appendChild(testa); box.appendChild(corpo); velo.appendChild(box); document.body.appendChild(velo);
      chiudi.addEventListener('click', chiudila); velo.addEventListener('click', function (e) { if (e.target === velo) chiudila(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && velo.classList.contains('su')) chiudila(); });
    }
    function voce(s) {
      var x = E('button', '', s.n); x.type = 'button'; x.setAttribute('aria-current', s.k === sez ? 'true' : 'false');
      x.addEventListener('click', function () { sez = s.k; sub = predef(s); fai_menu(); fai_vista(); }); return x;
    }
    function fai_menu() {
      menu.textContent = '';
      [['v', 'I più votati', 'dalle persone · LM Arena'], ['u', 'I più usati', 'dati d\'uso · OpenRouter']].forEach(function (g) {
        var q = A.filter(function (s) { return s.g === g[0]; }); if (!q.length) return;
        var h = E('h3', '', g[1]); h.appendChild(E('small', '', g[2])); menu.appendChild(h); q.forEach(function (s) { menu.appendChild(voce(s)); });
      });
      var qui = menu.querySelector('[aria-current=true]'); if (qui && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = qui.offsetLeft - 40;
    }
    function fai_vista() {
      var s = trova(sez), c = s.c[sub] || s.c[0]; vista.textContent = '';
      vista.appendChild(E('h4', '', s.n)); vista.appendChild(E('p', 'clf-sp', s.sp));
      if (s.c.length > 1) { var p = E('div', 'clf-sotto'); s.c.forEach(function (x, i) { var y = E('button', '', x.n); y.type = 'button'; y.setAttribute('aria-pressed', i === sub ? 'true' : 'false'); y.addEventListener('click', function () { sub = i; fai_vista(); }); p.appendChild(y); }); vista.appendChild(p); }
      var vv = c.r.map(function (r) { return r[2]; }), mx = Math.max.apply(null, vv), ul = Math.min.apply(null, vv), mn = s.z ? 0 : ul - (mx - ul) * .35;
      var t = E('table'), th = E('tr'); [['', 'p'], [s.h[0], 'm'], [s.h[1], 's'], [s.h[2], 'n']].forEach(function (h) { th.appendChild(E('th', h[1], h[0])); });
      var thead = E('thead'); thead.appendChild(th); t.appendChild(thead); var tb = E('tbody');
      c.r.forEach(function (r, i) {
        var tr = E('tr'); tr.appendChild(E('td', 'p', i + 1)); var m = E('td', 'm'); m.appendChild(E('b', '', r[0])); if (r[1]) m.appendChild(E('span', '', r[1])); tr.appendChild(m);
        var sd = E('td', 's'), d = E('div'), tr1 = E('i'), u = E('u'); u.style.width = Math.max(3, (r[2] - mn) / ((mx - mn) || 1) * 100) + '%'; tr1.appendChild(u); d.appendChild(tr1); d.appendChild(document.createTextNode(r[3])); sd.appendChild(d); tr.appendChild(sd);
        tr.appendChild(E('td', 'n', r[4])); tb.appendChild(tr);
      });
      t.appendChild(tb); vista.appendChild(t);
      var q = s.f.split('|'), f = E('p', 'clf-fonte'); f.appendChild(document.createTextNode('Fonte: ' + q[0] + ' ('));
      var l = E('a', '', q[2]); l.href = q[1]; l.target = '_blank'; l.rel = 'noopener'; f.appendChild(l); f.appendChild(document.createTextNode(')' + (q[3] || ''))); vista.appendChild(f);
    }
    function apri(k) {
      if (!velo) costruisci();
      if (k && trova(k)) { sez = k; sub = predef(trova(k)); }
      velo.classList.add('su'); document.documentElement.style.overflow = 'hidden'; fai_menu(); fai_vista(); velo.scrollTop = 0; chiudi.focus();
    }
    function chiudila() { velo.classList.remove('su'); document.documentElement.style.overflow = ''; b.focus(); }
    b.addEventListener('click', function (e) { var v = e.target.closest ? e.target.closest('.clf-v') : null; apri(v ? v.getAttribute('data-k') : null); });
  }).catch(function () { b.remove(); });
})();
