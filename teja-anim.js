/*
 * Teja, animated. <video data-teja="wave|fold|shrug"> elements get their clip when they come into view:
 *  - most browsers: WebM with a see-through background;
 *  - iPhone, iPad and Safari (which cannot show see-through WebM): an MP4 made on the same background colour as the spot
 *    (wave.mp4 on TAA blue; data-bg="ground" or "ink" picks wave-ground.mp4 / wave-ink.mp4 for the light grey and the dark panels);
 *  - "reduce motion" switched on: a still picture instead.
 * Every clip ends still: the wave plays twice, the arms-fold and shrug once, each stopping on its last frame.
 */
(function () {
  var apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
    || (/Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/.test(navigator.userAgent));
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var base = (document.currentScript && document.currentScript.dataset.base) || '';
  function start(v) {
    if (v.dataset.ready) return; v.dataset.ready = '1';
    var t = v.dataset.teja, dir = base + 'media/teja/anim/' + t;
    if (still) {
      var img = new Image(); img.src = dir + '.webp'; img.alt = v.getAttribute('aria-label') || ''; img.className = v.className;
      v.replaceWith(img); return;
    }
    v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', '');
    // A waving clip plays twice and then Teja rests, so he never waves at someone non-stop.
    if (v.loop) {
      v.loop = false; v.removeAttribute('loop'); var plays = 1, max = +(v.dataset.plays || 2);
      v.addEventListener('ended', function () { if (plays++ < max) { v.currentTime = 0; v.play().catch(function () {}); } });
    }
    v.src = dir + (apple ? (v.dataset.bg ? '-' + v.dataset.bg : '') + '.mp4' : '.webm');   // data-bg: the iPhone copy made on that spot's colour
    var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay blocked: the first frame stays */ });
  }
  function init() {
    var vids = document.querySelectorAll('video[data-teja]');
    if (!('IntersectionObserver' in window)) { vids.forEach(start); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { start(e.target); io.unobserve(e.target); } }); }, { rootMargin: '200px' });
    vids.forEach(function (v) { io.observe(v); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TAA_TEJA = { start: start };
})();
