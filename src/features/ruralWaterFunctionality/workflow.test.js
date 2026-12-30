import { describe, expect, it } from 'vitest';
import { CHECKED, indexRecords, RECORDS, searchRecords, sourceHealth, validRecord } from './catalog.js';
import { advance, CHECKS, cleanDraft, draftSummary, newDraft, validReport } from './workflow.js';

const day = CHECKED.slice(0, 10);
const input = { state: 'Uttar Pradesh', district: 'Fatehpur', body: 'rural', village: '', issue: 'leak', date: day };
describe('rural water source directory', () => {
  it('separates jurisdictions, validates links and rejects duplicates and broken history', () => {
    expect(indexRecords(RECORDS, day).records).toHaveLength(8);
    expect(searchRecords(RECORDS, { state: 'Karnataka', district: 'Mysuru', size: 2 }).total).toBe(6);
    expect(searchRecords(RECORDS, { state: 'Karnataka', district: 'Mysuru', query: 'Kolar' }).total).toBe(0);
    expect(searchRecords(RECORDS, { state: 'Uttar Pradesh', district: 'Fatehpur', size: 2, page: 99 }).page).toBe(3);
    expect(searchRecords(RECORDS, { state: '', query: 'Uttar Pradesh' }).total).toBe(0);
    expect(validRecord({ ...RECORDS[0], source: { ...RECORDS[0].source, url: 'https://evil.test/' } }, day)).toBe(false);
    expect(validRecord({ ...RECORDS[4], district: 'Mysuru' }, day)).toBe(false);
    expect(indexRecords([RECORDS[0], RECORDS[0]], day).records).toEqual([]);
    const v2 = { ...RECORDS[0], id: 'new-version', version: 2, previous: RECORDS[0].id };
    expect(searchRecords(indexRecords([RECORDS[0], v2], day).records).rows[0].id).toBe('new-version');
    expect(indexRecords([RECORDS[0], { ...v2, previous: 'missing' }], day).records).toEqual([]);
  });
  it('distinguishes stale, historic, withdrawn and disputed sources', () => {
    expect(sourceHealth(RECORDS[0], '2027-04-01')).toBe('stale');
    expect(sourceHealth(RECORDS[3], day)).toBe('historical');
    expect(sourceHealth(RECORDS[0], day, { pending: ['conflict'] })).toBe('conflicting');
    expect(sourceHealth({ ...RECORDS[0], status: 'withdrawn' }, day)).toBe('withdrawn');
    expect(sourceHealth(RECORDS[0], '2026-12-28')).toBe('incomplete');
  });
});
describe('private repair journey', () => {
  it('validates transitions, chronology, recovery and redacted export', () => {
    const draft = { ...newDraft(), ...input, village: 'Example Village' };
    expect(advance(draft, 'contacted', day).error).toBeTruthy();
    expect(advance({ ...draft, district: 'Mysuru' }, 'prepared', day).error).toBeTruthy();
    expect(advance({ ...draft, body: 'urban' }, 'prepared', day).error).toBeTruthy();
    expect(advance(draft, 'prepared', day).error).toBeTruthy();
    const prepared = advance({ ...draft, checks: Object.keys(CHECKS) }, 'prepared', day).draft;
    expect(advance({ ...prepared, date: '2026-12-28' }, 'contacted', day).error).toBeTruthy();
    expect(advance(prepared, 'contacted', day).draft.stage).toBe('contacted');
    expect(cleanDraft({ ...prepared, extra: 'discard' }, day)).not.toHaveProperty('extra');
    expect(cleanDraft({ ...prepared, village: '1234567890' }, day)).toBeNull();
    expect(cleanDraft({ ...prepared, history: [{ stage: 'contacted', date: day }] }, day)).toBeNull();
    expect(draftSummary(prepared, false, {}, day)).not.toContain('Example Village');
    expect(draftSummary(prepared, true, {}, day)).toContain('Example Village');
  });
  it('accepts only consented, jurisdiction-matched reports with no personal fields', () => {
    const report = { state: input.state, district: input.district, issue: input.issue, observedOn: day, recordId: 'up-jjm-grievance', consent: true };
    expect(validReport(report, day)).toBe(true);
    expect(validReport({ ...report, district: 'Mysuru' }, day)).toBe(false);
    expect(validReport({ ...report, recordId: 'karnataka-jjm-assessment' }, day)).toBe(false);
    expect(validReport({ ...report, village: 'Example' }, day)).toBe(false);
    expect(validReport({ ...report, observedOn: '2026-12-30' }, day)).toBe(false);
    expect(validReport({ ...report, consent: false }, day)).toBe(false);
  });
});
