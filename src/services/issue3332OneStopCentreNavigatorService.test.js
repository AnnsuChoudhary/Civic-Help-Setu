import { describe, it, expect } from 'vitest';
import {
  ISSUE_3332_METADATA,
  OSC_MAX_TEMPORARY_SHELTER_DAYS,
  PRIVACY_AND_NO_NARRATIVE_NOTICE,
  IMMEDIATE_SAFETY_AND_DEVICE_NOTICE,
  SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE,
  OFFICIAL_SOURCE_ONLY_NOTICE,
  OSC_SERVICE_CATEGORY_IDS,
  FRESHNESS_STATUSES,
  REFERRAL_CALLER_ROLES,
  SCOPE_CLASSIFICATIONS,
  CORRECTION_REPORT_REASONS,
  EMERGENCY_CONTACT_OPTIONS,
  AUTHORITATIVE_NATIONAL_SOURCES,
  OSC_SERVICE_CATEGORIES,
  REFERRAL_ELIGIBILITY_RULES,
  OFFICIAL_DISTRICT_OSC_SEED,
  inspectForNarrativeAndIdentityViolations,
  assertNoCaseNarrativeOrIdentity,
  redactNarrativeAndIdentityText,
  isValidOfficialGovUrl,
  isValidIsoDate,
  evaluateSourceVerificationFreshness,
  getOscServiceCategories,
  getOscServiceCategoryById,
  getEmergencyContactOptions,
  classifyOscVsCourtRemedyScope,
  evaluateOscReferralEligibility,
  validateOfficialDistrictOscRecord,
  sanitizeDistrictOscRecord,
  createOscDirectoryState,
  registerOfficialDistrictOscRecord,
  queryDistrictOscContacts,
  buildDistrictContactCorrectionReferral,
  exportDistrictOscContactsJson,
  exportDistrictOscContactsCsv,
  buildPrintableDistrictOscHtml,
} from './issue3332OneStopCentreNavigatorService.js';

const REFERENCE_DATE = new Date('2026-12-19T00:00:00Z');

function makeValidDistrictOscRecord(overrides = {}) {
  return {
    centreId: 'OSC-WB-KOLKATA-901',
    centreName: 'Sakhi One Stop Centre — Kolkata District',
    jurisdiction: {
      stateCode: 'WB',
      stateName: 'West Bengal',
      districtName: 'Kolkata',
    },
    managingAuthority: {
      authorityName: 'District Social Welfare Officer, Kolkata',
      administeringDepartment: 'Dept. of Women & Child Development and Social Welfare, West Bengal',
      nodalOfficerDesignation: 'District Nodal Officer (OSC)',
    },
    contactDetails: {
      helplineNumbers: ['181', '112'],
      officialDistrictDeskPhone: null,
      officialDeskPhoneStatus: 'not_published_in_official_disclosure',
      officialPortalUrl: 'https://wbcdwdsw.gov.in',
      publicLocationNotice:
        'Medical college / District Social Welfare linked Sakhi OSC in Kolkata; route via 181 or District Office.',
      exactShelterAddressSuppressed: true,
    },
    operatingDetails: {
      operatingHours: '24x7 Crisis Intake & 5-Day Temporary Shelter',
      isAvailable24x7: true,
      temporaryShelterMaxDays: 5,
      servicesAvailable: [
        OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE,
        OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
        OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING,
        OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION,
        OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
      ],
      accessibilityAndLanguageNote: 'Bengali, Hindi, and English support.',
    },
    sourceVerification: {
      officialSourceUrl: 'https://wbcdwdsw.gov.in',
      sourceDocumentTitle: 'West Bengal WCD & SW Sakhi One Stop Centre Directory',
      publicationDate: '2026-11-12',
      isSourceVerificationDatePublished: true,
      sourceVerificationDate: '2026-12-04',
    },
    ...overrides,
  };
}

