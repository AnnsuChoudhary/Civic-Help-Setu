import { describe, expect, it } from 'vitest';
import { catalog, CHECKED, STALE_DAYS } from './catalog';
import { advance, defaults, directory, health, ingest, newPlan, search, summary, validObservation, validatePlan, validRecord } from './engine';

const row = directory.records[0];
const review = { id: row.id, version: 1, revision: 0, publication: 'listed', checked: CHECKED, pending: [] };

describe('construction debris source and journey rules', () => {
  it('validates provenance, rejects conflicting duplicates and unsafe links', () => {
    expect(catalog.every(validRecord)).toBe(true);
    expect(validRecord({ ...row, source: { ...row.source, url: 'https://cpcb.nic.in.example.org/rules' } })).toBe(false);
    expect(validRecord({ ...row, source: { ...row.source, checked: '2026-02-29' } })).toBe(false);
    expect(ingest([catalog[0], catalog[0]]).records).toHaveLength(1);
    expect(ingest([catalog[0], { ...catalog[0], title: 'Conflicting fixture' }])).toEqual({ records: [], partial: true });
  });
  it('distinguishes unverified, dated, stale, historical and conflicting sources', () => {
    expect(health(row, null, CHECKED)).toBe('unverified');
    expect(health(row, review, CHECKED)).toBe('dated');
    const later = new Date(Date.parse(CHECKED) + (STALE_DAYS + 1) * 86400000).toISOString().slice(0, 10);
    expect(health(row, review, later)).toBe('stale');
    expect(health(directory.records[2], null, CHECKED)).toBe('unverified');
    expect(health(directory.records[2], { ...review, id: directory.records[2].id }, CHECKED)).toBe('historical');
    expect(health(row, { ...review, pending: ['conflict'] }, CHECKED)).toBe('conflicting');
    expect(health(row, { ...review, checked: '2027-01-01' }, CHECKED)).toBe('conflicting');
  });
  it('keeps local rules within the selected jurisdiction and sorts and pages deterministically', () => {
    const f = { ...defaults, state: 'Haryana', district: 'Sonipat', municipality: 'Sonipat' };
    const result = search(directory.records, f, {}, CHECKED, 1, 1);
    expect(result.total).toBe(2);
    expect(result.rows[0].state).not.toBe('Delhi');
    expect(search(directory.records, { ...f, district: 'Rohtak' }, {}, CHECKED).total).toBe(0);
    expect(search(directory.records, { ...f, query: 'no such record' }, {}, CHECKED).total).toBe(0);
    expect(search(directory.records, f, {}, CHECKED, 99, 1).page).toBe(2);
  });
  it('replays only valid chronological milestones and exports source context', () => {
    const plan = { ...newPlan(), recordId: row.id, version: row.version, path: 'pickup' };
    expect(advance(plan, 'receipt', CHECKED, CHECKED)).toBeNull();
    expect(advance(plan, 'check', '2026-07-30', CHECKED)).toBeNull();
    const updated = advance(plan, 'check', CHECKED, CHECKED);
    expect(advance(updated, 'prepare', '2026-07-28', CHECKED)).toBeNull();
    expect(validatePlan(updated, directory.records, CHECKED)).toEqual(updated);
    expect(validatePlan({ ...updated, secret: 'not allowed' }, directory.records, CHECKED)).toBeNull();
    expect(summary(updated, row, review, CHECKED)).toContain(row.source.url);
  });
  it('accepts only consented broad observations without identifying fields', () => {
    const body = { action: 'observation', recordId: 'delhi-mcd-complaints', category: 'roadside', date: CHECKED, consent: true };
    expect(validObservation(body, CHECKED)).toBe(true);
    expect(validObservation({ ...body, address: 'not allowed' }, CHECKED)).toBe(false);
    expect(validObservation({ ...body, consent: false }, CHECKED)).toBe(false);
    expect(validObservation({ ...body, recordId: row.id }, CHECKED)).toBe(false);
    expect(validObservation({ ...body, date: '2026-07-30' }, CHECKED)).toBe(false);
  });
});
