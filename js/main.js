/* ============================================================
   PACIFIC ELITE RIDES — Shared JavaScript
   ============================================================ */

/* ===== NAVBAR SCROLL ===== */
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

/* ===== MOBILE MENU ===== */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

function openMenu() {
  if (!mobileMenu) return;
  mobileMenu.classList.add('open');
  mobileMenu.setAttribute('aria-hidden', 'false');
  hamburger.classList.add('open');
  hamburger.setAttribute('aria-expanded', 'true');
  hamburger.setAttribute('aria-label', 'Close menu');
  document.body.style.overflow = 'hidden';
  document.body.classList.add('menu-open');
}
function closeMenu() {
  if (!mobileMenu) return;
  mobileMenu.classList.remove('open');
  mobileMenu.setAttribute('aria-hidden', 'true');
  hamburger.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.setAttribute('aria-label', 'Menu');
  document.body.style.overflow = '';
  document.body.classList.remove('menu-open');
}
if (hamburger) {
  hamburger.setAttribute('aria-expanded', 'false');
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.contains('open') ? closeMenu() : openMenu();
  });
}
/* Escape closes the menu; so does rotating to a width where it no longer exists. */
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
window.addEventListener('resize', () => { if (innerWidth > 1040) closeMenu(); });

/* ===== LANGUAGE SWITCHER ===== */
function setLang(lang) {
  const isEs = lang === 'es';
  localStorage.setItem('per_lang', lang);

  document.getElementById('btnEn')?.classList.toggle('active', !isEs);
  document.getElementById('btnEs')?.classList.toggle('active', isEs);
  document.getElementById('mbBtnEn')?.classList.toggle('active', !isEs);
  document.getElementById('mbBtnEs')?.classList.toggle('active', isEs);

  document.querySelectorAll('.lang-en').forEach(el => el.style.display = isEs ? 'none' : 'inline');
  document.querySelectorAll('.lang-es').forEach(el => el.style.display = isEs ? 'inline' : 'none');
  document.querySelectorAll('option[data-en]').forEach(opt => {
    opt.textContent = isEs ? opt.dataset.es : opt.dataset.en;
  });
}
(function initLang() {
  const saved = localStorage.getItem('per_lang');
  if (saved === 'es') setLang('es');
})();

/* ===== SCROLL REVEAL ===== */
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); revealObs.unobserve(e.target); } });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

/* ===== SMOOTH ANCHOR SCROLL ===== */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); closeMenu(); }
  });
});

