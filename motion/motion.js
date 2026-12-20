/* Scroll-driven motion hero (prototype: motion-preview.html).
   The sticky canvas shows frame N of the current scene, where N follows the scroll position.
   Frames are WebP stills; no <video> seeking, which stutters on iPhone. */
(function () {
  'use strict';
  var root = document.getElementById('motion');
  if (!root) return;

  var BASE = 'motion/';
  var FRAMES = 40;
  var SCENES = ['s1', 's2', 's3', 's4', 's5', 's6'];
  var SCENE_LEN = 1.4;   // screen heights of scrolling per scene
  var FINAL_LEN = 0.9;   // the closing card
  var PLAY = 0.84;       // share of a scene that plays frames; the rest cross-fades to the next
  var START_FRAMES = 8;  // scene 1 frames fetched up front (poster + these stay under ~400 KB)

  var canvas = root.querySelector('.motion-canvas');
  var ctx = canvas.getContext('2d', { alpha: false });
  var copies = Array.prototype.slice.call(root.querySelectorAll('.motion-scene-copy'));
  var dots = Array.prototype.slice.call(root.querySelectorAll('.motion-dot'));
  var finalCard = root.querySelector('.motion-final');
  var dim = root.querySelector('.motion-dim');
  var hint = root.querySelector('.motion-hint');

  var lengths = SCENES.map(function () { return SCENE_LEN; }).concat([FINAL_LEN]);
  var total = lengths.reduce(function (a, b) { return a + b; }, 0);

  /* ---------- fallbacks ---------- */
  function goStatic(reason) {
    root.classList.add('is-static');
    root.style.height = '';
    root.setAttribute('data-static', reason || '');
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var slow = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || '');
  if (reduced) return goStatic('reduced-motion');
  if (slow) return goStatic('slow-network');

  root.style.height = 'calc(100svh + ' + (total * 100).toFixed(0) + 'svh)';
  if (!window.CSS || !CSS.supports('height', '1svh')) {
    root.style.height = (window.innerHeight * (1 + total)) + 'px';
  }

  /* ---------- frame store and loader ---------- */
  var set = null;              // 'm' (portrait phone) or 'd' (landscape computer)
  var store = {};              // store[set][scene][n] = HTMLImageElement once decoded
  var queued = {};
  var queue = [];
  var active = 0;
  var MAX_ACTIVE = 4;
  var currentScene = 0;

  function pickSet() { return window.innerHeight >= window.innerWidth ? 'm' : 'd'; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function url(s, sc, n) { return BASE + s + '/' + sc + '/' + pad(n) + '.webp'; }

  function want(s, si, n) {
    var key = s + si + '_' + n;
    if (queued[key]) return;
    queued[key] = true;
    queue.push({ s: s, si: si, n: n });
  }
  function priority(job) {
    var d = job.si - currentScene;
    return (d < 0 ? 100 - d : d) * 1000 + job.n;   // current scene first, then the ones ahead
  }
  function pump() {
    if (!queue.length) return;
    queue.sort(function (a, b) { return priority(a) - priority(b); });
    while (active < MAX_ACTIVE && queue.length) {
      var job = queue.shift();
      if (job.s !== set) { queued[job.s + job.si + '_' + job.n] = false; continue; }
      fetchFrame(job);
    }
  }
  function fetchFrame(job) {
    active++;
    var img = new Image();
    img.decoding = 'async';
    img.src = url(job.s, SCENES[job.si], job.n);
    var done = function () {
      active--;
      store[job.s] = store[job.s] || {};
      store[job.s][job.si] = store[job.s][job.si] || [];
      store[job.s][job.si][job.n] = img;
      requestDraw();
      pump();
    };
    var fail = function () { active--; queued[job.s + job.si + '_' + job.n] = false; pump(); };
    if (img.decode) img.decode().then(done, function () { img.complete && img.naturalWidth ? done() : fail(); });
    else { img.onload = done; img.onerror = fail; }
  }
  function loadSet(s) {
    set = s;
    for (var n = 0; n < START_FRAMES; n++) want(s, 0, Math.round(n * (FRAMES - 1) / (START_FRAMES - 1)));
    pump();
    // The rest waits for the first scroll (or 3 s of idle), so opening the page stays light.
    var started = false;
    var rest = function () {
      if (started || set !== s) return;
      started = true;
      window.removeEventListener('scroll', rest);
      for (var si = 0; si < SCENES.length; si++) for (var k = 0; k < FRAMES; k++) want(s, si, k);
      pump();
    };
    window.addEventListener('scroll', rest, { passive: true });
    setTimeout(rest, 3000);
  }
  function frameAt(si, n) {
    var sc = store[set] && store[set][si];
    if (!sc) return null;
    if (sc[n]) return sc[n];
    for (var d = 1; d < FRAMES; d++) {          // nearest decoded neighbour
      if (n - d >= 0 && sc[n - d]) return sc[n - d];
      if (n + d < FRAMES && sc[n + d]) return sc[n + d];
    }
    return null;
  }

  /* ---------- drawing ---------- */
  var cw = 0, ch = 0, dpr = 1, drawQueued = false, last = '';
  var panel = null;      // computer: {x, w} of the tall picture panel, in canvas pixels
  var cookieLift = -1;
  function sizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = Math.round(canvas.clientWidth * dpr);
    ch = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; last = ''; }
    // Landscape: the vertical footage stands as a full-height panel on the right, copy on black at the left.
    if (pickSet() === 'd') {
      var w = Math.round(ch * 9 / 16), margin = Math.round(Math.max(72, window.innerWidth * 0.06) * dpr);
      panel = { x: Math.max(0, cw - w - margin), w: w };
      root.style.setProperty('--panel-w', Math.round((w + margin) / dpr) + 'px');
      root.classList.add('is-panel');
    } else {
      panel = null;
      root.style.removeProperty('--panel-w');
      root.classList.remove('is-panel');
    }
  }
  function cover(img, alpha) {
    if (!img) return;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var bx = panel ? panel.x : 0, bw = panel ? panel.w : cw;
    var sc = Math.max(bw / iw, ch / ih);
    var w = iw * sc, h = ih * sc;
    ctx.save();
    ctx.beginPath(); ctx.rect(bx, 0, bw, ch); ctx.clip();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, bx + (bw - w) / 2, (ch - h) / 2, w, h);
    ctx.restore();
  }
  function panelEdges() {
    if (!panel) return;
    // Soft left edge so the picture melts into the black copy area.
    var g = ctx.createLinearGradient(panel.x, 0, panel.x + panel.w * 0.28, 0);
    g.addColorStop(0, 'rgba(8,8,8,1)'); g.addColorStop(1, 'rgba(8,8,8,0)');
    ctx.fillStyle = g; ctx.fillRect(panel.x, 0, panel.w * 0.28, ch);
  }
  function smooth(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  function state() {
    var r = root.getBoundingClientRect();
    var span = root.offsetHeight - window.innerHeight;
    var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    var pos = p * total, i = 0;
    while (i < lengths.length - 1 && pos >= lengths[i]) { pos -= lengths[i]; i++; }
    return { p: p, i: i, t: Math.min(1, pos / lengths[i]) };
  }

  function draw() {
    drawQueued = false;
    if (!set) return;
    var st = state();
    var final = st.i === SCENES.length;
    var si = final ? SCENES.length - 1 : st.i;
    if (si !== currentScene) { currentScene = si; pump(); }

    var n = final ? FRAMES - 1 : Math.round(Math.min(1, st.t / PLAY) * (FRAMES - 1));
    var mix = (!final && st.t > PLAY && si < SCENES.length - 1) ? smooth(PLAY, 1, st.t) : 0;
    var key = set + si + '_' + n + '_' + mix.toFixed(2) + '_' + cw;
    if (key !== last) {
      var a = frameAt(si, n);
      if (a) {
        if (panel) { ctx.fillStyle = '#080808'; ctx.fillRect(0, 0, cw, ch); }
        cover(a, 1);
        if (mix > 0) cover(frameAt(si + 1, 0), mix);
        panelEdges();
        last = key;
      }
    }
    // Lift the copy above the cookie banner while it is on screen.
    var cb = document.getElementById('perCookieBanner');
    var lift = cb && cb.getClientRects().length ? Math.round(cb.getBoundingClientRect().height) + 12 : 0;
    if (lift !== cookieLift) { cookieLift = lift; root.style.setProperty('--cookie-lift', lift + 'px'); }

    // Copy: each scene fades in, holds, fades out; it never overlaps the next title.
    copies.forEach(function (el, k) {
      var o = 0;
      // The first title is already there on load; the others fade in.
      if (k === st.i && !final) o = Math.min(k === 0 ? 1 : smooth(0.02, 0.14, st.t), 1 - smooth(0.74, 0.9, st.t));
      el.style.opacity = o.toFixed(3);
      el.style.transform = 'translateY(' + ((1 - o) * 16).toFixed(1) + 'px)';
    });
    var fo = final ? smooth(0.05, 0.45, st.t) : 0;
    finalCard.style.opacity = fo.toFixed(3);
    finalCard.classList.toggle('is-on', fo > 0.5);
    dim.style.opacity = (final ? 0.72 * smooth(0, 0.45, st.t) : 0).toFixed(3);
    if (hint) hint.style.opacity = st.p > 0.015 ? '0' : '1';
    dots.forEach(function (d, k) {
      var on = k === st.i;
      d.classList.toggle('is-active', on);
      if (on) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
  }
  function requestDraw() { if (!drawQueued) { drawQueued = true; requestAnimationFrame(draw); } }
  function onScroll() { requestDraw(); }
  function onResize() {
    sizeCanvas();
    var s = pickSet();
    if (s !== set) loadSet(s);
    requestDraw();
  }

  dots.forEach(function (d, k) {
    d.addEventListener('click', function () {
      var before = 0;
      for (var j = 0; j < k; j++) before += lengths[j];
      var span = root.offsetHeight - window.innerHeight;
      var top = root.getBoundingClientRect().top + window.pageYOffset;
      // Land just after the title has faded in.
      var y = top + span * ((before + lengths[k] * (k === lengths.length - 1 ? 0.5 : 0.2)) / total);
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  sizeCanvas();
  loadSet(pickSet());
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  requestDraw();

  // If the first frame has not arrived in 6 s, the network is too slow for this: show stills.
  setTimeout(function () {
    if (!(store[set] && store[set][0] && store[set][0][0])) goStatic('timeout');
  }, 6000);
})();
