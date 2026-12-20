import { describe, expect, it } from 'vitest';
import { INTERNATIONAL_GUIDES } from '../data/internationalServicesGuidesData';
import { getGuideProgress, getInternationalGuides, isGuideSourceStale, isSafeOfficialUrl } from './internationalServicesGuidesService';

describe('international services guides', () => {
  it('provides a guide for each requested issue except courier issue 4075, already implemented separately', () => {
    expect(INTERNATIONAL_GUIDES.map((guide) => guide.issue)).toEqual([4066,4067,4068,4069,4070,4071,4072,4073,4074]);
  });
  it('filters guides by text and jurisdiction', () => {
    expect(getInternationalGuides({ query: 'stipend' }).map((guide) => guide.issue)).toEqual([4067]);
    expect(getInternationalGuides({ jurisdiction: 'India' }).length).toBeGreaterThan(0);
  });
  it('returns an empty list for unmatched filters', () => {
    expect(getInternationalGuides({ query: 'not-a-real-topic' })).toEqual([]);
  });
  it('counts only valid checklist indices', () => {
    const guide = INTERNATIONAL_GUIDES[0];
    expect(getGuideProgress(guide, [0, 1, 1, 999, -1])).toEqual({ completed: 2, total: guide.checklist.length, percent: Math.round(2 / guide.checklist.length * 100) });
  });
  it('treats missing, invalid, future and old source dates as stale', () => {
    const now = new Date('2026-12-20T00:00:00Z');
    expect(isGuideSourceStale(null, now)).toBe(true);
    expect(isGuideSourceStale('not-a-date', now)).toBe(true);
    expect(isGuideSourceStale('2026-12-21', now)).toBe(true);
    expect(isGuideSourceStale('2026-01-01', now)).toBe(true);
    expect(isGuideSourceStale('2026-12-01', now)).toBe(false);
  });
  it('accepts only credential-free HTTPS authority links', () => {
    expect(isSafeOfficialUrl('https://example.gov/')).toBe(true);
    expect(isSafeOfficialUrl('http://example.gov/')).toBe(false);
    expect(isSafeOfficialUrl('https://user:pass@example.gov/')).toBe(false);
    expect(isSafeOfficialUrl('javascript:alert(1)')).toBe(false);
  });
});