/* ===== PARTICLES ===== */
(function initParticles() {
  const container = document.getElementById('particles');
  if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 2.5 + 0.8;
    p.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*100}%;bottom:${Math.random()*15}%;animation-duration:${Math.random()*14+10}s;animation-delay:${Math.random()*8}s;`;
    container.appendChild(p);
  }
})();

/* ===== FAQ ACCORDION ===== */
document.querySelectorAll('.faq-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
    if (!isOpen) item.classList.add('open');
  });
});

/* ===== ACTIVE NAV LINK ===== */
(function setActiveNav() {
  const path = window.location.pathname;
  document.querySelectorAll('.nav-link').forEach(a => {
    const href = a.getAttribute('href');
    if (href && path.endsWith(href)) a.classList.add('active');
  });
})();

/* ===== CONVERSION TRACKING ===== */
/* Tracks a click on any phone number link as a GA4 event. GA4 + Google Ads are linked,
   so mark "phone_click" as a conversion in GA4 (Admin > Events) and import it into
   Google Ads (Goals > Conversions > Import > Google Analytics 4) rather than hardcoding
   a separate AW- conversion label here. */
document.querySelectorAll('a[href^="tel:"]').forEach(a => {
  a.addEventListener('click', () => {
    if (typeof gtag === 'function') {
      gtag('event', 'phone_click', { link_url: a.getAttribute('href') });
    }
  });
});
/* Same for "Text us" links (header and the mobile action bar). */
document.querySelectorAll('a[href^="sms:"]').forEach(a => {
  a.addEventListener('click', () => {
    if (typeof gtag === 'function') {
      gtag('event', 'sms_click', { link_url: a.getAttribute('href'), cta: a.dataset.cta || '' });
    }
  });
});

/* Client account sign-in clicks (header, mobile menu, footer). */
document.querySelectorAll('a[data-cta^="signin-"]').forEach(a => {
  a.addEventListener('click', () => {
    if (typeof gtag === 'function') {
      gtag('event', 'signin_click', { cta: a.dataset.cta });
    }
  });
});

/* App Store badge clicks (footer, home page, thank-you page). */
document.querySelectorAll('a.app-badge').forEach(a => {
  a.addEventListener('click', () => {
    if (typeof gtag === 'function') {
      gtag('event', 'app_store_click', { cta: a.dataset.cta || '' });
    }
  });
});

/* ===== GOOGLE ADS CLICK IDS =====
   Google stamps the landing URL with gclid on most ad clicks, and with gbraid
   or wbraid on iOS where gclid is often absent — so all three are captured,
   not just the first one found. They ride along with the booking into Supabase
   so that confirmed rides can later be uploaded back to Google Ads as offline
   conversions. The upload has to happen within 90 days of the click, which is
   why that is the retention window here.

   Consent: these are advertising identifiers, so they follow the same rule as
   the ad cookies. If the visitor declined, or their browser sends a Global
   Privacy Control signal, nothing is stored and nothing is sent — the booking
   still goes through, it just carries no attribution. Declining also clears
   anything captured earlier in the session. */
window.PER_ADS = (function () {
  /* Two separate buckets on purpose. A visitor can arrive from a Google ad
     today and from the Instagram bio link next week; if both lived under one
     key the second visit would overwrite the gclid and the ride could never be
     uploaded back to Google Ads. So the click ids and the UTM tags each keep
     their own slot, and a lead can carry both. */
  var BUCKETS = [
    { key: 'per_ads_click', fields: ['gclid', 'gbraid', 'wbraid'] },
    { key: 'per_ads_utm',   fields: ['utm_source', 'utm_medium', 'utm_campaign'] }
  ];
  var NINETY_DAYS = 90 * 24 * 60 * 60 * 1000;

  function optedOut() {
    if (navigator.globalPrivacyControl === true) return true;
    try { return localStorage.getItem('per_cookie_consent') === 'denied'; } catch (e) { return false; }
  }

  function read() {
    if (optedOut()) return {};
    var out = {};
    BUCKETS.forEach(function (b) {
      try {
        var raw = localStorage.getItem(b.key);
        if (!raw) return;
        var o = JSON.parse(raw);
        if (!o || !o.t || Date.now() - o.t > NINETY_DAYS) { localStorage.removeItem(b.key); return; }
        b.fields.forEach(function (k) { if (o[k]) out[k] = o[k]; });
      } catch (e) {}
    });
    return out;
  }

  function capture() {
    if (optedOut()) { forget(); return; }
    var q;
    try { q = new URLSearchParams(window.location.search); } catch (e) { return; }
    BUCKETS.forEach(function (b) {
      var found = null;
      b.fields.forEach(function (k) {
        var v = q.get(k);
        if (v) { found = found || {}; found[k] = v.slice(0, 200); }
      });
      if (!found) return;             /* nothing of this kind in the URL — keep what we had */
      found.t = Date.now();
      try { localStorage.setItem(b.key, JSON.stringify(found)); } catch (e) {}
    });
  }

  function forget() {
    BUCKETS.forEach(function (b) { try { localStorage.removeItem(b.key); } catch (e) {} });
  }

  capture();
  return { get: read, forget: forget };
})();

/* ===== META PIXEL =====
   Lives here rather than as a copy of Meta's snippet in the <head> of all 33
   pages: one place to change the id, and it cannot drift page to page. The
   base code itself is Meta's, unchanged — the only difference is that it runs
   behind the same consent check as the Google tags instead of unconditionally.

   Consent follows the site's California opt-out model: on by default, off for
   anyone who declines or sends Global Privacy Control. A visitor who declines
   *after* the pixel has loaded gets `fbq('consent','revoke')` plus their _fbp
   and _fbc cookies deleted (see the banner below) — fbevents.js can't be
   unloaded, but it can be told to stop.

   PageView fires on every page. The `Lead` event is fired only by
   thank-you.html, behind the same sessionStorage gate that guards the Google
   conversion, so a refresh, a direct visit or the back button count zero. */
window.PER_META = (function () {
  var PIXEL_ID = '3525755600931021';
  var started = false;

  function optedOut() {
    if (navigator.globalPrivacyControl === true) return true;
    try { return localStorage.getItem('per_cookie_consent') === 'denied'; } catch (e) { return false; }
  }

  function load() {
    if (started || optedOut()) return;
    started = true;
    /* Meta base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
  }

  /* eventID lets a future Conversions API call be matched to this browser
     event so Meta counts one lead, not two. Harmless when unused. */
  function track(name, params, eventID) {
    load();
    if (typeof fbq !== 'function') return;          /* declined, or script blocked */
    if (eventID) fbq('track', name, params || {}, { eventID: eventID });
    else fbq('track', name, params || {});
  }

  function revoke() {
    try { if (typeof fbq === 'function') fbq('consent', 'revoke'); } catch (e) {}
  }

  load();
  return { load: load, track: track, revoke: revoke, id: PIXEL_ID };
})();

/* ===== GOOGLE PLACES INIT ===== */
window.initPlaces = function() {
  ['pickup','dropoff'].forEach(id => {
    const el = document.getElementById(id);
    if (el && window.google) {
      new google.maps.places.Autocomplete(el, {
        componentRestrictions: { country: 'us' },
        fields: ['formatted_address','name'],
        types: ['establishment','geocode']
      });
    }
  });
};

/* ===== COOKIE CONSENT (California opt-out model) =====
   Analytics/ads cookies are on by default; "Decline" or a Global Privacy Control
   signal turns them off. The choice is remembered in localStorage. */
(function () {
  var KEY = 'per_cookie_consent';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function apply(granted) {
    var v = granted ? 'granted' : 'denied';
    if (typeof gtag === 'function') {
      gtag('consent', 'update', { analytics_storage: v, ad_storage: v, ad_user_data: v, ad_personalization: v });
    }
    /* The pixel loads by default under the opt-out model, so "Decline" has to
       stop one that is already running, and "Accept" has to start one that was
       held back. */
    if (window.PER_META) { granted ? window.PER_META.load() : window.PER_META.revoke(); }
    /* PostHog (js/ph.js) follows the same choice. */
    if (window.PER_PH) { granted ? window.PER_PH.load() : window.PER_PH.revoke(); }
    if (!granted) {
      // remove Google Analytics / Ads / Meta cookies already set on this domain
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(name)) {
          var host = location.hostname.replace(/^www\./, '');
          ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
            document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
          });
        }
      });
      /* Declining also drops any Google Ads click id captured earlier — it is
         an advertising identifier and has no business surviving an opt-out. */
      if (window.PER_ADS && typeof window.PER_ADS.forget === 'function') window.PER_ADS.forget();
    }
  }

  function show() {
    if (document.getElementById('perCookieBanner')) return;
    var es = false; try { es = localStorage.getItem('per_lang') === 'es'; } catch (e) {}
    /* On a phone the long notice wrapped to five lines and pushed the buttons
       onto a second row — 177px, 22% of a 375x812 screen, covering three
       service cards on booking.html and the primary CTA on the ads pages.
       Every paid click from a new visitor lands on that. The short notice keeps
       both facts that matter (what the cookies are for, that data is not sold);
       the full disclosure lives on cookies.html, which is linked right here. */
    var narrow = false;
    try { narrow = window.matchMedia('(max-width: 600px)').matches; } catch (e) {}
    var t = es
      ? { msg: narrow
            ? 'Cookies de análisis y anuncios; Aceptar también graba la visita. No vendemos sus datos.'
            : 'Usamos cookies de Google Analytics, Google Ads y PostHog para medir visitas y anuncios. Si acepta, PostHog también graba cómo navega (los datos que escribe quedan ocultos). No vendemos sus datos.',
          more: 'Política de cookies', ok: 'Aceptar', no: 'Rechazar' }
      : { msg: narrow
            ? 'Analytics and ads cookies; Accept also records your visit. We never sell your data.'
            : 'We use Google Analytics, Google Ads and PostHog cookies to measure visits and ad performance. If you accept, PostHog also records how you use the site (anything you type stays hidden). We never sell your data.',
          more: 'Cookie Policy', ok: 'Accept', no: 'Decline' };

    if (!document.getElementById('perCookieCss')) {
      var css = document.createElement('style');
      css.id = 'perCookieCss';
      css.textContent =
        '#perCookieBanner{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:760px;margin:0 auto;' +
        'background:var(--black-card,#141414);border:1px solid var(--gold,#C9A84C);border-radius:12px;padding:18px 20px;' +
        'display:flex;gap:16px;align-items:center;flex-wrap:wrap;box-shadow:0 12px 40px rgba(0,0,0,.6);font-size:14px;line-height:1.5;color:var(--white-soft,#C8C2B8)}' +
        '#perCookieBanner p{margin:0;flex:1 1 320px}' +
        '#perCookieBanner a{color:var(--gold,#C9A84C);text-decoration:underline}' +
        '#perCookieBanner .pcb-actions{display:flex;gap:10px;flex:0 0 auto}' +
        '#perCookieBanner .btn{padding:10px 22px;min-width:110px;justify-content:center}' +
        '#perCookieBanner .btn:focus-visible{outline:2px solid var(--gold,#C9A84C);outline-offset:3px}' +
        /* Compact on phones: ~72px instead of 177px, and the buttons stay on the
           same row as the text instead of wrapping below it. Tap targets stay at
           44px, which is the accessibility floor — height is saved on padding,
           font size and line count, not on making the buttons harder to hit. */
        '@media (max-width:600px){' +
          '#perCookieBanner{left:8px;right:8px;bottom:8px;padding:10px 12px;gap:10px;' +
            'font-size:12.5px;line-height:1.35;border-radius:10px;flex-wrap:nowrap;align-items:center}' +
          '#perCookieBanner p{flex:1 1 auto;min-width:0}' +
          '#perCookieBanner .pcb-actions{gap:6px}' +
          '#perCookieBanner .btn{padding:0 12px;min-width:74px;height:44px;font-size:12px;white-space:nowrap}' +
        '}' +
        /* On phones the Call · Text · Quote bar is docked at the bottom edge
           (style.css, ≤768px); sit above it rather than on top of it, so a
           first visit — i.e. every ad click — still shows the three buttons. */
        '@media (max-width:768px){#perCookieBanner{bottom:calc(78px + env(safe-area-inset-bottom))}}';
      document.head.appendChild(css);
    }

    var box = document.createElement('div');
    box.id = 'perCookieBanner';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', es ? 'Aviso de cookies' : 'Cookie notice');
    box.innerHTML =
      '<p>' + t.msg + ' <a href="/cookies.html">' + t.more + '</a></p>' +
      '<div class="pcb-actions">' +
      '<button type="button" class="btn btn-outline" data-c="denied">' + t.no + '</button>' +
      '<button type="button" class="btn btn-primary" data-c="granted">' + t.ok + '</button>' +
      '</div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]');
      if (!b) return;
      var v = b.getAttribute('data-c');
      set(v);
      apply(v === 'granted');
      box.remove();
    });
    document.body.appendChild(box);
  }

  // Called by the "Change cookie settings" button on cookies.html
  window.perCookieSettings = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    show();
  };

  var gpc = navigator.globalPrivacyControl === true;
  if (gpc && get() !== 'denied') { set('denied'); apply(false); }
  else if (!get()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
    else show();
  }
})();
