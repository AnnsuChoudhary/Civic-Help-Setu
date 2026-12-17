import { describe, it, expect } from 'vitest';
import {
  ISSUE_3339_METADATA,
  CRECHE_SERVICE_TYPES,
  ADMINISTERING_SCHEMES,
  EXCLUDED_NON_CRECHE_CATEGORIES,
  SERVICE_BOUNDARY_DISAMBIGUATION,
  FRESHNESS_STATUSES,
  CHECKLIST_DOMAINS,
  CHECKLIST_OBSERVATION_STATES,
  CAREGIVER_VISIT_CHECKLIST_ITEMS,
  isValidOfficialGovUrl,
  isValidIsoDate,
  evaluateSourceVerificationFreshness,
  inspectForChildPrivacyViolations,
  assertNoChildPrivacyViolation,
  detectServiceScopeConflation,
  classifyServiceBoundary,
  validateOfficialCrecheRecord,
  sanitizePublicCrecheRecord,
  createCrecheDirectoryState,
  registerOfficialCrecheRecord,
  queryCrecheDirectory,
  evaluateCrecheEligibilityGuide,
  getComplaintContactsForService,
  evaluateCaregiverVisitChecklist,
  exportDirectoryJson,
  exportDirectoryCsv,
  buildPrintableCrecheGuideHtml,
} from './issue3339GovernmentChildDaycareCrecheService.js';

const REFERENCE_DATE = new Date('2026-12-17T00:00:00Z');

function makeValidCrecheRecord(overrides = {}) {
  return {
    serviceId: 'CRECHE-TEST-PALNA-001',
    serviceName: 'Test Palna Anganwadi-cum-Crèche Unit',
    serviceType: CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
    administeringSchemeId: 'PALNA_MISSION_SHAKTI_AWCC',
    administeringSchemeName: ADMINISTERING_SCHEMES.PALNA_MISSION_SHAKTI_AWCC.schemeName,
    administeringDepartment: 'State Women & Child Development Department',
    officialLocation: {
      isLocationPublished: true,
      facilityAddress: 'Ward 4 ICDS Community Building, Model Block',
      wardOrBlock: 'Ward 4',
      districtName: 'Pune',
      stateCode: 'MH',
      pinCode: '411001',
      locationNotes: 'Ground floor community hall.',
    },
    operatingHours: {
      isHoursPublished: true,
      openingTime: '08:30',
      closingTime: '16:00',
      hoursPerDay: 7.5,
      daysPerMonth: 26,
      scheduleNotes: 'Monday to Saturday.',
    },
    operatingConditions: {
      staffingNorms: '1 Crèche Worker + 1 Helper per 25 children',
      nutritionAndRest: 'Three meals/snacks and rest cots',
      safetyAndHygieneNorms: 'Safe water and gated entry',
      feeStructure: 'Free for eligible BPL families',
    },
    eligibility: {
      isEligibilityPublished: true,
      childAgeRangeMonths: { minMonths: 6, maxMonths: 72 },
      caregiverCriteria: 'Working mothers and mothers needing daytime care support.',
      priorityCategories: ['Single working mothers'],
      documentsIndicative: ['Address proof', 'Child age proof'],
    },
    sourceVerification: {
      officialSourceUrl: 'https://wcd.nic.in/palna-directory',
      sourceDocumentTitle: 'Official Palna State Notice',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-01',
    },
    complaintContacts: [
      {
        authority: 'District CDPO Office',
        channelType: 'FIRST_TIER_OFFICER',
        contactValue: '14408',
        officialUrl: 'https://wcd.nic.in',
      },
    ],
    ...overrides,
  };
}

