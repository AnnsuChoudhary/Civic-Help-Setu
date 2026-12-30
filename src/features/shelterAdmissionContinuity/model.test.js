import { describe, expect, it } from 'vitest';
import { catalog, CHECKED } from './catalog';
import { advance, defaults, directory, evaluate, ingest, newPlan, search, summary, validatePlan, validRecord } from './model';

const row = directory.records[0];
const review = { id: row.id, version: row.version, revision: 0, publication: 'listed', checked: CHECKED, pending: [] };
const plan = { ...newPlan(), recordId: row.id, version: row.version, state: 'Delhi', missing: 'address' };

describe('shelter continuity source and case rules', () => {
  it('validates sources, dates and versions and deduplicates conflicting records', () => {
    expect(catalog.every(validRecord)).toBe(true);
    const v = catalog[0].versions[0];
    expect(validRecord({ ...catalog[0], versions: [{ ...v, url: 'https://nulm.gov.in.example.org/guide' }] })).toBe(false);
    expect(validRecord({ ...catalog[0], versions: [{ ...v, checked: '2026-02-29' }] })).toBe(false);
    expect(ingest([catalog[0], catalog[0]]).records).toHaveLength(1);
    expect(ingest([catalog[0], { ...catalog[0], programme: 'Conflicting fixture' }])).toEqual({ records: [], partial: true });
  });
  it('marks stale, conflicting, unavailable and historical records', () => {
    expect(evaluate(row, review, CHECKED).status).toBe('historical');
    expect(evaluate(row, undefined, CHECKED).alerts).toContain('Review unavailable');
    expect(evaluate(row, { ...review, pending: ['conflict'] }, CHECKED).status).toBe('confirm');
    expect(evaluate(row, review, '2026-11-01').alerts).toContain('Stale source');
    expect(evaluate(row, { ...review, checked: '2027-01-01' }, CHECKED).alerts).toContain('Conflicting dates');
  });
  it('keeps state guidance out of other states and paginates combined filters', () => {
    const rows = directory.records.map(r => evaluate(r, r.id === row.id ? review : null, CHECKED));
    const delhi = search(rows, { ...defaults, state: 'Delhi', district: 'New Delhi' }, 1, 2);
    const other = search(rows, { ...defaults, state: 'Maharashtra' }, 1, 20);
    expect(delhi.total).toBe(other.total + 1);
    expect(other.rows.every(r => r.state === 'India')).toBe(true);
    expect(search(rows, { ...defaults, state: 'Maharashtra', district: 'New Delhi' }).total).toBe(0);
    expect(search(rows, { ...defaults, query: 'no such source' }).total).toBe(0);
    expect(search(rows, { ...defaults, state: 'Delhi' }, 99, 2).page).toBe(3);
  });
  it('replays ordered milestones and rejects private identifiers and invalid dates', () => {
    expect(advance(plan, 'complete', CHECKED, CHECKED)).toBeNull();
    const asked = advance(plan, 'asked', CHECKED, CHECKED);
    expect(advance(asked, 'reply', '2026-07-28', CHECKED)).toBeNull();
    expect(advance(asked, 'reply', '2026-07-30', CHECKED)).toBeNull();
    const replied = advance(asked, 'reply', CHECKED, CHECKED);
    expect(advance(replied, 'complete', CHECKED, CHECKED)).toBeNull();
    expect(advance(replied, 'escalated', CHECKED, CHECKED).events.at(-1).kind).toBe('escalated');
    expect(validatePlan(asked, directory.records, CHECKED)).toEqual(asked);
    expect(validatePlan({ ...asked, identityNumber: 'not allowed' }, directory.records, CHECKED)).toBeNull();
    expect(validatePlan({ ...plan, state: 'Delhi', district: 'unknown' }, directory.records, CHECKED)).toBeNull();
    expect(summary(asked, { ...row, checked: CHECKED, alerts: [] }, CHECKED)).toContain(row.source.url);
  });
});
