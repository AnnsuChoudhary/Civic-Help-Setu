import { describe, it, expect } from 'vitest';
import {
  formatVerificationDate,
  evaluateServiceSourceReview,
  validateServiceSourceReviewTransition,
  SERVICE_SOURCE_REVIEW_STATES,
  getVerificationFreshness,
  inspectOfficialSource,
  getServiceSourceMetadata,
} from './sourceVerificationService';

describe('sourceVerificationService - Official Sources & Verification Suite', () => {
  describe('Date formatting: formatVerificationDate', () => {
    it('formats ISO date strings consistently into readable month, day, year', () => {
      expect(formatVerificationDate('2023-10-01')).toBe('October 1, 2023');
      expect(formatVerificationDate('2026-05-15T00:00:00.000Z')).toBe('May 15, 2026');
    });

    it('returns null for missing, null, or undefined dates without error', () => {
      expect(formatVerificationDate(null)).toBeNull();
      expect(formatVerificationDate(undefined)).toBeNull();
      expect(formatVerificationDate('')).toBeNull();
    });

    it('returns null for unparseable date strings', () => {
      expect(formatVerificationDate('invalid-date-format')).toBeNull();
      expect(formatVerificationDate(12345678901234567890)).toBeNull();
    });
  });

  describe('Verification freshness: getVerificationFreshness', () => {
    it('returns unverified status for null or empty date', () => {
      const res = getVerificationFreshness(null);
      expect(res.status).toBe('unverified');
      expect(res.label).toBe('Audit Due');
    });

    it('returns recent status for date within 90 days', () => {
      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 10);
      const res = getVerificationFreshness(recentDate.toISOString());
      expect(res.status).toBe('recent');
      expect(res.label).toBe('Verified Fresh');
    });

    it('returns overdue status for dates older than 365 days', () => {
      const res = getVerificationFreshness('2022-01-01');
      expect(res.status).toBe('overdue');
      expect(res.label).toBe('Annual Audit Due');
    });
  });

  describe('Source inspection: inspectOfficialSource', () => {
    it('accurately identifies authorized government domains', () => {
      const govSource = {
        name: 'UIDAI Portal',
        url: 'https://uidai.gov.in/ecosystem',
        verified: true,
      };

      const res = inspectOfficialSource(govSource);
      expect(res.isValid).toBe(true);
      expect(res.isGovDomain).toBe(true);
      expect(res.domain).toBe('uidai.gov.in');
      expect(res.name).toBe('UIDAI Portal');
      expect(res.cleanUrl).toBe('https://uidai.gov.in/ecosystem');
    });

    it('handles non-gov domains safely', () => {
      const externalSource = {
        name: 'Civic Help Center',
        url: 'https://civichelp.org/faq',
      };

      const res = inspectOfficialSource(externalSource);
      expect(res.isValid).toBe(true);
      expect(res.isGovDomain).toBe(false);
      expect(res.domain).toBe('civichelp.org');
    });

    it('rejects unsafe or invalid URLs', () => {
      const unsafeSource = {
        name: 'Hacked Link',
        url: 'javascript:alert(1)',
      };

      const res = inspectOfficialSource(unsafeSource);
      expect(res.isValid).toBe(false);
      expect(res.cleanUrl).toBe('');
    });

    it('gracefully handles missing or malformed source objects', () => {
      expect(inspectOfficialSource(null).isValid).toBe(false);
      expect(inspectOfficialSource(undefined).isValid).toBe(false);
      expect(inspectOfficialSource({}).isValid).toBe(false);
    });
  });

  describe('Service source metadata aggregation: getServiceSourceMetadata', () => {
    it('aggregates valid sources and formatted date for complete service', () => {
      const mockService = {
        id: 'pan-card',
        name: 'PAN Card',
        lastVerified: '2023-11-15',
        officialSources: [
          { name: 'Protean NSDL Portal', url: 'https://onlineservices.protean-tin.com', verified: true },
          { name: 'Income Tax e-Filing', url: 'https://eportal.incometax.gov.in', verified: true },
        ],
      };

      const meta = getServiceSourceMetadata(mockService);
      expect(meta.hasSources).toBe(true);
      expect(meta.sources).toHaveLength(2);
      expect(meta.sources[1].isGovDomain).toBe(true);
      expect(meta.formattedLastVerified).toBe('November 15, 2023');
      expect(meta.freshness).toBeDefined();
    });

    it('handles service with missing officialSources or lastVerified without crashing', () => {
      const emptyService = {
        id: 'legacy-service',
        name: 'Legacy Service',
      };

      const meta = getServiceSourceMetadata(emptyService);
      expect(meta.hasSources).toBe(false);
      expect(meta.sources).toHaveLength(0);
      expect(meta.formattedLastVerified).toBeNull();
      expect(meta.freshness.status).toBe('unverified');
    });

    it('handles null/undefined service safely', () => {
      const meta = getServiceSourceMetadata(null);
      expect(meta.hasSources).toBe(false);
      expect(meta.sources).toHaveLength(0);
      expect(meta.formattedLastVerified).toBeNull();
    });
  });
})
  describe('Service source review workflow', () => {
    it('keeps records pending when no source is linked', () => {
      const result = evaluateServiceSourceReview({ id: 'empty', name: 'Service' });
      expect(result.status).toBe(SERVICE_SOURCE_REVIEW_STATES.PENDING);
      expect(result.requiresHumanReview).toBe(true);
      expect(result.sourceCount).toBe(0);
    });

    it('marks unsafe source URLs as broken rather than verified', () => {
      const result = evaluateServiceSourceReview({
        name: 'Sample',
        shortDescription: 'Description',
        eligibility: [],
        lastVerified: '2026-10-01',
        officialSources: [{ name: 'Bad source', url: 'javascript:alert(1)', verified: true }],
      });
      expect(result.status).toBe(SERVICE_SOURCE_REVIEW_STATES.BROKEN);
      expect(result.brokenSourceCount).toBe(1);
    });

    it('requires a last-checked date and key fields before verification', () => {
      const result = evaluateServiceSourceReview({
        name: 'Sample',
        officialSources: [{ name: 'Official portal', url: 'https://example.gov.in', verified: true }],
      });
      expect(result.status).toBe(SERVICE_SOURCE_REVIEW_STATES.NEEDS_UPDATE);
      expect(result.hasKeyFields).toBe(false);
    });

    it('recognizes a valid source that has explicit verification metadata', () => {
      const result = evaluateServiceSourceReview({
        name: 'Sample',
        shortDescription: 'A recorded service description',
        eligibility: ['Resident'],
        lastVerified: '2026-10-01',
        officialSources: [{ name: 'Department', url: 'https://example.gov.in', verified: true }],
      });
      expect(result.status).toBe(SERVICE_SOURCE_REVIEW_STATES.VERIFIED);
      expect(result.validSourceCount).toBe(1);
      expect(result.sources[0].isGovDomain).toBe(true);
    });

    it('requires reviewer identity, checked date, safe URL and field confirmation to verify', () => {
      const base = {
        reviewer: 'maintainer',
        checkedAt: '2026-12-01',
        sourceUrl: 'https://example.gov.in',
        keyFieldsMatch: true,
      };
      expect(validateServiceSourceReviewTransition('pending-review', 'verified', base).allowed).toBe(true);
      expect(validateServiceSourceReviewTransition('pending-review', 'verified', { ...base, reviewer: '' }).allowed).toBe(false);
      expect(validateServiceSourceReviewTransition('pending-review', 'verified', { ...base, sourceUrl: 'javascript:alert(1)' }).allowed).toBe(false);
      expect(validateServiceSourceReviewTransition('pending-review', 'verified', { ...base, keyFieldsMatch: false }).allowed).toBe(false);
    });

    it('rejects unknown and duplicate state transitions', () => {
      expect(validateServiceSourceReviewTransition('unknown', 'verified').allowed).toBe(false);
      expect(validateServiceSourceReviewTransition('verified', 'verified').allowed).toBe(false);
      expect(validateServiceSourceReviewTransition('pending-review', 'needs-update').allowed).toBe(true);
    });
  });

});
