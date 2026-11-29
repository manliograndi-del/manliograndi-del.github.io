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