describe('Issue #3339: Government Child Day-Care and Crèche Service Eligibility and Safety Directory', () => {
  describe('Metadata and Service-Type / Scheme Separation', () => {
    it('declares strict separation and child-privacy metadata guarantees', () => {
      expect(ISSUE_3339_METADATA.issueNumber).toBe(3339);
      expect(ISSUE_3339_METADATA.separatesServiceTypesAndSchemes).toBe(true);
      expect(ISSUE_3339_METADATA.conflatesWithSchoolAdmission).toBe(false);
      expect(ISSUE_3339_METADATA.conflatesWithChildCareInstitutions).toBe(false);
      expect(ISSUE_3339_METADATA.displaysEnrolledChildrenNames).toBe(false);
      expect(ISSUE_3339_METADATA.displaysChildImages).toBe(false);
      expect(ISSUE_3339_METADATA.displaysAttendanceRecords).toBe(false);
    });

    it('seeds distinct service types and administering schemes and exposes separation summary', () => {
      const state = createCrecheDirectoryState();
      const result = queryCrecheDirectory(state, {}, { referenceDate: REFERENCE_DATE });

      expect(result.totalCount).toBe(6);
      expect(Object.keys(result.separationSummary.byServiceType)).toHaveLength(6);
      expect(Object.keys(result.separationSummary.byAdministeringScheme)).toHaveLength(6);
      expect(SERVICE_BOUNDARY_DISAMBIGUATION).toHaveLength(3);
    });

    it('rejects records where serviceType does not match administeringSchemeId', () => {
      const mismatched = makeValidCrecheRecord({
        serviceType: CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE,
        administeringSchemeId: 'PALNA_MISSION_SHAKTI_AWCC',
      });
      const validation = validateOfficialCrecheRecord(mismatched);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some((e) => e.includes('does not match administering scheme'))).toBe(true);
    });
  });

  describe('Non-Conflation with School Admission & Child-Care Institutions (CCIs)', () => {
    it('routes residential protective custody queries to JJ Act CCIs / 1098 outside crèche scope', () => {
      const res = classifyServiceBoundary({
        needsResidentialOrProtectiveCustody: true,
      });
      expect(res.inCrecheDirectoryScope).toBe(false);
      expect(res.classification).toBe(EXCLUDED_NON_CRECHE_CATEGORIES.CHILD_CARE_INSTITUTION_CCI);
      expect(res.recommendedContacts.some((c) => c.contact === '1098')).toBe(true);
    });

    it('routes formal school admission or children >72 months away from crèche directory', () => {
      const schoolRes = classifyServiceBoundary({ seekingFormalSchoolAdmission: true });
      expect(schoolRes.inCrecheDirectoryScope).toBe(false);
      expect(schoolRes.classification).toBe(EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION);

      const ageRes = classifyServiceBoundary({ childAgeMonths: 84 });
      expect(ageRes.inCrecheDirectoryScope).toBe(false);
      expect(ageRes.classification).toBe(EXCLUDED_NON_CRECHE_CATEGORIES.FORMAL_SCHOOL_ADMISSION);
    });

    it('blocks directory records that conflate crèches with RTE school admission or JJ Act CCIs', () => {
      const schoolConflated = makeValidCrecheRecord({
        serviceName: 'Govt Crèche and RTE 25% Admission Portal',
      });
      expect(detectServiceScopeConflation(schoolConflated).isSeparated).toBe(false);
      expect(validateOfficialCrecheRecord(schoolConflated).isValid).toBe(false);

      const cciConflated = makeValidCrecheRecord({
        serviceName: 'District Children\'s Home & Observation Home Crèche',
      });
      expect(detectServiceScopeConflation(cciConflated).isSeparated).toBe(false);
      expect(validateOfficialCrecheRecord(cciConflated).isValid).toBe(false);
    });

    it('returns empty crèche matches when evaluateCrecheEligibilityGuide receives school or CCI requests', () => {
      const guideSchool = evaluateCrecheEligibilityGuide({ seekingFormalSchoolAdmission: true });
      expect(guideSchool.inCrecheDirectoryScope).toBe(false);
      expect(guideSchool.eligibleSchemes).toEqual([]);

      const guideCci = evaluateCrecheEligibilityGuide({ needsResidentialOrProtectiveCustody: true });
      expect(guideCci.inCrecheDirectoryScope).toBe(false);
      expect(guideCci.eligibleSchemes).toEqual([]);
    });
  });

  describe('Official Location, Hours, Eligibility & Source Verification Date', () => {
    it('enforces official HTTPS .gov.in / .nic.in URLs and valid ISO dates', () => {
      expect(isValidOfficialGovUrl('https://wcd.nic.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://missionshakti.wcd.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('http://wcd.nic.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://example.com')).toBe(false);

      expect(isValidIsoDate('2026-12-01')).toBe(true);
      expect(isValidIsoDate('not-a-date')).toBe(false);
    });

    it('classifies source verification date freshness as FRESH, AGING, STALE, or NOT_PUBLISHED', () => {
      expect(
        evaluateSourceVerificationFreshness('2026-12-01', { referenceDate: REFERENCE_DATE }).status,
      ).toBe(FRESHNESS_STATUSES.FRESH);

      expect(
        evaluateSourceVerificationFreshness('2026-08-01', { referenceDate: REFERENCE_DATE }).status,
      ).toBe(FRESHNESS_STATUSES.AGING);

      expect(
        evaluateSourceVerificationFreshness('2025-12-01', { referenceDate: REFERENCE_DATE }).status,
      ).toBe(FRESHNESS_STATUSES.STALE);

      expect(
        evaluateSourceVerificationFreshness(null, {
          isPublished: false,
          referenceDate: REFERENCE_DATE,
        }).status,
      ).toBe(FRESHNESS_STATUSES.NOT_PUBLISHED);
    });

    it('explicitly labels unpublished location, hours, or verification date instead of fabricating data', () => {
      const state = createCrecheDirectoryState();
      const workplace = queryCrecheDirectory(
        state,
        { serviceType: CRECHE_SERVICE_TYPES.WORKPLACE_MATERNITY_CRECHE },
        { referenceDate: REFERENCE_DATE },
      ).records[0];

      expect(workplace.officialLocation.isLocationPublished).toBe(false);
      expect(workplace.officialLocation.facilityAddress).toContain('Not published');
      expect(workplace.operatingHours.isHoursPublished).toBe(false);
      expect(workplace.operatingHours.openingTime).toBeNull();

      const bocw = queryCrecheDirectory(
        state,
        { serviceType: CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE },
        { referenceDate: REFERENCE_DATE },
      ).records[0];
      expect(bocw.sourceVerification.isSourceVerificationDatePublished).toBe(false);
      expect(bocw.sourceVerification.sourceVerificationDate).toBeNull();
      expect(bocw.sourceVerification.freshness.status).toBe(FRESHNESS_STATUSES.NOT_PUBLISHED);
    });

    it('enforces timestamp precedence when registering updated official records', () => {
      const state = createCrecheDirectoryState();
      const newer = makeValidCrecheRecord({
        serviceId: 'CRECHE-PRECEDENCE-01',
        sourceVerification: {
          officialSourceUrl: 'https://wcd.nic.in',
          sourceDocumentTitle: 'Newer Notice',
          isSourceVerificationDatePublished: true,
          sourceVerificationDate: '2026-12-10',
        },
      });
      expect(registerOfficialCrecheRecord(state, newer).reason).toBe('CREATED');

      const older = makeValidCrecheRecord({
        serviceId: 'CRECHE-PRECEDENCE-01',
        serviceName: 'Stale Overwrite Attempt',
        sourceVerification: {
          officialSourceUrl: 'https://wcd.nic.in',
          sourceDocumentTitle: 'Older Notice',
          isSourceVerificationDatePublished: true,
          sourceVerificationDate: '2026-10-01',
        },
      });
      const res = registerOfficialCrecheRecord(state, older);
      expect(res.updated).toBe(false);
      expect(res.reason).toBe('STALE_SNAPSHOT_IGNORED');
      expect(res.record.serviceName).toBe('Test Palna Anganwadi-cum-Crèche Unit');
    });

    it('filters directory records by state, age, service type, and publication flags', () => {
      const state = createCrecheDirectoryState();
      const dlOnly = queryCrecheDirectory(
        state,
        { stateCode: 'DL', onlyPublishedLocation: true, onlyPublishedHours: true, childAgeMonths: 24 },
        { referenceDate: REFERENCE_DATE },
      );
      expect(dlOnly.totalCount).toBe(1);
      expect(dlOnly.records[0].serviceId).toBe('CRECHE-DL-PALNA-AWCC-001');

      const constructionGuide = evaluateCrecheEligibilityGuide(
        { childAgeMonths: 12, workCategory: 'construction_worker', stateCode: 'MH' },
        state,
      );
      expect(constructionGuide.inCrecheDirectoryScope).toBe(true);
      expect(constructionGuide.eligibleSchemes.some((s) => s.schemeId === 'BOCW_SITE_CRECHE_SCHEME')).toBe(true);
      expect(
        constructionGuide.matchingDirectoryRecords.some((r) => r.serviceId === 'CRECHE-MH-BOCW-SITE-004'),
      ).toBe(true);
    });
  });

  describe('Caregiver Visit Checklist (Safety, Accessibility & Child Protection)', () => {
    it('covers all three mandatory domains: safety, accessibility, and child protection', () => {
      const domains = new Set(CAREGIVER_VISIT_CHECKLIST_ITEMS.map((i) => i.domain));
      expect(domains.has(CHECKLIST_DOMAINS.SAFETY)).toBe(true);
      expect(domains.has(CHECKLIST_DOMAINS.ACCESSIBILITY)).toBe(true);
      expect(domains.has(CHECKLIST_DOMAINS.CHILD_PROTECTION)).toBe(true);
    });

    it('evaluates satisfactory checklist when all items are VERIFIED_OK', () => {
      const allPass = Object.fromEntries(
        CAREGIVER_VISIT_CHECKLIST_ITEMS.map((i) => [i.itemId, CHECKLIST_OBSERVATION_STATES.VERIFIED_OK]),
      );
      const evaluation = evaluateCaregiverVisitChecklist({
        serviceId: 'CRECHE-DL-PALNA-AWCC-001',
        serviceType: CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
        responses: allPass,
        visitNote: 'Gate latched, clean potable water, step-free ramp present.',
      });

      expect(evaluation.overallVerdict).toBe('READY_OR_SATISFACTORY');
      expect(evaluation.flaggedItems).toEqual([]);
      expect(evaluation.domainSummary[CHECKLIST_DOMAINS.SAFETY].passed).toBe(4);
      expect(evaluation.domainSummary[CHECKLIST_DOMAINS.ACCESSIBILITY].passed).toBe(4);
      expect(evaluation.domainSummary[CHECKLIST_DOMAINS.CHILD_PROTECTION].passed).toBe(4);
    });

    it('flags critical safety/child-protection issues and routes to Childline 1098 / NCPCR / scheme authority', () => {
      const evaluation = evaluateCaregiverVisitChecklist({
        serviceId: 'CRECHE-DL-PALNA-AWCC-001',
        serviceType: CRECHE_SERVICE_TYPES.PALNA_ANGANWADI_CUM_CRECHE,
        responses: {
          'safety-entry-perimeter': CHECKLIST_OBSERVATION_STATES.ISSUE_FOUND,
          'cp-helpline-board-no-media': CHECKLIST_OBSERVATION_STATES.ISSUE_FOUND,
        },
      });

      expect(evaluation.overallVerdict).toBe('CRITICAL_SAFETY_OR_PROTECTION_CONCERN');
      expect(evaluation.flaggedItems).toHaveLength(2);
      expect(evaluation.recommendedComplaintContacts.some((c) => c.contact === '1098')).toBe(true);
      expect(evaluation.recommendedComplaintContacts.some((c) => c.contact === '14408')).toBe(true);
    });

    it('routes labour/BOCW and MGNREGA complaints to their respective statutory channels', () => {
      const labourContacts = getComplaintContactsForService({
        serviceType: CRECHE_SERVICE_TYPES.BOCW_CONSTRUCTION_CRECHE,
        flaggedDomains: [CHECKLIST_DOMAINS.SAFETY],
      });
      expect(labourContacts.some((c) => c.portalUrl.includes('samadhan.labour.gov.in'))).toBe(true);

      const mgnregaContacts = getComplaintContactsForService({
        serviceType: CRECHE_SERVICE_TYPES.MGNREGA_WORKSITE_CRECHE,
        flaggedDomains: [],
      });
      expect(mgnregaContacts.some((c) => c.portalUrl.includes('nrega.nic.in'))).toBe(true);
    });
  });

  describe('Strict Child Privacy Guardrail (No Enrolled Children Names, Images, or Attendance)', () => {
    it('blocks enrolled children names, child photos/images, and attendance records in directory records', () => {
      const withChildNames = makeValidCrecheRecord({
        enrolledChildren: ['Aarav', 'Meera'],
      });
      expect(validateOfficialCrecheRecord(withChildNames).isValid).toBe(false);

      const withChildImages = makeValidCrecheRecord({
        childPhotoUrl: 'https://wcd.nic.in/photo.jpg',
      });
      expect(validateOfficialCrecheRecord(withChildImages).isValid).toBe(false);

      const withAttendance = makeValidCrecheRecord({
        dailyAttendanceLog: [{ date: '2026-12-16', presentCountToday: 18 }],
      });
      expect(validateOfficialCrecheRecord(withAttendance).isValid).toBe(false);
    });

    it('blocks child images, Aadhaar/phone/email, and child-naming patterns in caregiver checklist notes', () => {
      expect(() =>
        evaluateCaregiverVisitChecklist({
          visitNote: 'Saw photo <img src="x"> of enrolled child: Rohan',
        }),
      ).toThrow(/Child privacy guardrail violation/);

      expect(() =>
        evaluateCaregiverVisitChecklist({
          responses: { attendanceRecord: '12 present' },
        }),
      ).toThrow(/Child privacy guardrail violation/);

      const inspection = inspectForChildPrivacyViolations({
        note: 'Call caregiver on 9876543210 or mail parent@example.com',
      });
      expect(inspection.isCompliant).toBe(false);
      expect(inspection.violations.length).toBeGreaterThanOrEqual(2);
      expect(() => assertNoChildPrivacyViolation({ childName: 'Test' })).toThrow();
    });

    it('strips any extraneous unwhitelisted fields during sanitizePublicCrecheRecord projection', () => {
      const raw = makeValidCrecheRecord();
      const projected = sanitizePublicCrecheRecord(
        { ...raw, internalNotes: 'hidden', extraRoster: ['secret'] },
        REFERENCE_DATE,
      );
      expect(projected.internalNotes).toBeUndefined();
      expect(projected.extraRoster).toBeUndefined();
      expect(projected.privacyGuarantees).toEqual({
        displaysEnrolledChildrenNames: false,
        displaysChildImages: false,
        displaysAttendanceRecords: false,
      });
    });
  });

  describe('Safe Exports (JSON, Formula-Safe CSV, and XSS-Safe Printable HTML)', () => {
    it('exports JSON, formula-safe CSV, and XSS-escaped printable HTML', () => {
      const state = createCrecheDirectoryState();
      registerOfficialCrecheRecord(
        state,
        makeValidCrecheRecord({
          serviceId: 'CRECHE-XSS-TEST',
          serviceName: '=CMD("calc") <script>alert(1)</script> Crèche',
        }),
      );

      const jsonOut = JSON.parse(exportDirectoryJson(state, {}, { referenceDate: REFERENCE_DATE }));
      expect(jsonOut.metadata.issueNumber).toBe(3339);
      expect(jsonOut.caregiverVisitChecklist).toHaveLength(CAREGIVER_VISIT_CHECKLIST_ITEMS.length);
      expect(jsonOut.excludedBoundaryGuide).toHaveLength(3);

      const csvOut = exportDirectoryCsv(
        state,
        { searchText: 'CRECHE-XSS-TEST' },
        { referenceDate: REFERENCE_DATE },
      );
      expect(csvOut).toContain("'=CMD");

      const htmlOut = buildPrintableCrecheGuideHtml(
        state,
        { searchText: 'CRECHE-XSS-TEST' },
        { referenceDate: REFERENCE_DATE },
      );
      expect(htmlOut).not.toContain('<script>alert(1)</script>');
      expect(htmlOut).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(htmlOut).toContain('Scope Separation Notice');
      expect(htmlOut).toContain('Child Privacy Guarantee');
    });
  });
});
