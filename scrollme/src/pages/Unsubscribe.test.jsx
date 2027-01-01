import { act, fireEvent, screen } from '@testing-library/react';
import Unsubscribe from './Unsubscribe';
import { unsubscribeAPI } from '../services/newsletter/newsletterService';
import { listCategoriesAPI } from '../services/products/productService';
import { renderWithProviders } from '../test/renderWithProviders';

jest.mock('../services/newsletter/newsletterService');
jest.mock('../services/products/productService');

const press = () => act(async () => fireEvent.click(screen.getByRole('button', { name: 'UNSUBSCRIBE' })));

beforeEach(() => listCategoriesAPI.mockResolvedValue({}));

it('unsubscribes only when the button is pressed', async () => {
  unsubscribeAPI.mockResolvedValue({ message: "You've been unsubscribed. We won't send you any more marketing emails." });
  renderWithProviders(<Unsubscribe />, { route: '/unsubscribe?id=65a000000000000000000001&key=abc' });
  expect(unsubscribeAPI).not.toHaveBeenCalled();
  await press();
  expect(unsubscribeAPI).toHaveBeenCalledWith({ id: '65a000000000000000000001', key: 'abc' });
  expect(screen.getByText(/You've been unsubscribed/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'UNSUBSCRIBE' })).not.toBeInTheDocument();
});

it('offers another way off the list when the link is broken', async () => {
  unsubscribeAPI.mockRejectedValue({ response: { data: { message: "That link isn't complete. Please open it again from our email." } } });
  renderWithProviders(<Unsubscribe />, { route: '/unsubscribe' });
  await press();
  expect(screen.getByRole('alert')).toHaveTextContent("That link isn't complete.");
  expect(screen.getByRole('alert').querySelector('a')).toHaveAttribute('href', '/contact-us');
});
