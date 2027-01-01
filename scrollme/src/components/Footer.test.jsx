import { act, fireEvent, screen } from '@testing-library/react';
import Footer from './Footer';
import { useShopDetails } from '../context/ShopDetails';
import { subscribeAPI } from '../services/newsletter/newsletterService';
import { viewCartAPI } from '../services/cart/cartService';
import { offerSeen, _resetForTests } from '../utils/welcomeOffer';
import { renderWithProviders } from '../test/renderWithProviders';

jest.mock('../context/ShopDetails');
jest.mock('../services/newsletter/newsletterService');
jest.mock('../services/cart/cartService');

const shop = { name: 'Get It Sourced', socials: {}, welcomeOffer: null };
const join = async () => {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } });
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Subscribe' })));
};

beforeEach(() => {
  localStorage.clear();
  _resetForTests();
  useShopDetails.mockReturnValue(shop);
});

describe('footer sign-up', () => {
  it('is for new drops while there is no offer', async () => {
    subscribeAPI.mockResolvedValue({ message: 'Thanks for subscribing!', discount: null });
    renderWithProviders(<Footer />);
    expect(screen.getByRole('heading', { name: 'Sign up for new drops and restocks' })).toBeInTheDocument();
    expect(screen.queryByText(/code/)).not.toBeInTheDocument();
    await join();
    expect(subscribeAPI).toHaveBeenCalledWith({ email: 'ada@example.com', source: 'footer' });
    expect(screen.getByRole('status')).toHaveTextContent('Thanks for subscribing!');
    expect(screen.getByLabelText('Email')).toHaveValue('');
  });

  it('gives the same code as the full-screen offer, which then stays away', async () => {
    useShopDetails.mockReturnValue({ ...shop, welcomeOffer: { percent: 10, maxOff: null, days: 30, products: [] } });
    viewCartAPI.mockResolvedValue({ items: [] });
    subscribeAPI.mockResolvedValue({ message: 'Thanks for signing up!', discount: { code: 'GIS10-7K4M2Q', emailed: true } });
    renderWithProviders(<Footer />);
    expect(screen.getByRole('heading', { name: 'Sign up for 10% off select items' })).toBeInTheDocument();
    expect(screen.getByText(/One code each/)).toHaveTextContent(
      'One code each, for one order in the next 30 days: see the items. Unsubscribe at any time'
    );
    expect(offerSeen()).toBe(false);
    await join();
    expect(screen.getByRole('status')).toHaveTextContent(
      "Thanks for signing up! Your code is GIS10-7K4M2Q. It's already on your bag, and we've emailed it to you."
    );
    expect(offerSeen()).toBe(true);
    expect(viewCartAPI).toHaveBeenCalledWith('standard'); // an open bag shows it at once
  });

  it('keeps what they typed when it goes wrong', async () => {
    subscribeAPI.mockRejectedValue({ response: { data: { message: 'Please enter a valid email address' } } });
    renderWithProviders(<Footer />);
    await join();
    expect(screen.getByRole('status')).toHaveTextContent('Please enter a valid email address');
    expect(screen.getByLabelText('Email')).toHaveValue('ada@example.com');
    expect(offerSeen()).toBe(false);
  });
});
