import { describe, it, expect } from 'vitest';
import {
  AUTHORITIES_BY_ID,
  CATEGORIES_BY_ID,
  JURISDICTION_PROFILES,
  PUBLIC_WORKS_GLOSSARY,
  RAW_PUBLIC_WORKS_FIXTURES,
  TENDER_STATUSES,
  WORK_ORDER_STATUSES,
  buildAuthorityModel,
  buildCategoryModel,
  buildEffectiveDatesModel,
  buildGeographyModel,
  buildSourceProvenance,
  buildStatusModel,
} from './publicWorksTrackerData.js';
import {
  TRACKER_SUPPORTED_LOCALES,
  getTrackerMessage,
  localeHasFallbacks,
} from './publicWorksTrackerMessages.js';

describe('publicWorksTrackerData reusable models and fixtures (#3827)', () => {
  it('constructs reusable models without inventing missing dates or statuses', () => {
    const auth = buildAuthorityModel({ authorityId: 'a1', name: 'City Works', jurisdictionCode: 'IN-KA' });
    expect(auth.authorityId).toBe('a1');
    expect(auth.jurisdictionCode).toBe('IN-KA');

    const geo = buildGeographyModel({ jurisdictionCode: 'IN-UP', state: 'Uttar Pradesh', district: 'Lucknow' });
    expect(geo.wardLabel).toBe('Ward not specified in source');

    const cat = buildCategoryModel({ categoryId: 'road_resurfacing', label: 'Roads' });
    expect(cat.categoryId).toBe('road_resurfacing');

    const status = buildStatusModel({});
    expect(status.tenderStatus).toBe(TENDER_STATUSES.STATUS_UNKNOWN);
    expect(status.workOrderStatus).toBe(WORK_ORDER_STATUSES.INCOMPLETE_RECORD);

    const dates = buildEffectiveDatesModel({ publicationDate: '2026-08-01', expectedCompletionDate: null });
    expect(dates.publicationDate).toBe('2026-08-01');
    expect(dates.expectedCompletionDate).toBeNull();
    expect(dates.verificationDate).toBeNull();

    const src = buildSourceProvenance({ sourceId: 's1', url: 'https://example.gov.in/n1', publicationDate: '2026-08-01' });
    expect(src.sourceId).toBe('s1');
    expect(src.verificationDate).toBeNull();
  });

  it('ships realistic multi-jurisdiction fixtures with dated sources and supersession history', () => {
    expect(RAW_PUBLIC_WORKS_FIXTURES.length).toBeGreaterThanOrEqual(5);
    const jurisdictions = new Set(RAW_PUBLIC_WORKS_FIXTURES.map((r) => r.geography.jurisdictionCode));
    expect(jurisdictions.has('IN-KA')).toBe(true);
    expect(jurisdictions.has('IN-MH')).toBe(true);
    expect(jurisdictions.has('IN-UP')).toBe(true);
    expect(jurisdictions.has('IN-DL')).toBe(true);

    for (const rec of RAW_PUBLIC_WORKS_FIXTURES) {
      expect(AUTHORITIES_BY_ID[rec.authority.authorityId]).toBeTruthy();
      expect(CATEGORIES_BY_ID[rec.category.categoryId]).toBeTruthy();
      expect(JURISDICTION_PROFILES[rec.geography.jurisdictionCode]).toBeTruthy();
      expect(rec.officialSources.length).toBeGreaterThan(0);
    }

    const amended = RAW_PUBLIC_WORKS_FIXTURES.find((r) => r.projectId === 'PW-KA-BLR-2026-101');
    expect(amended.supersessionHistory.length).toBe(2);
    expect(amended.supersessionHistory[0].status).toBe('superseded');
    expect(amended.supersessionHistory[1].status).toBe('active');
    expect(PUBLIC_WORKS_GLOSSARY.length).toBeGreaterThanOrEqual(5);
  });

  it('provides multilingual messages with transparent fallback for partial locales', () => {
    expect(TRACKER_SUPPORTED_LOCALES).toContain('hi');
    expect(localeHasFallbacks('en')).toBe(false);
    expect(localeHasFallbacks('hi')).toBe(false);
    expect(localeHasFallbacks('ta')).toBe(true);

    const hiTitle = getTrackerMessage('hi', 'page.title');
    expect(hiTitle.isFallback).toBe(false);
    expect(hiTitle.text).toContain('माइलस्टोन');

    const taFallback = getTrackerMessage('ta', 'guardrail.title');
    expect(taFallback.isFallback).toBe(true);
    expect(taFallback.text).toContain('Guardrail');
  });
});
