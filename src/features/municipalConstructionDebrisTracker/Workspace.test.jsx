// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CHECKED } from './catalog';
import { directory } from './engine';
import Workspace from './Workspace';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const reviews = directory.records.map(r => ({ id: r.id, version: r.version, revision: 0,
  publication: 'listed', checked: r.source.checked, pending: [] }));
const reply = data => ({ ok: true, json: async () => data });
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('finds local guidance, recovers a private draft and requires export consent', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(CHECKED + 'T12:00:00Z'));
  const fetch = vi.fn().mockResolvedValue(reply({ reviews }));
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  await screen.findByText('dated');
  change('State or UT', 'Maharashtra');
  change('Municipality', 'Mumbai');
  const card = screen.getByRole('heading', { name: 'Mumbai debris work-permission circular' }).closest('article');
  fireEvent.click(within(card).getByRole('button', { name: 'Prepare checklist' }));
  change('Pathway', 'pickup');
  change('Milestone date', CHECKED);
  fireEvent.click(screen.getByRole('button', { name: 'Record milestone' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save session draft' }));
  expect(screen.getByText(/Draft saved/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Clear private draft' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear' }));
  expect(sessionStorage.length).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
  expect(screen.getByText(/No valid saved draft/)).toBeTruthy();
  fireEvent.click(within(card).getByRole('button', { name: 'Prepare checklist' }));
  change('Pathway', 'permit');
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I reviewed this summary/));
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(false);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('shows recoverable source errors and empty search without treating reports as official', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(reply({ reviews })));
  render(<Workspace />);
  await screen.findByText(/Review service unavailable/);
  fireEvent.click(screen.getByRole('button', { name: 'Refresh reviews' }));
  await screen.findByText('dated');
  change('Search', 'no such record');
  expect(screen.getByText(/No matching records/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
  expect(screen.getByText(/Community observations are unverified/)).toBeTruthy();
});
