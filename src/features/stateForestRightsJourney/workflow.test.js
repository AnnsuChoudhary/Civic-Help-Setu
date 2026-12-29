import { describe, expect, it } from 'vitest';
import { CHECKED, RECORDS, freshness, indexRecords, officialUrl, selectRecords } from './catalog.js';
import { advance, appealRoute, CHECKS, createJourney, summary, validLocation } from './workflow.js';

describe('forest rights source and jurisdiction rules', () => {
  it('keeps national, state and Scheduled Area references separate', () => {
    const records = indexRecords(RECORDS);
    expect(records).toHaveLength(6);
    expect(selectRecords(records, { state: 'Odisha', district: 'Koraput' }).every(r => r.state !== 'Maharashtra')).toBe(true);
    expect(selectRecords(records, { state: 'Maharashtra', district: 'Nagpur', scheduled: 'no' }).some(r => r.kind === 'state-exception')).toBe(false);
    expect(selectRecords(records, { state: 'Maharashtra', district: 'Nagpur', scheduled: 'yes' }).some(r => r.kind === 'state-exception')).toBe(true);
    expect(validLocation('Odisha', 'Nagpur')).toBe(false);
    expect(selectRecords(records, { state: 'Odisha', district: 'Nagpur' })).toEqual([]);
    expect(appealRoute({ state: 'Maharashtra', scheduled: 'yes', decision: 'dlc' }).source).toBe('mh-scheduled-appeal');
    expect(appealRoute({ state: 'Maharashtra', scheduled: 'unknown', decision: 'dlc' }).target).toContain('confirmation');
    expect(appealRoute({ state: 'Odisha', scheduled: 'yes', decision: 'dlc' }).source).toBe('appeal');
  });

  it('rejects unsafe, conflicting and malformed records and flags stale sources', () => {
    expect(officialUrl('https://tribal.nic.in.evil.test/')).toBe('');
    expect(indexRecords([{ ...RECORDS[0], source: { ...RECORDS[0].source, url: 'https://odisha.gov.in/en/about-us/districts' } }])).toEqual([]);
    expect(indexRecords([RECORDS[0], { ...RECORDS[0] }])).toEqual([]);
    expect(indexRecords([{ ...RECORDS[0], source: { ...RECORDS[0].source, checked: '2026-02-30' } }])).toEqual([]);
    const v2 = { ...RECORDS[0], id: 'fra-submission-v2', version: 2, previous: RECORDS[0].id };
    expect(indexRecords([RECORDS[0], v2, { ...v2, id: 'fra-submission-v2b' }])).toEqual([]);
    expect(selectRecords(indexRecords([RECORDS[0], v2]), { state: 'Odisha', district: 'Puri' })[0].id).toBe(v2.id);
    expect(freshness(CHECKED, '2027-04-01')).toBe('stale');
    expect(freshness(CHECKED, '2026-12-28')).toBe('unverified');
  });
});

describe('private claim journey', () => {
  const today = '2026-12-29';
  it('validates dates, gaps and petition preparation without implying filing', () => {
    const start = createJourney();
    expect(advance(start, 'submitted', '2026-02-30', today).error).toBeTruthy();
    expect(advance(start, 'submitted', '2026-12-30', today).error).toBeTruthy();
    expect(advance(start, 'deficiency', today, today).error).toBeTruthy();
    const gap = advance({ ...start, gap: 'evidence' }, 'deficiency', today, today).journey;
    expect(advance(gap, 'petition', today, today).error).toBeTruthy();
    const decision = advance(gap, 'gram', today, today).journey;
    expect(advance(decision, 'petition', today, today).error).toBeTruthy();
    const petition = advance({ ...decision, checks: Object.keys(CHECKS) }, 'petition', today, today).journey;
    const dlc = advance(start, 'dlc', today, today).journey;
    expect(advance({ ...dlc, checks: Object.keys(CHECKS) }, 'petition', today, today).error).toBeTruthy();
    expect(advance({ ...dlc, checks: Object.keys(CHECKS) }, 'petition', today, today, { state: 'Maharashtra', scheduled: 'yes' }).journey).toBeTruthy();
    expect(advance(petition, 'followup', '2026-12-28', today).error).toBeTruthy();
    expect(summary(petition, { state: 'Odisha', district: 'Puri' }, RECORDS.slice(0, 3))).toContain('No claim or petition was filed here');
  });
});
