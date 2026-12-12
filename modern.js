/* HIMASTA modern layer: Lenis + GSAP/ScrollTrigger + Motion */
(function(){
  var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.setAttribute('data-theme','dark');
  // tampilkan @username IG di kartu anggota divisi bila data-ig sudah diisi
  document.querySelectorAll('.member[data-ig]').forEach(function(m){
    var u=(m.dataset.ig||'').replace(/\/+$/,'').split('/').pop();
    if(!u||u==='instagram.com'||m.querySelector('.member-ig'))return;
    var s=document.createElement('span');s.className='member-ig';s.textContent='@'+u.split('?')[0];
    var t=m.querySelector('.member-text');if(t)t.appendChild(s);
  });
  if(!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  var lenis;
  var touch=matchMedia('(hover: none)').matches;
  if(window.Lenis && !rm && !touch){
    lenis=new Lenis({duration:1.15,smoothWheel:true});
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(function(t){lenis.raf(t*1000)});
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function(a){
      a.addEventListener('click',function(e){var el=document.querySelector(a.getAttribute('href'));if(el){e.preventDefault();lenis.scrollTo(el,{offset:-70})}});
    });
  }
  if(rm) return;
  // Hero: satu urutan masuk yang terorkestrasi
  if(document.querySelector('.hx')){
    var tl=gsap.timeline({defaults:{ease:'power4.out'}});
    tl.from('.hx-emblem',{scale:.7,opacity:0,duration:1.6})
      .from('.hx-title span',{yPercent:60,opacity:0,duration:1,stagger:.08},'-=1.1')
      .from('.hx-sub,.hx-cta',{y:24,opacity:0,duration:.8,stagger:.12},'-=.5')
      .from('.hx-stats div',{y:30,opacity:0,duration:.7,stagger:.1},'-=.5');
    if(!touch) gsap.to('.hx-emblem',{yPercent:14,ease:'none',scrollTrigger:{trigger:'.hx',start:'top top',end:'bottom 20%',scrub:.5}});
    
  }
  // Motion: hitung angka & tombol magnetik
  if(window.Motion){
    document.querySelectorAll('[data-count]').forEach(function(el){
      var n=+el.dataset.count,suf=el.dataset.suffix||'';
      Motion.inView(el,function(){Motion.animate(0,n,{duration:1.8,ease:'easeOut',onUpdate:function(v){el.textContent=Math.round(v)+suf}})});
    });
    if(!touch) document.querySelectorAll('.hx-cta,.btn').forEach(function(b){
      b.addEventListener('pointermove',function(e){var r=b.getBoundingClientRect();Motion.animate(b,{x:(e.clientX-r.left-r.width/2)*.18,y:(e.clientY-r.top-r.height/2)*.3},{duration:.2})});
      b.addEventListener('pointerleave',function(){Motion.animate(b,{x:0,y:0},{type:'spring',stiffness:300,damping:14})});
    });
  }
  // Reveal bagian halaman (semua halaman)
  ScrollTrigger.batch('main section:not(.hx) > *',{start:'top 88%',once:true,
    onEnter:function(els){gsap.from(els,{y:36,opacity:0,duration:.7,stagger:.07,ease:'power3.out',overwrite:true,clearProps:'transform'})}});
})();
