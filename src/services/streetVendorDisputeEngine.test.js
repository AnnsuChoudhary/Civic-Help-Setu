import { describe, expect, it } from 'vitest';
import { VENDOR_DISPUTE_SOURCE_CATALOG } from '../data/streetVendorDisputeCatalog.js';
import {
  INVALID_RECORD_FIXTURES,
  SAMPLE_CONFLICTING_PLAN_INPUT,
  VALID_SYNTHETIC_SOURCE_RECORD,
} from '../data/streetVendorDisputeFixtures.js';
import {
  computeVendorRecordDiff,
  evaluateRecordFreshness,
  evaluateVendorDisputePlan,
  generateVendorDisputeSummary,
  getVendorDisputeCatalog,
  importVendorCatalogBatch,
  scanForSensitiveInput,
  searchVendorRecords,
  validateCorrectionPayload,
  validateReviewTransition,
  validateVendorCatalogRecord,
} from './streetVendorDisputeEngine.js';

describe('streetVendorDisputeEngine (#4334)', () => {
  it('validates every record in the multi-state catalog including cross-record references', () => {
    const knownIds = new Set(VENDOR_DISPUTE_SOURCE_CATALOG.map((r) => r.id));
    for (const record of VENDOR_DISPUTE_SOURCE_CATALOG) {
      const check = validateVendorCatalogRecord(record, knownIds);
      expect(check.valid, `${record.id}: ${check.errors.join('; ')}`).toBe(true);
    }
  });

  it('rejects missing fields, invalid URLs, invalid calendar dates, future dates, and broken references', () => {
    const knownIds = new Set(VENDOR_DISPUTE_SOURCE_CATALOG.map((r) => r.id));
    expect(validateVendorCatalogRecord(INVALID_RECORD_FIXTURES.missingRequiredFields).valid).toBe(false);
    expect(validateVendorCatalogRecord(INVALID_RECORD_FIXTURES.invalidUrlProtocol).valid).toBe(false);
    expect(validateVendorCatalogRecord(INVALID_RECORD_FIXTURES.invalidCalendarDate).valid).toBe(false);
    expect(validateVendorCatalogRecord(INVALID_RECORD_FIXTURES.brokenCrossReference, knownIds).valid).toBe(false);
    expect(validateVendorCatalogRecord(INVALID_RECORD_FIXTURES.effectiveBeforePublication).valid).toBe(false);

    const futureFresh = evaluateRecordFreshness(
      INVALID_RECORD_FIXTURES.futureVerifiedDate,
      '2026-12-28'
    );
    expect(futureFresh.isStale).toBe(true);
    expect(futureFresh.freshnessState).toBe('future_date');
  });

  it('performs idempotent imports and blocks conflicting duplicate IDs and URL collisions', () => {
    const first = importVendorCatalogBatch(VENDOR_DISPUTE_SOURCE_CATALOG, [
      VALID_SYNTHETIC_SOURCE_RECORD,
    ]);
    expect(first.imported).toHaveLength(1);
    expect(first.rejected).toHaveLength(0);

    // Repeating identical record skips idempotently
    const second = importVendorCatalogBatch(first.catalog, [VALID_SYNTHETIC_SOURCE_RECORD]);
    expect(second.imported).toHaveLength(0);
    expect(second.skippedIdempotent).toHaveLength(1);
    expect(second.rejected).toHaveLength(0);

    // Modifying content on same ID without version bump is rejected
    const conflict = importVendorCatalogBatch(first.catalog, [
      { ...VALID_SYNTHETIC_SOURCE_RECORD, officialRequirement: 'Altered text' },
    ]);
    expect(conflict.rejected).toHaveLength(1);

    // Duplicate URL in identical jurisdiction scope under new ID is rejected
    const dupUrl = importVendorCatalogBatch(first.catalog, [
      { ...VALID_SYNTHETIC_SOURCE_RECORD, id: 'SVD-TEST-ULB-999' },
    ]);
    expect(dupUrl.rejected).toHaveLength(1);
  });

  it('prevents stale, missing, conflicting, uncertain, and unsupported records from showing as verified current', () => {
    const catalog = getVendorDisputeCatalog({ referenceDate: '2026-12-28' });
    const ndmcMinutes = catalog.find((r) => r.id === 'SVD-DL-NDMC-010');
    const distGrc = catalog.find((r) => r.id === 'SVD-DIST-GRC-019');
    const svanidhi = catalog.find((r) => r.id === 'SVD-IN-SVN-004');
    const specialZone = catalog.find((r) => r.id === 'SVD-TVC-INST-020');
    const centralAct = catalog.find((r) => r.id === 'SVD-IN-SVA-001');

    expect(ndmcMinutes.freshness.isStale).toBe(true);
    expect(ndmcMinutes.canPresentAsCurrentVerified).toBe(false);
    expect(distGrc.canPresentAsCurrentVerified).toBe(false);
    expect(svanidhi.canPresentAsCurrentVerified).toBe(false);
    expect(specialZone.canPresentAsCurrentVerified).toBe(false);
    expect(centralAct.canPresentAsCurrentVerified).toBe(true);
  });

  it('maps 5 separated authority tiers, flags conflicts neutrally, and warns for unlisted states', () => {
    const evalRes = evaluateVendorDisputePlan(SAMPLE_CONFLICTING_PLAN_INPUT);
    expect(evalRes.conflicts.some((c) => c.includes('Date conflict noted for verification'))).toBe(true);
    expect(evalRes.conflicts.some((c) => c.includes('Notice timeline check'))).toBe(true);
    expect(evalRes.observations.some((o) => o.includes('PM SVANidhi LoR / loan documentation'))).toBe(true);
    expect(evalRes.authorityMap.warnings.some((w) => w.includes('MCD, NDMC, and Delhi Cantonment'))).toBe(true);
    expect(evalRes.authorityMap.stepAuthorityMap).toHaveLength(4);
    expect(evalRes.authorityMap.byLevel.central.length).toBeGreaterThan(0);
    expect(evalRes.authorityMap.byLevel.district.length).toBeGreaterThan(0);

    const unlisted = evaluateVendorDisputePlan({ state: 'Goa' });
    expect(unlisted.authorityMap.isUnlistedState).toBe(true);
    expect(unlisted.authorityMap.warnings.some((w) => w.includes('never substitute another state'))).toBe(true);
  });

  it('supports combined filters, deterministic sorting, synonym search, and match explanations without eligibility inference', () => {
    const catalog = getVendorDisputeCatalog({ referenceDate: '2026-12-28' });
    const res = searchVendorRecords(catalog, {
      query: 'missed',
      state: 'Delhi',
      sortBy: 'id_asc',
    });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.items.some((r) => r.id === 'SVD-DL-MCD-008')).toBe(true);
    expect(res.items[0].matchReasons.length).toBeGreaterThan(0);
    expect(res.rankingExplanation).toContain('Never infers eligibility');
  });

  it('preserves verified vs stale/unverified source separation and labels user notes as unverified in exports', () => {
    const evalRes = evaluateVendorDisputePlan(SAMPLE_CONFLICTING_PLAN_INPUT);
    const summary = generateVendorDisputeSummary(evalRes, SAMPLE_CONFLICTING_PLAN_INPUT, {
      generatedAt: '2026-12-28T10:00:00Z',
    });
    expect(summary).toContain('USER-ENTERED PRIVATE NOTES (UNVERIFIED OBSERVATION)');
    expect(summary).toContain('VERIFIED CURRENT OFFICIAL SOURCES');
    expect(summary).toContain('STALE, CONFLICTING, UNCERTAIN, OR UNAVAILABLE REFERENCES');
    expect(summary).toContain('SVD-IN-SVA-001');
    expect(summary).toContain('SVD-DL-NDMC-010');
  });

  it('validates PII screening, correction payloads, and approve/reject/revise/retire review transitions with field diffs', () => {
    expect(scanForSensitiveInput('Contact 9876543210 or 2345 6789 0123').hasSensitiveData).toBe(true);
    expect(scanForSensitiveInput('Ward 14 weekly market notice dated Nov 2026').hasSensitiveData).toBe(false);

    expect(
      validateCorrectionPayload({
        submissionKind: 'source_correction',
        recordId: 'SVD-DL-MCD-008',
        reason: 'broken_official_link',
        note: 'Call me at 9876543210 for updated portal info.',
      }).valid
    ).toBe(false);

    const rev1 = validateReviewTransition(
      null,
      {
        action: 'revise',
        reason: 'Updated portal notice URL per municipal circular.',
        correctedUrl: 'https://mcdonline.nic.in/stvendor/web/citizen/info',
        expectedRevision: 0,
      },
      '2026-12-28T12:00:00Z'
    );
    expect(rev1.valid).toBe(true);
    expect(rev1.nextOverlay.statusOverride).toBe('uncertain');
    expect(rev1.nextOverlay.revision).toBe(1);

    const rejected = validateReviewTransition(
      rev1.nextOverlay,
      { action: 'reject', reason: 'Unconfirmed link reported.', expectedRevision: 1 },
      '2026-12-28T12:05:00Z'
    );
    expect(rejected.valid).toBe(true);
    expect(rejected.nextOverlay.statusOverride).toBe('unverified');

    const retired = validateReviewTransition(
      rejected.nextOverlay,
      { action: 'retire', reason: 'Superseded by 2027 notice.', expectedRevision: 2 },
      '2026-12-28T12:10:00Z'
    );
    expect(retired.valid).toBe(true);
    expect(retired.nextOverlay.statusOverride).toBe('retired');

    const diff = computeVendorRecordDiff(rev1.nextOverlay, retired.nextOverlay);
    expect(diff.some((d) => d.field === 'statusOverride' && d.after === 'retired')).toBe(true);
  });
});
