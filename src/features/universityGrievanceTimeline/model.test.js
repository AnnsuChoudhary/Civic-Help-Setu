import { describe, expect, it } from 'vitest';
import {
  SEED_SOURCES, emptyDraft, validateDraft, validateSource, sourceState, addDays, routeFor,
  applicableSources, configuredRoute, searchSources, referenceDates, sortedEvents, buildSummary,
} from './model.js';

const source = SEED_SOURCES[0];
describe('university grievance timeline', () => {
  it('routes categories and distinguishes affiliated universities', () => {
    expect(routeFor('examination', 'affiliated').first).toMatch(/Examinations/);
    expect(routeFor('hostel', 'state', 'Delhi').jurisdiction).toMatch(/Delhi/);
    expect(routeFor('unknown', 'state')).toBeNull();
  });
  it('validates source provenance and flags stale, conflicting and unavailable records', () => {
    expect(validateSource(source)).toEqual([]);
    expect(validateSource({ ...source, url: 'https://example.com' })).not.toEqual([]);
    expect(validateSource({ ...source, publishedOn: '2023-02-30' })).not.toEqual([]);
    expect(sourceState(source, '2026-08-09')).toBe('current reference');
    expect(sourceState(source, '2027-03-01')).toBe('stale');
    expect(sourceState({ ...source, conflict: true }, '2026-08-09')).toBe('conflicting');
    expect(sourceState({ ...source, status: 'unavailable' }, '2026-08-09')).toBe('unavailable');
    expect(sourceState(null)).toBe('missing');
  });
  it('matches exact jurisdiction and combines search filters deterministically', () => {
    const delhi = { ...source, id: 'delhi-source', scope: 'state', jurisdiction: 'Delhi' };
    const local = { ...source, id: 'college-source', scope: 'institution', jurisdiction: 'college-a' };
    expect(applicableSources([source, delhi, local], 'state', 'Delhi', 'college-a')).toHaveLength(3);
    expect(applicableSources([source, delhi, local], 'central', 'Delhi', '')).toEqual([source]);
    expect(searchSources([delhi, source], { query: 'ugc', scope: 'national', kind: 'official' }, '2026-08-09')).toEqual([source]);
    expect(searchSources([source], { status: 'stale' }, '2027-03-01')).toEqual([source]);
  });
  it('prefers a reviewed local route and flags competing routes', () => {
    const local = { ...source, id: 'state-route', scope: 'state', jurisdiction: 'Delhi',
      routes: [{ category: 'hostel', firstOffice: 'Warden', grievanceOffice: 'SGRC', appealOffice: 'Ombudsperson',
        submissionUrl: 'https://www.ugc.gov.in/' }] };
    expect(validateSource(local)).toEqual([]);
    expect(configuredRoute([local], 'hostel', 'state', 'Delhi', '', '2026-08-09').route.firstOffice).toBe('Warden');
    expect(configuredRoute([local, { ...local, id: 'other-route' }], 'hostel', 'state', 'Delhi', '', '2026-08-09')).toEqual({ conflict: true });
    expect(configuredRoute([local], 'hostel', 'state', 'Goa', '', '2026-08-09')).toBeNull();
  });
  it('uses receipt events, orders ties, and suppresses stale or changed rules', () => {
    const events = [{ id: 'b', stage: 'decision', date: '2026-08-07' }, { id: 'a', stage: 'acknowledged', date: '2026-08-07' }];
    expect(sortedEvents(events).map(x => x.id)).toEqual(['a', 'b']);
    expect(addDays('2026-08-07', 1, true)).toBe('2026-08-10');
    expect(referenceDates(events, source, '2026-08-09')).toHaveLength(2);
    expect(referenceDates(events, source, '2027-03-01')).toEqual([]);
    expect(referenceDates(events, { ...source, version: 2 }, '2026-08-09')).toEqual([]);
  });
  it('rejects unsafe drafts and preserves citations in summaries', () => {
    const draft = emptyDraft();
    expect(validateDraft(draft)).toEqual([]);
    expect(validateDraft({ ...draft, notes: 'email me at student@example.com' })).not.toEqual([]);
    expect(validateDraft({ ...draft, events: [{ id: 'one', stage: 'decision', date: '2026-02-30' }] })).not.toEqual([]);
    expect(buildSummary(draft, source, '2026-08-09')).toContain(source.url);
  });
});
