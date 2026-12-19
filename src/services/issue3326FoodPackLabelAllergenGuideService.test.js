import { describe, it, expect } from 'vitest';
import {
  ALLERGEN_LABELLING_EXEMPTIONS,
  CONCERN_PATHWAYS,
  FSSAI_SPECIFIED_ALLERGENS,
  HEALTH_AND_NUTRITION_CLAIM_RULES,
  ISSUE_3326_METADATA,
  MANDATORY_LABEL_FIELDS,
  OBSERVATION_CLASSIFICATIONS,
  OFFICIAL_REFERRAL_LINKS,
  PATHWAY_SEPARATION_MATRIX,
  PRODUCT_LABEL_EVIDENCE_CHECKLIST,
  SOURCE_VERSION_INFO,
  SUSPECTED_VS_VERIFIED_COMPARISON,
  buildOfficialReferralPlan,
  buildProductLabelEvidenceChecklist,
  checkMedicalAdviceGuardrail,
  classifyFoodPackConcern,
  detectSensitivePII,
  evaluateIncompleteLabelSafety,
  evaluateOfficialFoodSafetyOutcome,
  evaluateSourceFreshness,
  explainFoodPackLabelFields,
  explainHealthAndNutritionClaimRules,
  exportFoodPackExplainerReportText,
  generateFoodPackExplainerReport,
  getFoodPackLabelGuideOverview,
  getSourceVersionDisplay,
  isOfficialGovUrl,
  isValidIsoDate,
  neutralizeAccusatoryLanguage,
  sanitizeReportText,
  validateFssaiLicenceNumber,
} from './issue3326FoodPackLabelAllergenGuideService.js';

