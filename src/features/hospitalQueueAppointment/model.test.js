import { describe, expect, it } from 'vitest';
import { SOURCES, buildSummary, cleanDraft, freshness, mergeSources, searchSources, validateSource, validDate } from './model.js';
import route from '../../learn/routes/government-hospital-queue-appointment-navigator.js';

describe('hospital queue directory model', () => {
  it('validates source ownership, dates, links and required fields', () => {
    expect(SOURCES.every(validateSource)).toBe(true);
    expect(validDate('2025-02-29')).toBe(false);
    expect(validateSource({ ...SOURCES[0],jurisdiction:'delhi' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],url:'https://aiims.edu.evil.test/' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],checkedOn:'not-a-date' })).toBe(false);
    expect(validateSource({ ...SOURCES[0],title:'' })).toBe(false);
  });
  it('marks stale, conflicting, unavailable and future references', () => {
    const source={ ...SOURCES[0],status:'reference' };
    expect(freshness(source,'2026-08-10')).toBe('reference');
    expect(freshness(source,'2027-01-01')).toBe('stale');
    expect(freshness({ ...source,status:'conflicting' },'2027-01-01')).toBe('conflicting');
    expect(freshness({ ...source,status:'unavailable' },'2027-01-01')).toBe('unavailable');
    expect(freshness(source,'2020-01-01')).toBe('unverified');
  });
  it('combines filters, includes facility-wide references and merges versions idempotently', () => {
    const rows=searchSources(SOURCES,{ jurisdiction:'central',facility:'aiims-delhi',department:'surgery',type:'schedule' });
    expect(rows.map(s => s.id)).toEqual(['aiims-surgery']);
    expect(searchSources(SOURCES,{ facility:'aiims-delhi',department:'surgery',type:'booking' }).map(s => s.id)).toEqual(['aiims-booking']);
    expect(searchSources(SOURCES,{ query:'tamil grievance',jurisdiction:'delhi' })).toEqual([]);
    const next={ ...SOURCES[0],version:2,title:'Updated booking guidance' };
    expect(mergeSources([next,next,SOURCES[0]])[0].version).toBe(2);
  });
  it('keeps drafts structured and summaries cited', () => {
    expect(cleanDraft({ jurisdiction:'delhi',facility:'aiims-delhi',name:'private',checks:['channel','bad'] }))
      .toEqual({ jurisdiction:'delhi',facility:'',department:'',category:'',date:'',checks:['channel'],evidence:[] });
    const text=buildSummary({ jurisdiction:'central',facility:'aiims-delhi',category:'token' },SOURCES,'2026-08-10');
    expect(text).toContain(SOURCES[0].url);
    expect(text).toContain('No appointment or complaint has been submitted');
    expect(route[0].path).toBe('government-hospital-queue-appointment-navigator');
  });
});
