import { describe, it, expect } from 'vitest';
import {
  AUTHORITATIVE_CHARTER_FRAMEWORKS,
  CHARTER_AVAILABILITY_STATES,
  FRESHNESS_STATUSES,
  HUMAN_REVIEW_STATUSES,
  ISSUE_3331_METADATA,
  JURISDICTION_LEVELS,
  LEGAL_FORCE_CLASSIFICATIONS,
  OFFICIAL_CITIZEN_CHARTER_SEED,
  REVIEW_BUCKETS,
  REVIEW_FLAG_TYPES,
  SERVICE_CATEGORIES,
  buildCharterDirectoryIndexes,
  buildPrintableCharterDirectoryHtml,
  createCitizenCharterDirectoryState,
  detectCharterConflicts,
  detectSensitivePII,
  evaluateCharterReviewFlags,
  evaluateSourceFreshness,
  exportDirectoryCsv,
  exportDirectoryJson,
  formatCharterDisplayRecord,
  inspectForGuideDuplication,
  isValidIsoDate,
  isValidOfficialGovUrl,
  queryCitizenCharterDirectory,
  registerCitizenCharterRecord,
  resolveLegalForceStatus,
  sanitizeReviewNote,
  scanDirectoryForHumanReview,
  submitHumanReviewDecision,
  validateCharterRecord,
  validateStatutoryGuaranteeBasis,
} from './issue3331CitizenCharterDirectoryService.js';

const REFERENCE_DATE = '2026-12-19';

function makeValidCharterRecord(overrides = {}) {
  return {
    charterId: 'CC-TEST-CUSTOM-001',
    charterTitle: 'Test State Revenue Citizen Charter',
    charterAvailability: CHARTER_AVAILABILITY_STATES.PUBLISHED,
    department: {
      departmentId: 'TEST_REVENUE',
      departmentName: 'State Test Revenue Department',
      parentMinistryOrDept: 'Government of Test State',
    },
    jurisdiction: {
      jurisdictionLevel: JURISDICTION_LEVELS.STATE,
      jurisdictionCode: 'TS',
      jurisdictionName: 'Telangana',
      localBodyOrRegion: 'All Districts',
    },
    serviceCategory: SERVICE_CATEGORIES.CERTIFICATES_AND_REVENUE,
    issuingAuthority: {
      authorityName: 'Commissioner of Revenue, Test State',
      authorityType: 'State Department',
      signatoryDesignation: 'Principal Secretary (Revenue)',
    },
    publicationDate: '2026-01-15',
    effectiveFrom: '2026-01-15',
    reviewDate: '2027-12-31',
    validUntilDate: '2027-12-31',
    lastVerifiedAt: '2026-12-10',
    officialDocumentLink: 'https://revenue.telangana.gov.in',
    alternateSourceUrl: 'https://serviceonline.gov.in',
    legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET,
    isStatutoryGuarantee: false,
    statutoryBasis: null,
    responsibleOffice: {
      officeName: 'Tehsildar / Mandal Revenue Office (MRO)',
      officeLocation: 'Concerned Mandal Headquarters',
      publicContactRoute: 'https://revenue.telangana.gov.in',
      grievanceOfficerTitle: 'Revenue Divisional Officer (RDO)',
      appellateOfficerTitle: 'District Collector',
      nodalOfficerDesignation: 'State Charter Nodal Officer',
    },
    serviceStandards: [
      {
        standardId: 'STD-TS-01',
        serviceName: 'Certified Copy of Land Record Extract',
        promisedTimelineText: '7 working days (administrative charter target)',
        promisedWorkingDays: 7,
        qualityOrDeliveryMetric: 'Signed digital copy issued at counter.',
        isStatutoryGuarantee: false,
        statutoryCitation: null,
      },
    ],
    serviceGuideReference: null,
    ...overrides,
  };
}

