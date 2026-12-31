import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import AdminMessages from './AdminMessages';
import { renderWithProviders } from '../../test/renderWithProviders';
import { listMessagesAPI, replyToMessageAPI } from '../../services/admin/adminService';

jest.mock('../../services/admin/adminService');

const message = {
  id: 'm1',
  kind: 'price',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  item: 'Dior B30 Trainers, size 8',
  message: 'Hi, how much are these?',
  replies: [],
  status: 'new',
  createdAt: '2026-12-30T18:00:00.000Z',
};
const list = (messages, counts = { new: 1, replied: 0, closed: 0 }) => ({ messages, counts, totalPages: 1, page: 1 });
const card = () => screen.findByRole('article', { name: 'Message from Ada Lovelace' });

describe('answering a customer from Admin → Messages', () => {
  it('sends the answer from the shop, not from the admin’s own email app', async () => {
    listMessagesAPI.mockResolvedValueOnce(list([message])).mockResolvedValue(list([], { new: 0, replied: 1, closed: 0 }));
    replyToMessageAPI.mockResolvedValue({ message: 'Answer sent' });
    renderWithProviders(<AdminMessages />);

    const view = within(await card());
    expect(view.queryByRole('link')).not.toBeInTheDocument();
    fireEvent.click(view.getByRole('button', { name: 'Answer' }));
    expect(view.getByRole('button', { name: 'Send answer' })).toBeDisabled();
    fireEvent.change(view.getByLabelText('Your answer'), { target: { value: 'They are £400.' } });
    fireEvent.click(view.getByRole('button', { name: 'Send answer' }));

    await waitFor(() => expect(replyToMessageAPI).toHaveBeenCalledWith('m1', 'They are £400.'));
    expect(await screen.findByText('No new messages.')).toBeInTheDocument();
    expect(screen.getAllByText('Answer sent to Ada Lovelace').length).toBeGreaterThan(0);
  });

  it('keeps what was typed when the email does not send', async () => {
    listMessagesAPI.mockResolvedValue(list([message]));
    replyToMessageAPI.mockRejectedValue({ response: { data: { message: "The email didn't send." } } });
    renderWithProviders(<AdminMessages />);

    const view = within(await card());
    fireEvent.click(view.getByRole('button', { name: 'Answer' }));
    fireEvent.change(view.getByLabelText('Your answer'), { target: { value: 'They are £400.' } });
    fireEvent.click(view.getByRole('button', { name: 'Send answer' }));

    expect(await view.findByRole('alert')).toHaveTextContent("The email didn't send.");
    expect(view.getByLabelText('Your answer')).toHaveValue('They are £400.');
    expect(view.getByRole('button', { name: 'Send answer' })).toBeEnabled();
  });

  it('opens the message from the alert email ready to answer, and shows earlier answers', async () => {
    listMessagesAPI.mockResolvedValue(list([{ ...message, replies: [{ text: 'Which size?', sentAt: '2026-12-30T19:00:00.000Z' }] }]));
    renderWithProviders(<AdminMessages />, { route: '/admin/messages?message=m1' });

    const view = within(await card());
    expect(listMessagesAPI).toHaveBeenCalledWith({ id: 'm1' });
    expect(view.getByLabelText('Your answer')).toBeInTheDocument();
    expect(view.getByText('Which size?')).toBeInTheDocument();
  });
});
