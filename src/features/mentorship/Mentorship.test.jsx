// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/react';
import Mentorship from './Mentorship';
vi.mock('../../context/AuthContext', () => ({
  useOptionalAuth: () => ({
    user: { id: 'test' },
    getSessionToken: async () => 'fixture',
  }),
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('retries and requires recipient confirmation before sending structured evidence', async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValue({ ok: true, json: async () => ({ listing: [] }) });
  vi.stubGlobal('fetch', fetch);
  render(<Mentorship />);
  await screen.findByText(/Could not reach/);
  fireEvent.click(screen.getByText('Refresh recognition'));
  fireEvent.change(await screen.findByLabelText('Resource number'), {
    target: { value: '42' },
  });
  fireEvent.change(screen.getByLabelText(/Mentor codes/), {
    target: { value: 'sample' },
  });
  fireEvent.click(screen.getByText('Confirm useful support'));
  expect(fetch).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByText('Confirm useful support'));
  await screen.findByText(/Sent for independent review/);
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({
    action: 'confirm',
    kind: 'review',
    channel: 'pull',
    number: 42,
    helpers: ['sample'],
    useful: true,
  });
});
