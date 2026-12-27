import { describe, expect, it } from 'vitest';
import {
  DETOUR_ACCESS_CHECKS,
  FRESHNESS_MAX_AGE_DAYS,
} from '../constants/footpathResolution.js';
import { FOOTPATH_SOURCE_CATALOG } from '../data/footpathResolutionCatalog.js';
import {
  FIXTURE_ACTIVE_CONFLICTING_STATUS,
  FIXTURE_CONFLICTING_PAIR,
  FIXTURE_FUTURE_VERIFIED_DATE,
  FIXTURE_INVALID_CALENDAR_DATE,
  FIXTURE_MISSING_FIELDS,
  FIXTURE_STALE_SOURCE,
  FIXTURE_UNAVAILABLE_AUTHORITY,
  FIXTURE_UNSAFE_URL,
  VALID_SYNTHETIC_RECORD,
} from '../data/footpathResolutionFixtures.js';
import {
  computeRecordDiff,
  evaluateFootpathRoutePlan,
  evaluateRecordFreshness,
  generateFootpathSummary,
  getFootpathCatalog,
  ingestFootpathCatalog,
  mapFootpathIssueToAuthorities,
  scanForSensitiveInput,
  searchFootpathRecords,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
  validateSourceRecord,
} from './footpathResolutionEngine.js';

