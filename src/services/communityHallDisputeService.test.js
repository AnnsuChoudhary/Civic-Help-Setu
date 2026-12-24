import { describe, it, expect } from 'vitest';
import {
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  OFFICIAL_SOURCES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  analyzeCommunityHallDispute,
  buildStructuredDisputeSummary,
  computeRecordFingerprint,
  createDefaultFilters,
  createSourceGovernanceEngine,
  detectAccusatoryTerms,
  detectCommunityHallPII,
  evaluateSourceGovernance,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  migrateCommunityHallDisputeState,
  neutralizeObservationText,
  prepareSummarySharePayload,
  projectPublicSources,
  rollbackCommunityHallDisputeState,
  searchAndFilterSources,
  validateAndPrepareEvidenceFile,
  validateCaseIntake,
  validateSourceRecordPayload,
} from './communityHallDisputeService.js';
import {
  ACCUSATORY_SUBMISSION_FIXTURE,
  CONFLICTING_SOURCE_FIXTURE,
  DISGUISED_EXECUTABLE_BYTES,
  INCOMPLETE_SOURCE_FIXTURE,
  OVERSIZED_FAKE_BYTES,
  PII_INFECTED_PAYLOAD,
  PNG_WITH_TEXT_CHUNK_BYTES,
  STALE_SOURCE_FIXTURE,
  VALID_CANCELLATION_DISPUTE_INTAKE,
  VALID_DEPOSIT_OVERDUE_INTAKE,
} from '../data/__fixtures__/communityHallDisputeFixtures.js';

