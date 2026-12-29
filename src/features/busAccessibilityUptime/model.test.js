import { describe, expect, it } from 'vitest';
import { catalog, CHECKED } from './catalog';
import { addWindow, defaults, directory, evaluate, ingest, metrics, newPlan, search, summary,
  validRecord, validReport, validWindow, validatePlan } from './model';

const now = new Date('2026-07-29T12:00:00Z');
const window = { date: CHECKED, start: '09:00', end: '09:30', outcome: 'available' };
const plan = { ...newPlan(), operator: 'dtc', equipment: 'ramp' };
const row = directory.records[0];
const review = { id: row.id, version: 1, revision: 0, publication: 'listed', checked: CHECKED, pending: [] };
describe('bus accessibility evidence rules', () => {
  it('validates provenance and withholds conflicting duplicate IDs', () => {
    expect(catalog.every(validRecord)).toBe(true);
    const v = catalog[0].versions[0];
    expect(validRecord({ ...catalog[0], versions: [{ ...v, url: 'https://morth.gov.in.example.org/doc' }] })).toBe(false);
    expect(ingest([catalog[0], catalog[0]]).records).toHaveLength(1);
    expect(ingest([catalog[0], { ...catalog[0], kind: 'Notification' }])).toEqual({ records: [], partial: true });
  });
  it('filters jurisdictions and marks stale, conflicting and missing reviews', () => {
    const rows = directory.records.map(r => evaluate(r, null, CHECKED));
    expect(search(rows, { ...defaults, state: 'Delhi', district: 'New Delhi' }, 99, 2).page).toBe(2);
    expect(search(rows, { ...defaults, state: 'Maharashtra' }).rows.every(r => r.state === 'India')).toBe(true);
    expect(search(rows, { ...defaults, state: 'Maharashtra', district: 'New Delhi' }).total).toBe(0);
    expect(evaluate(row, undefined, CHECKED).status).toBe('unverified');
    expect(evaluate(row, { ...review, pending: ['conflict'] }, CHECKED).alerts).toContain('Conflicting source');
    expect(evaluate(row, review, '2026-11-01').alerts).toContain('Stale source');
  });
  it('rejects overlapping, future and malformed windows and excludes unknown time from the denominator', () => {
    expect(validWindow({ ...window, date: '2026-02-29' }, now)).toBe(false);
    expect(validWindow({ ...window, date: '2026-07-30' }, now)).toBe(false);
    expect(validWindow({ ...window, end: '25:00' }, now)).toBe(false);
    const first = addWindow(plan, window, now);
    expect(addWindow(first, { ...window, start: '09:15', end: '10:00' }, now)).toBeNull();
    const second = addWindow(first, { ...window, start: '09:30', end: '10:00', outcome: 'unavailable' }, now);
    const third = addWindow(second, { ...window, start: '10:00', end: '11:00', outcome: 'unknown' }, now);
    expect(metrics(third.windows)).toEqual({ available: 30, unavailable: 30, unknown: 60, known: 60, percent: 50 });
    expect(metrics([]).percent).toBeNull();
    expect(validatePlan({ ...third, passenger: 'not allowed' }, now)).toBeNull();
    expect(summary(third, now)).toContain('Not fleet uptime');
  });
  it('accepts only consented, coarse, recent public reports', () => {
    const report = { action: 'report', operator: 'dtc', category: 'ramp', outcome: 'unavailable', date: CHECKED, consent: true };
    expect(validReport(report, CHECKED)).toBe(true);
    expect(validReport({ ...report, phone: 'rejected' }, CHECKED)).toBe(false);
    expect(validReport({ ...report, category: ['ramp'] }, CHECKED)).toBe(false);
    expect(validReport({ ...report, date: '2026-07-30' }, CHECKED)).toBe(false);
    expect(validReport({ ...report, date: '2026-01-01' }, CHECKED)).toBe(false);
  });
});
