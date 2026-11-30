// Meta Pixel with cookie consent.
//
// The pixel is only loaded after the visitor accepts cookies (required in the
// EU). Until then, events are not sent at all. Pages call lhTrack(...) for
// conversion events; if consent hasn't been given (yet), the call is a no-op,
// except that the thank-you page re-sends its Purchase once consent arrives.
(function () {
  const PIXEL_ID = '1087270004327712';
  const CONSENT_KEY = 'lh-cookie-consent'; // 'yes' | 'no'
  let pending = [];
  let loaded = false;

  function readConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function saveConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* private mode */ }
  }

  function loadPixel() {
    if (loaded) return;
    loaded = true;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
    pending.forEach((args) => window.fbq.apply(null, args));
    pending = [];
  }

  // lhTrack('InitiateCheckout', { value: 29.95, currency: 'EUR' }, { eventID: '...' })
  // Set custom: true for non-standard event names.
  window.lhTrack = function (event, params, options) {
    const opts = options || {};
    const method = opts.custom ? 'trackCustom' : 'track';
    const args = [method, event, params || {}];
    if (opts.eventID) args.push({ eventID: opts.eventID });
    if (loaded && window.fbq) {
      window.fbq.apply(null, args);
    } else if (opts.keepUntilConsent && readConsent() !== 'no') {
      pending.push(args);
    }
  };

  // A small bar at the bottom was mostly ignored (no choice = no pixel), so
  // the question is a dialog over the page that needs an answer. Both answers
  // are one tap and equally visible.
  function showBanner() {
    const overlay = document.createElement('div');
    overlay.className = 'cookie-overlay';
    overlay.innerHTML =
      '<div class="cookie-banner" role="dialog" aria-modal="true" aria-labelledby="cookieTitle">' +
      '<p class="cookie-title" id="cookieTitle">🍪 Küpsised</p>' +
      '<p>Kasutame küpsiseid, et mõõta reklaamide tõhusust ja teha lehte paremaks. ' +
      'Kas lubad seda?</p>' +
      '<div class="cookie-actions">' +
      '<button type="button" class="btn btn-ghost" data-consent="no">Keeldun</button>' +
      '<button type="button" class="btn btn-primary" data-consent="yes">Nõustun</button>' +
      '</div>' +
      '</div>';
    overlay.addEventListener('click', (e) => {
      const choice = e.target.closest('[data-consent]');
      if (!choice) return;
      saveConsent(choice.dataset.consent);
      overlay.remove();
      document.documentElement.classList.remove('cookie-open');
      if (choice.dataset.consent === 'yes') loadPixel();
      else pending = [];
    });
    document.documentElement.classList.add('cookie-open');
    document.body.appendChild(overlay);
  }

  const consent = readConsent();
  if (consent === 'yes') {
    loadPixel();
  } else if (consent !== 'no') {
    if (document.body) showBanner();
    else document.addEventListener('DOMContentLoaded', showBanner);
  }
})();
