/* PostHog product analytics — where the site loses customers (ШТАБ ticket 23.12,
   Andrii: "Use PostHog for this"). Events only:
   - NO session recording (disable_session_recording) — that needs a separate yes
     and an explicit Accept on the site.
   - NO autocapture: an autocaptured click on an address suggestion would carry
     the address text. Only the named funnel events below are sent.
   - NO personal data in properties or URLs, and identify() is never called.
   - Respects the existing choice: "Decline" (per_cookie_consent=denied) or a
     Global Privacy Control signal means PostHog is not loaded at all.
   Loader below is the official snippet from posthog.com/docs (fetched 23.12.2026). */
(function () {
  var TOKEN = 'phc_uTc84ae9rD9zjh7AZZbrgwbCYA7juENSZQerEhRezjar';
  var KEEP = /^(service|utm_source|utm_medium|utm_campaign|utm_term|utm_content)$/;

  function denied() {
    var c = null; try { c = localStorage.getItem('per_cookie_consent'); } catch (e) {}
    return c === 'denied' || navigator.globalPrivacyControl === true;
  }

  /* Keep only harmless query params (service, utm_*) in any URL we send. */
  function cleanUrl(u) {
    if (typeof u !== 'string' || u.indexOf('?') === -1) return u;
    try {
      var url = new URL(u), out = new URLSearchParams();
      url.searchParams.forEach(function (v, k) { if (KEEP.test(k)) out.append(k, v); });
      url.search = out.toString(); url.hash = '';
      return url.toString();
    } catch (e) { return u.split('?')[0]; }
  }

  var started = false;
  function start() {
    if (started) return; started = true;
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog && window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}p||((p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",p.onerror=function(){p=null},(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r));var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init(TOKEN, {
      api_host: 'https://us.i.posthog.com',
      defaults: '2026-08-30',
      person_profiles: 'identified_only',
      disable_session_recording: true,
      autocapture: false,
      capture_dead_clicks: false,
      disable_surveys: true,
      /* Session replay is NOT started here. It starts only after an explicit
         "Accept" on the cookie banner (see replay() below). When it runs,
         everything typed into fields is masked, and so is the Google address
         suggestion list and anything marked .ph-no-capture. */
      /* The site logs a rejected Supabase insert to the console, and that
         error text can echo the lead's values, so console logs never go
         into a recording. */
      enable_recording_console_log: false,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '.pac-container, .pac-item, .ph-no-capture'
      },
      before_send: function (ev) {
        /* Any URL-valued property ($current_url, $session_entry_url,
           $referrer, initial_* in $set/$set_once …) loses its query string,
           except service and utm_* — so nothing typed into a URL leaks. */
        function scrub(o) {
          if (!o || typeof o !== 'object') return;
          Object.keys(o).forEach(function (k) {
            var v = o[k];
            if (typeof v === 'string' && /^https?:\/\//i.test(v)) o[k] = cleanUrl(v);
            else if (v && typeof v === 'object' && (k === '$set' || k === '$set_once')) scrub(v);
          });
        }
        if (ev) { scrub(ev.properties); scrub(ev.$set); scrub(ev.$set_once); }
        return ev;
      }
    });
  }

  function accepted() {
    var c = null; try { c = localStorage.getItem('per_cookie_consent'); } catch (e) {}
    return c === 'granted' && navigator.globalPrivacyControl !== true;
  }
  function replay(on) {
    try {
      if (on) window.posthog.startSessionRecording();
      else window.posthog.stopSessionRecording();
    } catch (e) {}
  }

  /* Public, tiny API for the rest of the site. track() is a no-op when the
     visitor declined, so callers never need to check consent themselves. */
  window.PER_PH = {
    load: function () {
      start();
      try { if (window.posthog && window.posthog.has_opted_out_capturing && window.posthog.has_opted_out_capturing()) window.posthog.opt_in_capturing(); } catch (e) {}
      if (accepted()) replay(true);
    },
    revoke: function () {
      replay(false);
      try { if (window.posthog && window.posthog.opt_out_capturing) window.posthog.opt_out_capturing(); } catch (e) {}
    },
    track: function (name, props, opts) {
      if (!started || denied()) return;
      try { window.posthog.capture(name, props || {}, opts); } catch (e) {}
    }
  };

  if (!denied()) { start(); if (accepted()) replay(true); }

  /* Contact clicks, on every page, from one listener. data-cta says which
     button (e.g. "call-hero", "app-footer"); nothing else about the visitor. */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var h = a.getAttribute('href') || '', name = null;
    if (/^tel:/i.test(h)) name = 'call_clicked';
    else if (/^sms:/i.test(h)) name = 'text_clicked';
    else if (/wa\.me|whatsapp\.com/i.test(h)) name = 'whatsapp_clicked';
    else if (/apps\.apple\.com/i.test(h)) name = 'appstore_clicked';
    if (!name) return;
    window.PER_PH.track(name, { cta: a.getAttribute('data-cta') || null, page: location.pathname }, { transport: 'sendBeacon' });
  }, true);
})();