describe('communityHallDisputeService (#4347)', () => {
  it('validates dates, ranges, rupee limits, and rejects personal identifiers', () => {
    const okRes = validateCaseIntake(VALID_CANCELLATION_DISPUTE_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(okRes.ok).toBe(true);

    const badDate = validateCaseIntake(
      { ...VALID_CANCELLATION_DISPUTE_INTAKE, cancellationDate: '2026-02-30' },
      DEFAULT_REFERENCE_DATE
    );
    expect(badDate.ok).toBe(false);
    expect(badDate.fieldErrors.cancellationDate).toBeTruthy();

    const invertedRange = validateCaseIntake(
      { ...VALID_CANCELLATION_DISPUTE_INTAKE, bookingDate: '2026-12-25', eventDate: '2026-12-20' },
      DEFAULT_REFERENCE_DATE
    );
    expect(invertedRange.ok).toBe(false);
    expect(invertedRange.fieldErrors.bookingDate).toBeTruthy();

    const piiRes = validateCaseIntake(PII_INFECTED_PAYLOAD, DEFAULT_REFERENCE_DATE);
    expect(piiRes.ok).toBe(false);
    expect(detectCommunityHallPII(PII_INFECTED_PAYLOAD)).toEqual(
      expect.arrayContaining(['aadhaar_number', 'indian_phone', 'email_address', 'ifsc_code'])
    );

    const overRefund = validateCaseIntake(
      { ...VALID_DEPOSIT_OVERDUE_INTAKE, depositPaidInr: 10000, depositRefundedInr: 15000 },
      DEFAULT_REFERENCE_DATE
    );
    expect(overRefund.ok).toBe(false);
    expect(overRefund.fieldErrors.depositRefundedInr).toBeTruthy();
  });

  it('computes deterministic cancellation slabs, tariff overcharges, and deposit SLA delays without guessing missing slabs', () => {
    const cancelEval = analyzeCommunityHallDispute(VALID_CANCELLATION_DISPUTE_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(cancelEval.ok).toBe(true);
    expect(cancelEval.daysBeforeEvent).toBe(40);
    expect(cancelEval.financialMetrics.matchedCancellationRefundPercent).toBe(80);
    expect(cancelEval.financialMetrics.expectedCancellationRefundInr).toBe(12000);
    expect(cancelEval.financialMetrics.tariffOverchargeInr).toBe(5000);
    expect(cancelEval.financialMetrics.depositWithheldInr).toBe(10000);
    expect(cancelEval.matchedAuthorities.length).toBeGreaterThanOrEqual(4);

    const depositEval = analyzeCommunityHallDispute(VALID_DEPOSIT_OVERDUE_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(depositEval.ok).toBe(true);
    expect(depositEval.financialMetrics.depositWithheldInr).toBe(15000);
    expect(depositEval.financialMetrics.depositSlaExceeded).toBe(true);

    // PMC profile has no published cancellationSlabs: must report unavailable rather than fabricating %
    const pmcEval = analyzeCommunityHallDispute(
      {
        ...VALID_CANCELLATION_DISPUTE_INTAKE,
        authorityProfileId: 'maharashtra_pmc_mangal',
        jurisdiction: 'Maharashtra',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(pmcEval.ok).toBe(true);
    expect(pmcEval.financialMetrics.matchedCancellationRefundPercent).toBeNull();
    expect(pmcEval.sourceWarnings.some((w) => w.includes('stale'))).toBe(true);
    expect(pmcEval.sourceWarnings.some((w) => w.includes('Missing official fields'))).toBe(true);
  });

  it('flags stale, conflicting, incomplete, and awaiting-verification sources and validates source schemas', () => {
    const staleEval = evaluateSourceGovernance(STALE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.needsAttention).toBe(true);

    const conflictEval = evaluateSourceGovernance(CONFLICTING_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(conflictEval.hasConflict).toBe(true);
    expect(conflictEval.needsAttention).toBe(true);

    const incompleteEval = evaluateSourceGovernance(INCOMPLETE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(incompleteEval.hasMissingFields).toBe(true);
    expect(incompleteEval.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const badSource = validateSourceRecordPayload({
      sourceName: 'Bad Source',
      authority: 'Test ULB',
      authorityLevel: 'invalid_tier',
      jurisdiction: 'Delhi',
      url: 'javascript:alert(1)',
      issueDate: '2026-12-20',
      lastCheckedAt: '2026-12-10',
      reviewIntervalDays: 2,
      authorityMappings: ['nonexistent-auth'],
    });
    expect(badSource.ok).toBe(false);
    expect(badSource.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('filters across multiple criteria, explains ordering transparently, and resets cleanly', () => {
    const allSources = [
      ...OFFICIAL_SOURCES,
      STALE_SOURCE_FIXTURE,
      CONFLICTING_SOURCE_FIXTURE,
      INCOMPLETE_SOURCE_FIXTURE,
    ];

    const multi = searchAndFilterSources(
      allSources,
      {
        jurisdiction: 'Maharashtra',
        authorityLevel: 'municipal',
        attentionFilter: 'needs_attention',
        sortBy: 'oldest_checked',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(multi.items.length).toBeGreaterThan(0);
    expect(multi.items.every((item) => item.jurisdiction === 'Maharashtra' && item.needsAttention)).toBe(true);
    expect(multi.orderingExplanation).toContain('oldest Last-Checked');
    expect(multi.items[0].matchReasons.length).toBeGreaterThan(0);

    const reset = searchAndFilterSources(allSources, createDefaultFilters(), DEFAULT_REFERENCE_DATE);
    expect(reset.filteredCount).toBe(allSources.length);
  });

  it('neutralizes accusatory language, scrubs public views, prevents duplicate ingestion, and chains audit hashes', () => {
    expect(detectAccusatoryTerms(ACCUSATORY_SUBMISSION_FIXTURE.reportedIssue)).toEqual(
      expect.arrayContaining(['fraud', 'corrupt', 'bribe', 'steal/theft'])
    );
    const neutral = neutralizeObservationText(ACCUSATORY_SUBMISSION_FIXTURE.reportedIssue);
    expect(neutral).not.toMatch(/\b(fraud|corrupt|bribe|steal)\b/i);

    const engine = createSourceGovernanceEngine({
      initialSources: OFFICIAL_SOURCES,
      now: () => '2026-12-23T09:00:00.000Z',
    });

    const dupIngest = engine.ingestSource(
      {
        id: 'src-delhi-mcd-hall-circular',
        sourceName: 'Duplicate MCD Circular',
        authority: 'MCD',
        authorityLevel: 'municipal',
        jurisdiction: 'Delhi',
        url: 'https://mcdonline.nic.in/community-hall-booking',
        issueDate: '2026-01-15',
        lastCheckedAt: '2026-12-10',
        reviewIntervalDays: 90,
      },
      { actorId: 'admin-1' }
    );
    expect(dupIngest.ok).toBe(false);
    expect(dupIngest.code).toBe('duplicate_source');

    const sub1 = engine.submitCorrectionFlag(ACCUSATORY_SUBMISSION_FIXTURE);
    expect(sub1.ok).toBe(true);
    expect(sub1.submission.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const dupSub = engine.submitCorrectionFlag(ACCUSATORY_SUBMISSION_FIXTURE);
    expect(dupSub.ok).toBe(false);
    expect(dupSub.code).toBe('duplicate_submission');

    const projected = projectPublicSources(engine.getSources(), engine.getSubmissions(), DEFAULT_REFERENCE_DATE);
    const projectedSub = projected.find((p) => p.id === sub1.submission.id);
    expect(projectedSub.bindingNature).toBe(BINDING_NATURE.UNVERIFIED_SUBMISSION);
    expect(projectedSub.authoritativeExcerpt).not.toMatch(/\bbribe\b/i);

    // Moderation lifecycle: awaiting_verification -> needs_correction -> appeal -> approved -> retired
    const denied = engine.reviewItem(sub1.submission.id, {
      nextStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
      reason: 'Need official circular page URL',
      actorRole: 'citizen',
    });
    expect(denied.ok).toBe(false);

    const flagged = engine.reviewItem(sub1.submission.id, {
      nextStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
      reason: 'Need official circular URL before approval',
      actorId: 'admin-1',
      actorRole: 'admin',
    });
    expect(flagged.ok).toBe(true);

    const appealed = engine.appealItem(sub1.submission.id, {
      reason: 'Added official municipal order reference link for re-review',
      evidenceUrl: 'https://mcdonline.nic.in/community-hall-booking',
      actorId: 'citizen-1',
    });
    expect(appealed.ok).toBe(true);
    expect(appealed.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const approved = engine.reviewItem(sub1.submission.id, {
      nextStatus: SOURCE_REVIEW_STATES.APPROVED,
      reason: 'Verified against official MCD portal notice',
      actorId: 'admin-1',
      actorRole: 'admin',
    });
    expect(approved.ok).toBe(true);

    const retired = engine.reviewItem(sub1.submission.id, {
      nextStatus: SOURCE_REVIEW_STATES.RETIRED,
      reason: 'Superseded by FY 2027 circular',
      actorId: 'admin-1',
      actorRole: 'admin',
    });
    expect(retired.ok).toBe(true);

    const audit = engine.getAuditLog();
    expect(audit.length).toBe(5);
    expect(audit[0].prevHash).toBe('GENESIS');
    expect(audit[1].prevHash).toBe(audit[0].entryHash);
    expect(audit[4].prevHash).toBe(audit[3].entryHash);
  });

  it('requires upload disclosure, rejects disguised executables & duplicates, and strips PNG metadata locally', async () => {
    const noDisclosure = await validateAndPrepareEvidenceFile({
      file: { name: 'receipt.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: false,
    });
    expect(noDisclosure.ok).toBe(false);
    expect(noDisclosure.code).toBe('disclosure_required');

    const badExe = await validateAndPrepareEvidenceFile({
      file: { name: 'receipt.png', type: 'image/png', bytes: DISGUISED_EXECUTABLE_BYTES },
      disclosureConfirmed: true,
    });
    expect(badExe.ok).toBe(false);

    const oversized = await validateAndPrepareEvidenceFile({
      file: { name: 'huge.png', type: 'image/png', bytes: OVERSIZED_FAKE_BYTES },
      disclosureConfirmed: true,
    });
    expect(oversized.ok).toBe(false);

    const okPng = await validateAndPrepareEvidenceFile({
      file: { name: 'hall_receipt.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
    });
    expect(okPng.ok).toBe(true);
    expect(okPng.attachment.removed).toContain('text');
    expect(okPng.attachment.sha256).toHaveLength(64);

    const dupPng = await validateAndPrepareEvidenceFile({
      file: { name: 'hall_receipt_copy.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
      existingHashes: [okPng.attachment.sha256],
    });
    expect(dupPng.ok).toBe(false);
    expect(dupPng.code).toBe('duplicate_file');
  });

  it('requires review confirmation before sharing summary and keeps citations in exports without login', () => {
    const summary = buildStructuredDisputeSummary({
      intake: VALID_CANCELLATION_DISPUTE_INTAKE,
      checkedIds: ['chk_tariff_circular', 'chk_itemized_receipt'],
    });
    expect(summary).toContain('No official complaint, cancellation, or refund claim has been submitted');
    expect(summary).toContain('Last Checked:');

    const unreviewed = prepareSummarySharePayload({ summaryText: summary, userReviewed: false });
    expect(unreviewed.ok).toBe(false);
    expect(unreviewed.code).toBe('review_required');

    const withPii = prepareSummarySharePayload({
      summaryText: `${summary}\nContact 9876543210`,
      userReviewed: true,
    });
    expect(withPii.ok).toBe(false);
    expect(withPii.code).toBe('pii_detected');

    const reviewed = prepareSummarySharePayload({ summaryText: summary, userReviewed: true });
    expect(reviewed.ok).toBe(true);

    const md = exportChecklistMarkdown({
      intake: VALID_CANCELLATION_DISPUTE_INTAKE,
      checkedIds: ['chk_tariff_circular'],
    });
    expect(md).toContain('mcdonline.nic.in');

    const json = JSON.parse(exportEvidenceIndexJson({ intake: VALID_CANCELLATION_DISPUTE_INTAKE }));
    expect(json.schemaVersion).toBe(SCHEMA_VERSION);
    expect(json.officialCitations.length).toBeGreaterThan(0);
    expect(json.officialCitations[0].lastCheckedAt).toBeTruthy();
  });

  it('migrates legacy v0 state cleanly and supports rollback snapshot recovery', () => {
    const migrated = migrateCommunityHallDisputeState({
      schemaVersion: 'v0',
      consentGranted: true,
      hallName: 'Legacy Ward 7 Hall',
      checkedIds: ['chk_tariff_circular'],
      observationNotes: 'Legacy booking inquiry',
    });
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.intake.localBodyOrHall).toBe('Legacy Ward 7 Hall');
    expect(migrated.previousVersionSnapshot.schemaVersion).toBe('v0');

    const rollback = rollbackCommunityHallDisputeState(migrated);
    expect(rollback.ok).toBe(true);
    expect(rollback.restoredSchemaVersion).toBe('v0');
    expect(rollback.payload.observationNotes).toBe('Legacy booking inquiry');
    expect(computeRecordFingerprint({ a: 1, b: 2 })).toBe(computeRecordFingerprint({ b: 2, a: 1 }));
  });
});
