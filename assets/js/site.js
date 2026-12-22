/* Nova Farms, motion + interaction. No dependencies. Every effect has a reduced-motion path. */
(function () {
  'use strict';
  var d = document, w = window, html = d.documentElement;
  var NF = w.NF || { stores: [] };
  var RM = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var byId = function (id) { for (var i = 0; i < NF.stores.length; i++) if (NF.stores[i].id === id) return NF.stores[i]; return null; };

  /* ---------- split headings into words ---------- */
  var n = 0;
  $$('.split').forEach(function (el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var parts = c.textContent.split(/(\s+)/), frag = d.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(' ')); return; }
            var o = d.createElement('span'); o.className = 'w';
            var inn = d.createElement('span'); inn.textContent = p; inn.style.setProperty('--i', i++);
            o.appendChild(inn); frag.appendChild(o);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR' && c.tagName !== 'svg') walk(c);
      });
    })(el);
    n++;
  });

  /* ---------- reveal on scroll ---------- */
  var revealables = $$('.rv, .split, .h-creed__l');
  if (RM || !('IntersectionObserver' in w)) revealables.forEach(function (el) { el.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealables.forEach(function (el) { io.observe(el); });
    // fail-safe: if the observer never fired, show everything
    setTimeout(function () { if (!d.querySelector('.rv.in, .split.in')) html.classList.add('reveal-all'); }, 2500);
  }

  /* ---------- header ---------- */
  var hd = $('[data-hd]'), lastY = w.scrollY, anyOpen = false;
  function onScrollHeader() {
    var y = w.scrollY;
    if (!hd) return;
    hd.classList.toggle('is-s', y > 24);
    if (!anyOpen) hd.classList.toggle('is-hid', y > 480 && y > lastY + 4);
    if (y < lastY - 4) hd.classList.remove('is-hid');
    lastY = y;
  }

  /* ---------- mega menus ---------- */
  var navBtns = $$('.nav__a'), closeT;
  function closeMegas(except) {
    navBtns.forEach(function (b) { if (b !== except) { b.setAttribute('aria-expanded', 'false'); var m = d.getElementById(b.getAttribute('aria-controls')); if (m) m.classList.remove('open'); } });
    anyOpen = !!except; if (hd) hd.classList.toggle('is-o', anyOpen);
  }
  function openMega(b) { closeMegas(b); b.setAttribute('aria-expanded', 'true'); var m = d.getElementById(b.getAttribute('aria-controls')); if (m) m.classList.add('open'); }
  navBtns.forEach(function (b) {
    b.addEventListener('click', function () { b.getAttribute('aria-expanded') === 'true' ? closeMegas() : openMega(b); });
    if (FINE) {
      var li = b.parentNode;
      li.addEventListener('mouseenter', function () { clearTimeout(closeT); closeT = setTimeout(function () { openMega(b); }, 90); });
      li.addEventListener('mouseleave', function () { clearTimeout(closeT); closeT = setTimeout(function () { closeMegas(); }, 220); });
    }
  });
  d.addEventListener('click', function (e) { if (anyOpen && !e.target.closest('.nav')) closeMegas(); });

  /* ---------- drawer ---------- */
  var dr = $('[data-drawer]'), burger = $('[data-burger]');
  function lock(on) { html.style.overflow = on ? 'hidden' : ''; }
  // keep Tab inside whichever dialog is open
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var box = d.querySelector('.gate.show, .sp.open .sp__p, .srch.open .srch__p, .dr.open .dr__p'); if (!box) return;
    var f = $$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', box).filter(function (x) { return x.offsetParent !== null; });
    if (!f.length) return; var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && d.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && d.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!box.contains(d.activeElement)) { e.preventDefault(); first.focus(); }
  });
  function drawer(on) { if (!dr) return; dr.classList.toggle('open', on); burger.setAttribute('aria-expanded', on ? 'true' : 'false'); lock(on); if (on) { var x = $('.dr__x', dr); x && x.focus(); } else burger.focus(); }
  if (burger) burger.addEventListener('click', function () { drawer(!dr.classList.contains('open')); });
  $$('.dr__grp > button').forEach(function (b) {
    b.addEventListener('click', function () { var on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; });
  });

  /* ---------- store picker ---------- */
  var picker = $('[data-picker]'), pending = null, lastFocus = null;
  function storeTarget(s, cat) { return (cat && s.cats && s.cats[cat]) || s.menu; }
  function applyStore() {
    var s = byId(store.get('nf:store'));
    $$('[data-store-name]').forEach(function (el) { el.textContent = s ? s.name + ', ' + s.state : 'Choose a store'; });
    $$('[data-store-meta]').forEach(function (el) { el.textContent = s ? s.type + ' · change' : 'Six stores · MA CT NJ ME'; });
    $$('[data-choose]').forEach(function (b) { b.setAttribute('aria-pressed', s && b.getAttribute('data-choose') === s.id ? 'true' : 'false'); });
    if (s) $$('a[data-pick]').forEach(function (a) { a.href = storeTarget(s, a.getAttribute('data-cat')); a.rel = 'noopener'; });
  }
  function openPicker(mode, cat) {
    pending = { mode: mode, cat: cat }; lastFocus = d.activeElement;
    closeMegas(); if (dr && dr.classList.contains('open')) { dr.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
    picker.classList.add('open'); lock(true);
    var first = $('[aria-pressed="true"]', picker) || $('[data-choose]', picker); first && first.focus();
  }
  function closePicker() { picker.classList.remove('open'); lock(false); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  d.addEventListener('click', function (e) {
    var t = e.target.closest('[data-pick]');
    if (t && picker) {
      var chip = t.hasAttribute('data-storechip');
      var s = byId(store.get('nf:store'));
      if (!chip && s) return;                       // store known: the rewritten link navigates
      e.preventDefault(); openPicker(chip ? 'set' : 'go', t.getAttribute('data-cat')); return;
    }
    var c = e.target.closest('[data-choose]');
    if (c) {
      store.set('nf:store', c.getAttribute('data-choose')); applyStore();
      var st = byId(c.getAttribute('data-choose'));
      if (pending && pending.mode === 'go' && st) { w.location.href = storeTarget(st, pending.cat); return; }
      closePicker(); return;
    }
    if (e.target.closest('[data-close]')) { if (picker && picker.classList.contains('open')) closePicker(); else drawer(false); }
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (picker && picker.classList.contains('open')) closePicker();
    else if (dr && dr.classList.contains('open')) drawer(false);
    else if (anyOpen) closeMegas();
  });
  applyStore();

  /* ---------- site search overlay ---------- */
  var srch = $('[data-search]');
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-search-open]') && srch) { closeMegas(); srch.classList.add('open'); lock(true); var q = $('input', srch); setTimeout(function () { q && q.focus(); }, 60); return; }
    if (srch && srch.classList.contains('open') && e.target.closest('[data-close]')) { srch.classList.remove('open'); lock(false); }
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && srch && srch.classList.contains('open')) { srch.classList.remove('open'); lock(false); } });

  /* ---------- /search/ page ---------- */
  var sr = $('[data-sr]');
  if (sr) {
    var qIn = $('[data-sr-q]'), cnt = $('[data-sr-count]');
    var run = function () {
      var q = (qIn.value || '').trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), n = 0;
      $$('.sr-g', sr).forEach(function (g) { var shown = 0; $$('li', g).forEach(function (li) { var ok = words.every(function (w) { return li.getAttribute('data-text').indexOf(w) >= 0; }); li.hidden = !ok; if (ok) shown++; }); g.hidden = !shown; n += shown; });
      cnt.textContent = q ? n + (n === 1 ? ' page matches “' : ' pages match “') + q + '”' : '';
    };
    var q0 = new URLSearchParams(location.search).get('q'); if (q0) qIn.value = q0;
    qIn.addEventListener('input', run); run();
  }

  /* ---------- blog filter ---------- */
  var bf = $('[data-bf]');
  if (bf) {
    var list = $('[data-bf-list] .cards') || $('[data-bf-list]'), cards = $$('.card', list), bcnt = $('[data-bf-count]');
    var s = $('#bf-s', bf), o = $('#bf-o', bf);
    var apply = function () {
      var q = (s.value || '').trim().toLowerCase(), shown = 0;
      cards.forEach(function (c) { var ok = !q || c.textContent.toLowerCase().indexOf(q) >= 0; c.hidden = !ok; if (ok) shown++; });
      var key = o.value, sorted = cards.slice().sort(function (a, b) {
        if (key === 'title_asc' || key === 'title_desc') { var r = a.getAttribute('data-title').localeCompare(b.getAttribute('data-title')); return key === 'title_asc' ? r : -r; }
        var r2 = (+a.getAttribute('data-n')) - (+b.getAttribute('data-n')); return key === 'date_asc' ? -r2 : r2;
      });
      sorted.forEach(function (c) { c.parentNode.appendChild(c); });
      bcnt.textContent = q ? shown + (shown === 1 ? ' article' : ' articles') : '';
    };
    bf.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
    s.addEventListener('input', apply); o.addEventListener('change', apply);
    $('[data-bf-cat]', bf).addEventListener('change', function () { location.href = this.value; });
  }

  /* ---------- 21+ gate ---------- */
  var gate = $('[data-gate]');
  if (gate && store.get('nf:age') !== '1' && !/[?&]nogate\b/.test(location.search)) {
    gate.classList.add('show'); lock(true);
    var yes = $('[data-age-yes]', gate); yes && yes.focus();
    gate.addEventListener('click', function (e) {
      if (e.target.closest('[data-age-yes]')) { store.set('nf:age', '1'); gate.classList.remove('show'); lock(false); }
      if (e.target.closest('[data-age-no]')) { $('[data-age-msg]', gate).style.display = 'block'; }
    });
  }

  /* ---------- open / closed, in the stores' own time zone ---------- */
  function nyNow() {
    var p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
    return { day: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(o.weekday.slice(0, 3).toLowerCase()), min: (+o.hour % 24) * 60 + (+o.minute) };
  }
  function fmt(m) { var h = Math.floor(m / 60) % 24, mm = m % 60, ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (mm ? ':' + (mm < 10 ? '0' : '') + mm : '') + ap; }
  function openState(s) {
    if (!s || !s.hours) return null;
    var now = nyNow(), days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], t = s.hours[days[now.day]];
    if (t && now.min >= t[0] && now.min < t[1]) return { open: true, text: 'Open now · till ' + fmt(t[1]) };
    if (t && now.min < t[0]) return { open: false, text: 'Closed · opens ' + fmt(t[0]) };
    var nx = s.hours[days[(now.day + 1) % 7]];
    return { open: false, text: 'Closed · opens ' + (nx ? fmt(nx[0]) : '') + ' tomorrow' };
  }
  function paintOpen() {
    $$('[data-open-for]').forEach(function (el) { var st = openState(byId(el.getAttribute('data-open-for'))); if (!st) return; el.textContent = st.text; el.setAttribute('data-open', st.open ? '1' : '0'); });
  }
  paintOpen(); setInterval(paintOpen, 60000);

  /* ---------- home: category object swap ---------- */
  var cats = $('[data-cats]'), stage = $('[data-stage]');
  if (cats && stage) {
    var links = $$('a', cats), objs = $$('[data-o]', stage), cur = 0, cyc = null, visible = false, touched = false;
    var show = function (i) { cur = i; links.forEach(function (l, k) { l.classList.toggle('on', k === i); }); objs.forEach(function (o, k) { o.classList.toggle('on', k === i); }); };
    links.forEach(function (l, i) { l.addEventListener('mouseenter', function () { touched = true; show(i); }); l.addEventListener('focus', function () { touched = true; show(i); }); });
    if (!RM && 'IntersectionObserver' in w) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(stage);
      cyc = setInterval(function () { if (visible && !touched && !d.hidden) show((cur + 1) % links.length); }, 2600);
      cats.addEventListener('mouseleave', function () { touched = false; });
    }
  }

  /* ---------- parallax + header (one rAF loop) ---------- */
  var par = (RM || !w.matchMedia('(min-width: 900px)').matches) ? [] : $$('[data-par]'), heroStar = $('.h-hero__star'), ticking = false;
  function frame() {
    ticking = false; onScrollHeader();
    var vh = w.innerHeight;
    par.forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      var f = parseFloat(el.getAttribute('data-par')) || 0.1, c = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--py', (c * f).toFixed(1) + 'px');
    });
    if (heroStar && !RM) { var y = Math.min(w.scrollY, vh); heroStar.style.setProperty('--sy', (-y * 0.35).toFixed(1) + 'px'); }
  }
  w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();

  /* ---------- tilt ---------- */
  if (FINE && !RM) $$('[data-tilt]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); el.style.setProperty('--tx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); el.style.setProperty('--ty', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--tx', 0); el.style.setProperty('--ty', 0); });
  });

  /* ---------- hero video: desktop, motion allowed, not on data saver ---------- */
  var v = $('[data-hero-video]'), pauseB = $('[data-hero-pause]');
  var saver = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
  if (v && !RM && !saver && w.matchMedia('(min-width: 900px)').matches) {
    v.src = v.getAttribute('data-src');
    v.addEventListener('playing', function () { v.classList.add('on'); pauseB && pauseB.classList.add('on'); }, { once: true });
    var pr = v.play();
    if (pr && pr.catch) pr.catch(function () {          // autoplay refused (Low Power Mode): retry on the first gesture
      var once = function () { v.play().catch(function () {}); w.removeEventListener('pointerdown', once); w.removeEventListener('keydown', once); };
      w.addEventListener('pointerdown', once); w.addEventListener('keydown', once);
    });
    // decorative loop: pause while off screen or in a hidden tab
    if ('IntersectionObserver' in w) new IntersectionObserver(function (es) { if (es[0].isIntersecting) { if (!v.dataset.user) v.play().catch(function () {}); } else v.pause(); }).observe(v);
    d.addEventListener('visibilitychange', function () { if (d.hidden) v.pause(); else if (!v.dataset.user) v.play().catch(function () {}); });
    pauseB && pauseB.addEventListener('click', function () {
      if (v.paused) { delete v.dataset.user; v.play(); pauseB.setAttribute('aria-label', 'Pause background video'); } else { v.dataset.user = '1'; v.pause(); pauseB.setAttribute('aria-label', 'Play background video'); }
    });
  }

  /* ---------- map pins <-> store list ---------- */
  var pins = $$('[data-pin]'), rows = $$('[data-stl] li');
  function hl(id) { pins.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pin') === id); }); rows.forEach(function (r) { r.classList.toggle('on', r.getAttribute('data-store') === id); }); }
  pins.forEach(function (p) {
    var id = p.getAttribute('data-pin');
    p.addEventListener('mouseenter', function () { hl(id); });
    p.addEventListener('focus', function () { hl(id); });
    p.addEventListener('click', function () { hl(id); var r = $('[data-stl] li[data-store="' + id + '"]'); if (r) { r.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); var l = $('a', r); l && l.focus({ preventScroll: true }); } });
  });
  rows.forEach(function (r) { r.addEventListener('mouseenter', function () { hl(r.getAttribute('data-store')); }); });

  /* ---------- reviews rail ---------- */
  $$('[data-rvw]').forEach(function (rail) {
    var sec = rail.closest('section'), step = function () { var c = $('.rvw__c', rail); return c ? c.getBoundingClientRect().width + 18 : 300; };
    var p = $('[data-rvw-prev]', sec), nx = $('[data-rvw-next]', sec);
    p && p.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }); });
    nx && nx.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }); });
  });
})();
