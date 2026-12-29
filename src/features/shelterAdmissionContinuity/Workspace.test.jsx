// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { CHECKED } from './catalog';
import { directory } from './model';
import Workspace from './Workspace';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const reviews = directory.records.map(r => ({ id: r.id, version: r.version, revision: 0,
  publication: 'listed', checked: r.source.checked, pending: [] }));
const reply = data => ({ ok: true, json: async () => data });
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('filters locally, prepares a private draft and requires review before export', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(CHECKED + 'T12:00:00Z'));
  const fetch = vi.fn().mockResolvedValue(reply({ reviews }));
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  await screen.findByText('Shelter for Urban Homeless', { selector: 'h3' });
  change('State or UT', 'Delhi');
  change('District', 'New Delhi');
  change('Search public guidance', 'Delhi urban homeless');
  const card = screen.getByRole('heading', { name: 'Delhi urban homeless shelters' }).closest('article');
  fireEvent.click(within(card).getByRole('button', { name: 'Prepare enquiry' }));
  expect(document.activeElement.id).toBe('sac-plan');
  change('Missing document category', 'address');
  change('Milestone date', CHECKED);
  fireEvent.click(screen.getByRole('button', { name: 'Record milestone' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save session draft' }));
  expect(screen.getByText(/Draft saved/)).toBeTruthy();
  const saved = sessionStorage.getItem('shelter-admission-private-v1:guest');
  expect(saved).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
  expect(screen.getByText(/Draft recovered/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I reviewed this summary/));
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Clear private draft' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear' }));
  expect(sessionStorage.length).toBe(0);
  fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
  expect(screen.getByText(/No valid session draft/)).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('recovers from unavailable reviews and handles empty results', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue(reply({ reviews })));
  render(<Workspace />);
  await screen.findByText(/Source review service unavailable/);
  fireEvent.click(screen.getByRole('button', { name: 'Refresh source reviews' }));
  await screen.findByText('Shelter for Urban Homeless', { selector: 'h3' });
  change('Search public guidance', 'no matching source');
  expect(screen.getByText(/No matching records/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
  expect(screen.getByRole('button', { name: 'Next' }).disabled).toBe(false);
});
