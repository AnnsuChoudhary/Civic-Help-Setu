import { describe, expect, it } from 'vitest';
import {
  BOARD_EQUIVALENCE_MATRIX,
  NON_GUARANTEE_NOTICE,
  RECORD_STATUSES,
  TRANSFER_AUTHORITIES,
  TRANSFER_EQUIVALENCE_RULES,
} from '../data/schoolTransferEquivalenceData.js';
import {
  BOUNDARY_FRESHNESS_FIXTURES,
  DUPLICATE_RECORD_FIXTURES,
  FIXTURE_REFERENCE_DATE,
  UNAVAILABLE_SERVICE_FIXTURE,
} from '../data/schoolTransferEquivalenceFixtures.js';
import {
  getTransferLanguageStatus,
  translateTransferMessage,
} from '../data/schoolTransferEquivalenceMessages.js';
import {
  buildPrintableTransferSummary,
  buildShareableTransferUrl,
  createCorrectionHistoryEntry,
  detectDuplicateCorrectionReport,
  detectDuplicateRecords,
  evaluateRuleRecord,
  evaluateSourceFreshness,
  evaluateTransferJourney,
  findSensitiveInputReasons,
  isOfficialEducationUrl,
  parseTransferSearchParams,
  separateOfficialFromUserReports,
  validateCorrectionReport,
} from './schoolTransferEquivalenceService.js';
import {
  clearTransferProgress,
  exportTransferProgressJson,
  readTransferProgress,
  revokeConsentAndPurgeTransferProgress,
  saveTransferProgress,
  SCHOOL_TRANSFER_STORAGE_KEY,
} from './schoolTransferEquivalenceStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('schoolTransferEquivalenceService (#3831)', () => {
  const refMs = Date.parse(`${FIXTURE_REFERENCE_DATE}T00:00:00.000Z`);

  it('handles exact 180-day boundary vs 181-day expired sources and stale links', () => {
    const exact180 = evaluateSourceFreshness(BOUNDARY_FRESHNESS_FIXTURES[0], refMs);
    expect(exact180.ageDays).toBe(180);
    expect(exact180.effectiveStatus).toBe(RECORD_STATUSES.ACTIVE);
    expect(exact180.isStale).toBe(false);

    const day181 = evaluateSourceFreshness(BOUNDARY_FRESHNESS_FIXTURES[1], refMs);
    expect(day181.ageDays).toBe(181);
    expect(day181.effectiveStatus).toBe(RECORD_STATUSES.EXPIRED);
    expect(day181.isStale).toBe(true);

    const staleLink = evaluateSourceFreshness(BOUNDARY_FRESHNESS_FIXTURES[2], refMs);
    expect(staleLink.effectiveStatus).toBe(RECORD_STATUSES.STALE_LINK);
    expect(staleLink.isStale).toBe(true);

    const unverified = evaluateSourceFreshness(
      TRANSFER_EQUIVALENCE_RULES.find((r) => r.id === 'rbse-awaiting-verification-rule'),
      refMs
    );
    expect(unverified.effectiveStatus).toBe(RECORD_STATUSES.AWAITING_VERIFICATION);
  });

  it('marks unavailable service fixtures and surfaces state coverage gaps explicitly', () => {
    const unavailableEval = evaluateRuleRecord(UNAVAILABLE_SERVICE_FIXTURE, refMs);
    expect(unavailableEval.effectiveStatus).toBe(RECORD_STATUSES.UNAVAILABLE);
    expect(unavailableEval.verified).toBe(false);

    const journey = evaluateTransferJourney(
      {
        originState: 'Goa',
        destState: 'Sikkim',
        originBoard: 'state_board',
        destBoard: 'nios',
        gradeBand: 'elementary_1_8',
        transferTiming: 'mid_year',
        recordScenario: 'missing_tc',
      },
      { nowMs: refMs }
    );
    expect(journey.jurisdictionSummary.isInterState).toBe(true);
    expect(journey.jurisdictionSummary.isInterBoard).toBe(true);
    expect(journey.jurisdictionSummary.rteProtected).toBe(true);
    expect(journey.coverageGaps.length).toBeGreaterThanOrEqual(2);
    expect(journey.nonGuaranteeNotice).toBe(NON_GUARANTEE_NOTICE);
  });

  it('detects duplicate rules and duplicate correction reports', () => {
    const deduped = detectDuplicateRecords(DUPLICATE_RECORD_FIXTURES);
    expect(deduped.uniqueRecords).toHaveLength(1);
    expect(deduped.duplicateCount).toBe(2);
    expect(deduped.duplicates[0].reason).toBe('duplicate_id');
    expect(deduped.duplicates[1].reason).toBe('duplicate_title_jurisdiction_url');

    const dupReport = detectDuplicateCorrectionReport(
      {
        targetRecordId: 'delhi-doe-changed-notice-2026',
        state: 'Delhi',
        reportType: 'changed_notice',
        proposedChange: 'DoE updated 2026 circular dates.',
      },
      [
        {
          id: 'rep-1',
          targetRecordId: 'delhi-doe-changed-notice-2026',
          state: 'Delhi',
          reportType: 'changed_notice',
          proposedChange: '  DoE updated   2026 circular dates. ',
        },
      ]
    );
    expect(dupReport?.id).toBe('rep-1');
  });

  it('surfaces changed notices and conflicting rules transparently across Class VIII vs IX–XII', () => {
    const elementary = evaluateTransferJourney(
      {
        originState: 'Delhi',
        destState: 'Uttar Pradesh',
        originBoard: 'state_board',
        destBoard: 'state_board',
        gradeBand: 'elementary_1_8',
        transferTiming: 'mid_year',
        recordScenario: 'withheld_tc_fee_dispute',
      },
      {
        rules: TRANSFER_EQUIVALENCE_RULES,
        authorities: TRANSFER_AUTHORITIES,
        equivalenceMatrix: BOARD_EQUIVALENCE_MATRIX,
        nowMs: refMs,
      }
    );
    expect(elementary.changedNotices.some((r) => r.id === 'delhi-doe-changed-notice-2026')).toBe(true);
    expect(elementary.checklistItems.some((c) => c.id === 'rte_sec5_protection')).toBe(true);
    expect(elementary.checklistItems.some((c) => c.id === 'fee_dispute_escalation')).toBe(true);

    const secondary = evaluateTransferJourney(
      {
        originState: 'Uttar Pradesh',
        destState: 'Delhi',
        originBoard: 'state_board',
        destBoard: 'cbse',
        gradeBand: 'secondary_9_10',
        transferTiming: 'mid_year',
        recordScenario: 'complete_records',
      },
      { nowMs: refMs }
    );
    expect(secondary.conflicts.length).toBeGreaterThanOrEqual(2);
    expect(secondary.checklistItems.some((c) => c.id === 'board_reg_cutoff')).toBe(true);
  });

  it('separates official records from user reports and builds auditable correction history', () => {
    const separated = separateOfficialFromUserReports(TRANSFER_EQUIVALENCE_RULES.slice(0, 1), [
      { id: 'u1', state: 'Delhi', status: 'pending_review', proposedChange: 'New circular issued' },
    ]);
    expect(separated.officialRecords[0].recordOrigin).toBe('official_verified');
    expect(separated.userReports[0].recordOrigin).toBe('user_report');
    expect(separated.userReports[0].verified).toBe(false);
    expect(separated.pendingUserReports).toHaveLength(1);

    const hist = createCorrectionHistoryEntry({
      report: {
        id: 'u1',
        targetRecordId: 'delhi-doe-changed-notice-2026',
        state: 'Delhi',
        schemeOrExamYear: '2026–27',
        status: 'pending_review',
        officialSourceUrl: 'https://www.edudel.nic.in',
      },
      decision: 'approved',
      reviewerId: 'mod-42',
      rationale: 'Verified against DoE circular.',
      nowIso: '2026-12-19T10:00:00.000Z',
    });
    expect(hist.action).toBe('report_approved_for_update');
    expect(hist.previousStatus).toBe('pending_review');
    expect(hist.newStatus).toBe('approved');
    expect(hist.reviewedBy).toBe('mod-42');
  });

  it('enforces privacy-by-default: rejects OTPs, passwords, Aadhaar, phone, email, student PII', () => {
    expect(findSensitiveInputReasons('My OTP is 482910')).toContain('OTP_OR_PASSCODE');
    expect(findSensitiveInputReasons('password=secret123')).toContain('PASSWORD_OR_CREDENTIAL');
    expect(findSensitiveInputReasons('Aadhaar 1234 5678 9012')).toContain('AADHAAR');
    expect(findSensitiveInputReasons('Student Name: Aarav Kumar')).toContain('STUDENT_PII');
    expect(findSensitiveInputReasons('Call 9876543210 or test@example.com')).toEqual(
      expect.arrayContaining(['PHONE', 'EMAIL'])
    );

    expect(isOfficialEducationUrl('https://www.cbse.gov.in/circular.pdf')).toBe(true);
    expect(isOfficialEducationUrl('http://www.cbse.gov.in')).toBe(false);
    expect(isOfficialEducationUrl('https://random-blog.example.com')).toBe(false);

    const invalidErrors = validateCorrectionReport(
      {
        state: 'Delhi',
        reportType: 'incorrect_rule',
        schemeOrExamYear: '2026–27',
        proposedChange: 'Student name Rohan OTP 123456 for portal',
        officialSourceUrl: 'https://example.com/fake',
        sourceDate: '2099-01-01',
      },
      FIXTURE_REFERENCE_DATE
    );
    expect(invalidErrors.length).toBeGreaterThanOrEqual(3);
  });

  it('registers storage allowlist with consent gating, exports, purges, and builds safe printable/shareable output', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[SCHOOL_TRANSFER_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });

    const storage = createMemoryStorage();
    expect(() =>
      saveTransferProgress({ consentGranted: false, completedChecklist: {}, notes: 'test' }, storage)
    ).toThrow(/consent/i);

    expect(() =>
      saveTransferProgress(
        { consentGranted: true, completedChecklist: {}, notes: 'OTP 456789' },
        storage
      )
    ).toThrow(/OTP_OR_PASSCODE/);

    const saved = saveTransferProgress(
      {
        consentGranted: true,
        completedChecklist: { request_tc_ack: true },
        notes: 'Visited DEO office on Tuesday morning.',
      },
      storage
    );
    expect(saved.completedChecklist.request_tc_ack).toBe(true);
    expect(readTransferProgress(storage).notes).toBe('Visited DEO office on Tuesday morning.');
    expect(exportTransferProgressJson(storage)).toContain('Visited DEO office');

    revokeConsentAndPurgeTransferProgress(storage);
    expect(readTransferProgress(storage).consentGranted).toBe(false);

    saveTransferProgress(
      { consentGranted: true, completedChecklist: { request_tc_ack: true }, notes: 'Safe note' },
      storage
    );
    clearTransferProgress(storage);
    expect(readTransferProgress(storage).notes).toBe('');

    const summary = buildPrintableTransferSummary({
      journey: { originState: 'Delhi', destState: 'Maharashtra' },
      evaluation: evaluateTransferJourney({ originState: 'Delhi', destState: 'Maharashtra' }, { nowMs: refMs }),
      completedChecklist: { request_tc_ack: true },
      safeNote: 'OTP 999888',
    });
    expect(summary.safePreparationNote).toContain('REDACTED_FOR_PRIVACY');
    expect(summary.nonGuaranteeNotice).toBe(NON_GUARANTEE_NOTICE);

    const share = buildShareableTransferUrl({
      originState: 'Delhi',
      destState: 'Maharashtra',
      originBoard: 'cbse',
      destBoard: 'state_board',
      gradeBand: 'senior_secondary_11_12',
    });
    expect(share.omittedPrivateData).toBe(true);
    expect(share.path).toContain('originState=Delhi');

    const parsed = parseTransferSearchParams(new URLSearchParams('originState=Delhi&destState=InvalidState'));
    expect(parsed.originState).toBe('Delhi');
    expect(parsed.destState).toBe('all');
  });

  it('provides multilingual dictionaries with transparent English fallback', () => {
    expect(translateTransferMessage('hi', 'header.badge').isFallback).toBe(false);
    expect(translateTransferMessage('ta', 'history.heading').isFallback).toBe(true);
    expect(getTransferLanguageStatus('bn').usesEnglishFallback).toBe(true);
  });
});