describe('Issue #3331: Citizen Charter Service-Standard and Responsible-Officer Directory', () => {
  describe('Metadata, Non-Duplication of Service Guides, and Official URL/Date Validation', () => {
    it('declares accurate metadata and enforces non-duplication of individual service guides', () => {
      expect(ISSUE_3331_METADATA.issueNumber).toBe(3331);
      expect(ISSUE_3331_METADATA.duplicatesIndividualServiceGuides).toBe(false);
      expect(ISSUE_3331_METADATA.indexesByDepartmentJurisdictionAndCategory).toBe(true);
      expect(ISSUE_3331_METADATA.displaysIssuingAuthorityPublicationDateStandardAndOfficialLink).toBe(true);
      expect(ISSUE_3331_METADATA.flagsExpiredMissingAndConflictingChartersForHumanReview).toBe(true);
      expect(ISSUE_3331_METADATA.treatsCharterTargetAsStatutoryGuaranteeWithoutLaw).toBe(false);
      expect(ISSUE_3331_METADATA.autoAdjudicatesConflicts).toBe(false);

      for (const framework of AUTHORITATIVE_CHARTER_FRAMEWORKS) {
        expect(isValidOfficialGovUrl(framework.officialUrl)).toBe(true);
        if (framework.alternateOfficialUrl) {
          expect(isValidOfficialGovUrl(framework.alternateOfficialUrl)).toBe(true);
        }
        expect(isValidIsoDate(framework.lastVerified)).toBe(true);
      }

      for (const seed of OFFICIAL_CITIZEN_CHARTER_SEED) {
        const dup = inspectForGuideDuplication(seed);
        expect(dup.hasGuideDuplication).toBe(false);
        expect(validateCharterRecord(seed).isValid).toBe(true);
        if (seed.officialDocumentLink) {
          expect(isValidOfficialGovUrl(seed.officialDocumentLink)).toBe(true);
        }
      }
    });

    it('rejects records that embed individual service guide content or non-official URLs', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });

      const guideDuplicatingRecord = makeValidCharterRecord({
        charterId: 'CC-BAD-GUIDE-DUP',
        stepByStepGuide: ['Step 1: Fill Form A', 'Step 2: Upload Aadhaar'],
        requiredDocumentsChecklist: ['Aadhaar', 'Ration Card'],
      });
      const dupResult = registerCitizenCharterRecord(state, guideDuplicatingRecord, {
        referenceDate: REFERENCE_DATE,
      });
      expect(dupResult.accepted).toBe(false);
      expect(dupResult.errors.join(' ')).toContain('must not duplicate individual service guides');

      const badUrlRecord = makeValidCharterRecord({
        charterId: 'CC-BAD-URL',
        officialDocumentLink: 'https://unofficial-aggregator.example.com/charter.pdf',
      });
      expect(registerCitizenCharterRecord(state, badUrlRecord).accepted).toBe(false);

      expect(isValidOfficialGovUrl('http://darpg.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://gov.in.evil.example')).toBe(false);
      expect(isValidIsoDate('2026-02-29')).toBe(false);
      expect(isValidIsoDate('2026-12-19')).toBe(true);
    });

    it('evaluates source verification freshness accurately', () => {
      expect(evaluateSourceFreshness('2026-12-15', REFERENCE_DATE).status).toBe(FRESHNESS_STATUSES.FRESH);
      expect(evaluateSourceFreshness('2026-08-01', REFERENCE_DATE).status).toBe(FRESHNESS_STATUSES.AGING);
      expect(evaluateSourceFreshness('2026-01-01', REFERENCE_DATE).status).toBe(FRESHNESS_STATUSES.STALE);
      expect(evaluateSourceFreshness('2027-01-01', REFERENCE_DATE).status).toBe(FRESHNESS_STATUSES.FUTURE_DATED);
    });
  });

  describe('Acceptance Criterion 1: Index Charters by Department, Jurisdiction, and Service Category', () => {
    it('builds indexes and facets across department, jurisdiction, and service category', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });
      const indexes = buildCharterDirectoryIndexes(state.records);

      expect(indexes.byDepartment.REVENUE.charterIds).toContain('CC-DL-REV-RTPS-004');
      expect(indexes.byDepartment.FOOD_CIVIL_SUPPLIES.count).toBe(3);
      expect(indexes.byJurisdiction.IN.count).toBe(3);
      expect(indexes.byJurisdiction.DL.charterIds).toContain('CC-DL-REV-RTPS-004');
      expect(indexes.byJurisdiction.UP.count).toBe(3);
      expect(indexes.byServiceCategory[SERVICE_CATEGORIES.TRANSPORT_AND_LICENSING].count).toBe(2);
      expect(indexes.facets.departments.length).toBeGreaterThanOrEqual(6);
      expect(indexes.facets.jurisdictions.length).toBeGreaterThanOrEqual(5);
      expect(indexes.facets.serviceCategories.length).toBeGreaterThanOrEqual(6);
    });

    it('filters directory records accurately by department, jurisdiction, service category, and text query', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });

      const byJur = queryCitizenCharterDirectory(state, { jurisdictionCode: 'DL' }, { referenceDate: REFERENCE_DATE });
      expect(byJur.matchedCount).toBe(1);
      expect(byJur.records[0].charterId).toBe('CC-DL-REV-RTPS-004');

      const byDeptAndCat = queryCitizenCharterDirectory(
        state,
        {
          departmentId: 'FOOD_CIVIL_SUPPLIES',
          serviceCategory: SERVICE_CATEGORIES.FOOD_SECURITY_AND_PDS,
        },
        { referenceDate: REFERENCE_DATE },
      );
      expect(byDeptAndCat.matchedCount).toBe(3);

      const byLevel = queryCitizenCharterDirectory(
        state,
        { jurisdictionLevel: JURISDICTION_LEVELS.MUNICIPAL },
        { referenceDate: REFERENCE_DATE },
      );
      expect(byLevel.matchedCount).toBe(1);
      expect(byLevel.records[0].charterId).toBe('CC-MH-BMC-MUNICIPAL-007');

      const bySearch = queryCitizenCharterDirectory(
        state,
        { searchText: 'Sakala' },
        { referenceDate: REFERENCE_DATE },
      );
      expect(bySearch.matchedCount).toBe(1);
      expect(bySearch.records[0].charterId).toBe('CC-KA-SAKALA-TRANS-006');
    });
  });

  describe('Acceptance Criterion 2: Display Issuing Authority, Publication Date, Standard, and Official Document Link', () => {
    it('surfaces issuing authority, publication date, service standards, responsible office, review date, and official link', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });
      const result = queryCitizenCharterDirectory(
        state,
        { charterId: undefined, jurisdictionCode: 'IN', serviceCategory: SERVICE_CATEGORIES.PASSPORT_AND_CONSULAR },
        { referenceDate: REFERENCE_DATE },
      );

      expect(result.matchedCount).toBe(1);
      const mea = result.records[0];
      expect(mea.issuingAuthority.authorityName).toContain('Ministry of External Affairs');
      expect(mea.publicationDate).toBe('2025-07-01');
      expect(mea.reviewDate).toBe('2027-06-30');
      expect(mea.officialDocumentLink).toBe('https://www.passportindia.gov.in');
      expect(mea.responsibleOffice.officeName).toContain('Regional Passport Office');
      expect(mea.responsibleOffice.grievanceOfficerTitle).toBeTruthy();
      expect(mea.serviceStandards.length).toBeGreaterThanOrEqual(2);
      expect(mea.serviceStandards[0].promisedTimelineText).toContain('30 working days');
      expect(mea.duplicatesIndividualServiceGuides).toBe(false);
    });

    it('exports JSON, formula-safe CSV, and XSS-safe printable HTML with required fields', () => {
      const state = createCitizenCharterDirectoryState(
        [
          makeValidCharterRecord({
            charterId: 'CC-EXPORT-01',
            charterTitle: '=cmd|"/C calc"!A0 <script>alert(1)</script>',
          }),
        ],
        { referenceDate: REFERENCE_DATE },
      );

      const json = JSON.parse(exportDirectoryJson(state, {}, { referenceDate: REFERENCE_DATE }));
      expect(json.issueNumber).toBe(3331);
      expect(json.records).toHaveLength(1);
      expect(json.records[0].officialDocumentLink).toBe('https://revenue.telangana.gov.in');

      const csv = exportDirectoryCsv(state, {}, { referenceDate: REFERENCE_DATE });
      expect(csv).toContain('Issuing Authority');
      expect(csv).toContain('Publication Date');
      expect(csv).toContain('Official Document Link');
      expect(csv).toContain("\"'=cmd");

      const html = buildPrintableCharterDirectoryHtml(state, {}, { referenceDate: REFERENCE_DATE });
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('https://revenue.telangana.gov.in');
    });
  });

  describe('Acceptance Criterion 3: Flag Expired, Missing, or Conflicting Charters for Human Review', () => {
    it('flags expired charters, missing charters/fields, and cross-source conflicting charters automatically', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });

      const triage = scanDirectoryForHumanReview(state, { referenceDate: REFERENCE_DATE });
      expect(triage.autoAdjudicated).toBe(false);

      // Expired: CC-MH-BMC-MUNICIPAL-007 (validUntilDate 2025-03-31) & CC-UP-FCS-CHARTER-PDF-009 (validUntilDate 2026-06-14)
      const expiredIds = triage.expired.map((r) => r.charterId);
      expect(expiredIds).toContain('CC-MH-BMC-MUNICIPAL-007');
      expect(expiredIds).toContain('CC-UP-FCS-CHARTER-PDF-009');

      // Missing: CC-UP-HEALTH-MISSING-008
      const missingIds = triage.missing.map((r) => r.charterId);
      expect(missingIds).toContain('CC-UP-HEALTH-MISSING-008');
      const missingEntry = triage.missing.find((r) => r.charterId === 'CC-UP-HEALTH-MISSING-008');
      const missingFlagTypes = missingEntry.reviewStatus.flags.map((f) => f.flagType);
      expect(missingFlagTypes).toContain(REVIEW_FLAG_TYPES.MISSING_CHARTER);
      expect(missingFlagTypes).toContain(REVIEW_FLAG_TYPES.MISSING_OFFICIAL_DOCUMENT_LINK);
      expect(missingFlagTypes).toContain(REVIEW_FLAG_TYPES.MISSING_PUBLICATION_DATE);
      expect(missingFlagTypes).toContain(REVIEW_FLAG_TYPES.MISSING_SERVICE_STANDARDS);

      // Conflicting: CC-UP-FCS-CHARTER-PDF-009 vs CC-UP-FCS-JANHIT-010
      const conflictingIds = triage.conflicting.map((r) => r.charterId);
      expect(conflictingIds).toContain('CC-UP-FCS-CHARTER-PDF-009');
      expect(conflictingIds).toContain('CC-UP-FCS-JANHIT-010');
      expect(triage.conflictGroups.length).toBeGreaterThanOrEqual(1);
      const conflictFlags = triage.conflicting[0].reviewStatus.flags.map((f) => f.flagType);
      expect(conflictFlags).toContain(REVIEW_FLAG_TYPES.CONFLICTING_SERVICE_STANDARD);
      expect(conflictFlags).toContain(REVIEW_FLAG_TYPES.CONFLICTING_RESPONSIBLE_OFFICE);
      expect(conflictFlags).toContain(REVIEW_FLAG_TYPES.CONFLICTING_STATUTORY_CLAIM);

      // Verified active non-conflicting charters have no review flags
      const meaReview = queryCitizenCharterDirectory(
        state,
        { departmentId: 'MEA-PSP' },
        { referenceDate: REFERENCE_DATE },
      ).records[0].reviewStatus;
      expect(meaReview.needsHumanReview).toBe(false);
      expect(meaReview.humanReviewStatus).toBe(HUMAN_REVIEW_STATUSES.NO_ACTION_REQUIRED);
    });

    it('detects intra-record metadata conflicts (publicationDate > validUntilDate, future publication) and records human review decisions with PII redaction', () => {
      const badDateRecord = makeValidCharterRecord({
        charterId: 'CC-DATE-CONFLICT-01',
        publicationDate: '2027-05-01',
        validUntilDate: '2026-10-01',
        reviewDate: '2026-10-01',
      });
      const evalResult = evaluateCharterReviewFlags(badDateRecord, [badDateRecord], {
        referenceDate: REFERENCE_DATE,
      });
      expect(evalResult.needsHumanReview).toBe(true);
      expect(evalResult.isConflicting).toBe(true);
      expect(evalResult.isExpired).toBe(true);
      expect(evalResult.flags.map((f) => f.flagType)).toContain(REVIEW_FLAG_TYPES.FUTURE_DATED_PUBLICATION);
      expect(evalResult.flags.map((f) => f.flagType)).toContain(REVIEW_FLAG_TYPES.CONFLICTING_DOCUMENT_METADATA);

      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });
      const decision = submitHumanReviewDecision(
        state,
        'CC-UP-FCS-CHARTER-PDF-009',
        {
          status: HUMAN_REVIEW_STATUSES.UNDER_VERIFICATION,
          reviewerRole: 'State Legal Reviewer',
          reviewerNote: 'Checking DSO notice; caller 9876543210 reported mismatch <script>x</script>.',
        },
        { referenceDate: REFERENCE_DATE },
      );

      expect(decision.updated).toBe(true);
      expect(decision.piiRedacted).toBe(true);
      expect(decision.record.reviewStatus.humanReviewStatus).toBe(HUMAN_REVIEW_STATUSES.UNDER_VERIFICATION);
      expect(decision.record.reviewStatus.reviewerNote).toContain('[REDACTED]');
      expect(decision.record.reviewStatus.reviewerNote).not.toContain('9876543210');
      expect(decision.record.reviewStatus.reviewerNote).not.toContain('<script>');
      expect(decision.state.auditLog.at(-1).action).toBe('HUMAN_REVIEW_DECISION_RECORDED');

      expect(detectSensitivePII('Aadhaar 1234 5678 9012').hasPII).toBe(true);
      expect(sanitizeReviewNote('Verified against ABCDE1234F gazette')).toContain('[REDACTED]');
    });

    it('detects conflicts among newly registered charters sharing department, jurisdiction, and category', () => {
      const a = makeValidCharterRecord({
        charterId: 'CC-NEW-A',
        serviceStandards: [
          {
            standardId: 'S1',
            serviceName: 'Mutation Entry',
            promisedTimelineText: '15 working days',
            promisedWorkingDays: 15,
            isStatutoryGuarantee: false,
            statutoryCitation: null,
          },
        ],
      });
      const b = makeValidCharterRecord({
        charterId: 'CC-NEW-B',
        officialDocumentLink: 'https://ccla.telangana.gov.in',
        publicationDate: '2026-06-01',
        serviceStandards: [
          {
            standardId: 'S2',
            serviceName: 'Mutation Entry',
            promisedTimelineText: '30 working days',
            promisedWorkingDays: 30,
            isStatutoryGuarantee: false,
            statutoryCitation: null,
          },
        ],
      });
      const conflicts = detectCharterConflicts([a, b]);
      expect(conflicts.groupConflicts).toHaveLength(1);
      expect(conflicts.conflictMap.get('CC-NEW-A').length).toBeGreaterThan(0);
    });
  });

  describe('Acceptance Criterion 4: Never Treat a Charter Target as a Statutory Guarantee Unless the Law Says So', () => {
    it('keeps non-statutory central charters strictly non-statutory and allows statutory guarantees only with valid law citation and official link', () => {
      const state = createCitizenCharterDirectoryState(OFFICIAL_CITIZEN_CHARTER_SEED, {
        referenceDate: REFERENCE_DATE,
      });

      const all = queryCitizenCharterDirectory(state, {}, { referenceDate: REFERENCE_DATE });
      const darpg = all.records.find((r) => r.charterId === 'CC-IN-DARPG-GRIEVANCE-002');
      expect(darpg.legalForce.isStatutoryGuarantee).toBe(false);
      expect(darpg.legalForce.classification).toBe(LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET);
      expect(darpg.serviceStandards[0].isStatutoryGuarantee).toBe(false);
      expect(darpg.serviceStandards[0].legalTargetLabel).toContain('Not a Statutory Guarantee');

      const delhiRtps = all.records.find((r) => r.charterId === 'CC-DL-REV-RTPS-004');
      expect(delhiRtps.legalForce.isStatutoryGuarantee).toBe(true);
      expect(delhiRtps.legalForce.classification).toBe(LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE);
      expect(delhiRtps.legalForce.statutoryBasis.statuteName).toContain('Delhi (Right of Citizen');
      expect(delhiRtps.serviceStandards[0].isStatutoryGuarantee).toBe(true);

      const bmcMixed = all.records.find((r) => r.charterId === 'CC-MH-BMC-MUNICIPAL-007');
      expect(bmcMixed.legalForce.classification).toBe(LEGAL_FORCE_CLASSIFICATIONS.MIXED_PARTIAL_STATUTORY_COVERAGE);
      expect(bmcMixed.serviceStandards[0].isStatutoryGuarantee).toBe(true);
      expect(bmcMixed.serviceStandards[1].isStatutoryGuarantee).toBe(false);
    });

    it('downgrades any charter claiming statutory guarantee without explicit legal basis & official statutory URL and flags it for human review', () => {
      const unsupportedClaim = makeValidCharterRecord({
        charterId: 'CC-UNSUPPORTED-STATUTORY-01',
        legalForceClassification: LEGAL_FORCE_CLASSIFICATIONS.STATUTORY_GUARANTEE,
        isStatutoryGuarantee: true,
        statutoryBasis: null,
        serviceStandards: [
          {
            standardId: 'STD-BAD-01',
            serviceName: 'Water Connection',
            promisedTimelineText: '7 days',
            promisedWorkingDays: 7,
            isStatutoryGuarantee: true,
            statutoryCitation: null,
          },
        ],
      });

      const basisCheck = validateStatutoryGuaranteeBasis(unsupportedClaim);
      expect(basisCheck.hasUnsupportedClaim).toBe(true);
      expect(basisCheck.errors.length).toBeGreaterThanOrEqual(2);

      const resolved = resolveLegalForceStatus(unsupportedClaim);
      expect(resolved.effectiveIsStatutoryGuarantee).toBe(false);
      expect(resolved.effectiveClassification).toBe(LEGAL_FORCE_CLASSIFICATIONS.NON_STATUTORY_ADMINISTRATIVE_TARGET);
      expect(resolved.downgradedFromUnsupportedClaim).toBe(true);

      const formatted = formatCharterDisplayRecord(unsupportedClaim, [unsupportedClaim], {
        referenceDate: REFERENCE_DATE,
      });
      expect(formatted.legalForce.isStatutoryGuarantee).toBe(false);
      expect(formatted.serviceStandards[0].isStatutoryGuarantee).toBe(false);
      expect(formatted.reviewStatus.needsHumanReview).toBe(true);
      expect(formatted.reviewStatus.buckets).toContain(REVIEW_BUCKETS.CONFLICTING);
      expect(formatted.reviewStatus.flags.map((f) => f.flagType)).toContain(
        REVIEW_FLAG_TYPES.UNSUPPORTED_STATUTORY_GUARANTEE_CLAIM,
      );
    });
  });
});
