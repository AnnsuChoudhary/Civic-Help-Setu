import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  OFFICIAL_SOURCES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  analyzeBusPassCase,
  buildStructuredDisputeSummary,
  computeRecordFingerprint,
  computeStableId,
  createSourceGovernanceEngine,
  detectAccusatoryTerms,
  detectBusPassPII,
  evaluateSourceGovernance,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  hasForbiddenBusPassPII,
  isValidIsoDate,
  migrateBusPassNavigatorState,
  neutralizeObservationText,
  prepareSummarySharePayload,
  projectPublicSources,
  rollbackBusPassNavigatorState,
  searchAndFilterNavigatorSources,
  validateAndPrepareEvidenceFile,
  validateCaseIntake,
  validateSourceRecordPayload,
} from './busPassNavigatorService.js';
import { PermissionDeniedError, setCurrentActor } from './accessControl.js';
import {
  ACCUSATORY_INTAKE,
  ACTIVE_JS_PDF_BYTES,
  CONFLICTING_SOURCES_FIXTURE,
  DISGUISED_EXECUTABLE_BYTES,
  ENCRYPTED_PDF_BYTES,
  INCOMPLETE_SOURCE_FIXTURE,
  LEGACY_V0_STORAGE_PAYLOAD,
  PII_INTAKE,
  PNG_WITH_TEXT_CHUNK_BYTES,
  STALE_SOURCE_FIXTURE,
  VALID_DISABILITY_DISPUTE_INTAKE,
  VALID_STUDENT_REJECTION_INTAKE,
} from '../data/__fixtures__/busPassNavigatorFixtures.js';

