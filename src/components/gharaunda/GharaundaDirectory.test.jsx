// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import GharaundaDirectory from './GharaundaDirectory';
import * as c from './catalog';

beforeEach(() =>
  vi.useFakeTimers({ toFake: ['Date'] }).setSystemTime(new Date('2026-12-24T00:00:00Z')),
);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('keeps all published standalone rows separate from current vacancies', () => {
  expect(c.centres.map((r) => r.row)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  for (const r of c.centres) {
    expect(c.states[r.state]).toBeTruthy();
    expect(c.status(r)).toBe('active');
    expect(r.registration).toBe('unverified');
    expect(r.vacancy).toBe('unverified');
  }
  expect(c.filter('MP', 'Betul').map((r) => r.row)).toEqual([6, 8]);
  expect(c.filter('DL', 'Betul')).toBeNull();
  expect(c.filter('UNKNOWN', '')).toBeNull();
  expect(c.filter('MH', '', null)).toBeNull();
  expect(c.filter('AS', '')).toEqual([]);
});
it('never infers eligibility from age alone', () => {
  expect(c.guidance('over')).toContain('only');
  expect(c.guidance('boundary')).toContain('Confirm');
  expect(c.guidance('under')).toContain('alternatives');
  expect(c.guidance('unknown')).toContain('No date of birth');
  expect(c.guidance('constructor')).toBeNull();
});
it('rejects missing, stale or invalid sources and respects paused or expired records', () => {
  expect(
    c.status({ ...c.scheme, officialSourceUrl: 'https://nationaltrust.nic.in.example.com/' }),
  ).toBe('unavailable');
  expect(c.status({ ...c.scheme, publicationDate: '2026-02-30' })).toBe('awaiting_verification');
  expect(c.status(c.scheme, new Date('2027-05-01'))).toBe('awaiting_verification');
  for (const status of ['paused', 'expired', 'unavailable'])
    expect(c.status({ ...c.scheme, status })).toBe(status);
});
it('allows only public record details and predefined report reasons', () => {
  expect(c.report(3, 'Outdated listing')).toContain('Annexure row 3');
  expect(() => c.report(3, 'sensitive free text')).toThrow();
  expect(() => c.report(-1, 'Incorrect location')).toThrow();
});
it('supports labelled selections, fallback, empty results and reset focus without persistence', async () => {
  const url = location.href;
  const write = vi.spyOn(Storage.prototype, 'setItem');
  render(<GharaundaDirectory language="hi" />);
  fireEvent.click(screen.getByRole('button'));
  const field = await screen.findByLabelText('Group-home state or Union territory');
  const set = (el, value) => fireEvent.change(el, { target: { value } });
  expect(screen.getByText(/English fallback/)).toBeTruthy();
  set(field, 'MP');
  set(screen.getByLabelText('Published locality'), 'Betul');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  set(screen.getByLabelText(/Age guidance/), 'boundary');
  expect(screen.getByText(/Confirm the boundary/)).toBeTruthy();
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  expect(screen.getByText(/1 of 6/)).toBeTruthy();
  fireEvent.click(screen.getByText('Report a listing issue · row 6'));
  set(screen.getAllByLabelText('What needs review?')[0], 'Physical access concern');
  expect(screen.getByText(/Annexure row 6/)).toBeTruthy();
  set(field, 'AS');
  expect(screen.getByText(/No matching entries/)).toBeTruthy();
  fireEvent.click(screen.getByText('Clear guide and filters'));
  expect(document.activeElement).toBe(field);
  expect(screen.getByText(/0 of 6/)).toBeTruthy();
  expect(location.href).toBe(url);
  expect(write).not.toHaveBeenCalled();
  expect(document.querySelector('textarea,input:not([type=checkbox])')).toBeNull();
  write.mockRestore();
});
it('handles failed imports, offline retry and stale guidance', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ ...c, scheme: { ...c.scheme, lastVerifiedDate: '2026-01-16' } });
  render(<GharaundaDirectory load={load} offline />);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByText(/Loading directory/)).toBeTruthy();
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByText('Retry directory'));
  await screen.findByLabelText('Published locality');
  expect(screen.getByText(/Offline/)).toBeTruthy();
  expect(screen.getByText(/scheme reference needs review/)).toBeTruthy();
  expect(screen.queryByText(/₹5,000/)).toBeNull();
});
