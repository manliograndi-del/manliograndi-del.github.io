/* Riassunto AI (29/11, Manlio): subito sotto il tasto «Apri», prima della lista degli articoli (app.js la mette dopo il riassunto) */
(function(){
  function giu(c){var r=c.querySelector('.rias');if(!r)return;var m=c.querySelector('button.more');
    if(m&&m.parentNode){m.parentNode.insertBefore(r,m.nextSibling);} else c.appendChild(r);}
  function tutte(){[].slice.call(document.querySelectorAll('.card')).forEach(giu);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(tutte,0);});else setTimeout(tutte,0);
  setTimeout(tutte,800);
  /* Telefono: il primo tocco sulla nuvoletta apre il riassunto e la lista degli articoli */
  if(window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  document.addEventListener('click',function(e){
    var c=e.target.closest&&e.target.closest('.card');
    if(!c||!c.querySelector('.rias')) return;
    if(e.target.closest('.arts a,.svil a')) return;
    if(!c.classList.contains('rs')){
      e.preventDefault();e.stopPropagation();
      c.classList.add('rs'); giu(c);
      var m=c.querySelector('button.more');
      if(m&&!c.classList.contains('open')) m.click();
    } else if(e.target.closest('button.more,a.multi')){
      setTimeout(function(){ if(!c.classList.contains('open')) c.classList.remove('rs'); },0);
    }
  },true);
})();
/* Riassunti AI anche fuori dalla cima (Manlio, 6/12): temi, Modelli, Elenco, «Tutte» e le nuvolette ridisegnate dai filtri.
   I testi stanno in riassunti.json (scritto da pagine.py), letto dopo che la pagina è pronta: la pagina principale resta leggera.
   Nelle righe compare il tasto «Riassunto AI», che apre e chiude il testo sotto il titolo. */
(function(){
  if(!window.fetch||!document.querySelector||document.body&&document.body.classList.contains('pcerca')) return;
  var R=null, attesa=null;
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function blocco(r,cls){
    var f=r.l&&r.l.length?'<p class="rf">Testi letti: '+r.l.map(function(x){return '<a href="'+esc(x[1])+'" target="_blank" rel="noopener">'+esc(x[0])+'</a>';}).join(' · ')+'</p>':'';
    var d=document.createElement('div'); d.className='rias'+(cls?' '+cls:'');
    var o=(r.o||[]).map(function(x){return '<p class="ro"><b>Fonte originale</b> · <a href="'+esc(x[2])+'" target="_blank" rel="noopener">'+esc(x[0])+': '+esc(x[1])+'</a></p>';}).join('');  /* Manlio 9/12 */
    d.innerHTML='<p class="rl"><b>Riassunto AI</b> da '+r.n+' fonti'+(r.q?' · scritto il '+esc(r.q):'')+'</p><p>'+esc(r.t)+'</p>'+o+f;
    return d;
  }
  function fuori(a){return a.closest('.arts,.svil,.rias');}
  function decora(){
    attesa=null; if(!R) return;
    [].slice.call(document.querySelectorAll('.card')).forEach(function(c){
      if(c.querySelector('.rias')) return;
      var a=c.querySelector('h3 a'), r=a&&R[a.getAttribute('href')]; if(!r) return;
      var ill=c.querySelector('svg.ill'); c.insertBefore(blocco(r),ill||null);
      var m=c.querySelector('button.more'); if(m&&m.parentNode) m.parentNode.insertBefore(c.querySelector('.rias'),m.nextSibling);
    });
    [].slice.call(document.querySelectorAll('li a[data-p]:not([data-rd]), .mcard h3 a:not([data-rd])')).forEach(function(a){
      a.setAttribute('data-rd','1');
      if(fuori(a)||a.closest('.card')) return;
      var r=R[a.getAttribute('href')]; if(!r) return;
      var dove=a.closest('.mcard')||a.parentNode;
      var b=document.createElement('button'); b.type='button'; b.className='rb'; b.setAttribute('aria-expanded','false'); b.textContent='Riassunto AI';
      b.addEventListener('click',function(e){
        e.preventDefault(); e.stopPropagation();
        var box=dove.querySelector(':scope > .rias.rr');
        if(box){ box.parentNode.removeChild(box); b.setAttribute('aria-expanded','false'); return; }
        dove.appendChild(blocco(r,'rr')); b.setAttribute('aria-expanded','true');
      });
      var src=dove.querySelector(':scope > .src');
      if(src) src.appendChild(b); else dove.appendChild(b);
    });
  }
  function dopo(){ if(!attesa) attesa=setTimeout(decora,120); }
  function parti(){
    fetch('riassunti.json').then(function(r){return r.ok?r.json():null;}).then(function(J){
      if(!J) return; R=J; decora();
      if(window.MutationObserver) new MutationObserver(dopo).observe(document.body,{childList:true,subtree:true});
    }).catch(function(){});
  }
  if(document.readyState==='complete') setTimeout(parti,300); else window.addEventListener('load',function(){setTimeout(parti,300);});
})();
