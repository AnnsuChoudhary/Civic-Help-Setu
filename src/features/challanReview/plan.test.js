import { it, expect } from 'vitest';
import { records, indexRecords, status, search } from './catalog';
import { blank, advice, validate } from './plan';
const row = records[0];
it('maps issuers, filters phrases and deduplicates', () => {
  const rows = indexRecords([...records, row]);
  expect(rows).toHaveLength(9);
  expect(search(rows, 'MH', 'Grievance', 'wrong plate')[0].destination).toBe(
    'https://echallan.parivahan.nic.in/grievance',
  );
  expect(search(rows, 'DL', '', 'traffic police').map((r) => r.id)).toEqual([
    'dl-court',
    'dl-grievance',
    'dl-payment',
  ]);
  expect(search(rows, 'unknown', '', '')).toHaveLength(0);
});
it('rejects bad sources and conflicting imports', () => {
  for (const patch of [
    { title: '' },
    { checked: '2025-02-29' },
    { area: 'XX' },
    { url: 'https://example.com' },
    { next: 'tn-payment' },
    { fact: 'Conflicting' },
  ])
    expect(() => indexRecords([...records, { ...row, ...patch }])).toThrow();
  expect(status(row, 'approved', '2027-02-01')).toContain('Stale');
  expect(status(row, 'pending', row.checked)).toContain('Disputed');
  expect(status(row, null, row.checked)).toContain('unverified');
});
it('checks draft shape, dates, inconsistencies and routes', () => {
  const d = {
    ...blank,
    area: 'MH',
    payment: 'Pending',
    incident: '2025-04-02',
    notice: '2025-04-01',
    court: 'Listed on Virtual Courts',
  };
  expect(validate(JSON.parse(JSON.stringify(d)))).toBe('');
  for (const change of [
    { version: 2 },
    { area: 'XX' },
    { incident: '2025-02-30' },
    { items: ['unknown'] },
    { note: 'OTP 123456' },
  ])
    expect(validate({ ...d, ...change })).toBeTruthy();
  expect(advice(d).join(' ')).toMatch(/conflict.*transaction.*contest/);
  expect(advice({ ...d, court: 'Other court named' }).join(' ')).toContain('registry');
});
