import { describe, it, expect } from 'vitest';
import {
  INITIAL_CORRECTION_HISTORY,
  INITIAL_USER_REPORTS,
  RECORD_STATUSES,
  SCHOLARSHIP_WORKFLOW_RECORDS,
  addGrievanceChronologyEvent,
  buildPrintableEvidenceSummary,
  detectDuplicateRecords,
  evaluateInstitutionVerification,
  evaluateStageSla,
  evaluateWorkflowRecord,
  filterScholarshipWorkflows,
  hasForbiddenScholarshipPII,
  reconcilePaymentVsBankCredit,
  reviewHumanVerificationQueueItem,
  submitIncorrectEntryReport,
  validateOfficialSourceUrl,
} from './scholarshipReconciliationService.js';

describe('scholarshipReconciliationService (#3832)', () => {
  const REF_NOW = new Date('2026-12-15T10:00:00Z');

  it('validates official .gov.in / .nic.in HTTPS URLs and rejects HTTP, shorteners, IPs, and non-official domains', () => {
    expect(validateOfficialSourceUrl('https://scholarships.gov.in/').ok).toBe(true);
    expect(validateOfficialSourceUrl('https://pfms.nic.in/SitePages/KnowYourPayment.aspx').ok).toBe(true);
    expect(validateOfficialSourceUrl('http://scholarships.gov.in/').ok).toBe(false);
    expect(validateOfficialSourceUrl('https://bit.ly/nsp-fake').ok).toBe(false);
    expect(validateOfficialSourceUrl('https://127.0.0.1/nsp').ok).toBe(false);
    expect(validateOfficialSourceUrl('https://scholarship-agent-helper.com/').ok).toBe(false);
  });

  it('handles verification boundary cases (90 days valid vs 91 days stale, future timestamp, and expiry boundary)', () => {
    const base = {
      ...SCHOLARSHIP_WORKFLOW_RECORDS[0],
      status: RECORD_STATUSES.ACTIVE,
      effectiveUntil: '2026-12-15',
      lastVerifiedAt: '2026-09-16T00:00:00Z', // exactly 90 days before 2026-12-15
    };

    const at90 = evaluateWorkflowRecord(base, REF_NOW);
    expect(at90.isStale).toBe(false);
    expect(at90.isExpired).toBe(false);
    expect(at90.canRelyOnAsCurrent).toBe(true);

    const at91 = evaluateWorkflowRecord(
      { ...base, lastVerifiedAt: '2026-09-15T00:00:00Z' },
      REF_NOW
    );
    expect(at91.isStale).toBe(true);
    expect(at91.effectiveStatus).toBe(RECORD_STATUSES.STALE_LINK);
    expect(at91.canRelyOnAsCurrent).toBe(false);

    const expiredYesterday = evaluateWorkflowRecord(
      { ...base, effectiveUntil: '2026-12-14' },
      REF_NOW
    );
    expect(expiredYesterday.isExpired).toBe(true);
    expect(expiredYesterday.effectiveStatus).toBe(RECORD_STATUSES.EXPIRED);
    expect(expiredYesterday.canRelyOnAsCurrent).toBe(false);

    const futureVerified = evaluateWorkflowRecord(
      { ...base, lastVerifiedAt: '2027-01-01T00:00:00Z' },
      REF_NOW
    );
    expect(futureVerified.isStale).toBe(true);
    expect(futureVerified.provenanceValid).toBe(false);
  });

  it('explicitly surfaces changed_notice, missing_data, conflicting_rules, stale_link, expired, and unavailable fixtures', () => {
    const evaluated = filterScholarshipWorkflows({}, REF_NOW, SCHOLARSHIP_WORKFLOW_RECORDS);
    const byId = Object.fromEntries(evaluated.map((r) => [r.id, r]));

    expect(byId['nsp-post-matric-sc-2026-27'].effectiveStatus).toBe(RECORD_STATUSES.CHANGED_NOTICE);
    expect(byId['ka-ssp-post-matric-2026-27'].effectiveStatus).toBe(RECORD_STATUSES.MISSING_DATA);
    expect(byId['ka-ssp-post-matric-2026-27'].missingFields.length).toBeGreaterThan(0);

    expect(byId['mh-mahadbt-post-matric-2026-27'].effectiveStatus).toBe(RECORD_STATUSES.CONFLICTING_RULES);
    expect(byId['mh-mahadbt-post-matric-2026-27'].conflictDetails.sourceA.url).toContain('mahadbt');
    expect(byId['mh-mahadbt-post-matric-2026-27'].conflictDetails.sourceB.url).toContain('socialjustice');

    expect(byId['wb-oasis-post-matric-2025-26'].effectiveStatus).toBe(RECORD_STATUSES.STALE_LINK);
    expect(byId['wb-oasis-post-matric-2025-26'].canRelyOnAsCurrent).toBe(false);

    expect(byId['br-pms-post-matric-2024-25'].effectiveStatus).toBe(RECORD_STATUSES.EXPIRED);
    expect(byId['br-pms-post-matric-2024-25'].canRelyOnAsCurrent).toBe(false);

    expect(byId['ld-ut-scholarship-unavailable-2026-27'].effectiveStatus).toBe(RECORD_STATUSES.UNAVAILABLE);
    expect(byId['ld-ut-scholarship-unavailable-2026-27'].canRelyOnAsCurrent).toBe(false);
  });

  it('detects duplicate records in bundled or candidate datasets', () => {
    expect(detectDuplicateRecords(SCHOLARSHIP_WORKFLOW_RECORDS)).toEqual([]);

    const withDupes = [
      SCHOLARSHIP_WORKFLOW_RECORDS[0],
      { ...SCHOLARSHIP_WORKFLOW_RECORDS[0], id: 'duplicate-composite' },
      SCHOLARSHIP_WORKFLOW_RECORDS[0],
    ];
    const dupes = detectDuplicateRecords(withDupes);
    expect(dupes.some((d) => d.type === 'duplicate_id')).toBe(true);
    expect(dupes.some((d) => d.type === 'duplicate_scheme_jurisdiction_year')).toBe(true);
  });

  it('evaluates institution verification including unavailable, unlisted, defective, and inactive INO states', () => {
    const unavailable = evaluateInstitutionVerification({
      jurisdictionCode: 'IN-KA',
      schemeYear: '2026-27',
      isPortalUnavailable: true,
    });
    expect(unavailable.verificationState).toBe('unavailable');
    expect(unavailable.jurisdictionCode).toBe('IN-KA');
    expect(unavailable.schemeYear).toBe('2026-27');

    expect(
      evaluateInstitutionVerification({ instituteListed: 'no' }).verificationState
    ).toBe('institution_not_listed');
    expect(
      evaluateInstitutionVerification({ defectReturned: 'yes' }).verificationState
    ).toBe('defective_returned');
    expect(
      evaluateInstitutionVerification({ inoActive: 'no' }).verificationState
    ).toBe('pending_ino');
    expect(
      evaluateInstitutionVerification({ feeMasterLocked: 'no' }).verificationState
    ).toBe('expired_affiliation');
    expect(
      evaluateInstitutionVerification({}).verificationState
    ).toBe('ready_for_nodal_forwarding');
  });

  it('reconciles payment status vs bank credit mismatches and preserves jurisdiction/schemeYear', () => {
    const awaitingPfms = reconcilePaymentVsBankCredit({
      portalStatus: 'sanctioned',
      pfmsStatus: 'not_found',
      bankCreditStatus: 'not_credited',
      jurisdictionCode: 'IN-UP',
      schemeYear: '2026-27',
    });
    expect(awaitingPfms.diagnosisCode).toBe('AWAITING_PFMS_BATCH');
    expect(awaitingPfms.jurisdictionCode).toBe('IN-UP');
    expect(awaitingPfms.schemeYear).toBe('2026-27');

    const npci = reconcilePaymentVsBankCredit({
      portalStatus: 'payment_initiated',
      pfmsStatus: 'sent_to_bank',
      bankCreditStatus: 'not_credited',
    });
    expect(npci.diagnosisCode).toBe('CHECK_ALTERNATE_AADHAAR_BANK_OR_NPCI');

    const split = reconcilePaymentVsBankCredit({
      portalStatus: 'disbursed_partial',
      pfmsStatus: 'credited_partial',
      bankCreditStatus: 'partial_credit',
    });
    expect(split.diagnosisCode).toBe('SPLIT_TRANCHE_CENTRAL_STATE_SHARE');
  });

  it('rejects PII/secrets and duplicate chronology events, and computes SLA escalation levels', () => {
    expect(hasForbiddenScholarshipPII('Aadhaar 1234 5678 9012')).toBe(true);
    expect(hasForbiddenScholarshipPII('IFSC SBIN0001234')).toBe(true);
    expect(hasForbiddenScholarshipPII('OTP: 482910')).toBe(true);
    expect(hasForbiddenScholarshipPII('NSP-2026-XXXX-419')).toBe(false);

    expect(() =>
      addGrievanceChronologyEvent([], {
        stageId: 'ino_verification',
        eventDate: '2026-11-01',
        maskedRef: '1234 5678 9012',
      })
    ).toThrow(/Rejected/i);

    const first = addGrievanceChronologyEvent(
      [],
      {
        stageId: 'ino_verification',
        eventDate: '2026-11-01',
        maskedRef: 'NSP-2026-XXXX-419',
        jurisdictionCode: 'ALL_INDIA',
        schemeYear: '2026-27',
        note: 'Form submitted to college desk',
      },
      REF_NOW
    );
    expect(first.chronology).toHaveLength(1);
    expect(first.chronology[0].recordSource).toBe('user_recorded_unverified');
    expect(first.chronology[0].sla.isOverdue).toBe(true);
    expect(first.chronology[0].sla.escalationLevel).toContain('L1');

    expect(() =>
      addGrievanceChronologyEvent(
        first.chronology,
        {
          stageId: 'ino_verification',
          eventDate: '2026-11-01',
          maskedRef: 'NSP-2026-XXXX-419',
          schemeYear: '2026-27',
        },
        REF_NOW
      )
    ).toThrow(/Duplicate chronology entry/i);

    const slaL2 = evaluateStageSla('district_state_nodal', '2026-11-01', REF_NOW);
    expect(slaL2.escalationLevel).toContain('L2');
  });

  it('separates user reports from official records and enforces role + official URL in human verification queue', () => {
    const submitted = submitIncorrectEntryReport(
      INITIAL_USER_REPORTS,
      {
        schemeRecordId: 'ka-ssp-post-matric-2026-27',
        jurisdictionCode: 'IN-KA',
        schemeYear: '2026-27',
        issueCategory: 'changed_notice',
        summary: 'SSP Karnataka extended e-Attestation deadline via revised circular.',
        proposedSourceUrl: 'https://ssp.karnataka.gov.in/',
      },
      REF_NOW
    );
    expect(submitted.report.recordSource).toBe('user_reported_unverified');
    expect(submitted.report.verificationStatus).toBe('pending_human_review');

    // Duplicate pending report is rejected
    expect(() =>
      submitIncorrectEntryReport(submitted.reports, {
        schemeRecordId: 'ka-ssp-post-matric-2026-27',
        issueCategory: 'changed_notice',
        summary: 'SSP Karnataka extended e-Attestation deadline via revised circular.',
      })
    ).toThrow(/Duplicate report/i);

    // Non-reviewer citizen cannot process queue
    expect(() =>
      reviewHumanVerificationQueueItem(
        { reports: submitted.reports, history: INITIAL_CORRECTION_HISTORY },
        {
          reportId: submitted.report.reportId,
          decision: 'approve_correction',
          actorRole: 'citizen',
          officialSourceUrl: 'https://ssp.karnataka.gov.in/',
          reviewNote: 'Trying to approve',
        }
      )
    ).toThrow(/Unauthorized/i);

    // Approval with non-official URL fails
    expect(() =>
      reviewHumanVerificationQueueItem(
        { reports: submitted.reports, history: INITIAL_CORRECTION_HISTORY },
        {
          reportId: submitted.report.reportId,
          decision: 'approve_correction',
          actorRole: 'reviewer',
          officialSourceUrl: 'https://random-blog.com/ssp',
          reviewNote: 'Approving without gov.in link',
        }
      )
    ).toThrow(/valid https/i);

    // Valid reviewer approval updates queue and appends auditable correction history
    const approved = reviewHumanVerificationQueueItem(
      { reports: submitted.reports, history: INITIAL_CORRECTION_HISTORY },
      {
        reportId: submitted.report.reportId,
        decision: 'approve_correction',
        actorRole: 'reviewer',
        officialSourceUrl: 'https://ssp.karnataka.gov.in/',
        reviewNote: 'Confirmed updated e-Attestation deadline on ssp.karnataka.gov.in.',
      },
      REF_NOW
    );
    expect(approved.updatedReport.verificationStatus).toBe('approved_official_correction');
    expect(approved.history).toHaveLength(INITIAL_CORRECTION_HISTORY.length + 1);
    expect(approved.correctionEntry.officialSourceUrl).toBe('https://ssp.karnataka.gov.in/');
  });

  it('builds a printable evidence summary with jurisdiction, scheme year, and unverified/no-guarantee labels', () => {
    const summary = buildPrintableEvidenceSummary({
      record: SCHOLARSHIP_WORKFLOW_RECORDS[0],
      institutionEval: evaluateInstitutionVerification({}),
      paymentReconciliation: reconcilePaymentVsBankCredit({}),
      chronology: [],
      completedChecklistIds: ['doc_otr_id'],
      maskedReferenceNo: 'NSP-2026-XXXX-419',
      now: REF_NOW,
    });

    expect(summary.textSummary).toContain('ALL_INDIA');
    expect(summary.textSummary).toContain('2026-27');
    expect(summary.textSummary).toContain('Applicant-Recorded / Unverified');
    expect(summary.textSummary).toContain('No eligibility, approval, or');
  });
});
