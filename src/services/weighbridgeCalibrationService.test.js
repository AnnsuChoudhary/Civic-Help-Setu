import { describe, it, expect } from 'vitest';
import {
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  FEATURE_SPEC,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  analyzeWeighmentSlip,
  buildStructuredComplaintSummary,
  createSourceGovernanceEngine,
  detectAccusatoryTerms,
  evaluateSourceGovernance,
  exportChecklistMarkdown,
  exportEvidenceIndexJson,
  hasForbiddenWeighbridgePII,
  migrateWeighbridgeState,
  neutralizeObservationText,
  prepareSummarySharePayload,
  projectPublicSources,
  rollbackWeighbridgeState,
  searchAndFilterCalibrationGuide,
  validateAndPrepareEvidenceFile,
  validateSlipIntake,
  validateSourceRecordPayload,
} from './weighbridgeCalibrationService.js';
import {
  ACTIVE_SCRIPT_PDF_BYTES,
  CONFLICTING_AND_INCOMPLETE_SOURCE_FIXTURE,
  DISGUISED_EXECUTABLE_BYTES,
  ENCRYPTED_PDF_BYTES,
  INCOMPLETE_SLIP_INTAKE,
  PNG_WITH_TEXT_CHUNK_BYTES,
  STALE_SOURCE_FIXTURE,
  VALID_WEIGHBRIDGE_INTAKE,
} from '../data/__fixtures__/weighbridgeCalibrationFixtures.js';

