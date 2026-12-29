/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes.jsx';
import Workspace from './Workspace.jsx';
import { RECORDS } from './catalog.js';

const reviews = RECORDS.map(r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: r.source.checked, pending: [] }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-29T12:00:00Z'));
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ reviews }) })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });
const page = () => render(<MemoryRouter><Workspace /></MemoryRouter>);
describe('air action workspace', () => {
  it('opens through the existing Learn registry', async () => {
    render(<MemoryRouter initialEntries={['/learn/municipal-air-quality-action-plan']}><Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Municipal air quality action plan and ward review' })).toBeTruthy();
  });
  it('guides a private ward observation and follow-up', async () => {
    page();
    fireEvent.change(screen.getByLabelText('State and city'), { target: { value: 'mumbai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ward construction inspections' }));
    expect(await screen.findByText(/ward-level teams carrying out/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Ward'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('What did you observe?'), { target: { value: 'seen' } });
    fireEvent.change(screen.getByLabelText('Published ward evidence'), { target: { value: 'missing' } });
    fireEvent.click(screen.getByRole('button', { name: 'Record a private observation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Plan an official follow-up' }));
    expect(screen.getByText(/Complete the local review checklist/)).toBeTruthy();
    for (const label of ['Read the linked plan and its date.', 'Check whether the location and department match.', 'Compare any published ward update with your observation.']) fireEvent.click(screen.getByLabelText(label));
    fireEvent.click(screen.getByRole('button', { name: 'Plan an official follow-up' }));
    expect(screen.getByText(/Saved in this page session only/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(true);
  });
  it('shows source conflicts and failed lookups without inventing local ownership', async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ reviews: reviews.map(r => ({ ...r, pending: ['conflict'] })) }) });
    page();
    fireEvent.change(screen.getByLabelText('State and city'), { target: { value: 'delhi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Road dust and road repair planning' }));
    expect(await screen.findByText(/source concern is awaiting review/)).toBeTruthy();
    expect(screen.queryByText(/The 2025 plan describes/)).toBeNull();
    fetch.mockRejectedValueOnce(Error('offline'));
    cleanup(); page();
    expect(await screen.findByText('Review status unavailable or incomplete')).toBeTruthy();
  });
});
