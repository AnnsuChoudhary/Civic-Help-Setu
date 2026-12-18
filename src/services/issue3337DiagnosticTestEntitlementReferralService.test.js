import { describe, it, expect } from 'vitest';
import {
  CLINICAL_INTERPRETATION_BOUNDARY_NOTICE,
  DIAGNOSTIC_TEST_CATALOG,
  ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE,
  FACILITY_TIERS,
  ISSUE_3337_METADATA,
  OFFICIAL_REFERRAL_LAB_DIRECTORY,
  OFFICIAL_SOURCES,
  PUBLIC_HEALTH_PROGRAMMES,
  REFERRAL_CONDITIONS,
  STATE_HEALTH_LAB_PORTALS,
  buildDiagnosticNavigationPacket,
  buildPatientPreparationChecklist,
  classifyDiagnosticNavigationQuery,
  evaluateSourceFreshness,
  exportDiagnosticChecklistSummary,
  getDiagnosticNavigatorOverview,
  inspectPrivacyAndClinicalBoundaries,
  isOfficialGovUrl,
  isValidIsoDate,
  locateOfficialReferralLabs,
  redactSensitiveIdentifiers,
  routeUncertainCaseToFacility,
  searchProgrammeDiagnosticEntitlements,
  separateEntitlementFromLiveAvailability,
} from './issue3337DiagnosticTestEntitlementReferralService.js';

