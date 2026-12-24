// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import DdrsDirectory from './DdrsDirectory';
import { LanguageContext } from '../../context/LanguageContext';
import * as catalog from './catalog';

const now = Date.parse('2026-12-24');
beforeEach(() => vi.spyOn(Date, 'now').mockReturnValue(now));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const all = { state: '', district: '', category: '' };
it('filters jurisdictions while retaining separate projects under the same NGO', () => {
  expect(
    catalog.filter({ ...all, state: 'Odisha', district: 'Subarnapur' }).map((p) => p.row),
  ).toEqual([293, 294]);
  expect(catalog.filter({ ...all, state: 'Odisha', district: 'Eluru' })).toBeNull();
  expect(catalog.filter({ ...all, category: 'toString' })).toBeNull();
  expect(catalog.filter({ ...all, state: 'Odisha', category: 'home' })).toEqual([]);
  expect(catalog.filter(all, null)).toBeNull();
});
it('requires traceable rows and makes no eligibility or active service inference', () => {
  expect(new Set(catalog.projects.map((p) => p.row)).size).toBe(catalog.projects.length);
  for (const p of catalog.projects) {
    expect(catalog.status(p.source)).toBe('active');
    expect(p.source.url).toMatch(/\.pdf#page=\d+$/);
    expect(p.current).toBe('unverified');
    expect(p.source.jurisdiction).toContain(p.state);
    expect(p).not.toHaveProperty('eligible');
  }
});
it('flags stale, future, paused, expired and unavailable sources', () => {
  const s = catalog.scheme;
  expect(catalog.status(s, Date.parse(s.checked) + 90 * 86400000)).toBe('unverified');
  expect(catalog.status({ ...s, checked: '2027-01-01' })).toBe('unverified');
  expect(catalog.status({ ...s, url: 'https://depwd.gov.in.example.com/' })).toBe('unavailable');
  for (const state of ['expired', 'paused', 'unavailable'])
    expect(catalog.status({ ...s, state })).toBe(state);
});
it('builds only fixed-field correction requests', () => {
  expect(catalog.correction(2, 'District')).toContain('row 2');
  expect(() => catalog.correction(2, 'private detail')).toThrow();
  expect(() => catalog.correction(0, 'District')).toThrow();
});
it('shows English fallback, referral guidance, empty results and keyboard focus recovery', async () => {
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const url = location.href;
  render(
    <LanguageContext.Provider value={{ language: 'ta' }}>
      <DdrsDirectory />
    </LanguageContext.Provider>,
  );
  fireEvent.click(screen.getByRole('button'));
  expect(await screen.findByText(/English fallback/)).toBeTruthy();
  const state = await screen.findByLabelText('Project state');
  const choose = (label, value) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  choose('Project state', 'Odisha');
  choose('Project district', 'Subarnapur');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(screen.getByText(/cannot determine personal eligibility/)).toBeTruthy();
  choose('Service category', 'home');
  expect(screen.getByText(/No matching records/)).toBeTruthy();
  fireEvent.click(screen.getByText('Clear filters'));
  expect(document.activeElement).toBe(state);
  const button = screen.getByLabelText('Prepare correction for register row 2');
  fireEvent.click(button);
  choose('Field to recheck', 'District');
  expect(screen.getByText(/District needs verification/)).toBeTruthy();
  fireEvent.click(screen.getByText('Discard request'));
  expect(document.activeElement).toBe(button);
  expect(location.href).toBe(url);
  expect(write).not.toHaveBeenCalled();
  expect(document.querySelector('input,textarea')).toBeNull();
});
it('recovers from a failed load and withholds stale grant details offline', async () => {
  const load = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce(catalog);
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  vi.mocked(Date.now).mockReturnValue(Date.parse('2028-01-01'));
  render(<DdrsDirectory load={load} />);
  fireEvent.click(screen.getByRole('button'));
  expect(screen.getByText(/Loading project/)).toBeTruthy();
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByText('Retry directory'));
  await screen.findByLabelText('Project state');
  expect(screen.getByText(/Offline/)).toBeTruthy();
  expect(screen.queryByText(/Grant instalment/)).toBeNull();
  expect(screen.getAllByText(/withheld/)).toHaveLength(12);
});
