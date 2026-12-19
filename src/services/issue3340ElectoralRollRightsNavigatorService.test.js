import { describe, it, expect } from 'vitest';
import {
  ISSUE_3340_METADATA,
  NON_PARTISAN_GUIDANCE_DISCLAIMER,
  CREDENTIAL_NON_COLLECTION_NOTICE,
  NON_INFERENCE_NOTICE,
  GENERAL_ID_DISTINCTION_NOTICE,
  ACTION_INTENTS,
  ELIGIBILITY_ASSESSMENT_STATUSES,
  STATE_UT_CEO_PORTALS,
  NATIONAL_ECI_PORTALS,
  IDENTITY_DOCUMENT_DISTINCTION_MATRIX,
  isValidOfficialGovUrl,
  isValidIsoDate,
  evaluateSourceFreshness,
  sanitizeNavigatorInput,
  getFormsGuide,
  getConstituencyLookupAndApplicationLinks,
  getClaimsObjectionsAndTrackingGuide,
  assessElectoralRollAction,
  buildElectoralRollRightsNavigator,
  exportElectoralRollGuideJson,
  buildPrintableElectoralRollGuideHtml,
} from './issue3340ElectoralRollRightsNavigatorService';

describe('Electoral Roll Name Inclusion, Deletion and Correction Rights Navigator (#3340)', () => {
  describe('Metadata, Governance Notices, and URL/Freshness Validation', () => {
    it('enforces non-partisan, zero-credential-collection, and non-inference metadata', () => {
      expect(ISSUE_3340_METADATA.issueNumber).toBe(3340);
      expect(ISSUE_3340_METADATA.nonPartisan).toBe(true);
      expect(ISSUE_3340_METADATA.collectsVoterCredentials).toBe(false);
      expect(ISSUE_3340_METADATA.infersEligibilityFromIncompleteData).toBe(false);
      expect(ISSUE_3340_METADATA.submitsOfficialForms).toBe(false);
      expect(ISSUE_3340_METADATA.distinctFromGeneralIdCorrection).toBe(true);
      expect(NON_PARTISAN_GUIDANCE_DISCLAIMER).toMatch(/voters\.eci\.gov\.in/i);
      expect(CREDENTIAL_NON_COLLECTION_NOTICE).toMatch(/never stored or exported/i);
      expect(NON_INFERENCE_NOTICE).toMatch(/never guesses or infers/i);
      expect(GENERAL_ID_DISTINCTION_NOTICE).toMatch(/strictly voluntary/i);
    });

    it('validates strictly HTTPS .gov.in and .nic.in domains and rejects all unsafe URLs', () => {
      expect(isValidOfficialGovUrl('https://electoralsearch.eci.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://voters.eci.gov.in')).toBe(true);
      expect(isValidOfficialGovUrl('https://ceouttarpradesh.nic.in')).toBe(true);
      expect(isValidOfficialGovUrl('http://voters.eci.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://user:pass@voters.eci.gov.in')).toBe(false);
      expect(isValidOfficialGovUrl('https://unofficial-voter-help.com')).toBe(false);
      expect(isValidOfficialGovUrl('javascript:alert(1)')).toBe(false);
    });

    it('ensures every catalogued national ECI and 36 State/UT CEO URL is valid HTTPS .gov.in/.nic.in and fresh', () => {
      expect(STATE_UT_CEO_PORTALS).toHaveLength(36);
      for (const portal of NATIONAL_ECI_PORTALS) {
        expect(isValidOfficialGovUrl(portal.url)).toBe(true);
        expect(evaluateSourceFreshness(portal.lastVerified, '2026-12-17').isFresh).toBe(true);
      }
      for (const stateEntry of STATE_UT_CEO_PORTALS) {
        expect(isValidOfficialGovUrl(stateEntry.ceoPortalUrl)).toBe(true);
        expect(evaluateSourceFreshness(stateEntry.lastVerified, '2026-12-17').isFresh).toBe(true);
      }
    });

    it('validates real ISO calendar dates and 90-day freshness boundaries', () => {
      expect(isValidIsoDate('2026-12-17')).toBe(true);
      expect(isValidIsoDate('2026-02-29')).toBe(false);
      expect(evaluateSourceFreshness('2026-11-01', '2026-12-17').status).toBe('FRESH');
      expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
      expect(evaluateSourceFreshness('invalid', '2026-12-17').status).toBe('INVALID');
    });
  });

  describe('AC-1: Form 6, Form 7, Form 8 Purposes & General ID Correction Distinction', () => {
    it('explains Form 6, Form 7, and Form 8 with current 2022 ECI rules and statutory citations', () => {
      const guide = getFormsGuide();
      expect(guide.forms.map((f) => f.formCode)).toEqual(['Form 6', 'Form 7', 'Form 8']);

      const form6 = getFormsGuide({ formCode: 'Form 6' }).selectedForm;
      expect(form6.primaryPurpose).toMatch(/new\/first-time elector/i);
      expect(form6.keyChange2022).toMatch(/Form 8/i);
      expect(form6.whenNotToUse.join(' ')).toMatch(/Form 6A/i);

      const form7 = getFormsGuide({ formCode: 'Form 7' }).selectedForm;
      expect(form7.validStatutoryGrounds.map((g) => g.id)).toEqual([
        'death',
        'shifted_or_not_resident',
        'duplicate_entry',
        'disqualified',
        'self_deletion_request',
      ]);
      expect(form7.proceduralSafeguards.join(' ')).toMatch(/7 clear days/i);
      expect(form7.proceduralSafeguards.join(' ')).toMatch(/Section 24/i);

      const form8 = getFormsGuide({ formCode: 'Form 8' }).selectedForm;
      expect(form8.fourSubPurposes.map((s) => s.id)).toEqual([
        'shifting_residence',
        'correction_of_entry',
        'replacement_epic',
        'mark_pwd',
      ]);
      expect(form8.keyChange2022).toMatch(/Form 8A/i);
    });

    it('keeps Electoral Roll / EPIC procedures strictly distinct from general ID correction services', () => {
      const guide = getFormsGuide();
      expect(guide.generalIdDistinctionNotice).toMatch(/does NOT update Aadhaar/i);
      expect(IDENTITY_DOCUMENT_DISTINCTION_MATRIX.length).toBeGreaterThanOrEqual(5);

      const electoralRow = guide.identityDocumentDistinctionMatrix.find(
        (r) => r.id === 'electoral_roll_epic',
      );
      const nonElectoralRows = guide.identityDocumentDistinctionMatrix.filter(
        (r) => r.id !== 'electoral_roll_epic',
      );

      expect(electoralRow.updatesElectoralRoll).toBe(true);
      expect(nonElectoralRows.every((r) => r.updatesElectoralRoll === false)).toBe(true);
      expect(guide.identityDocumentDistinctionMatrix.every((r) => r.validOfficialPortal)).toBe(true);
    });
  });

  describe('AC-2: State & Constituency-Specific Official Lookup and Application Links', () => {
    it('resolves matched State/UT CEO portal and constituency lookup steps by code, name, or alias', () => {
      const mh = getConstituencyLookupAndApplicationLinks({
        state: 'MH',
        district: 'Pune',
        assemblyConstituency: '211 - Khadakwasla',
      });
      expect(mh.stateMatchStatus).toBe('MATCHED');
      expect(mh.stateCeoPortal.ceoPortalUrl).toBe('https://ceomaharashtra.gov.in');
      expect(mh.constituencyContext.displayPath).toBe('Maharashtra > Pune > 211 - Khadakwasla');
      expect(mh.constituencyLookupSteps.join(' ')).toContain('https://ceomaharashtra.gov.in');
      expect(mh.excludedInvalidUrlCount).toBe(0);

      const orissa = getConstituencyLookupAndApplicationLinks({ state: 'Orissa' });
      expect(orissa.stateMatchStatus).toBe('MATCHED');
      expect(orissa.stateCeoPortal.stateCode).toBe('OR');
      expect(orissa.stateCeoPortal.ceoPortalUrl).toBe('https://ceoodisha.nic.in');
    });

    it('does not guess a State CEO portal when state is omitted or unmatched', () => {
      const omitted = getConstituencyLookupAndApplicationLinks({});
      expect(omitted.stateMatchStatus).toBe('NO_STATE_SPECIFIED');
      expect(omitted.stateCeoPortal).toBeNull();
      expect(omitted.nationalPortals.some((p) => p.url === 'https://electoralsearch.eci.gov.in')).toBe(true);
      expect(omitted.applicationLinks.map((a) => a.form)).toContain('Form 6');
      expect(omitted.applicationLinks.map((a) => a.form)).toContain('Form 7');
      expect(omitted.applicationLinks.map((a) => a.form)).toContain('Form 8');

      const unknown = getConstituencyLookupAndApplicationLinks({ state: 'UnknownRegion' });
      expect(unknown.stateMatchStatus).toBe('UNMATCHED_STATE_INPUT');
      expect(unknown.stateCeoPortal).toBeNull();
    });
  });

  describe('AC-3: Claims & Objections Windows, Appeals, and Reference Tracking', () => {
    it('explains SSR 30/15-day window, 7-day notice safeguard, Sec. 23(3) freeze, and Sec. 24 appeals', () => {
      const guide = getClaimsObjectionsAndTrackingGuide({ contextPhase: 'election_freeze_cutoff' });
      expect(guide.selectedWindow.id).toBe('election_freeze_cutoff');
      expect(guide.windows.map((w) => w.id)).toEqual([
        'special_summary_revision',
        'continuous_updation',
        'election_freeze_cutoff',
        'deletion_notice_hearing',
      ]);
      expect(guide.appealsLadder).toHaveLength(2);
      expect(guide.appealsLadder[0].filingWindow).toMatch(/15 days/i);
      expect(guide.appealsLadder[1].filingWindow).toMatch(/30 days/i);
    });

    it('documents supported Reference ID tracking channels, lifecycle stages, and limitations', () => {
      const { referenceTracking } = getClaimsObjectionsAndTrackingGuide();
      expect(referenceTracking.supportedChannels.map((c) => c.id)).toEqual([
        'eci_web_tracker',
        'voter_helpline_app',
        'helpline_and_ero',
      ]);
      expect(referenceTracking.statusStages.map((s) => s.stage)).toContain('Accepted / Rejected');
      expect(referenceTracking.trackingLimitations.join(' ')).toMatch(/never accepts, validates, or stores Reference IDs/i);
    });
  });

  describe('AC-4: Non-Collection of Voter Credentials & Non-Inference from Incomplete Data', () => {
    it('strips prohibited credentials/PII and redacts embedded credential patterns without echoing them', () => {
      const sanitized = sanitizeNavigatorInput({
        state: 'Delhi EPIC ABC1234567',
        district: 'New Delhi otp 999999',
        assemblyConstituency: 'AC 40 user@example.com',
        epicNumber: 'XYZ9876543',
        password: 'secret-eci-password',
        otp: '123456',
        aadhaar: '1234 5678 9012',
        referenceId: 'S04012345678901',
        mobile: '9876543210',
      });

      expect(sanitized.credentialsRejected).toBe(true);
      expect(sanitized.blockedCredentialFields).toEqual(
        expect.arrayContaining(['epicNumber', 'password', 'otp', 'aadhaar', 'referenceId', 'mobile']),
      );
      expect(sanitized.redactedPatterns).toEqual(
        expect.arrayContaining(['EPIC_NUMBER', 'CREDENTIAL_KEYWORD', 'EMAIL_PATTERN']),
      );
      expect(sanitized.sanitized).not.toHaveProperty('epicNumber');
      expect(sanitized.sanitized).not.toHaveProperty('password');
      expect(sanitized.sanitized).not.toHaveProperty('referenceId');
      expect(sanitized.sanitized.state).not.toContain('ABC1234567');
      expect(sanitized.sanitized.assemblyConstituency).not.toContain('user@example.com');
    });

    it('never infers eligibility when inputs are empty, incomplete, or unknown', () => {
      const emptyResult = assessElectoralRollAction({});
      expect(emptyResult.eligibilityStatus).toBe(ELIGIBILITY_ASSESSMENT_STATUSES.INDETERMINATE_INCOMPLETE_DATA);
      expect(emptyResult.eligibilityInferred).toBe(false);
      expect(emptyResult.recommendedForm).toBeNull();

      const partialInclusion = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.INCLUSION,
        isIndianCitizen: true,
        // omitted meetsAgeQualifyingRule, isOrdinarilyResidentAtAddress, notAlreadyEnrolledElsewhere
      });
      expect(partialInclusion.eligibilityStatus).toBe(
        ELIGIBILITY_ASSESSMENT_STATUSES.INDETERMINATE_INCOMPLETE_DATA,
      );
      expect(partialInclusion.eligibilityInferred).toBe(false);
      expect(partialInclusion.missingConfirmations).toEqual([
        'meetsAgeQualifyingRule',
        'isOrdinarilyResidentAtAddress',
        'notAlreadyEnrolledElsewhere',
      ]);

      const partialCorrection = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.CORRECTION_OF_ENTRY,
        // omitted isAlreadyEnrolledOnRoll
      });
      expect(partialCorrection.eligibilityStatus).toBe(
        ELIGIBILITY_ASSESSMENT_STATUSES.INDETERMINATE_INCOMPLETE_DATA,
      );
      expect(partialCorrection.eligibilityInferred).toBe(false);
      expect(partialCorrection.missingConfirmations).toEqual(['isAlreadyEnrolledOnRoll']);

      const partialDeletion = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.DELETION_OR_OBJECTION,
        isExistingElectorInConstituency: true,
        // omitted statutoryGround
      });
      expect(partialDeletion.eligibilityStatus).toBe(
        ELIGIBILITY_ASSESSMENT_STATUSES.INDETERMINATE_INCOMPLETE_DATA,
      );
      expect(partialDeletion.eligibilityInferred).toBe(false);
      expect(partialDeletion.missingConfirmations).toEqual(['statutoryGround']);
    });

    it('identifies the exact procedural path only when all required explicit confirmations are given', () => {
      const inclusion = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.INCLUSION,
        isIndianCitizen: true,
        meetsAgeQualifyingRule: true,
        isOrdinarilyResidentAtAddress: true,
        notAlreadyEnrolledElsewhere: true,
      });
      expect(inclusion.eligibilityStatus).toBe(ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED);
      expect(inclusion.eligibilityInferred).toBe(false);
      expect(inclusion.recommendedForm).toBe('Form 6');

      const alreadyEnrolledRedirect = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.INCLUSION,
        isIndianCitizen: true,
        meetsAgeQualifyingRule: true,
        isOrdinarilyResidentAtAddress: true,
        notAlreadyEnrolledElsewhere: false,
      });
      expect(alreadyEnrolledRedirect.eligibilityStatus).toBe(
        ELIGIBILITY_ASSESSMENT_STATUSES.PREREQUISITE_NOT_MET,
      );
      expect(alreadyEnrolledRedirect.recommendedForm).toMatch(/Form 8/i);

      const deletion = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.DELETION_OR_OBJECTION,
        isExistingElectorInConstituency: true,
        statutoryGround: 'shifted_or_not_resident',
      });
      expect(deletion.eligibilityStatus).toBe(ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED);
      expect(deletion.recommendedForm).toBe('Form 7');

      const correction = assessElectoralRollAction({
        actionIntent: ACTION_INTENTS.CORRECTION_OF_ENTRY,
        isAlreadyEnrolledOnRoll: true,
      });
      expect(correction.eligibilityStatus).toBe(ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED);
      expect(correction.recommendedForm).toBe('Form 8');
    });
  });

  describe('Composite Navigator, JSON Export, and XSS-Safe Printable HTML', () => {
    it('builds a credential-free navigator payload, exports clean JSON, and escapes HTML XSS payloads', () => {
      const navigator = buildElectoralRollRightsNavigator({
        state: 'Karnataka',
        district: 'Bengaluru Urban<script>alert(1)</script>',
        assemblyConstituency: '162 - Shivajinagar',
        actionIntent: ACTION_INTENTS.SHIFTING_RESIDENCE,
        isAlreadyEnrolledOnRoll: true,
        epicNumber: 'KAR1234567',
        password: 'do-not-store',
      });

      expect(navigator.metadata.issueNumber).toBe(3340);
      expect(navigator.credentialGuard.credentialsRejected).toBe(true);
      expect(navigator.actionAssessment.recommendedForm).toBe('Form 8');
      expect(navigator.constituencyLookupAndLinks.stateCeoPortal.ceoPortalUrl).toBe(
        'https://ceo.karnataka.gov.in',
      );

      const jsonText = exportElectoralRollGuideJson(navigator);
      expect(jsonText).not.toContain('KAR1234567');
      expect(jsonText).not.toContain('do-not-store');

      const html = buildPrintableElectoralRollGuideHtml(navigator);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).not.toContain('<script>alert(1)</script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('https://electoralsearch.eci.gov.in');
      expect(html).toContain('https://voters.eci.gov.in');
    });
  });
});