describe('Issue #3337: Public Diagnostic-Test Entitlement and Referral-Lab Access Navigator', () => {
  it('enforces strict metadata flags for entitlement-vs-live separation, no clinical interpretation, and privacy', () => {
    expect(ISSUE_3337_METADATA.issueNumber).toBe(3337);
    expect(ISSUE_3337_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3337_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3337_METADATA.collectsMedicalRecords).toBe(false);
    expect(ISSUE_3337_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3337_METADATA.distinguishesEntitlementFromLiveAvailability).toBe(true);
    expect(ISSUE_3337_METADATA.providesLiveTestAvailability).toBe(false);
    expect(ISSUE_3337_METADATA.booksLabAppointments).toBe(false);
    expect(ISSUE_3337_METADATA.providesClinicalInterpretation).toBe(false);
    expect(ISSUE_3337_METADATA.interpretsTestResults).toBe(false);
    expect(ISSUE_3337_METADATA.recommendsTestsOrDiagnoses).toBe(false);
    expect(ISSUE_3337_METADATA.routesUncertainCasesToFacility).toBe(true);
  });

  it('uses only HTTPS .gov.in/.nic.in official URLs and valid verification dates across all sources, programmes, tests, and labs', () => {
    for (const source of OFFICIAL_SOURCES) {
      expect(isOfficialGovUrl(source.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(source.lastVerified)).toBe(true);
      expect(source.publicationDate === null || isValidIsoDate(source.publicationDate)).toBe(true);
    }
    for (const programme of Object.values(PUBLIC_HEALTH_PROGRAMMES)) {
      expect(isOfficialGovUrl(programme.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(programme.lastVerified)).toBe(true);
      expect(programme.eligibleFacilityTiers.length).toBeGreaterThan(0);
    }
    for (const test of DIAGNOSTIC_TEST_CATALOG) {
      expect(isOfficialGovUrl(test.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(test.lastVerified)).toBe(true);
      expect(test.programmeIds.length).toBeGreaterThan(0);
      expect(test.eligibleFacilityTiers.length).toBeGreaterThan(0);
      expect(Object.values(REFERRAL_CONDITIONS)).toContain(test.referralCondition);
    }
    for (const lab of OFFICIAL_REFERRAL_LAB_DIRECTORY) {
      expect(isOfficialGovUrl(lab.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(lab.lastVerified)).toBe(true);
    }
    for (const portal of Object.values(STATE_HEALTH_LAB_PORTALS)) {
      expect(isOfficialGovUrl(portal.portalUrl)).toBe(true);
      expect(isOfficialGovUrl(portal.grievanceUrl)).toBe(true);
      expect(isValidIsoDate(portal.lastVerified)).toBe(true);
    }
  });

  it('maps programmes, diagnostic tests, eligible facility tiers, and referral conditions accurately', () => {
    const tbSearch = searchProgrammeDiagnosticEntitlements({
      query: 'cbnaat',
      referenceDate: '2026-12-18',
    });
    expect(tbSearch.totalMatches).toBe(1);
    const cbnaat = tbSearch.matches[0];
    expect(cbnaat.id).toBe('tb-naat-cbnaat-truenat');
    expect(cbnaat.programmes[0].id).toBe('ntep_tb');
    expect(cbnaat.eligibleFacilityTiers).toContain(FACILITY_TIERS.CHC_BLOCK);
    expect(cbnaat.eligibleFacilityTiers).toContain(FACILITY_TIERS.SDH_DH);
    expect(cbnaat.referralCondition).toBe(REFERRAL_CONDITIONS.SPECIMEN_HUB_AND_SPOKE_TRANSPORT);
    expect(cbnaat.referralConditionDetails.patientTravelsToReferralLab).toBe(false);
    expect(cbnaat.freshness.status).toBe('fresh');

    const pmjaySearch = searchProgrammeDiagnosticEntitlements({
      programmeId: 'ab_pmjay_inpatient',
      referenceDate: '2026-12-18',
    });
    expect(pmjaySearch.totalMatches).toBeGreaterThan(0);
    const ctScan = pmjaySearch.matches.find((item) => item.id === 'inpatient-ct-mri-package-diagnostics');
    expect(ctScan).toBeTruthy();
    expect(ctScan.referralCondition).toBe(REFERRAL_CONDITIONS.INPATIENT_OR_EMPANELLED_PACKAGE_ONLY);
  });

  it('strictly distinguishes policy entitlement from live appointment slots and test availability', () => {
    const separation = separateEntitlementFromLiveAvailability({
      programmeId: 'ntep_tb',
      testId: 'tb-naat-cbnaat-truenat',
      facilityTier: FACILITY_TIERS.CHC_BLOCK,
      stateCode: 'MH',
    });
    expect(separation.entitlementPolicy.isPolicyGuidanceOnly).toBe(true);
    expect(separation.entitlementPolicy.programmeId).toBe('ntep_tb');
    expect(separation.liveAvailabilityAndScheduling.status).toBe('not_verified_live');
    expect(separation.liveAvailabilityAndScheduling.liveTestAvailabilityConfirmed).toBe(false);
    expect(separation.liveAvailabilityAndScheduling.reagentStockConfirmed).toBe(false);
    expect(separation.liveAvailabilityAndScheduling.appointmentBookingSupported).toBe(false);
    expect(separation.liveAvailabilityAndScheduling.recommendedVerificationStep).toContain('104 / 108');
    expect(separation.distinctionNotice).toBe(ENTITLEMENT_VS_LIVE_AVAILABILITY_NOTICE);

    const liveQuery = classifyDiagnosticNavigationQuery('Is CBNAAT reagent in stock today and can I book an appointment slot?');
    expect(liveQuery.primaryTrack).toBe('live_availability_distinction_confirm_at_facility');
    expect(liveQuery.asksLiveAvailabilityOrAppointment).toBe(true);
    expect(liveQuery.liveAvailabilityConfirmed).toBe(false);
  });

  it('locates official referral labs by state and programme with transparent NATIONAL fallback', () => {
    const tnLabs = locateOfficialReferralLabs({
      stateCode: 'TN',
      programmeId: 'ntep_tb',
      referenceDate: '2026-12-18',
    });
    expect(tnLabs.usedNationalFallback).toBe(false);
    expect(tnLabs.resolvedStateCode).toBe('TN');
    expect(tnLabs.labs.some((lab) => lab.id === 'ntep-nrl-nirt-chennai')).toBe(true);
    expect(tnLabs.liveAvailabilityConfirmed).toBe(false);

    const unknownState = locateOfficialReferralLabs({
      stateCode: 'XX',
      referenceDate: '2026-12-18',
    });
    expect(unknownState.usedNationalFallback).toBe(true);
    expect(unknownState.resolvedStateCode).toBe('NATIONAL');
    expect(unknownState.statePortal.portalUrl).toBe('https://nhm.gov.in');
  });

  it('builds a non-clinical patient preparation checklist and refuses clinical interpretation or PII/report uploads', () => {
    const checklist = buildPatientPreparationChecklist({
      testId: 'tb-naat-cbnaat-truenat',
      completedItemIds: ['clinician-test-requisition-slip'],
      noteText: 'Call PHC desk first. My Aadhaar is 1234 5678 9012 and phone 9876543210 and HbA1c is 8.4',
      blockedInputs: {
        aadhaar: '123456789012',
        reportFile: 'cbc_report.pdf',
      },
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.remoteUploadEnabled).toBe(false);
    expect(checklist.providesClinicalInterpretation).toBe(false);
    expect(checklist.interpretsTestResults).toBe(false);
    expect(checklist.completedCount).toBe(1);
    expect(checklist.items.some((i) => i.id === 'confirm-hub-and-spoke-sample-drop')).toBe(true);
    expect(checklist.items.some((i) => i.id === 'ask-clinician-pretest-instructions')).toBe(true);
    expect(checklist.offlineNoteTemplate).toContain('[FILL OFFLINE]');

    expect(checklist.privacyAudit.hasBlockedFields).toBe(true);
    expect(checklist.privacyAudit.blockedFields).toEqual(expect.arrayContaining(['aadhaar', 'reportFile']));
    expect(checklist.privacyAudit.hasSensitivePiiInText).toBe(true);
    expect(checklist.sanitizedScratchNote).not.toContain('1234 5678 9012');
    expect(checklist.sanitizedScratchNote).not.toContain('9876543210');
    expect(checklist.privacyAudit.clinicalInterpretationRefused).toBe(true);
    expect(checklist.clinicalBoundaryNotice).toBe(CLINICAL_INTERPRETATION_BOUNDARY_NOTICE);
  });

  it('refuses clinical interpretation queries and redacts sensitive identifiers cleanly', () => {
    const clinicalQuery = classifyDiagnosticNavigationQuery('Interpret my lab report creatinine is 2.1 and tell me which test should I take');
    expect(clinicalQuery.primaryTrack).toBe('clinical_interpretation_refused_route_to_clinician');
    expect(clinicalQuery.asksClinicalInterpretation).toBe(true);
    expect(clinicalQuery.clinicalInterpretationProvided).toBe(false);

    const emergencyQuery = classifyDiagnosticNavigationQuery('Severe chest pain and difficulty breathing right now');
    expect(emergencyQuery.primaryTrack).toBe('urgent_clinical_care_redirect');
    expect(emergencyQuery.asksEmergencyCare).toBe(true);

    const pii = redactSensitiveIdentifiers('ABHA 12-3456-7890-1234 UHID: HOSP99881 user@example.org');
    expect(pii.hadSensitiveContent).toBe(true);
    expect(pii.redactedText).not.toContain('user@example.org');
    expect(pii.redactedText).not.toContain('12-3456-7890-1234');
    expect(pii.redactedText).not.toContain('HOSP99881');

    const boundary = inspectPrivacyAndClinicalBoundaries({
      query: 'Is this normal reference range for bilirubin is 3.5?',
      nikshayId: 'NK12345',
    });
    expect(boundary.clinicalInterpretationRefused).toBe(true);
    expect(boundary.blockedFields).toContain('nikshayId');
  });

  it('evaluates source verification dates and flags stale (>180 days) or invalid dates for re-verification', () => {
    expect(evaluateSourceFreshness('2026-12-18', '2026-12-18').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-18').status).toBe('aging');
    const stale = evaluateSourceFreshness('2026-01-01', '2026-12-18');
    expect(stale.status).toBe('stale');
    expect(stale.needsReverification).toBe(true);
    expect(evaluateSourceFreshness('2026-02-30', '2026-12-18').needsReverification).toBe(true);
  });

  it('routes uncertain, unlisted, stale, or clinical cases directly to the appropriate public health facility', () => {
    const unlistedSearch = searchProgrammeDiagnosticEntitlements({
      query: 'rare genetic microarray panel',
      referenceDate: '2026-12-18',
    });
    expect(unlistedSearch.totalMatches).toBe(0);
    expect(unlistedSearch.uncertainCaseRouting.isUncertainCase).toBe(true);
    expect(unlistedSearch.uncertainCaseRouting.doNotGuessPolicy).toBe(true);
    expect(unlistedSearch.uncertainCaseRouting.uncertaintyReasons).toContain('unlisted_or_ambiguous_test');
    expect(unlistedSearch.uncertainCaseRouting.questionsToAskFacilityDesk.length).toBeGreaterThanOrEqual(3);

    const staleRouting = routeUncertainCaseToFacility({
      testId: 'haemoglobin-cbc',
      stateCode: 'ZZ',
      referenceDate: '2027-10-01',
    });
    expect(staleRouting.uncertaintyReasons).toEqual(
      expect.arrayContaining(['stale_source_verification', 'state_specific_schedule_unmapped_locally'])
    );

    const emergencyRouting = routeUncertainCaseToFacility({
      query: 'Patient has chest pain and difficulty breathing',
      stateCode: 'KL',
    });
    expect(emergencyRouting.recommendedFacilityRoute).toContain('108 / 112');
  });

  it('assembles a complete navigation packet, overview, and XSS-escaped printable export', () => {
    const packet = buildDiagnosticNavigationPacket({
      query: 'dengue elisa',
      stateCode: 'KA',
      completedItemIds: ['confirm-live-availability-before-travel'],
      noteText: '<script>alert(1)</script> Check DH Sentinel Hospital timings',
      referenceDate: '2026-12-18',
    });

    expect(packet.metadata.issueNumber).toBe(3337);
    expect(packet.entitlementResults.totalMatches).toBe(1);
    expect(packet.referralLabs.resolvedStateCode).toBe('KA');
    expect(packet.preparationChecklist.completedCount).toBe(1);
    expect(packet.uncertainCaseRouting).toBeNull();

    const exported = exportDiagnosticChecklistSummary(packet);
    expect(exported.localOnly).toBe(true);
    expect(exported.json.matchedTest.id).toBe('dengue-chikungunya-je-elisa');
    expect(exported.plainText).toContain('Policy Entitlement ≠ Live Availability');
    expect(exported.html).toContain('&lt;script&gt;');
    expect(exported.html).not.toContain('<script>');

    const overview = getDiagnosticNavigatorOverview({ referenceDate: '2026-12-18' });
    expect(overview.metadata.issueNumber).toBe(3337);
    expect(overview.testsCount).toBe(DIAGNOSTIC_TEST_CATALOG.length);
    expect(overview.referralLabsCount).toBe(OFFICIAL_REFERRAL_LAB_DIRECTORY.length);
    expect(overview.sources.every((s) => s.isOfficialGovUrl)).toBe(true);
  });
});
