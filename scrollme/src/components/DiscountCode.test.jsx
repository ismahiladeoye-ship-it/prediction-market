import { act, fireEvent, screen } from '@testing-library/react';
import DiscountCode from './DiscountCode';
import { renderWithProviders } from '../test/renderWithProviders';
import { addDiscountAPI, removeDiscountAPI, viewCartAPI } from '../services/cart/cartService';
import { viewCart } from '../store/slices/cartSlice';

jest.mock('../services/cart/cartService');

const bag = {
  items: [{ productId: 'p1', name: 'Trainers', size: '9', quantity: 1, price: 95, lineTotal: 95 }],
  totalQuantity: 1,
  summary: { subtotal: 95, discount: 0, tax: 0, shipping: 0, total: 95 },
  deliveryMethod: 'express',
  discountCode: null,
  discountPercent: null,
  discountProblem: null,
};
const withCode = { ...bag, summary: { ...bag.summary, discount: 9.5, total: 85.5 }, discountCode: 'GIS10-7K4M2Q', discountPercent: 10 };

const show = async (cart, props) => {
  viewCartAPI.mockResolvedValue(cart);
  const onChange = jest.fn();
  const order = jest.fn((e) => e.preventDefault());
  const view = renderWithProviders(
    <form onSubmit={order}>
      <DiscountCode id='code' onChange={onChange} {...props} />
      <button type='submit'>PLACE ORDER</button>
    </form>
  );
  await act(async () => view.store.dispatch(viewCart()));
  return { ...view, onChange, order };
};
const press = (name) => act(async () => fireEvent.click(screen.getByRole('button', { name })));

describe('discount code box', () => {
  it('takes a code without placing the order, for the delivery they picked', async () => {
    addDiscountAPI.mockResolvedValue(withCode);
    const { store, onChange, order } = await show(bag);
    await press('Have a discount code?');
    const box = screen.getByLabelText('Discount code');
    expect(box).toHaveFocus();
    fireEvent.change(box, { target: { value: 'gis10-7k4m2q' } });
    await act(async () => fireEvent.keyDown(box, { key: 'Enter' }));
    expect(addDiscountAPI.mock.calls[0][0]).toEqual({ code: 'gis10-7k4m2q', delivery: 'express' });
    expect(order).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText('GIS10-7K4M2Q')).toBeInTheDocument();
    expect(store.getState().cart.summary.total).toBe(85.5);
  });

  it('says what is wrong with a code, then lets them change it', async () => {
    addDiscountAPI.mockRejectedValue({ response: { data: { message: 'That code has expired.' } } });
    await show(bag);
    await press('Have a discount code?');
    await press('Apply');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your code');
    expect(addDiscountAPI).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Discount code'), { target: { value: 'OLD' } });
    await press('Apply');
    expect(screen.getByRole('alert')).toHaveTextContent('That code has expired.');
    fireEvent.change(screen.getByLabelText('Discount code'), { target: { value: 'OLD2' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the code on the bag and takes it off', async () => {
    removeDiscountAPI.mockResolvedValue(bag);
    await show(withCode);
    expect(screen.queryByRole('button', { name: 'Have a discount code?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('10% off select items.')).toBeInTheDocument();
    await press('Remove discount code');
    expect(removeDiscountAPI.mock.calls[0][0]).toEqual({ delivery: 'express' });
    expect(screen.getByRole('button', { name: 'Have a discount code?' })).toBeInTheDocument();
  });

  it('points to the items when none of them are in the bag', async () => {
    await show({ ...withCode, summary: bag.summary });
    expect(screen.getByText(/10% off select items\. None are in your bag yet\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See the items' })).toHaveAttribute('href', '/offer');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says why the code on the bag no longer works, or was refused at checkout', async () => {
    const { unmount } = await show({ ...bag, discountCode: 'GIS10-7K4M2Q', discountProblem: 'That code has expired.' });
    expect(screen.getByRole('alert')).toHaveTextContent('That code has expired.');
    unmount();
    await show(withCode, { refused: "You've already used one of our codes. Remove it to carry on." });
    expect(screen.getByRole('alert')).toHaveTextContent('already used');
    expect(screen.queryByText(/select items/)).not.toBeInTheDocument();
  });
});
