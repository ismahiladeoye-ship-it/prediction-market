// Google Analytics 4, only for visitors who press Accept on the cookie notice.
//
// Turn it on by setting REACT_APP_GA_ID (the "G-..." Measurement ID from
// Google Analytics > Admin > Data streams) in Vercel and redeploying. Without
// it nothing loads and the cookie notice stays the simple "OK" version.
//
// Nothing from Google is fetched before consent, and shop staff pages (/admin)
// are never measured. Besides page views it counts four shopping steps: product
// seen, added to bag, checkout started, order paid. Those say what was bought,
// never who by: no names, emails, addresses or phone numbers.

// Read when used (the build writes the value in), so tests can set it.
export const gaId = () => (process.env.REACT_APP_GA_ID || '').trim();
export const analyticsEnabled = () => /^G-[A-Z0-9]{4,}$/.test(gaId());

// Remembers the visitor's choice on this device: 'accepted' or 'rejected'.
export const CONSENT_KEY = 'gis-cookie-consent';
// Opens the cookie notice again (footer "Cookie settings").
export const OPEN_COOKIE_SETTINGS = 'gis:cookie-settings';

// Private browsing can block storage: the choice then lasts for this visit only.
let choice = null;

export const getConsent = () => {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'accepted' || v === 'rejected' ? v : choice;
  } catch {
    return choice;
  }
};

const saveConsent = (value) => {
  choice = value;
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // `choice` above remembers it.
  }
};

const notMeasured = (pathname = '') => pathname.startsWith('/admin');

let loaded = false;
// Shopping steps on the current page while the cookie notice is unanswered, such
// as the product someone landed on. Kept in memory only, and sent if they press
// Accept before leaving the page.
let waiting = [];

// Stops or restarts hits for the current page (Google checks this flag on every hit).
export const pauseFor = (pathname) => {
  if (!analyticsEnabled() || typeof window === 'undefined') return;
  window[`ga-disable-${gaId()}`] = !loaded || getConsent() !== 'accepted' || notMeasured(pathname);
};

export const loadAnalytics = (pathname = window.location.pathname) => {
  if (!analyticsEnabled() || loaded || getConsent() !== 'accepted' || notMeasured(pathname)) return false;
  loaded = true;
  window[`ga-disable-${gaId()}`] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js reads the arguments object itself, as in Google's own snippet.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  // Every setting goes before 'js': Google's tag counts the page as soon as it
  // reaches that line, and would send that first count without the later ones.
  // Counting only, nothing for adverts, as the cookie notice says. Refusing the two
  // advert ones also stops Google adding a visitor's email or phone to what it is
  // sent, should "user-provided data" ever be switched on in Google Analytics.
  window.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  window.gtag('set', 'allow_google_signals', false);
  window.gtag('set', 'allow_ad_personalization_signals', false);
  // Coming back from the payment page is not a new way of finding the shop.
  if (new URLSearchParams(window.location.search).has('checkout')) window.gtag('set', 'ignore_referrer', true);
  window.gtag('js', new Date());
  window.gtag('config', gaId());
  waiting.filter((step) => step.path === pathname).forEach((step) => window.gtag('event', step.event, step.params));
  waiting = [];
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId())}`;
  document.head.appendChild(s);
  return true;
};

// Removes Google Analytics cookies (_ga, _ga_XXXX) for this site.
const clearGaCookies = () => {
  const host = window.location.hostname;
  const domains = ['', host, `.${host}`, `.${host.replace(/^www\./, '')}`];
  document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((name) => name === '_ga' || name.startsWith('_ga_'))
    .forEach((name) =>
      domains.forEach((d) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
      })
    );
};

export const acceptAnalytics = () => {
  saveConsent('accepted');
  loadAnalytics();
  pauseFor(window.location.pathname);
};

export const rejectAnalytics = () => {
  saveConsent('rejected');
  waiting = [];
  pauseFor(window.location.pathname);
  clearGaCookies();
};

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));

// Works for products, bag lines and order lines.
const toItem = (line) => ({
  item_id: line.productId || line._id,
  item_name: line.name,
  item_brand: line.brand,
  item_category: line.category,
  item_variant: line.size || undefined,
  // Contact-to-buy items have no price in the shop.
  price: line.priceOnRequest ? undefined : (line.unitPrice ?? line.price),
  quantity: line.quantity || 1,
});

// `event` is Google's own name for the step: view_item, add_to_cart,
// begin_checkout or purchase. `value` leaves out delivery and tax, as Google asks.
export const trackStep = (event, lines, extra) => {
  if (!analyticsEnabled()) return;
  const items = lines.map(toItem);
  const pence = items.reduce((sum, item) => sum + Math.round((item.price || 0) * 100) * item.quantity, 0);
  const params = { currency: 'GBP', value: pence / 100, items, ...extra };
  const consent = getConsent();
  if (loaded && consent === 'accepted') window.gtag('event', event, params);
  else if (consent === null) {
    const path = window.location.pathname;
    waiting = [...waiting.filter((step) => step.path === path), { path, event, params }];
  }
};

// Once per order: the page can show a paid order more than once, and Google
// ignores a repeat of the same transaction_id after a reload.
const counted = new Set();
export const trackPurchase = ({ orderNumber, items, summary }) => {
  if (counted.has(orderNumber)) return;
  counted.add(orderNumber);
  trackStep('purchase', items, { transaction_id: orderNumber, shipping: summary.shipping, tax: summary.tax });
};

// For tests.
export const _resetForTests = () => {
  loaded = false;
  choice = null;
  waiting = [];
  counted.clear();
};
