import reducer, { addDiscount, addToCart, hasSavedBag, removeDiscount, resetCart, viewCart } from './cartSlice';
import { makeStore } from '../store';
import { viewCartAPI } from '../../services/cart/cartService';

jest.mock('../../services/cart/cartService');

const serverCart = {
  items: [{ productId: 'p1', name: 'Shirt', size: 'M', quantity: 2, price: 10, lineTotal: 20 }],
  totalQuantity: 2,
  summary: { subtotal: 20, tax: 2, shipping: 20, total: 42, currency: 'usd' },
  deliveryOptions: [],
  issues: [],
};

describe('cart slice', () => {
  it('stores exactly what the server returns (no client-side money maths)', () => {
    const state = reducer(undefined, { type: addToCart.fulfilled.type, payload: serverCart });
    expect(state.items).toEqual(serverCart.items);
    expect(state.summary.total).toBe(42);
    expect(state.totalQuantity).toBe(2);
  });

  it('keeps the error message when the server rejects', () => {
    const state = reducer(undefined, { type: addToCart.rejected.type, payload: 'Only 1 left in stock' });
    expect(state.status).toBe('failed');
    expect(state.error).toBe('Only 1 left in stock');
  });

  it('keeps the discount code, or why it takes nothing off, until it is removed', () => {
    const summary = { ...serverCart.summary, discount: 2, total: 40 };
    const added = reducer(undefined, {
      type: addDiscount.fulfilled.type,
      payload: { ...serverCart, summary, discountCode: 'GIS10-7K4M2Q', discountPercent: 10 },
    });
    expect(added).toMatchObject({
      discountCode: 'GIS10-7K4M2Q',
      discountPercent: 10,
      discountProblem: null,
      summary: { discount: 2, total: 40 },
    });
    const expired = { ...serverCart, discountCode: 'GIS10-7K4M2Q', discountProblem: 'That code has expired.' };
    expect(reducer(added, { type: addToCart.fulfilled.type, payload: expired }).discountProblem).toBe('That code has expired.');
    expect(reducer(added, { type: removeDiscount.fulfilled.type, payload: serverCart })).toMatchObject({
      discountCode: null,
      discountPercent: null,
      discountProblem: null,
    });
  });

  it('remembers a bag to load next time, even one that only holds a code', async () => {
    const empty = { ...serverCart, items: [], totalQuantity: 0 };
    const load = async (cart) => {
      viewCartAPI.mockResolvedValue(cart);
      await makeStore().dispatch(viewCart());
      return hasSavedBag();
    };
    expect(await load(serverCart)).toBe(true);
    expect(await load(empty)).toBe(false);
    expect(await load({ ...empty, discountCode: 'GIS10-7K4M2Q' })).toBe(true);
    expect(await load(empty)).toBe(false);
  });

  it('clears on logout', () => {
    const filled = reducer(undefined, { type: addToCart.fulfilled.type, payload: serverCart });
    expect(reducer(filled, resetCart()).items).toEqual([]);
  });
});
