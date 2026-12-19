import { describe, it, expect } from 'vitest';
import {
  ISSUE_3368_METADATA,
  NEVER_CLAIM_REMOVED_DISCLAIMER,
  LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE,
  OFFICIAL_SOURCES,
  JURISDICTIONS,
  STATE_RTO_MODES,
  LIFECYCLE_STAGES,
  HYPOTHECATION_RECORD_STATUSES,
  TRACKER_STATUSES,
  DOCUMENT_CHECKLIST,
  FINANCIER_NOC_AND_FORM35_GUIDE,
  PARIVAHAN_RTO_STEPS,
  LOAN_CLOSURE_VS_RC_UPDATE_DISTINCTIONS,
  LOCAL_TRACKER_STORAGE_KEY,
  redactSensitiveText,
  assertNoProhibitedPiiInput,
  isOfficialIndianSourceUrl,
  checkOfficialSourceFreshness,
  getStateRtoProcessGuide,
  evaluateNocValidity,
  evaluateHypothecationRemovalStatus,
  buildFollowUpMilestones,
  evaluateChecklistReadiness,
  createDefaultHypothecationTracker,
  loadHypothecationTracker,
  saveHypothecationTracker,
  updateChecklistItem,
  addTrackerFollowUpNote,
  clearHypothecationTracker,
  buildPrintableHypothecationGuideHtml,
  getVehicleHypothecationGuideOverview,
} from './issue3368VehicleHypothecationTerminationService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('issue3368VehicleHypothecationTerminationService', () => {
  it('exposes accurate metadata and authoritative official sources with fresh verification', () => {
    expect(ISSUE_3368_METADATA.issueNumber).toBe(3368);
    expect(ISSUE_3368_METADATA.requiresOfficialRecordConfirmationForRemoval).toBe(true);
    expect(ISSUE_3368_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3368_METADATA.localOnlyPreparation).toBe(true);

    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(6);
    for (const source of OFFICIAL_SOURCES) {
      expect(isOfficialIndianSourceUrl(source.officialUrl)).toBe(true);
    }
    expect(isOfficialIndianSourceUrl('http://parivahan.gov.in')).toBe(false);
    expect(isOfficialIndianSourceUrl('https://unofficial-rto-agent.com')).toBe(false);

    const freshness = checkOfficialSourceFreshness(new Date('2026-12-17T00:00:00Z'));
    expect(freshness.every((s) => s.status === 'FRESH' && s.validOfficialUrl)).toBe(true);
  });

  it('explains financier NOC, Form 35 (CMVR Rule 61), and state-specific RTO workflows', () => {
    expect(FINANCIER_NOC_AND_FORM35_GUIDE.governingLaw).toContain('Section 51(3)');
    expect(FINANCIER_NOC_AND_FORM35_GUIDE.governingLaw).toContain('Rule 61(1)');
    expect(FINANCIER_NOC_AND_FORM35_GUIDE.copiesRequired).toContain('Duplicate');
    expect(FINANCIER_NOC_AND_FORM35_GUIDE.rbiTimelinessRule).toContain('30 days');

    const delhiGuide = getStateRtoProcessGuide(JURISDICTIONS.DELHI);
    expect(delhiGuide.stateProfile.supportedMode).toBe(STATE_RTO_MODES.FACELESS_DIGITAL_NOC);
    expect(delhiGuide.stateProfile.portalUrl).toBe('https://transport.delhi.gov.in');
    expect(delhiGuide.parivahanRtoSteps).toHaveLength(5);
    expect(PARIVAHAN_RTO_STEPS[4].distinctionWarning).toBe(NEVER_CLAIM_REMOVED_DISCLAIMER);

    const mhGuide = getStateRtoProcessGuide(JURISDICTIONS.MAHARASHTRA);
    expect(mhGuide.stateProfile.supportedMode).toBe(STATE_RTO_MODES.HYBRID_PARIVAHAN_PLUS_RTO);

    const fallbackGuide = getStateRtoProcessGuide('unknown_state');
    expect(fallbackGuide.stateProfile.jurisdiction).toBe(JURISDICTIONS.OTHER_STATE_UT);
    expect(LOAN_CLOSURE_VS_RC_UPDATE_DISTINCTIONS).toHaveLength(3);
  });

  it('evaluates financier NOC validity window and warns on expiring or expired NOCs', () => {
    const valid = evaluateNocValidity({
      nocIssueDate: '2026-11-15',
      referenceDate: '2026-12-17',
    });
    expect(valid.status).toBe('WITHIN_VALIDITY_WINDOW');
    expect(valid.daysRemaining).toBe(58);

    const expiringSoon = evaluateNocValidity({
      nocIssueDate: '2026-09-25',
      referenceDate: '2026-12-17',
    });
    expect(expiringSoon.status).toBe('EXPIRING_SOON');
    expect(expiringSoon.daysRemaining).toBe(7);

    const expired = evaluateNocValidity({
      nocIssueDate: '2026-08-01',
      referenceDate: '2026-12-17',
    });
    expect(expired.status).toBe('EXPIRED_REVALIDATION_REQUIRED');
    expect(expired.daysRemaining).toBeLessThan(0);

    const invalidFuture = evaluateNocValidity({
      nocIssueDate: '2027-01-10',
      referenceDate: '2026-12-17',
    });
    expect(invalidFuture.status).toBe('INVALID_FUTURE_DATE');

    const badDate = evaluateNocValidity({ nocIssueDate: 'not-a-date', referenceDate: '2026-12-17' });
    expect(badDate.validInput).toBe(false);
    expect(badDate.status).toBe('UNKNOWN');
  });

  it('distinguishes loan closure from RC update and never claims removal until official record confirms it', () => {
    const loanClosedOnly = evaluateHypothecationRemovalStatus({
      hasLoanClosureLetter: true,
      hasFinancierNoc: true,
      hasSignedForm35: true,
      claimHypothecationRemoved: true,
    });
    expect(loanClosedOnly.recordStatus).toBe(HYPOTHECATION_RECORD_STATUSES.LOAN_CLOSED_RTO_PENDING);
    expect(loanClosedOnly.lifecycleStage).toBe(LIFECYCLE_STAGES.LOAN_CLOSED_WITH_FINANCIER_ONLY);
    expect(loanClosedOnly.isLoanClosedOnly).toBe(true);
    expect(loanClosedOnly.hypothecationRemoved).toBe(false);
    expect(loanClosedOnly.canClaimHypothecationRemoved).toBe(false);
    expect(loanClosedOnly.prematureClaimBlocked).toBe(true);
    expect(loanClosedOnly.distinctionNotice).toBe(LOAN_CLOSURE_VS_RC_DISTINCTION_NOTICE);

    const filedOnParivahan = evaluateHypothecationRemovalStatus({
      hasLoanClosureLetter: true,
      hasFinancierNoc: true,
      hasSignedForm35: true,
      parivahanApplicationSubmitted: true,
      rule81FeePaid: true,
      rtoCounterSubmittedOrFacelessCompleted: true,
      claimHypothecationRemoved: true,
    });
    expect(filedOnParivahan.lifecycleStage).toBe(
      LIFECYCLE_STAGES.PARIVAHAN_OR_RTO_FILING_PENDING_APPROVAL
    );
    expect(filedOnParivahan.isLoanClosedOnly).toBe(false);
    expect(filedOnParivahan.hypothecationRemoved).toBe(false);
    expect(filedOnParivahan.prematureClaimBlocked).toBe(true);

    const approvedAwaitingRcCheck = evaluateHypothecationRemovalStatus({
      hasLoanClosureLetter: true,
      hasFinancierNoc: true,
      hasSignedForm35: true,
      parivahanApplicationSubmitted: true,
      rule81FeePaid: true,
      rtoCounterSubmittedOrFacelessCompleted: true,
      rtoPortalShowsApproved: true,
    });
    expect(approvedAwaitingRcCheck.recordStatus).toBe(
      HYPOTHECATION_RECORD_STATUSES.RTO_APPROVED_AWAITING_OFFICIAL_RC_CONFIRMATION
    );
    expect(approvedAwaitingRcCheck.hypothecationRemoved).toBe(false);

    const confirmedOfficial = evaluateHypothecationRemovalStatus({
      hasLoanClosureLetter: true,
      hasFinancierNoc: true,
      hasSignedForm35: true,
      parivahanApplicationSubmitted: true,
      rule81FeePaid: true,
      rtoCounterSubmittedOrFacelessCompleted: true,
      rtoPortalShowsApproved: true,
      officialVahanOrParivahanConfirmed: true,
      updatedRcOrOfficialRecordVerified: true,
      financierEntryClearedOnOfficialRecord: true,
      officialVerificationSource: 'Vahan 4.0 & DigiLocker RC',
      officialVerificationDate: '2026-12-17',
    });
    expect(confirmedOfficial.recordStatus).toBe(
      HYPOTHECATION_RECORD_STATUSES.CONFIRMED_REMOVED_BY_OFFICIAL_RECORD
    );
    expect(confirmedOfficial.lifecycleStage).toBe(
      LIFECYCLE_STAGES.RC_RECORD_OFFICIALLY_CONFIRMED_CLEAR
    );
    expect(confirmedOfficial.hypothecationRemoved).toBe(true);
    expect(confirmedOfficial.canClaimHypothecationRemoved).toBe(true);
    expect(confirmedOfficial.prematureClaimBlocked).toBe(false);
    expect(confirmedOfficial.pendingPrerequisites).toHaveLength(0);
  });

  it('provides document checklist readiness and deterministic follow-up milestones', () => {
    const initialReadiness = evaluateChecklistReadiness({});
    expect(initialReadiness.totalCount).toBe(DOCUMENT_CHECKLIST.length);
    expect(initialReadiness.requiredCount).toBe(8);
    expect(initialReadiness.readyForOfficialConfirmation).toBe(false);

    const allCompletedStates = Object.fromEntries(DOCUMENT_CHECKLIST.map((item) => [item.id, true]));
    const fullReadiness = evaluateChecklistReadiness(allCompletedStates);
    expect(fullReadiness.completedRequiredCount).toBe(8);
    expect(fullReadiness.readyForOfficialConfirmation).toBe(true);
    expect(fullReadiness.missingRequiredItems).toHaveLength(0);

    const milestones = buildFollowUpMilestones({
      loanClosureDate: '2026-11-01',
      nocIssueDate: '2026-11-10',
      parivahanSubmissionDate: '2026-11-15',
    });
    expect(milestones).toHaveLength(7);
    expect(milestones.find((m) => m.id === 'rbi_30_day_release_deadline').dueDate).toBe('2026-12-01');
    expect(milestones.find((m) => m.id === 'noc_day90_expiry_date').dueDate).toBe('2027-02-08');
    expect(milestones.find((m) => m.id === 'rto_approval_and_rc_check_day21').dueDate).toBe(
      '2026-12-06'
    );
  });

  it('persists local follow-up tracker safely and blocks premature confirmed-clear status', () => {
    const storage = createMemoryStorage();
    let tracker = createDefaultHypothecationTracker({
      jurisdiction: JURISDICTIONS.KARNATAKA,
      vehicleLabel: 'Family Hatchback',
    });

    tracker = updateChecklistItem(tracker, 'financier_noc', true, storage);
    tracker = addTrackerFollowUpNote(
      tracker,
      {
        status: TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR,
        text: 'Loan closed, received NOC; phone 9876543210, reg MH12AB1234',
      },
      storage
    );

    // Status must NOT remain OFFICIAL_RC_RECORD_CONFIRMED_CLEAR without verified official RC fields
    expect(tracker.status).toBe(TRACKER_STATUSES.RTO_APPROVED_AWAITING_RC_DISPATCH);
    expect(tracker.notes[0].text).toContain('[REDACTED-PHONE]');
    expect(tracker.notes[0].text).toContain('[REDACTED-REG-NO]');

    const verifiedTracker = saveHypothecationTracker(
      {
        ...tracker,
        status: TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR,
        itemStates: Object.fromEntries(DOCUMENT_CHECKLIST.map((item) => [item.id, true])),
        officialVerification: {
          officialVahanOrParivahanConfirmed: true,
          updatedRcOrOfficialRecordVerified: true,
          financierEntryClearedOnOfficialRecord: true,
          officialVerificationSource: 'Vahan 4.0 & DigiLocker RC',
          officialVerificationDate: '2026-12-17',
        },
      },
      storage
    );
    expect(verifiedTracker.status).toBe(TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR);

    const reloaded = loadHypothecationTracker(storage);
    expect(reloaded.itemStates.financier_noc).toBe(true);
    expect(reloaded.status).toBe(TRACKER_STATUSES.OFFICIAL_RC_RECORD_CONFIRMED_CLEAR);
    expect(storage.getItem(LOCAL_TRACKER_STORAGE_KEY)).toBeTruthy();

    expect(() => updateChecklistItem(tracker, 'nonexistent_item', true, storage)).toThrow();
    clearHypothecationTracker(storage);
    expect(storage.getItem(LOCAL_TRACKER_STORAGE_KEY)).toBeNull();
  });

  it('rejects prohibited PII input keys, redacts free text, and escapes printable HTML', () => {
    expect(() => assertNoProhibitedPiiInput({ vehicleRegistration: 'DL01AB1234' })).toThrow();
    expect(() => assertNoProhibitedPiiInput({ aadhaarNumber: '1234 5678 9012' })).toThrow();
    expect(() => assertNoProhibitedPiiInput({ loanAccountNumber: '123456789012' })).toThrow();

    const redacted = redactSensitiveText(
      'PAN ABCDE1234F email user@example.com IFSC HDFC0001234 OTP: 482910'
    );
    expect(redacted).toContain('[REDACTED-PAN]');
    expect(redacted).toContain('[REDACTED-EMAIL]');
    expect(redacted).toContain('[REDACTED-IFSC]');
    expect(redacted).toContain('[REDACTED-SECRET]');

    const html = buildPrintableHypothecationGuideHtml({
      jurisdiction: JURISDICTIONS.DELHI,
      vehicleLabel: '<script>alert("xss")</script> Sedan',
      notes: [
        {
          id: 'note_1',
          status: TRACKER_STATUSES.PARIVAHAN_APPLICATION_SUBMITTED,
          text: '<img src=x onerror=alert(1)> Submitted on Parivahan',
          createdAt: '2026-12-17T08:00:00Z',
        },
      ],
    });
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('Never claim hypothecation is removed');

    const overview = getVehicleHypothecationGuideOverview({ jurisdiction: JURISDICTIONS.DELHI });
    expect(overview.metadata.issueNumber).toBe(3368);
    expect(overview.removalEvaluation.hypothecationRemoved).toBe(false);
  });
});
