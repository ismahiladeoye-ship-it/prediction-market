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
  left: 10px;
  right: 10px;
  bottom: 10px;
  z-index: 1200;
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--paper);
  color: var(--ink);
  font-size: 13px;
  line-height: 1.4;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  a {
    font-weight: 600;
    text-decoration: underline;
    white-space: nowrap;
  }
  @media (min-width: 900px) {
    left: 24px;
    right: auto;
    bottom: 24px;
    width: 380px;
  }
`;

// Reject is as easy to press as Accept: same row, same size.
const Actions = styled.div`
  display: flex;
  gap: 10px;
  margin-top: 10px;
  button {
    flex: 1;
    height: 40px;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: var(--ink);
    color: var(--paper);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.08em;
    cursor: pointer;
  }
  button.outline {
    background: transparent;
    color: var(--ink);
  }
`;

const noticeText = () => {
  if (!countingEnabled()) return 'We only use the cookies our website needs to work. No tracking or adverts.';
  if (!visitCountEnabled()) return 'We use cookies to run the shop and, with your OK, Google Analytics to see how people use it.';
  if (!analyticsEnabled()) return 'We use cookies to run the shop and count visits without them. Reject turns the counting off.';
  return 'We count visits without cookies and, with your OK, use Google Analytics to see how people use the shop. Reject turns both off.';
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
    <Card className='light-scope' aria-label='Cookies'>
      <p>
        {noticeText()} <Link to='/privacy#cookies'>Details</Link>
      </p>
      <Actions>
        {countingEnabled() ? (
          <>
            <button type='button' onClick={() => choose(true)}>
              ACCEPT
            </button>
            <button type='button' className='outline' onClick={() => choose(false)}>
              REJECT
            </button>
          </>
        ) : (
          <button type='button' onClick={dismiss}>
            OK
          </button>
        )}
      </Actions>
    </Card>
  );
};

export default CookieNotice;
