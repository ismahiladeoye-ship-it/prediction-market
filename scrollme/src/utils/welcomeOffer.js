import { shortPrice } from './format';

// The mailing-list offer, such as 10% off select items (Admin → Mailing list).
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

// Opens it when asked, such as from the page that lists what it is on.
export const OPEN_OFFER = 'gis-open-offer';
export const openOffer = () => window.dispatchEvent(new Event(OPEN_OFFER));

// " (up to £10 off)" when the offer has a limit, for the end of a sentence. It stays
// on one line.
export const limitNote = ({ maxOff }) => (maxOff ? ` (up\u00a0to\u00a0${shortPrice(maxOff)}\u00a0off)` : '');

// What a code can be used for, e.g. "One code each, for one order in the next 30 days".
export const offerTerms = ({ maxOff, days }) =>
  `One code each${limitNote({ maxOff })}, for one order in the next ${days === 1 ? 'day' : `${days} days`}`;

// A code's last day, e.g. 31 January 2027, on one line. It runs to midnight UTC.
export const lastDay = (expiresAt) =>
  new Date(expiresAt)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .replace(/ /g, '\u00a0');

// For tests.
export const _resetForTests = () => {
  seen = false;
};
