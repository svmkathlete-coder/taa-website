/* Teja's opening: plays once a week per visitor on the home page; any click, Esc or Skip ends it. */
(function () {
  'use strict';
  var KEY = 'taaIntroSeen', WEEK = 7 * 864e5, force = /[?&]intro=1\b/.test(location.search);
  try {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var seen = +localStorage.getItem(KEY) || 0;
    if (!force && seen && Date.now() - seen < WEEK) return;
  } catch (e) { /* storage blocked: still play, it just cannot remember */ }

  var base = 'media/teja/', names = ['run', 'skid', 'namaste', 'heroic'], root, timers = [], done = false;
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'teja-intro.css?v=1'; document.head.appendChild(css);

  function remember() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { } }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function finish() {
    if (done) return; done = true; remember(); timers.forEach(clearTimeout);
    if (!root) return;
    root.setAttribute('data-p', 'out'); root.classList.add('out');
    setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); document.documentElement.classList.remove('tj-lock'); }, 650);
  }

  // Load the four poses first. If they are slow, skip the intro rather than make the visitor wait.
  var loaded = 0, imgs = {}, gave = false;
  names.forEach(function (n) {
    var im = new Image(); im.alt = ''; im.className = n; im.decoding = 'async';
    im.onload = im.onerror = function () { if (++loaded === names.length && !gave) { gave = true; start(); } };
    im.src = base + n + '.webp'; imgs[n] = im;
  });
  setTimeout(function () { if (!gave) gave = true; }, 3500);

  function start() {
    if (!gave || done) return;
    root = document.createElement('div'); root.className = 'tj'; root.setAttribute('data-p', 'wait');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Welcome to Telangana Athletics Association');
    root.innerHTML =
      '<button type="button" class="tj-skip">Skip</button>' +
      '<div class="tj-lines"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="tj-dust"><i style="--s:70px;--x:-4;--d:0s"></i><i style="--s:90px;--x:-9;--d:.05s"></i><i style="--s:60px;--x:-14;--d:.1s"></i><i style="--s:80px;--x:-2;--d:.12s"></i><i style="--s:50px;--x:-18;--d:.18s"></i></div>' +
      '<div class="tj-run"></div>' +
      '<div class="tj-words"><span class="tj-hi">Welcome</span><span class="tj-to">to</span><span class="tj-nm">Telangana Athletics Association</span></div>';
    var run = root.querySelector('.tj-run');
    names.forEach(function (n) { run.appendChild(imgs[n]); });
    document.documentElement.classList.add('tj-lock'); document.body.appendChild(root);
    root.addEventListener('click', finish);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(); });
    root.querySelector('.tj-skip').focus({ preventScroll: true });
    void root.offsetWidth;
    root.setAttribute('data-p', 'run');
    later(function () { root.setAttribute('data-p', 'skid'); }, 1450);
    later(function () { root.setAttribute('data-p', 'hello'); }, 2000);
    later(function () { root.setAttribute('data-p', 'hero'); }, 3400);
    later(finish, 5400);
  }
})();
