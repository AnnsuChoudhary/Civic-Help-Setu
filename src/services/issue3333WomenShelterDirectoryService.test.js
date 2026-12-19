import { describe, it, expect } from 'vitest';
import {
  ISSUE_3333_METADATA,
  SHELTER_FACILITY_TYPES,
  RECORD_SOURCE_TYPES,
  MANAGING_AUTHORITY_TYPES,
  PUBLIC_CONTACT_MODES,
  LOCATION_SAFETY_LEVELS,
  INSPECTION_COMPLIANCE_STATES,
  FRESHNESS_STATUSES,
  CORRECTION_REPORT_REASONS,
  AUTHORITATIVE_NATIONAL_SOURCES,
  OFFICIAL_SHELTER_DIRECTORY_SEED,
  isValidOfficialGovUrl,
  isValidIsoDate,
  evaluateSourceVerificationFreshness,
  inspectForPrivacyAndSafetyViolations,
  assertNoPrivacyOrSafetyViolation,
  redactSensitiveText,
  inspectUnsafeLocationDisclosure,
  validateOfficialShelterRecord,
  sanitizePublicShelterRecord,
  createShelterDirectoryState,
  registerOfficialShelterRecord,
  queryShelterDirectory,
  getInspectionDisclosureSummary,
  getIncorrectEntryComplaintRoutes,
  buildDirectoryCorrectionReferral,
  applyLocalSafetySuppressionFlag,
  exportCorrectionReferralText,
  exportDirectoryJson,
  exportDirectoryCsv,
  buildPrintableShelterDirectoryHtml,
} from './issue3333WomenShelterDirectoryService.js';

const REFERENCE_DATE = new Date('2026-12-19T00:00:00Z');

function makeValidCrisisShelterRecord(overrides = {}) {
  return {
    serviceId: 'WSH-TEST-SHAKTI-901',
    facilityName: 'Test District Shakti Sadan Shelter Unit',
    facilityType: SHELTER_FACILITY_TYPES.SHAKTI_SADAN_REHABILITATION_HOME,
    recordOrigin: RECORD_SOURCE_TYPES.GOVERNMENT_PUBLISHED_REGISTRY,
    authorizedDisclosureRef: 'TEST-WCD/MS-SS/2026-01',
    registrationStatus: 'REGISTERED_ACTIVE',
    isAddressSafetySensitive: true,
    isPublicAddressAuthorized: false,
    locationSafetyLevel: LOCATION_SAFETY_LEVELS.CONFIDENTIAL_ADDRESS_SUPPRESSED,
    location: {
      stateCode: 'MH',
      stateName: 'Maharashtra',
      districtName: 'Nagpur',
      exactAddress: null,
      pinCode: null,
      publicAccessGuidance:
        'Exact street address suppressed for survivor safety. Route via Women Helpline 181 or District WCD Office.',
    },
    managingAuthority: {
      authorityName: 'District Women and Child Development Office, Nagpur',
      authorityType: MANAGING_AUTHORITY_TYPES.DISTRICT_ADMINISTRATION,
      registrationId: 'MH-NGP-SS-019',
      registrationActOrScheme: 'Mission Shakti (Samarthya — Shakti Sadan)',
      administeringMinistryOrDept: 'Women & Child Development Department, Maharashtra',
    },
    contactRoute: {
      publicContactMode: PUBLIC_CONTACT_MODES.DISTRICT_HELPLINE_181,
      helplineNumber: '181 / 112',
      officialEmailOrPortal: 'https://womenchild.maharashtra.gov.in',
      officeHours: '24x7 Helpline Referral',
      intakeReferralRoute: 'Call 181 or report to District Sakhi One Stop Centre.',
    },
    publishedInspectionSummary: {
      isInspectionSummaryPublished: true,
      inspectionAuthority: 'District Shelter Monitoring Committee, Nagpur',
      lastInspectionDate: '2026-11-10',
      complianceStatus: INSPECTION_COMPLIANCE_STATES.PUBLISHED_COMPLIANT,
      oversightFindingsSummary: 'Fire safety, medical linkage, and legal aid compliance verified.',
      officialReportUrl: 'https://womenchild.maharashtra.gov.in',
      disclosureBasis: 'State WCD Proactive Inspection Summary',
    },
    sourceVerification: {
      officialSourceUrl: 'https://womenchild.maharashtra.gov.in',
      sourceDocumentTitle: 'Maharashtra WCD Registered Shakti Sadan Directory',
      publicationDate: '2026-11-15',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-01',
    },
    ...overrides,
  };
}

