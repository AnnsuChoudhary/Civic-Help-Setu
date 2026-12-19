import { describe, expect, it } from 'vitest';
import {
  ISSUE_3338_METADATA,
  MEDICAL_ADVICE_BOUNDARY_NOTICE,
  NO_MEDICAL_UPLOAD_PRIVACY_NOTICE,
  PATHWAY_TYPES,
  SCHOOL_PROGRAMME_TYPES,
  OFFICIAL_SCHEME_AND_REGULATORY_SOURCES,
  PATHWAY_DISTINCTION_GUIDES,
  SCHOOL_AND_DEPARTMENT_CONTACTS,
  containsSensitivePII,
  redactSensitiveText,
  evaluateSourceFreshness,
  inspectPrivacyAndClinicalBoundaries,
  classifySchoolMealConcern,
  locateSchoolMealContacts,
  buildPrivacySafeAccommodationChecklist,
  draftPrivacySafeSchoolRequestOutline,
  exportPrivacySafeChecklistSummary,
  getSchoolMealAccommodationOverview,
} from './issue3338SchoolMealSpecialDietAllergyGuideService';

describe('issue3338SchoolMealSpecialDietAllergyGuideService', () => {
  it('exposes official PM POSHAN, RTE SMC, FSSAI, Samagra Shiksha, NCPCR, and CPGRAMS guidance with verified HTTPS sources', () => {
    expect(ISSUE_3338_METADATA.issueNumber).toBe(3338);
    expect(ISSUE_3338_METADATA.requiresMedicalRecordUpload).toBe(false);
    expect(ISSUE_3338_METADATA.collectsMedicalRecords).toBe(false);
    expect(ISSUE_3338_METADATA.providesMedicalDietaryAdvice).toBe(false);
    expect(ISSUE_3338_METADATA.directsClinicalDecisionsToQualifiedProfessional).toBe(true);
    expect(ISSUE_3338_METADATA.distinguishesAccommodationAuditAndFoodSafety).toBe(true);

    const pmPoshan = OFFICIAL_SCHEME_AND_REGULATORY_SOURCES.find((s) => s.id === 'pm-poshan-portal');
    expect(pmPoshan).toBeDefined();
    expect(pmPoshan.url).toBe('https://pmposhan.education.gov.in');

    const fssai = OFFICIAL_SCHEME_AND_REGULATORY_SOURCES.find((s) => s.id === 'fssai-eat-right-school');
    expect(fssai).toBeDefined();
    expect(fssai.url).toBe('https://eatrightindia.gov.in/eatrightschool');

    for (const source of OFFICIAL_SCHEME_AND_REGULATORY_SOURCES) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(source.publishedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(source.isOfficial).toBe(true);
    }

    expect(SCHOOL_AND_DEPARTMENT_CONTACTS.map((c) => c.tier)).toEqual([
      'school_classroom_and_head',
      'school_management_committee',
      'block_education_officer',
      'district_education_and_nodal',
      'state_and_national_escalation',
    ]);
  });

  it('distinguishes special-diet accommodation requests from meal-delivery social audits, food-safety complaints, and emergencies', () => {
    expect(PATHWAY_DISTINCTION_GUIDES.map((g) => g.pathway)).toEqual([
      PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION,
      PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
      PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT,
      PATHWAY_TYPES.ALLERGY_EMERGENCY_FIRST_RESPONSE,
    ]);

    const accommodation = classifySchoolMealConcern({
      medicallyAdvisedRestriction: true,
      foodAllergyConcern: true,
    });
    expect(accommodation.primaryPathway).toBe(PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION);
    expect(accommodation.conflationDetected).toBe(false);
    expect(accommodation.providesMedicalDietaryAdvice).toBe(false);

    const socialAudit = classifySchoolMealConcern({
      irregularMealDelivery: true,
      missingMenuOrRationNorms: true,
      socialAuditReview: true,
    });
    expect(socialAudit.primaryPathway).toBe(PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT);
    expect(socialAudit.conflationDetected).toBe(false);

    const foodSafety = classifySchoolMealConcern({
      spoiledOrStaleFood: true,
      unhygienicKitchen: true,
    });
    expect(foodSafety.primaryPathway).toBe(PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT);
    expect(foodSafety.conflationDetected).toBe(false);

    const mixed = classifySchoolMealConcern({
      foodAllergyConcern: true,
      spoiledOrStaleFood: true,
      irregularMealDelivery: true,
    });
    expect(mixed.primaryPathway).toBe(PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION);
    expect(mixed.conflationDetected).toBe(true);
    expect(mixed.secondaryPathways).toEqual([
      PATHWAY_TYPES.FOOD_SAFETY_COMPLAINT,
      PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    ]);

    const emergency = classifySchoolMealConcern({
      activeAllergicReaction: true,
      breathingDifficulty: true,
      foodAllergyConcern: true,
    });
    expect(emergency.primaryPathway).toBe(PATHWAY_TYPES.ALLERGY_EMERGENCY_FIRST_RESPONSE);
    expect(emergency.requiresImmediateMedicalAttention).toBe(true);
    expect(emergency.secondaryPathways).toContain(PATHWAY_TYPES.SPECIAL_DIET_ACCOMMODATION);
  });

  it('locates school/department contacts and scheme guidance across states and school programme types', () => {
    const upGov = locateSchoolMealContacts({
      stateCode: 'up',
      schoolProgrammeType: SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN,
    });
    expect(upGov.resolvedStateCode).toBe('UP');
    expect(upGov.usedNationalFallback).toBe(false);
    expect(upGov.stateGuidance.localContactChain).toContain('Khand Shiksha Adhikari');
    expect(upGov.directsClinicalDecisionsToQualifiedProfessional).toBe(true);

    const fallback = locateSchoolMealContacts({
      stateCode: 'KL',
      schoolProgrammeType: SCHOOL_PROGRAMME_TYPES.PRIVATE_OR_UNAIDED_SCHOOL,
    });
    expect(fallback.resolvedStateCode).toBe('NATIONAL');
    expect(fallback.usedNationalFallback).toBe(true);
    expect(fallback.programmeSpecificGuidance).toContain('FSSAI');

    const residential = locateSchoolMealContacts({
      schoolProgrammeType: SCHOOL_PROGRAMME_TYPES.RESIDENTIAL_OR_CENTRAL_SCHOOL,
    });
    expect(residential.programmeSpecificGuidance).toContain('Hostel Warden');
  });

  it('builds a privacy-safe checklist that never requires medical record uploads and blocks/redacts PII & clinical uploads', () => {
    const checklist = buildPrivacySafeAccommodationChecklist({
      usesCentralizedKitchen: true,
      severeAllergyOrAnaphylaxisHistory: true,
      medicalRecordFile: 'prescription.pdf',
      prescriptionAttachment: 'base64-data',
      childName: 'Child Name',
      aadhaarNumber: '123456789012',
      parentPhone: '9876543210',
      proceduralNotes:
        'Asked school office about centralized kitchen list; do not call 9876543210 or share Aadhaar 1234 5678 9012 or mail parent@example.com, otp: 1234',
    });

    expect(checklist.localOnly).toBe(true);
    expect(checklist.remoteUploadEnabled).toBe(false);
    expect(checklist.requiresMedicalRecordUpload).toBe(false);
    expect(checklist.collectsMedicalRecords).toBe(false);
    expect(checklist.collectsChildFullIdentity).toBe(false);
    expect(checklist.medicalUploadBlocked).toBe(true);
    expect(checklist.blockedMedicalUploadFields).toEqual(['medicalRecordFile', 'prescriptionAttachment']);
    expect(checklist.identityFieldsBlocked).toBe(true);
    expect(checklist.blockedIdentityFields).toEqual(['childName', 'aadhaarNumber', 'parentPhone']);
    expect(checklist.notesContainedPII).toBe(true);
    expect(checklist.sanitizedProceduralNotes).toContain('[REDACTED-PHONE]');
    expect(checklist.sanitizedProceduralNotes).toContain('[REDACTED-ID]');
    expect(checklist.sanitizedProceduralNotes).toContain('[REDACTED-EMAIL]');
    expect(checklist.sanitizedProceduralNotes).toContain('[REDACTED-CREDENTIAL]');
    expect(checklist.sanitizedProceduralNotes).not.toContain('9876543210');
    expect(checklist.sanitizedProceduralNotes).not.toContain('1234 5678 9012');
    expect(checklist.items.every((item) => item.requiresOnlineUpload === false)).toBe(true);
    expect(checklist.items.some((item) => item.title.includes('centralized NGO/SHG kitchen'))).toBe(true);
    expect(checklist.privacyNotice).toBe(NO_MEDICAL_UPLOAD_PRIVACY_NOTICE);
    expect(checklist.clinicalBoundaryNotice).toBe(MEDICAL_ADVICE_BOUNDARY_NOTICE);
  });

  it('refuses medical dietary advice or diagnosis requests and directs clinical decisions to a qualified professional', () => {
    const boundaryText = inspectPrivacyAndClinicalBoundaries({
      question: 'What foods should my child eat instead of milk and how much peanut is safe?',
    });
    expect(boundaryText.clinicalAdviceRequested).toBe(true);
    expect(boundaryText.clinicalAdviceRefused).toBe(true);
    expect(boundaryText.providesMedicalDietaryAdvice).toBe(false);
    expect(boundaryText.directedToQualifiedProfessional).toBe(true);

    const boundaryFields = inspectPrivacyAndClinicalBoundaries({
      prescribeMealPlan: true,
      epinephrineDose: '0.15mg',
    });
    expect(boundaryFields.clinicalAdviceRefused).toBe(true);
    expect(boundaryFields.flaggedClinicalFields).toEqual(['prescribeMealPlan', 'epinephrineDose']);

    const checklist = buildPrivacySafeAccommodationChecklist({
      recommendDiet: true,
      proceduralNotes: 'Please prescribe a special diet chart for my child',
    });
    expect(checklist.clinicalAdviceRefused).toBe(true);
    expect(checklist.providesMedicalDietaryAdvice).toBe(false);
    expect(checklist.clinicalBoundaryNotice).toContain('qualified healthcare professional');
  });

  it('drafts an offline placeholder-based school request outline and exports a privacy-safe checklist summary', () => {
    const outline = draftPrivacySafeSchoolRequestOutline({
      schoolProgrammeType: SCHOOL_PROGRAMME_TYPES.GOVERNMENT_PM_POSHAN,
      medicalRecordFile: 'scan.png',
    });
    expect(outline.localOnly).toBe(true);
    expect(outline.requiresMedicalRecordUpload).toBe(false);
    expect(outline.providesMedicalDietaryAdvice).toBe(false);
    expect(outline.medicalUploadBlocked).toBe(true);
    expect(outline.bodyParagraphs.some((p) => p.includes('Food Security Allowance'))).toBe(true);
    expect(outline.placeholdersToFillOffline.some((p) => p.includes('fill offline'))).toBe(true);

    const checklist = buildPrivacySafeAccommodationChecklist();
    checklist.items.forEach((item) => {
      if (item.mandatory) item.completed = true;
    });
    const summary = exportPrivacySafeChecklistSummary(checklist);
    expect(summary.issueNumber).toBe(3338);
    expect(summary.localOnly).toBe(true);
    expect(summary.requiresMedicalRecordUpload).toBe(false);
    expect(summary.providesMedicalDietaryAdvice).toBe(false);
    expect(summary.readyForSchoolSubmission).toBe(true);
    expect(summary.completedCount).toBe(summary.mandatoryTotal);

    expect(() => exportPrivacySafeChecklistSummary(null)).toThrow();
  });

  it('detects/redacts sensitive PII, evaluates source freshness, and provides complete overview filtering', () => {
    expect(containsSensitivePII('parent@example.org')).toBe(true);
    expect(containsSensitivePII('ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Submitted request at Headmaster office on Monday')).toBe(false);
    expect(redactSensitiveText(null)).toBe('');

    const refDate = new Date('2026-12-18T00:00:00Z');
    expect(evaluateSourceFreshness('2026-12-18', refDate)).toEqual({
      state: 'fresh',
      ageDays: 0,
      needsReview: false,
    });
    expect(evaluateSourceFreshness('2026-08-01', refDate).state).toBe('aging');
    expect(evaluateSourceFreshness('2025-01-01', refDate)).toMatchObject({
      state: 'stale',
      needsReview: true,
    });
    expect(evaluateSourceFreshness('2027-01-01', refDate).state).toBe('future-dated');
    expect(evaluateSourceFreshness('not-a-date', refDate).state).toBe('unknown');
    expect(evaluateSourceFreshness('', refDate).state).toBe('unknown');

    const full = getSchoolMealAccommodationOverview({ referenceDate: refDate });
    expect(full.metadata.issueNumber).toBe(3338);
    expect(full.pathwayGuides).toHaveLength(4);
    expect(full.officialSources.every((s) => s.freshness.state === 'fresh')).toBe(true);

    const filtered = getSchoolMealAccommodationOverview({
      pathway: PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT,
    });
    expect(filtered.pathwayGuides).toHaveLength(1);
    expect(filtered.pathwayGuides[0].pathway).toBe(PATHWAY_TYPES.MEAL_DELIVERY_SOCIAL_AUDIT);
  });
});
