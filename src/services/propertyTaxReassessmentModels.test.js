import { describe, it, expect } from 'vitest';
import {
  CASE_TRACKER_STATUS,
  CATEGORY_DOMAINS,
  DATA_ORIGINS,
  GEOGRAPHY_LEVELS,
  RULE_SOURCE_STATUS,
  buildSupersessionChain,
  createAuthorityModel,
  createCategoryModel,
  createEffectiveDateRange,
  createGeographyModel,
  createOfficialSourceRecord,
  createStatusRecord,
  detectAmendedNoticeChain,
  detectDuplicateRecords,
  evaluateSourceFreshness,
  hasForbiddenSensitiveData,
  isEffectiveOnDate,
  isValidCaseTransition,
  redactSensitiveText,
  scanSensitiveInput,
} from './propertyTaxReassessmentModels.js';

describe('propertyTaxReassessmentModels (#3828)', () => {
  it('builds reusable authority, geography, category, status, and effective-date models', () => {
    const auth = createAuthorityModel({
      id: 'IN-DL-MCD',
      name: 'Municipal Corporation of Delhi',
      shortName: 'MCD',
      stateCode: 'DL',
      stateName: 'Delhi',
      portalUrl: 'https://mcdonline.nic.in',
      verified: true,
    });
    expect(auth.verified).toBe(true);
    expect(auth.isOfficialDomain).toBe(true);

    const geo = createGeographyModel({
      id: 'DL-MCD-CAT-C',
      level: GEOGRAPHY_LEVELS.ZONE_WARD,
      name: 'MCD Category C Locality',
      stateCode: 'DL',
      authorityId: 'IN-DL-MCD',
      hasVerifiedRateSchedule: true,
    });
    expect(geo.level).toBe('zone_ward');
    expect(geo.hasVerifiedRateSchedule).toBe(true);

    const cat = createCategoryModel({
      id: 'self_occupied_residential',
      domain: CATEGORY_DOMAINS.OCCUPANCY,
      label: 'Self-Occupied Residential',
      requiresSupportingDocument: false,
    });
    expect(cat.domain).toBe('occupancy');

    const status = createStatusRecord({
      status: RULE_SOURCE_STATUS.AMENDED,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      uncertain: false,
      reason: 'Amended circular applied',
      updatedAt: '2026-11-01',
    });
    expect(status.dataOrigin).toBe('official_verified');

    const range = createEffectiveDateRange({
      effectiveFrom: '2026-04-01',
      effectiveTo: '2027-03-31',
      assessmentYear: '2026-27',
    });
    expect(range.hasCompleteEffectiveWindow).toBe(true);
    expect(isEffectiveOnDate(range, '2026-10-15').effective).toBe(true);
    expect(isEffectiveOnDate(range, '2025-12-01').effective).toBe(false);

    const badRange = createEffectiveDateRange({
      effectiveFrom: '2026-05-01',
      effectiveTo: '2026-04-01',
    });
    expect(badRange.isInvalidOrder).toBe(true);
    expect(isEffectiveOnDate(badRange, '2026-04-15').uncertain).toBe(true);
  });

  it('tracks source traceability, freshness, and supersession chains', () => {
    expect(evaluateSourceFreshness('2026-11-15', '2026-12-19').state).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').state).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').state).toBe('stale');
    expect(evaluateSourceFreshness(null, '2026-12-19').state).toBe('unknown');

    const incompleteSource = createOfficialSourceRecord({
      sourceId: 'src-missing',
      title: 'Incomplete Circular',
      url: 'javascript:alert(1)',
    });
    expect(incompleteSource.url).toBeNull();
    expect(incompleteSource.isFullyTraceable).toBe(false);
    expect(incompleteSource.missingTraceability).toEqual(['url', 'publicationDate', 'verificationDate']);

    const rules = [
      {
        ruleId: 'r1',
        title: 'Old Rule',
        status: RULE_SOURCE_STATUS.SUPERSEDED,
        effectiveDates: { effectiveFrom: '2024-04-01', effectiveTo: '2026-03-31' },
        source: { publicationDate: '2024-03-20', supersededByRuleId: 'r2' },
      },
      {
        ruleId: 'r2',
        title: 'Amended Rule',
        status: RULE_SOURCE_STATUS.VERIFIED,
        effectiveDates: { effectiveFrom: '2026-04-01', effectiveTo: null },
        source: { publicationDate: '2026-03-25', supersedesRuleId: 'r1' },
      },
    ];
    const chain = buildSupersessionChain('r2', rules);
    expect(chain.ancestors).toHaveLength(1);
    expect(chain.ancestors[0].ruleId).toBe('r1');
    expect(chain.hasSupersessionHistory).toBe(true);
  });

  it('detects duplicate records, conflicting amounts, and amended notice chains without inventing deadlines', () => {
    const duplicates = detectDuplicateRecords([
      {
        caseId: 'c1',
        authorityId: 'IN-DL-MCD',
        maskedPropertyRef: 'UPIC-XXXX-1042',
        assessmentYear: '2026-27',
        noticeNumber: 'MCD/2026/101',
        assessedAnnualTaxInr: 4200,
      },
      {
        caseId: 'c2',
        authorityId: 'IN-DL-MCD',
        maskedPropertyRef: 'UPIC-XXXX-1042',
        assessmentYear: '2026-27',
        noticeNumber: 'MCD/2026/102',
        assessedAnnualTaxInr: 6850,
      },
    ]);
    expect(duplicates).toHaveLength(1);
    expect(duplicates[0].hasConflictingAmounts).toBe(true);
    expect(duplicates[0].severity).toBe('conflict');

    const amended = detectAmendedNoticeChain(
      {
        noticeNumber: 'BBMP/2026/001',
        issuedDate: '2026-05-01',
        serviceDate: '2026-05-04',
        assessedAnnualTaxInr: 9200,
      },
      {
        noticeNumber: 'BBMP/2026/001-REV',
        supersedesNoticeNumber: 'BBMP/2026/001',
        issuedDate: '2026-05-20',
        serviceDate: '',
        assessedAnnualTaxInr: 7900,
      }
    );
    expect(amended.hasAmendment).toBe(true);
    expect(amended.demandDeltaInr).toBe(-1300);
    expect(amended.uncertaintyFlags.some((f) => f.includes('service date is missing'))).toBe(true);
  });

  it('enforces valid case transitions and blocks/redacts credentials and PII', () => {
    expect(
      isValidCaseTransition(CASE_TRACKER_STATUS.DRAFT_OBSERVATION, CASE_TRACKER_STATUS.READY_TO_FILE)
    ).toBe(true);
    expect(
      isValidCaseTransition(CASE_TRACKER_STATUS.RESOLVED, CASE_TRACKER_STATUS.OBJECTION_FILED)
    ).toBe(false);

    expect(hasForbiddenSensitiveData('My Aadhaar is 1234 5678 9012')).toBe(true);
    expect(hasForbiddenSensitiveData('Portal OTP 482910 or password xyz')).toBe(true);
    expect(scanSensitiveInput('Contact 9876543210 or citizen@example.com').hasSensitiveData).toBe(true);
    expect(redactSensitiveText('Call 9876543210 or mail user@example.com')).toBe(
      'Call [REDACTED-PHONE] or mail [REDACTED-EMAIL]'
    );
  });
});
