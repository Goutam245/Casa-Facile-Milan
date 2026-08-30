(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------------------------------------------------- anno ---- */
  var yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  /* -------------------------------------------------------- header ---- */
  var hdr = $('#hdr'), dock = $('#dock');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (hdr) hdr.classList.toggle('is-stuck', y > 24);
    if (dock) dock.classList.toggle('is-on', y > 420);
  }
  window.addEventListener('scroll', onScroll, {passive: true});
  onScroll();

  /* ------------------------------------------------- scroll reveal ---- */
  var revealables = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); }
      });
    }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
    revealables.forEach(function (el) { ro.observe(el); });

    var steps = $$('.step');
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); so.unobserve(e.target); } });
    }, {threshold: 0.4});
    steps.forEach(function (el) { so.observe(el); });
  }

  /* ------------------------------------------------------ count-up ---- */
  function fmt(n, sep, suffix) {
    var s = sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n);
    return s + (suffix || '');
  }
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var sep = el.getAttribute('data-sep') === '1';
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;
    if (reduce) { el.textContent = fmt(target, sep, suffix); return; }
    var dur = 1500, t0 = null;
    function tick(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * eased), sep, suffix);
      if (p < 1) requestAnimationFrame(tick);
    }
    el.textContent = fmt(0, sep, suffix);
    requestAnimationFrame(tick);
  }
  var counters = $$('[data-count]');
  if (counters.length) {
    if (!('IntersectionObserver' in window)) {
      counters.forEach(countUp);
    } else {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
      }, {threshold: 0.6});
      counters.forEach(function (el) { co.observe(el); });
    }
  }

  /* ------------------------------------------------- prima / dopo ----- */
  $$('[data-ba]').forEach(function (ba) {
    var pos = 50, dragging = false;
    function set(p, announce) {
      pos = Math.max(0, Math.min(100, p));
      ba.style.setProperty('--pos', pos + '%');
      ba.setAttribute('aria-valuenow', Math.round(pos));
      if (announce !== false) ba.setAttribute('aria-valuetext', Math.round(pos) + ' per cento dopo');
    }
    function fromEvent(e) {
      var r = ba.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      set((x / r.width) * 100);
    }
    set(50);

    ba.addEventListener('pointerdown', function (e) {
      dragging = true;
      ba.setPointerCapture && ba.setPointerCapture(e.pointerId);
      fromEvent(e);
    });
    ba.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      e.preventDefault();
      fromEvent(e);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
      ba.addEventListener(t, function () { dragging = false; });
    });
    ba.addEventListener('keydown', function (e) {
      var k = e.key, step = e.shiftKey ? 10 : 4;
      if (k === 'ArrowLeft') { set(pos - step); e.preventDefault(); }
      else if (k === 'ArrowRight') { set(pos + step); e.preventDefault(); }
      else if (k === 'Home') { set(0); e.preventDefault(); }
      else if (k === 'End') { set(100); e.preventDefault(); }
    });

    /* a gentle one-off nudge when it first comes into view, so the
       control reads as draggable without any instruction text */
    if (!reduce && 'IntersectionObserver' in window) {
      var hinted = false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || hinted) return;
          hinted = true; io.unobserve(ba);
          var t0 = null, from = 50, to = 30, dur = 900;
          function hint(t) {
            if (t0 === null) t0 = t;
            var p = Math.min((t - t0) / dur, 1);
            var e2 = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            var v = p < .5 ? from + (to - from) * (e2 * 2) : to + (from - to) * ((e2 - .5) * 2);
            if (!dragging) set(v, false);
            if (p < 1) requestAnimationFrame(hint); else if (!dragging) set(50);
          }
          setTimeout(function () { requestAnimationFrame(hint); }, 260);
        });
      }, {threshold: 0.45});
      io.observe(ba);
    }
  });

  /* --------------------------------------------- video showcase ------- */
  var CLIPS = [
    {f: 'lavoro-12',   t: 'Bagno in marmo verde con specchio retroilluminato'},
    {f: 'lavoro-01',   t: 'Appartamento finito con parquet a spina di pesce'},
    {f: 'lavoro-13',   t: 'Zona giorno e camera dopo la consegna'},
    {f: 'lavoro-09',   t: 'Corridoio illuminato e cabina armadio su misura'},
    {f: 'lavoro-08',   t: 'Casa consegnata, con bagno effetto marmo'},
    {f: 'lavoro-15',   t: 'Pavimenti in resina e bagno su misura'},
    {f: 'lavoro-03',   t: 'Appartamento nelle ultime finiture'},
    {f: 'lavoro-14',   t: 'Bagno in resina con luci a soffitto'},
    {f: 'lavoro-10',   t: 'Bagno e camere dopo i lavori'},
    {f: 'lavoro-11',   t: 'Bagno in resina, dettagli finiti'},
    {f: 'lavoro-02',   t: 'La casa com’era prima dei lavori'},
    {f: 'cantiere-02', t: 'In cantiere: pitture e finiture'},
    {f: 'cantiere-03', t: 'In cantiere: posa delle lastre effetto marmo'},
    {f: 'cantiere-01', t: 'In cantiere: rimozione del vecchio rivestimento'}
  ];

  var stage = $('#stage'), vid = $('#stage-v'), ph = $('#stage-ph'),
      thumbs = $('#thumbs'), count = $('#count'), playBtn = $('#play'), bar = $('#bar');

  if (stage && vid && thumbs) {
    var idx = 0, seen = false;

    CLIPS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'thumb';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-current', i === 0 ? 'true' : 'false');
      b.setAttribute('aria-label', 'Cantiere ' + (i + 1) + ' di ' + CLIPS.length + ': ' + c.t);
      var im = document.createElement('img');
      im.src = 'assets/img/poster-' + c.f + '.webp';
      im.alt = '';
      im.width = 220; im.height = 391;
      im.loading = 'lazy'; im.decoding = 'async';
      b.appendChild(im);
      var n = document.createElement('span');
      n.className = 'thumb__i';
      n.textContent = (i + 1);
      b.appendChild(n);
      b.addEventListener('click', function () { select(i, true); });
      thumbs.appendChild(b);
    });
    var thumbEls = $$('.thumb', thumbs);

    function paint() {
      count.innerHTML = '<b>' + (idx + 1) + '</b> / ' + CLIPS.length;
      vid.setAttribute('aria-label', CLIPS[idx].t);
      thumbEls.forEach(function (t, i) { t.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
      var active = thumbEls[idx];
      if (active && thumbs.scrollWidth > thumbs.clientWidth) {
        thumbs.scrollTo({left: active.offsetLeft - thumbs.clientWidth / 2 + active.clientWidth / 2,
          behavior: reduce ? 'auto' : 'smooth'});
      }
    }

    function load(i, autoplay) {
      idx = i;
      var c = CLIPS[i];
      ph.src = 'assets/img/poster-' + c.f + '.jpg';
      vid.poster = 'assets/img/poster-' + c.f + '.jpg';
      vid.src = 'assets/video/' + c.f + '.mp4';
      vid.load();
      bar.style.width = '0%';
      stage.classList.remove('is-playing');
      paint();
      if (autoplay && !reduce) {
        var p = vid.play();
        if (p && p.catch) p.catch(function () { /* autoplay refused: poster stays */ });
      }
    }

    function select(i, autoplay) { load(i, autoplay); }

    vid.addEventListener('playing', function () { stage.classList.add('is-playing'); });
    vid.addEventListener('pause', function () { if (vid.currentTime > 0 && !vid.ended) stage.classList.remove('is-playing'); });
    vid.addEventListener('timeupdate', function () {
      if (vid.duration) bar.style.width = (vid.currentTime / vid.duration * 100) + '%';
    });
    /* the showcase runs itself: at the end of a clip it moves to the next */
    vid.addEventListener('ended', function () { select((idx + 1) % CLIPS.length, true); });

    playBtn.addEventListener('click', function () {
      if (vid.paused) {
        if (!vid.src) load(idx, true);
        else { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      } else { vid.pause(); }
    });

    thumbs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var next = e.key === 'ArrowRight' ? (idx + 1) % CLIPS.length : (idx - 1 + CLIPS.length) % CLIPS.length;
      select(next, true);
      thumbEls[next].focus();
    });

    paint();

    /* only start downloading once the showcase is actually on screen */
    if ('IntersectionObserver' in window) {
      var vo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !seen) { seen = true; load(0, true); }
          else if (!e.isIntersecting && seen && !vid.paused) { vid.pause(); }
        });
      }, {threshold: 0.35});
      vo.observe(stage);
    } else {
      load(0, false);
    }
  }

  /* ------------------------------------------------------------ faq --- */
  $$('.qa').forEach(function (qa) {
    var btn = $('.qa__q', qa), panel = $('.qa__a', qa);
    btn.addEventListener('click', function () {
      var open = qa.getAttribute('data-open') === 'true';
      $$('.qa').forEach(function (o) {
        if (o === qa) return;
        o.setAttribute('data-open', 'false');
        $('.qa__q', o).setAttribute('aria-expanded', 'false');
        $('.qa__a', o).style.height = '0px';
      });
      qa.setAttribute('data-open', open ? 'false' : 'true');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      panel.style.height = open ? '0px' : panel.firstElementChild.offsetHeight + 'px';
    });
  });
  window.addEventListener('resize', function () {
    $$('.qa[data-open="true"]').forEach(function (qa) {
      var p = $('.qa__a', qa);
      p.style.height = p.firstElementChild.offsetHeight + 'px';
    });
  });

  /* --------------------------------------------------------- cookie --- */
  var cookie = $('#cookie'), ok = $('#cookie-ok'), KEY = 'cfm-cookie-ok';
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) { stored = null; }
  if (cookie && !stored) {
    setTimeout(function () { cookie.classList.add('is-on'); }, 1200);
  }
  if (ok) {
    ok.addEventListener('click', function () {
      cookie.classList.remove('is-on');
      try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode: notice returns next visit */ }
    });
  }
})();
