import { describe, expect, it } from 'vitest';
import { parseServiceReviewDate } from './serviceReviewDate';

describe('parseServiceReviewDate', () => {
  it('formats an existing last-reviewed date', () => {
    const result = parseServiceReviewDate({ lastReviewedAt: '2026-11-18' });
    expect(result.valid).toBe(true);
    expect(result.date).toBeInstanceOf(Date);
    expect(result.label).toContain('Last reviewed:');
  });

  it('supports legacy last-updated metadata keys', () => {
    expect(parseServiceReviewDate({ lastUpdatedAt: '2026-10-01' }).valid).toBe(true);
    expect(parseServiceReviewDate({ lastUpdated: '2026-09-01' }).valid).toBe(true);
  });

  it('does not invent a date when metadata is missing', () => {
    expect(parseServiceReviewDate({})).toEqual({ valid: false, date: null, label: 'Review date not provided' });
  });

  it('rejects invalid date values rather than rendering them as current', () => {
    expect(parseServiceReviewDate({ lastReviewedAt: 'not-a-date' })).toEqual({ valid: false, date: null, label: 'Review date not provided' });
  });

  it('prefers the explicit review date over legacy updated fields', () => {
    const result = parseServiceReviewDate({ lastReviewedAt: '2026-11-18', lastUpdated: '2025-01-01' });
    expect(result.date.getFullYear()).toBe(2026);
  });
  it('returns the fallback for an empty date string', () => {
    expect(parseServiceReviewDate({ lastReviewedAt: '' }).label).toBe('Review date not provided');
  });

  it('does not mutate the service metadata object', () => {
    const service = { lastReviewedAt: '2026-11-18', name: 'Example service' };
    parseServiceReviewDate(service);
    expect(service).toEqual({ lastReviewedAt: '2026-11-18', name: 'Example service' });
  });

  it('rejects impossible calendar dates instead of normalising them', () => {
    expect(parseServiceReviewDate({ lastReviewedAt: '2026-02-30' }).valid).toBe(false);
  });

});