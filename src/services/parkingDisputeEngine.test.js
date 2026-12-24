import { describe, it, expect } from 'vitest';
import {
  detectDuplicateRecords,
  evaluateParkingReceiptDiscrepancy,
  evaluateSourceFreshness,
  generateDisputeSummary,
  getParkingCatalog,
  importTariffBatch,
  isValidHttpsUrl,
  isValidIsoDate,
  mapIssueToAuthorities,
  scanForSensitiveInput,
  searchParkingRecords,
  validateCorrectionPayload,
  validateEvidenceMetadata,
  validateParkingRecord,
  validateReviewTransition,
} from './parkingDisputeEngine.js';
import { PARKING_TARIFF_CATALOG } from '../data/parkingTariffCatalog.js';
import {
  PARKING_FIXTURE_CONFLICTING,
  PARKING_FIXTURE_DUPLICATE_BATCH,
  PARKING_FIXTURE_INVALID_DATES_AND_URL,
  PARKING_FIXTURE_MISSING_FIELDS,
  PARKING_FIXTURE_STALE_SOURCE,
  PARKING_FIXTURE_UNAVAILABLE_AUTHORITY,
} from '../data/parkingTariffFixtures.js';

describe('parkingDisputeEngine — catalog & validation', () => {
  it('validates every record in the bundled authoritative catalog with zero duplicates', () => {
    expect(PARKING_TARIFF_CATALOG.length).toBeGreaterThanOrEqual(10);
    PARKING_TARIFF_CATALOG.forEach((rec) => {
      const res = validateParkingRecord(rec);
      expect(res.errors, rec.id).toEqual([]);
      expect(res.valid, rec.id).toBe(true);
    });
    expect(detectDuplicateRecords(PARKING_TARIFF_CATALOG)).toEqual([]);
  });

  it('rejects missing required fields fixture', () => {
    const res = validateParkingRecord(PARKING_FIXTURE_MISSING_FIELDS);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('title:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('issuingAuthority:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source.url:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source.lastVerifiedDate:'))).toBe(true);
  });

  it('rejects invalid dates, javascript URLs, bad enumerations, and negative tariffs', () => {
    const res = validateParkingRecord(PARKING_FIXTURE_INVALID_DATES_AND_URL);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('authorityLevel:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('category:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source.url:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source.publicationDate:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('source.lastVerifiedDate:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('hourlyRateInr:'))).toBe(true);
    expect(res.errors.some((e) => e.includes('grievanceDestinations[0].url:'))).toBe(true);
  });

  it('validates ISO dates strictly and blocks impossible calendar dates', () => {
    expect(isValidIsoDate('2026-12-24')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('24-12-2026')).toBe(false);
  });

  it('validates HTTPS URLs strictly and rejects embedded credentials or control chars', () => {
    expect(isValidHttpsUrl('https://ndmc.gov.in')).toBe(true);
    expect(isValidHttpsUrl('http://ndmc.gov.in')).toBe(false);
    expect(isValidHttpsUrl('https://user:pass@ndmc.gov.in')).toBe(false);
    expect(isValidHttpsUrl('javascript:alert(1)')).toBe(false);
  });

  it('prevents duplicate record identifiers during imports and refreshes', () => {
    const batch = importTariffBatch(
      [...PARKING_FIXTURE_DUPLICATE_BATCH, PARKING_FIXTURE_MISSING_FIELDS],
      PARKING_TARIFF_CATALOG
    );
    expect(batch.summary).toEqual({
      total: 4,
      acceptedCount: 2,
      rejectedCount: 1,
      duplicateCount: 1,
    });
    expect(batch.duplicates[0].id).toBe('PRK-DEL-DUP-001');
  });
});

describe('parkingDisputeEngine — freshness & stale gating', () => {
  it('marks stale dynamic tariff records and blocks them from current verified status', () => {
    const freshness = evaluateSourceFreshness(PARKING_FIXTURE_STALE_SOURCE, {
      referenceDate: new Date('2026-12-24T00:00:00Z'),
    });
    expect(freshness.isStale).toBe(true);
    expect(freshness.status).toBe('stale');
    expect(freshness.canPresentAsCurrentVerified).toBe(false);
  });

  it('supports configurable freshness intervals', () => {
    const ndmc = PARKING_TARIFF_CATALOG.find((r) => r.id === 'PRK-DEL-NDMC-001');
    const fresh = evaluateSourceFreshness(ndmc, {
      referenceDate: new Date('2027-01-10T00:00:00Z'),
      customIntervals: { dynamic_tariff: 30 },
    });
    expect(fresh.isStale).toBe(false);
    expect(fresh.canPresentAsCurrentVerified).toBe(true);

    const stale = evaluateSourceFreshness(ndmc, {
      referenceDate: new Date('2027-01-10T00:00:00Z'),
      customIntervals: { dynamic_tariff: 7 },
    });
    expect(stale.isStale).toBe(true);
    expect(stale.canPresentAsCurrentVerified).toBe(false);
  });

  it('flags future verification dates as stale/unverified', () => {
    const futureRec = {
      ...PARKING_FIXTURE_STALE_SOURCE,
      source: { ...PARKING_FIXTURE_STALE_SOURCE.source, lastVerifiedDate: '2029-01-01' },
    };
    const res = evaluateSourceFreshness(futureRec, { referenceDate: new Date('2026-12-24T00:00:00Z') });
    expect(res.status).toBe('future_date');
    expect(res.canPresentAsCurrentVerified).toBe(false);
  });
});

describe('parkingDisputeEngine — authority mapping & discrepancy checks', () => {
  it('maps NDMC overcharge complaints across municipal, operator, central, and district tiers', () => {
    const mapped = mapIssueToAuthorities('overcharge_above_posted', { state: 'Delhi', municipality: 'NDMC' });
    const levels = mapped.steps.map((s) => s.level);
    expect(levels).toContain('municipal');
    expect(levels).toContain('institutional');
    expect(levels).toContain('central');
    expect(levels).toContain('district');
  });

  it('maps unavailable municipalities cleanly without inventing a fake portal', () => {
    const mapped = mapIssueToAuthorities('unposted_rate_board', {
      state: PARKING_FIXTURE_UNAVAILABLE_AUTHORITY.jurisdiction.state,
      municipality: PARKING_FIXTURE_UNAVAILABLE_AUTHORITY.jurisdiction.municipality,
    });
    expect(mapped.steps[0].recordId).toBeNull();
    expect(mapped.steps[0].authority).toContain('verify official portal');
  });

  it('computes neutral discrepancy observation for valid fresh NDMC base rate', () => {
    const ndmc = PARKING_TARIFF_CATALOG.find((r) => r.id === 'PRK-DEL-NDMC-001');
    const res = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 80, durationHours: 2, vehicleType: 'four_wheeler', receiptMode: 'digital_qr_or_app' },
      ndmc,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(res.status).toBe('reported_above_reference');
    expect(res.expectedAmountInr).toBe(40);
    expect(res.differenceInr).toBe(40);
    expect(res.isReportedObservationOnly).toBe(true);
    expect(res.label).toContain('observation only');
  });

  it('applies daily cap on NDMC base surface parking', () => {
    const ndmc = PARKING_TARIFF_CATALOG.find((r) => r.id === 'PRK-DEL-NDMC-001');
    const res = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 100, durationHours: 8, vehicleType: 'four_wheeler' },
      ndmc,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(res.expectedAmountInr).toBe(100);
    expect(res.status).toBe('matches_reference');
  });

  it('refuses confident comparison when source is stale, conflicting, or GRAP surge is active', () => {
    const staleRes = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 100, durationHours: 2, vehicleType: 'four_wheeler' },
      PARKING_FIXTURE_STALE_SOURCE,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(staleRes.status).toBe('unverified_no_rate');
    expect(staleRes.warnings.some((w) => w.includes('stale'))).toBe(true);

    const conflictRes = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 100, durationHours: 2, vehicleType: 'four_wheeler' },
      PARKING_FIXTURE_CONFLICTING,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(conflictRes.status).toBe('unverified_no_rate');
    expect(conflictRes.warnings.some((w) => w.includes('conflicting'))).toBe(true);

    const ndmc = PARKING_TARIFF_CATALOG.find((r) => r.id === 'PRK-DEL-NDMC-001');
    const grapRes = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 80, durationHours: 2, vehicleType: 'four_wheeler', grapActiveConfirmed: true },
      ndmc,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(grapRes.status).toBe('unverified_no_rate');
    expect(grapRes.warnings.some((w) => w.includes('GRAP'))).toBe(true);
  });

  it('falls back to user-entered posted rate when lot tariff is variable_by_lot', () => {
    const mcd = PARKING_TARIFF_CATALOG.find((r) => r.id === 'PRK-DEL-MCD-001');
    const res = evaluateParkingReceiptDiscrepancy(
      { amountPaidInr: 60, durationHours: 1.5, postedHourlyRateInr: 20, vehicleType: 'four_wheeler' },
      mcd,
      { referenceDate: new Date('2026-12-25T00:00:00Z') }
    );
    expect(res.comparisonBasis).toBe('user_entered_posted_board');
    expect(res.expectedAmountInr).toBe(40);
    expect(res.differenceInr).toBe(20);
  });

  it('rejects negative amounts and invalid durations cleanly', () => {
    expect(evaluateParkingReceiptDiscrepancy({ amountPaidInr: -5, durationHours: 2 }).status).toBe('invalid_input');
    expect(evaluateParkingReceiptDiscrepancy({ amountPaidInr: 50, durationHours: 0 }).status).toBe('invalid_input');
  });
});

