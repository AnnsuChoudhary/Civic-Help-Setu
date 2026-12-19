import { describe, it, expect } from 'vitest';
import {
  buildAmendmentDiffTimeline,
  buildPrintableCaseSummary,
  buildSupplierChecklist,
  createHumanReviewFlag,
  extractTenderClausesFromText,
  findContextualGlossaryTerms,
  getMonitorUiStrings,
  listProcurementNotices,
  lookupProcurementNotice,
  resolveHumanReviewItem,
  submitUserObservation,
} from './procurementMonitorService.js';
import {
  INITIAL_HUMAN_REVIEW_QUEUE,
  MONITOR_NOTICES_FIXTURES,
} from '../data/procurementMonitorFixtures.js';

describe('procurementMonitorService (#3826)', () => {
  it('filters across national, state, and local jurisdictions without cross-state leakage', () => {
    const national = listProcurementNotices({ jurisdictionLevel: 'national' });
    expect(national.length).toBeGreaterThan(0);
    expect(national.every((n) => n.geography.level === 'national')).toBe(true);

    const karnataka = listProcurementNotices({ jurisdictionLevel: 'state', state: 'Karnataka' });
    expect(karnataka.some((n) => n.id === 'kppp-pwd-ramp-2026-310')).toBe(true);
    expect(karnataka.every((n) => n.geography.states.includes('Karnataka'))).toBe(true);

    const local = listProcurementNotices({ jurisdictionLevel: 'local' });
    expect(local.every((n) => n.geography.level === 'local')).toBe(true);
  });

  it('detects duplicate records and conflicting amended notices', () => {
    const all = listProcurementNotices({ referenceDate: '2026-12-19' });
    const pmcPrimary = all.find((n) => n.id === 'pmc-kiosk-2026-402');
    const pmcMirror = all.find((n) => n.id === 'pmc-kiosk-2026-402-mirror');
    expect(pmcPrimary.isDuplicate).toBe(true);
    expect(pmcMirror.isDuplicate).toBe(true);

    const kppp = all.find((n) => n.id === 'kppp-pwd-ramp-2026-310');
    const timeline = buildAmendmentDiffTimeline(kppp);
    expect(timeline.hasAmendments).toBe(true);
    expect(timeline.hasConflictingAmendments).toBe(true);
    expect(timeline.versions).toHaveLength(2);
    expect(timeline.supersessionHistory).toHaveLength(2);
  });

  it('handles failed lookups and missing queries without inventing fallback rules', () => {
    const notFound = lookupProcurementNotice({ tenderRefNumber: 'UNKNOWN/9999' });
    expect(notFound.ok).toBe(false);
    expect(notFound.errorCode).toBe('NOT_FOUND');
    expect(notFound.notice).toBeNull();

    const failed = lookupProcurementNotice({
      tenderRefNumber: 'GEM/2026/B/910412',
      simulateLookupError: true,
    });
    expect(failed.ok).toBe(false);
    expect(failed.errorCode).toBe('LOOKUP_FAILED');
    expect(failed.notice).toBeNull();

    const invalid = lookupProcurementNotice({ id: '', tenderRefNumber: '' });
    expect(invalid.ok).toBe(false);
    expect(invalid.errorCode).toBe('INVALID_QUERY');
  });

  it('extracts stated clauses and marks unmentioned EMD/turnover/experience/accessibility as missing without inference', () => {
    const res = extractTenderClausesFromText({
      rawText:
        'EMD ₹25,000 waived for UDYAM MSEs under GFR 170. Portal annexures are WCAG screen-reader tagged.',
      sourceUrl: 'https://gem.gov.in/tenders/demo-1',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-10',
    });

    expect(res.ok).toBe(true);
    const emd = res.clauses.find((c) => c.clauseType === 'emd');
    const turnover = res.clauses.find((c) => c.clauseType === 'turnover');
    const experience = res.clauses.find((c) => c.clauseType === 'experience');
    const a11y = res.clauses.find((c) => c.clauseType === 'accessibility');

    expect(emd.extractionStatus).toBe('verified_from_source');
    expect(emd.terms.extractedAmountInr).toBe(25000);
    expect(a11y.extractionStatus).toBe('verified_from_source');
    expect(turnover.extractionStatus).toBe('missing_in_notice');
    expect(turnover.terms).toBeNull();
    expect(experience.extractionStatus).toBe('missing_in_notice');
  });

  it('flags ambiguous extracted clauses for human review and blocks sensitive input', () => {
    const ambiguous = extractTenderClausesFromText({
      rawText: 'Turnover requirement is subject to corrigendum awaited from finance division.',
      sourceUrl: 'https://gem.gov.in/tenders/demo-2',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-10',
    });
    expect(ambiguous.ok).toBe(true);
    expect(ambiguous.reviewFlags.length).toBe(1);
    expect(ambiguous.clauses.find((c) => c.clauseType === 'turnover').extractionStatus).toBe(
      'needs_human_review'
    );

    const blocked = extractTenderClausesFromText({
      rawText: 'Applicant PAN ABCDE1234F and otp=998877 submitted.',
      sourceUrl: 'https://gem.gov.in/tenders/demo-2',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-10',
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.quarantinedSensitive).toBe(true);
  });

  it('separates user observations from official records and quarantines sensitive submissions redacted', () => {
    const cleanRes = submitUserObservation(
      {
        noticeId: 'gem-2026-coldchain-9104',
        tenderRefNumber: 'GEM/2026/B/910412',
        observationType: 'accessibility_note',
        observationText: 'Helpdesk confirmed tagged PDF annexure can be downloaded cleanly.',
        sourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
      },
      { observations: [], reviewQueue: [...INITIAL_HUMAN_REVIEW_QUEUE], auditHistory: [] }
    );
    expect(cleanRes.ok).toBe(true);
    expect(cleanRes.observations).toHaveLength(1);
    expect(cleanRes.observations[0].provenanceTier).toBe('user_observation');
    expect(cleanRes.observations[0].verified).toBe(false);

    const sensitiveRes = submitUserObservation(
      {
        noticeId: 'gem-2026-coldchain-9104',
        tenderRefNumber: 'GEM/2026/B/910412',
        observationType: 'correction_report',
        observationText: 'Call me at 9876543210 or email vendor@example.com with password=mypw',
      },
      { observations: [], reviewQueue: [...INITIAL_HUMAN_REVIEW_QUEUE], auditHistory: [] }
    );
    expect(sensitiveRes.ok).toBe(false);
    expect(sensitiveRes.quarantined).toBe(true);
    expect(sensitiveRes.observations).toHaveLength(0);
    expect(sensitiveRes.reviewItem.reviewType).toBe('sensitive_submission');
    expect(sensitiveRes.reviewItem.summary).not.toContain('9876543210');
    expect(sensitiveRes.reviewItem.summary).not.toContain('mypw');
    expect(sensitiveRes.auditHistory[0].action).toBe('sensitive_submission_quarantined');
  });

  it('enforces role-gated human review with fail-closed official URL checks and audit trail', () => {
    const flagged = createHumanReviewFlag(
      {
        noticeId: 'kppp-pwd-ramp-2026-310',
        tenderRefNumber: 'KPPP/PWD/2026/310',
        reviewType: 'conflict',
        summary: 'Verify Addendum 1 EMD exemption wording.',
        officialSourceUrl: 'https://kppp.karnataka.gov.in/tenders/addendum/KPPP-PWD-2026-310-A1',
      },
      [...INITIAL_HUMAN_REVIEW_QUEUE],
      []
    );
    expect(flagged.ok).toBe(true);

    const denied = resolveHumanReviewItem(
      {
        itemId: flagged.item.id,
        decision: 'approved',
        actor: { role: 'small_supplier' },
      },
      flagged.reviewQueue,
      flagged.auditHistory
    );
    expect(denied.ok).toBe(false);
    expect(denied.status).toBe(403);

    const sensitiveBlocked = resolveHumanReviewItem(
      {
        itemId: 'hr-seed-sensitive-1',
        decision: 'approved',
        officialSourceUrl: 'https://gem.gov.in/tenders/GEM-2026-B-910412',
        actor: { role: 'procurement_reviewer' },
      },
      flagged.reviewQueue,
      flagged.auditHistory
    );
    expect(sensitiveBlocked.ok).toBe(false);
    expect(sensitiveBlocked.status).toBe(400);

    const approved = resolveHumanReviewItem(
      {
        itemId: flagged.item.id,
        decision: 'approved',
        reviewerNote: 'Verified against KPPP Addendum 1 PDF.',
        actor: { role: 'procurement_reviewer' },
      },
      flagged.reviewQueue,
      flagged.auditHistory
    );
    expect(approved.ok).toBe(true);
    expect(approved.auditHistory[0].action).toBe('review_approved');
  });

  it('builds contextual glossary, checklists, multilingual UI labels, and printable case summaries', () => {
    const notice = MONITOR_NOTICES_FIXTURES[0];
    const glossary = findContextualGlossaryTerms(notice);
    expect(glossary.some((g) => g.id === 'emd')).toBe(true);
    expect(glossary.some((g) => g.id === 'accessibility')).toBe(true);

    const checklist = buildSupplierChecklist(notice, {
      'chk-gem-udyam': { status: 'ready' },
    });
    expect(checklist[0].status).toBe('ready');

    const summary = buildPrintableCaseSummary({
      notice,
      checklist,
      privateNotes: 'UDYAM file ready; Aadhaar 1234 5678 9012 redacted.',
    });
    expect(summary.formattedText).toContain('Not legal advice');
    expect(summary.formattedText).toContain('[REDACTED-ID]');
    expect(summary.formattedText).not.toContain('1234 5678 9012');

    expect(getMonitorUiStrings('hi').title).toContain('निविदा');
    expect(getMonitorUiStrings('bn').title).toContain('টেন্ডার');
    expect(getMonitorUiStrings('ta').title).toContain('ஒப்பந்தப்புள்ளி');
  });
});
