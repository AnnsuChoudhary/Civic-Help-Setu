import { describe, expect, it } from 'vitest';
import {
  emptyObservation, emptyOfficial, freshness, selectRecords, sourceLink, validObservation,
  validObservationDraft, validOfficial, validPublicRecord, validRelation,
} from './model';

// Synthetic test fixtures. These are never loaded as public records.
const day = '2026-07-29';
const fixture = {
  ...emptyOfficial(), authority: 'cpwd', state: 'Delhi', district: 'Test District',
  municipality: 'Test Municipality', documentRef: 'TEST-D1', contractRef: 'TEST-C1',
  contractorRef: 'TEST-V1', incidentRef: 'TEST-I1', sourceUrl: 'https://cpwd.gov.in/Publication/TEST.pdf',
  published: '2026-07-20', confirmed: true,
};
describe('contractor safety domain', () => {
  it('validates sources, scope, dates and privacy-safe codes', () => {
    expect(validOfficial(fixture, day)).toBe(true);
    for (const patch of [
      { sourceUrl: 'https://example.org/TEST.pdf' }, { sourceUrl: 'https://cpwd.gov.in/TEST?token=x' },
      { published: '2026-02-30' }, { published: '2026-08-01' }, { contractRef: '123456789012' },
      { authority: 'delhiPwd', state: 'Odisha' }, { confirmed: false }, { name: 'test' },
    ]) expect(validOfficial({ ...fixture, ...patch }, day)).toBe(false);
    expect(sourceLink('https://cpwd.gov.in.evil.example/TEST', 'cpwd')).toBe('');
  });
  it('requires explicit linked findings for a repeat and keeps scopes separate', () => {
    const finding = { ...fixture, kind: 'violation' };
    const repeat = { ...fixture, kind: 'repeat-violation', incidentRef: 'TEST-I2', relatedId: 'a'.repeat(64) };
    expect(validOfficial(repeat, day)).toBe(true);
    expect(validOfficial({ ...repeat, relatedId: '' }, day)).toBe(false);
    expect(validRelation(repeat, finding)).toBe(true);
    expect(validRelation(repeat, { ...finding, contractorRef: 'TEST-V2' })).toBe(false);
    expect(validRelation(repeat, { ...finding, state: 'Odisha' })).toBe(false);
    expect(validRelation(repeat, { ...finding, incidentRef: 'TEST-I2' })).toBe(false);
    expect(validRelation({ ...fixture, kind: 'corrective-action', relatedId: 'a'.repeat(64) }, finding)).toBe(true);
  });
  it('shows historical, conflicting and stale records without inferring safety', () => {
    const row = { ...fixture, checked: day, verifiedAt: day + 'T12:00:00.000Z',
      id: 'a'.repeat(64), seriesId: 'b'.repeat(64), superseded: false };
    delete row.confirmed;
    expect(validPublicRecord(row, day)).toBe(true);
    expect(freshness(row, day)).toBe('Source checked');
    expect(freshness(row, '2026-11-01')).toBe('Stale source');
    expect(freshness({ ...row, superseded: true }, day)).toBe('Superseded');
    expect(freshness({ ...row, recordState: 'conflicting' }, day)).toBe('conflicting');
    expect(selectRecords([row], { state: 'Odisha' })).toEqual([]);
    expect(selectRecords([row], { query: 'TEST-C1', state: 'Delhi' })).toEqual([row]);
  });
  it('accepts partial local drafts but requires consent and broad location for submission', () => {
    const draft = emptyObservation();
    expect(validObservationDraft(draft, day)).toBe(true);
    const observation = { ...draft, state: 'Delhi', district: 'Test District', observedOn: day, consent: true };
    expect(validObservation(observation, day)).toBe(true);
    expect(validObservation({ ...observation, consent: false }, day)).toBe(false);
    expect(validObservation({ ...observation, district: '1234567890' }, day)).toBe(false);
    expect(validObservation({ ...observation, observedOn: '2026-08-01' }, day)).toBe(false);
    expect(validObservation({ ...observation, name: 'test' }, day)).toBe(false);
  });
});