describe('parkingDisputeEngine — search, PII scanning, summary & payloads', () => {
  it('searches by record ID, authority, city, and phrase with match explanations', () => {
    const catalog = getParkingCatalog({ referenceDate: new Date('2026-12-25T00:00:00Z') });
    const byId = searchParkingRecords(catalog, { query: 'PRK-IN-NCH-001' });
    expect(byId[0].record.id).toBe('PRK-IN-NCH-001');
    expect(byId[0].matchExplanation).toContain('Record ID');
    expect(byId[0].matchExplanation).toContain('does not establish eligibility');

    const filtered = searchParkingRecords(catalog, {
      authorityLevel: 'municipal',
      state: 'Delhi',
      sortBy: 'id_asc',
    });
    expect(filtered.map((x) => x.record.id)).toEqual(['PRK-DEL-MCD-001', 'PRK-DEL-NDMC-001']);
  });

  it('excludes retired records by default', () => {
    const catalog = getParkingCatalog({
      reviewOverlay: { 'PRK-DEL-NDMC-001': { state: 'retired', revision: 1 } },
      referenceDate: new Date('2026-12-25T00:00:00Z'),
    });
    const res = searchParkingRecords(catalog, { query: 'NDMC' });
    expect(res).toHaveLength(0);
    const withRetired = searchParkingRecords(catalog, { query: 'NDMC', includeRetired: true });
    expect(withRetired).toHaveLength(1);
  });

  it('blocks credentials/PII and warns on vehicle plates', () => {
    const bad = scanForSensitiveInput('Call 9876543210, OTP: 123456, Aadhaar 2345 6789 0123, mail a@b.com, Flat 12A');
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);

    const plateOnly = scanForSensitiveInput('Observed near gate with plate DL01AB1234');
    expect(plateOnly.ok).toBe(true);
    expect(plateOnly.warnings.length).toBe(1);
  });

  it('generates neutral draft summary preserving source context and review gate', () => {
    const catalog = getParkingCatalog({ referenceDate: new Date('2026-12-25T00:00:00Z') });
    const authorities = mapIssueToAuthorities('overcharge_above_posted', { state: 'Delhi', municipality: 'NDMC' });
    const summary = generateDisputeSummary({
      issueType: 'overcharge_above_posted',
      incidentDate: '2026-12-20',
      locationLabel: 'Outer Circle Block B',
      municipality: 'NDMC',
      state: 'Delhi',
      durationHours: '2',
      amountPaidInr: '80',
      evidenceItems: [{ name: 'receipt.jpg', mimeType: 'image/jpeg', sizeLabel: '120 KB', metadataStripped: true }],
      authorities,
      catalogRecords: catalog,
    });
    expect(summary.requiresUserReview).toBe(true);
    expect(summary.isSubmitted).toBe(false);
    expect(summary.text).toContain('DRAFT — NOT SUBMITTED');
    expect(summary.text).toContain('PRK-DEL-NDMC-001');
    expect(summary.text).toContain('https://ndmc.gov.in');
    expect(summary.text).toContain('metadata stripped: yes');
  });

  it('validates correction and review payloads strictly', () => {
    expect(validateCorrectionPayload({
      recordId: 'PRK-DEL-NDMC-001',
      reason: 'outdated_tariff_rate',
      details: 'Official notice on portal shows revised seasonal slab.',
      officialSourceUrl: 'https://ndmc.gov.in',
    }).valid).toBe(true);

    expect(validateCorrectionPayload({
      recordId: 'PRK-DEL-NDMC-001',
      reason: 'outdated_tariff_rate',
      details: 'Call me at 9876543210 for details.',
      extraRole: 'admin',
    }).valid).toBe(false);

    expect(validateReviewTransition({
      recordId: 'PRK-DEL-NDMC-001',
      action: 'retire',
      revision: 0,
      reason: 'Superseded by verified replacement notice.',
    }).valid).toBe(true);

    expect(validateReviewTransition({
      recordId: 'PRK-DEL-NDMC-001',
      action: 'delete',
      revision: -1,
      reason: 'no',
    }).valid).toBe(false);
  });

  it('validates evidence file metadata', () => {
    expect(validateEvidenceMetadata({ name: 'slip.jpg', type: 'image/jpeg', size: 2048 }).valid).toBe(true);
    expect(validateEvidenceMetadata({ name: 'script.svg', type: 'image/svg+xml', size: 512 }).valid).toBe(false);
    expect(validateEvidenceMetadata({ name: 'huge.pdf', type: 'application/pdf', size: 6 * 1024 * 1024 }).valid).toBe(false);
  });
});
