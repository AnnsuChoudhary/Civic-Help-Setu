/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes.jsx';
import Workspace from './Workspace.jsx';
import { RECORDS } from './catalog.js';

beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({
  reviews: RECORDS.map(r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: r.source.checked, pending: [] })),
}) }))));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('disability pension review workspace', () => {
  it('opens from the existing Learn route registry', async () => {
    render(<MemoryRouter initialEntries={['/learn/disability-pension-review-hearing']}>
      <Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes>
    </MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Disability pension review and hearing planner' })).toBeTruthy();
  });

  it('separates unsupported states and district references, then guides a private review', async () => {
    render(<Workspace />);
    await screen.findByText('Editorial status loaded.');
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Tamil Nadu' } });
    expect(screen.getByText(/No verified directory records for this state/)).toBeTruthy();
    expect(screen.queryByText('Disability pension beneficiary-list appeal')).toBeNull();
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Kerala' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Kollam' } });
    expect(screen.getByText(/2 matching references/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /official source, new tab/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Record Notice reviewed locally' }));
    expect(screen.getByText(/Enter the notice date/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Notice date on your notice'), { target: { value: '2020-01-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Record Notice reviewed locally' }));
    expect(screen.getByText('Preparation step recorded locally.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download preparation summary' }).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Tamil Nadu' } });
    expect(screen.getByText('Not started')).toBeTruthy();
  });

  it('keeps guidance usable with an explicit unavailable state after a failed lookup', async () => {
    fetch.mockRejectedValueOnce(Error('offline'));
    render(<Workspace />);
    await screen.findByText(/Review service unavailable/);
    fireEvent.click(screen.getByRole('button', { name: 'Retry review service' }));
    await screen.findByText('Editorial status loaded.');
  });

  it('withholds guidance when an editorial conflict is pending', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ reviews: RECORDS.map(r => ({ id: r.id, version: 1,
      revision: 1, publication: 'listed', checked: r.source.checked, pending: ['conflict'] })) }) });
    render(<Workspace />);
    await screen.findByText('Editorial status loaded.');
    fireEvent.change(screen.getByLabelText('State or UT'), { target: { value: 'Kerala' } });
    fireEvent.change(screen.getByLabelText('District'), { target: { value: 'Kollam' } });
    expect(screen.getAllByText(/Guidance withheld or overdue/)).toHaveLength(2);
    expect(screen.queryByText(/The department identifies the concerned district collector/)).toBeNull();
  });
});
