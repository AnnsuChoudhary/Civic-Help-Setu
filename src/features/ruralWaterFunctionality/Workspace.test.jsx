/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes.jsx';
import Workspace from './Workspace.jsx';
import { CHECKED, RECORDS } from './catalog.js';
import { STORAGE_KEY } from './workflow.js';

const reviews = RECORDS.map(r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: CHECKED.slice(0, 10), pending: [] }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-29T12:00:00Z'));
  sessionStorage.clear(); vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ reviews }) })));
});
afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const page = () => render(<MemoryRouter><Workspace /></MemoryRouter>);
describe('rural water workspace', () => {
  it('opens through the Learn registry', async () => {
    render(<MemoryRouter initialEntries={['/learn/rural-water-functionality-repair']}><Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'District rural drinking water functionality and repair guide' })).toBeTruthy();
  });
  it('supports keyboard-labelled jurisdiction, preparation, save and recovery', async () => {
    page();
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Uttar Pradesh' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Fatehpur' } });
    fireEvent.change(screen.getByLabelText('Issue category'), { target: { value: 'leak' } });
    fireEvent.change(screen.getByLabelText('Activity date'), { target: { value: '2026-12-29' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preparation completed' }));
    expect(screen.getByText(/Complete the local preparation checklist/)).toBeTruthy();
    for (const label of ['Confirm the village and Panchayat with the local office.', 'Note the dates and type of problem without personal details.', 'Check the official repair or grievance channel.']) fireEvent.click(screen.getByLabelText(label));
    fireEvent.click(screen.getByRole('button', { name: 'Preparation completed' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save session draft' }));
    expect(sessionStorage.getItem(STORAGE_KEY)).toContain('prepared');
    cleanup(); page();
    fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
    expect(screen.getByText('Session draft recovered.')).toBeTruthy();
    expect(screen.getByLabelText('District').value).toBe('Fatehpur');
    fireEvent.click(screen.getByRole('button', { name: 'Clear worksheet and saved draft' }));
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(await screen.findByText(/matching references/)).toBeTruthy();
  });
  it('withholds conflicting guidance and excludes urban services', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ reviews: reviews.map(r => ({ ...r, pending: ['conflict'] })) }) });
    page();
    expect(await screen.findAllByText(/This record needs confirmation/)).toHaveLength(4);
    fireEvent.change(screen.getByLabelText('Service area'), { target: { value: 'urban' } });
    expect(screen.getByText('Urban municipal services are outside this rural guide.')).toBeTruthy();
  });
  it('sends only consented broad report fields and keeps the village label private', async () => {
    fetch.mockImplementation(async (url) => ({ ok: true, json: async () => url.endsWith('rural-water-observations')
      ? { id: 'synthetic-report', status: 'pending' } : { reviews } }));
    page();
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Uttar Pradesh' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Fatehpur' } });
    fireEvent.change(screen.getByLabelText('Issue category'), { target: { value: 'leak' } });
    fireEvent.change(screen.getByLabelText('Village or Panchayat label (optional, private)'), { target: { value: 'Example Village' } });
    fireEvent.change(screen.getByLabelText('Observation date'), { target: { value: '2026-12-29' } });
    fireEvent.change(screen.getByLabelText('Related source'), { target: { value: 'up-jjm-grievance' } });
    fireEvent.click(screen.getByLabelText('I agree to send these broad details for site review.'));
    fireEvent.click(screen.getByRole('button', { name: 'Send for site review' }));
    expect(await screen.findByText(/Received for site review/)).toBeTruthy();
    const [, options] = fetch.mock.calls.find(([url]) => url.endsWith('rural-water-observations'));
    expect(JSON.parse(options.body)).toEqual({ state: 'Uttar Pradesh', district: 'Fatehpur', issue: 'leak',
      observedOn: '2026-12-29', recordId: 'up-jjm-grievance', consent: true });
    expect(options.body).not.toContain('Example Village');
  });
  it('offers retry when review service fails', async () => {
    fetch.mockRejectedValueOnce(Error('offline'));
    page();
    expect(await screen.findByText('Review status unavailable or incomplete')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  });
});
