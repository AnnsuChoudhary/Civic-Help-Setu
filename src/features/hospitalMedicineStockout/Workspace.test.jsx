// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Workspace from './Workspace';
import { today } from './model';
import route from '../../learn/routes/hospital-medicine-stockout';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const row = {
  id: 'a'.repeat(64), version: 1, checked: today(), checkedAt: today() + 'T12:00:00Z',
  scope: { authority: 'rmscl', state: 'Rajasthan', district: 'Test District',
    municipality: 'Test Municipality', facility: 'TEST-FACILITY', medicine: 'paracetamol-500-tablet' },
  kind: 'stock', reference: 'TEST-REF', sourceTitle: 'Synthetic test fixture only',
  url: 'https://rmsc.health.rajasthan.gov.in/test-fixture', published: today(), effective: today(),
  expires: null, observed: today(), status: 'published', quantity: 100, related: null, batch: null, outcome: null,
};
const response = value => ({ ok: true, json: async () => value });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); sessionStorage.clear(); });

it('offers a discoverable route and supports private, reviewable planning from a sourced record', async () => {
  const api = vi.fn().mockImplementation((_url, options) => {
    const body = options.body && JSON.parse(options.body);
    if (body?.action === 'search') return Promise.resolve(response({ records: [row], next: null }));
    if (body?.action === 'flag') return Promise.resolve(response({ status: 'recorded' }));
    return Promise.resolve(response({ record: row, history: [row] }));
  });
  vi.stubGlobal('fetch', api);
  expect(route[0].path).toBe('hospital-medicine-stockout');
  render(<Workspace />);
  await screen.findByText(/TEST-FACILITY/);
  fireEvent.click(screen.getByRole('button', { name: 'Inspect history' }));
  await screen.findByRole('link', { name: /Synthetic test fixture only/ });
  fireEvent.click(screen.getByRole('button', { name: 'Send for review' }));
  await screen.findByText('Flag recorded for review.');
  fireEvent.click(screen.getByRole('button', { name: 'Planning worksheet' }));
  fireEvent.change(screen.getByLabelText('Average units used per day'), { target: { value: '10' } });
  fireEvent.click(screen.getByLabelText('Keep this draft in this browser session'));
  const before = api.mock.calls.length;
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText(/Estimated days remaining: 10.0/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText(/Reference record: TEST-REF/)).toBeTruthy();
  expect(api).toHaveBeenCalledTimes(before);
  fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
  expect(sessionStorage.length).toBe(0);
});

it('recovers from a failed search, validates figures and changes explanatory language', async () => {
  const api = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue(response({ records: [], next: null }));
  vi.stubGlobal('fetch', api);
  render(<Workspace />);
  await screen.findByText(/Register unavailable/);
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByText(/No matching published records/);
  const planner = screen.getByRole('region', { name: 'Planning worksheet' });
  fireEvent.click(within(planner).getByRole('button', { name: 'Continue' }));
  expect(within(planner).getByRole('alert').textContent).toMatch(/Invalid figures/);
  fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } });
  expect(screen.getByRole('heading', { name: 'अस्पताल की दवा उपलब्धता और खरीद' })).toBeTruthy();
});
