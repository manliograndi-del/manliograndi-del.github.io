(function(){
  function start(D){
    var N=D.news, CATS=D.cats, WD=D.wd, DN=D.dn||{}, TODAY=D.today, GG=!!D.giorno, CH=!!D.chiuso;
    var PER=GG?'quel giorno':'nella settimana', BACK=GG?'× torna a tutto il giorno':'× torna a tutta la settimana';
    var vista=document.getElementById('vista'), home=document.getElementById('home');
    var BYP={}; N.forEach(function(x){BYP[x.p]=x;});
    function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    function word(n){return n+(n===1?' notizia':' notizie');}
    function leaf(d,sm){return '<span class="leaf'+(sm?' sm':'')+'"><b>'+WD[d]+'</b><i>'+(DN[d]||d)+'</i></span>';}
    function ago(d){var k=TODAY-d;if(CH)return k===0?'quel giorno':k===1?'il giorno prima':k+' giorni prima';return k===0?'oggi':k===1?'ieri':k+' giorni fa';}
    function week(d){var s='<span class="week" aria-hidden="true">';for(var k=TODAY-6;k<=TODAY;k++)s+='<i'+(k===d?' class="on"':'')+'></i>';return s+'</span>';}
    function srcs(f,n){return f.length<=n+1?f.join(' · '):f.slice(0,n).join(' · ')+' e altre '+(f.length-n);}
    function a(x){return '<a href="'+esc(x.u)+'" data-p="'+x.p+'" target="_blank" rel="noopener">'+esc(x.t)+'</a>'+(x.g?'<span class="gr">gratis</span>':'');}

    /* a story with several articles opens in place and lists them all */
    function nart(x){var sv=(x.sv||[]).length;return (x.ar.length?x.ar.length+' articoli di '+x.n+' testate':'')+(sv?(x.ar.length?' e ':'')+sv+(sv===1?' sviluppo':' sviluppi'):'');}
    function svHtml(x){
      if(!x.sv||!x.sv.length) return '';
      return '<div class="svil"><p class="svl">Sviluppi</p><ol>'+x.sv.map(function(r){
        return '<li><a href="'+esc(r[1])+'" target="_blank" rel="noopener"><span class="at">'+esc(r[0])+'</span><span class="ad">'+WD[r[2]]+' '+(DN[r[2]]||r[2])+(r[3]>1?' · '+r[3]+' testate':'')+(r[4]?' <span class="gr">gratis</span>':'')+'</span></a></li>';
      }).join('')+'</ol></div>';
    }
    function listHtml(x){
      return svHtml(x)+'<ol class="arts">'+x.ar.map(function(r){
        return '<li><a href="'+esc(r[2])+'" target="_blank" rel="noopener"><span class="af">'+esc(r[0])+(r[4]==='L'?' <span class="gr">gratis</span>':'')+'</span><span class="at">'+esc(r[1])+'</span><span class="ad">'+WD[r[3]]+' '+(DN[r[3]]||r[3])+'</span></a></li>';
      }).join('')+'</ol>';
    }
    function decorate(root){
      [].slice.call(root.querySelectorAll('a[data-p]')).forEach(function(l){
        var x=BYP[l.getAttribute('data-p')]; if(!x||!(x.ar.length||x.sv)||l.classList.contains('multi')) return;
        l.classList.add('multi'); l.setAttribute('role','button'); l.setAttribute('aria-expanded','false');
        var box=l.closest('.card,.mcard');
        if(box&&!box.querySelector('.more')){
          var b=document.createElement('button'); b.type='button'; b.className='more'; b.setAttribute('data-p',x.p);
          b.textContent='Apri i '+nart(x); (box.querySelector('.src')||l.parentNode).insertAdjacentElement('afterend',b);
        }
      });
    }
    function toggle(p,from){
      var x=BYP[p]; if(!x||!(x.ar.length||x.sv)) return false;
      var box=from.closest('.card,.mcard'), host=box||from.closest('li')||from.parentNode;
      var open=host.classList.toggle('open');
      [].slice.call(host.querySelectorAll('.arts,.svil')).forEach(function(o){o.parentNode.removeChild(o);});
      if(open){
        var target=box?(box.querySelector('.more')||box.lastElementChild):(host.querySelector('.gt')||host.querySelector('div')||host);
        target.insertAdjacentHTML(box?'afterend':'beforeend',listHtml(x));
      }
      var m=host.querySelector('.more'); if(m) m.textContent=open?'× chiudi':'Apri i '+nart(x);
      [].slice.call(host.querySelectorAll('a.multi')).forEach(function(l){l.setAttribute('aria-expanded',String(open));});
      if(open) setTimeout(function(){
        var r=host.getBoundingClientRect(); if(r.top<0||r.top>window.innerHeight*0.6) window.scrollTo(0,r.top+window.pageYOffset-90);
      },60);
      return true;
    }
    document.addEventListener('click',function(e){
      var t=e.target.closest?e.target.closest('a.multi,button.more'):null; if(!t) return;
      if(toggle(t.getAttribute('data-p'),t)) e.preventDefault();
    });
    decorate(document);

    /* an outlet's bubble grows: its numbers, the stories it shared with others, a link to its site */
    var fbox=document.querySelector('.mg.dark'), fpills=[].slice.call(document.querySelectorAll('[data-fk="f"]'));
    function closeSrc(){
      if(!fbox) return; var o=fbox.querySelector('.fpanel'); if(o) o.parentNode.removeChild(o);
      fbox.classList.remove('grown'); fpills.forEach(function(p){p.setAttribute('aria-pressed','false');});
    }
    function openSrc(key,label){
      closeSrc();
      var L=N.filter(function(x){return x.s.indexOf(key)>-1;});
      var sh=L.filter(function(x){return x.n>=2;}).sort(function(p,q){return q.n-p.n||q.d-p.d||p.p-q.p;});
      var solo=L.filter(function(x){return x.n<2;}).sort(function(p,q){return q.d-p.d||p.p-q.p;});
      var show=sh.slice(0,8); if(show.length<3) show=show.concat(solo.slice(0,3-show.length));
      var site='';
      L.some(function(x){
        var u=''; if(x.ar.length){x.ar.some(function(r){if(r[0]===label){u=r[2];return true;}return false;});} else if(x.f[0]===label) u=x.u;
        if(u){try{site=new URL(u).origin;}catch(e){} } return !!site;
      });
      var h='<div class="fpanel"><div class="fhead"><h3>'+esc(label)+'</h3><button type="button" class="fclose">× chiudi</button></div>'+
        '<div class="fnums"><span><b>'+L.length+'</b>'+(L.length===1?'notizia':'notizie')+' '+PER+'</span><span><b>'+sh.length+'</b>date anche da altre testate</span><span><b>'+solo.length+'</b>date solo da lei</span></div>'+
        '<ol class="rows">'+show.map(function(x){
          return '<li>'+leaf(x.d,true)+'<div>'+a(x)+'<span class="src">'+(x.n>1?'<b>'+x.n+' testate</b> · ':'')+CATS[x.c]+'</span></div></li>';
        }).join('')+'</ol>'+
        (site?'<a class="all fgo" href="'+esc(site)+'" target="_blank" rel="noopener">Vai al sito di '+esc(label)+' <i>→</i></a>':'')+'</div>';
      fbox.insertAdjacentHTML('beforeend',h); fbox.classList.add('grown'); decorate(fbox);
      fpills.forEach(function(p){p.setAttribute('aria-pressed',String(p.getAttribute('data-fv')===key));});
      fbox.querySelector('.fclose').addEventListener('click',closeSrc);
      var pn=fbox.querySelector('.fpanel'); setTimeout(function(){var r=pn.getBoundingClientRect(); if(r.top>window.innerHeight*0.5||r.top<0) window.scrollTo(0,r.top+window.pageYOffset-110);},60);
    }
    fpills.forEach(function(p){
      p.addEventListener('click',function(e){
        e.preventDefault();
        if(p.getAttribute('aria-pressed')==='true') closeSrc(); else openSrc(p.getAttribute('data-fv'),p.getAttribute('data-fl'));
      });
    });

    /* choosing an assistant or a theme: its top stories first, big, then the rest */
    if(!vista||!home) return;
    var pills=[].slice.call(document.querySelectorAll('[data-fk="a"],[data-fk="c"]'));
    var LAY={1:['s8'],2:['s7','s5'],3:['s5','s3','s4'],4:['s7','s5','s5','s7'],5:['s5','s3','s4','s6','s6']};
    var SHP=['','blob','ticket','tail','blob2'], ROT=[-1.4,2,1.1,-1.2,1.5], OFF=[0,36,8,0,28];
    function big(x,i,k){
      var sp=LAY[k][i], size=(sp==='s8'||sp==='s7')?'xl':(sp==='s3'?'m':'l'), d=58+x.n*6;
      return '<article class="card c-'+x.c+' '+sp+' '+SHP[i%5]+' '+size+'" style="--r:'+ROT[i%5]+'deg;--y:'+OFF[i%5]+'px">'+
        '<span class="n" style="--d:'+d+'px"><b>'+x.n+'</b><i>'+(x.n===1?'testata':'testate')+'</i></span>'+
        '<div class="when">'+leaf(x.d)+'<span class="whentxt">uscita<br><strong>'+ago(x.d)+'</strong></span>'+week(x.d)+'</div>'+
        '<p class="cat">'+CATS[x.c]+'</p>'+(x.j?'<span class="jb">cercata ×'+x.j+'</span>':'')+
        '<h3>'+a(x)+'</h3><p class="src">'+esc(srcs(x.f,3))+'</p>'+
        '<svg class="ill" viewBox="0 0 96 96" aria-hidden="true"><use href="#i-'+x.c+'"/></svg></article>';
    }
    function mid(x,i){
      return '<article class="mcard c-'+x.c+'" style="--r:'+[-.7,.6,-.4,.8][i%4]+'deg"><div class="mh">'+leaf(x.d,true)+'<span class="cat">'+CATS[x.c]+'</span><b class="mn">'+x.n+' testate</b></div>'+
        '<h3>'+a(x)+'</h3><p class="src">'+esc(srcs(x.f,3))+'</p></article>';
    }
    function row(x){return '<li class="ar vr">'+leaf(x.d,true)+'<div>'+a(x)+'<span class="src"><i class="dot c-'+x.c+'"></i>'+CATS[x.c]+' · '+esc(x.f[0])+'</span></div></li>';}
    /* filtro del giorno (25/11, Manlio): G = giorno scelto (numero), le notizie con almeno un articolo uscito quel giorno,
       contate con le testate di quel giorno; si somma al filtro per azienda o tema (F) */
    var G=null, F=null, GDAY=function(g){return new Date((g-719163)*864e5).toISOString().slice(0,10);};
    function nGiorno(x){if(!x.ar.length)return x.d===G?x.n:0;var s={},k=0;x.ar.forEach(function(r){if(r[3]===G&&!s[r[0]]){s[r[0]]=1;k++;}});return k;}
    function base(){if(G===null)return N;var o=[];N.forEach(function(x){var k=nGiorno(x);if(k){var y={};for(var q in x)y[q]=x[q];y.n=k;o.push(y);}});return o;}
    function pick(kind,key){
      var L=base().filter(function(x){return !kind?true:kind==='c'?x.c===key:x.a.indexOf(key)>-1;});
      L.sort(function(p,q){return q.n-p.n||q.j-p.j||q.d-p.d||p.p-q.p;});
      var cnt={},B=L.filter(function(x){if(x.n<3)return false;if(x.v){cnt[x.v]=(cnt[x.v]||0)+1;if(cnt[x.v]>2)return false;}return true;}).slice(0,5); /* al massimo 2 della stessa vicenda (24/11) */
      if(!B.length) B=L.slice(0,L.length>=8?2:1);
      var R=L.filter(function(x){return B.indexOf(x)<0;});
      return {all:L,big:B,mid:R.filter(function(x){return x.n>=2;}),rest:R.filter(function(x){return x.n<2;}).sort(function(p,q){return q.d-p.d||p.p-q.p;})};
    }
    function title(l){var i=l.lastIndexOf(' ');return i<0?'<em>'+esc(l)+'</em>':esc(l.slice(0,i))+' <em>'+esc(l.slice(i+1))+'</em>';}
    function gnome(g){return g===TODAY?'oggi':g===TODAY-1?'ieri':WD[g]+' '+DN[g];}
    function vediSync(){
      [].slice.call(document.querySelectorAll('.vedi .vg')).forEach(function(b){var v=b.getAttribute('data-g'),on=G===null?v==='':(v==='oggi'&&G===TODAY);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
      var s=document.getElementById('vedi-giorno'); if(s) s.value=(G!==null&&G!==TODAY)?GDAY(G):'';
    }
    function render(scroll){
      if(G===null&&!F){clear(scroll);return;}
      if(F) show(F[0],F[1],F[2],scroll); else show('', '', G===TODAY?'Le notizie di oggi':'Le notizie di '+gnome(G),scroll);
    }
    function show(kind,key,label,scroll){
      F=kind?[kind,key,label]:null;
      var S=pick(kind,key), k=S.big.length, h='', per=G===null?PER:'('+gnome(G)+')';
      var back=F?(G===null?BACK:'× togli '+label):'× torna a tutte le notizie';
      h+='<header class="sec"><p class="lab"><span class="pill">★</span> '+word(S.all.length)+' '+per+'</p><h2>'+title(F&&G!==null?label+' · '+gnome(G):label)+'</h2>'+
         '<button id="vreset" type="button">'+back+'</button></header>';
      if(!S.all.length) h+='<p class="vvuota">Nessuna notizia '+(G===null?'':gnome(G)==='oggi'||gnome(G)==='ieri'?gnome(G)+' ':'quel giorno ')+'per questa scelta.</p>';
      h+='<div class="g12 mosaic vtop">'+S.big.map(function(x,i){return big(x,i,k);}).join('')+
         (k===1?'<div class="vstat" style="--r:5deg"><b>'+S.all.length+'</b><span>'+(S.all.length===1?'notizia':'notizie')+'<br>'+(G===null?PER:gnome(G))+'</span></div>':'')+'</div>';
      if(S.mid.length) h+='<div class="vmid">'+S.mid.map(mid).join('')+'</div>';
      if(S.rest.length) h+='<ol class="vrest">'+S.rest.map(row).join('')+'</ol>';
      vista.innerHTML=h; vista.hidden=false; home.hidden=true; decorate(vista);
      document.getElementById('vreset').addEventListener('click',function(){if(F&&G!==null){F=null;render(true);}else clear(true);});
      pills.forEach(function(p){p.setAttribute('aria-pressed',String(!!kind&&p.getAttribute('data-fk')===kind&&p.getAttribute('data-fv')===key));});
      var hs=[];if(G!==null)hs.push('g='+(G===TODAY?'oggi':GDAY(G)));if(F)hs.push(kind+'='+key);
      try{history.replaceState(null,'','#'+hs.join('&'));}catch(e){}
      vediSync();
      if(scroll!==false) window.scrollTo(0,Math.max(0,vista.getBoundingClientRect().top+window.pageYOffset-150));
    }
    function clear(scroll){
      G=null; F=null; vediSync();
      vista.hidden=true; vista.innerHTML=''; home.hidden=false;
      pills.forEach(function(p){p.setAttribute('aria-pressed','false');});
      try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
      if(scroll) window.scrollTo(0,0);
    }
    pills.forEach(function(p){
      p.addEventListener('click',function(e){
        e.preventDefault();
        if(p.getAttribute('aria-pressed')==='true'){F=null;render(true);}
        else show(p.getAttribute('data-fk'),p.getAttribute('data-fv'),p.getAttribute('data-fl'));
      });
    });
    [].slice.call(document.querySelectorAll('.nastro a[data-s]')).forEach(function(l){
      l.addEventListener('click',function(){ if(home.hidden) clear(false); });
    });
    /* la casella «Tutte / Oggi / Altro giorno» */
    function scegli(v){
      if(!v){G=null;} else if(v==='oggi'){G=TODAY;} else {var t=Date.parse(v+'T00:00:00Z');if(isNaN(t))return;G=Math.round(t/864e5)+719163;if(G>TODAY||G<TODAY-6)G=null;}
      render(true);
    }
    if(!GG){
      [].slice.call(document.querySelectorAll('.vedi .vg')).forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();scegli(b.getAttribute('data-g'));});});
      var vs=document.getElementById('vedi-giorno'); if(vs) vs.addEventListener('change',function(){scegli(vs.value);});
    }
    var hm=(location.hash||'').slice(1).split('&'), hg=null, hf=null;
    hm.forEach(function(s){var m=/^([gac])=([a-z0-9-]+)$/.exec(s);if(!m)return;if(m[1]==='g')hg=m[2];else hf=m;});
    if(hg&&!GG){if(hg==='oggi')G=TODAY;else{var t0=Date.parse(hg+'T00:00:00Z');if(!isNaN(t0)){G=Math.round(t0/864e5)+719163;if(G>TODAY||G<TODAY-6)G=null;}}}
    var p0=hf&&document.querySelector('[data-fk="'+hf[1]+'"][data-fv="'+hf[2]+'"]');
    if(p0) show(hf[1],hf[2],p0.getAttribute('data-fl')); else if(G!==null) render(true);
  }
  var el=document.getElementById('dati');
  if(el) start(JSON.parse(el.textContent));
  else if(window.fetch) fetch(document.body.getAttribute('data-dati')||'dati.json').then(function(r){return r.json();}).then(start).catch(function(){});
  /* ultim'ora: controllata ogni ora da un programma a parte (ultimora.json) */
  function uo(U){
    var hm=function(t){try{return new Date(t.replace(' ','T')+':00Z').toLocaleTimeString('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
    var o=document.getElementById('agg-ora'); if(o&&U.ora&&U.ora>(o.getAttribute('data-t')||'')){ o.textContent=hm(U.ora);
      var gg=document.getElementById('agg-giorno'); try{ if(gg) gg.textContent=new Date(U.ora.replace(' ','T')+':00Z').toLocaleDateString('it-IT',{timeZone:'Europe/Rome',weekday:'long'}); }catch(e){} }
    return; /* striscia «Breaking News» tolta il 25/11 (Manlio): resta solo l'ora dell'ultimo controllo */
    var home=document.getElementById('home'), top=document.querySelector('.eds'); if(!home||!top||!U.notizie||!U.notizie.length) return;
    var gg=function(t){try{return new Date(t.replace(' ','T')+':00Z').toLocaleDateString('it-IT',{timeZone:'Europe/Rome',weekday:'long'});}catch(e){return '';}};
    var E=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
    var h='<section class="uo" aria-label="Breaking News"><p class="uo-lab"><i></i>Breaking News</p><ol>'+U.notizie.map(function(n,k){
      var f=[];n.ar.forEach(function(a){if(f.indexOf(a[0])<0)f.push(a[0]);});
      return '<li><button type="button" class="uo-t" aria-expanded="false" data-k="'+k+'">'+E(n.t)+'</button>'+
        '<span class="uo-f">'+f.length+' testate · '+E(f.join(' · '))+'</span>'+
        '<ol class="uo-arts" hidden>'+n.ar.map(function(a){
          return '<li><a href="'+E(a[2])+'" target="_blank" rel="noopener"><span class="af">'+E(a[0])+(a[3]?' <span class="gr">gratis</span>':'')+(a[4]?' · '+hm(a[4]):'')+'</span><span class="at">'+E(a[1])+'</span></a></li>';
        }).join('')+'</ol></li>';
    }).join('')+'</ol><p class="uo-nota">La notizia più importante del momento: resta qui finché non ne arriva una più importante. Si controlla ogni ora.</p></section>';
    top.insertAdjacentHTML('afterend',h);
    [].slice.call(document.querySelectorAll('.uo-t')).forEach(function(b){
      b.addEventListener('click',function(){
        var l=b.parentNode.querySelector('.uo-arts'), op=l.hidden; l.hidden=!op; b.setAttribute('aria-expanded',String(op)); b.parentNode.classList.toggle('open',op);
      });
    });
  }
  if(window.fetch&&!document.body.hasAttribute('data-giorno')) fetch('ultimora.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(U){if(U)uo(U);}).catch(function(){});
  /* menù: si accende la sezione in cui ti trovi */
  (function(){var ls=[].slice.call(document.querySelectorAll('.nastro a[data-s]'));if(!ls.length||!('IntersectionObserver' in window))return;
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)ls.forEach(function(a){a.classList.toggle('on',a.getAttribute('data-s')===e.target.id);});});},{rootMargin:'-40% 0px -55% 0px'});
    ls.forEach(function(a){var x=document.getElementById(a.getAttribute('data-s'));if(x)io.observe(x);});})();
  (function(){var s=document.getElementById('vedi-giorno');if(!s||document.getElementById('home'))return;
    s.addEventListener('change',function(){location.href='index.html'+(s.value?'#g='+s.value:'');});})();
  /* pagine del giorno (24/11): il calendario porta al giorno scelto; la freccia «dopo» si accende quando il giorno dopo esiste */
  (function(){var c=document.getElementById('scegli-giorno');if(!c)return;
    c.addEventListener('change',function(){if(/^\d{4}-\d\d-\d\d$/.test(c.value)&&c.value!==document.body.getAttribute('data-giorno'))location.href='giorno-'+c.value+'.html';});
    if(window.fetch) fetch('giorni.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(G){
      if(!G||!G.giorni||!G.giorni.length)return; c.min=G.giorni[0]; c.max=G.giorni[G.giorni.length-1];
      var x=document.getElementById('g-dopo'); if(x&&G.giorni.indexOf(x.getAttribute('data-href').slice(7,17))>-1){
        var a=document.createElement('a');a.className='gfr';a.href=x.getAttribute('data-href');a.textContent=x.getAttribute('data-l');a.title='Il giorno dopo';x.parentNode.replaceChild(a,x);}
    }).catch(function(){});
  })();
})();

