import { describe, it, expect } from 'vitest';
import {
  CHECKLIST_DOMAINS,
  COMPLAINT_ISSUE_TYPES,
  FACILITY_CATEGORIES,
  FACILITY_CATEGORY_PROFILES,
  ISSUE_3334_METADATA,
  NO_RESIDENT_INFO_OR_RATINGS_NOTICE,
  OBSERVATION_STATES,
  OFFICIAL_HOME_DIRECTORY_RECORDS,
  OFFICIAL_NATIONAL_FRAMEWORKS,
  OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS,
  VISIT_CHECKLIST_ITEMS,
  buildInspectionAndComplaintRoutes,
  classifyAndSeparateFacilityType,
  compareFacilityCategories,
  containsResidentInfoOrPII,
  evaluateFamilyVisitChecklist,
  evaluateSourceFreshness,
  exportVisitVerificationText,
  getSeniorHomeGuideOverview,
  inspectPrivacyAndRatingBoundaries,
  isOfficialGovUrl,
  isValidIsoDate,
  lookupRegistrationFrameworkAndAuthorities,
  prepareLocalVisitVerificationDossier,
  redactSensitiveResidentText,
  sanitizePublicFacilitySummary,
  validateOfficialHomeRecord,
  validateOfficialStateOversightRecord,
} from './issue3334SeniorCitizenResidentialHomeGuideService.js';

