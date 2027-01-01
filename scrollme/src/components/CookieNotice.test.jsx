import { act, fireEvent, screen } from '@testing-library/react';
import CookieNotice, { COOKIE_NOTICE_KEY } from './CookieNotice';
import * as analytics from '../utils/analytics';
import { renderWithProviders } from '../test/renderWithProviders';

describe('CookieNotice', () => {
  beforeEach(() => localStorage.clear());

  it('shows on a first visit, links to the cookie details and stays hidden after OK', () => {
    const { unmount } = renderWithProviders(<CookieNotice />);
    expect(screen.getByRole('region', { name: 'Cookies' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/privacy#cookies');
    expect(screen.queryByRole('button', { name: 'REJECT' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
    expect(localStorage.getItem(COOKIE_NOTICE_KEY)).toBe('ok');
    unmount();
    renderWithProviders(<CookieNotice />);
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
  });

  it('is not shown on admin pages', () => {
    renderWithProviders(<CookieNotice />, { route: '/admin/orders' });
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
  });
});

describe('CookieNotice with Google Analytics switched on', () => {
  const OLD = process.env.REACT_APP_GA_ID;

  beforeEach(() => {
    localStorage.clear();
    document.head.querySelectorAll('script[src*="googletagmanager"]').forEach((s) => s.remove());
    delete window.dataLayer;
    process.env.REACT_APP_GA_ID = 'G-TEST1234';
    analytics._resetForTests();
  });

  afterAll(() => {
    if (OLD === undefined) delete process.env.REACT_APP_GA_ID;
    else process.env.REACT_APP_GA_ID = OLD;
  });

  const gaScripts = () => document.head.querySelectorAll('script[src*="googletagmanager.com/gtag/js?id=G-TEST1234"]');

  it('loads nothing from Google until Accept, then loads it once', () => {
    renderWithProviders(<CookieNotice />);
    expect(gaScripts()).toHaveLength(0);
    expect(screen.getByText(/^We use cookies to improve our site\.$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'REJECT' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', '/privacy#cookies');
    fireEvent.click(screen.getByRole('button', { name: 'ACCEPT' }));
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
    expect(localStorage.getItem(analytics.CONSENT_KEY)).toBe('accepted');
    expect(gaScripts()).toHaveLength(1);
    expect(analytics.loadAnalytics()).toBe(false);
    expect(gaScripts()).toHaveLength(1);
  });

  it('refuses everything to do with adverts before Google starts counting', () => {
    window.history.pushState({}, '', '/orders/1?checkout=success');
    renderWithProviders(<CookieNotice />);
    fireEvent.click(screen.getByRole('button', { name: 'ACCEPT' }));
    window.history.pushState({}, '', '/');
    const sent = window.dataLayer.map((entry) => Array.from(entry));
    const start = sent.findIndex(([command]) => command === 'js');
    expect(sent.slice(0, start)).toEqual([
      ['consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' }],
      ['set', 'allow_google_signals', false],
      ['set', 'allow_ad_personalization_signals', false],
      ['set', 'ignore_referrer', true],
    ]);
    expect(sent[start + 1]).toEqual(['config', 'G-TEST1234']);
  });

  it('Reject keeps Google Analytics off and is remembered', () => {
    const { unmount } = renderWithProviders(<CookieNotice />);
    fireEvent.click(screen.getByRole('button', { name: 'REJECT' }));
    expect(localStorage.getItem(analytics.CONSENT_KEY)).toBe('rejected');
    expect(analytics.loadAnalytics()).toBe(false);
    expect(gaScripts()).toHaveLength(0);
    unmount();
    renderWithProviders(<CookieNotice />);
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
  });

  it('asks again even if the old OK notice was dismissed, and Cookie settings reopens it', () => {
    localStorage.setItem(COOKIE_NOTICE_KEY, 'ok');
    renderWithProviders(<CookieNotice />);
    fireEvent.click(screen.getByRole('button', { name: 'REJECT' }));
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
    act(() => analytics.openCookieSettings());
    expect(screen.getByRole('region', { name: 'Cookies' })).toBeInTheDocument();
  });

  it('never loads on staff pages', () => {
    localStorage.setItem(analytics.CONSENT_KEY, 'accepted');
    expect(analytics.loadAnalytics('/admin/orders')).toBe(false);
    expect(gaScripts()).toHaveLength(0);
    expect(analytics.loadAnalytics('/products')).toBe(true);
    expect(gaScripts()).toHaveLength(1);
  });
});

describe('CookieNotice with visits counted by Cloudflare', () => {
  const OLD = { ga: process.env.REACT_APP_GA_ID, cf: process.env.REACT_APP_CF_ANALYTICS_TOKEN };

  beforeEach(() => {
    localStorage.clear();
    process.env.REACT_APP_CF_ANALYTICS_TOKEN = '0123456789abcdef0123456789abcdef';
    analytics._resetForTests();
  });

  afterEach(() => {
    delete window.__cfBeacon;
    Object.entries({ REACT_APP_GA_ID: OLD.ga, REACT_APP_CF_ANALYTICS_TOKEN: OLD.cf }).forEach(([name, value]) => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });
  });

  it('says so, and that Reject stops it, next to Google Analytics', () => {
    process.env.REACT_APP_GA_ID = 'G-TEST1234';
    renderWithProviders(<CookieNotice />);
    expect(
      screen.getByText(/We use cookies to improve our site, and count visits without them\. Reject turns both off\./)
    ).toBeInTheDocument();
  });

  it('offers the choice on its own too, without naming Google', () => {
    delete process.env.REACT_APP_GA_ID;
    renderWithProviders(<CookieNotice />);
    expect(screen.getByText(/count visits without them\. Reject turns the counting off\./)).toBeInTheDocument();
    expect(screen.queryByText(/Google/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'REJECT' }));
    expect(localStorage.getItem(analytics.CONSENT_KEY)).toBe('rejected');
    expect(screen.queryByRole('region', { name: 'Cookies' })).not.toBeInTheDocument();
  });
});
