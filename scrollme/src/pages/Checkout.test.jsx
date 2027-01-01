import { fireEvent, screen, waitFor } from '@testing-library/react';
import Checkout from './Checkout';
import { renderWithProviders } from '../test/renderWithProviders';
import { removeDiscountAPI, viewCartAPI } from '../services/cart/cartService';
import { placeOrderAPI } from '../services/orders/orderService';
import { getPaymentMethodsAPI } from '../services/payments/paymentService';
import { listCategoriesAPI } from '../services/products/productService';

jest.mock('../services/cart/cartService');
jest.mock('../services/orders/orderService');
jest.mock('../services/payments/paymentService');
jest.mock('../services/products/productService');

const bag = {
  items: [{ productId: 'p1', name: 'Cap', brand: 'Test', size: '', quantity: 1, price: 40, lineTotal: 40 }],
  totalQuantity: 1,
  summary: { subtotal: 40, tax: 0, shipping: 2.99, total: 42.99 },
  deliveryOptions: [{ method: 'standard', label: 'Standard', price: 2.99 }],
  shipToCountries: ['GB'],
  issues: [],
};
const account = {
  isAuthenticated: true,
  authChecked: true,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  emailVerified: true,
  roles: [],
};

beforeEach(() => {
  // Not part of the test browser.
  Element.prototype.scrollIntoView = jest.fn();
  window.scrollTo = jest.fn();
  viewCartAPI.mockResolvedValue(bag);
  getPaymentMethodsAPI.mockResolvedValue({ methods: ['card'], testMode: false });
  placeOrderAPI.mockResolvedValue({ order: { id: 'o1' }, checkoutUrl: null });
  listCategoriesAPI.mockResolvedValue({});
});

const placeOrderButton = () => screen.findByRole('button', { name: 'PLACE ORDER' });
const openCheckout = async (user) => {
  renderWithProviders(<Checkout />, user ? { preloadedState: { user } } : undefined);
  await placeOrderButton();
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const fillAddress = () => {
  type('Full name', 'Ada Lovelace');
  type('Phone', '+44 20 7946 0958');
  type('Address line 1', '12 Analytical Street');
  type('City', 'London');
  type('Postcode', 'N1 9GU');
};
const placeOrder = async () => fireEvent.click(await placeOrderButton());

describe('checkout without an account', () => {
  it('needs an email address first, then sends it with the order', async () => {
    await openCheckout();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    fillAddress();
    await placeOrder();
    expect(screen.getByText('Enter your email address, e.g. name@example.com')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveFocus();

    type('Email address', ' ada@example.com ');
    await placeOrder();
    fireEvent.click(await screen.findByRole('button', { name: /Confirm/ }));
    await waitFor(() => expect(placeOrderAPI).toHaveBeenCalledTimes(1));
    expect(placeOrderAPI.mock.calls[0][0]).toMatchObject({
      email: 'ada@example.com',
      shippingAddress: { fullName: 'Ada Lovelace', postalCode: 'N1 9GU' },
    });
  });

  it('offers to fix a mistyped address', async () => {
    await openCheckout();
    type('Email address', 'ada@gmial.com');
    fireEvent.blur(screen.getByLabelText('Email address'));
    fireEvent.click(screen.getByRole('button', { name: 'ada@gmail.com' }));
    expect(screen.getByLabelText('Email address')).toHaveValue('ada@gmail.com');
    expect(screen.queryByText(/Did you mean/)).not.toBeInTheDocument();
  });

  it('shows what the shop says about the address it was given', async () => {
    placeOrderAPI.mockRejectedValue({
      response: { data: { message: 'Invalid request', details: [{ field: 'email', message: 'Enter a valid email address' }] } },
    });
    await openCheckout();
    fillAddress();
    type('Email address', 'ada@exa_mple.com');
    await placeOrder();
    fireEvent.click(await screen.findByRole('button', { name: /Confirm/ }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Email address')).toHaveFocus());
  });
});

describe('checkout with a discount code', () => {
  const discounted = {
    ...bag,
    summary: { ...bag.summary, discount: 4, total: 38.99 },
    discountCode: 'GIS10-7K4M2Q',
    discountPercent: 10,
    discountProblem: null,
  };
  const codeBox = () => document.getElementById('checkout-discountCode');

  it('shows what comes off', async () => {
    viewCartAPI.mockResolvedValue(discounted);
    await openCheckout();
    expect(screen.getByText('Discount').nextSibling).toHaveTextContent('−£4.00');
    expect(screen.getByTestId('order-total')).toHaveTextContent('£38.99');
  });

  it('points at a code that no longer works before asking how they want to pay', async () => {
    viewCartAPI.mockResolvedValue({ ...bag, discountCode: 'GIS10-7K4M2Q', discountProblem: 'That code has expired.' });
    removeDiscountAPI.mockResolvedValue(bag);
    await openCheckout();
    fillAddress();
    type('Email address', 'ada@example.com');
    await placeOrder();
    expect(codeBox()).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove discount code' }));
    await screen.findByRole('button', { name: 'Have a discount code?' });
    await placeOrder();
    expect(await screen.findByRole('dialog', { name: 'Secure Payment' })).toBeInTheDocument();
  });

  // The shop only learns a guest's email address, and so whether they have used a code before, with the order.
  it('says at the code why the shop turned it down', async () => {
    const message = "You've already used one of our codes. Remove it to carry on.";
    viewCartAPI.mockResolvedValue(discounted);
    removeDiscountAPI.mockResolvedValue(bag);
    placeOrderAPI.mockRejectedValue({ response: { data: { message, details: [{ field: 'discountCode', message }] } } });
    await openCheckout();
    fillAddress();
    type('Email address', 'ada@example.com');
    await placeOrder();
    fireEvent.click(await screen.findByRole('button', { name: /Confirm/ }));
    await waitFor(() => expect(codeBox()).toHaveFocus());
    expect(codeBox()).toHaveTextContent(message);
    fireEvent.click(screen.getByRole('button', { name: 'Remove discount code' }));
    await waitFor(() => expect(codeBox()).not.toHaveTextContent(message));
    expect(screen.getByTestId('order-total')).toHaveTextContent('£42.99');
  });
});

describe('checkout with an account', () => {
  it("uses the account's address and doesn't ask for one", async () => {
    await openCheckout(account);
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument();
    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
    fillAddress();
    await placeOrder();
    fireEvent.click(await screen.findByRole('button', { name: /Confirm/ }));
    await waitFor(() => expect(placeOrderAPI).toHaveBeenCalledTimes(1));
    expect(placeOrderAPI.mock.calls[0][0].email).toBeUndefined();
  });

  it('says so when they were signed out while paying', async () => {
    placeOrderAPI.mockRejectedValue({
      response: { data: { message: 'Enter your email address', details: [{ field: 'email', message: 'Enter your email address' }] } },
    });
    await openCheckout(account);
    fillAddress();
    await placeOrder();
    viewCartAPI.mockResolvedValue({ ...bag, items: [], totalQuantity: 0, guest: true });
    fireEvent.click(await screen.findByRole('button', { name: /Confirm/ }));
    expect(await screen.findByText(/Your bag is empty/)).toBeInTheDocument();
    expect(screen.getByText('You have been signed out. Sign in again to carry on.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  });

  it('is open before the email address is confirmed', async () => {
    await openCheckout({ ...account, emailVerified: false });
    expect(await placeOrderButton()).toBeEnabled();
    expect(screen.queryByText(/confirm your email/i)).not.toBeInTheDocument();
  });
});
