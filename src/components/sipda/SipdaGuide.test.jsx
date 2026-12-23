// @vitest-environment jsdom
import { it, expect, afterEach, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { LanguageContext } from '../../context/LanguageContext';
import SipdaGuide from './SipdaGuide';
import * as catalog from './rules';

const now = Date.parse('2026-12-24T00:00Z');
beforeEach(() => vi.spyOn(Date, 'now').mockReturnValue(now));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('requires a recognised public jurisdiction for proposal steps', () => {
  for (const area of ['central', 'state', 'ut']) {
    const records = catalog.selectRules(area, 'agency');
    expect(records.some((r) => r.id === 'proposal')).toBe(true);
    expect(records.every((r) => catalog.statusOf(catalog.sources[r.source]) === 'active')).toBe(
      true,
    );
  }
  for (const [area, role] of [
    ['state', 'citizen'],
    ['unknown', 'agency'],
    ['central', 'other'],
  ]) {
    expect(catalog.selectRules(area, role).some((r) => r.id === 'approval')).toBe(false);
  }
  expect(catalog.selectRules('__proto__', 'agency')).toBeNull();
  expect(catalog.selectRules('ut', 'invalid')).toBeNull();
});

it('fails closed for expired, paused, unsafe, future and stale metadata', () => {
  const s = catalog.sources.cbfe;
  for (const status of ['expired', 'paused', 'unavailable', 'unverified'])
    expect(catalog.statusOf({ ...s, status })).toBe(status);
  expect(catalog.statusOf({ ...s, url: 'https://depwd.gov.in.example.org/' })).toBe('unavailable');
  expect(catalog.statusOf({ ...s, until: '2026-12-23' })).toBe('expired');
  expect(catalog.statusOf({ ...s, checked: '2026-12-25' })).toBe('unverified');
  expect(catalog.statusOf(s, Date.parse(s.checked) + 90 * 86400000)).toBe('unverified');
});

async function choose() {
  fireEvent.change(await screen.findByLabelText('Who manages the facility?'), {
    target: { value: 'ut' },
  });
  fireEvent.change(screen.getByLabelText('What do you need?'), { target: { value: 'agency' } });
}
it('shows the English fallback, citations, safe links and keyboard reset without persistence', async () => {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const url = location.href;
  render(
    <LanguageContext.Provider value={{ language: 'hi' }}>
      <SipdaGuide />
    </LanguageContext.Provider>,
  );
  expect(screen.getByText(/available in English/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button'));
  await choose();
  expect(screen.getByText(/Union territory administration/)).toBeTruthy();
  expect(screen.getByText(/How approval works/)).toBeTruthy();
  for (const item of screen.getAllByRole('article')) {
    expect(item.querySelector('a').href).toMatch(/^https:/);
    expect(item.textContent).toContain('Last verified 2026-12-23');
  }
  expect(document.querySelector('textarea,input')).toBeNull();
  expect(location.href).toBe(url);
  expect(write).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Clear selections'));
  expect(document.activeElement).toBe(screen.getAllByRole('combobox')[0]);
  expect(screen.queryByRole('article')).toBeNull();
});

it('handles loading failure, offline recovery and an empty catalogue', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(Error())
    .mockResolvedValueOnce({ ...catalog, selectRules: () => [] });
  render(<SipdaGuide load={load} />);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByText(/Loading the local/)).toBeTruthy();
  expect(await screen.findByRole('alert')).toBeTruthy();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  fireEvent(window, new Event('offline'));
  fireEvent.click(screen.getByText('Retry loading guide'));
  await choose();
  expect(screen.getByText(/Offline/)).toBeTruthy();
  expect(screen.getByText(/No verified guidance/)).toBeTruthy();
});

it('withholds stale content but retains the source for verification', async () => {
  vi.mocked(Date.now).mockReturnValue(Date.parse('2027-07-01'));
  render(<SipdaGuide />);
  fireEvent.click(screen.getByRole('button'));
  await choose();
  expect(screen.getAllByText(/Guidance withheld/).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Use Annexure B/)).toBeNull();
  expect(screen.getAllByRole('link')[0].href).toContain('gov.in');
});
