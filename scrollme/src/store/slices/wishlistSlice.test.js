import { makeStore } from '../store';
import { toggleWishlist } from './wishlistSlice';
import { addWishlistAPI, saveGuestWishlistAPI } from '../../services/wishlist/wishlistService';

jest.mock('../../services/wishlist/wishlistService');

describe('wishlist for guests', () => {
  it('stays in this browser, with a cookie that says which products', async () => {
    const store = makeStore();
    const product = { _id: 'p1', name: 'Shirt', price: 10, imageUrl: 'x', category: 'shirts', sizes: ['M'] };
    await store.dispatch(toggleWishlist(product));
    expect(store.getState().wishlist.items).toEqual([expect.objectContaining({ _id: 'p1', name: 'Shirt', sizes: ['M'] })]);
    expect(saveGuestWishlistAPI).toHaveBeenLastCalledWith(['p1']);
    saveGuestWishlistAPI.mockRejectedValue(new Error('offline'));
    await store.dispatch(toggleWishlist(product));
    expect(store.getState().wishlist.items).toEqual([]);
    expect(saveGuestWishlistAPI).toHaveBeenLastCalledWith([]);
    expect(addWishlistAPI).not.toHaveBeenCalled();
  });
});