describe('Issue #3332: One Stop Centre Services, Referral Eligibility and District Contact Navigator', () => {
  describe('Metadata, Service Categories & Emergency Contact Options', () => {
    it('declares strict no-narrative, no-identity, court-remedy-distinction, and safety metadata flags', () => {
      expect(ISSUE_3332_METADATA.issueNumber).toBe(3332);
      expect(ISSUE_3332_METADATA.explainsCoreServiceCategories).toBe(true);
      expect(ISSUE_3332_METADATA.distinctFromDvCourtRemedyGuidance).toBe(true);
      expect(ISSUE_3332_METADATA.providesVerifiedDistrictContactsWithSourceDates).toBe(true);
      expect(ISSUE_3332_METADATA.includesPrivacyAndImmediateSafetyNotices).toBe(true);
      expect(ISSUE_3332_METADATA.providesEmergencyContactOptions).toBe(true);
      expect(ISSUE_3332_METADATA.collectsCaseNarratives).toBe(false);
      expect(ISSUE_3332_METADATA.publishesSurvivorIdentities).toBe(false);
      expect(ISSUE_3332_METADATA.providesCourtRemedyLitigationAdvice).toBe(false);
      expect(ISSUE_3332_METADATA.remoteUploadEnabled).toBe(false);
      expect(ISSUE_3332_METADATA.storesSurvivorPII).toBe(false);
      expect(OSC_MAX_TEMPORARY_SHELTER_DAYS).toBe(5);
    });

    it('explains medical, legal, police, counselling, temporary shelter, and video conferencing categories', () => {
      const categories = getOscServiceCategories();
      expect(categories).toBe(OSC_SERVICE_CATEGORIES);
      const ids = categories.map((c) => c.id);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.EMERGENCY_RESCUE_POLICE);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.PSYCHO_SOCIAL_COUNSELLING);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.LEGAL_AID_ORIENTATION);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT);
      expect(ids).toContain(OSC_SERVICE_CATEGORY_IDS.VIDEO_CONFERENCING_LINKAGE);

      for (const cat of categories) {
        expect(cat.title.length).toBeGreaterThan(5);
        expect(cat.summary.length).toBeGreaterThan(20);
        expect(cat.whatItCovers.length).toBeGreaterThan(0);
        expect(cat.accessConditions.length).toBeGreaterThan(10);
        expect(cat.distinctFromDvCourtRemedy.length).toBeGreaterThan(10);
      }

      const shelterCat = getOscServiceCategoryById(OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT);
      expect(shelterCat?.title).toContain('5 Days');
      expect(getOscServiceCategoryById('non_existent_category')).toBeNull();
    });

    it('provides verified national emergency contact options and supports filtering', () => {
      expect(EMERGENCY_CONTACT_OPTIONS.length).toBeGreaterThanOrEqual(7);
      const numbers = EMERGENCY_CONTACT_OPTIONS.map((c) => c.number);
      expect(numbers).toEqual(expect.arrayContaining(['112', '181', '1091', '108', '1098', '15100', '1930']));

      for (const contact of EMERGENCY_CONTACT_OPTIONS) {
        expect(isValidOfficialGovUrl(contact.officialUrl)).toBe(true);
      }
      for (const source of AUTHORITATIVE_NATIONAL_SOURCES) {
        expect(isValidOfficialGovUrl(source.officialUrl)).toBe(true);
      }

      const adultOnly = getEmergencyContactOptions({
        includeMinorSupport: false,
        includeCyberSupport: false,
      });
      expect(adultOnly.some((c) => c.number === '1098')).toBe(false);
      expect(adultOnly.some((c) => c.number === '1930')).toBe(false);
      expect(adultOnly.some((c) => c.number === '181')).toBe(true);
    });
  });

  describe('Strict Non-Collection of Case Narratives & Non-Publication of Survivor Identities', () => {
    it('rejects payloads containing case narrative keys or personal abuse story text', () => {
      const narrativeKeyScan = inspectForNarrativeAndIdentityViolations({
        caseNarrative: 'Incident happened last Tuesday',
      });
      expect(narrativeKeyScan.isCompliant).toBe(false);
      expect(narrativeKeyScan.violations[0].category).toBe('PROHIBITED_CASE_NARRATIVE');

      const perpetratorScan = inspectForNarrativeAndIdentityViolations({
        perpetratorName: 'Ramesh',
      });
      expect(perpetratorScan.isCompliant).toBe(false);

      const narrativePhraseScan = inspectForNarrativeAndIdentityViolations({
        topic: 'my husband beat me yesterday and locked me in',
      });
      expect(narrativePhraseScan.isCompliant).toBe(false);
      expect(narrativePhraseScan.violations[0].category).toBe('PROHIBITED_CASE_NARRATIVE_TEXT');

      expect(() =>
        evaluateOscReferralEligibility({
          callerRole: REFERRAL_CALLER_ROLES.SELF_WOMAN_IN_DISTRESS,
          incidentDescription: 'Detail of abuse',
        }),
      ).toThrow(/Narrative\/identity privacy violation/);
    });

    it('rejects survivor identities, Aadhaar/PAN, personal mobile numbers, non-gov emails, and GPS coordinates', () => {
      const identityScan = inspectForNarrativeAndIdentityViolations({
        survivorName: 'Sita Devi',
        aadhaarNumber: '1234 5678 9012',
        panCard: 'ABCDE1234F',
        mobile: '9876543210',
        personalEmail: 'person@gmail.com',
        gps: '28.6139, 77.2090',
      });
      expect(identityScan.isCompliant).toBe(false);
      const categories = identityScan.violations.map((v) => v.category);
      expect(categories).toContain('PROHIBITED_SURVIVOR_IDENTITY_OR_PII');
      expect(categories).toContain('TEXTUAL_PII_AADHAAR');
      expect(categories).toContain('TEXTUAL_PII_PAN');
      expect(categories).toContain('TEXTUAL_PII_PERSONAL_MOBILE');
      expect(categories).toContain('TEXTUAL_PII_NON_GOV_EMAIL');
      expect(categories).toContain('UNSAFE_GPS_COORDINATES');

      expect(() =>
        assertNoCaseNarrativeOrIdentity({ complainantName: 'Anita' }, 'test'),
      ).toThrow(/PROHIBITED_SURVIVOR_IDENTITY_OR_PII/);
    });

    it('redacts accidental PII/narrative snippets while preserving official .gov.in emails', () => {
      const redacted = redactNarrativeAndIdentityText(
        'Contact wcd-desk@nic.in not user@gmail.com; Aadhaar 1234-5678-9012 PAN ABCDE1234F phone +91 9876543210 coords 19.0760, 72.8777 <script>alert(1)</script>',
      );
      expect(redacted).toContain('wcd-desk@nic.in');
      expect(redacted).toContain('[REDACTED_EMAIL]');
      expect(redacted).toContain('[REDACTED_ID]');
      expect(redacted).toContain('[REDACTED_PAN]');
      expect(redacted).toContain('[REDACTED_MOBILE]');
      expect(redacted).toContain('[REDACTED_COORDINATES]');
      expect(redacted).not.toContain('<script>');
    });
  });

  describe('Referral Eligibility & Distinctness from Domestic-Violence Court Remedy Guidance', () => {
    it('classifies OSC support vs domestic-violence court remedy queries distinctly', () => {
      const oscOnly = classifyOscVsCourtRemedyScope('temporary shelter and medical aid at Sakhi One Stop Centre');
      expect(oscOnly.classification).toBe(SCOPE_CLASSIFICATIONS.WITHIN_OSC_NAVIGATOR_SCOPE);
      expect(oscOnly.withinOscNavigatorScope).toBe(true);
      expect(oscOnly.requiresCourtRemedyHandoff).toBe(false);

      const courtOnly = classifyOscVsCourtRemedyScope('PWDVA Section 12 protection order and residence order from Magistrate');
      expect(courtOnly.classification).toBe(SCOPE_CLASSIFICATIONS.OUTSIDE_SCOPE_DV_COURT_REMEDY);
      expect(courtOnly.withinOscNavigatorScope).toBe(false);
      expect(courtOnly.requiresCourtRemedyHandoff).toBe(true);
      expect(courtOnly.courtRemedyReferralChannels.length).toBeGreaterThan(0);

      const mixed = classifyOscVsCourtRemedyScope('Need 181 OSC temporary shelter now and later PWDVA maintenance order');
      expect(mixed.classification).toBe(SCOPE_CLASSIFICATIONS.MIXED_OSC_CRISIS_AND_COURT_REFERRAL);
      expect(mixed.withinOscNavigatorScope).toBe(true);
      expect(mixed.requiresCourtRemedyHandoff).toBe(true);
    });

    it('evaluates non-identifying referral eligibility for self, family, and minor cases with district matches', () => {
      const state = createOscDirectoryState(OFFICIAL_DISTRICT_OSC_SEED, { referenceDate: REFERENCE_DATE });

      expect(REFERRAL_ELIGIBILITY_RULES.length).toBeGreaterThanOrEqual(4);

      const familyPlan = evaluateOscReferralEligibility(
        {
          callerRole: REFERRAL_CALLER_ROLES.FAMILY_OR_TRUSTED_FRIEND,
          isImmediateDanger: true,
          neededCategories: [
            OSC_SERVICE_CATEGORY_IDS.MEDICAL_ASSISTANCE,
            OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
          ],
          needsCourtOrderOrLitigation: true,
          stateCode: 'MH',
          districtName: 'Nagpur',
        },
        state,
        { referenceDate: REFERENCE_DATE },
      );

      expect(familyPlan.oscEligible).toBe(true);
      expect(familyPlan.nonIdentifyingInputsOnly).toBe(true);
      expect(familyPlan.immediateDangerProtocol).toContain('112');
      expect(familyPlan.callerGuidance).toContain('consent');
      expect(familyPlan.recommendedServices).toHaveLength(2);
      expect(familyPlan.courtRemedyBoundary.separateWorkflowRequired).toBe(true);
      expect(familyPlan.courtRemedyBoundary.legalAidHelpline).toBe('15100');
      expect(familyPlan.matchedDistrictContacts).toHaveLength(1);
      expect(familyPlan.matchedDistrictContacts[0].jurisdiction.districtName).toBe('Nagpur');

      const minorPlan = evaluateOscReferralEligibility({
        callerRole: REFERRAL_CALLER_ROLES.MINOR_OR_GUARDIAN_UNDER_18,
        isMinorUnder18: true,
        isImmediateDanger: false,
      });
      expect(minorPlan.isMinorUnder18).toBe(true);
      expect(minorPlan.eligibilityBasis).toContain('Childline 1098');
      expect(minorPlan.callerGuidance).toContain('Child Welfare Committee');
    });

    it('rejects unknown callerRole or unknown service category in eligibility check', () => {
      expect(() =>
        evaluateOscReferralEligibility({ callerRole: 'invalid_role' }),
      ).toThrow(/Unsupported callerRole/);

      expect(() =>
        evaluateOscReferralEligibility({
          callerRole: REFERRAL_CALLER_ROLES.SELF_WOMAN_IN_DISTRESS,
          neededCategories: ['unknown_service'],
        }),
      ).toThrow(/Unknown OSC service category/);
    });
  });

  describe('Verified District Contacts, Official Source Validation & Freshness', () => {
    it('accepts only HTTPS .gov.in/.nic.in URLs and validates ISO dates', () => {
      expect(isValidOfficialGovUrl('https://wcd.delhi.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://mahilakalyan.up.nic.in')).toBe(true);
      expect(isValidOfficialGovUrl('http://wcd.delhi.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://unofficial-directory.org/osc')).toBe(false);
      expect(isValidOfficialGovUrl('javascript:alert(1)')).toBe(false);

      expect(isValidIsoDate('2026-12-10')).toBe(true);
      expect(isValidIsoDate('2026-02-30')).toBe(false);
      expect(isValidIsoDate('19-12-2026')).toBe(false);
    });

    it('evaluates source verification freshness accurately across FRESH, AGING, STALE, NOT_PUBLISHED, and INVALID', () => {
      expect(evaluateSourceVerificationFreshness('2026-12-01', REFERENCE_DATE, true).status).toBe(
        FRESHNESS_STATUSES.FRESH,
      );
      expect(evaluateSourceVerificationFreshness('2026-08-01', REFERENCE_DATE, true).status).toBe(
        FRESHNESS_STATUSES.AGING,
      );
      expect(evaluateSourceVerificationFreshness('2026-01-01', REFERENCE_DATE, true).status).toBe(
        FRESHNESS_STATUSES.STALE,
      );
      expect(evaluateSourceVerificationFreshness(null, REFERENCE_DATE, false).status).toBe(
        FRESHNESS_STATUSES.NOT_PUBLISHED,
      );
      expect(evaluateSourceVerificationFreshness('2027-01-01', REFERENCE_DATE, true).status).toBe(
        FRESHNESS_STATUSES.INVALID,
      );
    });

    it('validates all seeded official district OSC records and rejects non-gov or PII-leaking records', () => {
      const state = createOscDirectoryState(OFFICIAL_DISTRICT_OSC_SEED, { referenceDate: REFERENCE_DATE });
      expect(state.records.length).toBe(OFFICIAL_DISTRICT_OSC_SEED.length);

      for (const rec of OFFICIAL_DISTRICT_OSC_SEED) {
        const res = validateOfficialDistrictOscRecord(rec, REFERENCE_DATE);
        expect(res.isValid).toBe(true);
      }

      const badUrlRecord = makeValidDistrictOscRecord({
        contactDetails: {
          ...makeValidDistrictOscRecord().contactDetails,
          officialPortalUrl: 'https://random-ngo.com/osc',
        },
      });
      expect(validateOfficialDistrictOscRecord(badUrlRecord, REFERENCE_DATE).isValid).toBe(false);

      const piiRecord = makeValidDistrictOscRecord({
        survivorName: 'Exposed Name',
      });
      expect(validateOfficialDistrictOscRecord(piiRecord, REFERENCE_DATE).isValid).toBe(false);

      const sanitized = sanitizeDistrictOscRecord(makeValidDistrictOscRecord(), REFERENCE_DATE);
      expect(sanitized.contactDetails.officialDeskPhoneStatus).toBe('not_published_in_official_disclosure');
      expect(sanitized.sourceVerification.freshness.status).toBe(FRESHNESS_STATUSES.FRESH);
    });

    it('registers new verified district records, prevents duplicates, and queries by state/district/service', () => {
      const initialState = createOscDirectoryState(OFFICIAL_DISTRICT_OSC_SEED, {
        referenceDate: REFERENCE_DATE,
      });
      const updatedState = registerOfficialDistrictOscRecord(
        initialState,
        makeValidDistrictOscRecord(),
        { referenceDate: REFERENCE_DATE },
      );
      expect(updatedState.records.length).toBe(initialState.records.length + 1);

      expect(() =>
        registerOfficialDistrictOscRecord(updatedState, makeValidDistrictOscRecord(), {
          referenceDate: REFERENCE_DATE,
        }),
      ).toThrow(/Duplicate centreId/);

      const wbRes = queryDistrictOscContacts(
        updatedState,
        {
          stateCode: 'WB',
          districtName: 'Kolkata',
          serviceCategory: OSC_SERVICE_CATEGORY_IDS.TEMPORARY_SHELTER_SUPPORT,
          only24x7: true,
        },
        { referenceDate: REFERENCE_DATE },
      );

      expect(wbRes.totalMatched).toBe(1);
      expect(wbRes.records[0].centreId).toBe('OSC-WB-KOLKATA-901');
      expect(wbRes.privacyNotice).toBe(PRIVACY_AND_NO_NARRATIVE_NOTICE);
      expect(wbRes.immediateSafetyNotice).toBe(IMMEDIATE_SAFETY_AND_DEVICE_NOTICE);
      expect(wbRes.scopeBoundaryNotice).toBe(SCOPE_BOUNDARY_DV_COURT_REMEDY_NOTICE);
      expect(wbRes.officialSourceNotice).toBe(OFFICIAL_SOURCE_ONLY_NOTICE);
    });
  });

  describe('Local Directory Correction Referrals & Safe Exports', () => {
    it('prepares local-only district contact correction referrals without uploading or collecting PII', () => {
      const state = createOscDirectoryState(OFFICIAL_DISTRICT_OSC_SEED, { referenceDate: REFERENCE_DATE });

      const referral = buildDistrictContactCorrectionReferral(
        state,
        {
          centreId: 'OSC-DL-SOUTH-001',
          reason: CORRECTION_REPORT_REASONS.OUTDATED_DISTRICT_PHONE_OR_DESK,
          observedDiscrepancyNote: 'District desk phone updated on portal; please verify 9876543210 is stripped.',
        },
        { referenceDate: REFERENCE_DATE },
      );

      expect(referral.localOnlyPrepared).toBe(true);
      expect(referral.remoteUploadEnabled).toBe(false);
      expect(referral.priority).toBe('STANDARD_DIRECTORY_VERIFICATION');
      expect(referral.observedDiscrepancyNote).toContain('[REDACTED_MOBILE]');
      expect(referral.recommendedVerificationChannels.length).toBeGreaterThanOrEqual(2);

      const urgentReferral = buildDistrictContactCorrectionReferral(
        state,
        {
          centreId: 'OSC-DL-SOUTH-001',
          reason: CORRECTION_REPORT_REASONS.UNSAFE_ADDRESS_OR_IDENTITY_EXPOSURE,
        },
        { referenceDate: REFERENCE_DATE },
      );
      expect(urgentReferral.priority).toBe('URGENT_PRIVACY_REVIEW');
    });

    it('exports formula-safe CSV, structured JSON, and XSS-escaped printable HTML', () => {
      const customRec = makeValidDistrictOscRecord({
        centreId: 'OSC-TEST-FORMULA-1',
        centreName: '=cmd("calc") Sakhi Centre <script>alert(1)</script>',
      });
      const state = createOscDirectoryState([customRec], { referenceDate: REFERENCE_DATE });

      const jsonText = exportDistrictOscContactsJson(state, {}, { referenceDate: REFERENCE_DATE });
      const parsed = JSON.parse(jsonText);
      expect(parsed.totalMatched).toBe(1);
      expect(parsed.records[0].centreName).not.toContain('<script>');

      const csvText = exportDistrictOscContactsCsv(state, {}, { referenceDate: REFERENCE_DATE });
      expect(csvText).toContain("'=cmd");

      const html = buildPrintableDistrictOscHtml(state, {}, { referenceDate: REFERENCE_DATE });
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('24x7 National Emergency');
      expect(html).toContain('Sakhi One Stop Centre Service Categories');
      expect(html).not.toContain('<script>');
    });
  });
});