describe('footpathResolutionEngine (#4296)', () => {
  it('validates the bundled multi-state catalog cleanly and collapses exact duplicates', () => {
    const ingested = ingestFootpathCatalog([
      ...FOOTPATH_SOURCE_CATALOG,
      FOOTPATH_SOURCE_CATALOG[0],
    ]);
    expect(ingested).toHaveLength(FOOTPATH_SOURCE_CATALOG.length);
    for (const row of ingested) {
      expect(validateSourceRecord(row).valid).toBe(true);
    }
  });

  it('rejects missing fields, conflicting duplicates, invalid calendar dates, and unsafe URLs using fixtures', () => {
    expect(validateSourceRecord(VALID_SYNTHETIC_RECORD).valid).toBe(true);
    expect(validateSourceRecord(FIXTURE_MISSING_FIELDS).valid).toBe(false);
    expect(validateSourceRecord(FIXTURE_INVALID_CALENDAR_DATE).valid).toBe(false);
    expect(validateSourceRecord(FIXTURE_UNSAFE_URL).valid).toBe(false);
    expect(validateSourceRecord(FIXTURE_UNAVAILABLE_AUTHORITY).valid).toBe(true);

    expect(() => ingestFootpathCatalog(FIXTURE_CONFLICTING_PAIR)).toThrow(/Conflicting duplicate/i);
  });

  it('enforces configurable freshness thresholds and blocks stale, future-dated, conflicting, or missing sources from verified display', () => {
    const refDate = '2026-12-27';

    const freshRes = evaluateRecordFreshness(VALID_SYNTHETIC_RECORD, { referenceDate: refDate });
    expect(freshRes.isStale).toBe(false);
    expect(freshRes.canPresentAsCurrentVerified).toBe(true);

    const staleRes = evaluateRecordFreshness(FIXTURE_STALE_SOURCE, { referenceDate: refDate });
    expect(staleRes.isStale).toBe(true);
    expect(staleRes.maxAgeDays).toBe(FRESHNESS_MAX_AGE_DAYS.grievance_helpline);
    expect(staleRes.canPresentAsCurrentVerified).toBe(false);

    const customStrict = evaluateRecordFreshness(VALID_SYNTHETIC_RECORD, {
      referenceDate: refDate,
      freshnessMaxAgeDays: { ...FRESHNESS_MAX_AGE_DAYS, encroachment_sop: 3 },
    });
    expect(customStrict.isStale).toBe(true);
    expect(customStrict.canPresentAsCurrentVerified).toBe(false);

    const futureRes = evaluateRecordFreshness(FIXTURE_FUTURE_VERIFIED_DATE, { referenceDate: refDate });
    expect(futureRes.isFutureDated).toBe(true);
    expect(futureRes.canPresentAsCurrentVerified).toBe(false);

    const conflictRes = evaluateRecordFreshness(FIXTURE_ACTIVE_CONFLICTING_STATUS, { referenceDate: refDate });
    expect(conflictRes.canPresentAsCurrentVerified).toBe(false);

    const unavailableRes = evaluateRecordFreshness(FIXTURE_UNAVAILABLE_AUTHORITY, { referenceDate: refDate });
    expect(unavailableRes.canPresentAsCurrentVerified).toBe(false);
  });

  it('separates all 5 authority tiers and flags unlisted jurisdictions without inventing channels', () => {
    const catalog = getFootpathCatalog({ referenceDate: '2026-12-27' });

    const chennaiMap = mapFootpathIssueToAuthorities(
      { state: 'Tamil Nadu', roadOwner: 'municipal', issueType: 'blocked_footpath_encroachment' },
      catalog
    );
    expect(chennaiMap.tiers).toHaveLength(5);
    expect(chennaiMap.tiers.find((t) => t.level === 'municipal').appliesNow).toBe(true);
    expect(chennaiMap.tiers.find((t) => t.level === 'municipal').linkedRecord.id).toBe('FPR-TN-GCC-009');
    expect(chennaiMap.tiers.find((t) => t.level === 'district').availability).toBe('missing');

    const highwayMap = mapFootpathIssueToAuthorities(
      { state: 'Maharashtra', roadOwner: 'national_highway', issueType: 'unsafe_crossing_or_detour' },
      catalog
    );
    expect(highwayMap.tiers.find((t) => t.level === 'central').appliesNow).toBe(true);
    expect(highwayMap.tiers.find((t) => t.level === 'municipal').appliesNow).toBe(false);

    const unlistedMap = mapFootpathIssueToAuthorities(
      { state: 'Other / Unlisted State or UT', roadOwner: 'municipal', issueType: 'blocked_footpath_encroachment' },
      catalog
    );
    expect(unlistedMap.isKnownState).toBe(false);
    expect(unlistedMap.tiers.find((t) => t.level === 'municipal').availability).toBe('unlisted_state');
  });

  it('performs deterministic search across plain-language phrases, locations, categories, and record IDs', () => {
    const catalog = getFootpathCatalog({ referenceDate: '2026-12-27' });

    const byPhrase = searchFootpathRecords(catalog, { query: 'wheelchair', state: 'Tamil Nadu' });
    expect(byPhrase.items.length).toBeGreaterThan(0);
    expect(byPhrase.rankingExplanation).toContain('Ordered deterministically');

    const byId = searchFootpathRecords(catalog, { query: 'FPR-MH-BMC-007' });
    expect(byId.items[0].id).toBe('FPR-MH-BMC-007');

    const byIdField = searchFootpathRecords(catalog, { recordId: 'FPR-KA-DULT' });
    expect(byIdField.items.map((r) => r.id)).toEqual(['FPR-KA-DULT-013']);
  });

  it('evaluates schematic links, detour checks, date conflicts, and PII rules accurately', () => {
    const candidate = evaluateFootpathRoutePlan(
      {
        roadOwner: 'municipal',
        mobilityNeed: 'wheelchair_or_wheeled',
        ab: 'Passage observed',
        bc: 'Blocked ramp',
        cd: 'Passage observed',
        ae: 'Passage observed',
        ed: 'Passage observed',
        detourChecks: [...DETOUR_ACCESS_CHECKS],
        progress: 'Reported',
        observationDate: '2026-12-20',
        reportedDate: '2026-12-21',
        userNotes: 'Curb ramp blocked by rubble near school bus stop.',
      },
      { referenceDate: '2026-12-27' }
    );
    expect(candidate.valid).toBe(true);
    expect(candidate.detourStatus).toBe('candidate_observed');
    expect(candidate.findings.join(' ')).toMatch(/Candidate alternative A → E → D/);

    const interrupted = evaluateFootpathRoutePlan(
      {
        ab: 'Obstruction',
        ae: 'Passage observed',
        ed: 'Steps',
        detourChecks: [...DETOUR_ACCESS_CHECKS],
        progress: 'Still blocked on revisit',
        observationDate: '2026-12-20',
        reportedDate: '2026-12-18',
        recheckedDate: '2026-12-22',
      },
      { referenceDate: '2026-12-27' }
    );
    expect(interrupted.detourStatus).toBe('interrupted');
    expect(interrupted.findings.join(' ')).toContain('Complaint date precedes observation date');

    const futureInvalid = evaluateFootpathRoutePlan(
      { observationDate: '2027-01-15' },
      { referenceDate: '2026-12-27' }
    );
    expect(futureInvalid.valid).toBe(false);

    const piiScan = scanForSensitiveInput('Call 9876543210 or Aadhaar 2345 6789 0123');
    expect(piiScan.hasSensitive).toBe(true);
  });

  it('excludes stale sources from verified summary citations and preserves non-submission notice', () => {
    const catalog = getFootpathCatalog({
      records: [VALID_SYNTHETIC_RECORD, FIXTURE_STALE_SOURCE],
      referenceDate: '2026-12-27',
    });
    const text = generateFootpathSummary({
      caseForm: {
        state: 'Maharashtra',
        roadOwner: 'municipal',
        issueType: 'blocked_footpath_encroachment',
        mobilityNeed: 'wheelchair_or_wheeled',
        ab: 'Passage observed',
        bc: 'Obstruction',
        cd: 'Passage observed',
        ae: 'Unchecked',
        ed: 'Unchecked',
        detourChecks: [],
        evidenceTags: ['Dated observation'],
        progress: 'Preparing',
        observationDate: '2026-12-24',
      },
      catalog,
      checklistItems: [{ id: 'c1', label: 'Checked' }],
      checkedItems: { c1: true },
      generatedDate: '2026-12-27',
    });
    expect(text).toContain('FPR-MH-TEST-901');
    expect(text).not.toContain('FPR-MH-STALE-905');
    expect(text).toContain('never submits municipal, PWD, or government complaints');

    const fullMhCatalog = getFootpathCatalog({ referenceDate: '2026-12-27' });
    const mhSummary = generateFootpathSummary({
      caseForm: {
        state: 'Maharashtra',
        roadOwner: 'municipal',
        issueType: 'blocked_footpath_encroachment',
        mobilityNeed: 'wheelchair_or_wheeled',
        ab: 'Passage observed',
        bc: 'Blocked ramp',
        cd: 'Passage observed',
        ae: 'Passage observed',
        ed: 'Passage observed',
        detourChecks: [...DETOUR_ACCESS_CHECKS],
        evidenceTags: ['Dated observation'],
        progress: 'Preparing',
        observationDate: '2026-12-25',
      },
      catalog: fullMhCatalog,
      checklistItems: [{ id: 'c1', label: 'Checked' }],
      checkedItems: { c1: true },
      generatedDate: '2026-12-27',
    });
    expect(scanForSensitiveInput(mhSummary).hasSensitive).toBe(false);
  });

  it('validates corrections, review transitions, optimistic concurrency, and field diffs', () => {
    const badCorr = validateCorrectionPayload({
      submissionKind: 'source_correction',
      recordId: 'FPR-MH-BMC-006',
      reason: 'broken_official_link',
      note: 'Call me at 9876543210',
    });
    expect(badCorr.valid).toBe(false);

    const goodAppeal = validateCorrectionPayload({
      submissionKind: 'classification_appeal',
      appealTarget: 'authority_mapping',
      reason: 'wrong_jurisdiction_mapping',
      note: 'This stretch is maintained by State PWD rather than municipal ward.',
    });
    expect(goodAppeal.valid).toBe(true);
    expect(goodAppeal.sanitized.recordId).toBe('CASE-CLASSIFICATION');

    const conflict = validateReviewTransition(
      { revision: 2, statusOverride: 'verified' },
      { recordId: 'FPR-MH-BMC-006', action: 'approve', reason: 'Re-checked link', expectedRevision: 1 },
      '2026-12-27T10:00:00Z'
    );
    expect(conflict.conflict).toBe(true);

    const transition = validateReviewTransition(
      { revision: 0, statusOverride: 'partial', correctedUrl: 'https://bbmp.gov.in/' },
      {
        recordId: 'FPR-KA-BBMP-012',
        action: 'correct',
        reason: 'Confirmed updated verified portal link',
        expectedRevision: 0,
        correctedLastVerifiedDate: '2026-12-27',
      },
      '2026-12-27T10:00:00Z'
    );
    expect(transition.valid).toBe(true);
    const diff = computeRecordDiff(
      { statusOverride: 'partial', correctedLastVerifiedDate: '2026-12-25', revision: 0 },
      transition.nextOverlay
    );
    expect(diff.map((d) => d.field)).toContain('verificationStatus');
    expect(diff.map((d) => d.field)).toContain('source.lastVerifiedDate');

    expect(
      validateCorrectionResolution({
        receiptCode: 'FPR-COR-1A2B-3C4D',
        resolution: 'resolved',
        resolutionReason: 'Verified source record updated.',
      }).valid
    ).toBe(true);
  });
});
