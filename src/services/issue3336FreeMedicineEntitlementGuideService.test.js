import { describe, it, expect } from 'vitest';
import {
  EML_FORMULARY_STOCK_DISTINCTION_NOTICE,
  FACILITY_TIERS,
  GRIEVANCE_PREPARATION_CHECKLIST,
  ISSUE_3336_METADATA,
  LAYER_OUTCOME_CODES,
  MEDICINE_LIST_LAYERS,
  NATIONAL_FREE_MEDICINE_PROGRAMMES,
  NO_SUBSTITUTION_OR_TREATMENT_NOTICE,
  OFFICIAL_FACILITY_RECORDS,
  OFFICIAL_SOURCES,
  OFFICIAL_STATE_PROGRAMME_RECORDS,
  PHARMACY_COUNTER_ENQUIRY_CHECKLIST,
  buildGrievanceEscalationRoutes,
  buildGrievancePreparationChecklist,
  buildPharmacyCounterEnquiryChecklist,
  containsSensitivePII,
  distinguishMedicineListLayers,
  evaluateSourceFreshness,
  exportStockUnavailabilityReportText,
  generateStockUnavailabilityReport,
  getFreeMedicineGuideOverview,
  inspectClinicalAndPrivacyBoundaries,
  isOfficialGovUrl,
  isValidIsoDate,
  lookupProgrammeScope,
  redactSensitiveIdentifiers,
  validateOfficialScopeRecord,
} from './issue3336FreeMedicineEntitlementGuideService.js';

