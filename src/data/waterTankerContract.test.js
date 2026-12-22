import { describe, it, expect } from 'vitest';
import {
  WATER_TANKER_SCHEMA_VERSION,
  validateWaterTankerAuthorityRecord,
  validateWaterTankerDirectory,
  detectWaterTankerConflicts,
  FORBIDDEN_TANKER_FIELDS,
} from './waterTankerContract';
import { VERIFIED_WATER_TANKER_AUTHORITIES } from './waterTankerAuthorities';
import {
  V1_LEGACY_AUTHORITY_FIXTURE,
  MISSING_FIELDS_FIXTURE,
  CONFLICTING_RECORDS_FIXTURE,
  STALE_SOURCE_FIXTURE,
  INVALID_DATES_FIXTURE,
  UNAVAILABLE_AUTHORITY_FIXTURE,
} from './waterTankerFixtures';

describe('waterTankerContract validation (#724, #4311)', () => {
  const FIXED_NOW = new Date('2026-06-01T00:00:00.000Z');
  const validAuthority = {
    schemaVersion: WATER_TANKER_SCHEMA_VERSION,
    id: 'delhi-djb-central',
    authorityLevel: 'municipal',
    categories: ['schedule', 'tariff', 'grievance'],
    dataStatus: 'supported',
    reviewStatus: 'approved',
    freshnessIntervalDays: 90,
    publishedSchedule: {
      status: 'unverified',
      summary: 'Dynamic schedule issued by depot.',
      lastPublished: null,
      sourceUrl: 'https://delhijalboard.delhi.gov.in/water-tanker-booking',
    },
    maintainerNotes: 'Manual verification note.',
    changelog: [
      {
        timestamp: '2026-03-01T00:00:00.000Z',
        action: 'approved',
        reason: 'Checked against citizen charter.',
        reviewer: 'audit-desk',
      },
    ],
    name: 'Delhi Jal Board (DJB) - Central Division',
    shortCode: 'DJB',
    managingAuthority: 'Delhi Jal Board, Govt. of NCT of Delhi',
    city: 'Delhi',
    state: 'Delhi',
    jurisdiction: {
      level: 'local',
      states: ['Delhi'],
      districts: ['Central Delhi'],
      localBody: 'Delhi Jal Board',
    },
    zones: ['Central Zone', 'Karol Bagh Zone'],
    wards: ['Ward 78 - Karol Bagh', 'Ward 79 - Pahar Ganj'],
    officialChannels: [
      {
        type: 'portal',
        name: 'DJB RMS Booking',
        url: 'https://delhijalboard.delhi.gov.in/water-tanker-booking',
        phone: '1916',
        hours: '24x7',
        instructions: 'Online booking via K-No.',
      },
    ],
    eligibilityConditions: {
      freeSupplyCriteria: 'Free for pipeline emergency and notified clusters.',
      paidTankerRules: 'Max 1 tanker per 48 hours for domestic consumers.',
      consumerIdRequired: false,
      maxLitresPerOrder: 6000,
      quotaFrequencyDays: 2,
    },
    pricingStructure: {
      isFreeRationed: true,
      standardRateInr: 650,
      capacityLitres: 6000,
      officialOrderUrl: 'https://delhijalboard.delhi.gov.in/tanker-tariff-order',
      perKilolitreRateInr: 108.33,
      currency: 'INR',
    },
    escalationMatrix: [
      {
        tier: 1,
        role: 'Junior Engineer (Water Depot)',
        authority: 'DJB Jhandewalan Depot',
        grievancePortalUrl: 'https://delhijalboard.delhi.gov.in/grievance',
        statutorySlaHours: 12,
        phone: '011-23538495',
      },
    ],
    auditMetadata: {
      sourceTitle: 'DJB Water Supply Citizen Charter',
      issuingAuthority: 'Delhi Jal Board, Govt. of NCT of Delhi',
      sourceUrl: 'https://delhijalboard.delhi.gov.in/water-supply-citizen-charter',
      publicationDate: '2025-01-01',
      effectiveDate: '2025-01-01',
      lastVerified: '2026-03-01',
      verifiedBy: 'Civic Help Setu Municipal Water Audit Desk',
      volatility: 'tariff',
    },
  };

  it('passes on a valid v2 water authority record', () => {
    const errors = validateWaterTankerAuthorityRecord(validAuthority, { now: FIXED_NOW });
    expect(errors).toEqual([]);
  });

  it('remains backward-compatible with legacy v1 records', () => {
    const errors = validateWaterTankerAuthorityRecord(V1_LEGACY_AUTHORITY_FIXTURE, { now: FIXED_NOW });
    expect(errors).toEqual([]);
  });

  it('rejects unsupported schema versions', () => {
    const errors = validateWaterTankerAuthorityRecord({ ...validAuthority, schemaVersion: 99 }, { now: FIXED_NOW });
    expect(errors.some((e) => e.field === 'schemaVersion')).toBe(true);
  });

  it('rejects forbidden personal fields (address, credentials & PII privacy)', () => {
    FORBIDDEN_TANKER_FIELDS.forEach((forbiddenKey) => {
      const contaminated = { ...validAuthority, [forbiddenKey]: 'secret_data' };
      const errors = validateWaterTankerAuthorityRecord(contaminated, { now: FIXED_NOW });
      expect(errors.some((e) => e.field.includes(forbiddenKey))).toBe(true);
    });
  });

  it('strictly rejects live GPS tracking and speculative wait-time estimations', () => {
    const liveGPS = {
      ...validAuthority,
      liveTankerLocation: { lat: 28.65, lng: 77.22 },
      currentQueueWaitMinutes: 45,
    };
    const errors = validateWaterTankerAuthorityRecord(liveGPS, { now: FIXED_NOW });
    expect(errors.length).toBeGreaterThanOrEqual(2);
    expect(errors.some((e) => e.field.includes('liveTankerLocation'))).toBe(true);
    expect(errors.some((e) => e.field.includes('currentQueueWaitMinutes'))).toBe(true);
  });

  it('validates missing-fields fixture cleanly', () => {
    const errors = validateWaterTankerAuthorityRecord(MISSING_FIELDS_FIXTURE, { now: FIXED_NOW });
    const fields = errors.map((e) => e.field);
    expect(fields).toContain('shortCode');
    expect(fields).toContain('managingAuthority');
    expect(fields).toContain('auditMetadata');
    expect(fields).toContain('jurisdiction');
  });

  it('rejects invalid, impossible, and future dates via fixture', () => {
    const errors = validateWaterTankerAuthorityRecord(INVALID_DATES_FIXTURE, { now: FIXED_NOW });
    expect(errors.some((e) => e.field === 'auditMetadata.publicationDate')).toBe(true);
    expect(errors.some((e) => e.field === 'auditMetadata.effectiveDate')).toBe(true);
    expect(errors.some((e) => e.field === 'auditMetadata.lastVerified')).toBe(true);
  });

  it('allows explicit unavailable authority and stale fixtures when structurally valid', () => {
    expect(validateWaterTankerAuthorityRecord(UNAVAILABLE_AUTHORITY_FIXTURE, { now: FIXED_NOW })).toEqual([]);
    expect(validateWaterTankerAuthorityRecord(STALE_SOURCE_FIXTURE, { now: FIXED_NOW })).toEqual([]);
  });

  it('enforces dated official https source URL in auditMetadata', () => {
    const invalidUrl = {
      ...validAuthority,
      auditMetadata: {
        ...validAuthority.auditMetadata,
        sourceUrl: 'http://unsecured-link.com',
      },
    };
    const errors = validateWaterTankerAuthorityRecord(invalidUrl, { now: FIXED_NOW });
    expect(errors.some((e) => e.field === 'auditMetadata.sourceUrl')).toBe(true);
  });

  it('requires sourceTitle, issuingAuthority, and publicationDate for v2 records', () => {
    const missingV2 = {
      ...validAuthority,
      auditMetadata: {
        sourceUrl: 'https://delhijalboard.delhi.gov.in/water-supply-citizen-charter',
        effectiveDate: '2025-01-01',
        lastVerified: '2026-03-01',
        verifiedBy: 'Audit Desk',
      },
    };
    const errors = validateWaterTankerAuthorityRecord(missingV2, { now: FIXED_NOW });
    const fields = errors.map((e) => e.field);
    expect(fields).toContain('auditMetadata.sourceTitle');
    expect(fields).toContain('auditMetadata.issuingAuthority');
    expect(fields).toContain('auditMetadata.publicationDate');
  });

  it('detects conflicting duplicate records via fixture', () => {
    const conflicts = detectWaterTankerConflicts(CONFLICTING_RECORDS_FIXTURE);
    expect(conflicts.length).toBe(1);
    expect(conflicts[0].type).toBe('conflicting_duplicate');
    expect(conflicts[0].differingFields).toContain('pricingStructure.standardRateInr');
  });

  it('validates entire directory envelope and catches duplicates', () => {
    const result = validateWaterTankerDirectory([validAuthority, validAuthority], { now: FIXED_NOW });
    expect(result.valid).toBe(false);
    expect(result.errors['delhi-djb-central']).toBeDefined();
    expect(result.errors['delhi-djb-central'].some((m) => m.includes('Duplicate authority id'))).toBe(true);
    expect(result.conflicts.length).toBe(1);
  });

  it('validates every seed authority in VERIFIED_WATER_TANKER_AUTHORITIES', () => {
    expect(VERIFIED_WATER_TANKER_AUTHORITIES.length).toBeGreaterThanOrEqual(5);
    const result = validateWaterTankerDirectory(VERIFIED_WATER_TANKER_AUTHORITIES, { now: FIXED_NOW });
    expect(result.errors).toEqual({});
    expect(result.conflicts).toEqual([]);
    expect(result.valid).toBe(true);
  });
});