describe('Issue #3326: Food-Pack Label, Allergen Declaration and Misleading Health-Claim Explainer', () => {
  it('exposes accurate metadata, regulatory source version, and verified HTTPS .gov.in/.nic.in URLs', () => {
    expect(ISSUE_3326_METADATA.issueNumber).toBe(3326);
    expect(ISSUE_3326_METADATA.localOnlyPreparation).toBe(true);
    expect(ISSUE_3326_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3326_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3326_METADATA.providesMedicalAdvice).toBe(false);
    expect(ISSUE_3326_METADATA.infersSafetyFromIncompleteLabels).toBe(false);
    expect(ISSUE_3326_METADATA.separatesAllergenFromGeneralFoodSafety).toBe(true);

    const versionDisplay = getSourceVersionDisplay({ referenceDate: '2026-12-19' });
    expect(versionDisplay.versionId).toBe(SOURCE_VERSION_INFO.versionId);
    expect(versionDisplay.labellingRegulations).toContain('Labelling and Display');
    expect(versionDisplay.claimsRegulations).toContain('Advertising and Claims');
    expect(versionDisplay.freshness.status).toBe('fresh');
    expect(isOfficialGovUrl(versionDisplay.officialReferenceUrl)).toBe(true);

    for (const link of OFFICIAL_REFERRAL_LINKS) {
      expect(isOfficialGovUrl(link.officialUrl)).toBe(true);
      if (link.alternateOfficialUrl) {
        expect(isOfficialGovUrl(link.alternateOfficialUrl)).toBe(true);
      }
      expect(isValidIsoDate(link.lastVerified)).toBe(true);
      expect(link.isOfficial).toBe(true);
    }

    expect(isOfficialGovUrl('http://www.fssai.gov.in')).toBe(false);
    expect(isOfficialGovUrl('https://fssai.gov.in.fake.example')).toBe(false);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
  });

  it('evaluates source freshness across fresh, aging, stale, and future-dated states', () => {
    expect(evaluateSourceFreshness('2026-12-19', '2026-12-19').status).toBe('fresh');
    expect(evaluateSourceFreshness('2026-08-01', '2026-12-19').status).toBe('aging');
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-19').status).toBe('stale');
    expect(evaluateSourceFreshness('2027-01-01', '2026-12-19').status).toBe('future_dated');
    expect(evaluateSourceFreshness('invalid', '2026-12-19').status).toBe('stale');
  });

  it('explains FSSAI 2020 mandatory label fields, 8 specified allergens, exemptions, and 14-digit licence format', () => {
    expect(MANDATORY_LABEL_FIELDS.length).toBeGreaterThanOrEqual(13);
    expect(FSSAI_SPECIFIED_ALLERGENS.length).toBe(8);
    expect(ALLERGEN_LABELLING_EXEMPTIONS.length).toBeGreaterThanOrEqual(4);

    const domestic = explainFoodPackLabelFields();
    expect(domestic.regulationRef).toContain('2020');
    expect(domestic.allergenFormatRule).toContain('Contains');
    expect(domestic.applicableFields.some((f) => f.id === 'allergen_declaration')).toBe(true);
    expect(domestic.applicableFields.some((f) => f.id === 'country_of_origin')).toBe(false);

    const importedEcom = explainFoodPackLabelFields({
      isImported: true,
      hasSpecialPreparationOrStorage: true,
      hasSweetenerCaffeineOrPolyols: true,
      isEcommerceListing: true,
    });
    expect(importedEcom.applicableFields.some((f) => f.id === 'country_of_origin')).toBe(true);
    expect(importedEcom.applicableFields.some((f) => f.id === 'instructions_for_use')).toBe(true);
    expect(importedEcom.applicableFields.some((f) => f.id === 'specific_mandatory_warnings')).toBe(true);
    expect(importedEcom.applicableFields.some((f) => f.id === 'lot_code_batch_id')).toBe(false);
    expect(importedEcom.ecommerceNote).toContain('Regulation 5');

    expect(validateFssaiLicenceNumber('10012011000123')).toMatchObject({
      valid: true,
      tier: 'Basic Registration (Small/Petty FBO)',
    });
    expect(validateFssaiLicenceNumber('21520123456789')).toMatchObject({
      valid: true,
      tier: 'State Licence',
    });
    expect(validateFssaiLicenceNumber('30019000123456').valid).toBe(true);
    expect(validateFssaiLicenceNumber('12345').valid).toBe(false);
  });

  it('explains FSSAI 2018 Advertising & Claims rules including disease-cure bans and restricted descriptors', () => {
    expect(HEALTH_AND_NUTRITION_CLAIM_RULES.length).toBe(5);

    const allClaims = explainHealthAndNutritionClaimRules();
    expect(allClaims.regulationRef).toContain('2018');
    expect(allClaims.supplementaryRef).toContain('CCPA');

    const diseaseRules = explainHealthAndNutritionClaimRules({ claimType: 'disease_or_health_claim' });
    expect(diseaseRules.rules).toHaveLength(1);
    expect(diseaseRules.rules[0].ruleRef).toContain('Reg. 10 & 11');
  });

  it('strictly separates allergen declaration concerns, misleading claims, general food-safety incidents, and medical emergencies', () => {
    expect(PATHWAY_SEPARATION_MATRIX).toHaveLength(4);
    expect(SUSPECTED_VS_VERIFIED_COMPARISON).toHaveLength(4);

    const allergenCase = classifyFoodPackConcern({
      missingAllergenDeclaration: true,
    });
    expect(allergenCase.pathway).toBe(CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN);
    expect(allergenCase.classification).toBe(
      OBSERVATION_CLASSIFICATIONS.SUSPECTED_MISSING_ALLERGEN_DECLARATION
    );
    expect(allergenCase.isVerifiedViolation).toBe(false);
    expect(allergenCase.isSafeToConsume).toBeNull();

    const generalIncident = classifyFoodPackConcern({
      hasSpoilageOrMould: true,
      hasForeignMatter: true,
    });
    expect(generalIncident.pathway).toBe(CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT);
    expect(generalIncident.classification).toBe(
      OBSERVATION_CLASSIFICATIONS.SUSPECTED_GENERAL_FOOD_SAFETY_INCIDENT
    );
    expect(generalIncident.isVerifiedViolation).toBe(false);

    const claimCase = classifyFoodPackConcern({
      hasDiseaseCureClaim: true,
    });
    expect(claimCase.pathway).toBe(CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM);
    expect(claimCase.classification).toBe(
      OBSERVATION_CLASSIFICATIONS.SUSPECTED_MISLEADING_HEALTH_OR_DISEASE_CLAIM
    );
    expect(claimCase.primaryRoute).toBe('https://consumerhelpline.gov.in');

    const emergencyCase = classifyFoodPackConcern({
      hasAcuteSymptoms: true,
      missingAllergenDeclaration: true,
    });
    expect(emergencyCase.pathway).toBe(CONCERN_PATHWAYS.ACUTE_MEDICAL_EMERGENCY);
    expect(emergencyCase.primaryRoute).toContain('112');
    expect(emergencyCase.isSafeToConsume).toBeNull();
  });

  it('never infers safety from incomplete labels and refuses individualized medical advice', () => {
    const incomplete = evaluateIncompleteLabelSafety({
      hasIngredientsList: false,
      hasAllergenDeclaration: false,
      partiallyCroppedOrBlurry: true,
      fssaiLicenceNumber: '999',
    });
    expect(incomplete.isIncomplete).toBe(true);
    expect(incomplete.safetyInferenceStatus).toBe('cannot_infer_safety');
    expect(incomplete.isSafeToConsume).toBeNull();
    expect(incomplete.cannotConfirmAllergenFree).toBe(true);
    expect(incomplete.infersSafetyFromIncompleteLabel).toBe(false);
    expect(incomplete.missingCriticalFields).toContain('list_of_ingredients');
    expect(incomplete.missingCriticalFields).toContain('valid_14_digit_fssai_licence');

    const completeCheck = evaluateIncompleteLabelSafety({
      hasIngredientsList: true,
      hasAllergenDeclaration: true,
      hasFssaiLicence: true,
      hasDateMarking: true,
      fssaiLicenceNumber: '10012011000123',
    });
    expect(completeCheck.isIncomplete).toBe(false);
    expect(completeCheck.isSafeToConsume).toBeNull();
    expect(completeCheck.cannotConfirmAllergenFree).toBe(true);

    const medicalRefusal = checkMedicalAdviceGuardrail(
      'Can I eat this biscuit safely with my child peanut allergy or how much is safe?'
    );
    expect(medicalRefusal.refused).toBe(true);
    expect(medicalRefusal.providesMedicalAdvice).toBe(false);
    expect(medicalRefusal.clinicalReferral).toContain('112');

    const nonMedicalQuery = checkMedicalAdviceGuardrail(
      'The back label lists milk solids in ingredients but omits the Contains Milk line.'
    );
    expect(nonMedicalQuery.refused).toBe(false);
    expect(nonMedicalQuery.providesMedicalAdvice).toBe(false);
  });

  it('requires a dated official officer order before marking a verified violation', () => {
    const pending = evaluateOfficialFoodSafetyOutcome({
      officialStatus: 'confirmed_misbranding_or_claim_violation',
      issuedByDesignatedOrAdjudicatingOfficer: false,
      orderDate: '2026-12-19',
    });
    expect(pending.isVerifiedViolation).toBe(false);

    const confirmed = evaluateOfficialFoodSafetyOutcome({
      officialStatus: 'confirmed_misbranding_or_claim_violation',
      issuedByDesignatedOrAdjudicatingOfficer: true,
      orderDate: '2026-12-19',
    });
    expect(confirmed.isVerifiedViolation).toBe(true);
    expect(confirmed.orderDate).toBe('2026-12-19');
  });

  it('builds tailored product-label evidence checklists and prioritized official referral plans', () => {
    expect(PRODUCT_LABEL_EVIDENCE_CHECKLIST.length).toBe(8);

    const allergenChecklist = buildProductLabelEvidenceChecklist({
      pathway: CONCERN_PATHWAYS.ALLERGEN_DECLARATION_CONCERN,
      isEcommerce: true,
      completedIds: ['front_pdp_photo', 'ingredients_and_allergen_box_photo'],
    });
    expect(allergenChecklist.items.some((i) => i.id === 'ecommerce_listing_screenshot')).toBe(true);
    expect(allergenChecklist.completed).toBe(2);
    expect(allergenChecklist.readyForSubmission).toBe(false);

    const incidentChecklist = buildProductLabelEvidenceChecklist({
      pathway: CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
      isEcommerce: false,
    });
    expect(incidentChecklist.items.some((i) => i.id === 'intact_sample_pack_preservation')).toBe(true);
    expect(incidentChecklist.items.some((i) => i.id === 'ecommerce_listing_screenshot')).toBe(false);

    const claimReferrals = buildOfficialReferralPlan({
      pathway: CONCERN_PATHWAYS.MISLEADING_HEALTH_CLAIM,
      referenceDate: '2026-12-19',
    });
    expect(claimReferrals.links[0].id).toBe('national-consumer-helpline');
    expect(claimReferrals.links.some((l) => l.id === 'doca-ccpa')).toBe(true);

    const incidentReferrals = buildOfficialReferralPlan({
      pathway: CONCERN_PATHWAYS.GENERAL_FOOD_SAFETY_INCIDENT,
      referenceDate: '2026-12-19',
    });
    expect(incidentReferrals.links[0].id).toBe('fssai-food-safety-connect');
    expect(incidentReferrals.links.some((l) => l.id === 'doca-ccpa')).toBe(false);
  });

  it('redacts sensitive PII, neutralizes accusatory language, generates local-only report, and exports clean text', () => {
    const pii = detectSensitivePII('Call 9876543210 or email user@example.com ref GRV-2026-123456');
    expect(pii).toEqual(expect.arrayContaining(['phone', 'email', 'reference_id']));

    expect(sanitizeReportText('Aadhaar 1234 5678 9012 and key sk_live_secretvalue123')).toContain(
      '[REDACTED_'
    );

    const neutralized = neutralizeAccusatoryLanguage('This fraudulent scam product is illegal.');
    expect(neutralized.reframedTerms).toEqual(expect.arrayContaining(['fraudulent', 'scam', 'illegal']));
    expect(neutralized.text).not.toMatch(/\bfraudulent\b/i);

    const result = generateFoodPackExplainerReport({
      productName: 'Nutri Crunch Bar',
      brandOrManufacturer: 'Example Foods',
      batchOrLotCode: 'LOT-88A',
      purchaseDate: '2026-12-18',
      fssaiLicenceNumber: '10012011000123',
      missingAllergenDeclaration: true,
      isEcommerce: true,
      notes: 'Fraudulent pack missing Contains Peanut line; call 9876543210.',
      referenceDate: '2026-12-19',
    });

    expect(result.status).toBe('ready_for_local_review');
    expect(result.report.localOnlyPreparation).toBe(true);
    expect(result.report.providesMedicalAdvice).toBe(false);
    expect(result.report.infersSafetyFromIncompleteLabels).toBe(false);
    expect(result.report.isVerifiedViolation).toBe(false);
    expect(result.report.piiDetectedAndRedacted).toContain('phone');
    expect(result.report.notes).toContain('[REDACTED_PHONE]');
    expect(result.report.notes).not.toContain('9876543210');

    const exported = exportFoodPackExplainerReportText(result);
    expect(exported).toContain('FOOD-PACK LABEL, ALLERGEN & HEALTH-CLAIM EXPLAINER REPORT');
    expect(exported).toContain('10012011000123');
    expect(exported).toContain('https://foscos.fssai.gov.in/consumergrievance/');

    const medicalQueryResult = generateFoodPackExplainerReport({
      queryText: 'Can I eat this with my peanut allergy?',
      hasAllergenDeclaration: false,
      hasIngredientsList: false,
      referenceDate: '2026-12-19',
    });
    expect(medicalQueryResult.status).toBe('medical_advice_refused_regulatory_guidance_only');
    expect(medicalQueryResult.report.classificationResult.isSafeToConsume).toBeNull();

    const overview = getFoodPackLabelGuideOverview({ referenceDate: '2026-12-19' });
    expect(overview.metadata.issueNumber).toBe(3326);
    expect(overview.specifiedAllergenCount).toBe(8);
    expect(overview.pathwaySeparationMatrix).toHaveLength(4);
  });
});
