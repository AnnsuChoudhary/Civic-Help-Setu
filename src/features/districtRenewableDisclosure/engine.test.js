import { describe, expect, it } from 'vitest';
import { rawCatalog } from './catalog.js';
import { assess, blankDraft, canAdvance, changes, directory, filterRecords, ingest, validDay, validDraft, validSource, validVersion } from './engine.js';

const day = '2026-07-29';
const record = directory.records[0];
const review = (r = record) => ({ id: r.id, version: r.version, revision: 0,
  publication: 'listed', checked: r.source.checked, pending: [] });

describe('district renewable disclosures', () => {
  it('validates sourced records and keeps proposed capacity separate from installed capacity', () => {
    expect(directory.issues).toEqual([]);
    expect(directory.records).toHaveLength(5);
    expect(validDay('2025-02-29')).toBe(false);
    expect(validSource({ ...record.source, url: 'https://mcap.mcgm.gov.in.evil.test/a' }, record.authority)).toBe(false);
    const tender = directory.records.find(r => r.status === 'tender-notice');
    expect(tender.generation).toBeNull();
    expect(validVersion({ ...tender, capacity: { ...tender.capacity, basis: 'reported-installed' } }, tender.authority)).toBe(false);
    expect(validVersion({ ...record, generation: { value: 1, unit: 'MWh', basis: 'metered' } }, record.authority)).toBe(false);
  });

  it('quarantines conflicting IDs, mismatched jurisdictions and broken version chains', () => {
    const synthetic = structuredClone(rawCatalog[0]);
    const other = { ...synthetic, state: 'Kerala' };
    expect(ingest([other]).records).toHaveLength(0);
    expect(ingest([synthetic, synthetic]).records).toHaveLength(1);
    const conflicting = structuredClone(synthetic);
    conflicting.versions[0].title = 'Synthetic conflicting fixture';
    expect(ingest([synthetic, conflicting]).records).toHaveLength(0);
    const second = { ...synthetic.versions[0], version: 2, title: 'Synthetic revision' };
    expect(ingest([{ ...synthetic, versions: [second] }]).partial).toBe(true);
    const history = ingest([{ ...synthetic, versions: [second, synthetic.versions[0]] }]).records[0].history;
    expect(history.map(v => v.version)).toEqual([1, 2]);
    expect(changes(history[0], history[1])).toEqual(['title']);
  });

  it('separates unavailable, stale, withdrawn and pending source reviews', () => {
    expect(assess(record, null, day).visible).toBe(false);
    expect(assess(record, review(), day).status).toBe('listed');
    expect(assess(record, review(), '2026-11-01').status).toBe('stale');
    expect(assess(record, { ...review(), pending: ['conflict'] }, day).visible).toBe(false);
    expect(assess(record, { ...review(), publication: 'withheld' }, day).status).toBe('withheld');
    expect(assess(record, { ...review(), checked: '2026-07-30' }, day).status).toBe('conflicting');
  });

  it('combines jurisdiction filters without assigning missing districts', () => {
    expect(filterRecords(directory.records, { state: 'Kerala', district: 'Thrissur' }).map(r => r.id))
      .toEqual(['pazhayannur-veterinary-solar']);
    expect(filterRecords(directory.records, { state: 'Maharashtra', district: 'Thrissur' })).toEqual([]);
    expect(filterRecords(directory.records, { query: 'Topiwala' })[0].id).toBe('bmc-topiwala-market-solar');
  });

  it('validates local draft transitions, dates and duplicate events', () => {
    const draft = blankDraft();
    expect(canAdvance(1, draft, directory.records)).toBe(false);
    draft.recordId = record.id;
    expect(canAdvance(1, draft, directory.records)).toBe(true);
    expect(canAdvance(2, draft, directory.records)).toBe(false);
    draft.task = 'maintenance'; draft.checked = [0];
    expect(canAdvance(2, draft, directory.records)).toBe(true);
    draft.events = [{ type: 'source-reviewed', date: day }, { type: 'source-reviewed', date: day }];
    expect(validDraft(draft, directory.records, day)).toBe(false);
    draft.events.pop();
    expect(validDraft(draft, directory.records, day)).toBe(true);
    expect(validDraft({ ...draft, phone: 'private' }, directory.records, day)).toBe(false);
  });
});
