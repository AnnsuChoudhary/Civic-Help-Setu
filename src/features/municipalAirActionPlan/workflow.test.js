import { describe, expect, it } from 'vitest';
import { assessSource, CHECKED, ingest, RECORDS, searchRecords, validRecord } from './catalog.js';
import { CHECKS, createCase, exportSummary, transition, validWard } from './workflow.js';

describe('municipal air plan records', () => {
  it('keeps jurisdictions separate and rejects invalid sources and duplicate versions', () => {
    expect(ingest(RECORDS).records).toHaveLength(6);
    expect(searchRecords(RECORDS, { city: 'delhi' }).every(r => r.state === 'Delhi')).toBe(true);
    expect(validRecord({ ...RECORDS[0], state: 'Delhi' })).toBe(false);
    expect(validRecord({ ...RECORDS[0], source: { ...RECORDS[0].source, url: 'https://environment.delhi.gov.in/' } })).toBe(false);
    expect(ingest([RECORDS[0], RECORDS[0]]).records).toEqual([]);
    expect(ingest([RECORDS[0], { ...RECORDS[0], id: 'duplicate-topic', series: 'duplicate-topic' }]).records).toEqual([]);
    const v2 = { ...RECORDS[0], id: 'mumbai-ward-inspections-v2', version: 2, previous: RECORDS[0].id };
    expect(searchRecords(ingest([RECORDS[0], v2]).records)[0].id).toBe(v2.id);
    expect(ingest([RECORDS[0], { ...v2, previous: 'missing' }]).records).toEqual([]);
  });
  it('flags stale, conflicting and missing records', () => {
    expect(assessSource(RECORDS[0], CHECKED)).toBe('dated');
    expect(assessSource(RECORDS[0], '2027-04-01')).toBe('stale');
    expect(assessSource(RECORDS[0], CHECKED, { pending: ['conflict'] })).toBe('conflicting');
    expect(assessSource(null, CHECKED)).toBe('unavailable');
    expect(validRecord({ ...RECORDS[0], source: { ...RECORDS[0].source, checked: '2026-02-30' } })).toBe(false);
  });
});

describe('private ward review', () => {
  it('validates transitions, dates and ward boundaries before follow-up', () => {
    const start = createCase();
    const input = { ward: 'A', date: CHECKED, observation: 'seen', evidence: 'missing' };
    expect(validWard('delhi', 'A')).toBe(false);
    expect(transition(start, 'followup', input, CHECKED, 'mumbai').error).toBeTruthy();
    expect(transition(start, 'observed', { ...input, date: '2026-12-30' }, CHECKED, 'mumbai').error).toBeTruthy();
    expect(transition(start, 'observed', { ...input, ward: 'A' }, CHECKED, 'delhi').error).toBeTruthy();
    const observed = transition(start, 'observed', input, CHECKED, 'mumbai').state;
    expect(transition(observed, 'followup', input, CHECKED, 'mumbai').error).toBeTruthy();
    const checked = { ...observed, checks: Object.keys(CHECKS) };
    expect(transition(checked, 'followup', { ...input, ward: 'B' }, CHECKED, 'mumbai').error).toBeTruthy();
    const followup = transition(checked, 'followup', input, CHECKED, 'mumbai').state;
    expect(exportSummary(RECORDS[0], { label: 'Mumbai', state: 'Maharashtra' }, followup, 'dated')).toContain('not an official finding');
  });
});
