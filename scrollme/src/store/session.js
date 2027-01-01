import { FLUSH } from 'redux-persist';
import { getMeAPI } from '../services/auth/authService';
import { UserSingOutAPI } from '../services/userAPI/userService';
import { logOut, setAuthChecked, setUser } from './slices/userSlice';
import { hasSavedBag, resetCart, viewCart } from './slices/cartSlice';
import { clearWishlist, restoreGuestWishlist, syncWishlistAfterLogin } from './slices/wishlistSlice';
import { savedItemIds } from '../utils/guestCookies';

// Loads everything that belongs to a signed-in account.
export const startSession = (user) => async (dispatch, getState) => {
  dispatch(setUser(user));
  // Saved on this device at once: a slow phone could otherwise open the next page
  // before it knows they are signed in, and ask them to sign in again.
  dispatch({ type: FLUSH, result: () => {} });
  const wishlist = new Set([...savedItemIds(), ...getState().wishlist.items.map((i) => i._id)]);
  await Promise.allSettled([dispatch(viewCart()), dispatch(syncWishlistAfterLogin([...wishlist]))]);
};

// Clears account data from this browser.
export const endSession = () => (dispatch) => {
  dispatch(logOut());
  dispatch(resetCart());
  dispatch(clearWishlist());
};

// The server says the session is over. A guest has none, so theirs is left alone.
export const sessionExpired = () => (dispatch, getState) => {
  if (getState().user.isAuthenticated) dispatch(endSession());
};

// Confirms the session with the server on page load. Guests are not checked
// (they have no session cookie), which also keeps their local wishlist intact;
// the bag and wishlist they left last time are loaded.
export const restoreSession = () => async (dispatch, getState) => {
  if (!getState().user.isAuthenticated) {
    dispatch(setAuthChecked(true));
    await Promise.allSettled([hasSavedBag() && dispatch(viewCart()), dispatch(restoreGuestWishlist())]);
    return;
  }
  try {
    const user = await getMeAPI();
    await dispatch(startSession(user));
  } catch (error) {
    if (error.response?.status === 401) dispatch(endSession());
    else dispatch(setAuthChecked(true)); // offline: keep what we know
  }
};

export const signOut = () => async (dispatch) => {
  try {
    await UserSingOutAPI();
  } finally {
    dispatch(endSession());
  }
};
