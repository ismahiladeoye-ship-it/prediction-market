import { makeStore } from './store';
import { restoreSession, sessionExpired, startSession } from './session';
import { addToCart, viewCart } from './slices/cartSlice';
import { loadWishlist, toggleWishlist } from './slices/wishlistSlice';
import { addToCartAPI, viewCartAPI } from '../services/cart/cartService';
import { getMeAPI } from '../services/auth/authService';
import { getProductByIdAPI } from '../services/products/productService';
import { mergeWishlistAPI, saveGuestWishlistAPI } from '../services/wishlist/wishlistService';

jest.mock('../services/cart/cartService');
jest.mock('../services/auth/authService');
jest.mock('../services/products/productService');
jest.mock('../services/wishlist/wishlistService');

const bag = (quantity) => ({ items: quantity ? [{ productId: 'p1', size: '', quantity }] : [], totalQuantity: quantity, issues: [] });
const product = { _id: 'p1', name: 'Cap', price: 40, imageUrl: 'x', category: 'caps' };
const user = { id: 'u1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', username: 'ada', roles: [] };

const [id1, id2, id3] = ['a', 'b', 'c'].map((c) => c.repeat(24));
const setCookie = (name, value) => {
  document.cookie = `${name}=${value}`;
};

beforeEach(() => {
  localStorage.clear();
  ['hasBag', 'savedItems'].forEach((name) => setCookie(name, '; Max-Age=0'));
});

describe('visitors without an account', () => {
  it('get the bag they left last time, and make no request for one they never had', async () => {
    await makeStore().dispatch(restoreSession());
    expect(viewCartAPI).not.toHaveBeenCalled();
    expect(getMeAPI).not.toHaveBeenCalled();

    addToCartAPI.mockResolvedValue(bag(2));
    await makeStore().dispatch(addToCart({ productId: 'p1' }));
    viewCartAPI.mockResolvedValue(bag(2));
    const nextVisit = makeStore();
    await nextVisit.dispatch(restoreSession());
    expect(nextVisit.getState().cart.totalQuantity).toBe(2);
  });

  it('stop asking once the bag is empty', async () => {
    addToCartAPI.mockResolvedValue(bag(1));
    viewCartAPI.mockResolvedValue(bag(0));
    const store = makeStore();
    await store.dispatch(addToCart({ productId: 'p1' }));
    await store.dispatch(viewCart());
    viewCartAPI.mockClear();
    await makeStore().dispatch(restoreSession());
    expect(viewCartAPI).not.toHaveBeenCalled();
  });

  it("get their bag and wishlist back when the browser has cleared the page's storage", async () => {
    setCookie('hasBag', 'yes');
    setCookie('savedItems', `${id1}.${id2}.not-an-id`);
    viewCartAPI.mockResolvedValue(bag(2));
    getProductByIdAPI.mockImplementation(async (id) => {
      if (id === id1) return { ...product, _id: id1 };
      throw { response: { status: 404 } }; // no longer sold
    });
    const store = makeStore();
    await store.dispatch(restoreSession());
    expect(store.getState().cart.totalQuantity).toBe(2);
    expect(store.getState().wishlist.items).toEqual([expect.objectContaining({ _id: id1, name: 'Cap' })]);
    expect(getProductByIdAPI).toHaveBeenCalledTimes(2);

    // Theirs at sign-in too, even before the list has loaded.
    await makeStore().dispatch(startSession(user));
    expect(mergeWishlistAPI).toHaveBeenCalledWith([id1, id2]);
  });

  it('have a wishlist from before the cookie kept as well, once', async () => {
    const store = makeStore();
    await store.dispatch(toggleWishlist({ ...product, _id: id3 }));
    saveGuestWishlistAPI.mockClear();
    await store.dispatch(restoreSession());
    expect(saveGuestWishlistAPI).toHaveBeenCalledWith([id3]);
    setCookie('savedItems', id3);
    await store.dispatch(restoreSession());
    expect(saveGuestWishlistAPI).toHaveBeenCalledTimes(1);
    expect(getProductByIdAPI).not.toHaveBeenCalled();
  });

  it('keep their wishlist when the server says a session has ended', async () => {
    const store = makeStore();
    await store.dispatch(toggleWishlist(product));
    store.dispatch(sessionExpired());
    expect(store.getState().wishlist.items).toHaveLength(1);
  });

  it("see today's prices in their wishlist, and what has gone", async () => {
    const store = makeStore();
    await store.dispatch(toggleWishlist(product));
    await store.dispatch(toggleWishlist({ ...product, _id: 'p2' }));
    await store.dispatch(toggleWishlist({ ...product, _id: 'p3' }));
    getProductByIdAPI.mockImplementation(async (id) => {
      if (id === 'p1') return { ...product, price: 35 };
      throw id === 'p2' ? { response: { status: 404 } } : new Error('offline');
    });
    await store.dispatch(loadWishlist());
    expect(store.getState().wishlist.items).toEqual([
      expect.objectContaining({ _id: 'p1', price: 35, isActive: true }),
      expect.objectContaining({ _id: 'p2', isActive: false }),
      expect.objectContaining({ _id: 'p3', price: 40, isActive: true }),
    ]);
  });
});

describe('signed-in shoppers', () => {
  it('are signed out here when their session has ended', async () => {
    viewCartAPI.mockResolvedValue(bag(1));
    const store = makeStore();
    await store.dispatch(startSession(user));
    expect(store.getState().user.isAuthenticated).toBe(true);
    store.dispatch(sessionExpired());
    expect(store.getState().user.isAuthenticated).toBe(false);
    expect(store.getState().cart.items).toEqual([]);
  });

  it('are signed out here once the server answers them as a guest', async () => {
    viewCartAPI.mockResolvedValueOnce({ ...bag(1), guest: false }).mockResolvedValueOnce({ ...bag(0), guest: true });
    const store = makeStore();
    await store.dispatch(startSession(user));
    expect(store.getState().user.isAuthenticated).toBe(true);
    await store.dispatch(viewCart());
    expect(store.getState().user).toMatchObject({ isAuthenticated: false, authChecked: true });
  });
});

describe('bag requests', () => {
  it('go one at a time, so an older answer cannot replace a newer one', async () => {
    const answers = [];
    viewCartAPI.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
    const store = makeStore();
    const first = store.dispatch(viewCart());
    const second = store.dispatch(viewCart());
    await new Promise((r) => setTimeout(r));
    expect(answers).toHaveLength(1);
    answers[0](bag(1));
    await first;
    await new Promise((r) => setTimeout(r));
    answers[1](bag(3));
    await second;
    expect(store.getState().cart.totalQuantity).toBe(3);
  });

  it('carry on after one fails', async () => {
    viewCartAPI.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(bag(1));
    const store = makeStore();
    await Promise.all([store.dispatch(viewCart()), store.dispatch(viewCart())]);
    expect(store.getState().cart.totalQuantity).toBe(1);
  });
});
