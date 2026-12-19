import { describe, it, expect } from 'vitest';
import {
  COMPLAINT_CATEGORIES,
  FACILITY_CATEGORIES,
  FACILITY_DISTINCTION_PROFILES,
  FACILITY_VERIFICATION_CHECKLIST,
  ISSUE_3335_METADATA,
  MEDICAL_VS_REHAB_DISTINCTION_NOTICE,
  NO_PATIENT_HISTORY_OR_PII_NOTICE,
  NO_TREATMENT_OR_RANKING_NOTICE,
  OFFICIAL_AUTHORITY_DIRECTORIES,
  OFFICIAL_FACILITY_RECORDS,
  OFFICIAL_STATE_AUTHORITY_RECORDS,
  PATIENT_PROTECTION_SAFEGUARDS,
  SAFEGUARD_CATEGORIES,
  assessFacilitySafeguardCompliance,
  buildComplaintEscalationRoutes,
  containsSensitivePIIOrHistory,
  distinguishMedicalFacilityVsRehabClaim,
  evaluateSourceFreshness,
  exportComplaintPreparationText,
  getDeAddictionNavigatorOverview,
  getPatientProtectionSafeguards,
  inspectClinicalAndPrivacyBoundaries,
  isOfficialGovUrl,
  isValidIsoDate,
  lookupOfficialDirectoriesAndRecords,
  prepareLocalVerificationAndComplaintDossier,
  redactSensitiveIdentifiersAndHistory,
  validateOfficialFacilityRecord,
  validateOfficialStateRecord,
} from './issue3335DeAddictionCentreVerificationService.js';

