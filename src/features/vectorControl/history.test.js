import { it, expect } from 'vitest';
import { entry, followUp, recover, summary, validate } from './history';
import { records, indexRecords, search, status, citation } from './catalog';
const rows = indexRecords(records);
const sample = rows.find((r) => r.id === 'tn-report');
it('deduplicates identical imports and rejects conflicts', () => {
  expect(indexRecords([...rows, ...rows])).toEqual(rows);
  expect(() => indexRecords([...rows, { ...sample, title: 'Other' }])).toThrow(/Conflicting/);
});
it.each([
  { id: '' },
  { url: 'http://erp.chennaicorporation.gov.in' },
  { url: 'https://example.com' },
  { checked: '2026-02-29' },
  { authority: undefined },
  { published: '2027-01-01' },
  { area: 'XX' },
  { topic: 'Fake' },
  { days: -1 },
  { version: 2 },
  { next: 'missing' },
  { next: 'mh-status' },
])('rejects invalid sources %o', (change) => {
  expect(() => indexRecords(rows.map((r) => (r === sample ? { ...r, ...change } : r)))).toThrow();
});
it('routes combined searches only within the chosen city and preserves official links', () => {
  expect(search(rows, 'TN', 'Report', 'chennai standing water')).toEqual([sample]);
  expect(search(rows, 'MH', 'Source reduction', 'drain')[0].next).toBe('mh-report');
  expect(search(rows, 'MH', '', 'tn-status')).toEqual([]);
  expect(search(rows, 'XX', '', '')).toEqual([]);
  expect(sample.url).toContain('chennaicorporation.gov.in');
  expect(citation(sample, 'pending')).toContain('date unavailable');
});
it('expires guidance and flags unavailable reviews', () => {
  expect(status(sample, 'approved', '2027-01-22')).toBe('Source checked');
  expect(status(sample, 'approved', '2027-01-23')).toContain('Stale');
  expect(status(sample, 'pending', '2027-01-23')).toContain('disputed');
  expect(status(sample, 'retired', '2027-01-23')).toBe('Retired');
  expect(status(sample, undefined, sample.checked)).toContain('unverified');
});
const first = { ...entry(), date: '2025-01-01' };
const action = { ...first, kind: 'Closure reported', date: '2025-01-02' };
const later = { ...first, date: '2025-01-03' };
it('counts distinct observation days, not same-day entries or municipal replies', () => {
  expect(followUp([first, { ...first, category: 'Blocked drain' }, action]).days).toBe(1);
  expect(followUp([later, first]).advice).toContain('Repeat');
  expect(followUp([action, later, first]).advice).toContain('reinspection');
  expect(followUp([first, action]).advice).toContain('closure message');
  expect(followUp([first, later, { ...action, date: '2025-01-04' }]).advice).toContain(
    'closure message',
  );
  expect(followUp([first, { ...first, kind: 'No standing water observed' }]).advice).toContain(
    'differ',
  );
  expect(validate([later, first])).toEqual([first, later]);
});
it('rejects duplicate, future, malformed and identifying records', () => {
  expect(() => validate([first, first])).toThrow();
  for (const change of [
    { date: '2026-02-30' },
    { date: '2999-01-01' },
    { address: 'private' },
    { kind: 'verified' },
  ])
    expect(() => validate([{ ...first, ...change }])).toThrow();
});
it('restores only allowlisted fields and regenerates the current source context', () => {
  const d = { version: 1, area: 'MH', site: 'Site A', note: 'Review this site', entries: [first] };
  const restored = recover({ ...d, references: ['untrusted'] });
  expect(summary(restored, ['official'])).not.toContain('untrusted');
  for (const change of [
    { version: 2 },
    { site: 'unlisted' },
    { area: 'other' },
    { note: '1234567890' },
  ])
    expect(() => recover({ ...d, ...change })).toThrow();
});

it('keeps fogging requests distinct from reported action and repeat observations', () => {
  const request = { ...first, kind: 'Fogging requested' };
  expect(validate([request])).toEqual([request]);
  expect(followUp([request])).toMatchObject({ days: 0, topic: 'Follow-up' });
  expect(search(rows, 'TN', 'Report', 'fogging')).toEqual([sample]);
  expect(followUp([first, request, action, later]).advice).toContain('reinspection');
});

it('restores a checklist-only draft, rejects unknown checks and preserves the assessment', () => {
  const draft = { version: 2, area: 'MH', site: 'Site B', entries: [], note: 'Check the dates',
    checks: ['dates', 'response'], assessment: 'Disputed by resident' };
  const restored = recover(draft);
  expect(summary(restored, ['official'])).toContain('[x] Compare any reported municipal action');
  expect(summary(restored, ['official'])).toContain('Disputed by resident');
  for (const patch of [{ checks: ['unknown'] }, { checks: ['dates', 'dates'] }, { assessment: 'Confirmed finding' }]) {
    expect(() => recover({ ...draft, ...patch })).toThrow();
  }
  expect(recover({ ...draft, version: 1, entries: [first] })).toMatchObject({ checks: [], assessment: 'Unreviewed' });
});
