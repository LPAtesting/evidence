/* LAW204 Constitutional and Administrative Law study set: taps, picks, tick boxes, timer.
   Everything is saved only in this browser, under keys that start with "cl:". */
(function () {
  'use strict';
  var page = document.body.getAttribute('data-page') || location.pathname;
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem('cl:' + k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem('cl:' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('cl:' + k); } catch (e) {} }
  };
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* theme */
  var themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var root = document.documentElement;
      var dark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
      var next = dark ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('cl:theme', next); } catch (e) {}
    });
  }

  /* table of contents: open on phones, highlight on scroll */
  var toc = document.querySelector('.toc');
  if (toc) {
    toc.addEventListener('click', function (e) {
      if (e.target === toc) { toc.classList.toggle('open'); }
      else if (e.target.tagName === 'A') { toc.classList.remove('open'); }
    });
    var links = $all('.toc a[href^="#"]');
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    if ('IntersectionObserver' in window && links.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && byId[en.target.id]) {
            links.forEach(function (a) { a.classList.remove('on'); });
            byId[en.target.id].classList.add('on');
          }
        });
      }, { rootMargin: '-70px 0px -70% 0px' });
      Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) { io.observe(el); } });
    }
  }

  /* progress line */
  var prog = document.querySelector('.toc-prog');
  function progress() {
    if (!prog) { return; }
    var items = $all('.quiz, .bf');
    if (!items.length) { return; }
    var done = 0, right = 0;
    items.forEach(function (el) {
      if (el.getAttribute('data-done')) { done++; if (el.getAttribute('data-done') === 'right') { right++; } }
    });
    prog.querySelector('.p-text').textContent = 'Answered ' + done + ' of ' + items.length + ' · ' + right + ' right';
  }

  /* multiple choice */
  function showQuiz(q, pick) {
    var right = q.getAttribute('data-right');
    $all('.opt', q).forEach(function (b) {
      var l = b.getAttribute('data-l');
      b.disabled = true;
      b.classList.remove('sel');
      if (l === right) { b.classList.add('right'); }
      else if (l === pick) { b.classList.add('wrong'); }
    });
    var fb = q.querySelector('.qc-fb');
    fb.hidden = false;
    if (pick === right) { fb.textContent = 'Correct.'; fb.className = 'qc-fb good'; }
    else { fb.textContent = 'Not quite. The answer is ' + right + '.'; fb.className = 'qc-fb bad'; }
    q.querySelector('.qc-why').hidden = false;
    q.querySelector('.qc-foot').hidden = false;
    q.setAttribute('data-done', pick === right ? 'right' : 'wrong');
  }
  function resetQuiz(q) {
    $all('.opt', q).forEach(function (b) { b.disabled = false; b.className = 'opt'; });
    q.querySelector('.qc-fb').hidden = true;
    q.querySelector('.qc-why').hidden = true;
    q.querySelector('.qc-foot').hidden = true;
    q.removeAttribute('data-done');
  }
  $all('.quiz').forEach(function (q) {
    var key = page + ':' + q.getAttribute('data-id');
    $all('.opt', q).forEach(function (b) {
      b.addEventListener('click', function () {
        var pick = b.getAttribute('data-l');
        store.set(key, pick); showQuiz(q, pick); progress();
      });
    });
    q.querySelector('.qc-again').addEventListener('click', function () { store.del(key); resetQuiz(q); progress(); });
    var saved = store.get(key);
    if (saved) { showQuiz(q, saved); }
  });

  /* Block Finder: pick three of seven */
  function bfCount(q) {
    var n = $all('.opt.sel', q).length;
    q.querySelector('.qc-count').textContent = n + ' of 3 picked';
    q.querySelector('.qc-btn').disabled = n !== 3;
  }
  function showBf(q, picks) {
    var right = q.getAttribute('data-right');
    var hit = 0;
    $all('.opt', q).forEach(function (b) {
      var l = b.getAttribute('data-l');
      var picked = picks.indexOf(l) >= 0, good = right.indexOf(l) >= 0;
      b.disabled = true;
      b.classList.remove('sel');
      if (picked && good) { b.classList.add('right'); hit++; }
      else if (picked) { b.classList.add('wrong'); }
      else if (good) { b.classList.add('missed'); }
    });
    var fb = q.querySelector('.qc-fb');
    fb.hidden = false;
    fb.textContent = hit === 3 ? 'All three right.' : hit + ' of 3 right. The three that decide it are ' + right.split('').join(', ') + '.';
    fb.className = 'qc-fb ' + (hit === 3 ? 'good' : 'bad');
    q.querySelector('.qc-why').hidden = false;
    q.querySelector('.qc-btn').hidden = true;
    q.querySelector('.qc-count').hidden = true;
    q.querySelector('.qc-again').hidden = false;
    q.setAttribute('data-done', hit === 3 ? 'right' : 'wrong');
  }
  function resetBf(q) {
    $all('.opt', q).forEach(function (b) { b.disabled = false; b.className = 'opt'; });
    q.querySelector('.qc-fb').hidden = true;
    q.querySelector('.qc-why').hidden = true;
    q.querySelector('.qc-btn').hidden = false;
    q.querySelector('.qc-count').hidden = false;
    q.querySelector('.qc-again').hidden = true;
    q.removeAttribute('data-done');
    bfCount(q);
  }
  $all('.bf').forEach(function (q) {
    var key = page + ':' + q.getAttribute('data-id');
    $all('.opt', q).forEach(function (b) {
      b.addEventListener('click', function () {
        if (!b.classList.contains('sel') && $all('.opt.sel', q).length >= 3) { return; }
        b.classList.toggle('sel'); bfCount(q);
      });
    });
    q.querySelector('.qc-btn').addEventListener('click', function () {
      var picks = $all('.opt.sel', q).map(function (b) { return b.getAttribute('data-l'); });
      if (picks.length !== 3) { return; }
      store.set(key, picks); showBf(q, picks); progress();
    });
    q.querySelector('.qc-again').addEventListener('click', function () { store.del(key); resetBf(q); progress(); });
    var saved = store.get(key);
    if (saved && saved.length === 3) { showBf(q, saved); } else { bfCount(q); }
  });

  if (prog) {
    var rb = prog.querySelector('button');
    if (rb) {
      rb.addEventListener('click', function () {
        $all('.quiz').forEach(function (q) { store.del(page + ':' + q.getAttribute('data-id')); resetQuiz(q); });
        $all('.bf').forEach(function (q) { store.del(page + ':' + q.getAttribute('data-id')); resetBf(q); });
        progress();
      });
    }
    progress();
  }

  /* tick boxes */
  $all('input[type=checkbox]').forEach(function (cb, i) {
    var key = page + ':cb' + i;
    cb.disabled = false;
    var saved = store.get(key);
    if (saved !== null) { cb.checked = !!saved; }
    cb.addEventListener('change', function () { store.set(key, cb.checked); });
  });

  /* mock final: timer and answer box */
  $all('.timer').forEach(function (t) {
    var key = page + ':timer';
    var total = parseInt(t.getAttribute('data-min'), 10) * 60;
    var clock = t.querySelector('.t-clock');
    var startBtn = t.querySelector('.t-start'), resetBtn = t.querySelector('.t-reset'), note = t.querySelector('.t-note');
    var state = store.get(key) || { left: total, end: null };
    var tick = null;
    var startLabel = t.getAttribute('data-start') || 'Start the timer';
    function fmt(s) {
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
      return h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x;
    }
    function left() { return state.end ? Math.max(0, Math.round((state.end - Date.now()) / 1000)) : state.left; }
    function draw() {
      var s = left();
      clock.textContent = fmt(s);
      t.classList.toggle('done', s === 0);
      startBtn.textContent = state.end ? 'Pause' : (s === total ? startLabel : 'Carry on');
      startBtn.disabled = s === 0;
      note.textContent = s === 0 ? 'Time is up. Stop writing, then open the mark scheme.' : (state.end ? 'Running. It keeps counting if you leave this page.' : '');
      if (s === 0 && state.end) { state = { left: 0, end: null }; store.set(key, state); stop(); }
    }
    function stop() { if (tick) { clearInterval(tick); tick = null; } }
    function run() { stop(); tick = setInterval(draw, 1000); }
    startBtn.addEventListener('click', function () {
      if (state.end) { state = { left: left(), end: null }; stop(); }
      else { state = { left: state.left, end: Date.now() + state.left * 1000 }; run(); }
      store.set(key, state); draw();
    });
    resetBtn.addEventListener('click', function () { stop(); state = { left: total, end: null }; store.del(key); draw(); });
    if (state.end) { run(); }
    draw();
  });
  $all('.answer-box textarea').forEach(function (ta) {
    var key = page + ':answer';
    var meta = ta.parentNode.querySelector('.a-words');
    function words() { var w = ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0; meta.textContent = w + ' words'; }
    var saved = store.get(key);
    if (typeof saved === 'string') { ta.value = saved; }
    ta.addEventListener('input', function () { store.set(key, ta.value); words(); });
    var clear = ta.parentNode.querySelector('.a-clear');
    if (clear) { clear.addEventListener('click', function () { if (ta.value && !window.confirm('Clear your answer on this device?')) { return; } ta.value = ''; store.del(key); words(); }); }
    words();
  });
})();
