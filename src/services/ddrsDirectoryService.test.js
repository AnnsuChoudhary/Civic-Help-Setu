import { describe, expect, it } from 'vitest';
import {
  DDRS_DIRECTORY_RECORDS,
  DDRS_SCHEME_RULES,
  STALE_SOURCE_MAX_AGE_DAYS,
} from '../data/ddrsDirectoryData.js';
import {
  getDdrsTranslationCoverage,
  getLocalizedDdrsRecordField,
  resolveDdrsMessage,
} from '../data/ddrsDirectoryMessages.js';
import {
  auditAllDdrsBundledRecords,
  buildDdrsCorrectionRequest,
  buildSafeDdrsAnalyticsEvent,
  buildSafeDdrsShareUrl,
  checkDdrsPrivacyBoundary,
  evaluateDdrsEligibilityAndAccess,
  evaluateDdrsRecordStatus,
  filterDdrsRecords,
  getDdrsJurisdictionOptions,
  parseDdrsShareParams,
  validateDdrsRecordProvenance,
} from './ddrsDirectoryService.js';

const FRESH_REF = '2026-12-23';

describe('ddrsDirectoryService', () => {
  it('passes provenance, entity-separation, and non-guarantee checks for every bundled record and rule', () => {
    const issues = auditAllDdrsBundledRecords();
    expect(issues).toEqual([]);
  });

  it('rejects records that imply guaranteed quality, live vacancies, or government status on NGOs', () => {
    const badRecord = {
      ...DDRS_DIRECTORY_RECORDS.find((r) => r.entityType === 'ddrs_funded_ngo'),
      isGovernmentOffice: true,
      qualityGuaranteed: true,
      beneficiaryAccess: { vacancies: 5 },
    };
    const errors = validateDdrsRecordProvenance(badRecord);
    expect(errors.join(' ')).toContain('isGovernmentOffice: false');
    expect(errors.join(' ')).toContain('qualityGuaranteed');
    expect(errors.join(' ')).toContain('vacancies must be null');
  });

  it('detects stale sources (>180 days) and handles all five verification states accurately', () => {
    const staleRecord = DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'ddrs-tn-stale-verification-sample');
    const staleStatus = evaluateDdrsRecordStatus(staleRecord, FRESH_REF);
    expect(staleStatus.effectiveStatus).toBe('active');
    expect(staleStatus.isStale).toBe(true);
    expect(staleStatus.ageDays).toBeGreaterThan(STALE_SOURCE_MAX_AGE_DAYS);
    expect(staleStatus.canShowVerifiedOperationalDetails).toBe(false);

    const activePortal = DDRS_DIRECTORY_RECORDS.find(
      (r) => r.id === 'portal-depwd-e-anudaan-verification'
    );
    expect(evaluateDdrsRecordStatus(activePortal, FRESH_REF).canShowVerifiedOperationalDetails).toBe(true);

    const awaiting = DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'ddrs-od-subarnapur-nrdc-hi');
    expect(evaluateDdrsRecordStatus(awaiting, FRESH_REF).effectiveStatus).toBe('awaiting_verification');

    const paused = DDRS_DIRECTORY_RECORDS.find(
      (r) => r.id === 'ddrs-mh-state-compliance-paused-notice'
    );
    expect(evaluateDdrsRecordStatus(paused, FRESH_REF).effectiveStatus).toBe('paused');

    const expired = DDRS_DIRECTORY_RECORDS.find(
      (r) => r.id === 'ddrs-national-2018-grant-cycle-expired'
    );
    expect(evaluateDdrsRecordStatus(expired, FRESH_REF).effectiveStatus).toBe('expired');

    const unavailable = DDRS_DIRECTORY_RECORDS.find(
      (r) => r.id === 'ddrs-up-district-vacancy-unavailable'
    );
    expect(evaluateDdrsRecordStatus(unavailable, FRESH_REF).effectiveStatus).toBe('unavailable');

    const missingUrl = evaluateDdrsRecordStatus({ ...activePortal, officialSourceUrl: '' }, FRESH_REF);
    expect(missingUrl.effectiveStatus).toBe('unavailable');

    const missingDate = evaluateDdrsRecordStatus({ ...activePortal, lastVerifiedDate: null }, FRESH_REF);
    expect(missingDate.effectiveStatus).toBe('awaiting_verification');
  });

  it('filters by state, cascading district, entity type, service category, status, and hideStale', () => {
    const odishaOptions = getDdrsJurisdictionOptions(DDRS_DIRECTORY_RECORDS, 'Odisha');
    expect(odishaOptions.states).toContain('Odisha');
    expect(odishaOptions.districts).toEqual(['Nayagarh', 'Subarnapur', 'Sundargarh']);

    const subarnapurProjects = filterDdrsRecords(
      DDRS_DIRECTORY_RECORDS,
      { state: 'Odisha', district: 'Subarnapur', includeNational: false },
      FRESH_REF
    );
    expect(subarnapurProjects).toHaveLength(2);
    expect(subarnapurProjects.every((r) => r.entityType === 'ddrs_funded_ngo')).toBe(true);

    const halfwayHomes = filterDdrsRecords(
      DDRS_DIRECTORY_RECORDS,
      { category: 'halfway_home_psychosocial', entityType: 'ddrs_funded_ngo' },
      FRESH_REF
    );
    expect(halfwayHomes.map((r) => r.id)).toEqual(['ddrs-tg-rangareddy-shanthiniketan-halfway']);

    const nonStaleOnly = filterDdrsRecords(DDRS_DIRECTORY_RECORDS, { hideStale: true }, FRESH_REF);
    expect(nonStaleOnly.some((r) => r.id === 'ddrs-tn-stale-verification-sample')).toBe(false);
  });

  it('evaluates beneficiary and NGO eligibility rules without ever guaranteeing outcomes or vacancies', () => {
    const odishaNgo = DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'ddrs-od-subarnapur-nrdc-hi');

    const noUdid = evaluateDdrsEligibilityAndAccess(
      odishaNgo,
      { role: 'beneficiary_family', state: 'Odisha', hasUdid: 'no' },
      FRESH_REF
    );
    expect(noUdid.outcome).toBe('udid_required_notice');
    expect(noUdid.guaranteesAdmissionOrGrant).toBe(false);
    expect(noUdid.guaranteesQualityOrVacancies).toBe(false);

    const wrongState = evaluateDdrsEligibilityAndAccess(
      odishaNgo,
      { role: 'beneficiary_family', state: 'Kerala', hasUdid: 'yes' },
      FRESH_REF
    );
    expect(wrongState.outcome).toBe('outside_jurisdiction');

    const staleEval = evaluateDdrsEligibilityAndAccess(
      DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'ddrs-tn-stale-verification-sample'),
      { role: 'beneficiary_family', state: 'Tamil Nadu', hasUdid: 'yes' },
      FRESH_REF
    );
    expect(staleEval.outcome).toBe('stale_reverification_needed');

    const forProfitNgo = evaluateDdrsEligibilityAndAccess(
      DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'portal-depwd-e-anudaan-verification'),
      {
        role: 'ngo_applicant',
        ngoEntityType: 'individual_or_for_profit',
        hasNgoDarpanId: 'yes',
      },
      FRESH_REF
    );
    expect(forProfitNgo.outcome).toBe('ineligible_entity_type');

    const noDarpan = evaluateDdrsEligibilityAndAccess(
      DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'portal-depwd-e-anudaan-verification'),
      {
        role: 'ngo_applicant',
        ngoEntityType: 'society_trust_section8',
        hasNgoDarpanId: 'no',
      },
      FRESH_REF
    );
    expect(noDarpan.outcome).toBe('ngo_darpan_required');

    const readyNgo = evaluateDdrsEligibilityAndAccess(
      DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'portal-depwd-e-anudaan-verification'),
      {
        role: 'ngo_applicant',
        ngoEntityType: 'society_trust_section8',
        hasNgoDarpanId: 'yes',
      },
      FRESH_REF
    );
    expect(readyNgo.outcome).toBe('ngo_ready_to_check_portal');
    expect(readyNgo.guaranteesAdmissionOrGrant).toBe(false);
  });

  it('enforces privacy boundaries across search, shareable URLs, analytics, and correction requests', () => {
    expect(checkDdrsPrivacyBoundary('Aadhaar 1234 5678 9012').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('UDID: DL0123456789012345').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('Phone 9876543210').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('user@example.in').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('IFSC SBIN0001234').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('Beneficiary name: Asha').blocked).toBe(true);
    expect(checkDdrsPrivacyBoundary('Subarnapur hearing impairment school').blocked).toBe(false);

    const share = buildSafeDdrsShareUrl('/ddrs-directory', {
      entityType: 'ddrs_funded_ngo',
      state: 'Odisha',
      district: 'Subarnapur',
      query: '9876543210',
      hasPrivateNotes: true,
      hasPersonalReadinessAnswers: true,
    });
    expect(share.path).toBe('/ddrs-directory?entity=ddrs_funded_ngo&state=Odisha&district=Subarnapur');
    expect(share.omitted).toEqual(['search', 'privateNotes', 'readinessAnswers']);

    const parsed = parseDdrsShareParams(
      new URLSearchParams('state=Odisha&q=test%40example.com&notes=secret')
    );
    expect(parsed.state).toBe('Odisha');
    expect(parsed.query).toBe('');
    expect(parsed.queryBlockedForPrivacy).toBe(true);

    const analytics = buildSafeDdrsAnalyticsEvent({
      entityType: 'ddrs_funded_ngo',
      state: 'Odisha',
      query: 'secret text',
    });
    expect(analytics).toEqual({
      feature: 'ddrs_service_provider_directory',
      entityType: 'ddrs_funded_ngo',
      stateScope: 'Odisha',
      category: 'all',
      status: 'all',
    });

    const record = DDRS_DIRECTORY_RECORDS[0];
    const invalidCorr = buildDdrsCorrectionRequest(record, {
      reason: 'operational_status_change',
      officialSourceUrl: 'http://insecure.example.com',
      sourceDate: 'invalid-date',
      proposedChange: 'Call 9876543210 for beneficiary details',
    });
    expect(invalidCorr.ok).toBe(false);
    expect(invalidCorr.errors.officialSourceUrl).toBeDefined();
    expect(invalidCorr.errors.sourceDate).toBeDefined();
    expect(invalidCorr.errors.proposedChange).toBeDefined();

    const validCorr = buildDdrsCorrectionRequest(record, {
      reason: 'operational_status_change',
      officialSourceUrl: 'https://depwd.gov.in/en/ddrs/',
      sourceDate: '2026-12-01',
      proposedChange: 'DEPwD circular published 2026-12-01 updates e-Anudaan verification notice.',
    });
    expect(validCorr.ok).toBe(true);
    expect(validCorr.request.status).toBe('pending_maintainer_review');
  });

  it('reports translation coverage and explicit English fallback cleanly across Indian languages', () => {
    expect(getDdrsTranslationCoverage('en').isComplete).toBe(true);
    expect(getDdrsTranslationCoverage('hi').isComplete).toBe(true);
    expect(getDdrsTranslationCoverage('bn').isComplete).toBe(false);
    expect(getDdrsTranslationCoverage('ta').isComplete).toBe(false);

    const fallback = resolveDdrsMessage('bn', 'notice.nonGuaranteeTitle');
    expect(fallback.usedFallback).toBe(true);
    expect(fallback.resolvedLang).toBe('en');

    const ngo = DDRS_DIRECTORY_RECORDS.find((r) => r.id === 'ddrs-od-subarnapur-nrdc-hi');
    const localized = getLocalizedDdrsRecordField(ngo, 'projectTitle', 'ta');
    expect(localized.isFallback).toBe(true);
    expect(localized.text).toContain('Hearing Impairment');

    expect(DDRS_SCHEME_RULES.some((r) => r.topic === 'complaint_routes')).toBe(true);
  });
});