describe('weighbridgeCalibrationService (#4349)', () => {
  it('defines target audiences, user stories, permissions, journey states, non-goals, and 5-tier authorities', () => {
    expect(FEATURE_SPEC.targetAudiences.length).toBeGreaterThanOrEqual(4);
    expect(FEATURE_SPEC.userStories.length).toBeGreaterThanOrEqual(4);
    expect(FEATURE_SPEC.explicitNonGoals.length).toBeGreaterThanOrEqual(4);
    expect(FEATURE_SPEC.permissions.guest).toContain('export_checklist_and_index');

    const levels = new Set(RESPONSIBLE_AUTHORITIES.map((a) => a.level));
    expect([...levels].sort()).toEqual(['central', 'district', 'institutional', 'municipal', 'state']);
  });

  it('validates slip input, date bounds, weight math, PII, and accusatory language', () => {
    expect(validateSlipIntake(VALID_WEIGHBRIDGE_INTAKE, DEFAULT_REFERENCE_DATE).ok).toBe(true);

    const invalid = validateSlipIntake(INCOMPLETE_SLIP_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(invalid.ok).toBe(false);
    expect(invalid.fieldErrors.districtOrMarket).toBeTruthy();
    expect(invalid.fieldErrors.weighmentDate).toContain('future');
    expect(invalid.fieldErrors.tareWeightKg).toContain('exceed gross weight');

    expect(hasForbiddenWeighbridgePII('Aadhaar 1234 5678 9012 phone 9876543210')).toBe(true);
    expect(detectAccusatoryTerms('This weighbridge is a fraud and rigged')).toEqual(['fraud', 'rigged']);
    expect(neutralizeObservationText('Potential fraud and tampered seal')).not.toMatch(/fraud|tampered/i);

    const analysis = analyzeWeighmentSlip(VALID_WEIGHBRIDGE_INTAKE, DEFAULT_REFERENCE_DATE);
    expect(analysis.ok).toBe(true);
    expect(analysis.expectedNetKg).toBe(9620);
    expect(analysis.secondaryDifferenceKg).toBe(210);
    expect(analysis.findings.some((f) => f.id === 'finding-certificate-past-due')).toBe(true);
    expect(analysis.findings.some((f) => f.id === 'finding-secondary-comparison')).toBe(true);
    expect(analysis.matchedAuthorities.length).toBeGreaterThanOrEqual(3);
  });

  it('validates source payloads, detects stale/conflict/missing fields, and projects public views safely', () => {
    const bad = validateSourceRecordPayload({
      sourceName: 'No',
      authority: '',
      authorityLevel: 'unknown',
      jurisdiction: 'Maharashtra',
      url: 'javascript:alert(1)',
      issueDate: '2026-12-20',
      lastCheckedAt: '2026-11-01T10:00:00Z',
      reviewIntervalDays: 5,
    });
    expect(bad.ok).toBe(false);
    expect(bad.fieldErrors.url).toBeTruthy();
    expect(bad.fieldErrors.lastCheckedAt).toBeTruthy();
    expect(bad.fieldErrors.authorityLevel).toBeTruthy();

    const staleEval = evaluateSourceGovernance(STALE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.needsCautionWarning).toBe(true);

    const conflictEval = evaluateSourceGovernance(CONFLICTING_AND_INCOMPLETE_SOURCE_FIXTURE, DEFAULT_REFERENCE_DATE);
    expect(conflictEval.isAwaitingVerification).toBe(true);
    expect(conflictEval.hasConflicts).toBe(true);
    expect(conflictEval.hasMissingFields).toBe(true);
    expect(conflictEval.cautionReasons.length).toBeGreaterThanOrEqual(3);

    const projected = projectPublicSources(
      [...OFFICIAL_SOURCES, { ...STALE_SOURCE_FIXTURE, reviewStatus: SOURCE_REVIEW_STATES.REJECTED }],
      [
        {
          id: 'sub-1',
          sourceId: 'src-mh-aaple-sarkar-metrology',
          jurisdiction: 'Maharashtra',
          issueType: 'stale_or_broken_link',
          reportedIssue: 'Check link',
          reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
        },
      ],
      DEFAULT_REFERENCE_DATE
    );
    expect(projected.sources.some((s) => s.id === STALE_SOURCE_FIXTURE.id)).toBe(false);
    expect(projected.unverifiedSubmissions[0].bindingNature).toBe(BINDING_NATURE.UNVERIFIED_SUBMISSION);
  });

  it('supports multi-filter combinations, date ranges, sorting, and transparent match ordering', () => {
    const res = searchAndFilterCalibrationGuide(
      OFFICIAL_SOURCES,
      {
        jurisdiction: 'Maharashtra',
        bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
        dateFrom: '2026-12-01',
        sortBy: 'newest_checked',
      },
      DEFAULT_REFERENCE_DATE
    );
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    expect(res.activeFilterCount).toBe(4);
    expect(res.orderingExplanation).toContain('Last-Checked');
    expect(res.results[0].matchReasons.length).toBeGreaterThan(0);

    const staleOnly = searchAndFilterCalibrationGuide(
      [...OFFICIAL_SOURCES, STALE_SOURCE_FIXTURE],
      { reviewStatus: 'stale_only', sortBy: 'staleness_risk' },
      DEFAULT_REFERENCE_DATE
    );
    expect(staleOnly.results.every((s) => s.isStale)).toBe(true);
  });

  it('enforces source review transitions, RBAC, duplicate prevention, appeals, and hash-chained audit logs', () => {
    const engine = createSourceGovernanceEngine({
      initialSources: [...OFFICIAL_SOURCES, CONFLICTING_AND_INCOMPLETE_SOURCE_FIXTURE],
      now: () => '2026-12-23T12:00:00.000Z',
    });

    // Public flag + duplicate prevention
    const f1 = engine.submitFlag({
      sourceId: 'src-mh-aaple-sarkar-metrology',
      jurisdiction: 'Maharashtra',
      issueType: 'missing_local_authority',
      reportedIssue: 'Pune district assistant controller link updated on state portal.',
      suggestedUrl: 'https://grievances.maharashtra.gov.in',
    });
    expect(f1.ok).toBe(true);

    const dup = engine.submitFlag({
      sourceId: 'src-mh-aaple-sarkar-metrology',
      jurisdiction: 'Maharashtra',
      issueType: 'missing_local_authority',
      reportedIssue: 'Pune district assistant controller link updated on state portal.',
      suggestedUrl: 'https://grievances.maharashtra.gov.in',
    });
    expect(dup.ok).toBe(false);
    expect(dup.code).toBe('duplicate_submission');

    // Citizen denied moderation & audit
    expect(() => engine.getReviewQueue({ id: 'cit-1', role: 'citizen' })).toThrow(/Not allowed/);
    expect(() => engine.getAuditLog({ id: 'cit-1', role: 'citizen' })).toThrow(/Not allowed/);

    // Admin moderates through rejection -> appeal -> approval -> retirement
    const admin = { id: 'adm-1', role: 'admin' };
    const rej = engine.reviewItem({
      id: f1.submission.id,
      decision: SOURCE_REVIEW_STATES.REJECTED,
      reason: 'Missing state circular number',
      actor: admin,
    });
    expect(rej.ok).toBe(true);
    expect(rej.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.REJECTED);

    const appeal = engine.appealItem({
      id: f1.submission.id,
      rationale: 'Attached official circular LM-2026-04 from Maharashtra Legal Metrology portal.',
      actorId: 'cit-1',
    });
    expect(appeal.ok).toBe(true);
    expect(appeal.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const retired = engine.reviewItem({
      id: CONFLICTING_AND_INCOMPLETE_SOURCE_FIXTURE.id,
      decision: SOURCE_REVIEW_STATES.RETIRED,
      reason: 'Superseded by finalized GATC notification',
      actor: admin,
    });
    expect(retired.ok).toBe(true);

    const audit = engine.getAuditLog(admin);
    expect(audit.length).toBe(4);
    expect(audit[1].prevHash).toBe(audit[0].entryHash);
    expect(audit[2].prevHash).toBe(audit[1].entryHash);

    // Duplicate source ingestion blocked
    const dupSource = engine.ingestSource(OFFICIAL_SOURCES[0], admin);
    expect(dupSource.ok).toBe(false);
    expect(dupSource.code).toBe('duplicate_ingestion');
  });

  it('requires pre-upload disclosure, rejects dangerous files, strips PNG metadata, and blocks duplicates', async () => {
    const noDisclosure = await validateAndPrepareEvidenceFile({
      file: { name: 'slip.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: false,
    });
    expect(noDisclosure.ok).toBe(false);
    expect(noDisclosure.error.code).toBe('disclosure_required');

    const exeReject = await validateAndPrepareEvidenceFile({
      file: { name: 'slip.png', type: 'image/png', bytes: DISGUISED_EXECUTABLE_BYTES },
      disclosureConfirmed: true,
    });
    expect(exeReject.ok).toBe(false);

    const encReject = await validateAndPrepareEvidenceFile({
      file: { name: 'locked.pdf', type: 'application/pdf', bytes: ENCRYPTED_PDF_BYTES },
      disclosureConfirmed: true,
    });
    expect(encReject.ok).toBe(false);
    expect(encReject.error.code).toBe('pdf_encrypted');

    const jsReject = await validateAndPrepareEvidenceFile({
      file: { name: 'script.pdf', type: 'application/pdf', bytes: ACTIVE_SCRIPT_PDF_BYTES },
      disclosureConfirmed: true,
    });
    expect(jsReject.ok).toBe(false);
    expect(jsReject.error.code).toBe('pdf_active_content');

    const cleanPng = await validateAndPrepareEvidenceFile({
      file: { name: 'weigh_slip.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
    });
    expect(cleanPng.ok).toBe(true);
    expect(cleanPng.summary.removed).toContain('text');

    const dupHash = await validateAndPrepareEvidenceFile({
      file: { name: 'copy.png', type: 'image/png', bytes: PNG_WITH_TEXT_CHUNK_BYTES },
      disclosureConfirmed: true,
      existingHashes: [cleanPng.summary.sha256],
    });
    expect(dupHash.ok).toBe(false);
    expect(dupHash.error.code).toBe('duplicate');
  });

  it('requires user review before sharing summary and preserves citations in exports', () => {
    const built = buildStructuredComplaintSummary({
      intake: VALID_WEIGHBRIDGE_INTAKE,
      checkedIds: ['chk-slip-fields', 'chk-certificate-dates'],
      attachmentSummaries: [],
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(built.ok).toBe(true);
    expect(built.summaryText).toContain('https://consumeraffairs.gov.in');

    const blocked = prepareSummarySharePayload({
      summaryText: built.summaryText,
      userReviewed: false,
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.code).toBe('review_required');

    const allowed = prepareSummarySharePayload({
      summaryText: built.summaryText,
      userReviewed: true,
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(allowed.ok).toBe(true);

    const md = exportChecklistMarkdown({
      intake: VALID_WEIGHBRIDGE_INTAKE,
      checkedIds: ['chk-slip-fields'],
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(md).toContain('https://consumeraffairs.gov.in');
    expect(md).toContain('Issue Date:');
    expect(md).toContain('Last Checked:');
    expect(md).toContain('No Official Filing Occurred Here');

    const jsonStr = exportEvidenceIndexJson({
      intake: VALID_WEIGHBRIDGE_INTAKE,
      checkedIds: ['chk-slip-fields'],
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    const parsed = JSON.parse(jsonStr);
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION);
    expect(parsed.officialCitations.length).toBeGreaterThanOrEqual(5);
  });

  it('migrates legacy v0 drafts and supports rollback snapshot recovery', () => {
    const migrated = migrateWeighbridgeState({
      instrumentSetting: 'market_retail_scale',
      facilityLocation: 'Old Market Booth 4',
      observationDate: '2026-12-10',
      observationDetails: 'Digital screen faced away from customer pan.',
    });
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.intake.settingType).toBe('market_retail_scale');
    expect(migrated.intake.districtOrMarket).toBe('Old Market Booth 4');
    expect(migrated.previousVersionSnapshot.schemaVersion).toBe('v0');

    const rb = rollbackWeighbridgeState(migrated);
    expect(rb.ok).toBe(true);
    expect(rb.restoredSchemaVersion).toBe('v0');
    expect(rb.payload.districtOrMarket).toBe('Old Market Booth 4');
  });
});
