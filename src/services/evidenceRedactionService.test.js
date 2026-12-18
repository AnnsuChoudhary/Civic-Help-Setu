import { describe, it, expect } from 'vitest';
import { EVIDENCE_REDACTION_SCENARIOS } from '../data/evidenceRedactionScenarios';
import {
  advanceStage,
  applyStageDecision,
  buildRedactedPreview,
  computeDebrief,
  createSessionState,
  EDUCATIONAL_DISCLAIMER,
  evaluateExportChecks,
  evaluateRedactions,
  EXPORT_TECHNIQUES,
  GAME_MODES,
  isReferenceStale,
  latestVerified,
  migrateProgressPayload,
  revealHint,
  sanitizeReviewerNote,
  scanRecordForPii,
  SCHEMA_VERSION,
  setExportHygiene,
  setHumanReviewInput,
  setSegmentAction,
  summarizeSourceHealth,
  validateScenario,
} from './evidenceRedactionService';

const wardScenario = EVIDENCE_REDACTION_SCENARIOS[0];
const hospitalScenario = EVIDENCE_REDACTION_SCENARIOS[2];

describe('evidenceRedactionService — PII detection & redaction scoring', () => {
  it('flags exposed direct PII and preserves public-interest accountability cleanly when properly redacted', () => {
    const initial = createSessionState(wardScenario, GAME_MODES.GUIDED);
    const initialScan = scanRecordForPii(wardScenario, initial.segmentActions);
    expect(initialScan.isSafeToExport).toBe(false);
    expect(initialScan.exposedPii.length).toBeGreaterThanOrEqual(3);
    expect(initialScan.preservesPublicInterest).toBe(true);

    let updated = initial;
    wardScenario.document.segments.forEach((seg) => {
      updated = setSegmentAction(updated, seg.id, seg.expectedAction);
    });

    const evalResult = evaluateRedactions(wardScenario, updated.segmentActions);
    expect(evalResult.scan.isSafeToExport).toBe(true);
    expect(evalResult.scan.preservesPublicInterest).toBe(true);
    expect(evalResult.accuracyPercent).toBe(100);
    expect(evalResult.earnedPoints).toBe(evalResult.maxPoints);
  });

  it('detects quasi-identifier linkage risk when two related indirect clues remain unmasked', () => {
    let session = createSessionState(hospitalScenario);
    // Redact direct PII so only quasi-identifiers remain visible
    hospitalScenario.document.segments.forEach((seg) => {
      if (seg.category === 'direct_pii') {
        session = setSegmentAction(session, seg.id, 'redact');
      }
    });

    const scanLinked = scanRecordForPii(hospitalScenario, session.segmentActions);
    expect(scanLinked.exposedPii).toHaveLength(0);
    expect(scanLinked.quasiLinkageRisks.length).toBeGreaterThanOrEqual(1);
    expect(scanLinked.quasiLinkageRisks[0].severity).toBe('medium');
    expect(scanLinked.isSafeToExport).toBe(false);

    // Mask both quasi-identifiers to clear linkage risk
    hospitalScenario.document.segments.forEach((seg) => {
      if (seg.category === 'quasi_identifier') {
        session = setSegmentAction(session, seg.id, 'mask');
      }
    });
    const scanCleared = scanRecordForPii(hospitalScenario, session.segmentActions);
    expect(scanCleared.quasiLinkageRisks).toHaveLength(0);
    expect(scanCleared.isSafeToExport).toBe(true);
  });

  it('warns when public-interest dates or official decisions are over-redacted', () => {
    let session = createSessionState(wardScenario);
    session = setSegmentAction(session, 'seg-work-order-date', 'redact');
    const scan = scanRecordForPii(wardScenario, session.segmentActions);
    expect(scan.preservesPublicInterest).toBe(false);
    expect(scan.overRedactedPublic).toHaveLength(1);
    expect(scan.overRedactedPublic[0].segmentId).toBe('seg-work-order-date');
  });

  it('builds deterministic redacted preview output', () => {
    let session = createSessionState(wardScenario);
    session = setSegmentAction(session, 'seg-complainant-contact', 'redact');
    session = setSegmentAction(session, 'seg-witness-quasi', 'mask');

    const preview = buildRedactedPreview(wardScenario, session.segmentActions);
    const contactRow = preview.find((r) => r.id === 'seg-complainant-contact');
    const witnessRow = preview.find((r) => r.id === 'seg-witness-quasi');
    expect(contactRow.displayText).toContain('[REDACTED:');
    expect(witnessRow.displayText).toContain('Ward 14');
  });
});

