/* Scroll-driven motion hero (prototype: motion-preview.html), v2.
   The sticky canvas shows the current scene; scroll position sets a target frame and the
   picture eases towards it, blending neighbouring frames, so a flick reads as smooth motion.
   Frames are WebP stills cut from the 4K originals (828x1472); no <video> seeking. */
(function () {
  'use strict';
  var root = document.getElementById('motion');
  if (!root) return;

  var BASE = 'motion/f/';
  var FRAMES = 32;
  var SCENES = ['s1', 's2', 's3', 's4', 's5', 's6'];
  var SCENE_LEN = 1.0;   // screen heights of scrolling per scene
  var FINAL_LEN = 0.8;   // the closing card
  var PLAY = 0.86;       // share of a scene that plays frames; the rest cross-fades to the next
  var EASE = 0.16;       // how fast the picture catches up with the scroll (per 60 Hz frame)

  var canvas = root.querySelector('.motion-canvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var copies = Array.prototype.slice.call(root.querySelectorAll('.motion-scene-copy'));
  var dots = Array.prototype.slice.call(root.querySelectorAll('.motion-dot'));
  var finalCard = root.querySelector('.motion-final');
  var dim = root.querySelector('.motion-dim');
  var cue = root.querySelector('.motion-cue');
  var bar = root.querySelector('.motion-progress span');

  var lengths = SCENES.map(function () { return SCENE_LEN; }).concat([FINAL_LEN]);
  var total = lengths.reduce(function (a, b) { return a + b; }, 0);

  /* ---------- fallbacks ---------- */
  var stopped = false;
  function goStatic(reason) {
    stopped = true;
    root.classList.add('is-static');
    root.style.height = '';
    root.setAttribute('data-static', reason || '');
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var slow = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || '');
  if (reduced) return goStatic('reduced-motion');
  if (slow) return goStatic('slow-network');

  function setHeight() {
    if (window.CSS && CSS.supports('height', '1svh')) root.style.height = 'calc(100svh + ' + Math.round(total * 100) + 'svh)';
    else root.style.height = Math.round(window.innerHeight * (1 + total)) + 'px';
  }
  setHeight();

  /* ---------- frames ---------- */
  var store = SCENES.map(function () { return []; });
  var queued = {};
  var queue = [];
  var active = 0;
  var MAX_ACTIVE = 6;
  var sceneNow = 0;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function want(si, n) {
    var key = si + '_' + n;
    if (queued[key]) return;
    queued[key] = true;
    queue.push({ si: si, n: n });
  }
  function priority(j) {
    var d = j.si - sceneNow;
    // Scene in view first, then the ones ahead, then behind. Inside a scene every 4th frame
    // comes first, so the whole scene is scrubbable early and fills in after.
    var spread = (j.n % 4) * 100 + j.n;
    return (d < 0 ? 50 - d : d) * 10000 + spread;
  }
  function pump() {
    if (!queue.length) return;
    queue.sort(function (a, b) { return priority(a) - priority(b); });
    while (active < MAX_ACTIVE && queue.length) fetchFrame(queue.shift());
  }
  function fetchFrame(j) {
    active++;
    var img = new Image();
    img.decoding = 'async';
    img.src = BASE + SCENES[j.si] + '/' + pad(j.n) + '.webp';
    var ok = function () { active--; store[j.si][j.n] = img; shown = -1; wake(); pump(); };
    var bad = function () { active--; queued[j.si + '_' + j.n] = false; pump(); };
    if (img.decode) img.decode().then(ok, function () { (img.complete && img.naturalWidth) ? ok() : bad(); });
    else { img.onload = ok; img.onerror = bad; }
  }
  function frameAt(si, n) {
    var sc = store[si];
    if (sc[n]) return sc[n];
    for (var d = 1; d < FRAMES; d++) {
      if (n - d >= 0 && sc[n - d]) return sc[n - d];
      if (n + d < FRAMES && sc[n + d]) return sc[n + d];
    }
    return null;
  }

  /* ---------- geometry ---------- */
  var cw = 0, ch = 0, dpr = 1, panel = null, shown = -1;
  function landscape() { return window.innerWidth > window.innerHeight; }
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.round(canvas.clientWidth * dpr);
    ch = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (landscape()) {
      // Computer: the vertical footage stands as a full-height panel on the right, copy on black at the left.
      var w = Math.round(ch * 9 / 16), margin = Math.round(Math.max(72, window.innerWidth * 0.06) * dpr);
      panel = { x: Math.max(0, cw - w - margin), w: w };
      root.style.setProperty('--panel-w', Math.round((w + margin) / dpr) + 'px');
      root.classList.add('is-panel');
    } else {
      panel = null;
      root.style.removeProperty('--panel-w');
      root.classList.remove('is-panel');
    }
    var nav = document.getElementById('navbar');
    if (nav) root.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    shown = -1;
  }
  function cover(img, alpha) {
    if (!img || alpha <= 0) return;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var bx = panel ? panel.x : 0, bw = panel ? panel.w : cw;
    var sc = Math.max(bw / iw, ch / ih), w = iw * sc, h = ih * sc;
    ctx.globalAlpha = alpha;
    if (panel) { ctx.save(); ctx.beginPath(); ctx.rect(bx, 0, bw, ch); ctx.clip(); }
    ctx.drawImage(img, bx + (bw - w) / 2, (ch - h) / 2, w, h);
    if (panel) ctx.restore();
    ctx.globalAlpha = 1;
  }
  function panelEdge() {
    if (!panel) return;
    var g = ctx.createLinearGradient(panel.x, 0, panel.x + panel.w * 0.28, 0);
    g.addColorStop(0, 'rgba(8,8,8,1)'); g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g; ctx.fillRect(panel.x, 0, panel.w * 0.28, ch);
  }
  function smooth(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  /* ---------- timeline ----------
     Position in "scene units": 0..6 for the six scenes, 6..7 for the final card. */
  function scrollPos() {
    var r = root.getBoundingClientRect();
    var span = root.offsetHeight - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    var pos = p * total, i = 0;
    while (i < lengths.length - 1 && pos >= lengths[i]) { pos -= lengths[i]; i++; }
    return { p: p, u: i + Math.min(1, pos / lengths[i]) };
  }
  var target = scrollPos(), cur = { p: target.p, u: target.u }, running = false, lastT = 0;

  function paint(u) {
    var i = Math.min(SCENES.length, Math.floor(u)), t = u - i;
    var final = i >= SCENES.length;
    var si = final ? SCENES.length - 1 : i;
    if (si !== sceneNow) { sceneNow = si; pump(); }
    var f = final ? FRAMES - 1 : Math.min(1, t / PLAY) * (FRAMES - 1);   // fractional frame
    var mix = (!final && t > PLAY && si < SCENES.length - 1) ? smooth(PLAY, 1, t) : 0;
    var key = Math.round(u * 4000) + (panel ? 1e7 : 0);
    if (key !== shown) {
      var f0 = Math.floor(f), fr = f - f0;
      var a = frameAt(si, f0), b = fr > 0.01 ? frameAt(si, Math.min(FRAMES - 1, f0 + 1)) : null;
      if (a) {
        if (panel) { ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, cw, ch); }
        cover(a, 1);
        if (b && b !== a) cover(b, fr);               // blend neighbours: no visible stepping
        if (mix > 0) cover(frameAt(si + 1, 0), mix);  // cross-fade into the next scene
        panelEdge();
        shown = key;
      }
    }
    copies.forEach(function (el, k) {
      var o = 0;
      if (k === i && !final) o = Math.min(k === 0 ? 1 : smooth(0.02, 0.16, t), 1 - smooth(0.72, 0.9, t));
      el.style.opacity = o.toFixed(3);
      el.style.transform = 'translateY(' + ((1 - o) * 14).toFixed(1) + 'px)';
    });
    var fo = final ? smooth(0.05, 0.5, t) : 0;
    finalCard.style.opacity = fo.toFixed(3);
    finalCard.classList.toggle('is-on', fo > 0.5);
    dim.style.opacity = (final ? 0.74 * smooth(0, 0.5, t) : 0).toFixed(3);
    dots.forEach(function (d, k) {
      var on = k === i;
      d.classList.toggle('is-active', on);
      if (on) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
  }

  function tick(now) {
    if (stopped) { running = false; return; }
    var dt = lastT ? Math.min(64, now - lastT) : 16; lastT = now;
    var k = 1 - Math.pow(1 - EASE, dt / 16.7);
    cur.u += (target.u - cur.u) * k;
    cur.p += (target.p - cur.p) * k;
    if (Math.abs(target.u - cur.u) < 0.0008) { cur.u = target.u; cur.p = target.p; }
    paint(cur.u);
    if (bar) bar.style.transform = 'scaleX(' + cur.p.toFixed(4) + ')';
    if (cue) cue.classList.toggle('is-gone', target.p > 0.012);
    if (cur.u !== target.u) requestAnimationFrame(tick);
    else { running = false; lastT = 0; }
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
  function onScroll() { target = scrollPos(); wake(); }

  /* ---------- controls ---------- */
  function scrollToUnit(u) {
    var span = root.offsetHeight - window.innerHeight;
    var top = root.getBoundingClientRect().top + window.pageYOffset;
    window.scrollTo({ top: top + span * (u / total), behavior: 'smooth' });
  }
  dots.forEach(function (d, k) {
    d.addEventListener('click', function () { scrollToUnit(k + (k === lengths.length - 1 ? 0.6 : 0.25)); });
  });
  if (cue) cue.addEventListener('click', function () { scrollToUnit(1.25); });

  // Lift the copy above the cookie banner while it is on screen.
  var cookieLift = -1;
  setInterval(function () {
    var cb = document.getElementById('perCookieBanner');
    var lift = cb && cb.getClientRects().length ? Math.round(cb.getBoundingClientRect().height) + 12 : 0;
    if (lift !== cookieLift) { cookieLift = lift; root.style.setProperty('--cookie-lift', lift + 'px'); }
  }, 400);

  // Every frame is wanted from the start; the queue order puts the scene in view first.
  for (var si0 = 0; si0 < SCENES.length; si0++) for (var k0 = 0; k0 < FRAMES; k0++) want(si0, k0);
  sizeCanvas();
  pump();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setHeight(); sizeCanvas(); onScroll(); });
  wake();

  // If the first frame has not arrived in 6 s, the network is too slow for this: show stills.
  setTimeout(function () { if (!store[0][0]) goStatic('timeout'); }, 6000);
})();
