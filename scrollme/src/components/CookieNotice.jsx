import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import {
  OPEN_COOKIE_SETTINGS,
  acceptAnalytics,
  analyticsEnabled,
  countingEnabled,
  getConsent,
  rejectAnalytics,
  visitCountEnabled,
} from '../utils/analytics';

// Remembers on this device that the simple notice was dismissed.
export const COOKIE_NOTICE_KEY = 'gis-cookie-notice';

const Card = styled.section`
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: 16px;
  z-index: 1200;
  padding: 18px;
  border-radius: 18px;
  background: var(--paper);
  color: var(--ink);
  font-size: 14px;
  line-height: 1.45;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  h2 {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: 24px;
    line-height: 1;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    margin: 0 0 6px;
  }
  @media (min-width: 900px) {
    left: 24px;
    right: auto;
    bottom: 24px;
    width: 380px;
  }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
  button {
    height: 44px;
    padding: 0 24px;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.08em;
    cursor: pointer;
  }
  /* Reject is as easy to press as Accept: same size, outlined. */
  button.outline {
    background: transparent;
    color: var(--ink);
  }
  a {
    padding: 0 8px;
    font-size: 13px;
    font-weight: 600;
    text-decoration: underline;
  }
`;

const countingText = () => {
  if (!visitCountEnabled()) return 'With your OK, we also use Google Analytics to see how people use the site.';
  if (!analyticsEnabled()) return 'We also count visits, without cookies, to see how people use the site. Reject turns that off.';
  return 'We count visits without cookies and, with your OK, use Google Analytics to see how people use the site. Reject turns both off.';
};

const dismissedSimple = () => {
  try {
    return localStorage.getItem(COOKIE_NOTICE_KEY) === 'ok';
  } catch {
    return false;
  }
};

const needsAnswer = () => (countingEnabled() ? getConsent() === null : !dismissedSimple());

// First-visit cookie notice (Privacy page, "Cookies and storage on your device").
// With no visitor counting switched on (see utils/analytics.js) the shop only uses
// the cookies it needs, which need no consent under UK rules, so it just tells
// people. Otherwise it offers Accept or Reject, equally easy: Google Analytics only
// loads after Accept, and Reject also stops Cloudflare's cookie-free count, which
// has to say it is there and be easy to refuse. "Cookie settings" in the footer
// reopens it.
const CookieNotice = () => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(needsAnswer()), []);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, reopen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, reopen);
  }, []);

  if (!open || pathname.startsWith('/admin')) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(COOKIE_NOTICE_KEY, 'ok');
    } catch {
      // Private browsing can block storage: hide it for this visit anyway.
    }
    setOpen(false);
  };

  const choose = (accept) => {
    if (accept) acceptAnalytics();
    else rejectAnalytics();
    setOpen(false);
  };

  return (
    <Card className='light-scope' aria-labelledby='cookie-notice-title'>
      <h2 id='cookie-notice-title'>Cookies</h2>
      {countingEnabled() ? (
        <>
          <p>We use cookies to keep you signed in and save your bag. {countingText()} No adverts.</p>
          <Actions>
            <button type='button' onClick={() => choose(true)}>
              ACCEPT
            </button>
            <button type='button' className='outline' onClick={() => choose(false)}>
              REJECT
            </button>
            <Link to='/privacy#cookies'>Details</Link>
          </Actions>
        </>
      ) : (
        <>
          <p>We only use the cookies our website needs to work, like keeping you signed in and your bag saved. No tracking or adverts.</p>
          <Actions>
            <button type='button' onClick={dismiss}>
              OK
            </button>
            <Link to='/privacy#cookies'>Cookie details</Link>
          </Actions>
        </>
      )}
    </Card>
  );
};

export default CookieNotice;
