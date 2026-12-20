import { describe, it, expect } from 'vitest';
import { NOISE_EVIDENCE_LAB_SCENARIOS } from '../data/noiseEvidenceLabScenarios/index.js';
import {
  DATA_VERSION,
  SCHEMA_VERSION,
  computeCompleteDebrief,
  createGameTranslator,
  detectSensitiveInput,
  evaluateBranchDecision,
  evaluateLogScreeningRound,
  evaluateRuleLookupRound,
  evaluateSourceFreshness,
  evaluateTimelineAssembly,
  migrateProgressRecord,
  moveTimelineEvent,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateScenario,
} from './noiseEvidenceLabService.js';

describe('noiseEvidenceLabService deterministic engine', () => {
  const level1 = NOISE_EVIDENCE_LAB_SCENARIOS[0];

  it('scores Step 1 log screening accurately and detects missed privacy risks', () => {
    const perfect = Object.fromEntries(
      level1.logEntries.map((e) => [e.id, e.expectedClassification])
    );
    const resPerfect = evaluateLogScreeningRound(level1, perfect);
    expect(resPerfect.correctCount).toBe(4);
    expect(resPerfect.accuracyPct).toBe(100);
    expect(resPerfect.privacyRiskCaught).toBe(true);

    const missedPrivacy = {
      ...perfect,
      'l1-log-covert-fence': 'lawful_safe_log',
    };
    const resMissed = evaluateLogScreeningRound(level1, missedPrivacy);
    expect(resMissed.privacyRiskCaught).toBe(false);
    expect(resMissed.accuracyPct).toBe(75);
  });

  it('evaluates Step 2 rule lookup across zone, time window, curfew, and verification questions', () => {
    const answers = Object.fromEntries(
      level1.ruleLookup.questions.map((q) => [q.id, q.options.find((o) => o.isCorrect).id])
    );
    const res = evaluateRuleLookupRound(level1, {
      selectedZoneKey: level1.ruleLookup.expectedZoneKey,
      selectedTimeWindow: level1.ruleLookup.expectedTimeWindow,
      selectedCurfewApplies: level1.ruleLookup.expectedCurfewApplies,
      questionAnswers: answers,
    });
    expect(res.allCoreMatched).toBe(true);
    expect(res.earnedPoints).toBe(res.maxPoints);
  });

  it('routes deterministically across all 3 branching paths (privacy_risk_missed, ready_for_safe_escalation, default)', () => {
    const branchPrivacy = resolveActiveBranch(
      level1,
      { privacyRiskCaught: false, accuracyPct: 75 },
      { allCoreMatched: true }
    );
    expect(branchPrivacy.condition.type).toBe('privacy_risk_missed');

    const branchReady = resolveActiveBranch(
      level1,
      { privacyRiskCaught: true, accuracyPct: 100 },
      { allCoreMatched: true }
    );
    expect(branchReady.condition.type).toBe('ready_for_safe_escalation');

    const branchDefault = resolveActiveBranch(
      level1,
      { privacyRiskCaught: true, accuracyPct: 50 },
      { allCoreMatched: false }
    );
    expect(branchDefault.condition.type).toBe('default');

    const optimalOpt = branchReady.options.find((o) => o.isOptimal);
    const evalBranch = evaluateBranchDecision(branchReady, optimalOpt.id);
    expect(evalBranch.isOptimal).toBe(true);
    expect(evalBranch.citation).toBeTruthy();
    expect(evalBranch.evidenceIds.length).toBeGreaterThan(0);
  });

  it('supports keyboard timeline reordering and evaluates chronological filtering & PII guards', () => {
    const initial = ['a', 'b', 'c'];
    expect(moveTimelineEvent(initial, 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveTimelineEvent(initial, 0, -1)).toEqual(['a', 'b', 'c']);

    const expectedOrder = level1.timelineEvents
      .filter((e) => e.shouldInclude)
      .sort((a, b) => a.correctOrder - b.correctOrder)
      .map((e) => e.id);

    const goodTimeline = evaluateTimelineAssembly(
      level1,
      level1.timelineEvents.map((e) => e.id),
      expectedOrder,
      'Observed from apartment window facing street.'
    );
    expect(goodTimeline.orderMatches).toBe(true);
    expect(goodTimeline.unsafeItemsIncludedCount).toBe(0);
    expect(goodTimeline.sensitiveBlocked).toBe(false);
    expect(goodTimeline.earnedPoints).toBe(goodTimeline.maxPoints);

    const reversedTimeline = evaluateTimelineAssembly(
      level1,
      [...expectedOrder].reverse(),
      [...expectedOrder, 'l1-tl-2'],
      'My Aadhaar is 4455 6677 8899'
    );
    expect(reversedTimeline.orderMatches).toBe(false);
    expect(reversedTimeline.unsafeItemsIncludedCount).toBe(1);
    expect(reversedTimeline.sensitiveBlocked).toBe(true);
    expect(reversedTimeline.sensitiveMatches[0].code).toBe('AADHAAR_LIKE');
  });

  it('computes complete non-competitive debrief with non-determination guarantee', () => {
    const perfectLogs = Object.fromEntries(
      level1.logEntries.map((e) => [e.id, e.expectedClassification])
    );
    const perfectAnswers = Object.fromEntries(
      level1.ruleLookup.questions.map((q) => [q.id, q.options.find((o) => o.isCorrect).id])
    );
    const validIds = level1.timelineEvents.filter((e) => e.shouldInclude).map((e) => e.id);

    const debrief = computeCompleteDebrief(level1, {
      logClassifications: perfectLogs,
      selectedZoneKey: level1.ruleLookup.expectedZoneKey,
      selectedTimeWindow: level1.ruleLookup.expectedTimeWindow,
      selectedCurfewApplies: level1.ruleLookup.expectedCurfewApplies,
      ruleQuestionAnswers: perfectAnswers,
      branchOptionId: 'opt-l1-formal-timeline',
      timelineOrder: level1.timelineEvents.map((e) => e.id),
      includedTimelineIds: validIds,
      rationaleText: 'Clean non-identifying log.',
    });

    expect(debrief.percent).toBe(100);
    expect(debrief.learningBand).toBe('Strong Responsible Practice');
    expect(debrief.decisionLog).toHaveLength(4);
    expect(debrief.nonDeterminationNotice).toMatch(/never determine legal admissibility/i);
  });

  it('flags unverified and stale sources (>180 days) deterministically', () => {
    const fresh = evaluateSourceFreshness(
      { verified: true, lastVerifiedOn: '2026-11-20' },
      '2026-12-19'
    );
    expect(fresh.isVerified).toBe(true);
    expect(fresh.isStale).toBe(false);

    const stale = evaluateSourceFreshness(
      { verified: true, lastVerifiedOn: '2024-02-10' },
      '2026-12-19'
    );
    expect(stale.isStale).toBe(true);
    expect(stale.flagReason).toMatch(/Stale reference/i);

    const unverified = evaluateSourceFreshness(
      { verified: false, lastVerifiedOn: '2026-11-20' },
      '2026-12-19'
    );
    expect(unverified.isVerified).toBe(false);
    expect(unverified.flagReason).toMatch(/Unverified material/i);
  });

  it('validates scenario schema constraints, PII blocks, and overclaim guardrails', () => {
    const broken = {
      ...level1,
      synthetic: false,
      schemaVersion: 'bad',
      summary: 'This game score proves complainant credibility and determines eligibility.',
    };
    const res = validateScenario(broken);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('synthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('schemaVersion'))).toBe(true);
    expect(res.errors.some((e) => e.includes('overclaim guardrail'))).toBe(true);
  });

  it('migrates legacy saved progress records cleanly under data versioning', () => {
    const legacy = {
      stageIndex: 99,
      timelineOrder: ['l1-tl-4', 'removed-event-id', 'l1-tl-1'],
      includedTimelineIds: ['l1-tl-1', 'removed-event-id'],
      rationaleText: 'Saved under old version',
    };
    const migrated = migrateProgressRecord(legacy, level1);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.dataVersion).toBe(DATA_VERSION);
    expect(migrated.migratedFromVersion).toBe('0.9.0-legacy');
    expect(migrated.stageIndex).toBe(4);
    expect(migrated.timelineOrder).not.toContain('removed-event-id');
    expect(migrated.timelineOrder).toHaveLength(level1.timelineEvents.length);
    expect(migrated.includedTimelineIds).toEqual(['l1-tl-1']);
  });

  it('provides localisation fallback, plain-language selection, and sensitive input detection', () => {
    const tr = createGameTranslator('xx');
    expect(tr.locale).toBe('en');
    expect(tr.fellBackToEnglish).toBe(true);
    expect(tr.translate('restartBtn')).toBe('Restart Level');

    expect(selectPlainOrStandard('Standard', 'Plain', true)).toBe('Plain');
    expect(selectPlainOrStandard('Standard', 'Plain', false)).toBe('Standard');

    expect(detectSensitiveInput('otp: 482910 and demo@okicici').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('22:05 IST continuous music').hasSensitiveData).toBe(false);
  });
});
