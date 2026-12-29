import { describe, expect, it } from 'vitest';
import { compareVersions, estimate, filterRecords, officialUrl, sourceState, validDay,
  validLink, validateRecord } from './model.js';

// Synthetic test-only records. These do not describe any real facility or supply.
export const fixture = () => ({
  scope: { authority: 'rmscl', state: 'Rajasthan', district: 'Test District',
    municipality: 'Test Municipality', facility: 'TEST-FACILITY', medicine: 'paracetamol-500-tablet' },
  kind: 'stock', reference: 'TEST-REF', sourceTitle: 'Synthetic test fixture only',
  url: 'https://rmsc.health.rajasthan.gov.in/test-fixture', published: '2026-07-20',
  effective: '2026-07-20', expires: null, observed: '2026-07-19',
  status: 'published', quantity: 100, related: null, batch: 'TEST-BATCH', outcome: null,
});
const day = '2026-07-29';

describe('medicine register rules', () => {
  it('validates calendar dates, sources, scope, status and quantities', () => {
    expect(validDay('2024-02-29')).toBe(true);
    expect(validDay('2025-02-29')).toBe(false);
    expect(validateRecord(fixture(), day)).toBe(true);
    for (const patch of [
      { url: 'https://rmsc.health.rajasthan.gov.in.evil.test/a' },
      { url: 'https://rmsc.health.rajasthan.gov.in/a?patient=123' },
      { published: '2026-08-01' }, { observed: '2026-07-21' }, { quantity: -1 },
      { quantity: null }, { expires: '2026-07-01' }, { outcome: 'released' },
      { scope: { ...fixture().scope, state: 'Gujarat' } }, { extra: 'private' },
    ]) expect(validateRecord({ ...fixture(), ...patch }, day)).toBe(false);
    expect(officialUrl('https://user@rmsc.health.rajasthan.gov.in/a', 'rmscl')).toBe(false);
  });

  it('links only matching scopes, stages and batches', () => {
    const stock = fixture();
    const receipt = { ...stock, kind: 'receipt', observed: null };
    expect(validLink(stock, receipt)).toBe(true);
    expect(validLink(stock, { ...receipt, batch: 'OTHER' })).toBe(false);
    expect(validLink(stock, { ...receipt, scope: { ...receipt.scope, district: 'Other District' } })).toBe(false);
    expect(validLink(receipt, stock)).toBe(false);
  });

  it('separates stale observations, expired, withdrawn and conflicting sources', () => {
    const row = { ...fixture(), checked: day };
    expect(sourceState(row, day)).toBe('published');
    expect(sourceState(row, '2026-08-19')).toBe('stale');
    expect(sourceState({ ...row, expires: '2026-07-28' }, day)).toBe('expired');
    expect(sourceState({ ...row, status: 'withdrawn' }, day)).toBe('withdrawn');
    expect(sourceState({ ...row, checked: '2026-07-30' }, day)).toBe('conflicting');
    expect(sourceState({ ...row, effective: '2026-08-01' }, day)).toBe('future');
  });

  it('calculates only bounded, explicit planning scenarios', () => {
    expect(estimate(100, 10, '2026-07-27', day)).toMatchObject({ daysFromToday: 8, elapsedDays: 2 });
    expect(estimate(0, 2, day, day).daysFromToday).toBe(0);
    expect(estimate(4, 0, day, day)).toBeNull();
    expect(estimate(4, 1, '2026-07-30', day)).toBeNull();
    expect(estimate(4, 1, '2026-06-01', day)).toBeNull();
    expect(estimate(null, 1, day, day)).toBeNull();
  });

  it('filters deterministically and identifies changed fields', () => {
    const a = { ...fixture(), id: 'a', checked: day };
    const b = { ...a, id: 'b', published: '2026-07-21', status: 'withdrawn' };
    expect(filterRecords([a, b], { day, sort: 'newest' }).map(r => r.id)).toEqual(['b', 'a']);
    expect(filterRecords([a, b], { day, status: 'withdrawn' })).toEqual([b]);
    expect(compareVersions(a, { ...a, quantity: 80 })).toEqual(['quantity']);
  });
});
