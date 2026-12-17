import { describe, expect, it } from 'vitest';
import {
  ISSUE_3375_METADATA,
  MAX_SOURCE_AGE_DAYS,
  MAX_STATUS_NOTES,
  PRIVACY_NOTICE,
  NON_GUARANTEE_DISCLAIMER,
  BANK_INSURANCE_DISTINCTION_NOTICE,
  SOCIETY_TYPES,
  CLAIM_CATEGORIES,
  CLAIM_TRACKER_STATUSES,
  RULE_VERSIONS,
  OFFICIAL_SOURCES,
  PUBLIC_NOTICE_VERIFICATION_CHECKS,
  CLAIM_SUBMISSION_PHASES,
  RECORD_PRESERVATION_GUIDELINES,
  BANK_VS_SOCIETY_COMPARISON_MATRIX,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  identifySocietyAndCompetentAuthority,
  buildClaimAndNoticeGuidance,
  getClaimantChecklist,
  createLocalClaimantTracker,
  readSavedClaimantTracker,
  toggleClaimantChecklistItem,
  addClaimantStatusNote,
  clearSavedClaimantTracker,
  buildPrintableClaimantSummaryHtml,
  getLiquidationNavigatorOverview,
} from './issue3375CooperativeSocietyLiquidationService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('issue3375CooperativeSocietyLiquidationService', () => {
  it('enforces mandatory guardrails: no recovery guarantee and no confusion with bank deposit insurance', () => {
    expect(ISSUE_3375_METADATA.issueNumber).toBe(3375);
    expect(ISSUE_3375_METADATA.guaranteesRecovery).toBe(false);
    expect(ISSUE_3375_METADATA.confusedWithBankDepositInsurance).toBe(false);
    expect(ISSUE_3375_METADATA.dicgcAppliesToNonBankSocieties).toBe(false);
    expect(ISSUE_3375_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3375_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3375_METADATA.remoteUploadEnabled).toBe(false);
    expect(NON_GUARANTEE_DISCLAIMER).toMatch(/does NOT guarantee/i);
    expect(BANK_INSURANCE_DISTINCTION_NOTICE).toMatch(/NOT covered by DICGC/i);
    expect(PRIVACY_NOTICE).toMatch(/\[FILL OFFLINE\]/);
  });

  it('includes current official sources, rule versions, and source freshness evaluation', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(6);
    for (const src of OFFICIAL_SOURCES) {
      expect(src.officialUrl).toMatch(/^https:\/\//);
      expect(src.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(RULE_VERSIONS.MSCS_ACT_2002.effectiveDate).toBe('2002-08-19');
    expect(RULE_VERSIONS.MSCS_AMENDMENT_ACT_2023.effectiveDate).toBe('2023-08-03');

    const fresh = evaluateSourceFreshness('2026-12-17', new Date('2026-12-20'));
    expect(fresh.valid).toBe(true);
    expect(fresh.stale).toBe(false);
    expect(fresh.maxAgeDays).toBe(MAX_SOURCE_AGE_DAYS);

    const stale = evaluateSourceFreshness('2026-01-01', new Date('2026-12-17'));
    expect(stale.valid).toBe(true);
    expect(stale.stale).toBe(true);

    const invalid = evaluateSourceFreshness('invalid-date');
    expect(invalid.valid).toBe(false);
    expect(invalid.stale).toBe(true);
  });

  it('identifies society type and competent Registrar/Liquidator across Multi-State, State, PACS, Housing, and distinct Bank regimes', () => {
    const multiState = identifySocietyAndCompetentAuthority({
      societyName: 'Adarsh Multi-State Credit Society',
      multiStateOperation: true,
    });
    expect(multiState.societyType).toBe(SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY);
    expect(multiState.authorityProfile.competentRegistrar).toMatch(/Central Registrar/i);
    expect(multiState.authorityProfile.officialPortalUrl).toBe('https://crcs.gov.in');
    expect(multiState.dicgcDepositInsuranceApplicable).toBe(false);
    expect(multiState.isBankFailureRegime).toBe(false);

    const pacs = identifySocietyAndCompetentAuthority({
      societyName: 'Village PACS Credit Society',
      stateCode: 'mh',
    });
    expect(pacs.societyType).toBe(SOCIETY_TYPES.PACS_PRIMARY_AGRICULTURAL);
    expect(pacs.stateCode).toBe('MH');
    expect(pacs.authorityProfile.competentRegistrar).toMatch(/State Registrar/i);
    expect(pacs.dicgcDepositInsuranceApplicable).toBe(false);

    const housing = identifySocietyAndCompetentAuthority({
      queryText: 'cooperative housing society liquidation notice',
    });
    expect(housing.societyType).toBe(SOCIETY_TYPES.HOUSING_COOPERATIVE_SOCIETY);
    expect(housing.dicgcDepositInsuranceApplicable).toBe(false);

    const licensedBank = identifySocietyAndCompetentAuthority({
      societyName: 'Sample Urban Co-op Bank',
      hasRbiBankingLicence: true,
      listedOnDicgc: true,
    });
    expect(licensedBank.societyType).toBe(SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT);
    expect(licensedBank.isBankFailureRegime).toBe(true);
    expect(licensedBank.distinctionAlert).toMatch(/RBI-licensed cooperative bank/i);

    const unknown = identifySocietyAndCompetentAuthority({
      societyName: 'Test Society 9876543210',
    });
    expect(unknown.societyType).toBe(SOCIETY_TYPES.UNKNOWN);
    expect(unknown.societyName).toContain('[REDACTED-PHONE]');

    expect(() =>
      identifySocietyAndCompetentAuthority({ societyType: 'invalid_type' })
    ).toThrow(/Unsupported societyType/i);
  });

  it('explains public notices, claim submission phases, record preservation, and bank-insurance distinction', () => {
    const guidance = buildClaimAndNoticeGuidance({
      societyType: SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
      claimCategory: CLAIM_CATEGORIES.MEMBER_SHARE_CAPITAL,
      hasOfficialNoticeCopy: false,
      withinClaimCutoff: false,
    });

    expect(guidance.publicNoticeVerificationChecks).toEqual(PUBLIC_NOTICE_VERIFICATION_CHECKS);
    expect(guidance.publicNoticeVerificationChecks.length).toBe(4);
    expect(guidance.claimSubmissionPhases).toEqual(CLAIM_SUBMISSION_PHASES);
    expect(guidance.claimSubmissionPhases.length).toBe(5);
    expect(guidance.recordPreservationGuidelines).toEqual(RECORD_PRESERVATION_GUIDELINES);
    expect(guidance.bankVsSocietyComparison).toEqual(BANK_VS_SOCIETY_COMPARISON_MATRIX);
    expect(guidance.categoryGuidance.dicgcCovered).toBe(false);
    expect(guidance.timingWarnings.length).toBe(3);
    expect(guidance.nonGuaranteeDisclaimer).toMatch(/does NOT guarantee/i);
    expect(guidance.bankInsuranceDistinctionNotice).toMatch(/NOT covered by DICGC/i);

    expect(() =>
      buildClaimAndNoticeGuidance({ claimCategory: 'bad_category' })
    ).toThrow(/Unsupported claimCategory/i);
  });

  it('manages local-only claimant checklist and status-note tracker with strict PII blocking', () => {
    const storage = createMemoryStorage();

    expect(containsSensitivePII('Aadhaar 1234 5678 9012')).toBe(true);
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('IFSC SBIN0001234')).toBe(true);
    expect(containsSensitivePII('Email user@example.com')).toBe(true);
    expect(containsSensitivePII('Account 123456789012')).toBe(true);
    expect(containsSensitivePII('Filed claim via Speed Post on 2026-12-10')).toBe(false);

    expect(redactSensitiveText('Contact 9876543210 or ABCDE1234F')).toBe(
      'Contact [REDACTED-PHONE] or [REDACTED-PAN]'
    );

    expect(() => assertNoProhibitedPiiKeys({ aadhaar: '1234' })).toThrow(/Prohibited sensitive field/i);

    expect(() =>
      createLocalClaimantTracker(
        {
          societyLabel: 'Sample Credit Society',
          initialNote: 'My PAN is ABCDE1234F',
        },
        storage
      )
    ).toThrow(/Keep personal identifiers offline/i);

    const tracker = createLocalClaimantTracker(
      {
        societyType: SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
        societyLabel: 'Sample Multi-State Credit Society',
        currentStatus: CLAIM_TRACKER_STATUSES.NOTICE_VERIFIED,
        initialNote: 'Verified winding-up order on CRCS portal.',
        officialRefNumber: 'CRCS/LIQ/2026/04',
        noticeDate: '2026-12-01',
      },
      storage
    );

    expect(tracker.localOnly).toBe(true);
    expect(tracker.items.length).toBe(getClaimantChecklist().length);
    expect(tracker.progress.completedCount).toBe(0);
    expect(tracker.statusNotes.length).toBe(1);
    expect(readSavedClaimantTracker(storage)?.societyLabel).toBe('Sample Multi-State Credit Society');

    const afterToggle = toggleClaimantChecklistItem('chk-identify-society-type', true, storage);
    expect(afterToggle.progress.completedCount).toBe(1);

    const afterNote = addClaimantStatusNote(
      {
        status: CLAIM_TRACKER_STATUSES.CLAIM_SUBMITTED,
        noteText: 'Dispatched claim packet via Speed Post and preserved AD receipt.',
        officialRefNumber: 'ACK-2026-88',
        followUpDate: '2027-01-15',
      },
      storage
    );
    expect(afterNote.currentStatus).toBe(CLAIM_TRACKER_STATUSES.CLAIM_SUBMITTED);
    expect(afterNote.statusNotes.length).toBe(2);

    expect(() =>
      addClaimantStatusNote({ noteText: '   ' }, storage)
    ).toThrow(/noteText is required/i);

    expect(() =>
      addClaimantStatusNote({ noteText: 'Account 987654321012' }, storage)
    ).toThrow(/Keep personal identifiers offline/i);

    expect(clearSavedClaimantTracker(storage)).toBe(true);
    expect(readSavedClaimantTracker(storage)).toBeNull();
  });

  it('enforces MAX_STATUS_NOTES cap and validates checklist/tracker error states', () => {
    const storage = createMemoryStorage();
    expect(() => toggleClaimantChecklistItem('chk-identify-society-type', true, storage)).toThrow(
      /No saved claimant tracker/i
    );

    createLocalClaimantTracker({ societyLabel: 'Cap Test Society' }, storage);
    expect(() => toggleClaimantChecklistItem('non-existent-id', true, storage)).toThrow(
      /Unknown checklist item id/i
    );

    for (let i = 0; i < MAX_STATUS_NOTES; i += 1) {
      addClaimantStatusNote({ noteText: `Follow-up note #${i + 1}` }, storage);
    }
    expect(() => addClaimantStatusNote({ noteText: 'Overflow note' }, storage)).toThrow(
      /Maximum of 50 status notes/i
    );
  });

  it('builds XSS-safe printable HTML summary and complete navigator overview', () => {
    const html = buildPrintableClaimantSummaryHtml({
      societyLabel: '<script>alert(1)</script> Credit Society',
      societyType: SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
      currentStatus: CLAIM_TRACKER_STATUSES.CLAIM_SUBMITTED,
      items: getClaimantChecklist('jurisdiction'),
      statusNotes: [
        {
          status: CLAIM_TRACKER_STATUSES.CLAIM_SUBMITTED,
          createdAt: '2026-12-17T00:00:00.000Z',
          officialRefNumber: 'REF<123>',
          noteText: 'Submitted copies <b>only</b>; phone 9876543210.',
        },
      ],
    });

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('[REDACTED-PHONE]');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toMatch(/NOT covered by DICGC/i);
    expect(html).toMatch(/does NOT guarantee/i);

    const overview = getLiquidationNavigatorOverview({ referenceDate: new Date('2026-12-17') });
    expect(overview.metadata.issueNumber).toBe(3375);
    expect(overview.sourceFreshness.every((s) => s.freshness.valid && !s.freshness.stale)).toBe(true);
    expect(overview.competentAuthorityProfiles.length).toBeGreaterThanOrEqual(6);
    expect(overview.claimantChecklist.length).toBeGreaterThanOrEqual(8);
  });
});
