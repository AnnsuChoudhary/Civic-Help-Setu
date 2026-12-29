/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes.jsx';
import Workspace from './Workspace.jsx';
import { RECORDS } from './catalog.js';

const reviews = RECORDS.map(r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: r.source.checked, pending: [] }));
beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ reviews }) }))));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const page = () => render(<MemoryRouter><Workspace /></MemoryRouter>);

describe('state forest rights workspace', () => {
  it('opens through the Learn route registry', async () => {
    render(<MemoryRouter initialEntries={['/learn/state-forest-rights-claim-journey']}><Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'State forest rights claim and appeal navigator' })).toBeTruthy();
  });

  it('guides a Maharashtra Scheduled Area decision without filing a claim', async () => {
    page();
    await screen.findByText('Review status loaded.');
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Maharashtra' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Nagpur' } });
    fireEvent.change(screen.getByLabelText('Written decision received'), { target: { value: 'dlc' } });
    expect(screen.getByText(/exception may apply/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Is this a Scheduled Area?'), { target: { value: 'yes' } });
    expect(screen.getByText('Divisional Level Committee · confirm applicability')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Evidence gap, if any'), { target: { value: 'evidence' } });
    fireEvent.click(screen.getByRole('button', { name: 'Evidence gap recorded by you' }));
    fireEvent.click(screen.getByRole('button', { name: 'DLC decision recorded by you' }));
    fireEvent.click(screen.getByRole('button', { name: 'Petition preparation planned locally' }));
    expect(screen.getByText(/Complete the local preparation checklist/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(true);
  });

  it('shows unavailable and conflicting source states without claiming an appeal route', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ reviews: reviews.map(r => ({ ...r, pending: ['conflict'] })) }) });
    page();
    await screen.findByText('Review status loaded.');
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Odisha' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Puri' } });
    fireEvent.change(screen.getByLabelText('Written decision received'), { target: { value: 'gram' } });
    expect(screen.getByText(/Source unavailable or disputed/)).toBeTruthy();
    expect(screen.queryByText('Sub-Divisional Level Committee')).toBeNull();
    expect(screen.queryByText(/Governor · Scheduled Area/)).toBeNull();
  });

  it('supports failed review lookups and retry', async () => {
    fetch.mockRejectedValueOnce(Error('offline'));
    page();
    await screen.findByText(/Review status unavailable/);
    fireEvent.click(screen.getByRole('button', { name: 'Retry review service' }));
    await screen.findByText('Review status loaded.');
  });
});
