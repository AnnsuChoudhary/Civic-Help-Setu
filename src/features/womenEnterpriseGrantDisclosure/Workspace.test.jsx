// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LearnRoutes from '../../learn/LearnRoutes';
import Workspace from './Workspace';
import { directory } from './engine';
import { CHECKED } from './catalog';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const reviews = directory.records.map(r => ({ id: r.id, version: r.version, revision: 0, publication: 'listed', checked: CHECKED, pending: [] }));
const response = data => ({ ok: true, json: async () => data });
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-29T12:00:00Z'));
  sessionStorage.clear();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ reviews })));
});
afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('opens through the existing Learn route registry', async () => {
  render(<MemoryRouter initialEntries={['/learn/women-enterprise-grant-disclosure']}>
    <Routes><Route path="/learn/*" element={<LearnRoutes />} /></Routes>
  </MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Women entrepreneurship grant disclosure guide' })).toBeTruthy();
});

it('supports jurisdiction filters, private preparation and recovery', async () => {
  render(<Workspace />);
  await screen.findByText(/Requirements listed by the source/);
  change('State or UT', 'Kerala');
  change('District', 'Ernakulam');
  change('Search', 'Women / Transgender');
  fireEvent.click(screen.getByRole('button', { name: 'Prepare checklist' }));
  change('Milestone date', CHECKED);
  fireEvent.click(screen.getByRole('button', { name: 'Record milestone' }));
  expect(screen.getByText(/Current personal stage/).textContent).toContain('externally');
  fireEvent.click(screen.getByRole('button', { name: 'Save session draft' }));
  expect(sessionStorage.length).toBe(1);
  fireEvent.click(screen.getByRole('button', { name: 'Clear private draft' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear' }));
  fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
  expect(screen.getByText(/No valid saved draft/)).toBeTruthy();
});
it('shows failure and empty states, and sends only the public source proposal', async () => {
  fetch.mockRejectedValueOnce(Error('offline'));
  render(<Workspace />);
  await screen.findByText(/Source reviews unavailable/);
  change('Search', 'no matching source');
  expect(screen.getByText(/No matching records/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
  change('Source authority', 'ksum');
  change('Public source URL', 'https://startupmission.kerala.gov.in/schemes/new-public-guide');
  fetch.mockResolvedValueOnce(response({ duplicate: false }));
  fireEvent.click(screen.getByRole('button', { name: 'Suggest source' }));
  await screen.findByText(/Source sent for site review/);
  expect(JSON.parse(fetch.mock.calls.at(-1)[1].body)).toEqual({
    action: 'propose', issuer: 'ksum', url: 'https://startupmission.kerala.gov.in/schemes/new-public-guide',
  });
});
