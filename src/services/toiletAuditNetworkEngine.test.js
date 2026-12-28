import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_LEVELS,
  AUDIT_DIMENSIONS,
  FRESHNESS_TIERS,
  REQUEST_TYPES,
  REVIEW_ACTIONS,
  SORT_OPTIONS,
  TOILET_AUDIT_SCHEMA_VERSION,
  VERIFICATION_STATUS,
} from '../constants/toiletAuditNetwork.js';
import { TOILET_AUDIT_CATALOG_RECORDS } from '../data/toiletAuditNetworkCatalog.js';
import {
  FIXTURE_CONFLICTING_RECORD,
  FIXTURE_DUPLICATE_ID_RECORD,
  FIXTURE_DUPLICATE_LINKED_FACILITY_RECORD,
  FIXTURE_DYNAMIC_MULTI_STATE_RECORD,
  FIXTURE_FUTURE_VERIFIED_DATE_RECORD,
  FIXTURE_INVALID_CALENDAR_DATE_RECORD,
  FIXTURE_INVALID_URL_AND_JURISDICTION_RECORD,
  FIXTURE_MISSING_FIELDS_RECORD,
  FIXTURE_NEAR_DUPLICATE_FACILITY_RECORD,
  FIXTURE_PII_PAYLOADS,
  FIXTURE_PUB_AFTER_VERIFIED_RECORD,
  FIXTURE_STALE_RECORD,
  FIXTURE_UNAVAILABLE_AUTHORITY_QUERY,
  FIXTURE_VALID_RECORD,
} from '../data/toiletAuditFixtures.js';
import { SEED_PUBLIC_TOILETS } from '../data/publicToilets.js';
import {
  STABLE_ID_REGEX,
  buildEditableAuditSummary,
  computeRecordDiff,
  detectSensitiveContent,
  evaluateRecordFreshness,
  getAuditCatalog,
  importAuditRecordBatch,
  mapWorkflowToAuthorities,
  migrateV1FacilityToV2AuditRecord,
  parseStrictIsoDate,
  projectPublicAuditRecord,
  searchAuditRecords,
  validateAuditRecord,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateReviewTransition,
} from './toiletAuditNetworkEngine.js';

const NOW = new Date('2026-12-27T12:00:00Z');

