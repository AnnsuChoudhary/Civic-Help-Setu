import { describe, expect, it } from 'vitest';
import { SOURCES, buildSummary, cleanDraft, freshness, mergeSources, searchSources, validateSource, validDate } from './model.js';
import route from '../../learn/routes/essential-medicine-stockout-directory.js';

describe('stockout directory model', () => {
  it('validates official provenance, jurisdiction, dates and source identity', () => {
    expect(SOURCES.every(validateSource)).toBe(true);
    expect(validDate('2025-02-29')).toBe(false);
    expect(validateSource({ ...SOURCES[0],url:'https://nhm.gov.in.evil.test/' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],jurisdiction:'delhi' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],verifiedOn:'invalid' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],note:'contact@example.com' })).toBe(false);
  });
  it('marks old, conflicting and unavailable references explicitly', () => {
    expect(freshness(SOURCES[2],'2026-08-10')).toBe('reference');
    expect(freshness(SOURCES[2],'2027-08-10')).toBe('stale');
    expect(freshness({ ...SOURCES[0],status:'conflicting' },'2027-08-10')).toBe('conflicting');
    expect(freshness({ ...SOURCES[0],status:'unavailable' },'2027-08-10')).toBe('unavailable');
    expect(freshness(SOURCES[0],'2020-01-01')).toBe('unverified');
  });
  it('combines filters and merges only newer validated versions', () => {
    expect(searchSources(SOURCES,{ state:'delhi',kind:'channel' }).map(s => s.id)).toEqual(['delhi-grievance','delhi-pgms']);
    expect(searchSources(SOURCES,{ query:'procurement delhi',state:'delhi' }).length).toBe(1);
    expect(searchSources(SOURCES,{ state:'other' }).every(s => s.jurisdiction === 'national')).toBe(true);
    const next={ ...SOURCES[0],version:2,title:'Updated title' };
    expect(mergeSources(SOURCES,[next,next,SOURCES[0]])[0].title).toBe('Updated title');
  });
  it('stores only structured draft fields and preserves references in summaries', () => {
    expect(cleanDraft({ state:['delhi'],category:'unavailable',name:'private',checks:['counter','bad'] }))
      .toEqual({ state:'',category:'unavailable',date:'',checks:['counter'],evidence:[] });
    const text=buildSummary({ state:'delhi',category:'unavailable',evidence:['receipt'] },SOURCES,'2026-08-10');
    expect(text).toContain(SOURCES.find(s => s.id === 'delhi-grievance').url);
    expect(text).toContain('unverified');
    expect(text).not.toContain('mmc.tn.gov.in');
    expect(route[0].path).toBe('essential-medicine-stockout-directory');
  });
});
