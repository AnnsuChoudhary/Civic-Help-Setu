import { describe, expect, it } from 'vitest';
import {
  DESTINATION_SOURCES,
  DOCUMENT_CHECKLIST,
  INTERNATIONAL_COURIER_LAST_VERIFIED,
  buildDocumentInventorySummary,
  getChecklistProgress,
  getDestinationSource,
  getSourceFreshness,
  isSafeOfficialSourceUrl,
} from './internationalDocumentCourierService.js';

describe('international document courier checklist', () => {
  it('provides jurisdiction-labelled HTTPS official starting points with a review date', () => {
    expect(INTERNATIONAL_COURIER_LAST_VERIFIED).toMatch(/^\\d{4}-\\d{2}-\\d{2}$/);
    expect(DESTINATION_SOURCES.length).toBeGreaterThanOrEqual(5);
    for (const source of DESTINATION_SOURCES) {
      expect(source.jurisdiction).toBeTruthy();
      expect(source.authority).toBeTruthy();
      expect(isSafeOfficialSourceUrl(source.url)).toBe(true);
    }
  });

  it('rejects unsafe and malformed source URLs', () => {
    expect(isSafeOfficialSourceUrl('http://example.gov')).toBe(false);
    expect(isSafeOfficialSourceUrl('https://user:pass@example.gov')).toBe(false);
    expect(isSafeOfficialSourceUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeOfficialSourceUrl('not a url')).toBe(false);
  });

  it('resolves known destinations and handles unknown destinations without throwing', () => {
    expect(getDestinationSource('United Kingdom')?.jurisdiction).toBe('United Kingdom');
    expect(getDestinationSource('Atlantis')).toBeNull();
  });

  it('calculates checklist progress and tolerates unknown completed identifiers', () => {
    const result = getChecklistProgress(DOCUMENT_CHECKLIST, [DOCUMENT_CHECKLIST[0].id, 'unknown']);
    expect(result.done).toBe(1);
    expect(result.remaining).toBe(DOCUMENT_CHECKLIST.length - 1);
    expect(result.percent).toBe(Math.round(100 / DOCUMENT_CHECKLIST.length));
  });

  it('keeps only safe, bounded inventory titles and positive integer page counts', () => {
    expect(buildDocumentInventorySummary([
      { title: 'Degree certificate', pages: '2' },
      { title: '  ', pages: '1' },
      { title: 'Invalid pages', pages: '0' },
      { title: 'Too many', pages: '501' },
      { title: 'Fraction', pages: '1.5' },
    ])).toEqual([{ title: 'Degree certificate', pages: 2 }]);
    expect(buildDocumentInventorySummary([{ title: 'x'.repeat(100), pages: 1 }])[0].title).toHaveLength(80);
  });

  it('flags invalid, future and old verification dates for rechecking', () => {
    expect(getSourceFreshness('2026-12-20', '2026-12-20')).toBe('recently-reviewed');
    expect(getSourceFreshness('2027-01-01', '2026-12-20')).toBe('check-date');
    expect(getSourceFreshness('bad-date', '2026-12-20')).toBe('check-date');
    expect(getSourceFreshness('2026-01-01', '2026-12-20')).toBe('recheck');
  });
});
