import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  computeDebrief,
  createSessionState,
  findScenario,
  isReferenceStale,
  LAB_MODES,
  latestVerified,
  loadScenarios,
  migrateProgressPayload,
  revealHint,
  SCHEMA_VERSION,
  summarizeSourceHealth,
  validateScenario,
} from './civicForensicsLabService.js';

const scenarios = loadScenarios();

describe('published forensic scenarios', () => {
  it('loads the default synthetic cases with unique slugs', () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(2);
    expect(findScenario('ward-drain-desilting-claim', scenarios)).not.toBeNull();
    expect(findScenario('bus-shelter-concession-claim', scenarios)).not.toBeNull();
    expect(new Set(scenarios.map((s) => s.slug)).size).toBe(scenarios.length);
  });

  for (const sc of scenarios) {
    describe(sc.slug, () => {
      it('passes full schema and safety validation', () => {
        expect(validateScenario(sc)).toEqual([]);
      });

      it('includes jurisdiction, effective date, fictional label, and never asks for sensitive credentials', () => {
        expect(sc.jurisdiction).toMatch(/fictional/i);
        expect(sc.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(sc.fictionalNotice).toMatch(/fictional|synthetic/i);
        expect(latestVerified(sc)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(JSON.stringify(sc)).not.toMatch(/enter your aadhaar|enter your otp|bank account number/i);
      });
    });
  }
});

describe('validateScenario', () => {
  const cloneBase = () => structuredClone(findScenario('ward-drain-desilting-claim', scenarios));

  it('rejects null or missing scenarios', () => {
    expect(validateScenario(null)).toEqual(['scenario is missing']);
  });

  it('rejects non-official URLs on verified references and bad dates', () => {
    const sc = cloneBase();
    sc.officialReferences[0].url = 'https://example.com/fake';
    sc.officialReferences[0].checkedOn = 'not-a-date';
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('gov.in or nic.in');
    expect(problems).toContain('checkedOn must be YYYY-MM-DD');
  });

  it('rejects angle brackets, over-claims, and sensitive input requests', () => {
    const sc = cloneBase();
    sc.summary = 'Contains <script>alert(1)</script>';
    sc.debrief.summary = 'This rule is universally accepted across India.';
    sc.stages[0].prompt = 'Please enter your Aadhaar number to check.';
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('needs summary');
    expect(problems).toContain('over-claim');
    expect(problems).toContain('sensitive input request');
  });

  it('detects branching cycles across stages', () => {
    const sc = cloneBase();
    sc.stages[1].options[0].nextStageId = sc.stages[0].id;
    const problems = validateScenario(sc).join(' | ');
    expect(problems).toContain('branching cycle detected');
  });

  it('rejects unsupported schemaVersion', () => {
    const sc = cloneBase();
    sc.schemaVersion = '99.0.0';
    expect(validateScenario(sc).join(' ')).toContain('schemaVersion');
  });
});

describe('deterministic branching, hints, and scoring', () => {
  const sc = findScenario('ward-drain-desilting-claim', scenarios);

  it('branches deterministically to remedial stage when draft v1.0 is chosen in stage 2', () => {
    let session = createSessionState(sc, { mode: LAB_MODES.INVESTIGATION });

    const d1 = applyStageDecision(sc, session, { optionId: 'opt-check-gazette', confidence: 'high' });
    session = advanceStage(d1.nextSession, d1.feedback.nextStageId);
    expect(session.currentStageId).toBe('stage-2-version-compare');

    const d2 = applyStageDecision(sc, session, { optionId: 'opt-draft-v1', confidence: 'high' });
    expect(d2.feedback.nextStageId).toBe('stage-2b-remediation');
    expect(d2.feedback.confidenceBonus).toBe(-5);

    session = advanceStage(d2.nextSession, d2.feedback.nextStageId);
    expect(session.currentStageId).toBe('stage-2b-remediation');

    const d2b = applyStageDecision(sc, session, { optionId: 'opt-rem-adopted', confidence: 'medium' });
    session = advanceStage(d2b.nextSession, d2b.feedback.nextStageId);
    expect(session.currentStageId).toBe('stage-3-cross-check');

    const debrief = computeDebrief(sc, session);
    expect(debrief.tookRemedialBranch).toBe(true);
    expect(debrief.calibrationLabel).toBe('Overconfident on Weak Evidence');
  });

  it('produces identical outcomes for identical decision sequences and rewards well-calibrated choices', () => {
    const runPath = () => {
      let s = createSessionState(sc, { mode: LAB_MODES.INVESTIGATION });
      const choices = [
        { optionId: 'opt-check-gazette', confidence: 'high' },
        { optionId: 'opt-adopted-v21', confidence: 'high' },
        { optionId: 'opt-cross-deferred', confidence: 'high' },
        { optionId: 'opt-verdict-misleading', confidence: 'high' },
      ];
      for (const choice of choices) {
        const res = applyStageDecision(sc, s, choice);
        s = advanceStage(res.nextSession, res.feedback.nextStageId);
      }
      return s;
    };

    const runA = runPath();
    const runB = runPath();
    expect(runA).toEqual(runB);
    expect(runA.completed).toBe(true);

    const debrief = computeDebrief(sc, runA);
    expect(debrief.accuracyPercent).toBe(100);
    expect(debrief.score).toBe(debrief.maxScore);
    expect(debrief.calibrationLabel).toBe('Well-Calibrated');
  });

  it('deducts hint cost only in investigation mode and never charges in practice mode', () => {
    const practice = createSessionState(sc, { mode: LAB_MODES.PRACTICE });
    const inv = createSessionState(sc, { mode: LAB_MODES.INVESTIGATION });
    const invScored = applyStageDecision(sc, inv, { optionId: 'opt-check-gazette', confidence: 'medium' }).nextSession;

    const pHint = revealHint(sc, practice, 'stage-1-triage', 'hint-1a');
    expect(pHint.nextSession.score).toBe(0);
    expect(pHint.nextSession.revealedHints['stage-1-triage']).toEqual(['hint-1a']);

    const iHint = revealHint(sc, invScored, 'stage-1-triage', 'hint-1a');
    expect(iHint.nextSession.score).toBe(invScored.score - 3);
    // Revealing the same hint twice is idempotent
    const iHintAgain = revealHint(sc, iHint.nextSession, 'stage-1-triage', 'hint-1a');
    expect(iHintAgain.alreadyRevealed).toBe(true);
    expect(iHintAgain.nextSession.score).toBe(iHint.nextSession.score);
  });
});

describe('stale and unverified reference detection', () => {
  const sc = findScenario('ward-drain-desilting-claim', scenarios);
  const sc2 = findScenario('bus-shelter-concession-claim', scenarios);

  it('flags references older than 180 days or explicitly marked stale/unverified', () => {
    expect(isReferenceStale({ checkedOn: '2026-12-10', verificationStatus: 'verified' }, '2026-12-17')).toBe(false);
    expect(isReferenceStale({ checkedOn: '2025-01-01', verificationStatus: 'verified' }, '2026-12-17')).toBe(true);

    const h1 = summarizeSourceHealth(sc, '2026-12-17');
    expect(h1.hasFlaggedSources).toBe(true);
    expect(h1.staleCount).toBeGreaterThanOrEqual(1);

    const h2 = summarizeSourceHealth(sc2, '2026-12-17');
    expect(h2.unverifiedCount).toBeGreaterThanOrEqual(1);
  });
});

describe('data-version and schema-version handling', () => {
  const sc = findScenario('ward-drain-desilting-claim', scenarios);

  it('upcasts legacy 0.9.0 snapshots safely', () => {
    const legacy = {
      schemaVersion: '0.9.0',
      stageIndex: 2,
      mode: 'timed',
      inspectedRecords: ['rec-gazette-gz114', 'removed-rec'],
      score: 40,
      confidenceScore: 70,
      completed: false,
    };
    const res = migrateProgressPayload(legacy, sc);
    expect(res.status).toBe('upcasted');
    expect(res.session.schemaVersion).toBe(SCHEMA_VERSION);
    expect(res.session.mode).toBe(LAB_MODES.INVESTIGATION);
    expect(res.session.currentStageId).toBe(sc.stages[2].id);
    expect(res.session.inspectedRecords).toEqual(['rec-gazette-gz114']);
  });

  it('migrates compatible snapshots across dataVersion bumps', () => {
    const prev = {
      ...createSessionState(sc, { mode: LAB_MODES.PRACTICE }),
      dataVersion: '2026.11.0',
    };
    const res = migrateProgressPayload(prev, sc);
    expect(res.status).toBe('migrated_data_version');
    expect(res.session.dataVersion).toBe(sc.dataVersion);
  });

  it('flags incompatible stage or option IDs gracefully instead of crashing', () => {
    const bad = {
      schemaVersion: '1.0.0',
      dataVersion: '2025.01.0',
      currentStageId: 'nonexistent-stage',
      decisions: [],
    };
    const res = migrateProgressPayload(bad, sc);
    expect(res.status).toBe('incompatible_version');
    expect(res.session).toBeNull();
  });
});