describe('busPassNavigatorService unit tests (#4348)', () => {
  beforeEach(() => setCurrentActor(null));
  afterEach(() => setCurrentActor(null));

  it('rejects PII patterns, validates date ranges, and blocks invalid numeric bounds', () => {
    expect(hasForbiddenBusPassPII(PII_INTAKE)).toBe(true);
    const hits = detectBusPassPII(PII_INTAKE);
    expect(hits).toContain('12-digit Aadhaar number');
    expect(hits).toContain('email address');
    expect(hits).toContain('phone number');

    const bad = validateCaseIntake(PII_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(bad.ok).toBe(false);

    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-12-20')).toBe(true);

    const invertedDates = validateCaseIntake(
      {
        ...VALID_STUDENT_REJECTION_INTAKE,
        applicationDate: '2026-12-15',
        passExpiryDate: '2026-12-01',
        disputeDate: '2026-12-05',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(invertedDates.ok).toBe(false);
    expect(invertedDates.fieldErrors.passExpiryDate).toBeTruthy();
    expect(invertedDates.fieldErrors.disputeDate).toBeTruthy();

    const badBounds = validateCaseIntake(
      {
        ...VALID_DISABILITY_DISPUTE_INTAKE,
        ageYears: '150',
        disabilityPercent: '120',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(badBounds.ok).toBe(false);
    expect(badBounds.fieldErrors.ageYears).toBeTruthy();
    expect(badBounds.fieldErrors.disabilityPercent).toBeTruthy();
  });

  it('analyzes student rejection and disability dispute across all 5 authority levels with Railway boundary caution', () => {
    const studentRes = analyzeBusPassCase(VALID_STUDENT_REJECTION_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(studentRes.ok).toBe(true);
    expect(studentRes.indicativeOnly).toBe(true);
    expect(studentRes.daysUntilExpiry).toBe(8);
    expect(studentRes.computedRenewalWindow).toBe('due_soon');
    const levels = new Set(studentRes.matchedAuthorities.map((a) => a.authorityLevel));
    expect(levels.has('institutional')).toBe(true);
    expect(levels.has('state')).toBe(true);
    expect(levels.has('district')).toBe(true);
    expect(levels.has('central')).toBe(true);

    const railRes = analyzeBusPassCase(
      {
        ...VALID_STUDENT_REJECTION_INTAKE,
        rejectionReasonCode: 'railway_vs_bus_confusion',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(railRes.ok).toBe(true);
    expect(railRes.cautions.join(' ')).toContain('Indian Railways');

    const accusatoryRes = analyzeBusPassCase(ACCUSATORY_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(accusatoryRes.ok).toBe(true);
    expect(detectAccusatoryTerms(ACCUSATORY_INTAKE.observationNotes).length).toBeGreaterThan(0);
    expect(accusatoryRes.sanitizedObservation).not.toMatch(/\bfraud\b/i);
    expect(neutralizeObservationText('Conducted scam and stole fare')).not.toMatch(/\bscam\b/i);
  });

  it('validates source records and flags stale, conflicting, incomplete, and awaiting-verification records', () => {
    const badSrc = validateSourceRecordPayload({
      sourceName: 'abc',
      authority: '',
      jurisdiction: '',
      url: 'http://insecure.example.com',
      authorityLevel: 'unknown',
      issueDate: '2026-12-25',
      lastCheckedAt: '2026-12-20T00:00:00.000Z',
      reviewIntervalDays: 5,
    });
    expect(badSrc.ok).toBe(false);
    expect(badSrc.fieldErrors.url).toBeTruthy();
    expect(badSrc.fieldErrors.authorityLevel).toBeTruthy();
    expect(badSrc.fieldErrors.reviewIntervalDays).toBeTruthy();

    const staleEval = evaluateSourceGovernance(STALE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.requiresCautionBanner).toBe(true);

    const conflictEval = evaluateSourceGovernance(CONFLICTING_SOURCES_FIXTURE[0], DEFAULT_REFERENCE_DATE);
    expect(conflictEval.hasConflict).toBe(true);

    const incompleteEval = evaluateSourceGovernance(INCOMPLETE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(incompleteEval.hasMissingFields).toBe(true);
    expect(incompleteEval.isAwaitingVerification).toBe(true);
  });

  it('supports combined filters, transparent match reasoning, sorting, and projection separation', () => {
    const filtered = searchAndFilterNavigatorSources(
      OFFICIAL_SOURCES,
      {
        query: 'UDID',
        authorityLevel: 'central',
        bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
        sortBy: 'authority_tier',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(filtered.results.length).toBeGreaterThanOrEqual(1);
    expect(filtered.orderingExplanation).toContain('Authority Tier');
    expect(filtered.results[0].matchReasons.length).toBeGreaterThan(0);

    const projected = projectPublicSources(
      OFFICIAL_SOURCES,
      [{ id: 's1', reportedIssue: 'My phone 9876543210 stale link', reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION }],
      DEFAULT_REFERENCE_DATE
    );
    expect(projected.unverifiedSubmissions[0].bindingNature).toBe(BINDING_NATURE.UNVERIFIED_SUBMISSION);
    expect(projected.unverifiedSubmissions[0].reportedIssue).not.toContain('9876543210');
  });

  it('gates evidence upload on disclosure, strips PNG metadata, rejects bad/duplicate files, and enforces summary review gate', async () => {
    const blocked = await validateAndPrepareEvidenceFile({
      file: { name: 'slip.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: false,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.error.code).toBe('disclosure_required');

    const badExe = await validateAndPrepareEvidenceFile({
      file: { name: 'bad.png', type: 'image/png', bytes: DISGUISED_EXECUTABLE_BYTES },
      disclosureConfirmed: true,
    });
    expect(badExe.ok).toBe(false);

    const encryptedPdf = await validateAndPrepareEvidenceFile({
      file: { name: 'enc.pdf', type: 'application/pdf', bytes: ENCRYPTED_PDF_BYTES },
      disclosureConfirmed: true,
    });
    expect(encryptedPdf.ok).toBe(false);
    expect(encryptedPdf.error.code).toBe('pdf_encrypted');

    const activePdf = await validateAndPrepareEvidenceFile({
      file: { name: 'js.pdf', type: 'application/pdf', bytes: ACTIVE_JS_PDF_BYTES },
      disclosureConfirmed: true,
    });
    expect(activePdf.ok).toBe(false);
    expect(activePdf.error.code).toBe('pdf_active_content');

    const okPng = await validateAndPrepareEvidenceFile({
      file: { name: 'receipt.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
    });
    expect(okPng.ok).toBe(true);
    expect(okPng.summary.removed).toContain('text');

    const dupPng = await validateAndPrepareEvidenceFile({
      file: { name: 'receipt2.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
      existingHashes: [okPng.summary.sha256],
    });
    expect(dupPng.ok).toBe(false);
    expect(dupPng.error.code).toBe('duplicate');

    const summary = buildStructuredDisputeSummary({
      intake: VALID_STUDENT_REJECTION_INTAKE,
      attachmentSummaries: [okPng.summary],
    });
    expect(summary).toContain('No Official Submission Inside This App');
    expect(summary).toContain('https://');

    const blockedCopy = prepareSummarySharePayload({ summaryText: summary, userReviewed: false });
    expect(blockedCopy.ok).toBe(false);
    expect(blockedCopy.code).toBe('review_required');

    const okCopy = prepareSummarySharePayload({ summaryText: summary, userReviewed: true });
    expect(okCopy.ok).toBe(true);

    const md = exportChecklistMarkdown({ intake: VALID_STUDENT_REJECTION_INTAKE });
    expect(md).toContain('Last Checked:');
    const json = JSON.parse(exportEvidenceIndexJson({ intake: VALID_STUDENT_REJECTION_INTAKE, attachmentSummaries: [okPng.summary] }));
    expect(json.schemaVersion).toBe(SCHEMA_VERSION);
    expect(json.officialCitations.length).toBeGreaterThan(0);
  });

  it('enforces RBAC, duplicate prevention, appeals, retirement guard, and hash-chained audit trail', () => {
    const engine = createSourceGovernanceEngine({ now: () => '2026-12-23T12:00:00.000Z' });
    expect(computeStableId('bpn', { a: 1 })).toBe(computeStableId('bpn', { a: 1 }));
    expect(computeRecordFingerprint({ a: 1, b: 2 })).toBe(computeRecordFingerprint({ b: 2, a: 1 }));

    const flag1 = engine.submitFlag({
      sourceId: 'src-delhi-dtc-pass-rules',
      jurisdiction: 'Delhi',
      reportedIssue: 'DTC portal renewal notice date updated in December circular.',
      suggestedUrl: 'https://dtcpass.delhi.gov.in/',
    });
    expect(flag1.ok).toBe(true);

    const flagDup = engine.submitFlag({
      sourceId: 'src-delhi-dtc-pass-rules',
      jurisdiction: 'Delhi',
      reportedIssue: 'DTC portal renewal notice date updated in December circular.',
      suggestedUrl: 'https://dtcpass.delhi.gov.in/',
    });
    expect(flagDup.ok).toBe(false);
    expect(flagDup.code).toBe('duplicate_submission');

    const citizen = { id: 'u-1', role: 'citizen' };
    const admin = { id: 'a-1', role: 'admin' };

    expect(() => engine.getReviewQueue(citizen)).toThrow(PermissionDeniedError);
    expect(() => engine.getAuditLog(citizen)).toThrow(PermissionDeniedError);
    expect(() =>
      engine.reviewItem({ id: flag1.submission.id, decision: 'approved', reason: 'Verified', actor: citizen })
    ).toThrow(PermissionDeniedError);

    const rejectRes = engine.reviewItem({
      id: flag1.submission.id,
      decision: SOURCE_REVIEW_STATES.REJECTED,
      reason: 'Insufficient official circular date citation',
      actor: admin,
    });
    expect(rejectRes.ok).toBe(true);

    const appealRes = engine.appealItem({
      id: flag1.submission.id,
      rationale: 'Added dated DTC circular PDF reference from official website',
      actorId: 'u-1',
    });
    expect(appealRes.ok).toBe(true);
    expect(appealRes.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const retireRes = engine.reviewItem({
      id: 'src-institutional-depot-pending',
      decision: SOURCE_REVIEW_STATES.RETIRED,
      reason: 'Superseded by state SRTC portal circular',
      actor: admin,
    });
    expect(retireRes.ok).toBe(true);

    const reopenRetired = engine.reviewItem({
      id: 'src-institutional-depot-pending',
      decision: SOURCE_REVIEW_STATES.APPROVED,
      reason: 'Attempting invalid reopen of retired source',
      actor: admin,
    });
    expect(reopenRetired.ok).toBe(false);
    expect(reopenRetired.code).toBe('retired_record');

    const audit = engine.getAuditLog(admin);
    expect(audit.length).toBeGreaterThanOrEqual(4);
    expect(audit[1].prevHash).toBe(audit[0].entryHash);
  });

  it('migrates legacy v0 state cleanly and supports rollback', () => {
    const migrated = migrateBusPassNavigatorState(LEGACY_V0_STORAGE_PAYLOAD);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.intake.operatorId).toBe('delhi_dtc');
    expect(migrated.previousVersionSnapshot).toBeTruthy();

    const rolled = rollbackBusPassNavigatorState(migrated);
    expect(rolled.ok).toBe(true);
    expect(rolled.restoredSchemaVersion).toBe('v0');
    expect(rolled.payload.operatorId).toBe('delhi_dtc');
  });
});
