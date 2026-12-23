/* Hiveworx: behaviour shared by every page. The pages themselves are built by Astro; this only adds
   the menu, tabs, filters, counters, smooth section scrolling and the contact form. */
(function(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the page language (<html lang>): T('English','Português') picks the text for messages written from here */
  var PT=/^pt/.test(document.documentElement.lang||'');
  function T(en,pt){return PT?pt:en}

  /* ===== Language switch (menu bar and footer): the pill slides to the new language, then the page changes.
     The #section and ?query go along, so a visitor stays where they were. ===== */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('[data-lang-set]');if(!a)return;
    var sw=a.closest('[data-lang-switch]'),to=a.dataset.langSet;
    try{localStorage.setItem('hx-lang',to)}catch(err){}
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;
    e.preventDefault();
    var url=a.getAttribute('href')+location.search+location.hash;
    if(sw.dataset.active===to){return}
    document.querySelectorAll('[data-lang-switch]').forEach(function(x){x.dataset.active=to});
    if(reduce)location.href=url;else setTimeout(function(){location.href=url},260);
  });

  /* ===== Menu ===== */
  var nav=document.getElementById('nav');
  /* the bar slides away while scrolling down and comes straight back on any scroll up
     (never while the phone menu is open, near the top, or while something in the bar has keyboard focus) */
  var lastY=window.scrollY,root=document.documentElement;
  function kbFocus(){try{return !!nav.querySelector(':focus-visible')}catch(e){return false}}
  function setHidden(h){nav.classList.toggle('nav-hidden',h);root.classList.toggle('nav-up',h)}
  function onScroll(){
    var y=Math.max(0,window.scrollY),d=y-lastY;
    nav.classList.toggle('scrolled',y>8);
    if(y<120||nav.classList.contains('open')||kbFocus())setHidden(false);
    else if(d>4)setHidden(true);
    else if(d<0)setHidden(false);
    lastY=y;
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
  nav.addEventListener('focusin',function(){if(kbFocus())setHidden(false)});
  var mb=document.getElementById('menuBtn');
  /* mobile menu: full-screen blurred overlay; the page underneath stops scrolling while it is open */
  function setMenu(o){
    nav.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?T('Close menu','Fechar menu'):T('Open menu','Abrir menu'));
    document.documentElement.classList.toggle('menu-open',o);
    if(window.lenis){o?lenis.stop():lenis.start()}
  }
  mb.addEventListener('click',function(){setMenu(!nav.classList.contains('open'))});
  document.querySelectorAll('#menu a').forEach(function(a){a.addEventListener('click',function(){setMenu(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);mb.focus()}});
  matchMedia('(min-width:881px)').addEventListener('change',function(e){if(e.matches)setMenu(false)});

  /* ===== Tabs (home "Get involved", session pages) ===== */
  function wireTabs(list){
    var tabs=[].slice.call(list.querySelectorAll('[role=tab]'));
    function select(t,focus){
      tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;var p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on});
      if(focus)t.focus({preventScroll:true});
      /* phones: the tab row scrolls sideways; bring the chosen tab to the middle */
      if(list.scrollWidth>list.clientWidth)list.scrollTo({left:t.offsetLeft-(list.clientWidth-t.offsetWidth)/2,behavior:'smooth'});
    }
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){select(t)});
      t.addEventListener('keydown',function(e){
        var k=e.key,n=null;
        if(k==='ArrowRight')n=tabs[(i+1)%tabs.length];
        if(k==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];
        if(k==='Home')n=tabs[0];if(k==='End')n=tabs[tabs.length-1];
        if(n){e.preventDefault();select(n,true)}
      });
    });
  }
  document.querySelectorAll('[role=tablist]').forEach(wireTabs);

  /* ===== Filters ===== */
  /* home / About: All · Workshops · Talks on the three cards below */
  document.querySelectorAll('[data-card-filter]').forEach(function(box){
    var btns=[].slice.call(box.querySelectorAll('.filter')),grid=box.parentNode.querySelector('.cls-grid');
    btns.forEach(function(b){b.addEventListener('click',function(){
      btns.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
      [].forEach.call(grid.querySelectorAll('.cls'),function(c){c.hidden=!(b.dataset.filter==='all'||c.dataset.kind===b.dataset.filter)});
    })});
  });
  /* footer Light / Dark switch: dark is the default; the choice is saved and applied before paint (Base.astro) */
  var themeBtns=[].slice.call(document.querySelectorAll('[data-theme-set]'));
  if(themeBtns.length){
    var root=document.documentElement,meta=document.querySelector('meta[name="theme-color"]');
    function showTheme(){var t=root.dataset.theme==='light'?'light':'dark';themeBtns.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.themeSet===t)});if(meta)meta.content=t==='dark'?'#0A0C12':'#FFFFFF'}
    themeBtns.forEach(function(b){b.addEventListener('click',function(){
      var t=b.dataset.themeSet;if((root.dataset.theme==='light'?'light':'dark')===t)return;
      root.classList.add('theme-anim');
      if(t==='light')root.dataset.theme='light';else delete root.dataset.theme;
      try{localStorage.setItem('hx-theme',t)}catch(e){}
      showTheme();setTimeout(function(){root.classList.remove('theme-anim')},450);
    })});
    showTheme();
  }

  /* Workshops & talks page: format × discipline, with a count and an empty message */
  var bar=document.getElementById('pageFilters');
  if(bar){
    /* the page is built ahead of time: sessions whose date has passed since then (Lisbon time) move to "Past"
       (newest first, shown like the built past cards: no badge, no price, "View details"); filters left empty go */
    var today;try{today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Lisbon'}).format(new Date())}catch(e){}
    var moved=today?[].filter.call(document.querySelectorAll('#pageGrid .cls[data-date]'),function(c){return c.dataset.date<today}):[],gone=moved.length;
    var pastGrid=document.getElementById('pastGrid');
    if(gone&&pastGrid){
      var first=pastGrid.firstChild;
      moved.sort(function(a,b){return a.dataset.date<b.dataset.date?1:-1}).forEach(function(c){
        c.classList.add('cls-past');[].forEach.call(c.querySelectorAll('.cls-status,.price'),function(x){x.remove()});
        var btn=c.querySelector('.cls-foot .btn'),page=c.querySelector('h3 a');
        if(btn&&page){btn.href=page.getAttribute('href');btn.removeAttribute('target');btn.removeAttribute('rel');btn.innerHTML=T('View details','Ver detalhes')+' <span class="arr">→</span>'}
        pastGrid.insertBefore(c,first);
      });
      document.getElementById('past').hidden=false;
    }else moved.forEach(function(c){c.remove()});
    if(gone)[].forEach.call(bar.querySelectorAll('[data-group="disc"] .filter:not([data-v="all"])'),function(b){if(!document.querySelector('#pageGrid .cls[data-disc="'+b.dataset.v.replace(/"/g,'\\"')+'"]'))b.remove()});
    var groups=[].slice.call(bar.querySelectorAll('[data-group]')),cards=[].slice.call(document.querySelectorAll('#pageGrid .cls'));
    var cnt=document.getElementById('resultCount'),empty=document.getElementById('pageEmpty');
    function apply(){
      var want={};groups.forEach(function(g){var on=g.querySelector('[aria-pressed="true"]');want[g.dataset.group]=on?on.dataset.v:'all'});
      var n=0;cards.forEach(function(c){var ok=Object.keys(want).every(function(k){return want[k]==='all'||c.dataset[k]===want[k]});c.hidden=!ok;if(ok)n++});
      cnt.textContent=n+' '+(n===1?T('session','sessão'):T('sessions','sessões'));empty.hidden=n>0;
    }
    groups.forEach(function(g){var btns=[].slice.call(g.querySelectorAll('.filter'));btns.forEach(function(b){b.addEventListener('click',function(){btns.forEach(function(x){x.setAttribute('aria-pressed',x===b)});apply()})})});
    document.getElementById('resetFilters').addEventListener('click',function(){groups.forEach(function(g){g.querySelectorAll('.filter').forEach(function(x,i){x.setAttribute('aria-pressed',i===0)})});apply()});
    if(gone)apply();
  }

  /* ===== Scroll effects ===== */
  /* slight parallax for elements marked .plx (data-speed: fraction of scroll) */
  if(!reduce&&document.querySelector('.plx')){
    var ticking=false;
    function run(){ticking=false;var mid=innerHeight/2;
      document.querySelectorAll('.plx').forEach(function(e){if(!e.getClientRects().length)return;var r=e.getBoundingClientRect();
        e.style.transform='translate3d(0,'+(((r.top+r.height/2)-mid)*(+e.dataset.speed||0)*-1).toFixed(1)+'px,0)'})}
    addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(run)}},{passive:true});
    addEventListener('resize',run);run();
  }
  /* .drift: stays put until its section reaches the middle of the screen, then slides down slowly while scrolling,
     never past the bottom of its section's text; only when it sits beside the text (not on phones up to 600px wide, where the text is below it) */
  if(!reduce&&document.querySelector('.drift')){
    var dTick=false;
    function drift(){dTick=false;
      document.querySelectorAll('.drift').forEach(function(e){var box=e.parentElement.parentElement;if(!box||!e.getClientRects().length)return;
        var r=box.getBoundingClientRect(),room=Math.max(0,Math.min(140,r.bottom-e.parentElement.getBoundingClientRect().top-e.getBoundingClientRect().height));
        var y=innerWidth<=600?0:Math.max(0,Math.min(room,(innerHeight/2-r.top)*.22));
        e.style.transform='translate3d(0,'+y.toFixed(1)+'px,0)'})}
    addEventListener('scroll',function(){if(!dTick){dTick=true;requestAnimationFrame(drift)}},{passive:true});
    addEventListener('resize',drift);drift();
  }
  /* logo eyes (.logo-eyes .eye): look toward the mouse, up to 5.5 logo units (about 9px on a large screen) from their place;
     when the mouse leaves the window, or on touch screens, they go back to the CSS default (right; down on phones) */
  var eyeSvg=document.querySelector('.logo-eyes');
  if(eyeSvg&&!reduce&&matchMedia('(hover:hover) and (pointer:fine)').matches){
    var eyes=eyeSvg.querySelectorAll('.eye'),mx=0,my=0,eTick=false,R=5.5;
    function look(){eTick=false;var b=eyeSvg.getBoundingClientRect(),s=b.width/273;
      eyes.forEach(function(c){var cx=b.left+(+c.getAttribute('cx'))*s,cy=b.top+(+c.getAttribute('cy'))*s,
        dx=mx-cx,dy=my-cy,d=Math.hypot(dx,dy),k=d<1?0:Math.min(1,d/160)*R/d;
        c.style.transform='translate('+(dx*k).toFixed(2)+'px,'+(dy*k).toFixed(2)+'px)'})}
    addEventListener('mousemove',function(ev){mx=ev.clientX;my=ev.clientY;if(!eTick){eTick=true;requestAnimationFrame(look)}},{passive:true});
    document.addEventListener('mouseout',function(ev){if(!ev.relatedTarget)eyes.forEach(function(c){c.style.transform=''})});
  }
  /* .logo-sketch: the sketch lines draw themselves one after another while the logo scrolls up the screen
     (starting when the logo's middle reaches the middle of the screen, fully drawn 30% of a screen later); with reduced motion they are simply there */
  /* ===== Home marquee: every so often one or two of the visible words scramble into random
     characters and settle back letter by letter ("hacker text"); the rest stay still.
     Screen readers and Google get the real word (.sr-only); the scrambling copy is aria-hidden and
     keeps its normal width so the line doesn't jiggle. Paused off screen, in background tabs and
     for visitors who ask for reduced motion. ===== */
  var mq=document.querySelector('.hero .marquee');
  if(mq&&!reduce){
    var LOW='abcdefghijklmnopqrstuvwxyz#$%&*~^/<>',UP='ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&*~^/<>';
    var mqWords=[].map.call(mq.querySelectorAll('.marquee-track > span'),function(s){
      var word=s.textContent.trim(),real=document.createElement('i'),fx=document.createElement('i');
      real.className='sr-only';real.textContent=word;
      fx.className='mq-fx';fx.setAttribute('aria-hidden','true');fx.textContent=word;
      s.textContent='';if(!s.hasAttribute('aria-hidden'))s.appendChild(real);s.appendChild(fx);
      return {el:fx,word:word,busy:false};
    });
    var mqOn=true,mqTimer=null;
    function rnd(ch){
      if(ch===' '||ch==='-')return ch;
      var set=ch===ch.toLowerCase()?LOW:UP;return set[Math.floor(Math.random()*set.length)];
    }
    function scramble(w){
      w.busy=true;w.el.style.width=w.el.getBoundingClientRect().width+'px';
      var it=0,step=Math.max(1/3,w.word.length/30),id=setInterval(function(){
        var out='';
        for(var i=0;i<w.word.length;i++)out+=i<it?w.word[i]:rnd(w.word[i]);
        w.el.textContent=out;it+=step;
        if(it>=w.word.length){clearInterval(id);w.el.textContent=w.word;w.el.style.width='';w.busy=false}
      },40);
    }
    function pick(){
      if(mqOn&&!document.hidden){
        var box=mq.getBoundingClientRect(),seen=mqWords.filter(function(w){
          var r=w.el.getBoundingClientRect();return !w.busy&&r.left>box.left+40&&r.right<box.right-40;
        });
        for(var n=Math.random()<.35?2:1;n>0&&seen.length;n--)scramble(seen.splice(Math.floor(Math.random()*seen.length),1)[0]);
      }
      mqTimer=setTimeout(pick,1300+Math.random()*1400);
    }
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){mqOn=e[0].isIntersecting}).observe(mq);
    mqTimer=setTimeout(pick,1200);
  }

  var sketch=document.querySelector('.logo-sketch');
  if(sketch&&!reduce){
    var skLines=sketch.querySelectorAll('.sk-line'),skGuide=sketch.querySelector('.sk-guide-reveal'),skBox=sketch.closest('svg')||sketch,skTick=false,
        steps=skLines.length+1;
    // drawing starts when the logo's middle is 62.5% down the screen (25% earlier than the centre)
    function sk(){skTick=false;
      var b=skBox.getBoundingClientRect(),mid=b.top+b.height/2,p=Math.max(0,Math.min(1,(innerHeight*.625-mid)/(innerHeight*.3)));
      function part(i){return Math.max(0,Math.min(1,(p*(steps+2)-i)/3))}
      if(skGuide)skGuide.setAttribute('width',(295*part(0)).toFixed(1));
      skLines.forEach(function(l,i){var d=part(i+1);l.style.strokeDashoffset=(1-d).toFixed(3);l.style.visibility=d>0?'':'hidden'})}
    /* undrawn lines are hidden outright: their round line ends would otherwise show as dots */
    skLines.forEach(function(l){l.style.strokeDasharray='1';l.style.strokeDashoffset='1';l.style.visibility='hidden'});
    addEventListener('scroll',function(){if(!skTick){skTick=true;requestAnimationFrame(sk)}},{passive:true});
    addEventListener('resize',sk);sk();
  }
  /* counters: final values sit in the HTML; count up from 0 once visible */
  var stats=document.querySelector('.stats');
  if(stats&&!reduce&&'IntersectionObserver' in window){
    var els=[].slice.call(stats.querySelectorAll('.count'));
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;io.disconnect();
      els.forEach(function(el){var to=+el.dataset.to,t0=null;
        function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/1400),v=1-Math.pow(1-p,3);el.textContent=Math.round(to*v).toLocaleString(PT?'pt-PT':'en');if(p<1)requestAnimationFrame(step)}
        el.textContent='0';requestAnimationFrame(step)});
    })},{threshold:.4});
    io.observe(stats);
  }

  /* ===== Sections: /#contact, /#join… =====
     Same-page links glide to the section (just under the sticky menu); arriving from another page
     jumps straight there once the page has its full height. */
  function target(hash){try{return hash&&hash.length>1&&document.querySelector(hash)}catch(e){return null}}
  function toEl(el,jump){
    if(window.lenis){lenis.resize();lenis.scrollTo(el,{offset:-72,immediate:!!jump,force:true})}
    else el.scrollIntoView({behavior:jump||reduce?'auto':'smooth'});
  }
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest('a[href*="#"]');if(!a)return;
    var u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname!==location.pathname)return;
    var el=target(u.hash);if(!el)return;
    e.preventDefault();if(location.hash!==u.hash)history.pushState(null,'',u.hash);toEl(el,false);
  });
  window.addEventListener('load',function(){var el=target(location.hash);if(el)setTimeout(function(){toEl(el,true)},60)});

  /* ===== Carousel (For Business, testimonials): the row scrolls sideways; the dots jump to a card and follow swipes ===== */
  document.querySelectorAll('[data-carousel]').forEach(function(box){
    var track=box.querySelector('.fb-track'),dots=box.querySelector('.fb-dots'),btns=[].slice.call(dots.children),cards=track.children,goal=-1;
    if(cards.length<2)return;
    function step(){return cards[1].offsetLeft-cards[0].offsetLeft}
    function light(n){btns.forEach(function(b,i){if(i===n)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
    /* after a click the chosen dot stays lit while the row slides past the cards in between */
    function mark(){var n=Math.round(track.scrollLeft/(step()||1));if(goal>-1&&n!==goal)return;goal=-1;light(n)}
    btns.forEach(function(b,i){b.addEventListener('click',function(){goal=i;light(i);track.scrollTo({left:i*step(),behavior:reduce?'auto':'smooth'})})});
    ['pointerdown','touchstart','wheel','keydown'].forEach(function(ev){track.addEventListener(ev,function(){goal=-1},{passive:true})});
    track.addEventListener('scroll',mark,{passive:true});
    dots.hidden=false;mark();
  });

  /* ===== Gallery lightbox (any group of .g-tile buttons) ===== */
  var lb=document.getElementById('lightbox');
  if(lb){
    var tiles=[],cur=0,lbI=document.getElementById('lbImg'),lbC=document.getElementById('lbCap');
    function openLB(i){cur=(i+tiles.length)%tiles.length;var im=tiles[cur].querySelector('img');if(!im)return;lbI.src=im.src;lbI.alt=im.alt;lbC.textContent=im.alt;if(!lb.open){try{lb.showModal()}catch(e){lb.setAttribute('open','')}}}
    var group=[].slice.call(document.querySelectorAll('.g-tile'));
    group.forEach(function(t,i){t.addEventListener('click',function(){tiles=group;openLB(i)})});
    document.getElementById('lbPrev').addEventListener('click',function(){openLB(cur-1)});
    document.getElementById('lbNext').addEventListener('click',function(){openLB(cur+1)});
    document.getElementById('lbClose').addEventListener('click',function(){lb.close?lb.close():lb.removeAttribute('open')});
    lb.addEventListener('keydown',function(e){if(e.key==='ArrowRight')openLB(cur+1);if(e.key==='ArrowLeft')openLB(cur-1)});
  }

  /* ===== Cookie consent + Google Analytics (set up in src/components/Analytics.astro) ===== */
  function choice(){try{return localStorage.getItem('hx-consent')}catch(e){return null}}
  var cc=document.getElementById('cookieBanner');
  /* while the banner is open the footer gets extra room underneath, so the banner never covers the Light/Dark switch */
  if(cc){
    var ccSpace=function(){document.documentElement.style.setProperty('--cc-space',cc.hidden?'0px':(cc.offsetHeight+24)+'px')};
    new MutationObserver(ccSpace).observe(cc,{attributes:true,attributeFilter:['hidden']});
    if(window.ResizeObserver)new ResizeObserver(ccSpace).observe(cc);
    ccSpace();
  }
  function consent(v){
    try{localStorage.setItem('hx-consent',v)}catch(e){}
    if(window.gtag)gtag('consent','update',{analytics_storage:v});
    if(v==='granted'&&window.hxLoadGA)hxLoadGA();
    if(v==='denied'){
      /* changed their mind: remove the analytics cookies already set */
      document.cookie.split(';').forEach(function(c){
        var n=c.split('=')[0].trim();if(!/^_ga/.test(n))return;
        var host=location.hostname,base=host.replace(/^www\./,'');
        ['','; domain='+host,'; domain=.'+base].forEach(function(d){document.cookie=n+'=; Max-Age=0; path=/'+d});
      });
    }
    if(cc)cc.hidden=true;
  }
  if(cc){
    if(!choice())cc.hidden=false;
    cc.addEventListener('click',function(e){var b=e.target.closest('[data-consent]');if(b)consent(b.dataset.consent)});
  }
  /* "Cookie settings" (footer, privacy page) reopens the banner */
  document.querySelectorAll('#cookieSettings,[data-cookie-settings]').forEach(function(b){if(cc)b.addEventListener('click',function(){cc.hidden=false;cc.querySelector('[data-consent="granted"]').focus()})});

  /* events (sent only after Accept): booking clicks and contact messages */
  function track(name,params){if(choice()==='granted'&&window.gtag)gtag('event',name,params||{})}
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');if(!a||!/luma\.com/.test(a.getAttribute('href')))return;
    var card=a.closest('.cls'),title=card?card.querySelector('h3'):document.querySelector('.sd-title');
    track('book_click',{session:title?title.textContent.trim():'',link_location:card?'card':'session_page'});
  });

  /* ===== Contact ===== */
  var btn=document.getElementById('copyBtn'),msg=document.getElementById('copyMsg'),email='hello@hiveworx.com';
  if(btn)btn.addEventListener('click',function(){
    function fallback(){var r=document.createRange();r.selectNodeContents(document.getElementById('email'));var s=getSelection();s.removeAllRanges();s.addRange(r);msg.textContent=T('Address selected. Press Ctrl/Cmd+C to copy.','Endereço selecionado. Carrega em Ctrl/Cmd+C para copiar.')}
    try{navigator.clipboard.writeText(email).then(function(){msg.textContent=T('Copied hello@hiveworx.com','hello@hiveworx.com copiado')},fallback)}catch(e){fallback()}
  });

  /* buttons like "Become a mentor" or "Partner with us" pre-select who you are, also from other pages */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[data-who]');if(!a)return;
    try{sessionStorage.setItem('hx-who',a.dataset.who)}catch(err){}
    if(window.hxWho)window.hxWho(a.dataset.who);
  });

  /* Messages go through Formspree (form "Hiveworx website"), which emails them to hello@hiveworx.com;
     the visitor's address becomes the reply-to. Clear FORM_ENDPOINT to open the visitor's email app instead. */
  var FORM_ENDPOINT='https://formspree.io/f/xeaonrwb';
  var form=document.getElementById('contactForm');
  if(form){
    var F={name:form.elements.name,email:form.elements.email,who:form.elements.who,topic:form.elements.topic,message:form.elements.message},
        status=document.getElementById('ct-status'),count=document.getElementById('ct-count');
    var RULES={
      name:function(v){return v?'':T('Please tell us your name.','Diz-nos o teu nome.')},
      email:function(v){return !v?T('Please add your email so we can reply.','Indica o teu email para te podermos responder.'):/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)?'':T('That email doesn’t look right. Check for typos.','Este email não parece correto. Verifica se há gralhas.')},
      who:function(v){return v?'':T('Please choose who you are.','Indica quem és.')},
      topic:function(v){return v?'':T('Add a short topic.','Indica um assunto curto.')},
      message:function(v){return v?'':T('Write your message.','Escreve a tua mensagem.')}
    };
    function check(k){
      var el=F[k],err=RULES[k](el.value.trim()),box=document.getElementById(el.id+'-err');
      box.textContent=err;
      if(err){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',box.id)}else{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')}
      return !err;
    }
    Object.keys(F).forEach(function(k){
      F[k].addEventListener('blur',function(){if(F[k].value.trim()||F[k].hasAttribute('aria-invalid'))check(k)});
      F[k].addEventListener('input',function(){if(F[k].hasAttribute('aria-invalid'))check(k)});
    });
    F.who.addEventListener('change',function(){check('who')});
    F.message.addEventListener('input',function(){count.textContent=F.message.value.length+' / 2000'});
    window.hxWho=function(v){F.who.value=v;check('who')};
    try{var w=sessionStorage.getItem('hx-who');if(w){sessionStorage.removeItem('hx-who');F.who.value=w}}catch(err){}

    form.addEventListener('submit',function(e){
      e.preventDefault();
      status.textContent='';status.classList.remove('is-error');
      var ok=true,first=null;
      Object.keys(F).forEach(function(k){if(!check(k)){ok=false;first=first||F[k]}});
      if(!ok){first.focus();return}
      var d={name:F.name.value.trim(),email:F.email.value.trim(),who:F.who.value,topic:F.topic.value.trim(),message:F.message.value.trim()};
      if(FORM_ENDPOINT){
        var sb=form.querySelector('[type=submit]');sb.disabled=true;
        /* "language" tells us which language to reply in */
        var payload={name:d.name,email:d.email,'I am a':d.who,topic:d.topic,message:d.message,language:PT?'Português':'English',
          _subject:'['+d.who+(PT?' · PT':'')+'] '+d.topic+' · Hiveworx website',_gotcha:form.elements._gotcha?form.elements._gotcha.value:''};
        fetch(FORM_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)})
          .then(function(r){if(!r.ok)throw 0;track('generate_lead',{who:d.who});form.reset();count.textContent='0 / 2000';status.textContent=T('Thanks, '+d.name+'. Your message was sent. We’ll reply to '+d.email+'.','Obrigado, '+d.name+'. A tua mensagem foi enviada. Responderemos para '+d.email+'.')})
          .catch(function(){status.classList.add('is-error');status.textContent=T('Your message couldn’t be sent. Try again, or email hello@hiveworx.com.','Não foi possível enviar a mensagem. Tenta outra vez, ou escreve para hello@hiveworx.com.')})
          .then(function(){sb.disabled=false});
        return;
      }
      var body='Name: '+d.name+'\nEmail: '+d.email+'\nI am a: '+d.who+'\n\n'+d.message;
      location.href='mailto:hello@hiveworx.com?subject='+encodeURIComponent('['+d.who+'] '+d.topic)+'&body='+encodeURIComponent(body);
      status.textContent=T('Your email app should open with the message ready to send. If nothing happened, email us at hello@hiveworx.com.','A tua aplicação de email deverá abrir com a mensagem pronta a enviar. Se nada acontecer, escreve-nos para hello@hiveworx.com.');
    });
  }
})();
