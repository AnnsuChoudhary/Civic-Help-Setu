// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Workspace from './Workspace';
import { emptyOfficial } from './model';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
function readyFetch() {
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ rows: [], next: null }) });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}
it('provides an accessible private draft journey and sends only after consent', async () => {
  const fetch = readyFetch();
  render(<Workspace />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Contractor safety');
  fireEvent.click(screen.getByRole('button', { name: 'Prepare observation' }));
  fireEvent.click(screen.getByLabelText(/Keep a draft/));
  change('State or territory', 'Delhi');
  change('District', 'Test District');
  fireEvent.click(screen.getByText('Next step'));
  change('Observed date', '2025-01-01');
  fireEvent.click(screen.getByText('Next step'));
  expect(screen.getByText('Submit for site review').disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I agree this observation/));
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: 'a'.repeat(64), duplicate: false }) });
  fireEvent.click(screen.getByText('Submit for site review'));
  expect(await screen.findByText(/Observation received for site review/)).toBeTruthy();
  const post = fetch.mock.calls.find(([, options]) => options.method === 'POST');
  expect(JSON.parse(post[1].body).observation).toEqual({
    state: 'Delhi', district: 'Test District', municipality: '', category: 'site-access',
    observedOn: '2025-01-01', consent: true,
  });
  expect(sessionStorage.getItem('civic-contractor-safety-observation-v1')).toBeNull();
  expect(screen.queryByText('Publish source record')).toBeNull();
});
it('recovers a validated session draft and rejects malformed recovery', () => {
  readyFetch();
  sessionStorage.setItem('civic-contractor-safety-observation-v1', JSON.stringify({
    state: 'Delhi', district: 'Test District', municipality: '', category: 'traffic', observedOn: '', consent: false,
  }));
  render(<Workspace />);
  fireEvent.click(screen.getByText('Prepare observation'));
  fireEvent.click(screen.getByText('Restore draft'));
  expect(screen.getByLabelText('District').value).toBe('Test District');
  fireEvent.click(screen.getByText('Clear draft'));
  sessionStorage.setItem('civic-contractor-safety-observation-v1', '{"name":"test"}');
  fireEvent.click(screen.getByText('Restore draft'));
  expect(screen.getByText(/No valid session draft/)).toBeTruthy();
});
it('offers retry when the public register cannot be reached', async () => {
  const fetch = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValue({ ok: true, json: async () => ({ rows: [], next: null }) });
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  expect(await screen.findByText(/authority records unavailable/)).toBeTruthy();
  fireEvent.click(screen.getByText('Refresh authority records'));
  await waitFor(() => expect(screen.getByText(/authority records loaded/)).toBeTruthy());
});
it('shows sourced records separately and flags a source without publishing a finding', async () => {
  // Synthetic record returned by the test adapter only.
  const row = { ...emptyOfficial(), state: 'Delhi', district: 'Test District',
    documentRef: 'TEST-D1', contractRef: 'TEST-C1', contractorRef: 'TEST-V1', incidentRef: 'TEST-I1',
    sourceUrl: 'https://cpwd.gov.in/Publication/TEST.pdf', published: '2026-07-20',
    id: 'a'.repeat(64), seriesId: 'b'.repeat(64), checked: '2026-07-29',
    verifiedAt: '2026-07-29T12:00:00.000Z', superseded: false };
  delete row.confirmed;
  const fetch = vi.fn(async (url, options) => ({
    ok: true,
    json: async () => options.method === 'POST' ? { id: 'c'.repeat(64), status: 'pending' } :
      { rows: url.includes('view=records') ? [row] : [], next: null },
  }));
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  expect(await screen.findByText(/Published incident · TEST-D1/)).toBeTruthy();
  change('State', 'Odisha');
  expect(screen.getByText(/No matching records are loaded/)).toBeTruthy();
  fireEvent.click(screen.getByText('Reset filters'));
  fireEvent.click(screen.getByText('Send source flag'));
  expect(await screen.findByText('Source flag sent to site reviewers.')).toBeTruthy();
  const post = fetch.mock.calls.find(([, options]) => options.method === 'POST');
  expect(JSON.parse(post[1].body)).toEqual({ action: 'flag-record', id: row.id, reason: 'changed' });
});
