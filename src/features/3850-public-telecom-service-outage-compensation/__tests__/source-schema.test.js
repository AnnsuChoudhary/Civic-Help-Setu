/**
 * # Source Schema Tests (#3850)
 */

import { describe, it, expect } from 'vitest';
import {
  validateSource,
  createSource,
  checkSourceFreshness,
  getStaleWarning,
  getSourceTypeLabel,
  getRegulationTypeLabel,
} from '../data/models/source-schema.js';
import { isSourceFresh, getSourceStaleWarning } from '../data/models/telecom-models.js';

describe('Source Schema Validation', () => {
  it('validates a minimal valid source', () => {
    const validSource = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'regulation',
    };
    const errors = validateSource(validSource);
    expect(errors.length).toBe(0);
  });

  it('rejects source missing required id', () => {
    const source = {
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'regulation',
    };
    const errors = validateSource(source);
    expect(errors).toContain('id is required and must be a non-empty string');
  });

  it('rejects source missing required title', () => {
    const source = {
      id: 'test_001',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'regulation',
    };
    const errors = validateSource(source);
    expect(errors).toContain('title is required and must be a non-empty string');
  });

  it('rejects source with invalid canonicalUrl', () => {
    const source = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'not-a-valid-url',
      effectiveDate: '2024-01-01',
      sourceType: 'regulation',
    };
    const errors = validateSource(source);
    expect(errors).toContain('canonicalUrl is required and must be a valid URI');
  });

  it('rejects source with invalid effectiveDate format', () => {
    const source = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '01-01-2024',
      sourceType: 'regulation',
    };
    const errors = validateSource(source);
    expect(errors).toContain('effectiveDate must be in YYYY-MM-DD format');
  });

  it('accepts source with valid effectiveDate', () => {
    const source = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'regulation',
    };
    const errors = validateSource(source);
    expect(errors.length).toBe(0);
  });

  it('rejects source with invalid sourceType', () => {
    const source = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'invalid_type',
    };
    const errors = validateSource(source);
    expect(errors).toContain(
      'sourceType must be one of: regulation, circular, gazette, policy, guideline, court-order, press-release, trai-order, other'
    );
  });

  it('accepts source with valid TRAI sourceType', () => {
    const source = {
      id: 'test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
      sourceType: 'trai-order',
    };
    const errors = validateSource(source);
    expect(errors.length).toBe(0);
  });
});

describe('Source Creation', () => {
  it('creates a source with default values', () => {
    const source = createSource({
      id: 'src_test_001',
      title: 'Test Source',
      issuingAuthority: 'Test Authority',
      canonicalUrl: 'https://example.com',
      effectiveDate: '2024-01-01',
    });
    expect(source.id).toBeDefined();
    expect(source.title).toBe('Test Source');
    expect(source.issuingAuthority).toBe('Test Authority');
    expect(source.canonicalUrl).toBe('https://example.com');
    expect(source.effectiveDate).toBe('2024-01-01');
    expect(source.verificationStatus).toBe('fresh');
    expect(source.lastVerified).toBeDefined();
    expect(source.version).toBe('1.0.0');
    expect(source.freshnessTtlDays).toBe(365);
    expect(source.regulationType).toBe('trai');
  });

  it('creates a source with custom values', () => {
    const source = createSource({
      id: 'src_custom_001',
      title: 'Custom Source',
      issuingAuthority: 'Custom Authority',
      canonicalUrl: 'https://custom.example.com',
      effectiveDate: '2023-06-15',
      sourceType: 'circular',
      verificationStatus: 'stale',
      reviewerNotes: 'Custom review notes',
      version: '2.0.0',
      freshnessTtlDays: 90,
      regulationType: 'dot',
    });
    expect(source.id).toBe('src_custom_001');
    expect(source.title).toBe('Custom Source');
    expect(source.issuingAuthority).toBe('Custom Authority');
    expect(source.canonicalUrl).toBe('https://custom.example.com');
    expect(source.effectiveDate).toBe('2023-06-15');
    expect(source.sourceType).toBe('circular');
    expect(source.verificationStatus).toBe('stale');
    expect(source.reviewerNotes).toBe('Custom review notes');
    expect(source.version).toBe('2.0.0');
    expect(source.freshnessTtlDays).toBe(90);
    expect(source.regulationType).toBe('dot');
  });
});

describe('Source Freshness', () => {
  const FIXED_NOW = new Date('2026-12-23T10:00:00Z');
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  it('detects fresh source (within TTL)', () => {
    const freshDate = new Date(FIXED_NOW.getTime() - 100 * ONE_DAY_MS); // 100 days ago
    const status = checkSourceFreshness(freshDate.toISOString(), 365, FIXED_NOW);
    expect(status).toBe('fresh');
  });

  it('detects stale source (beyond TTL)', () => {
    const staleDate = new Date(FIXED_NOW.getTime() - 400 * ONE_DAY_MS); // 400 days ago
    const status = checkSourceFreshness(staleDate.toISOString(), 365, FIXED_NOW);
    expect(status).toBe('stale');
  });

  it('detects unverified source (no lastVerified)', () => {
    const status = checkSourceFreshness(null, 365);
    expect(status).toBe('unverified');
  });

  it('detects fresh source at exact TTL boundary', () => {
    const boundaryDate = new Date(FIXED_NOW.getTime() - 365 * ONE_DAY_MS); // Exactly 365 days ago
    const status = checkSourceFreshness(boundaryDate.toISOString(), 365, FIXED_NOW);
    expect(status).toBe('fresh');
  });

  it('detects stale source just beyond TTL boundary', () => {
    const boundaryDate = new Date(FIXED_NOW.getTime() - 366 * ONE_DAY_MS); // 366 days ago
    const status = checkSourceFreshness(boundaryDate.toISOString(), 365, FIXED_NOW);
    expect(status).toBe('stale');
  });
});