/* menù 29/11 (Manlio): Home · Modelli + · Temi + · Elenco, e a destra Tutte | Oggi.
   Modelli e Temi aprono prima la pagina d'insieme e una riga di pillole subito sotto il menù; il menù non cambia, la scelta resta evidenziata.
   Con Oggi compare la riga dei giorni. Elenco: 10 notizie per giorno. */
(function(){var bs=[].slice.call(document.querySelectorAll('.nastro .apri')),B=document.body,MODO=null;
 var home=document.querySelector('.nastro a[data-s]'),logo=document.querySelector('.nastro .logo'),filtro=!!document.getElementById('vista');
 function rr(b){return document.getElementById('r-'+b.getAttribute('data-r'));}
 function modo(m){MODO=m;B.classList.toggle('m-mod',m==='mod');B.classList.toggle('m-tem',m==='tem');
  bs.forEach(function(o){var on=o.getAttribute('data-r')===m;o.setAttribute('aria-expanded',String(on));o.classList.toggle('qui',on);var i=o.querySelector('i');if(i)i.textContent=on?'−':'+';var r=rr(o);if(r)r.hidden=!on;});
  if(home&&filtro)home.classList.toggle('qui',!m);}
 function giorno(){var m=/(?:^|[#&])g=([a-z0-9-]+)/.exec(location.hash);return m?m[1]:'';}
 function sync(){var g=giorno();
  [].slice.call(document.querySelectorAll('.og [data-og]')).forEach(function(b){var on=b.getAttribute('data-og')===''?!g:!!g;b.setAttribute('aria-pressed',String(on));});
  var rg=document.getElementById('r-gio');if(rg)rg.hidden=!g;
  [].slice.call(document.querySelectorAll('[data-gg]')).forEach(function(p){p.setAttribute('aria-pressed',String(p.getAttribute('data-gg')===g));});
 }
 function vai(v){if(!v){var t=document.querySelector('.vedi .vg[data-g=""]');if(t)t.click();}
  else if(v==='oggi'){var o=document.querySelector('.vedi .vg[data-g="oggi"]');if(o)o.click();}
  else{var s=document.getElementById('vedi-giorno');if(s){s.value=v;s.dispatchEvent(new Event('change'));}}
  setTimeout(sync,0);}
 bs.forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();var m=b.getAttribute('data-r');
   if(!filtro){location.href='index.html#'+m;return;}
   var sc=rr(b).querySelector('[aria-pressed="true"]');
   if(MODO===m&&!sc){modo(null);}else{ if(MODO&&MODO!==m){var x=document.querySelector('#r-mod [aria-pressed="true"],#r-tem [aria-pressed="true"]');if(x)x.click();} modo(m);var v=document.getElementById('vista');if(v&&!v.hidden&&sc)sc.click(); }
   window.scrollTo(0,0);setTimeout(sync,0);});});
 function aCasa(e){if(!filtro)return;e.preventDefault();var x=document.querySelector('#r-mod [aria-pressed="true"],#r-tem [aria-pressed="true"]');if(x)x.click();modo(null);window.scrollTo(0,0);setTimeout(sync,0);}
 if(home)home.addEventListener('click',aCasa);
 if(logo&&filtro){logo.style.cursor='pointer';logo.addEventListener('click',aCasa);}
 [].slice.call(document.querySelectorAll('[data-vai]')).forEach(function(l){l.addEventListener('click',function(e){e.preventDefault();var p=document.querySelector('#r-mod [data-fv="'+l.getAttribute('data-vai')+'"]');if(p)p.click();});});
 [].slice.call(document.querySelectorAll('.og [data-og]')).forEach(function(b){b.addEventListener('click',function(){vai(b.getAttribute('data-og'));});});
 [].slice.call(document.querySelectorAll('[data-gg]')).forEach(function(p){p.addEventListener('click',function(e){e.preventDefault();vai(p.getAttribute('data-gg'));});});
 document.addEventListener('click',function(){setTimeout(sync,0);});
 var hs=location.hash;modo(/(^|[#&])(a=|mod$)/.test(hs)?'mod':/(^|[#&])(c=|tem$)/.test(hs)?'tem':null);
 if(/^#(mod|tem)$/.test(hs)){try{history.replaceState(null,'',location.pathname);}catch(e){}}
 window.addEventListener('hashchange',sync);setTimeout(sync,300);setTimeout(sync,1200);
 /* Elenco: al massimo 10 notizie per giorno, poi un tasto per vederle tutte */
 [].slice.call(document.querySelectorAll('.days .day')).forEach(function(d){var li=[].slice.call(d.querySelectorAll('ol>li'));if(li.length<=10)return;
  li.slice(10).forEach(function(x){x.hidden=true;});
  var t=document.createElement('button');t.type='button';t.className='giu';var n=li.length;t.textContent='Mostra tutte le '+n+' notizie';
  t.addEventListener('click',function(){var chiuso=li[10].hidden;li.slice(10).forEach(function(x){x.hidden=!chiuso;});t.textContent=chiuso?'Mostra solo le prime 10':'Mostra tutte le '+n+' notizie';if(!chiuso)d.scrollIntoView({block:'start'});});
  d.appendChild(t);});
})();