describe('toiletAuditNetworkEngine (#4297 / #4317)', () => {
  it('validates every record in the bundled multi-state catalog with zero duplicates and supports dynamic states', () => {
    const ids = new Set();
    expect(TOILET_AUDIT_CATALOG_RECORDS.length).toBeGreaterThanOrEqual(12);
    for (const record of TOILET_AUDIT_CATALOG_RECORDS) {
      const validation = validateAuditRecord(record, { now: NOW });
      expect(validation.errors, `${record.id}: ${validation.errors.join('; ')}`).toEqual([]);
      expect(validation.valid).toBe(true);
      expect(STABLE_ID_REGEX.test(record.id)).toBe(true);
      expect(ids.has(record.id)).toBe(false);
      ids.add(record.id);
      expect(Array.isArray(record.officialRequirements)).toBe(true);
      expect(Array.isArray(record.explanatoryTips)).toBe(true);
      expect(Array.isArray(record.userObservations)).toBe(true);
      expect(Array.isArray(record.maintainerNotes)).toBe(true);
    }

    // Dynamic multi-state record (Tamil Nadu / GCC) validates without hard-coded state lock-in
    const tnCheck = validateAuditRecord(FIXTURE_DYNAMIC_MULTI_STATE_RECORD, { now: NOW });
    expect(tnCheck.errors).toEqual([]);
    expect(tnCheck.valid).toBe(true);
  });

  it('rejects missing fields, impossible dates, future dates, pub > verified, bad URLs, and invalid jurisdictions', () => {
    expect(validateAuditRecord(FIXTURE_VALID_RECORD, { now: NOW }).valid).toBe(true);

    const missing = validateAuditRecord(FIXTURE_MISSING_FIELDS_RECORD, { now: NOW });
    expect(missing.valid).toBe(false);
    expect(missing.errors.some((e) => e.includes('jurisdiction'))).toBe(true);
    expect(missing.errors.some((e) => e.includes('source.url'))).toBe(true);

    const badDate = validateAuditRecord(FIXTURE_INVALID_CALENDAR_DATE_RECORD, { now: NOW });
    expect(badDate.valid).toBe(false);
    expect(badDate.errors.some((e) => e.includes('lastVerifiedDate'))).toBe(true);
    expect(badDate.errors.some((e) => e.includes('publicationDate'))).toBe(true);

    const futureDate = validateAuditRecord(FIXTURE_FUTURE_VERIFIED_DATE_RECORD, { now: NOW });
    expect(futureDate.valid).toBe(false);
    expect(futureDate.errors.some((e) => e.includes('future'))).toBe(true);

    const pubAfter = validateAuditRecord(FIXTURE_PUB_AFTER_VERIFIED_RECORD, { now: NOW });
    expect(pubAfter.valid).toBe(false);
    expect(pubAfter.errors.some((e) => e.includes('later than'))).toBe(true);

    const badUrl = validateAuditRecord(FIXTURE_INVALID_URL_AND_JURISDICTION_RECORD, { now: NOW });
    expect(badUrl.valid).toBe(false);
    expect(badUrl.errors.some((e) => e.includes('authorityLevel'))).toBe(true);
    expect(badUrl.errors.some((e) => e.includes('jurisdictionCode'))).toBe(true);
    expect(badUrl.errors.some((e) => e.includes('http(s)'))).toBe(true);

    expect(parseStrictIsoDate('2026-02-28')).not.toBeNull();
    expect(parseStrictIsoDate('2026-02-29')).toBeNull();
  });

  it('enforces configurable freshness intervals and prevents stale or conflicting records from presenting as current verified facts', () => {
    const staleEval = evaluateRecordFreshness(FIXTURE_STALE_RECORD, { now: NOW });
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.canPresentAsCurrentVerified).toBe(false);

    // Override interval to 400 days -> no longer stale under custom config
    const customEval = evaluateRecordFreshness(FIXTURE_STALE_RECORD, {
      now: NOW,
      intervalsDays: { [FRESHNESS_TIERS.LIVE_STATUS]: 400 },
    });
    expect(customEval.isStale).toBe(false);
    expect(customEval.canPresentAsCurrentVerified).toBe(true);

    // Tightening interval flags even recent records
    const tightened = evaluateRecordFreshness(FIXTURE_VALID_RECORD, {
      now: NOW,
      intervalsDays: { [FRESHNESS_TIERS.MUNICIPAL_DIRECTORY]: 5 },
    });
    expect(tightened.isStale).toBe(true);
    expect(tightened.canPresentAsCurrentVerified).toBe(false);

    const conflictEval = evaluateRecordFreshness(FIXTURE_CONFLICTING_RECORD, { now: NOW });
    expect(conflictEval.canPresentAsCurrentVerified).toBe(false);
    expect(conflictEval.reason).toContain('Conflicting');

    const futureEval = evaluateRecordFreshness(FIXTURE_FUTURE_VERIFIED_DATE_RECORD, { now: NOW });
    expect(futureEval.isFutureDated).toBe(true);
    expect(futureEval.canPresentAsCurrentVerified).toBe(false);
  });

  it('prevents duplicate IDs, duplicate linkedFacilityId, and near-duplicate facilities during batch imports', () => {
    const batch = importAuditRecordBatch(
      TOILET_AUDIT_CATALOG_RECORDS,
      [
        FIXTURE_VALID_RECORD,
        FIXTURE_DUPLICATE_ID_RECORD,
        FIXTURE_DUPLICATE_LINKED_FACILITY_RECORD,
        FIXTURE_NEAR_DUPLICATE_FACILITY_RECORD,
        FIXTURE_MISSING_FIELDS_RECORD,
      ],
      { now: NOW },
    );

    expect(batch.accepted).toHaveLength(1);
    expect(batch.accepted[0].id).toBe(FIXTURE_VALID_RECORD.id);
    expect(batch.accepted[0].verificationStatus).toBe(VERIFICATION_STATUS.NEEDS_VERIFICATION);
    expect(batch.rejected).toHaveLength(4);
    expect(batch.rejected.map((r) => r.reason)).toEqual(
      expect.arrayContaining([
        'duplicate_id',
        'duplicate_linked_facility',
        'near_duplicate_facility',
        'validation_failed',
      ]),
    );
  });

  it('migrates all legacy v1 facilities to valid v2 candidates flagged needs_verification', () => {
    for (const v1 of SEED_PUBLIC_TOILETS) {
      const migrated = migrateV1FacilityToV2AuditRecord(v1);
      expect(migrated.schemaVersion).toBe(TOILET_AUDIT_SCHEMA_VERSION);
      expect(migrated.migratedFromSchemaVersion).toBe(1);
      expect(migrated.linkedFacilityId).toBe(v1.id);
      expect(migrated.source.publicationDate).toBeNull();
      expect(migrated.verificationStatus).toBe(VERIFICATION_STATUS.NEEDS_VERIFICATION);
      expect(validateAuditRecord(migrated, { now: NOW }).valid, `${v1.id} migration`).toBe(true);
    }
  });

  it('maps workflow steps across all five authority levels and highlights active dimension', () => {
    const steps = mapWorkflowToAuthorities(AUDIT_DIMENSIONS.ACCESSIBILITY);
    const levels = new Set(steps.map((s) => s.authorityLevel));
    expect(levels.has(AUTHORITY_LEVELS.CENTRAL)).toBe(true);
    expect(levels.has(AUTHORITY_LEVELS.STATE)).toBe(true);
    expect(levels.has(AUTHORITY_LEVELS.DISTRICT)).toBe(true);
    expect(levels.has(AUTHORITY_LEVELS.MUNICIPAL)).toBe(true);
    expect(levels.has(AUTHORITY_LEVELS.INSTITUTIONAL)).toBe(true);
    expect(steps.some((s) => s.highlighted)).toBe(true);
  });

  it('supports plain-language, authority, location, category, and ID search with ranking explanation and unavailable fallback', () => {
    const catalog = getAuditCatalog({ now: NOW });

    const byId = searchAuditRecords(catalog, { query: 'PTA-IN-MOHUA-001', now: NOW });
    expect(byId[0].record.id).toBe('PTA-IN-MOHUA-001');
    expect(byId[0].matchedFields).toContain('id (exact +120)');
    expect(byId[0].rankingExplanation).toContain('weighted match score');
    expect(byId[0].matchDisclaimer).toContain('does not confirm');

    const byPhrase = searchAuditRecords(catalog, { query: 'wheelchair ramp', state: 'Karnataka', now: NOW });
    expect(byPhrase.length).toBeGreaterThan(0);
    expect(byPhrase.every((r) => r.record.jurisdiction.state === 'Karnataka')).toBe(true);

    const staleOnly = searchAuditRecords(catalog, { freshnessFilter: 'stale_only', now: NOW });
    expect(staleOnly.some((r) => r.record.id === 'PTA-MH-BMC-001')).toBe(true);
    const staleEntry = staleOnly.find((r) => r.record.id === 'PTA-MH-BMC-001');
    expect(staleEntry.record.auditDimensions.opening_status.staleNotice).toContain('Stale historical value');

    const verifiedOnly = searchAuditRecords(catalog, { freshnessFilter: 'current_verified', now: NOW });
    expect(verifiedOnly.some((r) => r.record.id === 'PTA-MH-BMC-001')).toBe(false);
    expect(verifiedOnly.some((r) => r.record.id === 'PTA-KA-BBMP-001')).toBe(false);

    const unavailable = searchAuditRecords(catalog, {
      query: FIXTURE_UNAVAILABLE_AUTHORITY_QUERY.query,
      state: FIXTURE_UNAVAILABLE_AUTHORITY_QUERY.state,
      now: NOW,
    });
    expect(unavailable).toHaveLength(0);

    const sortedId = searchAuditRecords(catalog, { sortBy: SORT_OPTIONS.ID_ASC, now: NOW });
    for (let i = 1; i < sortedId.length; i += 1) {
      expect(sortedId[i - 1].record.id.localeCompare(sortedId[i].record.id)).toBeLessThanOrEqual(0);
    }
  });

  it('strips internal/private fields in public projections and rejects PII payloads', () => {
    const raw = {
      ...FIXTURE_VALID_RECORD,
      internalNotes: 'secret',
      privateStaffContacts: ['9999999999'],
      reporterName: 'Alice',
      userLocationHistory: [{ lat: 12, lng: 77 }],
      rawBytes: new Uint8Array([1, 2, 3]),
    };
    const projected = projectPublicAuditRecord(raw, { now: NOW });
    expect(projected.privateStaffContacts).toBeUndefined();
    expect(projected.internalNotes).toBeUndefined();
    expect(projected.reporterName).toBeUndefined();
    expect(projected.userLocationHistory).toBeUndefined();
    expect(projected.rawBytes).toBeUndefined();

    for (const sample of FIXTURE_PII_PAYLOADS) {
      expect(detectSensitiveContent(sample).length, `Expected PII hit for: ${sample}`).toBeGreaterThan(0);
    }
    expect(detectSensitiveContent('Tap inside accessible stall had low pressure at 10:15 AM.')).toEqual([]);
  });

  it('validates zero-PII corrections, automated-classification appeals, review diffs, and editable summary', () => {
    expect(validateCorrectionPayload({
      requestType: REQUEST_TYPES.CORRECTION,
      recordId: 'PTA-KA-BBMP-001',
      reasonCode: 'conflicting_official_circular',
      summary: 'Portal notice shows updated municipal complaint destination link.',
      referenceUrl: 'https://bbmp.gov.in/',
    }).valid).toBe(true);

    const appeal = validateCorrectionPayload({
      requestType: REQUEST_TYPES.CLASSIFICATION_APPEAL,
      appealTarget: 'freshness_classification',
      recordId: '',
      reasonCode: 'stale_classification_dispute',
      summary: 'Live closure status notice should remain under 7-day threshold.',
    });
    expect(appeal.valid).toBe(true);
    expect(appeal.sanitized.recordId).toBe('AUTOMATED-CLASSIFICATION');

    expect(validateCorrectionPayload({
      recordId: 'PTA-KA-BBMP-001',
      reasonCode: 'stale_source_url',
      summary: 'Call me at 9876543210 for updated portal link please.',
    }).valid).toBe(false);

    expect(validateCorrectionPayload({
      recordId: 'PTA-KA-BBMP-001',
      reasonCode: 'stale_source_url',
      summary: 'Valid factual summary text here',
      website_trap: 'spam',
    }).valid).toBe(false);

    expect(validateReviewTransition({
      currentStatus: VERIFICATION_STATUS.VERIFIED,
      action: REVIEW_ACTIONS.APPROVE,
      reason: 'Already verified record.',
      now: NOW,
    }).valid).toBe(false);

    const corrected = validateReviewTransition({
      currentStatus: VERIFICATION_STATUS.CONFLICTING,
      action: REVIEW_ACTIONS.CORRECT,
      reason: 'Confirmed active portal URL and fee notice directly on BBMP portal.',
      lastVerifiedDate: '2026-12-20',
      correctedUrl: 'https://bbmp.gov.in/',
      correctedFees: 'Free (confirmed on posted BBMP board)',
      now: NOW,
    });
    expect(corrected.valid).toBe(true);
    expect(corrected.nextStatus).toBe(VERIFICATION_STATUS.VERIFIED);

    expect(validateReviewTransition({
      currentStatus: VERIFICATION_STATUS.CONFLICTING,
      action: REVIEW_ACTIONS.APPROVE,
      reason: 'Rejecting future date relative to injected clock.',
      lastVerifiedDate: '2026-12-29',
      now: NOW,
    }).valid).toBe(false);

    const diff = computeRecordDiff(
      { status: 'conflicting', revision: 1, correctedUrl: null },
      { status: 'verified', revision: 2, correctedUrl: 'https://bbmp.gov.in/' },
    );
    expect(diff).toEqual([
      { field: 'status', from: 'conflicting', to: 'verified' },
      { field: 'revision', from: 1, to: 2 },
      { field: 'correctedUrl', from: null, to: 'https://bbmp.gov.in/' },
    ]);

    expect(validateCorrectionResolution({
      receiptCode: 'PTA-COR-A1B2-C3D4-E5F6',
      resolution: 'resolved',
      reason: 'Updated official URL from BBMP circular.',
    }).valid).toBe(true);

    const catalog = getAuditCatalog({ now: NOW });
    const summary = buildEditableAuditSummary({
      record: catalog.find((r) => r.id === 'PTA-IN-MOHUA-001'),
      issueCategory: AUDIT_DIMENSIONS.WATER,
      observationDate: '2026-12-27',
      checkedItems: ['chk-water-running'],
      observationNotes: 'Tap in stall 1 had no water pressure at 10:00.',
      evidenceInventory: [{
        sanitizedName: 'sanitized-evidence.jpg',
        mimeType: 'image/jpeg',
        byteLength: 2048,
        metadataNotice: 'EXIF stripped locally.',
      }],
      now: NOW,
    });
    expect(summary).toContain('NOT been submitted');
    expect(summary).toContain('PTA-IN-MOHUA-001');
    expect(summary).toContain('https://sbmurban.org/');
    expect(summary).toContain('sanitized-evidence.jpg');
    expect(summary).toContain('Water & handwashing');
  });
});
