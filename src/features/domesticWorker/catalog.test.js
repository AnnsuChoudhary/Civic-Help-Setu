import { describe, it, expect } from 'vitest';
import { records, indexRecords, search, status, validDate, citation } from './catalog';
const rows = indexRecords(records);
const sample = rows[0];
describe('worker support catalogue', () => {
  it('replays imports without duplicates and rejects conflicting copies', () => {
    expect(indexRecords([...rows, ...rows])).toEqual(rows);
    expect(() => indexRecords([...rows, { ...sample, title: 'changed' }])).toThrow(/Conflicting/);
  });
  it.each([
    { id: '' },
    { url: 'http://labour.delhi.gov.in' },
    { url: 'https://example.org' },
    { checked: '2026-02-29' },
    { authority: null },
    { topic: 'Other' },
    { published: '2027-02-01' },
    { area: 'XX' },
    { days: -1 },
    { version: 2 },
  ])('rejects invalid fields %o', (delta) =>
    expect(() => indexRecords([{ ...sample, ...delta }])).toThrow(),
  );
  it('routes by work location and matches across words', () => {
    expect(search(rows, 'DL', 'Wages', 'unpaid delhi').map((r) => r.id)).toEqual(['dl-wages']);
    expect(search(rows, 'MH', 'Wages', 'Mumbai')).toHaveLength(1);
    expect(search(rows, 'IN', 'Wages', '')).toEqual([]);
    expect(search(rows, 'DL', '', 'in-legal')[0].authority).toContain('NALSA');
  });
  it('expires at the boundary and fails closed', () => {
    expect(status(sample, 'approved', '2027-01-22')).toBe('Source checked');
    expect(status(sample, 'approved', '2027-01-23')).toContain('Stale');
    expect(status(sample, undefined, sample.checked)).toContain('unverified');
    expect(status(sample, 'approved', '2026-01-01')).toContain('Unverified');
    expect(validDate('2025-04-31')).toBe(false);
    expect(citation(sample, 'pending')).toContain(sample.url);
  });
});
it('matches familiar wage phrases only within the chosen area', () => {
  expect(search(rows, 'MH', '', 'I have not been paid').map((r) => r.id)).toEqual(['mh-wages']);
  expect(search(rows, 'IN', '', 'sign up').map((r) => r.id)).toEqual(['in-eshram']);
});
