// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CHECKED } from './catalog';
import { directory } from './model';
import Workspace from './Workspace';

vi.mock('../../context/AuthContext', () => ({ useOptionalAuth: () => null }));
const reviews = directory.records.map(r => ({ id: r.id, version: r.version, revision: 0,
  publication: 'listed', checked: r.source.checked, pending: [] }));
const reply = data => ({ ok: true, json: async () => data });
const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
afterEach(() => { cleanup(); sessionStorage.clear(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it('calculates private observations, recovers drafts and requires export consent', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(CHECKED + 'T12:00:00Z'));
  const fetch = vi.fn().mockImplementation(url => Promise.resolve(reply(
    url.includes('aggregate') ? { groups: [], limited: false } : { reviews })));
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  await screen.findByText(/No groups meet the publication threshold/);
  change('Operator', 'dtc');
  change('Equipment or assistance', 'ramp');
  change('Observation date', CHECKED);
  change('Start time (IST)', '09:00');
  change('End time (IST)', '09:30');
  change('Observed outcome', 'available');
  fireEvent.click(screen.getByRole('button', { name: 'Add observation window' }));
  expect(screen.getByText(/100% of known observed minutes/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save session draft' }));
  fireEvent.click(screen.getByRole('button', { name: 'Recover session draft' }));
  expect(screen.getByText('Draft recovered.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I reviewed this summary/));
  expect(screen.getByRole('button', { name: 'Download summary' }).disabled).toBe(false);
  expect(fetch.mock.calls.every(([, opts]) => !opts.body)).toBe(true);
});

it('supports jurisdiction search, reset and privacy-safe report consent', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(CHECKED + 'T12:00:00Z'));
  const fetch = vi.fn().mockImplementation((url, options) => Promise.resolve(reply(
    options.method === 'POST' ? { duplicate: false } : url.includes('aggregate') ? { groups: [], limited: false } : { reviews })));
  vi.stubGlobal('fetch', fetch);
  render(<Workspace />);
  await screen.findByText(/No groups meet the publication threshold/);
  change('State or UT', 'Maharashtra');
  change('Search sources', 'no such source');
  expect(screen.getByText(/No matching records/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
  change('Observation category', 'ramp');
  change('Observation outcome', 'unavailable');
  change('Observation day', '2026-07-29');
  expect(screen.getByRole('button', { name: 'Send for site review' }).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText(/I consent to send/));
  fireEvent.click(screen.getByRole('button', { name: 'Send for site review' }));
  await screen.findByText(/Sent for site review/);
  const [, options] = fetch.mock.calls.find(([, o]) => o.method === 'POST');
  expect(JSON.parse(options.body)).toEqual({ action: 'report', operator: 'dtc', category: 'ramp',
    outcome: 'unavailable', date: CHECKED, consent: true });
});
