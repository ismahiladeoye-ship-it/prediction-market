import { act, fireEvent, screen } from '@testing-library/react';
import AdminMailingList from './AdminMailingList';
import { useShopDetails } from '../../context/ShopDetails';
import { getOfferAPI, listSubscribersAPI, saveOfferAPI } from '../../services/admin/adminService';
import { downloadCsv } from '../../utils/csv';
import { renderWithProviders } from '../../test/renderWithProviders';

jest.mock('../../context/ShopDetails');
jest.mock('../../services/admin/adminService');
jest.mock('../../utils/csv');

const offer = { on: true, percent: 10, maxOff: 10, days: 30 };
const reload = jest.fn();
const open = async () => {
  renderWithProviders(<AdminMailingList />);
  await screen.findByRole('heading', { name: 'Mailing list' });
};
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => act(async () => fireEvent.click(screen.getByRole('button', { name })));

beforeEach(() => {
  useShopDetails.mockReturnValue({ reload });
  getOfferAPI.mockResolvedValue({ offer, used: { orders: 1, off: 7.5 } });
  listSubscribersAPI.mockResolvedValue({ total: 2, totalPages: 1, subscribers: [] });
  saveOfferAPI.mockImplementation(async (o) => ({ offer: o, used: { orders: 1, off: 7.5 } }));
});

it('shows the offer and what its codes have done', async () => {
  await open();
  expect(screen.getByLabelText('The offer is on')).toBeChecked();
  expect(screen.getByLabelText(/Percent off/)).toHaveValue(10);
  expect(screen.getByText(/A £400\.00 order would have/)).toHaveTextContent('£10.00 taken off');
  expect(screen.getByText(/Codes used so far: 1 order, £7\.50 taken off/)).toBeInTheDocument();
});

it('saves no limit as no limit, and shows what that would cost', async () => {
  await open();
  type('Most it takes off (£)', '');
  type(/Percent off/, '15');
  expect(screen.getByText(/A £400\.00 order would have/)).toHaveTextContent('£60.00 taken off');
  await press('Save offer');
  expect(saveOfferAPI).toHaveBeenCalledWith({ on: true, percent: 15, maxOff: null, days: 30 });
  expect(reload).toHaveBeenCalledWith({ latest: true });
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
