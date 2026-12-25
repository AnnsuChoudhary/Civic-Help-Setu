import { it, expect } from 'vitest';
import { records, indexRecords, search, status, citation } from './catalog';
const rows = indexRecords(records);
const sample = rows[0];
it('imports idempotently and rejects conflicting versions', () => {
  expect(indexRecords([...rows, ...rows])).toEqual(rows);
  expect(() => indexRecords([...rows, { ...sample, title: 'Other' }])).toThrow(/Conflicting/);
});
it.each([
  { id: '' },
  { url: 'http://egazette.bihar.gov.in' },
  { url: 'https://example.com' },
  { checked: '2026-02-29' },
  { authority: undefined },
  { published: '2027-01-01' },
  { area: 'XX' },
  { topic: 'Fake' },
  { days: -5 },
  { version: 2 },
  { next: 'missing' },
  { next: 'in-register' },
])('rejects malformed metadata %o', (change) => {
  expect(() => indexRecords([{ ...sample, ...change }])).toThrow();
});
it('separates state-specific resources while retaining central ones in order', () => {
  expect(search(rows, 'BR', 'Registration', '').map((r) => r.id)).toEqual([
    'br-law',
    'in-platform',
    'in-register',
  ]);
  expect(search(rows, 'TN', '', 'scooter').map((r) => r.id)).toEqual(['tn-board']);
  expect(search(rows, 'IN', '', 'scooter')).toEqual([]);
  expect(search(rows, 'TN', 'Contributions', 'who pays')[0].fact).toMatch(/aggregators/);
  expect(search(rows, 'IN', 'Grievance', 'in-ticket')[0].url).toBe('https://gms.eshram.gov.in/');
});
it('uses category-specific review intervals, retirement and warnings', () => {
  const help = rows.find((r) => r.id === 'in-help');
  expect(status(help, 'approved', '2027-01-06')).toBe('Source checked');
  expect(status(help, 'approved', '2027-01-07')).toContain('Stale');
  expect(status(help, 'retired', '2027-01-07')).toBe('Retired');
  expect(status(help, undefined, help.checked)).toContain('unverified');
  expect(status(help, 'approved', '2026-01-01')).toContain('Unverified');
  expect(citation(help, 'pending')).toContain('date unavailable');
});
it('keeps each source snapshot serializable for the Firestore audit log', () => {
  for (const row of rows) expect(Object.values(row)).not.toContain(undefined);
});
