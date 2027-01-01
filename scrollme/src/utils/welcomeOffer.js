import { shortPrice } from './format';

// The mailing-list offer, such as 10% off a first order (Admin → Mailing list).
// Remembers on this device that it has been seen, so it only opens by itself once.
export const OFFER_SEEN_KEY = 'gis-offer-seen';
let seen = false; // private browsing can block storage: then it lasts for this visit

export const offerSeen = () => {
  try {
    return seen || localStorage.getItem(OFFER_SEEN_KEY) === 'yes';
  } catch {
    return seen;
  }
};

export const markOfferSeen = () => {
  seen = true;
  try {
    localStorage.setItem(OFFER_SEEN_KEY, 'yes');
  } catch {
    // `seen` above remembers it.
  }
};

// " (up to £10 off)" when the offer has a limit, for the end of a sentence. It stays
// on one line.
export const limitNote = ({ maxOff }) => (maxOff ? ` (up\u00a0to\u00a0${shortPrice(maxOff)}\u00a0off)` : '');

// A code's last day, e.g. 31 January 2027, on one line. It runs to midnight UTC.
export const lastDay = (expiresAt) =>
  new Date(expiresAt)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .replace(/ /g, '\u00a0');

// For tests.
export const _resetForTests = () => {
  seen = false;
};