describe('Stale Warning Messages', () => {
  const FIXED_NOW = new Date('2026-12-23T10:00:00Z');
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  it('returns empty string for fresh source', () => {
    const freshDate = new Date(FIXED_NOW.getTime() - 50 * ONE_DAY_MS); // 50 days ago
    const warning = getStaleWarning(freshDate.toISOString(), 365, FIXED_NOW);
    expect(warning).toBe('');
  });

  it('returns warning for stale source (years)', () => {
    const staleDate = new Date(FIXED_NOW.getTime() - 2 * 365 * ONE_DAY_MS); // 2 years ago
    const warning = getStaleWarning(staleDate.toISOString(), 365, FIXED_NOW);
    expect(warning).toContain('2 year');
  });

  it('returns warning for stale source (beyond TTL)', () => {
    const staleDate = new Date(FIXED_NOW.getTime() - 400 * ONE_DAY_MS); // 400 days ago
    const warning = getStaleWarning(staleDate.toISOString(), 365, FIXED_NOW);
    expect(warning).toContain('year');
  });
});

describe('Source Type Labels', () => {
  it('returns correct label for regulation', () => {
    expect(getSourceTypeLabel('regulation')).toBe('TRAI Regulation');
  });

  it('returns correct label for circular', () => {
    expect(getSourceTypeLabel('circular')).toBe('TRAI Circular');
  });

  it('returns correct label for guideline', () => {
    expect(getSourceTypeLabel('guideline')).toBe('TRAI Guideline');
  });

  it('returns correct label for operator policy', () => {
    expect(getSourceTypeLabel('policy')).toBe('Telecom Operator Policy');
  });

  it('returns correct label for other', () => {
    expect(getSourceTypeLabel('other')).toBe('Other');
  });

  it('returns fallback for unknown sourceType', () => {
    expect(getSourceTypeLabel('unknown_type')).toBe('unknown_type');
  });
});

describe('Regulation Type Labels', () => {
  it('returns correct label for trai', () => {
    expect(getRegulationTypeLabel('trai')).toBe('TRAI');
  });

  it('returns correct label for dot', () => {
    expect(getRegulationTypeLabel('dot')).toBe('Government');
  });

  it('returns correct label for govt', () => {
    expect(getRegulationTypeLabel('govt')).toBe('Government');
  });

  it('returns correct label for operator', () => {
    expect(getRegulationTypeLabel('operator')).toBe('Operator');
  });

  it('returns fallback for unknown regulationType', () => {
    expect(getRegulationTypeLabel('unknown')).toBe('unknown');
  });
});

describe('Source Freshness Check Integration', () => {
  const FIXED_NOW = new Date('2026-12-23T10:00:00Z');
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  it('isSourceFresh returns true for fresh source', () => {
    const source = {
      lastVerified: new Date(FIXED_NOW.getTime() - 100 * ONE_DAY_MS).toISOString(),
      freshnessTtlDays: 365,
    };
    expect(isSourceFresh(source, FIXED_NOW)).toBe(true);
  });

  it('isSourceFresh returns false for stale source', () => {
    const source = {
      lastVerified: new Date(FIXED_NOW.getTime() - 400 * ONE_DAY_MS).toISOString(),
      freshnessTtlDays: 365,
    };
    expect(isSourceFresh(source, FIXED_NOW)).toBe(false);
  });

  it('isSourceFresh returns false when lastVerified is missing', () => {
    const source = {
      freshnessTtlDays: 365,
    };
    expect(isSourceFresh(source, FIXED_NOW)).toBe(false);
  });

  it('isSourceFresh returns false when source is null', () => {
    expect(isSourceFresh(null, FIXED_NOW)).toBe(false);
  });

  it('isSourceFresh returns false when source lastVerified is null', () => {
    const source = {
      freshnessTtlDays: 365,
      lastVerified: null,
    };
    expect(isSourceFresh(source, FIXED_NOW)).toBe(false);
  });

  it('getSourceStaleWarning returns empty string for fresh source', () => {
    const freshSource = {
      lastVerified: new Date(FIXED_NOW.getTime() - 50 * ONE_DAY_MS).toISOString(),
      freshnessTtlDays: 365,
    };
    expect(getSourceStaleWarning(freshSource, FIXED_NOW)).toBe('');
  });

  it('getSourceStaleWarning returns warning for stale source', () => {
    const staleSource = {
      lastVerified: new Date(FIXED_NOW.getTime() - 400 * ONE_DAY_MS).toISOString(),
      freshnessTtlDays: 365,
    };
    const warning = getSourceStaleWarning(staleSource, FIXED_NOW);
    expect(warning).toContain('year');
  });
});