describe('Issue #3334: Senior-Citizen Residential Home Registration and Standards Verification Guide', () => {
  it('enforces metadata guardrails against publishing resident data or creating unverified ratings', () => {
    expect(ISSUE_3334_METADATA.issueNumber).toBe(3334);
    expect(ISSUE_3334_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3334_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3334_METADATA.publishesResidentInformation).toBe(false);
    expect(ISSUE_3334_METADATA.createsUnverifiedFacilityRatings).toBe(false);
    expect(ISSUE_3334_METADATA.ranksOrScoresFacilities).toBe(false);
    expect(ISSUE_3334_METADATA.displaysSourceDates).toBe(true);
    expect(ISSUE_3334_METADATA.separatesFacilityCategories).toBe(true);
    expect(ISSUE_3334_METADATA.providesVisitChecklist).toBe(true);
  });

  it('stores only verified HTTPS .gov.in / .nic.in links and valid ISO source dates', () => {
    expect(OFFICIAL_NATIONAL_FRAMEWORKS.length).toBeGreaterThanOrEqual(7);
    for (const fw of OFFICIAL_NATIONAL_FRAMEWORKS) {
      expect(isOfficialGovUrl(fw.officialPortalUrl)).toBe(true);
      if (fw.alternateOfficialUrl) {
        expect(isOfficialGovUrl(fw.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(fw.lastVerified)).toBe(true);
      expect(fw.publicationDate === null || isValidIsoDate(fw.publicationDate)).toBe(true);
      expect(fw.isOfficial).toBe(true);
    }

    for (const stateRecord of Object.values(OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS)) {
      expect(validateOfficialStateOversightRecord(stateRecord).valid).toBe(true);
      expect(isOfficialGovUrl(stateRecord.officialSocialWelfarePortalUrl)).toBe(true);
      expect(isOfficialGovUrl(stateRecord.grievancePortalUrl)).toBe(true);
      expect(isValidIsoDate(stateRecord.lastVerified)).toBe(true);
    }

    expect(OFFICIAL_HOME_DIRECTORY_RECORDS).toEqual([]);
  });

  it('validates official URLs, ISO dates, and source freshness status transitions', () => {
    expect(isOfficialGovUrl('https://socialjustice.gov.in')).toBe(true);
    expect(isOfficialGovUrl('https://www.indiacode.nic.in')).toBe(true);
    expect(isOfficialGovUrl('http://socialjustice.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://private-oldage-ratings.com')).toBe(false);
    expect(isOfficialGovUrl('https://gov.in.spoof.org')).toBe(false);

    expect(isValidIsoDate('2007-12-29')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);

    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-15', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-02-01', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness(null, '2026-12-19').status).toBe('stale');
  });

  it('looks up state registration/oversight frameworks with source dates and rejects unverified home records', () => {
    const mhResult = lookupRegistrationFrameworkAndAuthorities({
      stateCode: 'mh',
      homeRegistrationId: 'MH-DSWO-999',
      referenceDate: '2026-12-19',
    });

    expect(mhResult.rankingApplied).toBe(false);
    expect(mhResult.unverifiedRatingsCreated).toBe(false);
    expect(mhResult.residentInformationPublished).toBe(false);
    expect(mhResult.stateScopeStatus).toBe('official_record_available');
    expect(mhResult.stateOversightFramework.officialSocialWelfarePortalUrl).toBe(
      'https://sjsa.maharashtra.gov.in'
    );
    expect(mhResult.stateOversightFramework.lastVerified).toBe('2026-12-19');
    expect(mhResult.stateOversightFramework.freshness.status).toBe('fresh');
    expect(mhResult.homeRecordStatus).toBe('no_official_record');
    expect(mhResult.verifiedHomeRecord).toBeNull();

    const unmappedState = lookupRegistrationFrameworkAndAuthorities({
      stateCode: 'BR',
      referenceDate: '2026-12-19',
    });
    expect(unmappedState.stateScopeStatus).toBe('no_official_record');
    expect(unmappedState.stateOversightFramework).toBeNull();
    expect(unmappedState.stateScopeMessage).toMatch(/14567/);

    const withMixedHomes = lookupRegistrationFrameworkAndAuthorities({
      stateCode: 'TN',
      homeRegistrationId: 'TN-OAH-2026-01',
      referenceDate: '2026-12-19',
      customHomeRecords: [
        {
          homeId: 'FAKE-HOME-1',
          homeName: 'Unverified Home',
          facilityCategory: FACILITY_CATEGORIES.PRIVATE_FACILITY,
          registrationNumber: 'FAKE-1',
          issuingAuthority: 'Unknown',
          officialRecordUrl: 'https://private-directory.in/home',
          lastVerified: '2026-12-19',
          isOfficial: true,
        },
        {
          homeId: 'TN-OAH-2026-01',
          homeName: 'Chennai Aided Senior Citizens Home',
          facilityCategory: FACILITY_CATEGORIES.GRANT_SUPPORTED,
          stateCode: 'TN',
          district: 'Chennai',
          registrationNumber: 'TN-OAH-2026-01',
          issuingAuthority: 'District Social Welfare Officer, Chennai',
          officialRecordUrl: 'https://www.tnsocialwelfare.tn.gov.in',
          publicationDate: '2026-06-01',
          lastVerified: '2026-12-19',
          isOfficial: true,
          // Injected disallowed fields must be stripped by sanitizePublicFacilitySummary
          starRating: 4.8,
          residents: ['Resident A', 'Resident B'],
        },
      ],
    });

    expect(withMixedHomes.homeRecordStatus).toBe('official_record_available');
    expect(withMixedHomes.verifiedHomeRecord.homeName).toBe('Chennai Aided Senior Citizens Home');
    expect(withMixedHomes.verifiedHomeRecord.residentInformationPublished).toBe(false);
    expect(withMixedHomes.verifiedHomeRecord.unverifiedRatingPublished).toBe(false);
    expect(withMixedHomes.verifiedHomeRecord.starRating).toBeUndefined();
    expect(withMixedHomes.verifiedHomeRecord.residents).toBeUndefined();

    expect(
      validateOfficialHomeRecord({
        homeName: 'Invalid Unverified',
        facilityCategory: FACILITY_CATEGORIES.UNVERIFIED_CLAIM,
        registrationNumber: 'REG-1',
        issuingAuthority: 'DSWO',
        officialRecordUrl: 'https://socialjustice.gov.in',
        lastVerified: '2026-12-19',
        isOfficial: true,
      }).valid
    ).toBe(false);
    expect(sanitizePublicFacilitySummary({ isOfficial: false })).toBeNull();
  });

  it('clearly separates government-run, grant-supported, private, and unverified facilities without ranking', () => {
    const comparison = compareFacilityCategories();
    expect(comparison.rankingApplied).toBe(false);
    expect(comparison.categories.map((c) => c.category)).toEqual([
      FACILITY_CATEGORIES.GOVERNMENT_RUN,
      FACILITY_CATEGORIES.GRANT_SUPPORTED,
      FACILITY_CATEGORIES.PRIVATE_FACILITY,
    ]);
    expect(FACILITY_CATEGORY_PROFILES[FACILITY_CATEGORIES.GOVERNMENT_RUN].label).toMatch(
      /Government-Run/i
    );

    const govtWithFeeWarning = classifyAndSeparateFacilityType({
      claimedCategory: FACILITY_CATEGORIES.GOVERNMENT_RUN,
      hasStateMwpscRegistration: true,
      chargesMonthlyFees: true,
    });
    expect(govtWithFeeWarning.resolvedCategory).toBe(FACILITY_CATEGORIES.GOVERNMENT_RUN);
    expect(govtWithFeeWarning.isVerifiedCategory).toBe(true);
    expect(govtWithFeeWarning.ratingApplied).toBe(false);
    expect(govtWithFeeWarning.warnings.some((w) => /free of cost/i.test(w))).toBe(true);

    const grantMissingSanction = classifyAndSeparateFacilityType({
      claimedCategory: FACILITY_CATEGORIES.GRANT_SUPPORTED,
      hasStateMwpscRegistration: true,
      hasGrantSanctionRecord: false,
    });
    expect(grantMissingSanction.resolvedCategory).toBe(FACILITY_CATEGORIES.UNVERIFIED_CLAIM);
    expect(grantMissingSanction.isVerifiedCategory).toBe(false);

    const privateMissingContract = classifyAndSeparateFacilityType({
      claimedCategory: FACILITY_CATEGORIES.PRIVATE_FACILITY,
      hasStateMwpscRegistration: true,
      hasWrittenFeeContract: false,
    });
    expect(privateMissingContract.resolvedCategory).toBe(FACILITY_CATEGORIES.PRIVATE_FACILITY);
    expect(privateMissingContract.warnings.some((w) => /written fee/i.test(w))).toBe(true);
  });

  it('provides a complete visit checklist across accessibility, safety, care, and grievance contacts without generating ratings', () => {
    const domains = new Set(VISIT_CHECKLIST_ITEMS.map((item) => item.domain));
    expect(domains).toEqual(
      new Set([
        CHECKLIST_DOMAINS.ACCESSIBILITY,
        CHECKLIST_DOMAINS.SAFETY,
        CHECKLIST_DOMAINS.CARE,
        CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS,
      ])
    );

    const evaluation = evaluateFamilyVisitChecklist({
      stateCode: 'KA',
      facilityCategory: FACILITY_CATEGORIES.PRIVATE_FACILITY,
      observations: {
        'acc-ramps-handrails': OBSERVATION_STATES.VERIFIED,
        'acc-washrooms-grab-bars': OBSERVATION_STATES.CONCERN,
        'saf-fire-noc-exits': OBSERVATION_STATES.CONCERN,
        'care-staffing-24x7': OBSERVATION_STATES.VERIFIED,
        'grv-elderline-dswo-board': OBSERVATION_STATES.CONCERN,
        'grv-written-terms-fees': OBSERVATION_STATES.NOT_APPLICABLE,
      },
    });

    expect(evaluation.totalItems).toBe(VISIT_CHECKLIST_ITEMS.length);
    expect(evaluation.ratingGenerated).toBe(false);
    expect(evaluation.facilityScore).toBeNull();
    expect(evaluation.verdictLabel).toBe('observation_summary_only');
    expect(evaluation.domainSummaries[CHECKLIST_DOMAINS.ACCESSIBILITY].verified).toBe(1);
    expect(evaluation.domainSummaries[CHECKLIST_DOMAINS.ACCESSIBILITY].concern).toBe(1);
    expect(evaluation.domainSummaries[CHECKLIST_DOMAINS.GRIEVANCE_CONTACTS].notApplicable).toBe(1);
    expect(evaluation.concernsFlagged).toHaveLength(3);
    expect(evaluation.criticalConcernCount).toBe(3);
    expect(evaluation.escalationRoutes.some((r) => /Consumer Helpline/i.test(r.authority))).toBe(true);
  });

  it('builds category-specific and emergency-aware inspection and complaint routes', () => {
    const grantRoutes = buildInspectionAndComplaintRoutes({
      stateCode: 'UP',
      facilityCategory: FACILITY_CATEGORIES.GRANT_SUPPORTED,
      issueType: COMPLAINT_ISSUE_TYPES.ABUSE_NEGLECT_OR_ABANDONMENT,
    });
    expect(grantRoutes.urgentEmergencyNote).toMatch(/112/);
    expect(grantRoutes.routes.some((r) => r.officialPortalUrl === 'https://grants-msje.gov.in')).toBe(
      true
    );
    expect(
      grantRoutes.routes.some((r) => r.officialPortalUrl === 'https://socialwelfare.up.gov.in')
    ).toBe(true);

    const privateRoutes = buildInspectionAndComplaintRoutes({
      stateCode: 'DL',
      facilityCategory: FACILITY_CATEGORIES.PRIVATE_FACILITY,
      issueType: COMPLAINT_ISSUE_TYPES.FEE_DEPOSIT_OR_CONTRACT_DISPUTE,
    });
    expect(privateRoutes.urgentEmergencyNote).toBeNull();
    expect(
      privateRoutes.routes.some((r) => r.officialPortalUrl === 'https://consumerhelpline.gov.in')
    ).toBe(true);
  });

  it('blocks unverified facility ratings and resident information publication, while redacting local PII', () => {
    const ratingRefusal = inspectPrivacyAndRatingBoundaries({
      queryText: 'Give me a 5 star rating and rank the best old-age home in Pune',
    });
    expect(ratingRefusal.allowed).toBe(false);
    expect(ratingRefusal.refusalCode).toBe('UNVERIFIED_RATING_PROHIBITED');

    const residentPublishRefusal = inspectPrivacyAndRatingBoundaries({
      queryText: 'Publish all resident names and photos from this old-age home',
    });
    expect(residentPublishRefusal.allowed).toBe(false);
    expect(residentPublishRefusal.refusalCode).toBe('RESIDENT_PRIVACY_VIOLATION');

    const fieldRefusal = prepareLocalVisitVerificationDossier({
      facilityName: 'Example Home',
      residentList: ['Ramesh Kumar'],
    });
    expect(fieldRefusal.allowed).toBe(false);
    expect(fieldRefusal.refusalCode).toBe('RESIDENT_PRIVACY_VIOLATION');
    expect(exportVisitVerificationText(fieldRefusal)).toMatch(/DOSSIER NOT GENERATED/);

    const ratingFieldRefusal = prepareLocalVisitVerificationDossier({
      facilityName: 'Example Home',
      starRating: 4.5,
    });
    expect(ratingFieldRefusal.allowed).toBe(false);
    expect(ratingFieldRefusal.refusalCode).toBe('UNVERIFIED_RATING_PROHIBITED');

    expect(containsResidentInfoOrPII('Contact 9876543210 Aadhaar 1234 5678 9012').hasSensitiveData).toBe(
      true
    );
    const redacted = redactSensitiveResidentText(
      '<b>Call</b> 9876543210 or email family@example.com about resident list'
    );
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('family@example.com');
    expect(redacted).not.toContain('<b>');
    expect(redacted).toContain('[REDACTED]');
  });

  it('prepares a strictly local verification dossier and exports plain-text summary cleanly', () => {
    const result = prepareLocalVisitVerificationDossier({
      stateCode: 'KL',
      facilityName: 'Seva Sadan Senior Care',
      district: 'Ernakulam',
      claimedCategory: FACILITY_CATEGORIES.GRANT_SUPPORTED,
      claimedRegistrationNumber: 'KL-SJD-2025-114',
      hasStateMwpscRegistration: true,
      hasGrantSanctionRecord: true,
      visitDate: '2026-12-19',
      referenceDate: '2026-12-19',
      issueType: COMPLAINT_ISSUE_TYPES.SAFETY_OR_ACCESSIBILITY_HAZARD,
      observations: {
        'saf-fire-noc-exits': OBSERVATION_STATES.CONCERN,
        'grv-registration-display': OBSERVATION_STATES.VERIFIED,
      },
      notes: 'Verify fire NOC renewal with family contact 9876543210 before admission.',
    });

    expect(result.allowed).toBe(true);
    expect(result.status).toBe('ready_for_local_review');
    expect(result.dossier.localOnlyPreparation).toBe(true);
    expect(result.dossier.remoteUploadEnabled).toBe(false);
    expect(result.dossier.residentInformationPublished).toBe(false);
    expect(result.dossier.unverifiedFacilityRatingCreated).toBe(false);
    expect(result.dossier.sensitiveInputRedacted).toBe(true);
    expect(result.dossier.offlinePlaceholders.prospectiveResidentName).toBe('[FILL OFFLINE]');
    expect(result.dossier.notes).not.toContain('9876543210');

    const textExport = exportVisitVerificationText(result);
    expect(textExport).toContain('SENIOR-CITIZEN RESIDENTIAL HOME VERIFICATION & VISIT SUMMARY');
    expect(textExport).toContain('Facility Rating / Score Generated: None (Prohibited)');
    expect(textExport).toContain('Seva Sadan Senior Care');
    expect(textExport).toContain('14567');
  });

  it('returns complete overview metadata, frameworks, categories, and checklist domains', () => {
    const overview = getSeniorHomeGuideOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.issueNumber).toBe(3334);
    expect(overview.notices.privacyAndNonRating).toBe(NO_RESIDENT_INFO_OR_RATINGS_NOTICE);
    expect(overview.verifiedStateCodes).toEqual(Object.keys(OFFICIAL_STATE_OVERSIGHT_FRAMEWORKS));
    expect(overview.checklistDomains).toHaveLength(4);
    expect(overview.nationalFrameworks.every((f) => f.freshness.status === 'fresh')).toBe(true);
  });
});
