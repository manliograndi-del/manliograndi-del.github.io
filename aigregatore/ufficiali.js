/* Pagine ufficiali dei modelli (Manlio, 29/11/2026): quando nel menu «Modelli +» si sceglie un modello,
   in fondo alla fila delle pillole (Manlio 2/12) compaiono «Usa ↗», «Blog ↗» e, dove c'è, «Release ↗» (Manlio, 29/11 14:41).
   File a parte: app.js non cambia. Elenco e controlli dei link: aigregatore/pagine-ufficiali/pagine-ufficiali.csv */
(function () {
  var U = {
    openai:     ['ChatGPT', 'https://chatgpt.com/', 'https://openai.com/news/',               'https://help.openai.com/en/articles/6825453-chatgpt-release-notes'],
    google:     ['Gemini', 'https://gemini.google.com/', 'https://blog.google/products/gemini/',   'https://gemini.google/release-notes/'],
    anthropic:  ['Claude', 'https://claude.ai/', 'https://www.anthropic.com/news',         'https://support.claude.com/en/articles/12138966-release-notes'],
    nvidia:     ['i modelli Nvidia', 'https://build.nvidia.com/', 'https://blogs.nvidia.com/',              ''],
    amazon:     ['Amazon (Alexa+)', 'https://www.amazon.it/alexaplus', 'https://www.aboutamazon.com/news/innovation-at-amazon', 'https://aws.amazon.com/new/'],
    meta:       ['Meta AI', 'https://www.meta.ai/', 'https://ai.meta.com/blog/',              ''],
    microsoft:  ['Copilot', 'https://copilot.microsoft.com/', 'https://microsoft.ai/blog/',             ''],
    apple:      ['Apple Intelligence', 'https://www.apple.com/it/apple-intelligence/', 'https://www.apple.com/it/newsroom/',     ''],
    qwen:       ['Qwen', 'https://chat.qwen.ai/', 'https://qwen.ai/research',               ''],
    perplexity: ['Perplexity', 'https://www.perplexity.ai/', 'https://www.perplexity.ai/hub',          'https://www.perplexity.ai/changelog'],
    grok:       ['Grok', 'https://grok.com/', 'https://x.ai/news',                      'https://docs.x.ai/developers/release-notes'],
    deepseek:   ['DeepSeek', 'https://chat.deepseek.com/', 'https://api-docs.deepseek.com/updates/', '']
  };
  window.UFFICIALI = U;   // li usa anche il sottomenù dei prodotti (app.js, 11/12)
  var menu = document.getElementById('r-mod');
  if (!menu || !window.MutationObserver) return;
  function a(href, testo, cls, tit) { return '<a' + (cls ? ' class="' + cls + '"' : '') + ' title="' + tit + '" href="' + href + '" target="_blank" rel="noopener">' + testo + ' <span aria-hidden="true">↗</span></a>'; }
  function metti() {
    var p = menu.querySelector('[data-fk="a"][aria-pressed="true"]'), sigla = p && p.getAttribute('data-fv'), c = menu.querySelector('.uff');
    if (document.getElementById('sotto')) { if (c) c.parentNode.removeChild(c); return; }   // col sottomenù i link stanno nella sua fila (Manlio 11/12)
    if (c && c.getAttribute('data-per') === sigla && c.previousElementSibling === p.parentNode) return;
    if (c) c.parentNode.removeChild(c);
    var x = sigla && U[sigla];
    if (!x) return;
    // Manlio 2/12: sotto la fila delle pillole (in fondo, anche sul telefono dove la fila scorre), senza pillola, solo testo con la freccetta
    var fila = p.parentNode;
    fila.insertAdjacentHTML('afterend', '<span class="uff" data-per="' + sigla + '">' + a(x[1], 'Usa', '', 'Usa ' + x[0]) + a(x[2], 'Blog', '', 'Novità ufficiali di ' + x[0]) + (x[3] ? a(x[3], 'Release', '', 'Note di rilascio di ' + x[0]) : '') + '</span>');
  }
  new MutationObserver(metti).observe(menu, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  metti();
})();
