import { describe, expect, it } from 'vitest';
import { RECORDS, SOURCES } from './catalog.js';
import { cleanDraft, compareRecords, diffVersions, evidenceSummary, findConflicts, importKey, mergeCatalog, officialUrl,
  recordHealth, searchRecords, sourceHealth, validateRecord, validateSource, validDate } from './model.js';

describe('school disclosure catalog', () => {
  it('validates every published seed and has unique identities and import keys', () => {
    expect(SOURCES.flatMap(validateSource)).toEqual([]);
    expect(RECORDS.flatMap(r => validateRecord(r))).toEqual([]);
    expect(new Set(RECORDS.map(r => r.id)).size).toBe(RECORDS.length);
    expect(new Set(RECORDS.map(importKey)).size).toBe(RECORDS.length);
  });
  it('rejects invalid URLs, dates, counts and jurisdiction references', () => {
    expect(officialUrl('https://gov.in.example.org')).toBe(false);
    expect(officialUrl('https://user@www.gov.in/')).toBe(false);
    expect(validDate('2025-02-30')).toBe(false);
    expect(validateSource({ ...SOURCES[0], verifiedOn: '2020-01-01' })).not.toEqual([]);
    expect(validateRecord({ ...RECORDS[0], count: -1 })).not.toEqual([]);
    const tn = RECORDS.find(r => r.sourceId === 'tn-trb-02-2025');
    expect(validateRecord({ ...tn, state: 'bihar' })).not.toEqual([]);
    expect(validateRecord({ ...tn, period: '2025-99' })).not.toEqual([]);
  });
  it('marks stale, missing and conflicting information without inferring zero', () => {
    expect(sourceHealth(SOURCES[0], '2027-08-10')).toBe('stale');
    expect(sourceHealth(SOURCES[0], '2026-08-09')).toBe('dated reference');
    const missing = RECORDS.find(r => r.status === 'missing');
    expect(missing.count).toBeNull();
    expect(recordHealth(missing, SOURCES)).toBe('missing');
    const r = RECORDS.find(r => r.status === 'reported');
    expect([...findConflicts([r, { ...r, id: 'other', count: r.count + 1 }])]).toHaveLength(2);
  });
  it('merges only newer versions and deterministically filters combined scopes', () => {
    const r = RECORDS[0];
    expect(mergeCatalog([r], [r, { ...r, version: 2 }])[0].version).toBe(2);
    const found = searchRecords(RECORDS, SOURCES, { state: 'tamil-nadu', metric: 'notified', subject: 'mathematics', query: 'Mathematics' });
    expect(found).toHaveLength(1);
    expect(found[0].count).toBe(205);
    expect(searchRecords(RECORDS, SOURCES, { state: 'bihar', subject: 'mathematics' })).toEqual([]);
    expect(compareRecords([RECORDS[0], found[0]])).toMatch(/same period/);
    expect(evidenceSummary(found, SOURCES, '2026-08-09')).toContain(SOURCES[1].url);
  });
  it('compares material versions without treating unchanged fields as edits', () => {
    expect(diffVersions({ version: 1, count: 4 }, { version: 2, count: 5 }))
      .toEqual([{ field: 'count', before: 4, after: 5 }, { field: 'version', before: 1, after: 2 }]);
  });
  it('only retains permitted draft fields', () => {
    expect(cleanDraft({ filters: { state: 'bihar', query: 'private', name: 'private' }, checks: ['scope','unknown'], file: 'private' }))
      .toEqual({ filters: { query: '', state: 'bihar', stage: '', subject: '', metric: '', period: '' }, checks: ['scope'] });
    expect(cleanDraft(null).checks).toEqual([]);
  });
});
