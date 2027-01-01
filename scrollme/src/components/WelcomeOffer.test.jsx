import { act, fireEvent, screen } from '@testing-library/react';
import { Link } from 'react-router-dom';
import WelcomeOffer, { SHOW_AFTER } from './WelcomeOffer';
import { useShopDetails } from '../context/ShopDetails';
import { subscribeAPI } from '../services/newsletter/newsletterService';
import { viewCartAPI } from '../services/cart/cartService';
import { OFFER_SEEN_KEY, _resetForTests } from '../utils/welcomeOffer';
import { renderWithProviders } from '../test/renderWithProviders';

jest.mock('../context/ShopDetails');
jest.mock('../services/newsletter/newsletterService');
jest.mock('../services/cart/cartService');

const offer = { percent: 10, maxOff: 10, days: 30 };
const discount = { code: 'GIS10-7K4M2Q', percent: 10, maxOff: 10, expiresAt: '2027-01-31T23:59:59.999Z', emailed: true };
const visitor = { isAuthenticated: false, authChecked: true, roles: [] };

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  _resetForTests();
  useShopDetails.mockReturnValue({ name: 'Get It Sourced', welcomeOffer: offer });
  subscribeAPI.mockResolvedValue({ message: 'Thanks for signing up!', discount });
  viewCartAPI.mockResolvedValue({ items: [], discountCode: discount.code });
});
afterEach(() => jest.useRealTimers());

const visit = (route = '/products', user = visitor, extra = null) =>
  renderWithProviders(
    <>
      <Link to='/men'>Men</Link>
      <input aria-label='Search' />
      {extra}
      <WelcomeOffer />
    </>,
    { route, preloadedState: { user } }
  );
const wait = (seconds) => act(() => jest.advanceTimersByTime(seconds * 1000));
const shown = () => screen.queryByRole('dialog', { name: '10% off your first order' });

describe('full-screen offer', () => {
  it('opens after 40 seconds, whichever pages they look at, and only once on each device', () => {
    expect(SHOW_AFTER).toBe(40);
    const { unmount } = visit();
    wait(20);
    fireEvent.click(screen.getByText('Men'));
    wait(19);
    expect(shown()).not.toBeInTheDocument();
    wait(1);
    expect(shown()).toBeInTheDocument();
    // The heading, not the email box: that would bring up a phone's keyboard.
    expect(document.activeElement).toHaveTextContent('10% off your first order');
    expect(localStorage.getItem(OFFER_SEEN_KEY)).toBe('yes');
    unmount();
    _resetForTests();
    visit();
    wait(200);
    expect(shown()).not.toBeInTheDocument();
  });

  it.each([
    ['No thanks', () => fireEvent.click(screen.getByRole('button', { name: 'No thanks' }))],
    ['the cross', () => fireEvent.click(screen.getByRole('button', { name: 'Close' }))],
    ['Escape', () => fireEvent.keyDown(document.activeElement, { key: 'Escape' })],
  ])('closes with %s and stays closed', (_, close) => {
    visit();
    wait(40);
    close();
    wait(200);
    expect(shown()).not.toBeInTheDocument();
  });

  it('gives the limit beside the headline, and what signing up means', () => {
    visit();
    wait(40);
    expect(screen.getByText('Up to £10 off when you join our mailing list for new drops and restocks.')).toBeInTheDocument();
    expect(screen.getByText(/you agree to get marketing emails from Get It Sourced\. You can unsubscribe at any time/)).toBeInTheDocument();
    expect(screen.getByText(/works once, on a first order, for 30 days/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('target', '_blank');
  });

  it('says nothing about a limit when there is none', () => {
    useShopDetails.mockReturnValue({ name: 'Get It Sourced', welcomeOffer: { ...offer, maxOff: null } });
    visit();
    wait(40);
    expect(screen.getByText('Join our mailing list for new drops and restocks.')).toBeInTheDocument();
    expect(screen.queryByText(/up to/i)).not.toBeInTheDocument();
  });

  it.each(['/cart', '/checkout', '/orders/1', '/login', '/register', '/admin/orders', '/contact-us', '/privacy', '/unsubscribe'])(
    'waits while someone is on %s',
    (route) => {
      visit(route);
      wait(60);
      expect(shown()).not.toBeInTheDocument();
      fireEvent.click(screen.getByText('Men'));
      wait(1);
      expect(shown()).toBeInTheDocument();
    }
  );

  it('waits for them to finish typing, and for another panel to close', () => {
    visit();
    screen.getByLabelText('Search').focus();
    wait(60);
    expect(shown()).not.toBeInTheDocument();
    screen.getByLabelText('Search').blur();
    const panel = document.body.appendChild(document.createElement('div'));
    panel.setAttribute('role', 'dialog');
    wait(5);
    expect(shown()).not.toBeInTheDocument();
    panel.remove();
    wait(1);
    expect(shown()).toBeInTheDocument();
  });

  it('counts only time with the shop in view', () => {
    const view = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    visit();
    wait(300);
    view.mockReturnValue('visible');
    wait(39);
    expect(shown()).not.toBeInTheDocument();
    wait(1);
    expect(shown()).toBeInTheDocument();
    view.mockRestore();
  });

  it('never opens for people who are signed in, before we know, or with the offer off', () => {
    const first = visit('/products', { ...visitor, isAuthenticated: true });
    wait(60);
    expect(shown()).not.toBeInTheDocument();
    first.unmount();
    const second = visit('/products', { ...visitor, authChecked: false });
    wait(60);
    expect(shown()).not.toBeInTheDocument();
    second.unmount();
    useShopDetails.mockReturnValue({ name: 'Get It Sourced', welcomeOffer: null });
    visit();
    wait(60);
    expect(shown()).not.toBeInTheDocument();
  });

  const signUp = async () => {
    visit();
    wait(40);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' ada@example.com ' } });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Get my 10% off' })));
  };

  it('shows the code, says where it is and when it runs out', async () => {
    await signUp();
    expect(subscribeAPI).toHaveBeenCalledWith({ email: 'ada@example.com', source: 'popup' });
    expect(screen.getByRole('dialog', { name: "You're in" })).toBeInTheDocument();
    expect(screen.getByText('GIS10-7K4M2Q')).toBeInTheDocument();
    expect(screen.getByText(/already on your bag.*Use it by 31 January 2027\. We've emailed it to you too\./)).toBeInTheDocument();
    expect(document.activeElement).toHaveTextContent("You're in");
    fireEvent.click(screen.getByRole('button', { name: 'Start shopping' }));
    wait(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('only says it was emailed when it was', async () => {
    subscribeAPI.mockResolvedValue({ message: 'Thanks', discount: { ...discount, emailed: false } });
    await signUp();
    expect(screen.queryByText(/emailed/)).not.toBeInTheDocument();
    expect(screen.getByText(/Make a note of it to use it on another device/)).toBeInTheDocument();
  });

  it('still thanks them if the offer has just been switched off', async () => {
    subscribeAPI.mockResolvedValue({ message: 'Thanks for subscribing!', discount: null });
    await signUp();
    expect(screen.getByText('Thanks for subscribing!')).toBeInTheDocument();
    expect(viewCartAPI).not.toHaveBeenCalled();
  });

  it('says what went wrong and lets them try again', async () => {
    subscribeAPI.mockRejectedValueOnce({ response: { data: { message: 'Please enter a valid email address' } } });
    await signUp();
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid email address');
    expect(shown()).toBeInTheDocument();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Get my 10% off' })));
    expect(screen.getByText('GIS10-7K4M2Q')).toBeInTheDocument();
  });
});
