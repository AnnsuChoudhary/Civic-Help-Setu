import { it, expect } from 'vitest';
import { records, indexRecords, search, status, citation } from './catalog';
import { compare, startComparison, validComparison } from './compare';
const rows = indexRecords(records);
const sample = rows.find((row) => row.id === 'dl-register');
it('replays imports without duplication and rejects conflicts', () => {
  expect(indexRecords([...rows, ...rows])).toEqual(rows);
  expect(() => indexRecords([...rows, { ...sample, title: 'Other' }])).toThrow(/Conflicting/);
});
it.each([
  { id: '' },
  { url: 'http://bocw.delhi.gov.in' },
  { url: 'https://example.com' },
  { checked: '2026-02-29' },
  { authority: undefined },
  { published: '2027-01-01' },
  { area: 'XX' },
  { topic: 'Fake' },
  { days: -5 },
  { version: 2 },
  { next: 'missing' },
  { next: 'mh-office' },
])('rejects malformed metadata %o', (change) => {
  expect(() =>
    indexRecords(rows.map((row) => (row === sample ? { ...row, ...change } : row))),
  ).toThrow();
});
it('matches board, action and phrase with an official handoff', () => {
  expect(search(rows, 'MH', 'Renewal', 'work certificate')[0].next).toBe('mh-office');
  expect(search(rows, 'DL', 'Registration', 'labour card')).toEqual([sample]);
  expect(search(rows, 'DL', '', 'mh-register')).toEqual([]);
  expect(search(rows, 'MH', 'Fees', 'waiver')[0].published).toBe('2025-08-13');
  expect(search(rows, '', 'Benefits', 'education')).toHaveLength(2);
});
it('flags missing, stale, disputed and retired sources', () => {
  const help = rows.find((r) => r.id === 'dl-office');
  expect(status(help, 'approved', '2027-01-06')).toBe('Source checked');
  expect(status(help, 'approved', '2027-01-07')).toContain('Stale');
  expect(status(help, 'pending', '2027-01-07')).toContain('disputed');
  expect(status(help, 'retired', '2027-01-07')).toBe('Retired');
  expect(status(help, undefined, help.checked)).toContain('unverified');
  expect(citation(help, 'pending')).toContain('date unavailable');
});
it('rejects incompatible drafts and invalid chronologies', () => {
  const plan = startComparison(sample);
  expect(validComparison(sample, plan)).toBe(true);
  expect(validComparison(sample, { ...plan, submitted: '2026-01-03', reply: '2026-01-02' })).toBe(
    false,
  );
  expect(validComparison(sample, { ...plan, submitted: '2026-02-29' })).toBe(false);
  expect(
    validComparison(
      rows.find((r) => r.id === 'mh-register'),
      plan,
    ),
  ).toBe(false);
  expect(validComparison(sample, { ...plan, stage: 'Approved' })).toBe(false);
});
it.each([
  ['Sent with receipt', 'Marked missing', 'Records differ'],
  ['Not ready', 'Acknowledged', 'which version'],
  ['Ready', 'Requested', 'deadline'],
  ['Unsure', 'No update', 'Confirm whether'],
  ['Sent with receipt', 'No update', 'status channel'],
])('compares %s with %s', (mine, board, expected) =>
  expect(compare({ mine, board })).toContain(expected),
);