describe('evidenceRedactionService — irreversible export checks & human review', () => {
  it('blocks release when reversible black highlights or unstripped metadata are used', () => {
    let session = createSessionState(wardScenario);
    wardScenario.document.segments.forEach((seg) => {
      session = setSegmentAction(session, seg.id, seg.expectedAction);
    });

    const unsafeEval = evaluateExportChecks(wardScenario, session);
    expect(unsafeEval.readyForRelease).toBe(false);
    expect(unsafeEval.checks.find((c) => c.id === 'irreversible_export_method').passed).toBe(false);
    expect(unsafeEval.checks.find((c) => c.id === 'metadata_scrubbed').passed).toBe(false);

    session = setExportHygiene(session, {
      exportTechniqueId: EXPORT_TECHNIQUES[1].id,
      metadataScrubbed: true,
    });
    const reviewRes = setHumanReviewInput(session, {
      decisionId: 'approve_public_release',
      note: 'Verified all dates and contractor fine intact.',
    });
    expect(reviewRes.noteCheck.blocked).toBe(false);

    const cleanEval = evaluateExportChecks(wardScenario, reviewRes.session);
    expect(cleanEval.readyForRelease).toBe(true);
    expect(cleanEval.passedCount).toBe(cleanEval.totalChecks);
    expect(cleanEval.humanDecisionAligned).toBe(true);
  });

  it('rejects sensitive Aadhaar/PAN/OTP input inside optional reviewer notes', () => {
    const res1 = sanitizeReviewerNote('Check Aadhaar 1234 5678 9012');
    expect(res1.blocked).toBe(true);
    const res2 = sanitizeReviewerNote('OTP=991122');
    expect(res2.blocked).toBe(true);
    const res3 = sanitizeReviewerNote('Verified synthetic order date 2026-08-12');
    expect(res3.blocked).toBe(false);
  });
});

describe('evidenceRedactionService — branching, hints, validation & versioning', () => {
  it('executes deterministic branching and remedial recovery path', () => {
    let session = createSessionState(wardScenario, GAME_MODES.GUIDED);
    session = revealHint(session, 'stage-triage');
    expect(session.hintsRevealed['stage-triage']).toBe(1);

    // Choose over-redaction pitfall -> enters remedial branch
    session = applyStageDecision(wardScenario, session, 'stage-triage', 'opt-blanket-redact');
    session = advanceStage(wardScenario, session, 'stage-triage');
    expect(session.currentStageId).toBe('stage-overredaction-branch');

    // Recover in remedial branch -> moves to export hygiene stage
    session = applyStageDecision(
      wardScenario,
      session,
      'stage-overredaction-branch',
      'opt-restore-decisions'
    );
    session = advanceStage(wardScenario, session, 'stage-overredaction-branch');
    expect(session.currentStageId).toBe('stage-export-hygiene');

    // Finish final stage -> completed
    session = applyStageDecision(
      wardScenario,
      session,
      'stage-export-hygiene',
      'opt-flatten-strip-review'
    );
    session = advanceStage(wardScenario, session, 'stage-export-hygiene');
    expect(session.completed).toBe(true);

    const debrief = computeDebrief(wardScenario, session);
    expect(debrief.tookRemedialBranch).toBe(true);
    expect(debrief.educationalDisclaimer).toBe(EDUCATIONAL_DISCLAIMER);
  });

  it('catches invalid scenarios, branching cycles, and unsafe reference URLs', () => {
    const broken = structuredClone(wardScenario);
    broken.slug = 'Bad Slug!';
    broken.stages[0].options[0].nextStageId = 'stage-triage';
    broken.officialReferences[0].url = 'http://insecure.example.com';

    const problems = validateScenario(broken);
    expect(problems.some((p) => p.includes('slug'))).toBe(true);
    expect(problems.some((p) => p.includes('branching cycle'))).toBe(true);
    expect(problems.some((p) => p.includes('official https URL'))).toBe(true);
  });

  it('migrates 0.9.0 payloads to 1.0.0 and flags dataVersion updates deterministically', () => {
    const legacy = {
      schemaVersion: '0.9.0',
      dataVersion: '2025.01.0',
      redactions: {
        'seg-complainant-contact': 'redact',
        'seg-invalid-id': 'redact',
      },
      stageChoices: [{ stageId: 'stage-triage', optionId: 'opt-sever-pii-only' }],
      metadataScrubbed: true,
    };

    const migrated = migrateProgressPayload(legacy, wardScenario);
    expect(migrated.status).toBe('migrated');
    expect(migrated.dataVersionChanged).toBe(true);
    expect(migrated.session.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.session.segmentActions['seg-complainant-contact']).toBe('redact');
    expect(migrated.session.decisions).toHaveLength(1);
    expect(migrated.session.decisions[0].points).toBe(25);

    expect(migrateProgressPayload(null, wardScenario).status).toBe('corrupted');
    expect(
      migrateProgressPayload({ schemaVersion: '9.9.9' }, wardScenario).status
    ).toBe('incompatible_version');
  });

  it('evaluates source staleness and unverified references accurately', () => {
    const health = summarizeSourceHealth(wardScenario, '2026-12-18');
    expect(health.verifiedCount).toBe(1);
    expect(health.staleCount).toBe(1);
    expect(health.hasFlaggedSources).toBe(true);
    expect(isReferenceStale(wardScenario.officialReferences[1], '2026-12-18')).toBe(true);
    expect(latestVerified(wardScenario)).toBe('2026-11-20');
  });
});
