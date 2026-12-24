import { expect, it } from 'vitest';
import { addRecord, differences, previousVersion, seed, sourceBundle, validateRecord } from './trace';

it('validates public records and treats imported links as inferred', () => {
  const record = validateRecord({ ...seed[0], relationship: 'verified', privateAddress: 'discard' });
  expect(record.relationship).toBe('inferred');
  expect(record.privateAddress).toBeUndefined();
  expect(validateRecord({ ...seed[0], source: { ...seed[0].source, url: 'https://example.com' } })).toBeNull();
  expect(validateRecord({ ...seed[0], date: '2026-02-31' })).toBeNull();
  expect(() => addRecord(seed, seed[0])).toThrow('Duplicate');
});

it('compares versions by retrieval time even when event dates change', () => {
  const first = seed[0];
  const next = { ...first, id: 'second', date: '2024-06-01', amount: 80,
    source: { ...first.source, retrieved: '2026-12-25T00:00:00Z' } };
  expect(previousVersion([first, next], next)).toBe(first);
  expect(differences(first, next).map(d => d.field)).toEqual(['amount', 'date']);
  expect(differences(first, { ...next, series: 'other' })).toEqual([]);
  expect(sourceBundle([next], [{ recordId: 'other' }, { recordId: 'second' }]).reviews).toHaveLength(1);
});