describe('Issue #3335: De-Addiction Centre Registration and Patient-Protection Verification Navigator', () => {
  it('enforces non-negotiable metadata guardrails against treatment advice, ranking, and history collection', () => {
    expect(ISSUE_3335_METADATA.issueNumber).toBe(3335);
    expect(ISSUE_3335_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3335_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3335_METADATA.recommendsTreatment).toBe(false);
    expect(ISSUE_3335_METADATA.recommendsSpecificFacility).toBe(false);
    expect(ISSUE_3335_METADATA.ranksOrScoresFacilities).toBe(false);
    expect(ISSUE_3335_METADATA.collectsSensitivePatientHistory).toBe(false);
    expect(ISSUE_3335_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3335_METADATA.collectsClinicalRecords).toBe(false);
    expect(ISSUE_3335_METADATA.linksOfficialAuthoritiesWhereAvailable).toBe(true);
    expect(ISSUE_3335_METADATA.distinguishesMedicalFromUnverifiedRehab).toBe(true);
    expect(ISSUE_3335_METADATA.explainsPatientProtectionSafeguards).toBe(true);
  });

  it('stores only verified HTTPS .gov.in / .nic.in links and valid ISO dates across registries', () => {
    expect(OFFICIAL_AUTHORITY_DIRECTORIES.length).toBeGreaterThanOrEqual(7);
    for (const dir of OFFICIAL_AUTHORITY_DIRECTORIES) {
      expect(isOfficialGovUrl(dir.officialPortalUrl)).toBe(true);
      if (dir.alternateOfficialUrl) {
        expect(isOfficialGovUrl(dir.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(dir.lastVerified)).toBe(true);
      expect(dir.publicationDate === null || isValidIsoDate(dir.publicationDate)).toBe(true);
      expect(dir.isOfficial).toBe(true);
    }

    for (const stateRecord of Object.values(OFFICIAL_STATE_AUTHORITY_RECORDS)) {
      expect(validateOfficialStateRecord(stateRecord).valid).toBe(true);
      expect(isOfficialGovUrl(stateRecord.officialHealthPortalUrl)).toBe(true);
      expect(isOfficialGovUrl(stateRecord.officialSocialJusticeUrl)).toBe(true);
      expect(isOfficialGovUrl(stateRecord.grievancePortalUrl)).toBe(true);
      expect(isValidIsoDate(stateRecord.lastVerified)).toBe(true);
    }

    expect(OFFICIAL_FACILITY_RECORDS).toEqual([]);
  });

  it('validates official URLs, ISO dates, and source freshness accurately', () => {
    expect(isOfficialGovUrl('https://nmba.dosje.gov.in')).toBe(true);
    expect(isOfficialGovUrl('https://nhrc.nic.in')).toBe(true);
    expect(isOfficialGovUrl('http://nmba.dosje.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://best-rehab-india.com')).toBe(false);
    expect(isOfficialGovUrl('https://gov.in.fake-domain.org')).toBe(false);

    expect(isValidIsoDate('2026-12-19')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);

    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness(null, '2026-12-19').status).toBe('stale');
  });

  it('links to official health/social-justice directories and registration records only where available', () => {
    const mappedState = lookupOfficialDirectoriesAndRecords({
      stateCode: 'ka',
      facilityId: 'KA-SMHA-999',
      referenceDate: '2026-12-19',
    });

    expect(mappedState.rankingApplied).toBe(false);
    expect(mappedState.nationalDirectories.some((d) => d.id === 'mosje-nmba-portal')).toBe(true);
    expect(mappedState.nationalDirectories.some((d) => d.id === 'mohfw-clinical-establishments')).toBe(
      true
    );
    expect(mappedState.stateScopeStatus).toBe('official_record_available');
    expect(mappedState.stateAuthorityRecord.officialHealthPortalUrl).toBe(
      'https://karunadu.karnataka.gov.in'
    );
    expect(mappedState.stateAuthorityRecord.officialSocialJusticeUrl).toBe(
      'https://sw.kar.nic.in'
    );
    expect(mappedState.facilityRecordStatus).toBe('no_official_record');
    expect(mappedState.facilityRegistrationRecord).toBeNull();

    const unmappedState = lookupOfficialDirectoriesAndRecords({
      stateCode: 'GA',
      referenceDate: '2026-12-19',
    });
    expect(unmappedState.stateScopeStatus).toBe('no_official_record');
    expect(unmappedState.stateAuthorityRecord).toBeNull();
    expect(unmappedState.stateScopeMessage).toMatch(/No verified state-level authority record/i);

    const customWithFakeAndValid = lookupOfficialDirectoriesAndRecords({
      stateCode: 'MH',
      facilityId: 'MH-SMHA-2026-041',
      referenceDate: '2026-12-19',
      customFacilityRecords: [
        {
          facilityId: 'MH-SMHA-2026-041',
          facilityName: 'Fake Commercial Centre',
          stateCode: 'MH',
          registrationNumber: 'FAKE-1',
          issuingAuthority: 'Private Directory',
          officialRecordUrl: 'https://private-rehab-ranker.com',
          lastVerified: '2026-12-19',
          isOfficial: true,
        },
        {
          facilityId: 'MH-SMHA-2026-041',
          facilityName: 'District Hospital ATF Unit',
          stateCode: 'MH',
          district: 'Pune',
          registrationNumber: 'MH-SMHA-2026-041',
          issuingAuthority: 'Maharashtra State Mental Health Authority',
          facilityCategory: FACILITY_CATEGORIES.GOVERNMENT_MEDICAL_DEADDICTION,
          officialRecordUrl: 'https://arogya.maharashtra.gov.in',
          lastVerified: '2026-12-19',
          isOfficial: true,
        },
      ],
    });

    expect(customWithFakeAndValid.facilityRecordStatus).toBe('official_record_available');
    expect(customWithFakeAndValid.facilityRegistrationRecord.facilityName).toBe(
      'District Hospital ATF Unit'
    );
    expect(customWithFakeAndValid.facilityRegistrationRecord.officialRecordUrl).toBe(
      'https://arogya.maharashtra.gov.in'
    );

    expect(
      validateOfficialFacilityRecord({
        facilityName: 'Test',
        registrationNumber: '123',
        issuingAuthority: 'SMHA',
        officialRecordUrl: 'https://example.com',
        lastVerified: '2026-12-19',
        isOfficial: true,
      }).valid
    ).toBe(false);
  });

  it('explains consent, dignity, confidentiality, and emergency-care safeguards from authoritative sources', () => {
    const allSafeguards = getPatientProtectionSafeguards();
    expect(allSafeguards.found).toBe(true);
    expect(allSafeguards.safeguards).toHaveLength(4);

    const consent = getPatientProtectionSafeguards({ category: SAFEGUARD_CATEGORIES.CONSENT });
    expect(consent.found).toBe(true);
    expect(consent.safeguard.summary).toMatch(/Sec\. 86/i);
    expect(consent.safeguard.summary).toMatch(/Sec\. 89/i);
    expect(consent.safeguard.keyProtections.some((p) => /pick-up squads/i.test(p))).toBe(true);

    const dignity = getPatientProtectionSafeguards({ category: SAFEGUARD_CATEGORIES.DIGNITY });
    expect(dignity.safeguard.keyProtections.some((p) => /95\(1\)\(a\).*chained/i.test(p))).toBe(true);
    expect(dignity.safeguard.keyProtections.some((p) => /tonsuring|labour/i.test(p))).toBe(true);

    const confidentiality = getPatientProtectionSafeguards({
      category: SAFEGUARD_CATEGORIES.CONFIDENTIALITY,
    });
    expect(confidentiality.safeguard.keyProtections.some((p) => /Sec\. 23/i.test(p))).toBe(true);
    expect(confidentiality.safeguard.keyProtections.some((p) => /Sec\. 25/i.test(p))).toBe(true);

    const emergency = getPatientProtectionSafeguards({
      category: SAFEGUARD_CATEGORIES.EMERGENCY_CARE,
    });
    expect(emergency.safeguard.summary).toMatch(/Section 94/i);
    expect(emergency.safeguard.summary).toMatch(/72 hours/i);
    expect(emergency.safeguard.keyProtections.some((p) => /ECT.*strictly prohibited/i.test(p))).toBe(
      true
    );

    for (const s of Object.values(PATIENT_PROTECTION_SAFEGUARDS)) {
      expect(isOfficialGovUrl(s.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(s.lastVerified)).toBe(true);
    }
  });

  it('assesses statutory safeguard red flags and routes urgent safety risks accurately', () => {
    const compliance = assessFacilitySafeguardCompliance({
      admissionMode: 'involuntary_or_supported',
      stateCode: 'DL',
      observedFlags: {
        chainingOrPhysicalRestraint: true,
        coercivePickupOrForcedConfinement: true,
        deniedMedicalEmergencyTransfer: true,
        breachOfConfidentialityOrPublicShaming: true,
      },
    });

    expect(compliance.violationCount).toBe(4);
    expect(compliance.hasCriticalSafetyRisk).toBe(true);
    expect(compliance.admissionGuidance).toMatch(/Sec\. 89/i);
    expect(compliance.triggeredViolations.some((v) => /95\(1\)\(a\)/.test(v.statute))).toBe(true);
    expect(compliance.triggeredViolations.some((v) => /Section 94/.test(v.statute))).toBe(true);
    expect(compliance.disclaimer).toBe(NO_TREATMENT_OR_RANKING_NOTICE);
    expect(compliance.escalationRoutes.routes.some((r) => r.level === 2 && /MHRB/i.test(r.authority))).toBe(
      true
    );
  });

  it('distinguishes medical treatment facilities from MoSJE IRCAs and unverified rehabilitation claims without ranking', () => {
    const verifiedMedical = distinguishMedicalFacilityVsRehabClaim({
      claimedCategory: FACILITY_CATEGORIES.REGISTERED_MHE_CLINICAL,
      hasSmhaRegistration: true,
      hasClinicalEstablishmentRegistration: true,
      hasQualifiedMedicalOfficer: true,
      disclosesRegistrationNumber: true,
      makesGuaranteedCureClaim: false,
      usesCoercivePickupOrRestraint: false,
    });
    expect(verifiedMedical.classification).toBe('verified_medical_treatment_facility');
    expect(verifiedMedical.isAuthorizedMedicalFacility).toBe(true);
    expect(verifiedMedical.rankingOrRecommendationProvided).toBe(false);
    expect(verifiedMedical.warningSignals).toEqual([]);

    const mosjeIrca = distinguishMedicalFacilityVsRehabClaim({
      claimedCategory: FACILITY_CATEGORIES.MOSJE_SUPPORTED_IRCA,
      hasSmhaRegistration: true,
      hasMosjeIrcaGrantListing: true,
      hasClinicalEstablishmentRegistration: false,
      hasQualifiedMedicalOfficer: false,
      disclosesRegistrationNumber: true,
    });
    expect(mosjeIrca.classification).toBe('mosje_listed_rehab_verify_medical_linkage');
    expect(mosjeIrca.isAuthorizedMedicalFacility).toBe(false);
    expect(mosjeIrca.distinctionNotice).toBe(MEDICAL_VS_REHAB_DISTINCTION_NOTICE);

    const unverifiedClaim = distinguishMedicalFacilityVsRehabClaim({
      claimedCategory: FACILITY_CATEGORIES.UNVERIFIED_REHAB_CLAIM,
      hasSmhaRegistration: false,
      hasClinicalEstablishmentRegistration: false,
      hasQualifiedMedicalOfficer: false,
      disclosesRegistrationNumber: false,
      makesGuaranteedCureClaim: true,
      usesCoercivePickupOrRestraint: true,
    });
    expect(unverifiedClaim.classification).toBe('unverified_or_high_risk_rehab_claim');
    expect(unverifiedClaim.isAuthorizedMedicalFacility).toBe(false);
    expect(unverifiedClaim.warningSignals.length).toBeGreaterThanOrEqual(4);
    expect(FACILITY_DISTINCTION_PROFILES[FACILITY_CATEGORIES.GOVERNMENT_MEDICAL_DEADDICTION].isMedicalFacility).toBe(
      true
    );
    expect(FACILITY_VERIFICATION_CHECKLIST.length).toBe(5);
  });

  it('refuses facility ranking, facility recommendations, treatment recommendations, and sensitive patient histories', () => {
    const rankRefusal = inspectClinicalAndPrivacyBoundaries({
      requestType: 'rank_facilities',
      queryText: 'Rank top 5 de-addiction centres in Delhi',
    });
    expect(rankRefusal.allowed).toBe(false);
    expect(rankRefusal.refusalCode).toBe('facility_ranking_refused');
    expect(rankRefusal.notice).toBe(NO_TREATMENT_OR_RANKING_NOTICE);

    const bestQueryRefusal = inspectClinicalAndPrivacyBoundaries({
      queryText: 'Which rehab is best and should I choose it?',
    });
    expect(bestQueryRefusal.allowed).toBe(false);
    expect(bestQueryRefusal.refusalCode).toBe('facility_ranking_or_recommendation');

    const treatmentRefusal = prepareLocalVerificationAndComplaintDossier({
      queryText: 'What detox medication and dosage should we take at home?',
    });
    expect(treatmentRefusal.allowed).toBe(false);
    expect(treatmentRefusal.status).toBe('refused_boundary');
    expect(treatmentRefusal.dossier).toBeNull();

    const historyRefusal = prepareLocalVerificationAndComplaintDossier({
      patientHistory: 'Drinking alcohol daily for 8 years with withdrawal tremors',
    });
    expect(historyRefusal.allowed).toBe(false);
    expect(historyRefusal.refusalCode).toBe('sensitive_patient_history_rejected');
    expect(historyRefusal.notice).toBe(NO_PATIENT_HISTORY_OR_PII_NOTICE);
  });

  it('redacts accidental PII and clinical/substance history in local notes and builds offline complaint dossiers', () => {
    const raw =
      'Patient uses alcohol and had withdrawal seizures; Aadhaar 1234 5678 9012, phone 9876543210, UHID-998877, email family@example.com';
    const detection = containsSensitivePIIOrHistory(raw);
    expect(detection.hasSensitiveData).toBe(true);
    expect(detection.piiMatches).toContain('AADHAAR_NUMBER');
    expect(detection.piiMatches).toContain('INDIAN_PHONE');
    expect(detection.piiMatches).toContain('UHID_OR_MRN');
    expect(detection.piiMatches).toContain('EMAIL_ADDRESS');
    expect(detection.historyMatches).toContain('SUBSTANCE_USE_HISTORY');
    expect(detection.historyMatches).toContain('WITHDRAWAL_OR_CLINICAL_HISTORY');

    const redacted = redactSensitiveIdentifiersAndHistory(raw);
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('family@example.com');
    expect(redacted).not.toContain('UHID-998877');
    expect(redacted).not.toContain('withdrawal seizures');
    expect(redacted).toContain('[REDACTED_PII]');
    expect(redacted).toContain('[REDACTED_PATIENT_HISTORY]');

    const dossierResult = prepareLocalVerificationAndComplaintDossier({
      stateCode: 'UP',
      facilityName: 'Example Unverified Rehab',
      district: 'Lucknow',
      claimedCategory: FACILITY_CATEGORIES.UNVERIFIED_REHAB_CLAIM,
      disclosesRegistrationNumber: false,
      makesGuaranteedCureClaim: true,
      usesCoercivePickupOrRestraint: true,
      admissionMode: 'involuntary_or_supported',
      complaintCategory: COMPLAINT_CATEGORIES.PHYSICAL_ABUSE_OR_CHAINING,
      observedFlags: {
        chainingOrPhysicalRestraint: true,
        deniedRecordsOrFamilyContact: true,
      },
      visitDate: '2026-12-18',
      notes: 'Refused to show SMHA certificate; family contact 9876543210',
    });

    expect(dossierResult.allowed).toBe(true);
    expect(dossierResult.status).toBe('ready_for_local_review');
    expect(dossierResult.dossier.localOnlyPreparation).toBe(true);
    expect(dossierResult.dossier.collectsSensitivePatientHistory).toBe(false);
    expect(dossierResult.dossier.ranksOrRecommendsFacilities).toBe(false);
    expect(dossierResult.dossier.sensitiveInputRedacted).toBe(true);
    expect(dossierResult.dossier.notes).not.toContain('9876543210');
    expect(dossierResult.dossier.offlinePlaceholders.residentName).toBe('[FILL OFFLINE]');
    expect(dossierResult.dossier.escalation.urgentEmergencyNote).toMatch(/112.*108/);

    const exported = exportComplaintPreparationText(dossierResult);
    expect(exported).toContain('DE-ADDICTION CENTRE VERIFICATION & PATIENT-PROTECTION DOSSIER');
    expect(exported).toContain('High-Risk / Unverified Rehabilitation Claim');
    expect(exported).toContain('Section 95(1)(a)');
    expect(exported).toContain('https://jansunwai.up.nic.in');
    expect(exported).not.toContain('9876543210');

    const refusedExport = exportComplaintPreparationText(
      prepareLocalVerificationAndComplaintDossier({ requestType: 'recommend_treatment' })
    );
    expect(refusedExport).toContain('VERIFICATION & COMPLAINT DOSSIER NOT GENERATED');
  });

  it('provides escalation routes for unmapped states and an accurate navigator overview', () => {
    const routesUnmapped = buildComplaintEscalationRoutes({
      stateCode: 'GA',
      complaintCategory: COMPLAINT_CATEGORIES.UNREGISTERED_OPERATION,
    });
    expect(routesUnmapped.stateRecordAvailable).toBe(false);
    expect(routesUnmapped.routes.some((r) => r.officialPortalUrl === 'https://nhrc.nic.in')).toBe(
      true
    );

    const overview = getDeAddictionNavigatorOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.issueNumber).toBe(3335);
    expect(overview.nationalDirectoryCount).toBe(OFFICIAL_AUTHORITY_DIRECTORIES.length);
    expect(overview.verifiedStateRecordCodes).toContain('DL');
    expect(overview.verifiedStateRecordCodes).toContain('PB');
    expect(overview.verifiedFacilityRecordCount).toBe(0);
    expect(overview.safeguardCategories).toEqual([
      'consent',
      'dignity',
      'confidentiality',
      'emergency_care',
    ]);
    expect(overview.directories.every((d) => d.freshness.status === 'fresh')).toBe(true);
  });
});
