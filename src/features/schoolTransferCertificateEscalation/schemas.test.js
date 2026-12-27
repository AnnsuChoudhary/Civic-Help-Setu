import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCE_RECORDS, VERIFICATION_STATUSES } from './catalog.js';
import {
  REVIEWER_ROLES,
  applyReviewDecision,
  canPerformReviewAction,
  createUserFollowUpEntry,
  detectDuplicateRecord,
  evaluateSourceFreshness,
  validateDraftForm,
  validatePublicRecord,
} from './schemas.js';

describe('schoolTransferCertificateEscalation/schemas', () => {
  it('evaluates source freshness and flags >180-day stale, missing, superseded, conflicting, and unavailable records', () => {
    const fresh = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.VERIFIED, lastVerified: '2026-12-01' },
      '2026-12-27'
    );
    expect(fresh.state).toBe('fresh');
    expect(fresh.isStale).toBe(false);

    const stale = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.PORTAL_REFERENCE, lastVerified: '2026-04-01' },
      '2026-12-27'
    );
    expect(stale.state).toBe('stale');
    expect(stale.isStale).toBe(true);
    expect(stale.ageDays).toBeGreaterThan(180);

    const missing = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.INCOMPLETE, lastVerified: null },
      '2026-12-27'
    );
    expect(missing.state).toBe('missing_date');
    expect(missing.isStale).toBe(true);

    const superseded = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.SUPERSEDED, lastVerified: '2026-12-01' },
      '2026-12-27'
    );
    expect(superseded.state).toBe('superseded');

    const conflicting = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.CONFLICTING, lastVerified: '2026-12-01' },
      '2026-12-27'
    );
    expect(conflicting.state).toBe('conflicting');

    const unavailable = evaluateSourceFreshness(
      { verificationStatus: VERIFICATION_STATUSES.UNAVAILABLE, lastVerified: null },
      '2026-12-27'
    );
    expect(unavailable.state).toBe('unavailable');
  });

  it('rejects invalid, incomplete, insecure URL, and PII-containing public records', () => {
    const bad = validatePublicRecord({
      title: 'Short',
      issuingAuthority: '',
      jurisdiction: { level: 'unknown', state: '' },
      sourceUrl: 'http://insecure.example.com',
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      lastVerified: 'not-a-date',
      summary: 'Too short',
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(5);

    const sensitive = validatePublicRecord({
      title: 'Valid Looking School Notice Title',
      issuingAuthority: 'Sample State Board',
      jurisdiction: { level: 'state', state: 'Delhi' },
      sourceUrl: 'https://www.edudel.nic.in',
      verificationStatus: VERIFICATION_STATUSES.VERIFIED,
      lastVerified: '2026-12-20',
      summary: 'Notice contains synthetic aadhaar 1234 5678 9012 for testing.',
    });
    expect(sensitive.valid).toBe(false);
    expect(sensitive.errors.join(' ')).toMatch(/sensitive/i);
  });

  it('detects duplicate records by title+jurisdiction or normalized URL+authority+jurisdiction', () => {
    const existing = OFFICIAL_SOURCE_RECORDS.filter((r) => r.id === 'state-delhi-doe');

    const dupTitle = detectDuplicateRecord(
      {
        id: 'new-1',
        title: 'Delhi Directorate of Education — School Transfer & Grievance Portal',
        issuingAuthority: 'Different Name',
        jurisdiction: { level: 'state', state: 'Delhi' },
      },
      existing
    );
    expect(dupTitle.isDuplicate).toBe(true);

    const dupUrl = detectDuplicateRecord(
      {
        id: 'new-2',
        title: 'Another Title For Same Circular',
        issuingAuthority: 'Directorate of Education (DoE), Govt. of NCT of Delhi',
        jurisdiction: { level: 'state', state: 'Delhi' },
        sourceUrl: 'https://www.edudel.nic.in/',
      },
      existing
    );
    expect(dupUrl.isDuplicate).toBe(true);

    const distinctState = detectDuplicateRecord(
      {
        id: 'new-3',
        title: 'Another Title For Same Circular',
        issuingAuthority: 'Directorate of Education (DoE), Govt. of NCT of Delhi',
        jurisdiction: { level: 'state', state: 'Maharashtra' },
        sourceUrl: 'https://www.edudel.nic.in/',
      },
      existing
    );
    expect(distinctState.isDuplicate).toBe(false);
  });

  it('enforces role permission checks and preserves amendment history without overwriting', () => {
    const sample = OFFICIAL_SOURCE_RECORDS.find((r) => r.id === 'state-wb-wbbse-stale');
    expect(canPerformReviewAction(REVIEWER_ROLES.CITIZEN)).toBe(false);
    expect(canPerformReviewAction(REVIEWER_ROLES.REVIEWER)).toBe(true);
    expect(canPerformReviewAction(REVIEWER_ROLES.ADMIN)).toBe(true);

    const denied = applyReviewDecision({
      role: REVIEWER_ROLES.CITIZEN,
      record: sample,
      newStatus: VERIFICATION_STATUSES.PORTAL_REFERENCE,
      reviewerNotes: 'Checked portal link on official site.',
      existingRecords: OFFICIAL_SOURCE_RECORDS,
    });
    expect(denied.allowed).toBe(false);
    expect(denied.error).toMatch(/Permission denied/i);

    const noNotes = applyReviewDecision({
      role: REVIEWER_ROLES.REVIEWER,
      record: sample,
      newStatus: VERIFICATION_STATUSES.PORTAL_REFERENCE,
      reviewerNotes: 'ok',
      existingRecords: OFFICIAL_SOURCE_RECORDS,
    });
    expect(noNotes.allowed).toBe(false);

    const approved = applyReviewDecision({
      role: REVIEWER_ROLES.REVIEWER,
      record: sample,
      newStatus: VERIFICATION_STATUSES.PORTAL_REFERENCE,
      reviewerNotes: 'Confirmed official WBBSE portal URL still resolves cleanly.',
      reviewedBy: 'reviewer-demo',
      reviewedAt: '2026-12-27',
      existingRecords: OFFICIAL_SOURCE_RECORDS,
    });
    expect(approved.allowed).toBe(true);
    expect(approved.updatedRecord.version).toBe(sample.version + 1);
    expect(approved.updatedRecord.amendmentHistory).toHaveLength(1);
    expect(approved.auditEntry.previousStatus).toBe(VERIFICATION_STATUSES.STALE);
    expect(approved.auditEntry.newStatus).toBe(VERIFICATION_STATUSES.PORTAL_REFERENCE);
  });

  it('always marks follow-up entries as non-official user notes and blocks sensitive data', () => {
    const ok = createUserFollowUpEntry({
      text: 'Visited school office and asked about written acknowledgement.',
      entryDate: '2026-12-20',
      channel: 'visit',
    });
    expect(ok.valid).toBe(true);
    expect(ok.entry.recordOrigin).toBe('user_note');
    expect(ok.entry.officialStatusConfirmed).toBe(false);

    const blocked = createUserFollowUpEntry({
      text: 'Shared OTP is 987654 on phone',
      entryDate: '2026-12-20',
    });
    expect(blocked.valid).toBe(false);
  });

  it('validates draft form date order, HTTPS URLs, and privacy rules', () => {
    const errors = validateDraftForm({
      requestDate: '2026-12-20',
      followUpDate: '2026-12-10',
      officialProcedureUrl: 'http://example.com',
      schoolName: 'Demo 9876543210',
    });
    expect(errors.followUpDate).toBeTruthy();
    expect(errors.officialProcedureUrl).toBeTruthy();
    expect(errors.schoolName).toMatch(/Privacy guard/i);
  });
});
