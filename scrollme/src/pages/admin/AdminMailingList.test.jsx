import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import AdminMailingList from './AdminMailingList';
import { useShopDetails } from '../../context/ShopDetails';
import { getOfferAPI, listAdminProductsAPI, listSubscribersAPI, saveOfferAPI } from '../../services/admin/adminService';
import { downloadCsv } from '../../utils/csv';
import { renderWithProviders } from '../../test/renderWithProviders';

jest.mock('../../context/ShopDetails');
jest.mock('../../services/admin/adminService');
jest.mock('../../utils/csv');

const kayano = { _id: 'p1', name: 'ASICS Kayano', price: 95, inStock: true };
const ride = { _id: 'p2', name: 'Saucony Ride', price: 100, inStock: false };
const offer = { on: true, percent: 10, maxOff: null, days: 30, productIds: ['p1', 'p2'] };
const used = { orders: 1, off: 9.5 };
const reload = jest.fn();
const open = async () => {
  renderWithProviders(<AdminMailingList />);
  await screen.findByRole('heading', { name: 'Mailing list' });
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => act(async () => fireEvent.click(screen.getByRole('button', { name })));

beforeEach(() => {
  useShopDetails.mockReturnValue({ reload });
  getOfferAPI.mockResolvedValue({ offer, products: [kayano, ride], used });
  listSubscribersAPI.mockResolvedValue({ total: 2, totalPages: 1, subscribers: [] });
  saveOfferAPI.mockImplementation(async (o) => ({ offer: o, products: [kayano], used }));
});

it('shows the offer and what its codes have done', async () => {
  await open();
  expect(screen.getByLabelText('The offer is on')).toBeChecked();
  expect(screen.getByLabelText(/Percent off/)).toHaveValue(10);
  expect(screen.getByRole('heading', { name: 'Items in the offer (2)' })).toBeInTheDocument();
  expect(screen.getByText('£95.00, or £85.50 with a code')).toBeInTheDocument();
  expect(screen.getByText(/Can't be bought online at the moment/)).toBeInTheDocument(); // the Saucony
  expect(screen.getByText(/Codes used so far: 1 order, £9\.50 taken off/)).toBeInTheDocument();
});

it('saves the terms, and shows what each item would cost with a code', async () => {
  await open();
  type('Most it takes off (£)', '12');
  type(/Percent off/, '15');
  expect(screen.getByText('£95.00, or £83.00 with a code')).toBeInTheDocument();
  type('Most it takes off (£)', '');
  expect(screen.getByText('£95.00, or £80.75 with a code')).toBeInTheDocument();
  await press('Save offer');
  expect(saveOfferAPI).toHaveBeenCalledWith({ ...offer, percent: 15 });
  expect(reload).toHaveBeenCalledWith({ latest: true });
});

it('changes which items the offer is on', async () => {
  const hoodie = { _id: 'p3', name: 'Hoodie', price: 60, stock: 4 };
  const notForSale = [
    { ...hoodie, _id: 'p4', name: 'Sold out hoodie', stock: 0 },
    { ...hoodie, _id: 'p5', name: 'Contact only hoodie', priceOnRequest: true },
  ];
  listAdminProductsAPI.mockResolvedValue({ products: [{ ...kayano, stock: 9 }, hoodie, ...notForSale] });
  await open();
  await press('Remove Saucony Ride');
  const box = screen.getByLabelText('Add an item');
  fireEvent.change(box, { target: { value: 'hoodie' } });
  fireEvent.keyDown(box, { key: 'Enter' });
  await screen.findByRole('button', { name: 'Add Hoodie' });
  expect(listAdminProductsAPI).toHaveBeenCalledTimes(1);
  expect(listAdminProductsAPI).toHaveBeenCalledWith({ q: 'hoodie', limit: 10, active: 'true' });
  expect(screen.getAllByRole('button', { name: /^Add / })).toHaveLength(1);
  await press('Add Hoodie');
  expect(screen.getByText('£60.00, or £54.00 with a code')).toBeInTheDocument();
  expect(screen.getByText('Nothing else found that can be bought online.')).toBeInTheDocument();
  expect(saveOfferAPI).not.toHaveBeenCalled();
  await press('Save offer');
  expect(saveOfferAPI).toHaveBeenCalledWith({ ...offer, productIds: ['p1', 'p3'] });
});

it('needs at least one item, and says when the search fails', async () => {
  listAdminProductsAPI.mockRejectedValue({ response: { data: { message: 'Something went wrong.' } } });
  await open();
  await press('Remove Saucony Ride');
  await press('Remove ASICS Kayano');
  expect(screen.getByText('Add at least one item to save the offer.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save offer' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Add an item'), { target: { value: 'asics' } });
  await waitFor(() => expect(screen.getByText('Something went wrong.')).toBeInTheDocument());
});

it('switches the offer off', async () => {
  await open();
  fireEvent.click(screen.getByLabelText('The offer is on'));
  expect(screen.getByLabelText('The offer is off')).not.toBeChecked();
  await press('Save offer');
  expect(saveOfferAPI).toHaveBeenCalledWith({ ...offer, on: false });
});

it('downloads the whole list, a page at a time', async () => {
  await open();
  const person = (n) => ({ email: `fan${n}@example.com`, createdAt: '2027-01-05T10:00:00Z' });
  listSubscribersAPI.mockImplementation(async ({ page }) => ({ total: 2, totalPages: 2, subscribers: [person(page)] }));
  await press('Download the list');
  expect(downloadCsv.mock.calls[0][0]).toMatch(/^mailing-list-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(downloadCsv.mock.calls[0][1]).toEqual([
    ['Email', 'Joined'],
    ['fan1@example.com', '05/01/2027'],
    ['fan2@example.com', '05/01/2027'],
  ]);
});
