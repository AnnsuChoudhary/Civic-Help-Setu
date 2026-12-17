import { describe, it, expect } from 'vitest';
import {
  ISSUE_3341_METADATA,
  OFFICIAL_GUIDANCE_DISCLAIMER,
  PRIVACY_MINIMIZATION_NOTICE,
  AADHAAR_VOLUNTARY_NOTICE,
  QUALIFYING_DATES_MM_DD,
  AGE_ELIGIBILITY_STATUSES,
  SUPPORTED_EXPLANATION_LANGUAGES,
  OFFICIAL_VOTER_PORTALS,
  isValidOfficialGovUrl,
  isValidIsoDate,
  evaluateSourceFreshness,
  sanitizeVoterPrepInput,
  resolveLanguageAndStyle,
  getQualifyingDatesCatalog,
  evaluateAgeEligibility,
  evaluateOrdinaryResidence,
  generateDocumentReadinessChecklist,
  getRegistrationVsPhysicalCardGuide,
  getOfficialPortalLinks,
  buildFirstTimeVoterPrepAssistant,
  exportFirstTimeVoterGuideJson,
  buildPrintableFirstTimeVoterGuideHtml,
} from './issue3341FirstTimeVoterRegistrationService';

describe('First-Time Voter Registration and Age-Eligibility Preparation Assistant (#3341)', () => {
  describe('Metadata, Governance Notices, and Validators', () => {
    it('defines non-partisan, privacy-safe metadata and required disclaimers', () => {
      expect(ISSUE_3341_METADATA.issueNumber).toBe(3341);
      expect(ISSUE_3341_METADATA.nonPartisan).toBe(true);
      expect(ISSUE_3341_METADATA.collectsSensitivePII).toBe(false);
      expect(ISSUE_3341_METADATA.submitsOfficialForms).toBe(false);
      expect(ISSUE_3341_METADATA.distinguishesRollFromPhysicalCard).toBe(true);
      expect(ISSUE_3341_METADATA.supportsPlainAndRegionalLanguages).toBe(true);
      expect(OFFICIAL_GUIDANCE_DISCLAIMER).toMatch(/voters\.eci\.gov\.in/i);
      expect(PRIVACY_MINIMIZATION_NOTICE).toMatch(/never stored or exported/i);
      expect(AADHAAR_VOLUNTARY_NOTICE).toMatch(/strictly voluntary/i);
    });

    it('accepts strictly HTTPS .gov.in and .nic.in URLs and rejects all others', () => {
      expect(isValidOfficialGovUrl('https://voters.eci.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://electoralsearch.eci.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://ecisveep.nic.in')).toBe(true);
      expect(isValidOfficialGovUrl('http://voters.eci.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://user:pass@voters.eci.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://unofficial-voter-portal.com')).toBe(false);
      expect(isValidOfficialGovUrl('')).toBe(false);
    });

    it('validates real ISO calendar dates and rejects impossible dates', () => {
      expect(isValidIsoDate('2026-12-17')).toBe(true);
      expect(isValidIsoDate('2024-02-29')).toBe(true);
      expect(isValidIsoDate('2026-02-29')).toBe(false);
      expect(isValidIsoDate('2026-04-31')).toBe(false);
      expect(isValidIsoDate('17-12-2026')).toBe(false);
    });

    it('evaluates 90-day source freshness accurately', () => {
      expect(evaluateSourceFreshness('2026-12-01', '2026-12-17')).toEqual({
        status: 'FRESH',
        isFresh: true,
        ageDays: 16,
      });
      expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
      expect(evaluateSourceFreshness('bad-date', '2026-12-17').status).toBe('INVALID');
    });
  });

  describe('Age Eligibility & Four Statutory Qualifying Dates (1 Jan, 1 Apr, 1 Jul, 1 Oct)', () => {
    it('exposes all four annual qualifying dates under Sec. 14(b) RP Act 1950', () => {
      expect(QUALIFYING_DATES_MM_DD.map((q) => q.mmdd)).toEqual([
        '01-01',
        '04-01',
        '07-01',
        '10-01',
      ]);
      const catalog = getQualifyingDatesCatalog({ year: 2026, language: 'en', plainLanguage: true });
      expect(catalog.qualifyingDates).toHaveLength(4);
      expect(catalog.qualifyingDates.map((q) => q.date)).toEqual([
        '2026-01-01',
        '2026-04-01',
        '2026-07-01',
        '2026-10-01',
      ]);
      expect(catalog.advance17PlusRule).toMatch(/17\+/);
    });

    it('marks an 18+ citizen past the qualifying date as ELIGIBLE_NOW without retaining DOB', () => {
      const result = evaluateAgeEligibility({
        dateOfBirth: '2007-06-15',
        referenceDate: '2026-12-17',
      });
      expect(result.status).toBe(AGE_ELIGIBILITY_STATUSES.ELIGIBLE_NOW);
      expect(result.canApplyNow).toBe(true);
      expect(result.isAdvance17PlusApplication).toBe(false);
      expect(result.recommendedForm).toBe('Form 6');
      expect(result.dobRetained).toBe(false);
      expect(result).not.toHaveProperty('dateOfBirth');
    });

    it('marks a citizen turning 18 between Oct 1 and Jan 1 as ELIGIBLE_NOW with upcoming Jan 1 qualifying date', () => {
      const result = evaluateAgeEligibility({
        dateOfBirth: '2008-11-15',
        referenceDate: '2026-12-17',
      });
      expect(result.status).toBe(AGE_ELIGIBILITY_STATUSES.ELIGIBLE_NOW);
      expect(result.qualifyingDateFor18.qualifyingDate).toBe('2027-01-01');
      expect(result.canApplyNow).toBe(true);
    });

    it('identifies 17+ advance Form 6 eligibility for upcoming qualifying dates (Apr 1 / Jul 1 / Oct 1)', () => {
      const result = evaluateAgeEligibility({
        dateOfBirth: '2009-05-10',
        referenceDate: '2026-12-17',
      });
      expect(result.status).toBe(AGE_ELIGIBILITY_STATUSES.ELIGIBLE_ADVANCE_17_PLUS);
      expect(result.ageYearsOnReferenceDate).toBe(17);
      expect(result.turns18On).toBe('2027-05-10');
      expect(result.qualifyingDateFor18.qualifyingDate).toBe('2027-07-01');
      expect(result.canApplyNow).toBe(true);
      expect(result.isAdvance17PlusApplication).toBe(true);
    });

    it('handles Feb 29 leap-day birth dates accurately when 18th year is non-leap', () => {
      const result = evaluateAgeEligibility({
        dateOfBirth: '2008-02-29',
        referenceDate: '2026-12-17',
      });
      expect(result.turns18On).toBe('2026-03-01');
      expect(result.qualifyingDateFor18.qualifyingDate).toBe('2026-04-01');
      expect(result.status).toBe(AGE_ELIGIBILITY_STATUSES.ELIGIBLE_NOW);
    });

    it('marks under-17 citizens as NOT_YET_ELIGIBLE_UNDER_17 and rejects invalid/future DOBs', () => {
      const under17 = evaluateAgeEligibility({
        dateOfBirth: '2011-08-20',
        referenceDate: '2026-12-17',
      });
      expect(under17.status).toBe(AGE_ELIGIBILITY_STATUSES.NOT_YET_ELIGIBLE_UNDER_17);
      expect(under17.canApplyNow).toBe(false);
      expect(under17.qualifyingDateFor18.qualifyingDate).toBe('2029-10-01');

      expect(() =>
        evaluateAgeEligibility({ dateOfBirth: '2026-02-29', referenceDate: '2026-12-17' }),
      ).toThrow(/YYYY-MM-DD/);
      expect(() =>
        evaluateAgeEligibility({ dateOfBirth: '2027-01-01', referenceDate: '2026-12-17' }),
      ).toThrow(/future/i);
    });
  });

  describe('Ordinary Residence Concepts (Sec. 20 RP Act 1950)', () => {
    it('explains student hostel choice while warning against dual registration', () => {
      const res = evaluateOrdinaryResidence({ scenarioId: 'student_hostel' });
      expect(res.recommendedForm).toBe('Form 6');
      expect(res.eligibleForFirstTimeForm6Here).toBe(true);
      expect(res.plainSummary).toMatch(/EITHER at their parental home OR at their hostel/i);
      expect(res.warnings.join(' ')).toMatch(/Sections 17 & 18/i);
      expect(res.coreRules.ownershipDoesNotEqualResidence).toBe(true);
      expect(res.coreRules.singleConstituencyOnly).toBe(true);
    });

    it('clarifies that owning property alone does not establish ordinary residence', () => {
      const res = evaluateOrdinaryResidence({
        scenarioId: 'regular_home',
        ownsPropertyOnly: true,
      });
      expect(res.eligibleForFirstTimeForm6Here).toBe(false);
      expect(res.warnings[0]).toMatch(/owning or renting out a house.*does NOT/i);
    });

    it('supports houseless applicants and redirects already-enrolled or NRI users to Form 8 / Form 6A', () => {
      const houseless = evaluateOrdinaryResidence({ scenarioId: 'houseless_or_shelter' });
      expect(houseless.recommendedForm).toBe('Form 6');
      expect(houseless.residenceProofOptions[0]).toMatch(/BLO conducts field verification/i);

      const enrolledElsewhere = evaluateOrdinaryResidence({
        scenarioId: 'migrant_or_tenant',
        alreadyEnrolledElsewhere: true,
      });
      expect(enrolledElsewhere.recommendedForm).toBe('Form 8');
      expect(enrolledElsewhere.eligibleForFirstTimeForm6Here).toBe(false);

      const nri = evaluateOrdinaryResidence({ scenarioId: 'overseas_nri_citizen' });
      expect(nri.recommendedForm).toBe('Form 6A');
    });
  });

  describe('Document-Readiness Checklist & Official Portal Links', () => {
    it('marks checklist READY_TO_APPLY when photo, age proof, and residence proof are ready', () => {
      const checklist = generateDocumentReadinessChecklist({
        availableDocuments: ['passport_photo', 'class_10_12_certificate', 'utility_bill_1yr'],
      });
      expect(checklist.readinessStatus).toBe('READY_TO_APPLY');
      expect(checklist.missingCategories).toEqual([]);
      expect(checklist.applicationSteps.length).toBeGreaterThanOrEqual(5);
      expect(checklist.aadhaarVoluntaryNotice).toMatch(/voluntary/i);
    });

    it('flags missing categories and reminds users that Aadhaar is optional', () => {
      const checklist = generateDocumentReadinessChecklist({
        availableDocuments: ['aadhaar_age_voluntary'],
      });
      expect(checklist.readinessStatus).toBe('INCOMPLETE_CHECKLIST');
      expect(checklist.missingCategories).toEqual(['photograph', 'residence_proof']);
      expect(checklist.notes.join(' ')).toMatch(/Aadhaar is optional/i);
    });

    it('allows READY_WITH_ALTERNATIVE_VERIFICATION for houseless or hostel applicants without standard utility bills', () => {
      const checklist = generateDocumentReadinessChecklist({
        availableDocuments: ['passport_photo', 'birth_certificate'],
        scenarioId: 'houseless_or_shelter',
      });
      expect(checklist.readinessStatus).toBe('READY_WITH_ALTERNATIVE_VERIFICATION');
    });

    it('returns only verified HTTPS .gov.in / .nic.in portals and official helplines', () => {
      const { links, excludedInvalidCount, helplines } = getOfficialPortalLinks();
      expect(excludedInvalidCount).toBe(0);
      expect(links.length).toBe(OFFICIAL_VOTER_PORTALS.length);
      for (const link of links) {
        expect(isValidOfficialGovUrl(link.url)).toBe(true);
        expect(link.freshness.isFresh).toBe(true);
      }
      expect(helplines.nationalVoterHelpline).toContain('1950');
    });
  });

  describe('Registration vs. Physical Voter Card (EPIC) Distinction', () => {
    it('distinguishes Electoral Roll legal voting right from PVC EPIC card delivery', () => {
      const guide = getRegistrationVsPhysicalCardGuide();
      expect(guide.canVoteWithoutPhysicalCardIfOnRoll).toBe(true);
      expect(guide.physicalCardAloneGrantsVote).toBe(false);
      expect(guide.comparisonTable.length).toBeGreaterThanOrEqual(5);
      expect(guide.eEpicGuidance.portalUrl).toBe('https://voters.eci.gov.in');
      expect(guide.alternativePollingDayPhotoIds).toContain('Indian Passport');
      expect(guide.alternativePollingDayPhotoIds).toContain('Driving Licence');
    });
  });

  describe('Plain-Language & Regional-Language Explanations', () => {
    it('supports plain-language and statutory explanations across en, hi, bn, ta, mr, te', () => {
      expect(SUPPORTED_EXPLANATION_LANGUAGES.map((l) => l.code)).toEqual([
        'en',
        'hi',
        'bn',
        'ta',
        'mr',
        'te',
      ]);

      for (const lang of SUPPORTED_EXPLANATION_LANGUAGES) {
        const plainPlan = buildFirstTimeVoterPrepAssistant({
          language: lang.code,
          plainLanguage: true,
        });
        const statutoryPlan = buildFirstTimeVoterPrepAssistant({
          language: lang.code,
          plainLanguage: false,
        });

        expect(plainPlan.languageInfo.resolvedLanguage).toBe(lang.code);
        expect(plainPlan.languageInfo.fallbackApplied).toBe(false);
        expect(plainPlan.ageEligibility.explanation.length).toBeGreaterThan(40);
        expect(plainPlan.ordinaryResidence.explanation.length).toBeGreaterThan(40);
        expect(plainPlan.registrationVsPhysicalCard.explanation.length).toBeGreaterThan(40);
        expect(plainPlan.documentChecklist.applicationSteps.length).toBeGreaterThanOrEqual(5);
        expect(statutoryPlan.ageEligibility.explanation).not.toBe(
          plainPlan.ageEligibility.explanation,
        );
      }
    });

    it('normalizes regional locale tags and falls back gracefully with metadata for unsupported languages', () => {
      expect(resolveLanguageAndStyle({ language: 'hi-IN' }).resolvedLanguage).toBe('hi');
      const fallback = resolveLanguageAndStyle({ language: 'fr' });
      expect(fallback.resolvedLanguage).toBe('en');
      expect(fallback.fallbackApplied).toBe(true);
    });
  });

  describe('Privacy-by-Default, JSON Export, and XSS-Safe Printable HTML', () => {
    it('strips prohibited PII fields and flags PII text patterns without storing DOB', () => {
      const guard = sanitizeVoterPrepInput({
        language: 'en',
        aadhaar: '1234 5678 9012',
        pan: 'ABCDE1234F',
        epicNumber: 'XYZ1234567',
        phone: '9876543210',
        notes: 'Reach me at voter@example.com or OTP 123456',
      });
      expect(guard.hasPiiViolation).toBe(true);
      expect(guard.blockedFields).toEqual(['aadhaar', 'pan', 'epicNumber', 'phone']);
      expect(guard.piiTextFlags).toEqual(['notes']);
      expect(guard.collectsSensitivePII).toBe(false);

      const json = exportFirstTimeVoterGuideJson({
        dateOfBirth: '2009-04-15',
        aadhaar: '1234 5678 9012',
        scenarioId: 'student_hostel',
        availableDocuments: ['passport_photo', 'class_10_12_certificate', 'student_hostel_bonafide'],
        language: 'hi',
      });
      expect(json).not.toContain('2009-04-15');
      expect(json).not.toContain('1234 5678 9012');
      const parsed = JSON.parse(json);
      expect(parsed.metadata.issueNumber).toBe(3341);
      expect(parsed.blockedPiiFields).toContain('aadhaar');
      expect(parsed.ageEligibility.status).toBe(AGE_ELIGIBILITY_STATUSES.ELIGIBLE_ADVANCE_17_PLUS);
    });

    it('renders XSS-safe printable HTML with escaped content and language attribute', () => {
      const html = buildPrintableFirstTimeVoterGuideHtml({
        language: 'bn',
        scenarioId: 'student_hostel',
        dateOfBirth: '2008-06-01',
        availableDocuments: ['passport_photo'],
      });
      expect(html).toContain('<html lang="bn">');
      expect(html).toContain('First-Time Voter Registration and Age-Eligibility Preparation Assistant');
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('2008-06-01');
    });
  });
});
