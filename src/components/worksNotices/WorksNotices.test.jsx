// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import WorksNotices from './WorksNotices';
import { citation, describe, ingest, notices, readEvidence, today, validNotice } from './catalog';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const first = notices[0];

it('validates mappings, dates and source provenance and suppresses disputed windows', () => {
  expect(ingest([...notices, first])).toHaveLength(3);
  for (const patch of [{ owner: 'mpcb' }, { issued: '2021-02-29' }, { end: '2020-01-01' },
    { url: 'https://user@dda.gov.in/' }, { schema: 2 }]) expect(validNotice({ ...first, ...patch })).toBe(false);
  const [conflict] = ingest([first, { ...first, end: '2021-09-01' }]);
  const status = describe(conflict, 'pending', Date.parse('2027-07-01'));
  expect(status).toMatch(/Conflicting.*pending.*Stale/);
  expect(citation(conflict, status)).toContain('disputed');
  expect(describe(notices[2], 'approved', Date.parse('2026-12-24'))).toMatch(/Issue date unknown.*window unknown/);
});

it('handles IST rollover, the inclusive closing date and review expiry', () => {
  const record = { ...first, checked: '2021-08-17T00:00:00Z' };
  expect(today(Date.parse('2021-08-22T18:30Z'))).toBe('2021-08-23');
  expect(describe(record, 'approved', Date.parse('2021-08-23T00:00Z'))).toContain('Closing date today');
  expect(describe(record, 'approved', Date.parse('2021-08-23T18:30Z'))).toContain('Historical');
});

it('imports text only and rejects disguised, oversized and unsafe evidence', async () => {
  const file = { name: 'x.txt', type: 'text/plain', size: 4, arrayBuffer: async () => new TextEncoder().encode('item') };
  expect(await readEvidence(file)).toBe('item');
  for (const patch of [{ size: 8193 }, { name: 'x.exe' }, { type: 'text/html' },
    { arrayBuffer: async () => new TextEncoder().encode('<script>') }, { arrayBuffer: async () => new Uint8Array([0]) }]) {
    await expect(readEvidence({ ...file, ...patch })).rejects.toThrow();
  }
});

it('filters and resets focus, locks output after edits and isolates drafts', async () => {
  const fetcher = vi.fn().mockRejectedValue(Error());
  vi.stubGlobal('fetch', fetcher);
  const { rerender } = render(<WorksNotices key="a" />);
  await screen.findByText(/Review service unavailable/);
  const search = screen.getByLabelText('Search works');
  fireEvent.change(search, { target: { value: 'Desai' } });
  fireEvent.change(screen.getByLabelText(/^Authority/), { target: { value: 'dda' } });
  expect(screen.getByText(/No matches/)).toBeTruthy();
  fireEvent.click(screen.getByText('Reset filters'));
  expect(document.activeElement).toBe(search);
  fireEvent.click(screen.getByText(/Prepare checklist for Delhi/));
  const copy = screen.getByText('Copy draft');
  expect(copy.disabled).toBe(true);
  fireEvent.click(screen.getByRole('checkbox'));
  expect(copy.disabled).toBe(false);
  fireEvent.change(screen.getByLabelText('Local impact'), { target: { value: 'private example' } });
  expect(copy.disabled).toBe(true);
  expect(screen.getByText(/private example/, { selector: '.works-preview' }).textContent).toContain(first.checked);
  expect(fetcher).toHaveBeenCalledOnce();
  rerender(<WorksNotices key="b" />);
  await screen.findByText(/Review service unavailable/);
  expect(screen.queryByText(/private example/)).toBeNull();
});
