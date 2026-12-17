import { describe, expect, it } from 'vitest';
import {
  AGRONOMIC_BOUNDARY_POLICY,
  CORRECTION_MISMATCH_CATEGORIES,
  EXTENSION_OFFICER_ROLES,
  ISSUE_3354_METADATA,
  NO_CREDENTIALS_POLICY,
  OFFICIAL_SHC_PORTALS,
  RETRIEVAL_ISSUE_GUIDES,
  SCOPE_BOUNDARY_NOTE,
  SHC_RETRIEVAL_CHANNELS,
  SOIL_TEST_INTERPRETATION_LIMITS,
  SOIL_TEST_PARAMETERS,
  STATE_SOIL_TESTING_LAB_ROUTES,
  UNIT_EXPLANATIONS,
  buildCorrectionRequestChecklist,
  buildSoilHealthPrepSheetHtml,
  checkCropDosageRequestRefusal,
  evaluatePortalVerificationFreshness,
  explainSoilParameter,
  getExtensionOfficerReferral,
  getShcRetrievalGuide,
  getSoilHealthCardAssistant,
  interpretSoilHealthCardSummary,
  routeSoilHealthPortalAndLab,
  sanitizeFarmerSoilInput,
} from './issue3354SoilHealthCardService.js';

describe('issue3354SoilHealthCardService', () => {
  it('declares explicit non-prescriptive agronomic, zero-credential, and non-duplication metadata', () => {
    expect(ISSUE_3354_METADATA.issueNumber).toBe(3354);
    expect(ISSUE_3354_METADATA.prescribesChemicalDosage).toBe(false);
    expect(ISSUE_3354_METADATA.prescribesCropSpecificFertilizer).toBe(false);
    expect(ISSUE_3354_METADATA.defersAgronomicDecisionsToExtensionOfficers).toBe(true);
    expect(ISSUE_3354_METADATA.requestsLoginCredentials).toBe(false);
    expect(ISSUE_3354_METADATA.asksForAadhaarOrPan).toBe(false);
    expect(ISSUE_3354_METADATA.asksForBankCredentials).toBe(false);
    expect(ISSUE_3354_METADATA.storesCredentials).toBe(false);
    expect(SCOPE_BOUNDARY_NOTE.excludedWithoutDuplication.length).toBeGreaterThanOrEqual(3);
  });

  it('links to official Soil Health Card portal and state soil-testing laboratories across states', () => {
    const shcPortal = OFFICIAL_SHC_PORTALS.find((p) => p.id === 'national-shc-portal');
    expect(shcPortal.url).toBe('https://soilhealth.dac.gov.in');
    expect(OFFICIAL_SHC_PORTALS.every((p) => p.url.startsWith('https://'))).toBe(true);
    expect(STATE_SOIL_TESTING_LAB_ROUTES.length).toBeGreaterThanOrEqual(14);

    const mh = routeSoilHealthPortalAndLab({
      stateCodeOrName: 'MH',
      districtName: 'Nashik',
      asOfDate: new Date('2026-12-17'),
    });
    expect(mh.matched).toBe(true);
    expect(mh.stateName).toBe('Maharashtra');
    expect(mh.districtName).toBe('Nashik');
    expect(mh.shcPortalUrl).toBe('https://soilhealth.dac.gov.in');
    expect(mh.statePortalUrl).toMatch(/^https:\/\//);
    expect(mh.soilTestingLabNetwork).toMatch(/Soil Testing Lab/i);
    expect(mh.freshness.status).toBe('FRESH');

    const upByName = routeSoilHealthPortalAndLab({
      stateCodeOrName: 'uttar pradesh',
      asOfDate: new Date('2026-12-17'),
    });
    expect(upByName.matched).toBe(true);
    expect(upByName.stateCode).toBe('UP');
    expect(upByName.statePortalUrl).toBe('https://agriculture.up.gov.in');
  });

  it('provides national fallback and stale-verification alerts for unindexed states or aged dates', () => {
    const fallback = routeSoilHealthPortalAndLab({
      stateCodeOrName: 'Goa',
      asOfDate: new Date('2027-06-01'),
    });
    expect(fallback.matched).toBe(false);
    expect(fallback.nationalShcPortal.url).toBe('https://soilhealth.dac.gov.in');
    expect(fallback.availableStates.length).toBe(STATE_SOIL_TESTING_LAB_ROUTES.length);
    expect(fallback.freshness.status).toBe('STALE_VERIFY_OFFICIAL_PORTAL');

    const unknownFreshness = evaluatePortalVerificationFreshness('invalid-date');
    expect(unknownFreshness.isFresh).toBe(false);
    expect(unknownFreshness.status).toBe('UNKNOWN');
  });

  it('provides SHC retrieval channels and troubleshooting guides without asking for credentials', () => {
    expect(SHC_RETRIEVAL_CHANNELS.length).toBe(3);
    expect(RETRIEVAL_ISSUE_GUIDES.length).toBe(4);

    const guide = getShcRetrievalGuide({
      preferredChannelId: 'csc_or_vlw_assisted',
      issueId: 'RECORD_NOT_FOUND_ONLINE',
      stateCodeOrName: 'PB',
    });
    expect(guide.selectedChannel.id).toBe('csc_or_vlw_assisted');
    expect(guide.troubleshootingGuide.id).toBe('RECORD_NOT_FOUND_ONLINE');
    expect(guide.portalRouting.stateCode).toBe('PB');
    expect(guide.privacyPolicy).toBe(NO_CREDENTIALS_POLICY);
  });

  it('explains soil-test units, parameters, rating bands, and limits without prescribing chemical dosage', () => {
    expect(SOIL_TEST_PARAMETERS.length).toBe(12);
    expect(UNIT_EXPLANATIONS.map((u) => u.unit)).toEqual(['pH', 'dS/m', '%', 'kg/ha', 'ppm']);
    expect(SOIL_TEST_INTERPRETATION_LIMITS.length).toBe(4);

    const phAcidic = explainSoilParameter('pH', 5.8);
    expect(phAcidic.found).toBe(true);
    expect(phAcidic.classification.status).toBe('STRONGLY_ACIDIC');
    expect(phAcidic.prescribesChemicalDosage).toBe(false);
    expect(phAcidic.prescribesCropSpecificFertilizer).toBe(false);
    expect(phAcidic.defersAgronomicDecisionsToExtensionOfficers).toBe(true);

    const nLow = explainSoilParameter('N', 210);
    expect(nLow.unit).toBe('kg/ha');
    expect(nLow.classification.status).toBe('LOW');

    const znDeficient = explainSoilParameter('Zn', 0.4);
    expect(znDeficient.unit).toBe('ppm (mg/kg)');
    expect(znDeficient.classification.status).toBe('DEFICIENT');

    const implausiblePh = explainSoilParameter('pH', 13.2);
    expect(implausiblePh.plausibilityWarning).toMatch(/transcription error|contaminated/i);

    const unknownParam = explainSoilParameter('XYZ');
    expect(unknownParam.found).toBe(false);
    expect(unknownParam.prescribesChemicalDosage).toBe(false);
  });

  it('refuses crop-specific fertilizer/chemical dosage queries and redirects to qualified extension officers', () => {
    const refusal = checkCropDosageRequestRefusal('How much Urea and DAP dosage for wheat per acre?');
    expect(refusal.isDosageRequest).toBe(true);
    expect(refusal.matchedTerms).toContain('urea');
    expect(refusal.matchedTerms).toContain('dap');
    expect(refusal.matchedTerms).toContain('dosage');
    expect(refusal.prescribesChemicalDosage).toBe(false);
    expect(refusal.prescribesCropSpecificFertilizer).toBe(false);
    expect(refusal.policy).toBe(AGRONOMIC_BOUNDARY_POLICY);
    expect(refusal.recommendedOfficers).toEqual(EXTENSION_OFFICER_ROLES);

    const summary = interpretSoilHealthCardSummary({
      readings: { pH: 8.7, EC: 2.3, OC: 0.35, N: 190, P: 14, K: 210, Zn: 0.45 },
      farmerQuery: 'Tell me NPK dose for paddy',
      stateCodeOrName: 'KA',
    });
    expect(summary.prescribesChemicalDosage).toBe(false);
    expect(summary.dosageGuard.isDosageRequest).toBe(true);
    expect(summary.explainedParameters.length).toBe(7);
    expect(summary.flaggedAttentionAreas.map((a) => a.code)).toEqual(['pH', 'EC', 'OC', 'N', 'Zn']);
    expect(summary.extensionOfficerReferral.defersAgronomicDecisionsToExtensionOfficers).toBe(true);
    expect(summary.extensionOfficerReferral.stateExtensionNetwork.stateName).toBe('Karnataka');
  });

  it('builds a complete correction request checklist for mismatched plot and farmer details', () => {
    expect(CORRECTION_MISMATCH_CATEGORIES.length).toBe(6);

    const incomplete = buildCorrectionRequestChecklist({
      mismatchTypes: ['FARMER_NAME_OR_GUARDIAN_MISMATCH', 'SURVEY_KHASRA_PLOT_MISMATCH'],
      stateCodeOrName: 'MP',
      availableDocuments: ['existing_shc_or_sample_id'],
    });
    expect(incomplete.readinessStatus).toBe('GATHER_MISSING_DOCUMENTS');
    expect(incomplete.requiresFieldResampling).toBe(false);
    expect(incomplete.readyDocumentIds).toEqual(['existing_shc_or_sample_id']);
    expect(incomplete.missingMandatoryDocuments.map((d) => d.id)).toContain('ror_land_record_extract');
    expect(incomplete.submissionOffice).toMatch(/SADO|RAEO|DDA/);

    const resamplingCase = buildCorrectionRequestChecklist({
      mismatchTypes: ['SAMPLE_OR_GEO_COORDINATE_MISMATCH'],
      stateCodeOrName: 'RJ',
      availableDocuments: [
        'existing_shc_or_sample_id',
        'sample_collection_ack_slip',
        'ror_land_record_extract',
        'correction_application_note',
      ],
    });
    expect(resamplingCase.requiresFieldResampling).toBe(true);
    expect(resamplingCase.readinessStatus).toBe('READY_TO_SUBMIT_AT_AGRICULTURE_OFFICE');
  });

  it('directs agronomic decisions to qualified extension officers with topic-specific reasons', () => {
    const referral = getExtensionOfficerReferral({
      stateCodeOrName: 'TN',
      flaggedParameters: ['pH', 'B'],
      topic: 'micronutrient_and_soil_reaction',
    });
    expect(referral.defersAgronomicDecisionsToExtensionOfficers).toBe(true);
    expect(referral.prescribesChemicalDosage).toBe(false);
    expect(referral.reasonsForHumanExtension.some((r) => /saline|alkaline|acidic/i.test(r))).toBe(true);
    expect(referral.reasonsForHumanExtension.some((r) => /toxicity/i.test(r))).toBe(true);
    expect(referral.stateExtensionNetwork.extensionUniversities).toMatch(/TNAU/);
  });

  it('redacts prohibited PII fields and inline sensitive identifiers', () => {
    const result = sanitizeFarmerSoilInput({
      stateCodeOrName: 'MH',
      aadhaar: '1234-5678-9012',
      otp: '991122',
      mobile: '9876543210',
      districtName: 'Pune contact 9876543210 pan ABCDE1234F',
    });

    expect(result.redactedCount).toBe(4);
    expect(result.sanitized.aadhaar).toBeUndefined();
    expect(result.sanitized.otp).toBeUndefined();
    expect(result.sanitized.mobile).toBeUndefined();
    expect(result.sanitized.districtName).toBe('Pune contact [REDACTED_PII] pan [REDACTED_PII]');
    expect(() => sanitizeFarmerSoilInput(null)).toThrow();
  });

  it('generates an XSS-escaped offline preparation sheet and full assistant aggregate', () => {
    const html = buildSoilHealthPrepSheetHtml({
      stateCodeOrName: 'GJ',
      districtName: '<script>alert(1)</script>Anand',
      mismatchTypes: ['AREA_OR_IRRIGATION_MISMATCH'],
      readings: { pH: 7.2, OC: 0.62, N: 310 },
      availableDocuments: ['existing_shc_or_sample_id'],
    });

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Anand');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('https://soilhealth.dac.gov.in');
    expect(html).toContain('https://kvk.icar.gov.in');

    const assistant = getSoilHealthCardAssistant({
      stateCodeOrName: 'UP',
      districtName: 'Barabanki',
      asOfDate: new Date('2026-12-17'),
      preferredChannelId: 'shc_portal_print',
      retrievalIssueId: 'SAMPLE_STATUS_PENDING_AT_LAB',
      readings: { pH: 7.4, N: 250, Zn: 0.5 },
      farmerQuery: 'How much urea should I put in wheat?',
      mismatchTypes: ['SURVEY_KHASRA_PLOT_MISMATCH'],
      availableDocuments: ['existing_shc_or_sample_id'],
    });

    expect(assistant.metadata.issueNumber).toBe(3354);
    expect(assistant.portalAndLabRouting.stateCode).toBe('UP');
    expect(assistant.retrievalGuide.troubleshootingGuide.id).toBe('SAMPLE_STATUS_PENDING_AT_LAB');
    expect(assistant.parameterSummary.dosageGuard.isDosageRequest).toBe(true);
    expect(assistant.parameterSummary.prescribesChemicalDosage).toBe(false);
    expect(assistant.correctionChecklist.selectedMismatches[0].id).toBe('SURVEY_KHASRA_PLOT_MISMATCH');
  });
});
