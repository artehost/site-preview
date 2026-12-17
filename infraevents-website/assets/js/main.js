/* InfraEvents — interaction + motion
   GSAP + ScrollTrigger (scroll choreography), Lenis (smooth scroll), SVG (all graphics/motion). */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = window.matchMedia('(pointer:fine)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var G = window.gsap, ST = window.ScrollTrigger;
  var motion = !!(G && ST) && !RM;
  var lenis = null;
  var CFG = window.IE_CONFIG || {};

  try { sessionStorage.setItem('ie-seen', '1'); } catch (e) {}
  window.__ieReady = true;

  /* ------------------------------------------------------------------ helpers */
  function splitWords(el) {
    var words = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = doc.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(doc.createTextNode(' ')); return; }
            var w = doc.createElement('span'); w.className = 'w';
            var i = doc.createElement('span'); i.className = 'wi'; i.textContent = p;
            w.appendChild(i); frag.appendChild(w); words.push(i);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SVG') { walk(n); }
      });
    })(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
    el.classList.add('is-split');
    return words;
  }

  /* ------------------------------------------------------------------ smooth scroll */
  function initScroll() {
    if (!motion || typeof window.Lenis === 'undefined') return;
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: .95 });
    lenis.on('scroll', ST.update);
    G.ticker.add(function (t) { lenis.raf(t * 1000); });
    G.ticker.lagSmoothing(0);
  }
  function scrollToEl(target, immediate) {
    var off = -(parseInt(getComputedStyle(html).getPropertyValue('--hdr')) || 76) + 1;
    if (lenis) lenis.scrollTo(target, { offset: off, immediate: !!immediate, duration: 1.4 });
    else { var y = (typeof target === 'number' ? target : target.getBoundingClientRect().top + window.pageYOffset) + off; window.scrollTo({ top: y, behavior: immediate || RM ? 'auto' : 'smooth' }); }
  }

  /* ------------------------------------------------------------------ header / menus */
  function initHeader() {
    var hdr = $('#hdr'), bar = $('.progress'), solidPage = doc.body.getAttribute('data-header') === 'solid';
    var last = 0, ticking = false;
    function onScroll() {
      var y = window.pageYOffset, h = doc.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
      if (!solidPage) hdr.classList.toggle('is-solid', y > 60);
      var open = hdr.classList.contains('is-open') || $('.has-mega.open');
      if (y > 420 && y > last + 6 && !open) hdr.classList.add('is-hidden');
      else if (y < last - 6 || y < 200) hdr.classList.remove('is-hidden');
      last = y; ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    // mega
    var mi = $('.has-mega'), mb = mi && $('.nav__btn', mi), timer;
    function setMega(o) { if (!mi) return; mi.classList.toggle('open', o); mb.setAttribute('aria-expanded', o ? 'true' : 'false'); if (o) hdr.classList.remove('is-hidden'); }
    if (mi) {
      mb.addEventListener('click', function () { setMega(!mi.classList.contains('open')); });
      if (FINE) {
        mi.addEventListener('mouseenter', function () { clearTimeout(timer); setMega(true); });
        mi.addEventListener('mouseleave', function () { timer = setTimeout(function () { setMega(false); }, 160); });
      }
      mi.addEventListener('focusout', function (e) { if (!mi.contains(e.relatedTarget)) setMega(false); });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMega(false); closeDrawer(); } });
      doc.addEventListener('click', function (e) { if (!mi.contains(e.target)) setMega(false); });
    }

    // drawer
    var burger = $('.burger'), drawer = $('#drawer');
    function closeDrawer() {
      if (!drawer.classList.contains('open')) return;
      drawer.classList.remove('open'); hdr.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
      if (lenis) lenis.start(); doc.body.style.overflow = ''; burger.focus();
    }
    window.__closeDrawer = closeDrawer;
    function openDrawer() {
      drawer.classList.add('open'); hdr.classList.add('is-open'); hdr.classList.remove('is-hidden'); burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
      if (lenis) lenis.stop(); doc.body.style.overflow = 'hidden';
      var f = $('a', drawer); if (f) setTimeout(function () { f.focus(); }, 400);
    }
    if (burger) {
      burger.addEventListener('click', function () { drawer.classList.contains('open') ? closeDrawer() : openDrawer(); });
      drawer.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        var f = $$('a,button', drawer).concat([burger]); var first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); burger.focus(); }
        else if (!e.shiftKey && doc.activeElement === burger) { e.preventDefault(); first.focus(); }
      });
      window.addEventListener('resize', function () { if (window.innerWidth > 1060) closeDrawer(); });
    }
  }

  /* ------------------------------------------------------------------ page transitions */
  function initTransitions() {
    var pt = $('.pt'); if (!pt) return;
    var polys = $$('polygon', pt);
    function cover(done) {
      pt.classList.add('is-on');
      if (!motion) { done(); return; }
      G.set(polys, { transformOrigin: 'left center' });
      G.fromTo(polys, { scaleX: 0 }, { scaleX: 1, duration: .55, stagger: .06, ease: 'power3.inOut', onComplete: done });
      setTimeout(done, 1500);
    }
    var gone = false;
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var href = a.getAttribute('href');
      if (a.target && a.target !== '_self' || a.hasAttribute('download') || /^(mailto:|tel:|javascript:)/.test(href)) return;
      var url; try { url = new URL(a.href, location.href); } catch (er) { return; }
      if (url.origin !== location.origin) return;
      var samePage = url.pathname === location.pathname;
      if (samePage && url.hash) {
        var t = $(url.hash); if (t) { e.preventDefault(); if (window.__closeDrawer) window.__closeDrawer(); scrollToEl(t); history.replaceState(null, '', url.hash); }
        return;
      }
      if (samePage && url.search === location.search) { e.preventDefault(); return; }
      e.preventDefault();
      if (gone) return; gone = true;
      var go = function () { try { sessionStorage.setItem('ie-nav', '1'); } catch (er) {} location.href = url.href; };
      var called = false; var once = function () { if (!called) { called = true; go(); } };
      cover(once);
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) { gone = false; pt.classList.remove('is-on'); html.classList.remove('is-entering'); G && G.set(polys, { scaleX: 0 }); }
    });
  }
  function uncover(done) {
    var pt = $('.pt'); var polys = $$('polygon', pt);
    try { sessionStorage.removeItem('ie-nav'); } catch (e) {}
    if (!motion) { html.classList.remove('is-entering'); pt.classList.remove('is-on'); done(); return; }
    pt.classList.add('is-on');
    G.set(polys, { scaleX: 1, transformOrigin: 'right center' });
    html.classList.remove('is-entering');
    G.to(polys, { scaleX: 0, duration: .7, stagger: .06, ease: 'power3.inOut', delay: .08, onComplete: function () { pt.classList.remove('is-on'); } });
    setTimeout(done, 420);
  }
  function preload(done) {
    var pre = $('.pre');
    if (!pre || !html.classList.contains('has-pre')) { if (pre) pre.remove(); done(); return; }
    if (!motion) { pre.remove(); html.classList.remove('has-pre'); done(); return; }
    var rects = $$('.pm', pre);
    G.set(rects, { attr: { width: 0 } });
    var tl = G.timeline({ onComplete: function () { pre.remove(); html.classList.remove('has-pre'); } });
    tl.to(rects, { attr: { width: 794 }, duration: .7, stagger: .12, ease: 'power3.inOut' })
      .to($('.pre__bar i', pre), { scaleX: 1, duration: 1, ease: 'power2.inOut' }, 0)
      .from($('.pre__t', pre), { opacity: 0, y: 10, duration: .6 }, .3)
      .add(function () { done(); }, '+=.1')
      .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'power4.inOut' }, '<');
    setTimeout(function () { if (pre.parentNode) { pre.remove(); html.classList.remove('has-pre'); done(); } }, 4500);
  }

  /* ------------------------------------------------------------------ cursor + magnetic */
  function initCursor() {
    if (!FINE || !motion) return;
    var cur = $('.cur'); if (!cur) return;
    var txt = $('text', cur);
    var qx = G.quickTo(cur, 'x', { duration: .45, ease: 'power3' }), qy = G.quickTo(cur, 'y', { duration: .45, ease: 'power3' });
    window.addEventListener('pointermove', function (e) { qx(e.clientX); qy(e.clientY); cur.classList.add('on'); }, { passive: true });
    doc.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
    $$('[data-cursor]').forEach(function (el) {
      el.addEventListener('mouseenter', function () { txt.textContent = el.getAttribute('data-cursor'); cur.classList.add('big'); });
      el.addEventListener('mouseleave', function () { cur.classList.remove('big'); });
    });
    $$('.btn:not(.btn--sm)').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect(); G.to(b, { x: (e.clientX - r.left - r.width / 2) * .18, y: (e.clientY - r.top - r.height / 2) * .28, duration: .4, ease: 'power3.out' });
      });
      b.addEventListener('pointerleave', function () { G.to(b, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.5)' }); });
    });
  }

  /* ------------------------------------------------------------------ generic scroll motion */
  function initReveals() {
    if (!motion) return;
    $$('[data-split]').forEach(function (el) {
      if (el.hasAttribute('data-hero-h')) return;
      var words = splitWords(el);
      G.set(words, { yPercent: 112 });
      ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { G.to(words, { yPercent: 0, duration: 1.1, stagger: .045, ease: 'power4.out' }); } });
    });
    ST.batch('[data-reveal]', { start: 'top 91%', once: true, onEnter: function (els) { G.to(els, { opacity: 1, y: 0, duration: 1.1, stagger: .09, ease: 'power3.out', overwrite: true }); } });
    $$('[data-img]').forEach(function (el) {
      var im = $('img', el);
      ST.create({
        trigger: el, start: 'top 88%', once: true, onEnter: function () {
          G.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'power4.inOut' });
          if (im) G.fromTo(im, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'power3.out' });
        }
      });
    });
    // parallax
    [['.hero__media img', -9, 0], ['.phero__img img', 0, -10], ['.orange__img img', -4, 4], ['.story__img img', -4, 4], ['.bp__img img', 0, -12]].forEach(function (p) {
      $$(p[0]).forEach(function (img) {
        var trg = img.closest('section') || img.parentNode;
        G.fromTo(img, { yPercent: p[1] }, { yPercent: p[2], ease: 'none', scrollTrigger: { trigger: trg, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });
    $$('.gal figure:not(.zoom) img,.pf__img img,.pe__img img').forEach(function (img) {
      if (img.closest('.zoom')) return;
      if (!img.closest('.gal')) return;
      G.fromTo(img, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: img.closest('figure'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // phero stripe
    $$('.phero__stripe .ps').forEach(function (p, i) {
      G.from(p, { yPercent: -120, xPercent: 40, opacity: 0, duration: 1.4, delay: .5 + i * .15, ease: 'power4.out' });
    });
    // footer
    var big = $('[data-big]');
    if (big) G.from(big, { yPercent: 100, duration: 1.3, ease: 'power4.out', scrollTrigger: { trigger: '.ftr', start: 'top 85%', once: true } });
    var mark = $('[data-mark]');
    if (mark) G.fromTo(mark, { yPercent: -14, xPercent: 6 }, { yPercent: 6, xPercent: -2, ease: 'none', scrollTrigger: { trigger: '.ftr', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    // blueprint side annotations + callouts
    $$('.bp__side--l').forEach(function (el) { G.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.8, ease: 'power3.inOut', scrollTrigger: { trigger: '.bp__stage', start: 'top 75%', once: true } }); });
    $$('.bp__side--r').forEach(function (el) { G.fromTo(el, { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.8, ease: 'power3.inOut', scrollTrigger: { trigger: '.bp__stage', start: 'top 75%', once: true } }); });
    $$('.callout').forEach(function (c, i) {
      var line = $('[data-cl]', c), dot = $('.cd', c), sp = $('span', c);
      var tl = G.timeline({ scrollTrigger: { trigger: '.bp__stage', start: 'top 60%', once: true }, delay: i * .25 });
      tl.from(dot, { scale: 0, transformOrigin: 'center', duration: .5, ease: 'back.out(3)' }).from(line, { scaleX: 0, transformOrigin: 'left', duration: .6, ease: 'power3.out' }, '-=.1').from(sp, { opacity: 0, x: -10, duration: .5 }, '-=.2');
    });
    var scope = $('[data-scope]'); if (scope) G.to(scope, { '--p': 1, duration: 1.8, ease: 'power3.inOut', scrollTrigger: { trigger: scope, start: 'top 88%', once: true } });
    var cs = $('.chero__svg'); if (cs) G.from(cs, { clipPath: 'inset(0 0 100% 0)', duration: 2, ease: 'power3.inOut', delay: .4 });
  }

  /* ------------------------------------------------------------------ HOME specifics */
  function heroIntro() {
    var h = $('[data-hero]'); if (!h) return;
    if (!motion) return;
    var tl = G.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('.hero__media img', { scale: 1.18, duration: 2.2, ease: 'power3.out' }, 0)
      .from('[data-hs="panel"]', { x: -340, duration: 1.3, ease: 'power4.inOut' }, 0)
      .from('[data-hs="or"]', { x: -140, y: -240, opacity: 0, duration: 1.1, stagger: .18 }, .35)
      .from('[data-hs="glass"]', { opacity: 0, duration: 1.2 }, .5)
      .from('[data-hl]', { opacity: 0, duration: 1.2, stagger: .15 }, .7);
    var hh = $('[data-hero-h]'); var words = splitWords(hh);
    G.set(words, { yPercent: 112 });
    tl.to(words, { yPercent: 0, duration: 1.2, stagger: .07 }, .55)
      .from('[data-hero-in]', { y: 30, opacity: 0, duration: 1, stagger: .12 }, .8)
      .from('.hs', { scale: 0, opacity: 0, duration: .8, stagger: .15, ease: 'back.out(2.5)' }, 1.4)
      .from('.ill', { opacity: 0, duration: 1 }, 1.4)
      .from('.scrollcue', { opacity: 0, y: 20, duration: 1 }, 1.6);
    // hero scroll: slow zoom-out + fade panel
    G.to('.hero__shape', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hero__in', { yPercent: -10, opacity: .0, ease: 'none', scrollTrigger: { trigger: h, start: '30% top', end: 'bottom 20%', scrub: true } });
  }

  function initOrange() {
    var p = $('[data-orange-panel]'); if (!p || !motion) return;
    G.from(p, { yPercent: 12, opacity: 0, duration: 1.4, ease: 'power4.out', scrollTrigger: { trigger: '.orange', start: 'top 70%', once: true } });
    G.from('.orange__img', { clipPath: 'inset(100% 0 0 0)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: { trigger: '.orange', start: 'top 70%', once: true } });
  }

  function initProcess() {
    var wrap = $('[data-steps]'); if (!wrap) return;
    var steps = $$('[data-step]', wrap);
    function setP(p) {
      wrap.style.setProperty('--p', p);
      steps.forEach(function (s, i) { s.classList.toggle('on', p >= i / 5 + .035); });
      $('.steps__rail', wrap).style.setProperty('--p', p);
    }
    if (!motion) { setP(1); return; }
    ST.create({ trigger: wrap, start: 'top 72%', end: 'bottom 55%', scrub: .4, onUpdate: function (s) { setP(s.progress); } });
    setP(0);
  }

  function initFlow() {
    var tabs = $$('.ftab'); if (!tabs.length) return;
    var imgs = $$('#flimgs img'), live = $('#flive'), cur = 0, timer = null, userMoved = false, inView = false, hovering = false;
    function set(i, user) {
      cur = i;
      tabs.forEach(function (t, k) {
        var on = k === i; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; t.style.setProperty('--b', on ? 0 : 1);
      });
      imgs.forEach(function (m, k) { m.classList.toggle('on', k === i); });
      var tpl = $('template[data-live="' + i + '"]');
      if (tpl) { var h3 = $('h3', live), p = $('p', live); var src = tpl.content; h3.textContent = $('h3', src).textContent; p.textContent = $('p', src).textContent; var a = $('a', live); if (a) a.remove(); live.appendChild($('a', src).cloneNode(true)); }
      if (motion) G.fromTo(live.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .7, stagger: .07, ease: 'power3.out' });
      if (user) userMoved = true;
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { set(k, true); });
      t.addEventListener('keydown', function (e) {
        var n = null; if (e.key === 'ArrowRight') n = (k + 1) % tabs.length; if (e.key === 'ArrowLeft') n = (k + tabs.length - 1) % tabs.length;
        if (n !== null) { e.preventDefault(); tabs[n].focus(); set(n, true); }
      });
    });
    var stage = $('.flow__stage');
    stage.addEventListener('mouseenter', function () { hovering = true; }); stage.addEventListener('mouseleave', function () { hovering = false; });
    set(0);
    if (!RM) {
      timer = setInterval(function () { if (inView && !userMoved && !hovering && !doc.hidden) set((cur + 1) % tabs.length); }, 5200);
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: .35 }).observe(stage);
    }
    if (motion) {
      G.from('.flow__img', { clipPath: 'polygon(0 0,0 0,0 50%,0 100%,0 100%,0 50%)', duration: 1.6, ease: 'power4.inOut', scrollTrigger: { trigger: '.flow', start: 'top 60%', once: true } });
      G.fromTo('.flow__lines', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.6, ease: 'power3.inOut', scrollTrigger: { trigger: '.flow', start: 'top 55%', once: true } });
      G.fromTo('.ftab', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .1, ease: 'power3.out', immediateRender: true, scrollTrigger: { trigger: '.flow__tabs', start: 'top 95%', once: true } });
    }
  }

  function initCTA() {
    var st = $('[data-glass-stage]'); if (!st) return;
    var bars = $$('[data-bar]');
    if (motion) {
      G.fromTo('.glass', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: st, start: 'top 85%', once: true } });
      bars.forEach(function (b) { G.to(b, { '--p': 1, duration: 2, ease: 'power3.inOut', scrollTrigger: { trigger: st, start: 'top 75%', once: true } }); });
      G.fromTo('.cta__lines', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 2, ease: 'power3.inOut', scrollTrigger: { trigger: '.cta', start: 'top 60%', once: true } });
      $$('.glass').forEach(function (g, i) { G.to(g, { yPercent: (i % 2 ? 10 : -12), ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } }); });
      G.fromTo('.cta__bg img', { yPercent: 8 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
      if (FINE) {
        var gl = $$('.glass');
        st.addEventListener('pointermove', function (e) {
          var r = st.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          gl.forEach(function (g, i) { G.to(g, { x: x * (i + 1) * -14, rotateY: x * 5, rotateX: y * -5, transformPerspective: 900, duration: .9, ease: 'power3.out', overwrite: 'auto' }); });
        });
      }
    } else bars.forEach(function (b) { b.style.setProperty('--p', 1); });
  }

  /* ------------------------------------------------------------------ schematic */
  function initSchematics() {
    $$('[data-sch]').forEach(function (sec) {
      var zones = $$('[data-zone]', sec), capT = $('[data-cap-t]', sec), capP = $('[data-cap-p]', sec);
      var tpl = {}; $$('template[data-z]', sec).forEach(function (t) { tpl[t.getAttribute('data-z')] = { t: t.getAttribute('data-t'), p: t.innerHTML }; });
      var ids = []; zones.forEach(function (z) { var id = z.getAttribute('data-zone'); if (ids.indexOf(id) < 0) ids.push(id); });
      var touched = false, inView = false, idx = -1;
      function show(id, user) {
        var d = tpl[id]; if (!d) return;
        zones.forEach(function (z) { z.classList.toggle('on', z.getAttribute('data-zone') === id); });
        var nn = $('[data-zone="' + id + '"] .nn', sec);
        capT.innerHTML = '<i>' + (nn ? nn.textContent : '') + '</i>' + d.t; capP.textContent = d.p;
        if (user) touched = true;
      }
      zones.forEach(function (z) {
        var id = z.getAttribute('data-zone');
        z.addEventListener('mouseenter', function () { show(id, true); });
        z.addEventListener('focus', function () { show(id, true); });
        z.addEventListener('click', function () { show(id, true); });
        z.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(id, true); } });
      });
      var svg = $('svg', sec);
      if (RM && svg && svg.pauseAnimations) svg.pauseAnimations();
      if (!RM) {
        setInterval(function () { if (inView && !touched && !doc.hidden) { idx = (idx + 1) % ids.length; show(ids[idx]); } }, 3200);
        if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: .4 }).observe(sec);
      }
      if (motion) {
        G.from($$('[data-zone]', sec), { opacity: 0, y: 16, duration: .8, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
        G.from($$('.flowp,.bound', sec), { opacity: 0, duration: 1.2, stagger: .05, scrollTrigger: { trigger: sec, start: 'top 70%', once: true } });
      }
    });
  }

  /* ------------------------------------------------------------------ projects filter */
  function initFilter() {
    var list = $('[data-plist]'); if (!list) return;
    var chips = $$('.chip'), items = $$('.pe', list);
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-f');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        list.classList.toggle('filtered', f !== 'all');
        var vis = [];
        items.forEach(function (it) { var show = f === 'all' || it.getAttribute('data-cat') === f; it.classList.toggle('is-off', !show); if (show) vis.push(it); });
        if (motion) { G.set($$('.pe__img', list), { clipPath: 'none' }); G.fromTo(vis, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out' }); ST.refresh(); }
      });
    });
  }

  /* ------------------------------------------------------------------ contact */
  function initContact() {
    var form = $('#enq'); if (!form) return;
    var radios = $$('input[name="type"]', form), routes = $$('.route'), xs = $$('.fld--x', form), stat = $('#fstat');
    function setType(t) {
      radios.forEach(function (r) { r.checked = r.value === t; });
      routes.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-route') === t); });
      xs.forEach(function (x) { x.classList.toggle('show', x.getAttribute('data-x').split(' ').indexOf(t) > -1); });
    }
    var q = new URLSearchParams(location.search).get('type'); setType(['general', 'project', 'tender'].indexOf(q) > -1 ? q : 'general');
    radios.forEach(function (r) { r.addEventListener('change', function () { setType(r.value); }); });
    routes.forEach(function (b) { b.addEventListener('click', function () { setType(b.getAttribute('data-route')); var f = $('#f-name'); if (f) f.focus({ preventScroll: true }); }); });
    // details from config
    var det = $('#cdet'), h = '';
    if (CFG.phone) h += '<div><h3>Phone</h3><a href="tel:' + CFG.phone.replace(/[^+\d]/g, '') + '">' + CFG.phone + '</a></div>';
    if (CFG.email) h += '<div><h3>Email</h3><a href="mailto:' + CFG.email + '">' + CFG.email + '</a></div>';
    if (CFG.address) h += '<div><h3>Address</h3><p>' + CFG.address + '</p></div>';
    if (h && det) { det.innerHTML = h; det.hidden = false; }
    var rules = { name: 'Please enter your name.', organisation: 'Please enter your organisation.', email: 'Please enter a valid email address.', message: 'Please tell us a little about the event or project.', consent: 'Please confirm to continue.' };
    var ids = { name: 'e-name', organisation: 'e-org', email: 'e-email', message: 'e-msg', consent: 'e-consent' };
    function check() {
      var first = null;
      Object.keys(rules).forEach(function (n) {
        var el = form.elements[n], bad = false;
        if (n === 'consent') bad = !el.checked; else if (n === 'email') bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()); else bad = !el.value.trim();
        el.setAttribute('aria-invalid', bad ? 'true' : 'false'); $('#' + ids[n]).textContent = bad ? rules[n] : '';
        if (bad && !first) first = el;
      });
      return first;
    }
    $$('input,textarea', form).forEach(function (el) { el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') check(); }); });
    function ok() {
      $('#fields').style.display = 'none'; var s = $('#ok'); s.classList.add('show'); s.focus();
    }
    function msg(t, bad) { stat.hidden = false; stat.className = 'fstat' + (bad ? ' bad' : ''); stat.textContent = t; }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); stat.hidden = true;
      var bad = check(); if (bad) { bad.focus(); return; }
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (CFG.endpoint) {
        var btn = $('button[type=submit]', form); btn.disabled = true;
        fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error('bad'); ok(); })
          .catch(function () { btn.disabled = false; msg('Sorry — your enquiry could not be sent just now. Please try again in a moment.', true); });
      } else if (CFG.email) {
        var body = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n');
        location.href = 'mailto:' + CFG.email + '?subject=' + encodeURIComponent('InfraEvents ' + data.type + ' enquiry') + '&body=' + encodeURIComponent(body);
        msg('Your email app should open with the enquiry ready to send. Please send it from there.', false);
      } else {
        msg('This form is not connected to an enquiry inbox yet, so nothing has been sent. Set the endpoint in assets/js/config.js to enable delivery.', true);
      }
    });
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    initScroll();
    initHeader();
    initTransitions();
    initFlow();
    initProcess();
    initSchematics();
    initFilter();
    initContact();
    var run = function () {
      try {
        if (motion) {
          initReveals(); heroIntro(); initOrange(); initCTA(); initCursor();
          var rt; var rf = function () { clearTimeout(rt); rt = setTimeout(function () { ST.refresh(); }, 200); };
          window.addEventListener('load', rf); window.addEventListener('resize', rf);
          $$('img[loading="lazy"]').forEach(function (im) { if (!im.complete) im.addEventListener('load', rf); });
          setTimeout(function () { ST.refresh(); }, 900); setTimeout(function () { ST.refresh(); }, 2800);
        } else { $$('[data-split]').forEach(function (e) { e.classList.add('is-split'); }); }
      } catch (err) { html.classList.add('reveal-fallback'); if (window.console) console.error(err); }
      if (location.hash && $(location.hash)) setTimeout(function () { scrollToEl($(location.hash), true); }, 60);
    };
    var go = function () { preload(run); };
    if (html.classList.contains('is-entering')) uncover(go); else go();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
