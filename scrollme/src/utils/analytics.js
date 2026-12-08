// Google Analytics 4, only for visitors who press Accept on the cookie notice.
//
// Turn it on by setting REACT_APP_GA_ID (the "G-..." Measurement ID from
// Google Analytics > Admin > Data streams) in Vercel and redeploying. Without
// it nothing loads and the cookie notice stays the simple "OK" version.
//
// Nothing from Google is fetched before consent, and shop staff pages (/admin)
// are never measured.

// Read when used (the build writes the value in), so tests can set it.
export const gaId = () => (process.env.REACT_APP_GA_ID || '').trim();
export const analyticsEnabled = () => /^G-[A-Z0-9]{4,}$/.test(gaId());

// Remembers the visitor's choice on this device: 'accepted' or 'rejected'.
export const CONSENT_KEY = 'gis-cookie-consent';
// Opens the cookie notice again (footer "Cookie settings").
export const OPEN_COOKIE_SETTINGS = 'gis:cookie-settings';

export const getConsent = () => {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'accepted' || v === 'rejected' ? v : null;
  } catch {
    return null;
  }
};

const saveConsent = (value) => {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Private browsing can block storage: the choice then lasts for this visit only.
  }
};

const notMeasured = (pathname = '') => pathname.startsWith('/admin');

let loaded = false;

// Stops or restarts hits for the current page (Google checks this flag on every hit).
export const pauseFor = (pathname) => {
  if (!analyticsEnabled() || typeof window === 'undefined') return;
  window[`ga-disable-${gaId()}`] = !loaded || notMeasured(pathname);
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
  window.gtag('js', new Date());
  window.gtag('config', gaId());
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
      }),
    );
};

export const acceptAnalytics = () => {
  saveConsent('accepted');
  loadAnalytics();
};

export const rejectAnalytics = () => {
  saveConsent('rejected');
  if (analyticsEnabled()) window[`ga-disable-${gaId()}`] = true;
  clearGaCookies();
};

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS));

// For tests.
export const _resetForTests = () => {
  loaded = false;
};
