import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  addDiscountAPI,
  addToCartAPI,
  clearCartAPI,
  deleteCartItemAPI,
  removeDiscountAPI,
  updateCartItemAPI,
  viewCartAPI,
} from '../../services/cart/cartService';
import { getErrorMessage } from '../../api/client';
import { trackStep } from '../../utils/analytics';
import { hasBagCookie } from '../../utils/guestCookies';
import { logOut } from './userSlice';
import { clearWishlist } from './wishlistSlice';

// The server owns the cart: every thunk stores the cart it returns, including
// prices and totals, so the browser never computes money itself.
const initialState = {
  items: [],
  totalQuantity: 0,
  summary: { subtotal: 0, discount: 0, tax: 0, shipping: 0, total: 0 },
  discountCode: null,
  discountPercent: null, // what the code takes off select items
  discountProblem: null, // or why it can't be used
  deliveryOptions: [],
  deliveryMethod: 'standard',
  shipToCountries: [],
  freeShippingThreshold: null,
  issues: [],
  status: 'idle',
  error: null,
};

// Remembers on this device that there is a bag (or a discount code waiting for one)
// to load next time, so visitors without one make no request for it.
const SAVED_BAG_KEY = 'gis-bag';
export const hasSavedBag = () => {
  if (hasBagCookie()) return true;
  try {
    return localStorage.getItem(SAVED_BAG_KEY) === 'yes';
  } catch {
    return false;
  }
};
const rememberBag = (cart) => {
  try {
    if (cart.items?.length || cart.issues?.length || cart.discountCode) localStorage.setItem(SAVED_BAG_KEY, 'yes');
    else localStorage.removeItem(SAVED_BAG_KEY);
  } catch {
    // Private browsing can block storage: the bag then loads when it is opened.
  }
  return cart;
};

// One bag request at a time: an older answer can never replace a newer one, and
// a new visitor's first two items land in the same bag.
let lastRequest = Promise.resolve();
const inTurn = (call) => {
  const request = lastRequest.then(call);
  lastRequest = request.catch(() => {});
  return request;
};

const thunk = (type, call) =>
  createAsyncThunk(type, async (arg, { dispatch, getState, rejectWithValue }) => {
    const { isAuthenticated } = getState().user;
    try {
      const cart = rememberBag(await inTurn(() => call(arg)));
      if (isAuthenticated && cart.guest) {
        // Signed out somewhere else, such as another tab: this page follows, so
        // that checkout asks for an email address.
        dispatch(logOut());
        dispatch(clearWishlist());
      }
      return cart;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  });

export const viewCart = thunk('cart/viewCart', (delivery) => viewCartAPI(delivery));
export const addToCart = thunk('cart/addToCart', async ({ productId, quantity = 1, size = '' }) => {
  const cart = await addToCartAPI({ productId, quantity, size });
  const line = cart.items?.find((item) => item.productId === productId && item.size === size);
  if (line) trackStep('add_to_cart', [{ ...line, quantity }]);
  return cart;
});
export const updateCartItem = thunk('cart/updateCartItem', ({ productId, quantity, size }) =>
  updateCartItemAPI({ productId, quantity, size })
);
export const deleteCartItem = thunk('cart/deleteCartItem', (arg) => deleteCartItemAPI(typeof arg === 'string' ? { productId: arg } : arg));
export const clearCart = thunk('cart/clearCart', () => clearCartAPI());
// { code, delivery } and { delivery }: the delivery method being looked at.
export const addDiscount = thunk('cart/addDiscount', addDiscountAPI);
export const removeDiscount = thunk('cart/removeDiscount', removeDiscountAPI);

const applyCart = (state, cart) => {
  state.items = cart.items || [];
  state.totalQuantity = cart.totalQuantity || 0;
  state.summary = cart.summary || initialState.summary;
  state.discountCode = cart.discountCode || null;
  state.discountPercent = cart.discountPercent || null;
  state.discountProblem = cart.discountProblem || null;
  state.deliveryOptions = cart.deliveryOptions || [];
  state.deliveryMethod = cart.deliveryMethod || 'standard';
  state.shipToCountries = cart.shipToCountries || [];
  state.freeShippingThreshold = cart.freeShippingThreshold ?? null;
  state.issues = cart.issues || [];
  state.status = 'succeeded';
  state.error = null;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    for (const t of [viewCart, addToCart, updateCartItem, deleteCartItem, clearCart, addDiscount, removeDiscount]) {
      builder
        .addCase(t.pending, (state) => {
          state.status = 'loading';
        })
        .addCase(t.fulfilled, (state, action) => applyCart(state, action.payload))
        .addCase(t.rejected, (state, action) => {
          state.status = 'failed';
          state.error = action.payload;
        });
    }
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
