import { fireEvent, screen } from '@testing-library/react';
import Offer from './Offer';
import { useShopDetails } from '../context/ShopDetails';
import { OPEN_OFFER } from '../utils/welcomeOffer';
import { makeStore } from '../store/store';
import { renderWithProviders } from '../test/renderWithProviders';

jest.mock('../context/ShopDetails');

const products = [
  { _id: 'p1', name: 'ASICS Kayano', brand: 'ASICS', price: 95, category: 'shoes-boots', inStock: true },
  { _id: 'p2', name: 'Saucony Ride', brand: 'Saucony', price: 100, category: 'shoes-boots', inStock: true },
];
const offer = { percent: 10, maxOff: null, days: 30, products };
const show = (shop, cart) => {
  useShopDetails.mockReturnValue({ name: 'Get It Sourced', socials: {}, welcomeOffer: null, loaded: true, ...shop });
  const empty = makeStore().getState().cart;
  renderWithProviders(<Offer />, { route: '/offer', preloadedState: { cart: { ...empty, ...cart } } });
};
const getCode = () => screen.queryByRole('button', { name: 'Get my 10% off' });

describe('the items in the offer', () => {
  it('lists them, and opens the sign-up', () => {
    show({ welcomeOffer: offer });
    expect(screen.getByRole('heading', { level: 1, name: '10% off select items' })).toBeInTheDocument();
    expect(screen.getByText('One code each, for one order in the next 30 days.')).toBeInTheDocument();
    products.forEach((p) => expect(screen.getAllByRole('link', { name: p.name })[0]).toHaveAttribute('href', `/shoes-boots/${p._id}`));
    const opened = jest.fn();
    window.addEventListener(OPEN_OFFER, opened, { once: true });
    fireEvent.click(getCode());
    expect(opened).toHaveBeenCalledTimes(1);
  });

  it('shows the code on the bag instead, at the percentage it was given out for', () => {
    show({ welcomeOffer: { ...offer, percent: 5 } }, { discountCode: 'GIS10-7K4M2Q', discountPercent: 10 });
    expect(screen.getByText(/is on your bag: 10% comes off when you add any of these/)).toHaveTextContent('Your code GIS10-7K4M2Q');
    expect(screen.queryByRole('button', { name: /^Get my/ })).not.toBeInTheDocument();
  });

  it('says so when there is no offer, once that is known', () => {
    show({ loaded: false });
    expect(screen.queryByText(/no offer/)).not.toBeInTheDocument();
    show({});
    expect(screen.getByText(/There's no offer to join at the moment/)).toBeInTheDocument();
    expect(getCode()).not.toBeInTheDocument();
  });
});
