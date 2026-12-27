import { describe, expect, it } from 'vitest';
import {
  buildAccountabilitySummary,
  deduplicateSourceRecords,
  evaluateSourceFreshness,
  getStormwaterCatalog,
  ingestSourceRecords,
  mapWorkflowToAuthorities,
  scanForProhibitedPii,
  searchStormwaterSources,
  validateCorrectionPayload,
  validateCorrectionResolution,
  validateEvidenceMetadata,
  validateReviewTransition,
  validateSourceRecord,
} from './stormwaterAccountabilityEngine.js';
import { STORMWATER_SOURCE_CATALOG } from '../data/stormwaterSourceCatalog.js';
import { STORMWATER_EDGE_FIXTURES } from '../data/stormwaterSourceFixtures.js';

const FIXED_NOW = new Date('2026-12-25T05:00:00Z');

describe('stormwaterAccountabilityEngine (#4306)', () => {
  it('validates every record in the bundled multi-state catalog cleanly', () => {
    for (const record of STORMWATER_SOURCE_CATALOG) {
      const result = validateSourceRecord(record, { now: FIXED_NOW });
      expect(result.valid, `Record ${record.id} failed: ${result.errors.join('; ')}`).toBe(true);
    }
  });

  it('rejects missing fields, invalid dates, future dates, and unsafe URLs using fixtures', () => {
    const missing = validateSourceRecord(STORMWATER_EDGE_FIXTURES.missingFieldsRecord, { now: FIXED_NOW });
    expect(missing.valid).toBe(false);
    expect(missing.errors.length).toBeGreaterThanOrEqual(4);

    const badDate = validateSourceRecord(STORMWATER_EDGE_FIXTURES.invalidDateRecord, { now: FIXED_NOW });
    expect(badDate.valid).toBe(false);
    expect(badDate.errors.some((e) => e.includes('publicationDate'))).toBe(true);
    expect(badDate.errors.some((e) => e.includes('lastVerifiedDate'))).toBe(true);

    const badUrl = validateSourceRecord(STORMWATER_EDGE_FIXTURES.unsafeUrlRecord, { now: FIXED_NOW });
    expect(badUrl.valid).toBe(false);
    expect(badUrl.errors.some((e) => e.includes('https://'))).toBe(true);

    const badJurisdiction = validateSourceRecord(STORMWATER_EDGE_FIXTURES.invalidJurisdictionRecord, { now: FIXED_NOW });
    expect(badJurisdiction.valid).toBe(false);
    expect(badJurisdiction.errors.some((e) => e.includes('jurisdiction.scope'))).toBe(true);

    const badMunicipal = validateSourceRecord(
      {
        ...STORMWATER_EDGE_FIXTURES.invalidJurisdictionRecord,
        jurisdiction: {
          ...STORMWATER_EDGE_FIXTURES.invalidJurisdictionRecord.jurisdiction,
          scope: 'municipal',
        },
      },
      { now: FIXED_NOW }
    );
    expect(badMunicipal.valid).toBe(false);
    expect(badMunicipal.errors.some((e) => e.includes('jurisdiction.municipality'))).toBe(true);
    expect(badMunicipal.errors.some((e) => e.includes('jurisdiction.state'))).toBe(true);
  });

  it('validates and deduplicates incoming records at ingestion time without mutating existing catalog', () => {
    const ingest = ingestSourceRecords(
      [
        STORMWATER_SOURCE_CATALOG[0], // duplicate against existing catalog
        STORMWATER_EDGE_FIXTURES.invalidDateRecord, // rejected by validation
        STORMWATER_EDGE_FIXTURES.duplicateBatch[0], // accepted
        STORMWATER_EDGE_FIXTURES.duplicateBatch[1], // duplicate within batch
      ],
      STORMWATER_SOURCE_CATALOG,
      { now: FIXED_NOW }
    );
    expect(ingest.summary).toEqual({
      totalInput: 4,
      acceptedCount: 1,
      rejectedCount: 1,
      duplicateCount: 2,
    });
    expect(ingest.accepted[0].record.id).toBe('FIX-DUP-007');
  });

  it('deduplicates records by stable ID during imports/refreshes', () => {
    const result = deduplicateSourceRecords(STORMWATER_EDGE_FIXTURES.duplicateBatch);
    expect(result.unique).toHaveLength(2);
    expect(result.duplicateCount).toBe(1);
    expect(result.duplicates[0].id).toBe('FIX-DUP-007');
  });

  it('flags stale live rainfall alerts and blocks them from appearing as current verified facts', () => {
    const freshness = evaluateSourceFreshness(STORMWATER_EDGE_FIXTURES.staleLiveAlertRecord, {
      now: FIXED_NOW,
    });
    expect(freshness.isStale).toBe(true);
    expect(freshness.blockedFromVerifiedFact).toBe(true);
    expect(freshness.effectiveVerificationStatus).toBe('unverified');

    const catalog = getStormwaterCatalog({
      records: [STORMWATER_EDGE_FIXTURES.staleLiveAlertRecord],
      now: FIXED_NOW,
    });
    expect(catalog.records[0].canDisplayAsCurrentVerified).toBe(false);
    expect(catalog.staleCount).toBe(1);
  });

  it('preserves explicit conflicting and missing status records instead of guessing', () => {
    const catalog = getStormwaterCatalog({
      records: [
        STORMWATER_EDGE_FIXTURES.conflictingRecord,
        STORMWATER_EDGE_FIXTURES.unavailableAuthorityRecord,
      ],
      now: FIXED_NOW,
    });
    expect(catalog.records[0].freshness.blockedFromVerifiedFact).toBe(true);
    expect(catalog.records[0].verificationStatus).toBe('conflicting');
    expect(catalog.records[1].verificationStatus).toBe('missing');
  });

  it('supports combined search filters with deterministic ordering and match explanations', () => {
    const catalog = getStormwaterCatalog({ now: FIXED_NOW }).records;
    const results = searchStormwaterSources(catalog, {
      query: 'waterlogging',
      state: 'Maharashtra',
      authorityLevel: 'municipal',
    });
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].id).toBe('SW-MH-BMC-007');
    expect(results[0].matchReasons.length).toBeGreaterThan(0);
    expect(results[0].eligibilityNotice).toMatch(/NEVER implies eligibility/i);

    const byId = searchStormwaterSources(catalog, { query: 'SW-DL-MCD-008' });
    expect(byId).toHaveLength(1);
    expect(byId[0].id).toBe('SW-DL-MCD-008');
    expect(byId[0].rankingExplanation).toMatch(/Weighted rank/i);

    const byAuthority = searchStormwaterSources(catalog, {
      localAuthority: 'Brihanmumbai Municipal Corporation',
    });
    expect(byAuthority).toHaveLength(1);
    expect(byAuthority[0].id).toBe('SW-MH-BMC-007');

    // Deterministic sorting across title and lastVerified
    const sortedA = searchStormwaterSources(catalog, { sortBy: 'lastVerified' }).map((r) => r.id);
    const sortedB = searchStormwaterSources([...catalog].reverse(), { sortBy: 'lastVerified' }).map((r) => r.id);
    expect(sortedA).toEqual(sortedB);
  });

  it('maps workflow steps cleanly to resident prep plus all five official authority tiers', () => {
    const localSteps = mapWorkflowToAuthorities({
      state: 'Maharashtra',
      incidentType: 'overflow_network_unconfirmed',
      nearHighwayOrRail: false,
    });
    expect(localSteps[0].authorityLevel).toBe('resident');
    expect(localSteps[0].isOfficialAuthority).toBe(false);
    expect(localSteps.find((s) => s.step === 3)?.authorityLevel).toBe('municipal');
    expect(localSteps.find((s) => s.step === 3)?.note).toMatch(/wastewater|sewer/i);
    for (const tier of ['central', 'state', 'district', 'municipal', 'institutional']) {
      expect(localSteps.some((s) => s.authorityLevel === tier)).toBe(true);
    }

    const highwaySteps = mapWorkflowToAuthorities({
      state: 'Delhi',
      incidentType: 'blocked_stormwater_drain',
      nearHighwayOrRail: true,
    });
    expect(highwaySteps.find((s) => s.step === 3)?.authorityLevel).toBe('institutional');
    for (const tier of ['central', 'state', 'district', 'municipal', 'institutional']) {
      expect(highwaySteps.some((s) => s.authorityLevel === tier)).toBe(true);
    }
  });

  it('detects prohibited PII in drafts and rejects PII-containing correction submissions', () => {
    const pii = STORMWATER_EDGE_FIXTURES.piiIncidentDraft;
    const scan = scanForProhibitedPii(`${pii.landmark} ${pii.description}`);
    expect(scan.hasPii).toBe(true);
    expect(scan.findings.length).toBeGreaterThanOrEqual(5);

    const paymentScan = scanForProhibitedPii(STORMWATER_EDGE_FIXTURES.piiPaymentCredentialsText);
    expect(paymentScan.hasPii).toBe(true);
    expect(paymentScan.findings.some((f) => f.id === 'upi_id')).toBe(true);
    expect(paymentScan.findings.some((f) => f.id === 'payment_card')).toBe(true);
    expect(paymentScan.findings.some((f) => f.id === 'bank_ifsc')).toBe(true);

    const badAppeal = validateCorrectionPayload({
      submissionKind: 'classification_appeal',
      appealTarget: 'invalid_target',
      issueType: 'outdated_authority_or_ward',
      note: 'Appealing authority tier classification.',
    });
    expect(badAppeal.valid).toBe(false);

    const goodAppeal = validateCorrectionPayload({
      submissionKind: 'classification_appeal',
      appealTarget: 'authority_mapping',
      expectedClassification: 'State PWD road drain rather than municipal',
      issueType: 'outdated_authority_or_ward',
      note: 'This stretch is a notified state highway corridor maintained by State PWD.',
    });
    expect(goodAppeal.valid).toBe(true);
    expect(goodAppeal.sanitized.recordId).toBe('AUTO-AUTHORITY_MAPPING');

    const badCorrection = validateCorrectionPayload({
      recordId: 'SW-MH-BMC-007',
      issueType: 'outdated_authority_or_ward',
      note: 'Call me at 9876543210 for details about this drain issue.',
    });
    expect(badCorrection.valid).toBe(false);

    const goodCorrection = validateCorrectionPayload({
      recordId: 'SW-MH-BMC-007',
      issueType: 'outdated_authority_or_ward',
      note: 'Official municipal department link updated on the public portal notice.',
      referenceUrl: 'https://www.mcgm.gov.in/',
    });
    expect(goodCorrection.valid).toBe(true);
  });

  it('validates maintainer review transitions, field diffs, correction resolutions, and catches revision conflicts', () => {
    const target = STORMWATER_SOURCE_CATALOG[0];
    const conflict = validateReviewTransition({
      record: target,
      action: 'approve',
      reason: 'Re-checked official portal page.',
      currentRevision: 2,
      expectedRevision: 1,
      now: FIXED_NOW,
    });
    expect(conflict.valid).toBe(false);
    expect(conflict.statusCode).toBe(409);

    const updated = validateReviewTransition({
      record: target,
      action: 'approve',
      reason: 'Verified updated portal URL and verified date.',
      currentRevision: 2,
      expectedRevision: 2,
      correctedFields: { url: 'https://ndma.gov.in/en/urban-floods', fees: 'No fee' },
      now: FIXED_NOW,
    });
    expect(updated.valid).toBe(true);
    expect(updated.changes.some((c) => c.field === 'url')).toBe(true);
    expect(updated.update.url).toBe('https://ndma.gov.in/en/urban-floods');

    const retired = validateReviewTransition({
      record: target,
      action: 'retire',
      reason: 'Superseded by new official portal circular.',
      currentRevision: 2,
      expectedRevision: 2,
      now: FIXED_NOW,
    });
    expect(retired.valid).toBe(true);
    expect(retired.update.verificationStatus).toBe('retired');
    expect(retired.update.revision).toBe(3);

    expect(validateCorrectionResolution({ resolution: 'accepted_updated', reason: 'Updated source URL.' }).valid).toBe(true);
    expect(validateCorrectionResolution({ resolution: 'unknown', reason: 'Bad' }).valid).toBe(false);
  });

  it('validates evidence file metadata and generates neutral non-submission summary with stale warnings', () => {
    expect(validateEvidenceMetadata({ name: 'hack.exe', mimeType: 'application/octet-stream', size: 100 }).valid).toBe(false);
    expect(validateEvidenceMetadata({ name: 'huge.png', mimeType: 'image/png', size: 9 * 1024 * 1024 }).valid).toBe(false);
    expect(validateEvidenceMetadata({ name: 'drain.png', mimeType: 'image/png', size: 2048 }).valid).toBe(true);

    const staleCatalogItem = getStormwaterCatalog({
      records: [STORMWATER_EDGE_FIXTURES.staleLiveAlertRecord],
      now: FIXED_NOW,
    }).records[0];

    const summary = buildAccountabilitySummary(
      {
        incidentType: 'blocked_stormwater_drain',
        state: 'Karnataka',
        city: 'Bengaluru',
        landmark: 'Service lane near public bus shelter',
        description: 'Grate obstructed by leaves and silt after rain.',
      },
      [{ name: 'drain.png', category: 'blocked_drain_photo', metadataStripped: true }],
      [STORMWATER_SOURCE_CATALOG[0], staleCatalogItem]
    );
    expect(summary).toContain('NOT SUBMITTED TO ANY GOVERNMENT AUTHORITY');
    expect(summary).toContain('SW-NAT-NDMA-001');
    expect(summary).toContain('EXIF/GPS stripped locally');
    expect(summary).toContain('[STALE — DO NOT TREAT AS CURRENT VERIFIED FACT]');
  });
});
