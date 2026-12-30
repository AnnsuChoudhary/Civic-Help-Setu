import { describe, expect, it } from 'vitest';
import { CHECKED, DISTRICTS, RECORDS, findRecords, freshness, indexRecords, sourceUrl } from './catalog.js';
import { advance, CHECKS, createPlan, makeSummary } from './workflow.js';

describe('disability pension review records', () => {
  it('keeps state-wide references within a selected Kerala district', () => {
    const rows = indexRecords(RECORDS);
    expect(rows).toHaveLength(2);
    expect(findRecords(rows, { state: 'Kerala', district: 'Ernakulam' })).toHaveLength(2);
    expect(findRecords(rows, { state: 'Tamil Nadu', district: 'Ernakulam' })).toEqual([]);
    expect(findRecords(rows, { state: 'Kerala', district: 'Unknown' })).toEqual([]);
    expect(findRecords(rows, { state: 'Kerala', district: DISTRICTS[0], kind: 'beneficiary-list' })).toHaveLength(1);
  });

  it('withholds malformed, duplicate and unsafe source records and flags old checks', () => {
    expect(indexRecords([RECORDS[0], { ...RECORDS[0] }])).toEqual([]);
    expect(indexRecords([{ ...RECORDS[0], state: 'Tamil Nadu' }])).toEqual([]);
    expect(indexRecords([{ ...RECORDS[0], source: { ...RECORDS[0].source, checked: '2026-02-30' } }])).toEqual([]);
    const v2 = { ...RECORDS[0], id: 'kerala-list-v2', version: 2, previous: RECORDS[0].id };
    expect(findRecords(indexRecords([RECORDS[0], v2]), { state: 'Kerala', district: 'Kollam' })[0].id).toBe(v2.id);
    expect(indexRecords([RECORDS[0], v2, { ...v2, id: 'kerala-list-duplicate' }])).toEqual([]);
    expect(sourceUrl({ url: 'https://lsgkerala.gov.in.evil.test/' })).toBe('');
    expect(freshness(CHECKED, '2027-04-01')).toBe('stale');
    expect(freshness(CHECKED, '2026-12-28')).toBe('unverified');
  });
});

describe('private hearing preparation', () => {
  const today = '2026-12-29';
  it('validates order, dates, preparation checks and explicit hearing confirmation', () => {
    const draft = createPlan();
    expect(advance(draft, 'hearing-confirmed', {}, today).error).toBeTruthy();
    expect(advance(draft, 'reviewed', { date: today, noticeDate: '2026-12-30' }, today).error).toBeTruthy();
    const reviewed = advance(draft, 'reviewed', { date: today, noticeDate: '2026-12-20' }, today).plan;
    expect(advance(reviewed, 'access-planned', { date: today }, today).error).toBeTruthy();
    const planned = advance({ ...reviewed, checked: CHECKS.filter(c => c.needed).map(c => c.id) }, 'access-planned',
      { date: today, preferredDate: '2027-01-02', support: ['remote'] }, today).plan;
    expect(advance(planned, 'hearing-confirmed', { date: today, hearingDate: '2027-01-02' }, today).error).toBeTruthy();
    const confirmed = advance(planned, 'hearing-confirmed', { date: today, hearingDate: '2027-01-02', hearingTime: '10:30', confirmed: true }, today).plan;
    expect(confirmed.hearingTime).toBe('10:30');
    expect(advance(confirmed, 'response-recorded', { date: today }, today).plan.stage).toBe('response-recorded');
    expect(makeSummary(confirmed, { state: 'Kerala', district: 'Kollam' }, RECORDS, 'loaded')).toContain('Remote participation if offered');
  });
});
