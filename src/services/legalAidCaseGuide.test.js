import { describe, expect, it } from 'vitest';
import {
  addGuideEvent, CATEGORY_SECTIONS, exportGuideTimeline, findLegalAidRoute,
  GUIDE_OFFICES, GUIDE_SOURCES, validGuideDate,
} from './legalAidCaseGuide';
import { legalAidCopy } from '../components/legalAidGuideCopy';

describe('legal aid case guide', () => {
  it('routes exact district matches and falls back without guessing', () => {
    expect(findLegalAidRoute({ state: 'Delhi', district: 'East' })).toMatchObject({
      kind: 'districtListed', source: 'delhi', phone: '22101336',
    });
    expect(findLegalAidRoute({ state: 'Karnataka', district: 'Bengaluru Urban' })).toMatchObject({
      kind: 'districtListed', source: 'karnataka', phone: '080-22215143',
    });
    expect(findLegalAidRoute({ state: 'Karnataka', district: 'Bengaluru' })).toMatchObject({
      kind: 'stateContact', district: null,
    });
    expect(findLegalAidRoute({ state: 'Tamil Nadu', district: 'Chennai' }).kind).toBe('stateContact');
    expect(findLegalAidRoute({ state: 'Assam' })).toEqual({ kind: 'confirm', source: 'directory' });
    expect(findLegalAidRoute({ state: 'constructor' }).kind).toBe('confirm');
    expect(findLegalAidRoute().kind).toBe('empty');
  });

  it('separates court levels and provides a source for every route', () => {
    expect(findLegalAidRoute({ state: 'Delhi', level: 'taluk' }).kind).toBe('taluk');
    expect(findLegalAidRoute({ state: 'Delhi', level: 'high' }).kind).toBe('high');
    expect(findLegalAidRoute({ state: 'Delhi', level: 'supreme' }).source).toBe('supreme');
    expect(findLegalAidRoute({ state: 'Delhi', level: 'unknown' }).kind).toBe('confirm');
    for (const office of Object.values(GUIDE_OFFICES)) {
      expect(GUIDE_SOURCES[office.source].url).toMatch(/^https:\/\//);
    }
    for (const source of Object.values(GUIDE_SOURCES)) {
      expect(validGuideDate(source.checked)).toBe(true);
      expect(source.authority).toBeTruthy();
    }
  });

  it('validates, deduplicates and orders private updates', () => {
    expect(validGuideDate('2025-02-29')).toBe(false);
    expect(validGuideDate('2024-02-29')).toBe(true);
    expect(addGuideEvent([], 'unknown', '2026-01-01').ok).toBe(false);
    const first = addGuideEvent([], 'hearing', '2026-09-01').events;
    expect(addGuideEvent(first, 'hearing', '2026-09-01').ok).toBe(false);
    const result = addGuideEvent(first, 'counsel', '2026-08-01');
    expect(result.events.map(e => e.type)).toEqual(['counsel', 'hearing']);
    expect(exportGuideTimeline(result.events)).toContain('Counsel assigned');
  });

  it('provides complete category and workflow labels in each supported language', () => {
    for (const language of ['en', 'hi', 'bn', 'ta']) {
      const copy = legalAidCopy(language);
      expect(copy.categories).toHaveLength(CATEGORY_SECTIONS.length);
      expect(copy.levels).toHaveLength(5);
      expect(copy.events).toHaveLength(6);
      expect(copy.routes.confirm).toBeTruthy();
    }
    expect(legalAidCopy('unknown')).toBe(legalAidCopy('en'));
  });
});