describe('Issue #3336: Government Hospital Free-Medicine Entitlement and Stock-Unavailability Complaint Guide', () => {
  it('enforces strict metadata flags for official-record gating, layer distinction, and no clinical substitution', () => {
    expect(ISSUE_3336_METADATA.issueNumber).toBe(3336);
    expect(ISSUE_3336_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3336_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3336_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3336_METADATA.collectsClinicalRecords).toBe(false);
    expect(ISSUE_3336_METADATA.showsStateScopeOnlyWithOfficialRecords).toBe(true);
    expect(ISSUE_3336_METADATA.showsFacilityScopeOnlyWithOfficialRecords).toBe(true);
    expect(ISSUE_3336_METADATA.distinguishesEmlFormularyAndStock).toBe(true);
    expect(ISSUE_3336_METADATA.providesCounterEnquiryAndGrievanceChecklist).toBe(true);
    expect(ISSUE_3336_METADATA.providesLiveFacilityStockStatus).toBe(false);
    expect(ISSUE_3336_METADATA.recommendsMedicationSubstitution).toBe(false);
    expect(ISSUE_3336_METADATA.recommendsTreatmentChanges).toBe(false);
    expect(ISSUE_3336_METADATA.recommendsDosageAdjustments).toBe(false);
  });

  it('uses only verified HTTPS .gov.in / .nic.in URLs and valid ISO dates across all official registries', () => {
    for (const source of OFFICIAL_SOURCES) {
      expect(isOfficialGovUrl(source.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(source.lastVerified)).toBe(true);
      expect(source.publicationDate === null || isValidIsoDate(source.publicationDate)).toBe(true);
      expect(source.isOfficial).toBe(true);
    }

    for (const programme of Object.values(NATIONAL_FREE_MEDICINE_PROGRAMMES)) {
      expect(isOfficialGovUrl(programme.officialSourceUrl)).toBe(true);
      expect(isValidIsoDate(programme.lastVerified)).toBe(true);
      expect(programme.coveredFacilityTiers.length).toBeGreaterThan(0);
    }

    for (const stateRecord of Object.values(OFFICIAL_STATE_PROGRAMME_RECORDS)) {
      expect(validateOfficialScopeRecord(stateRecord).valid).toBe(true);
      expect(isOfficialGovUrl(stateRecord.officialPortalUrl)).toBe(true);
      expect(isOfficialGovUrl(stateRecord.edlOrFormularyUrl)).toBe(true);
      expect(isOfficialGovUrl(stateRecord.grievancePortalUrl)).toBe(true);
      expect(isValidIsoDate(stateRecord.lastVerified)).toBe(true);
    }

    expect(OFFICIAL_FACILITY_RECORDS).toEqual([]);
  });

  it('evaluates source freshness accurately and rejects invalid/non-gov URLs', () => {
    expect(isOfficialGovUrl('https://nhm.gov.in')).toBe(true);
    expect(isOfficialGovUrl('https://jansunwai.up.nic.in')).toBe(true);
    expect(isOfficialGovUrl('http://nhm.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://example.com')).toBe(false);
    expect(isOfficialGovUrl('https://gov.in.fake.org')).toBe(false);

    expect(isValidIsoDate('2026-12-18')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);

    expect(evaluateSourceFreshness('2026-12-18', '2026-12-18').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-18').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-18').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-18').status).toBe('future_dated');
    expect(evaluateSourceFreshness(null, '2026-12-18').status).toBe('stale');
  });

  it('shows state and facility programme scope ONLY where verified official records exist', () => {
    const verifiedState = lookupProgrammeScope({
      stateCode: 'rj',
      facilityId: 'dh-jaipur-unregistered',
      facilityTier: FACILITY_TIERS.DH,
      referenceDate: '2026-12-18',
    });

    expect(verifiedState.stateScopeStatus).toBe('official_record_available');
    expect(verifiedState.stateScope.programmeName).toBe('Mukhyamantri Nishulk Dava Yojana (MNDY)');
    expect(verifiedState.stateScope.officialPortalUrl).toBe('https://rmsc.health.rajasthan.gov.in');
    expect(verifiedState.stateScope.coveredForSelectedTier).toBe(true);
    expect(verifiedState.facilityScopeStatus).toBe('no_official_record');
    expect(verifiedState.facilityScope).toBeNull();

    const unmappedState = lookupProgrammeScope({
      stateCode: 'GA',
      facilityTier: FACILITY_TIERS.PHC_UPHC,
      referenceDate: '2026-12-18',
    });
    expect(unmappedState.stateScopeStatus).toBe('no_official_record');
    expect(unmappedState.stateScope).toBeNull();
    expect(unmappedState.stateScopeMessage).toMatch(/No verified official state-level free-medicine record/i);
    expect(unmappedState.nationalProgrammes.some((p) => p.id === 'nhm_fdsi')).toBe(true);

    // Rejects unverified/non-gov custom facility records, accepts valid official facility records
    const withFakeAndValidFacilities = lookupProgrammeScope({
      stateCode: 'TN',
      facilityId: 'dh-madurai-01',
      facilityTier: FACILITY_TIERS.DH,
      customFacilityRecords: [
        {
          facilityId: 'dh-madurai-01',
          facilityName: 'Unofficial Blog Entry',
          programmeName: 'Fake Scope',
          officialSourceUrl: 'https://unofficial-hospital-blog.com',
          lastVerified: '2026-12-18',
          isOfficial: false,
          hasOfficialRecord: true,
        },
      ],
      referenceDate: '2026-12-18',
    });
    expect(withFakeAndValidFacilities.facilityScopeStatus).toBe('no_official_record');
    expect(withFakeAndValidFacilities.facilityScope).toBeNull();

    const withVerifiedFacility = lookupProgrammeScope({
      stateCode: 'TN',
      facilityId: 'dh-madurai-official',
      facilityTier: FACILITY_TIERS.DH,
      customFacilityRecords: [
        {
          facilityId: 'dh-madurai-official',
          facilityName: 'Government Rajaji Hospital / District Formulary Record',
          programmeName: 'TNMSC Institutional Formulary',
          officialSourceUrl: 'https://tnmsc.tn.gov.in',
          lastVerified: '2026-12-18',
          publicationDate: null,
          isOfficial: true,
          hasOfficialRecord: true,
        },
      ],
      referenceDate: '2026-12-18',
    });
    expect(withVerifiedFacility.facilityScopeStatus).toBe('official_record_available');
    expect(withVerifiedFacility.facilityScope.officialSourceUrl).toBe('https://tnmsc.tn.gov.in');
  });

  it('distinguishes essential-medicine lists, facility formularies, and actual counter stock availability', () => {
    expect(Object.keys(MEDICINE_LIST_LAYERS)).toEqual([
      'ESSENTIAL_MEDICINE_LIST',
      'FACILITY_FORMULARY',
      'ACTUAL_STOCK_AVAILABILITY',
    ]);

    // Case 1: On EDL + in facility formulary + out of stock at counter => genuine stockout
    const stockout = distinguishMedicineListLayers({
      inEssentialList: 'listed',
      inFacilityFormulary: 'included',
      counterStockStatus: 'out_of_stock',
      facilityTier: FACILITY_TIERS.DH,
      hasOfficialFormularyRecord: true,
    });
    expect(stockout.outcomeCode).toBe(LAYER_OUTCOME_CODES.ENTITLED_FORMULARY_STOCKOUT);
    expect(stockout.eligibleForStockoutGrievance).toBe(true);
    expect(stockout.liveStockConfirmedByGuide).toBe(false);
    expect(stockout.distinctionNotice).toBe(EML_FORMULARY_STOCK_DISTINCTION_NOTICE);

    // Case 2: On NLEM/State EDL, but NOT authorized for PHC tier => tier boundary, not stockout
    const tierBoundary = distinguishMedicineListLayers({
      inEssentialList: 'listed',
      inFacilityFormulary: 'not_included_for_tier',
      counterStockStatus: 'out_of_stock',
      facilityTier: FACILITY_TIERS.PHC_UPHC,
      hasOfficialFormularyRecord: true,
    });
    expect(tierBoundary.outcomeCode).toBe(LAYER_OUTCOME_CODES.ESSENTIAL_OUTSIDE_FACILITY_TIER);
    expect(tierBoundary.eligibleForStockoutGrievance).toBe(false);

    // Case 3: Available across all 3 layers
    const available = distinguishMedicineListLayers({
      inEssentialList: 'listed',
      inFacilityFormulary: 'included',
      counterStockStatus: 'in_stock',
      facilityTier: FACILITY_TIERS.CHC_SDH,
      hasOfficialFormularyRecord: true,
    });
    expect(available.outcomeCode).toBe(LAYER_OUTCOME_CODES.ENTITLED_AND_AVAILABLE);
    expect(available.eligibleForStockoutGrievance).toBe(false);

    // Case 4: Outside both EDL and formulary
    const outsideBoth = distinguishMedicineListLayers({
      inEssentialList: 'not_listed',
      inFacilityFormulary: 'not_listed',
      counterStockStatus: 'out_of_stock',
      facilityTier: FACILITY_TIERS.DH,
      hasOfficialFormularyRecord: true,
    });
    expect(outsideBoth.outcomeCode).toBe(LAYER_OUTCOME_CODES.OUTSIDE_EDL_AND_FORMULARY);
    expect(outsideBoth.eligibleForStockoutGrievance).toBe(false);

    // Case 5: No official formulary record available => require counter board verification
    const unverified = distinguishMedicineListLayers({
      inEssentialList: 'listed',
      inFacilityFormulary: 'unknown',
      counterStockStatus: 'not_checked',
      facilityTier: FACILITY_TIERS.DH,
      hasOfficialFormularyRecord: false,
    });
    expect(unverified.outcomeCode).toBe(LAYER_OUTCOME_CODES.UNVERIFIED_FORMULARY_CHECK_REQUIRED);
    expect(unverified.requiresCounterVerification).toBe(true);
  });

  it('builds pharmacy counter enquiry and grievance preparation checklists and tiered escalation routes', () => {
    const counter = buildPharmacyCounterEnquiryChecklist({
      facilityTier: FACILITY_TIERS.DH,
      programmeId: 'ntep_free_drugs',
      completedIds: ['cnt-generic-inn-check', 'cnt-displayed-edl-board'],
    });
    expect(counter.total).toBe(PHARMACY_COUNTER_ENQUIRY_CHECKLIST.length);
    expect(counter.completed).toBe(2);
    expect(counter.programmeContext.id).toBe('ntep_free_drugs');
    expect(counter.clinicalBoundaryNotice).toBe(NO_SUBSTITUTION_OR_TREATMENT_NOTICE);

    const grievanceVerified = buildGrievancePreparationChecklist({
      stateCode: 'OR',
      completedIds: ['grv-facility-identity'],
    });
    expect(grievanceVerified.total).toBe(GRIEVANCE_PREPARATION_CHECKLIST.length);
    expect(grievanceVerified.completed).toBe(1);
    expect(grievanceVerified.stateRecordAvailable).toBe(true);
    expect(grievanceVerified.verifiedStatePortal.grievancePortalUrl).toBe('https://health.odisha.gov.in');

    const routesUnmapped = buildGrievanceEscalationRoutes({ stateCode: 'ZZ' });
    const level3 = routesUnmapped.find((r) => r.level === 3);
    expect(level3.officialPortalUrl).toBeNull();
    expect(level3.unverifiedStateOmitted).toBe(true);
    expect(routesUnmapped.find((r) => r.level === 4).officialPortalUrl).toBe('https://pgportal.gov.in');
  });

  it('strictly refuses medication substitution or treatment change requests while allowing generic INN counter verification', () => {
    const substitutionPrompt = inspectClinicalAndPrivacyBoundaries({
      query: 'Paracetamol is out of stock, which alternative medicine can I take instead?',
    });
    expect(substitutionPrompt.allowed).toBe(false);
    expect(substitutionPrompt.refusalReason).toBe('CLINICAL_SUBSTITUTION_OR_TREATMENT_REFUSAL');
    expect(substitutionPrompt.notice).toBe(NO_SUBSTITUTION_OR_TREATMENT_NOTICE);

    const dosagePrompt = inspectClinicalAndPrivacyBoundaries({
      notes: 'Should I reduce dosage or stop taking my tablet until stock arrives?',
    });
    expect(dosagePrompt.allowed).toBe(false);

    const disallowedKeyResult = generateStockUnavailabilityReport({
      stateCode: 'KL',
      medicineName: 'Metformin',
      substituteMedicine: 'Glimepiride',
    });
    expect(disallowedKeyResult.allowed).toBe(false);
    expect(disallowedKeyResult.status).toBe('refused_clinical_boundary');
    expect(disallowedKeyResult.report).toBeNull();

    // Legitimate same-molecule generic counter verification must be allowed
    const genericCheck = inspectClinicalAndPrivacyBoundaries({
      notes: 'Asked counter to verify exact prescribed generic salt Metformin 500 mg plain tablet.',
    });
    expect(genericCheck.allowed).toBe(true);
  });

  it('generates a PII-redacted stock-unavailability report and exports plain-text summary with offline placeholders', () => {
    const rawNotes = 'Patient phone 9876543210, Aadhaar 1234 5678 9012, ABHA 12-3456-7890-1234, email test@example.com';
    expect(containsSensitivePII(rawNotes)).toBe(true);
    const redacted = redactSensitiveIdentifiers(rawNotes);
    expect(redacted).toContain('[REDACTED-PHONE]');
    expect(redacted).toContain('[REDACTED-ID]');
    expect(redacted).toContain('[REDACTED-ABHA]');
    expect(redacted).toContain('[REDACTED-EMAIL]');

    const reportResult = generateStockUnavailabilityReport({
      stateCode: 'KL',
      facilityName: 'General Hospital Ernakulam',
      facilityTier: FACILITY_TIERS.DH,
      district: 'Ernakulam',
      departmentOrCounter: 'OPD Pharmacy Window 2',
      visitDate: '2026-12-18',
      programmeId: 'nhm_fdsi',
      medicineName: 'Metformin Hydrochloride',
      strength: '500 mg',
      dosageForm: 'Tablet',
      inEssentialList: 'listed',
      inFacilityFormulary: 'included',
      hasOfficialFormularyRecord: true,
      counterStockStatus: 'out_of_stock',
      counterResponse: 'Told stock exhausted; contact 9876543210 later.',
      naEndorsementGiven: false,
      directedToBuyOutside: true,
      notes: rawNotes,
      counterChecklistCompletedIds: ['cnt-generic-inn-check', 'cnt-displayed-edl-board'],
      grievanceChecklistCompletedIds: ['grv-facility-identity', 'grv-visit-date-time'],
      referenceDate: '2026-12-18',
    });

    expect(reportResult.allowed).toBe(true);
    expect(reportResult.status).toBe('ready_for_local_review');
    expect(reportResult.report.piiRedacted).toBe(true);
    expect(reportResult.report.counterObservation.counterResponse).not.toContain('9876543210');
    expect(reportResult.report.counterObservation.notes).not.toContain('1234 5678 9012');
    expect(reportResult.report.layerAnalysis.outcomeCode).toBe(LAYER_OUTCOME_CODES.ENTITLED_FORMULARY_STOCKOUT);
    expect(reportResult.report.patientOfflinePlaceholders.opdOrRegistrationNumber).toBe('[FILL OFFLINE]');

    const exportedText = exportStockUnavailabilityReportText(reportResult);
    expect(exportedText).toContain('GOVERNMENT HOSPITAL FREE-MEDICINE STOCK-UNAVAILABILITY REPORT');
    expect(exportedText).toContain('Metformin Hydrochloride');
    expect(exportedText).toContain('Entitled facility-formulary medicine unavailable at counter (Stockout)');
    expect(exportedText).toContain('[FILL OFFLINE]');
    expect(exportedText).not.toContain('9876543210');

    const overview = getFreeMedicineGuideOverview({ referenceDate: '2026-12-18' });
    expect(overview.officialSourceCount).toBe(OFFICIAL_SOURCES.length);
    expect(overview.verifiedStateRecordCodes).toContain('KL');
    expect(overview.verifiedFacilityRecordCount).toBe(0);
  });
});
