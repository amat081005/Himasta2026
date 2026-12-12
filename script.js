/* =====================================================
   HIMASTA UNG - script.js (versi premium)
   Satu file untuk semua halaman. Setiap fitur memeriksa
   elemennya dulu, jadi tidak ada error di halaman lain.
   ===================================================== */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }
  };

  var lang = 'id';

  /* ---------- Util ---------- */
  function loadable(list) {
    return Promise.all(list.map(function (src) {
      return new Promise(function (resolve) {
        var im = new Image();
        im.onload = function () { resolve(src); };
        im.onerror = function () { resolve(null); };
        im.src = src;
      });
    })).then(function (arr) { return arr.filter(Boolean); });
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function avatarSvg(name) {
    var ini = String(name || '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase() || 'H';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#12366b"/>' +
      '<text x="60" y="76" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="#cfe8fb" text-anchor="middle">' + esc(ini) + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ---------- Geser jari (kiri/kanan) ---------- */
  function addSwipe(el, onLeft, onRight) {
    var x0 = 0, y0 = 0, on = false;
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { on = false; return; }
      on = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (!on) return;
      on = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) onLeft(); else onRight(); }
    }, { passive: true });
  }

  /* ---------- Mode gelap ---------- */
  function initTheme() {
    var btn = $('#themeToggle');
    var root = document.documentElement;
    function sync() {
      var dark = root.getAttribute('data-theme') === 'dark';
      if (btn) {
        btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
        btn.setAttribute('aria-label', dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap');
      }
    }
    sync();
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store.set('himasta-theme', next);
      sync();
    });
  }

  /* ---------- Foto yang gagal dimuat ---------- */
  function handleBrokenImage(img) {
    if (!img || img.tagName !== 'IMG') return;
    if (img.hasAttribute('data-avatar') && !img.dataset.fallbackDone) {
      var holder = img.closest('[data-name]');
      var name = img.dataset.name || (holder && holder.dataset.name) || img.alt || '';
      img.dataset.fallbackDone = '1';
      img.src = avatarSvg(name);
    } else if (img.hasAttribute('data-hide-on-error')) {
      var wrap = img.closest('button') || img.parentNode;
      if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    } else if (img.hasAttribute('data-gallery')) {
      var item = img.closest('.gallery-item');
      if (item && item.parentNode) item.parentNode.removeChild(item);
      updateGalleryEmpty();
    }
  }
  document.addEventListener('error', function (e) { handleBrokenImage(e.target); }, true);

  function checkImagesAlreadyBroken() {
    $$('img[data-avatar], img[data-gallery], img[data-hide-on-error]').forEach(function (img) {
      if (img.getAttribute('src') && img.complete && img.naturalWidth === 0) handleBrokenImage(img);
    });
  }

  /* ---------- Tahun footer ---------- */
  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Header, progress, kembali ke atas ---------- */
  function initScroll() {
    var header = $('.site-header');
    var bar = $('.progress');
    var top = $('.to-top');
    var ticking = false;

    function update() {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (header) header.classList.toggle('scrolled', y > 10);
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      if (top) top.classList.toggle('show', y > 600);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();

    if (top) top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    var toggle = $('#menuToggle');
    var menu = $('#navMenu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      menu.classList.toggle('active', open);
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    toggle.addEventListener('click', function () { setOpen(!menu.classList.contains('active')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('active') && !menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('active')) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) setOpen(false); });
  }

  /* ---------- Reveal saat scroll (dengan jeda bertahap) ---------- */
  function initReveal() {
    var els = $$('.reveal');
    if (!els.length) return;

    $$('[data-stagger]').forEach(function (box) {
      $$(':scope > .reveal', box).forEach(function (el, i) {
        el.style.setProperty('--d', (i % 6) * 90 + 'ms');
        el.dataset.staggered = '1';
      });
    });

    function done(el) {
      /* setelah muncul, lepas kelas reveal supaya efek hover kartu tidak terhambat jeda */
      if (!el.dataset.staggered) return;
      setTimeout(function () {
        el.classList.remove('reveal', 'in');
        el.style.removeProperty('--d');
      }, 1400);
    }

    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); done(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Hitung angka statistik ---------- */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length) return;

    function finalText(el) { return el.dataset.count + (el.dataset.suffix || ''); }
    function run(el) {
      var target = parseInt(el.dataset.count, 10) || 0;
      var suffix = el.dataset.suffix || '';
      var start = null, dur = 1400;
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + (p === 1 ? suffix : '');
        if (p < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach(function (el) { el.textContent = finalText(el); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Slideshow hero ---------- */
  function initHero() {
    var bg = $('.hero-bg');
    if (!bg) return;
    var list = (bg.dataset.slides || 'bg1.jpg,bg2.jpg,bg3.jpg').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    loadable(list).then(function (srcs) {
      if (!srcs.length) return;
      var slides = srcs.map(function (src, i) {
        var d = document.createElement('div');
        d.className = 'hero-slide' + (i === 0 ? ' is-on' : '');
        d.style.backgroundImage = 'url("' + src + '")';
        bg.appendChild(d);
        return d;
      });
      if (slides.length < 2 || reduceMotion) return;
      var idx = 0;
      setInterval(function () {
        slides[idx].classList.remove('is-on');
        idx = (idx + 1) % slides.length;
        slides[idx].classList.add('is-on');
      }, 5500);
    });
  }

  /* ---------- Bahasa ID / EN ---------- */
  function applyLang(next) {
    lang = next;
    $$('[data-lang]').forEach(function (el) { el.hidden = el.dataset.lang !== lang; });
    document.documentElement.lang = lang;
    var btn = $('#langToggle');
    if (btn) {
      btn.textContent = lang === 'id' ? 'EN' : 'ID';
      btn.setAttribute('aria-label', lang === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia');
    }
  }
  function initLang() {
    var btn = $('#langToggle');
    if (!btn) return;
    var saved = store.get('himasta-lang');
    if (saved === 'en') applyLang('en');
    btn.addEventListener('click', function () {
      var next = lang === 'id' ? 'en' : 'id';
      applyLang(next);
      store.set('himasta-lang', next);
    });
  }

  /* ---------- Toast & salin email ---------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function initCopy() {
    $$('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var text = btn.dataset.copy;
        var done = function () { toast(lang === 'id' ? 'Email disalin' : 'Email copied'); };
        var fallback = function () {
          try {
            var ta = document.createElement('textarea');
            ta.value = text; ta.setAttribute('readonly', '');
            ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            done();
          } catch (e) { toast(text); }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, fallback);
        } else { fallback(); }
      });
    });
  }

  /* ---------- Dialog (lightbox & profil) ---------- */
  var activeDialog = null;
  var lastFocus = null;

  function openDialog(el) {
    if (!el) return;
    if (activeDialog) closeDialog(true);
    lastFocus = document.activeElement;
    el.hidden = false;
    activeDialog = el;
    document.body.classList.add('no-scroll');
    var f = $('[data-autofocus]', el) || el;
    if (f.focus) f.focus({ preventScroll: true });
  }
  function closeDialog(silent) {
    if (!activeDialog) return;
    activeDialog.hidden = true;
    activeDialog = null;
    document.body.classList.remove('no-scroll');
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function initDialogs() {
    $$('.dialog, .lightbox').forEach(function (d) {
      d.addEventListener('click', function (e) {
        if (e.target === d || (e.target.closest && e.target.closest('[data-close]'))) closeDialog();
      });
    });
    document.addEventListener('keydown', function (e) {
      if (!activeDialog) return;
      if (e.key === 'Escape') { closeDialog(); return; }
      if (e.key === 'Tab') {
        var f = $$('button, a[href]', activeDialog).filter(function (x) { return !x.hidden && x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* Profil pengurus (dengan navigasi antar pengurus) */
  function initProfiles() {
    var modal = $('#profileModal');
    var cards = $$('[data-profile]');
    if (!modal || !cards.length) return;
    var card = $('.profile-card', modal);
    var img = $('#modalImg'), name = $('#modalName'), role = $('#modalRole'), desc = $('#modalDesc'), ig = $('#modalIg');
    var prev = $('#profPrev'), next = $('#profNext'), count = $('#profCount');
    var cur = 0;

    function fill(i, animate) {
      cur = (i + cards.length) % cards.length;
      var d = cards[cur].dataset;
      name.textContent = d.name || '';
      role.textContent = d.role || '';
      desc.textContent = d.desc || '';
      img.alt = d.name || '';
      img.dataset.name = d.name || '';
      delete img.dataset.fallbackDone;
      img.src = d.img || avatarSvg(d.name);
      if (d.ig) { ig.href = d.ig; ig.hidden = false; } else { ig.hidden = true; }
      if (count) count.textContent = (cur + 1) + ' / ' + cards.length;
      if (animate && card) {
        card.classList.remove('swap');
        void card.offsetWidth;
        card.classList.add('swap');
      }
    }

    cards.forEach(function (c, i) {
      c.addEventListener('click', function () { fill(i, false); openDialog(modal); });
    });
    addSwipe(modal, function () { fill(cur + 1, true); }, function () { fill(cur - 1, true); });
    if (prev) prev.addEventListener('click', function () { fill(cur - 1, true); });
    if (next) next.addEventListener('click', function () { fill(cur + 1, true); });
    document.addEventListener('keydown', function (e) {
      if (activeDialog !== modal) return;
      if (e.key === 'ArrowLeft') fill(cur - 1, true);
      if (e.key === 'ArrowRight') fill(cur + 1, true);
    });
  }

  /* Lightbox */
  function initLightbox() {
    var box = $('#lightbox');
    if (!box) return;
    var img = $('#lb-img'), cap = $('#lb-cap'), prev = $('.lb-prev', box), next = $('.lb-next', box);
    var group = [], idx = 0;

    function show() {
      var it = group[idx];
      if (!it) return;
      img.alt = it.title || '';
      img.src = it.src;
      cap.textContent = '';
      if (it.title) { var s = document.createElement('strong'); s.textContent = it.title; cap.appendChild(s); }
      if (it.sub) { var p = document.createElement('span'); p.textContent = it.sub; cap.appendChild(p); }
      var multi = group.length > 1;
      prev.hidden = !multi; next.hidden = !multi;
      var cnt = $('#lb-count'), igl = $('#lb-ig');
      if (cnt) { cnt.textContent = multi ? (idx + 1) + ' / ' + group.length : ''; cnt.hidden = !multi; }
      if (igl) {
        if (it.ig) { igl.href = it.ig; igl.hidden = false; } else { igl.hidden = true; igl.removeAttribute('href'); }
      }
    }
    function step(n) { if (group.length > 1) { idx = (idx + n + group.length) % group.length; show(); } }

    img.addEventListener('error', function () {
      cap.textContent = lang === 'en' ? 'This photo could not be loaded.' : 'Foto tidak dapat dimuat.';
    });
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    addSwipe(box, function () { step(1); }, function () { step(-1); });
    document.addEventListener('keydown', function (e) {
      if (activeDialog !== box) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });

    function open(items, i) { group = items; idx = i; show(); openDialog(box); }

    /* Galeri */
    $$('.gallery-item').forEach(function (item) {
      item.addEventListener('click', function () {
        var visible = $$('.gallery-item').filter(function (x) { return !x.hidden; });
        var items = visible.map(function (x) {
          var im = $('img', x);
          return { src: im ? im.getAttribute('src') : '', title: x.dataset.caption || '' };
        });
        open(items, Math.max(0, visible.indexOf(item)));
      });
    });

    /* Anggota divisi: geser antar anggota dalam divisi yang sama */
    $$('.member').forEach(function (m) {
      m.addEventListener('click', function () {
        var mates = $$('.member', m.parentNode);
        var items = mates.map(function (x) { return { src: x.dataset.src, title: x.dataset.name, sub: x.dataset.role, ig: x.dataset.ig || '' }; });
        open(items, Math.max(0, mates.indexOf(m)));
      });
    });

    /* Foto tim divisi */
    $$('.team-photo').forEach(function (t) {
      t.addEventListener('click', function () {
        open([{ src: t.dataset.src, title: t.dataset.name, sub: t.dataset.role }], 0);
      });
    });
  }

  /* ---------- Galeri: filter & slideshow ---------- */
  function updateGalleryEmpty() {
    var grid = $('.gallery-grid');
    var empty = $('#galleryEmpty');
    if (!grid || !empty) return;
    var any = $$('.gallery-item', grid).some(function (x) { return !x.hidden; });
    empty.hidden = any;
  }

  function initFilter() {
    var btns = $$('.filter-btn');
    if (!btns.length) return;
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.dataset.filter;
        $$('.gallery-item').forEach(function (it) { it.hidden = !(cat === 'all' || it.dataset.cat === cat); });
        btns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        updateGalleryEmpty();
      });
    });
  }

  function initSlideshow() {
    var box = $('#slideshow');
    if (!box) return;
    var list = (box.dataset.slides || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    loadable(list).then(function (srcs) {
      if (!srcs.length) { box.hidden = true; return; }
      var stage = $('.slide-stage', box), dots = $('.slide-dots', box);
      var prev = $('.slide-prev', box), next = $('.slide-next', box);
      var idx = 0, timer = null;

      var imgs = srcs.map(function (src, i) {
        var im = document.createElement('img');
        im.src = src; im.alt = 'Dokumentasi kegiatan HIMASTA ' + (i + 1);
        im.className = 'slide' + (i === 0 ? ' is-on' : '');
        stage.appendChild(im);
        return im;
      });
      var dotEls = srcs.map(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Slide ' + (i + 1));
        b.addEventListener('click', function () { go(i); restart(); });
        dots.appendChild(b);
        return b;
      });

      function go(n) {
        idx = (n + imgs.length) % imgs.length;
        imgs.forEach(function (im, i) { im.classList.toggle('is-on', i === idx); });
        dotEls.forEach(function (d, i) { d.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
      }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function restart() {
        stop();
        if (imgs.length > 1 && !reduceMotion) timer = setInterval(function () { go(idx + 1); }, 6000);
      }

      if (imgs.length < 2) { prev.hidden = true; next.hidden = true; dots.hidden = true; }
      prev.addEventListener('click', function () { go(idx - 1); restart(); });
      next.addEventListener('click', function () { go(idx + 1); restart(); });
      box.addEventListener('mouseenter', stop);
      box.addEventListener('mouseleave', restart);
      box.addEventListener('focusin', stop);
      box.addEventListener('focusout', restart);
      go(0); restart();
    });
  }

  /* ---------- Efek khusus halaman Tentang ---------- */
  function initTyping() {
    var el = $('#typing');
    if (!el) return;
    var text = el.dataset.text || '';
    if (reduceMotion) { el.textContent = text; return; }
    var i = 0;
    var started = false;
    function type() {
      if (i <= text.length) { el.textContent = text.slice(0, i++); setTimeout(type, 70); }
    }
    function start() { if (!started) { started = true; type(); } }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { start(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(el);
    } else { start(); }
  }

  function initGlow() {
    var section = $('#visiMisi');
    var glow = $('.mouse-glow');
    if (!section || !glow || reduceMotion) return;
    section.addEventListener('mousemove', function (e) {
      var r = section.getBoundingClientRect();
      glow.style.left = (e.clientX - r.left) + 'px';
      glow.style.top = (e.clientY - r.top) + 'px';
    });
  }

  function initTilt() {
    if (reduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('.vm-card').forEach(function (card) {
      var inner = card.firstElementChild;
      if (!inner) return;
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        inner.style.transform = 'rotateX(' + (-(y - r.height / 2) / 30).toFixed(2) + 'deg) rotateY(' + ((x - r.width / 2) / 30).toFixed(2) + 'deg)';
      });
      card.addEventListener('mouseleave', function () { inner.style.transform = ''; });
    });
  }

  /* ---------- Kartu miring 3D + kilau ---------- */
  function initCardTilt() {
    if (reduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (el.classList.contains('reveal')) return;
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.classList.add('is-tilting');
        el.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - py) * 9).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-tilting');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Kurva distribusi interaktif ---------- */
  function initCurve() {
    var svg = $('#curveSvg');
    var cur = $('#curveCursor');
    if (!svg || !cur) return;
    var mu = parseFloat(svg.dataset.mu), sig = parseFloat(svg.dataset.sig);
    var base = parseFloat(svg.dataset.base), amp = parseFloat(svg.dataset.amp);
    var line = $('.curve-cursor-line', cur), dot = $('.curve-cursor-dot', cur), label = $('.curve-label', cur);

    function cdf(z) {
      var t = 1 / (1 + 0.2316419 * Math.abs(z));
      var d = 0.3989423 * Math.exp(-z * z / 2);
      var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      return z > 0 ? 1 - p : p;
    }
    function move(e) {
      var r = svg.getBoundingClientRect();
      if (!r.width) return;
      var x = Math.max(20, Math.min(580, (e.clientX - r.left) / r.width * 600));
      var z = (x - mu) / sig;
      var y = base - amp * Math.exp(-0.5 * z * z);
      line.setAttribute('x1', x); line.setAttribute('x2', x);
      line.setAttribute('y1', y); line.setAttribute('y2', base);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      label.setAttribute('x', Math.max(150, Math.min(450, x)));
      label.textContent = 'z = ' + z.toFixed(2) + '  |  P(Z \u2264 z) = ' + Math.round(cdf(z) * 100) + '%';
      cur.classList.add('on');
    }
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
  }

  /* ---------- Transisi antar halaman ---------- */
  function initPageTransitions() {
    window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
    if (reduceMotion) return;
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target || a.hasAttribute('download')) return;
      var u;
      try { u = new URL(a.href, window.location.href); } catch (err) { return; }
      if (['http:', 'https:', 'file:'].indexOf(u.protocol) === -1) return;
      if (u.origin !== window.location.origin) return;
      if (u.pathname === window.location.pathname && u.search === window.location.search) return;
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(function () { window.location.href = a.href; }, 200);
    });
  }

  /* ---------- Penanda divisi aktif ---------- */
  function initChipSpy() {
    var chips = $$('.chip');
    if (!chips.length || !('IntersectionObserver' in window)) return;
    var map = {};
    chips.forEach(function (c) { map[c.getAttribute('href').slice(1)] = c; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        chips.forEach(function (c) { c.setAttribute('aria-current', 'false'); });
        var c = map[en.target.id];
        if (c) c.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.divisi-item').forEach(function (el) { io.observe(el); });
  }

  /* ---------- Mulai ---------- */
  function init() {
    var steps = [initTheme, initYear, initScroll, initMenu, initReveal, initCounters, initHero, initLang, initCopy,
      initDialogs, initProfiles, initLightbox, initFilter, initSlideshow, initTyping, initGlow, initTilt,
      initCardTilt, initCurve, initPageTransitions, initChipSpy, checkImagesAlreadyBroken];
    steps.forEach(function (fn) {
      try { fn(); } catch (err) { if (window.console) console.error('HIMASTA:', fn.name, err); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
