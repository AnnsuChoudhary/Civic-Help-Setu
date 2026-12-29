// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Workspace from './Workspace';
import { directory } from './engine';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const reviews = directory.records.map(r => ({ id: r.id, version: r.version, revision: 0,
  publication: 'listed', checked: r.source.checked, pending: [] }));
const response = data => ({ ok: true, json: async () => data });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); sessionStorage.clear(); });

it('filters sourced records and completes a private, recoverable follow-up', async () => {
  const fetch = vi.fn().mockResolvedValue(response({ reviews }));
  vi.stubGlobal('fetch', fetch);
  const view = render(<Workspace />);
  await screen.findAllByText(/Calculated in source/);
  fireEvent.change(screen.getByLabelText('State'), { target: { value: 'Kerala' } });
  fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Thrissur' } });
  expect(screen.getByRole('heading', { name: /Pazhayannur veterinary/ })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: /Topiwala/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Prepare follow-up' }));
  const panel = screen.getByRole('region', { name: 'Private follow-up' });
  fireEvent.click(within(panel).getByLabelText('Keep draft in this browser session'));
  fireEvent.click(within(panel).getByRole('button', { name: 'Continue' }));
  fireEvent.change(within(panel).getByLabelText('Focus'), { target: { value: 'maintenance' } });
  fireEvent.click(within(panel).getByLabelText('Look for inspection or service reports'));
  fireEvent.click(within(panel).getByRole('button', { name: 'Add event' }));
  fireEvent.click(within(panel).getByRole('button', { name: 'Continue' }));
  expect(within(panel).getByText(/User-entered event/)).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
  view.unmount();
  render(<Workspace />);
  expect(screen.getByRole('heading', { name: 'Step 3: Review summary' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
  expect(sessionStorage.length).toBe(0);
});

it('hides claims on review failure, retries and supports language selection', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(response({ reviews })));
  render(<Workspace />);
  await screen.findByText(/Source reviews unavailable/);
  expect(screen.queryByText(/Calculated in source/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findAllByText(/Calculated in source/);
  fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } });
  expect(screen.getByRole('heading', { name: 'जिला नवीकरणीय ऊर्जा जानकारी' })).toBeTruthy();
});

it('keeps conflicting source claims hidden and validates the draft', async () => {
  const flagged = reviews.map(r => ({ ...r, pending: ['conflict'] }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ reviews: flagged })));
  render(<Workspace />);
  await screen.findAllByText(/Source needs review/);
  expect(screen.queryByText(/Calculated in source/)).toBeNull();
  const panel = screen.getByRole('region', { name: 'Private follow-up' });
  fireEvent.click(within(panel).getByRole('button', { name: 'Continue' }));
  expect(within(panel).getByRole('alert').textContent).toMatch(/Choose a record/);
});