describe('Issue #3333: Women Shelter-Home Registration and Public Inspection Information Directory', () => {
  describe('Metadata & Official-Source Only Safeguards', () => {
    it('declares strict official-source, privacy, location-suppression, and correction metadata flags', () => {
      expect(ISSUE_3333_METADATA.issueNumber).toBe(3333);
      expect(ISSUE_3333_METADATA.usesOnlyGovernmentPublishedAndAuthorizedSources).toBe(true);
      expect(ISSUE_3333_METADATA.displaysManagingAuthorityAndContactRoute).toBe(true);
      expect(ISSUE_3333_METADATA.displaysLastSourceVerificationDate).toBe(true);
      expect(ISSUE_3333_METADATA.suppressesResidentIdentities).toBe(true);
      expect(ISSUE_3333_METADATA.suppressesOccupancyDetails).toBe(true);
      expect(ISSUE_3333_METADATA.suppressesUnsafeLocationDetails).toBe(true);
      expect(ISSUE_3333_METADATA.providesIncorrectEntryComplaintReferralPath).toBe(true);
      expect(ISSUE_3333_METADATA.localOnlyCorrectionPreparation).toBe(true);
      expect(ISSUE_3333_METADATA.remoteUploadEnabled).toBe(false);
      expect(ISSUE_3333_METADATA.publishesLiveVacancyOrBedCounts).toBe(false);
      expect(ISSUE_3333_METADATA.createsUnverifiedFacilityRatings).toBe(false);
    });

    it('accepts only HTTPS .gov.in and .nic.in URLs and rejects http/non-gov/javascript URLs', () => {
      expect(isValidOfficialGovUrl('https://missionshakti.wcd.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://ncw.nic.in/complaints')).toBe(true);
      expect(isValidOfficialGovUrl('http://wcd.nic.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://private-ngo-directory.org/shelters')).toBe(false);
      expect(isValidOfficialGovUrl('https://evil.gov.in.example.com')).toBe(false);
      expect(isValidOfficialGovUrl('javascript:alert(1)')).toBe(false);
    });

    it('validates all seeded national sources and directory records cleanly', () => {
      for (const src of AUTHORITATIVE_NATIONAL_SOURCES) {
        expect(isValidOfficialGovUrl(src.officialUrl)).toBe(true);
      }
      const state = createShelterDirectoryState();
      const result = queryShelterDirectory(state, {}, { referenceDate: REFERENCE_DATE });
      expect(result.totalCount).toBe(OFFICIAL_SHELTER_DIRECTORY_SEED.length);
      expect(result.summary.confidentialLocationCount).toBe(5);
      expect(result.summary.publishedInspectionCount).toBe(5);
    });

    it('rejects crowdsourced, private-aggregator, or non-gov source records', () => {
      const crowdsourced = makeValidCrisisShelterRecord({
        recordOrigin: RECORD_SOURCE_TYPES.UNVERIFIED_CROWDSOURCED,
        sourceVerification: {
          officialSourceUrl: 'https://crowdsheltermap.example.org/list',
          sourceDocumentTitle: 'Community List',
          isSourceVerificationDatePublished: true,
          sourceVerificationDate: '2026-12-01',
        },
      });
      const validation = validateOfficialShelterRecord(crowdsourced);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some((e) => e.includes('recordOrigin'))).toBe(true);
      expect(validation.errors.some((e) => e.includes('officialSourceUrl'))).toBe(true);

      const state = createShelterDirectoryState();
      expect(() => registerOfficialShelterRecord(state, crowdsourced)).toThrow(/Rejected shelter record/);
    });
  });

  describe('Managing Authority, Contact Route, Inspection Disclosure & Source Verification Date', () => {
    it('surfaces managing authority, contact route, and freshness status for every queried record', () => {
      const state = createShelterDirectoryState();
      const { records } = queryShelterDirectory(state, { stateCode: 'DL' }, { referenceDate: REFERENCE_DATE });
      expect(records).toHaveLength(1);
      const dl = records[0];
      expect(dl.managingAuthority.authorityName).toContain('Govt. of NCT of Delhi');
      expect(dl.managingAuthority.registrationId).toBe('DL-WCD-SS-2024-014');
      expect(dl.contactRoute.helplineNumber).toBe('181 / 112');
      expect(dl.contactRoute.officialEmailOrPortal).toBe('https://wcd.delhi.gov.in/');
      expect(dl.sourceVerification.sourceVerificationDate).toBe('2026-12-10');
      expect(dl.sourceVerification.freshness.status).toBe(FRESHNESS_STATUSES.FRESH);
      expect(dl.sourceVerification.freshness.ageDays).toBe(9);
    });

    it('strictly validates ISO dates and classifies freshness into FRESH, AGING, STALE, NOT_PUBLISHED, INVALID', () => {
      expect(isValidIsoDate('2026-12-19')).toBe(true);
      expect(isValidIsoDate('2026-02-30')).toBe(false);
      expect(isValidIsoDate('19-12-2026')).toBe(false);

      expect(evaluateSourceVerificationFreshness('2026-12-01', REFERENCE_DATE).status).toBe(
        FRESHNESS_STATUSES.FRESH,
      );
      expect(evaluateSourceVerificationFreshness('2026-08-01', REFERENCE_DATE).status).toBe(
        FRESHNESS_STATUSES.AGING,
      );
      expect(evaluateSourceVerificationFreshness('2026-01-01', REFERENCE_DATE).status).toBe(
        FRESHNESS_STATUSES.STALE,
      );
      expect(evaluateSourceVerificationFreshness(null, REFERENCE_DATE).status).toBe(
        FRESHNESS_STATUSES.NOT_PUBLISHED,
      );
      expect(evaluateSourceVerificationFreshness('2027-01-05', REFERENCE_DATE).status).toBe(
        FRESHNESS_STATUSES.INVALID,
      );
    });

    it('marks unpublished inspection disclosures transparently without fabricating data', () => {
      const state = createShelterDirectoryState();
      const summary = getInspectionDisclosureSummary(state, 'WSH-UP-PWDVA-003', {
        referenceDate: REFERENCE_DATE,
      });
      expect(summary.found).toBe(true);
      expect(summary.publishedInspectionSummary.isInspectionSummaryPublished).toBe(false);
      expect(summary.publishedInspectionSummary.complianceStatus).toBe(
        INSPECTION_COMPLIANCE_STATES.NOT_PUBLISHED_IN_OFFICIAL_DISCLOSURE,
      );
      expect(summary.publishedInspectionSummary.oversightFindingsSummary).toContain(
        'Not published in government disclosure',
      );
      expect(summary.sourceVerification.sourceVerificationDate).toBe('2026-11-22');
    });

    it('rejects records missing managingAuthority or contactRoute or published inspection authority', () => {
      const missingFields = makeValidCrisisShelterRecord({
        managingAuthority: { authorityName: '', authorityType: 'invalid', registrationId: '' },
        contactRoute: { publicContactMode: 'invalid', helplineNumber: '', officialEmailOrPortal: '' },
        publishedInspectionSummary: {
          isInspectionSummaryPublished: true,
          inspectionAuthority: '',
          lastInspectionDate: 'bad-date',
          complianceStatus: INSPECTION_COMPLIANCE_STATES.NOT_PUBLISHED_IN_OFFICIAL_DISCLOSURE,
          officialReportUrl: 'https://fake.com/report',
        },
      });
      const validation = validateOfficialShelterRecord(missingFields);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThanOrEqual(6);
    });
  });

  describe('Privacy & Safety Guardrails: Resident Identities, Occupancy & Unsafe Locations', () => {
    it('rejects resident identities, case histories, and PII in records or queries', () => {
      const withResidentIdentity = makeValidCrisisShelterRecord({
        residentRoster: ['Asha Devi', 'Meena Kumari'],
        firNumber: 'FIR-2026-991',
      });
      const check = inspectForPrivacyAndSafetyViolations(withResidentIdentity);
      expect(check.isCompliant).toBe(false);
      expect(check.violations.some((v) => v.category === 'RESIDENT_IDENTITY_OR_PII_VIOLATION')).toBe(true);

      const validation = validateOfficialShelterRecord(withResidentIdentity);
      expect(validation.isValid).toBe(false);

      expect(() =>
        assertNoPrivacyOrSafetyViolation({ survivorName: 'Test Name' }, 'testContext'),
      ).toThrow(/Privacy\/safety policy violation/);
    });

    it('rejects live occupancy, occupied/vacant bed counts, and unverified star ratings', () => {
      const withOccupancy = makeValidCrisisShelterRecord({
        currentOccupancy: 24,
        vacantBeds: 6,
        starRating: 4.5,
      });
      const check = inspectForPrivacyAndSafetyViolations(withOccupancy);
      expect(check.isCompliant).toBe(false);
      expect(check.violations.some((v) => v.category === 'OCCUPANCY_DETAIL_VIOLATION')).toBe(true);
      expect(
        check.violations.some((v) => v.category === 'PROHIBITED_IDENTITY_OR_OCCUPANCY_OR_RATING_KEY'),
      ).toBe(true);
      expect(validateOfficialShelterRecord(withOccupancy).isValid).toBe(false);
    });

    it('suppresses exact street addresses, PIN codes, and GPS coordinates on safety-sensitive shelters', () => {
      const unsafeLocationRecord = makeValidCrisisShelterRecord({
        facilityType: SHELTER_FACILITY_TYPES.PWDVA_PROTECTION_SHELTER_HOME,
        isAddressSafetySensitive: false,
        isPublicAddressAuthorized: true,
        locationSafetyLevel: LOCATION_SAFETY_LEVELS.PUBLIC_AUTHORIZED_ADDRESS,
        location: {
          stateCode: 'DL',
          stateName: 'Delhi',
          districtName: 'East Delhi',
          exactAddress: 'House 42, Secret Lane',
          pinCode: '110092',
          latitude: 28.63,
          longitude: 77.29,
          publicAccessGuidance: 'Call 181',
        },
      });

      const locCheck = inspectUnsafeLocationDisclosure(unsafeLocationRecord);
      expect(locCheck.isLocationSafe).toBe(false);
      expect(locCheck.issues.length).toBeGreaterThanOrEqual(4);
      expect(validateOfficialShelterRecord(unsafeLocationRecord).isValid).toBe(false);

      // Defense-in-depth: sanitizePublicShelterRecord strips unsafe fields even if passed a raw object
      const sanitized = sanitizePublicShelterRecord(unsafeLocationRecord, {
        referenceDate: REFERENCE_DATE,
      });
      expect(sanitized.locationSafetyLevel).toBe(LOCATION_SAFETY_LEVELS.CONFIDENTIAL_ADDRESS_SUPPRESSED);
      expect(sanitized.location.exactAddress).toBeNull();
      expect(sanitized.location.pinCode).toBeNull();
      expect(sanitized.location.exactAddressSuppressed).toBe(true);
      expect(sanitized.location.coordinatesSuppressed).toBe(true);
      expect(sanitized.privacySafeguards.residentIdentitiesSuppressed).toBe(true);
      expect(sanitized.privacySafeguards.occupancyDetailsSuppressed).toBe(true);
      expect(sanitized.privacySafeguards.sensitiveLocationSuppressed).toBe(true);
    });

    it('allows authorized public address ONLY for non-confidential Working Women Hostel while suppressing occupancy & coordinates', () => {
      const state = createShelterDirectoryState();
      const { records } = queryShelterDirectory(
        state,
        { facilityType: SHELTER_FACILITY_TYPES.SAKHI_NIWAS_WORKING_WOMEN_HOSTEL },
        { referenceDate: REFERENCE_DATE },
      );
      expect(records).toHaveLength(1);
      const hostel = records[0];
      expect(hostel.locationSafetyLevel).toBe(LOCATION_SAFETY_LEVELS.PUBLIC_AUTHORIZED_ADDRESS);
      expect(hostel.location.exactAddressSuppressed).toBe(false);
      expect(hostel.location.exactAddress).toContain('Anna Nagar West');
      expect(hostel.location.coordinatesSuppressed).toBe(true);
      expect(hostel.privacySafeguards.residentIdentitiesSuppressed).toBe(true);
      expect(hostel.privacySafeguards.occupancyDetailsSuppressed).toBe(true);
    });

    it('redacts accidental Aadhaar, PAN, personal mobile, and non-gov email from text notes', () => {
      const redacted = redactSensitiveText(
        'Check entry; do not contact 9876543210 or person@gmail.com, Aadhaar 1234 5678 9012, PAN ABCDE1234F, email office@wcd.gov.in',
      );
      expect(redacted).not.toContain('9876543210');
      expect(redacted).not.toContain('person@gmail.com');
      expect(redacted).not.toContain('1234 5678 9012');
      expect(redacted).not.toContain('ABCDE1234F');
      expect(redacted).toContain('office@wcd.gov.in');
      expect(redacted).toContain('[REDACTED_ID]');
      expect(redacted).toContain('[REDACTED_PAN]');
      expect(redacted).toContain('[REDACTED_PERSONAL_MOBILE]');
      expect(redacted).toContain('[REDACTED_EMAIL]');
    });
  });

  describe('Complaint & Referral Path for Incorrect Directory Entries', () => {
    it('routes standard directory discrepancies to DPO/DSWO, State WCD, and CPGRAMS locally', () => {
      const state = createShelterDirectoryState();
      const referral = buildDirectoryCorrectionReferral(
        {
          serviceId: 'WSH-UP-PWDVA-003',
          reason: CORRECTION_REPORT_REASONS.OUTDATED_CONTACT_ROUTE,
          description:
            'Official state portal updated District Protection Officer desk extension on mahilakalyan.up.nic.in.',
          officialEvidenceUrl: 'https://mahilakalyan.up.nic.in',
          observedDate: '2026-12-18',
        },
        state,
      );

      expect(referral.localOnlyPreparation).toBe(true);
      expect(referral.remoteUploadEnabled).toBe(false);
      expect(referral.urgency).toBe('STANDARD_DIRECTORY_CORRECTION');
      expect(referral.recommendedDirectoryAction).toBe('FLAG_FOR_OFFICIAL_SOURCE_REVERIFICATION');
      expect(referral.targetManagingAuthority.registrationId).toBe('UP-PWDVA-LKO-006');
      expect(referral.escalationAuthorities.some((a) => a.officialUrl === 'https://pgportal.gov.in')).toBe(
        true,
      );

      const text = exportCorrectionReferralText(referral);
      expect(text).toContain('WSH-UP-PWDVA-003');
      expect(text).toContain('[FILL OFFLINE ONLY');
    });

    it('triggers urgent safety escalation and local suppression for unsafe address/privacy exposure', () => {
      const state = createShelterDirectoryState();
      const routes = getIncorrectEntryComplaintRoutes({
        reason: CORRECTION_REPORT_REASONS.UNSAFE_ADDRESS_OR_PRIVACY_EXPOSURE,
      });
      expect(routes.urgency).toBe('URGENT_PRIVACY_OR_SAFETY_ESCALATION');
      expect(routes.recommendedDirectoryAction).toBe('IMMEDIATE_SUPPRESS_AND_VERIFY');

      const referral = buildDirectoryCorrectionReferral(
        {
          serviceId: 'WSH-DL-SHAKTI-SADAN-001',
          reason: CORRECTION_REPORT_REASONS.UNSAFE_ADDRESS_OR_PRIVACY_EXPOSURE,
          description: 'External mirror exposed street landmark near crisis shelter; suppress immediately.',
        },
        state,
      );
      expect(referral.escalationAuthorities.some((a) => a.officialUrl === 'https://ncw.nic.in')).toBe(true);

      const suppressedState = applyLocalSafetySuppressionFlag(
        state,
        'WSH-DL-SHAKTI-SADAN-001',
        referral,
      );
      const after = queryShelterDirectory(suppressedState, {}, { referenceDate: REFERENCE_DATE });
      expect(after.records.some((r) => r.serviceId === 'WSH-DL-SHAKTI-SADAN-001')).toBe(false);
    });

    it('rejects non-gov evidence URLs or too-short descriptions in correction referrals', () => {
      const state = createShelterDirectoryState();
      expect(() =>
        buildDirectoryCorrectionReferral(
          {
            serviceId: 'WSH-DL-SHAKTI-SADAN-001',
            reason: CORRECTION_REPORT_REASONS.WRONG_MANAGING_AUTHORITY,
            description: 'Short',
          },
          state,
        ),
      ).toThrow(/at least 10 characters/);

      expect(() =>
        buildDirectoryCorrectionReferral(
          {
            serviceId: 'WSH-DL-SHAKTI-SADAN-001',
            reason: CORRECTION_REPORT_REASONS.WRONG_MANAGING_AUTHORITY,
            description: 'Valid length description explaining incorrect authority listed.',
            officialEvidenceUrl: 'https://unverified-blog.com/notice',
          },
          state,
        ),
      ).toThrow(/https:\/\/\*\.gov\.in/);
    });
  });

  describe('Exports (JSON, Formula-Safe CSV & XSS-Safe Printable HTML)', () => {
    it('exports JSON with privacy guarantees and no resident/occupancy data', () => {
      const state = createShelterDirectoryState();
      const parsed = JSON.parse(exportDirectoryJson(state, {}, { referenceDate: REFERENCE_DATE }));
      expect(parsed.metadata.issueNumber).toBe(3333);
      expect(parsed.records).toHaveLength(OFFICIAL_SHELTER_DIRECTORY_SEED.length);
      for (const rec of parsed.records) {
        expect(rec.privacySafeguards.residentIdentitiesSuppressed).toBe(true);
        expect(rec.privacySafeguards.occupancyDetailsSuppressed).toBe(true);
      }
    });

    it('protects CSV exports against formula injection and marks suppressed locations clearly', () => {
      const formulaRecord = makeValidCrisisShelterRecord({
        serviceId: 'WSH-TEST-CSV-009',
        facilityName: '=CMD("calc") Crisis Shelter',
      });
      const state = registerOfficialShelterRecord(createShelterDirectoryState(), formulaRecord);
      const csv = exportDirectoryCsv(state, { stateCode: 'MH' }, { referenceDate: REFERENCE_DATE });
      expect(csv).toContain("'=CMD");
      expect(csv).toContain('SUPPRESSED FOR SAFETY');
    });

    it('strips script tags and escapes HTML entities in printable HTML directory output to prevent XSS', () => {
      const xssRecord = makeValidCrisisShelterRecord({
        serviceId: 'WSH-TEST-XSS-010',
        facilityName: '<script>alert(1)</script> Shelter & Care <500 Unit',
      });
      const state = registerOfficialShelterRecord(createShelterDirectoryState(), xssRecord);
      const html = buildPrintableShelterDirectoryHtml(
        state,
        { stateCode: 'MH' },
        { referenceDate: REFERENCE_DATE },
      );
      expect(html).not.toContain('<script>');
      expect(html).not.toContain('alert(1)');
      expect(html).toContain('Shelter &amp; Care &lt;500 Unit');
      expect(html).toContain('Survivor Safety &amp; Privacy Guarantee');
    });
  });
});
