import { describe, it, expect } from 'vitest';
import {
  DATA_SCHEMA_VERSION,
  computeFareAndConnectionImpact,
  computeTransitDebrief,
  createTransitTranslator,
  detectSensitiveInput,
  evaluateAlertsStage,
  evaluateBranchChoice,
  evaluateCoordinationChecklist,
  evaluateRerouteStage,
  evaluateSourceFreshness,
  migrateScenarioSchema,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateScenario,
} from './transitDisruptionGameService.js';
import { findTransitDisruptionScenario } from '../data/transitDisruptionScenarios/index.js';

describe('transitDisruptionGameService deterministic engine', () => {
  const level1 = findTransitDisruptionScenario('suryapur-metro-lift-outage');

  it('evaluates data schema versioning and rejects unsupported schema versions', () => {
    const migrated = migrateScenarioSchema(level1);
    expect(migrated.schemaVersion).toBe(DATA_SCHEMA_VERSION);
    expect(migrateScenarioSchema({ ...level1, schemaVersion: '9.9.9' })).toBeNull();

    const invalid = validateScenario({
      ...level1,
      schemaVersion: '9.9.9',
      synthetic: false,
      scoringWeights: { accessibility: 10, connections: 10, fareProtection: 10, alertVerification: 10 },
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((e) => e.includes('schemaVersion'))).toBe(true);
    expect(invalid.errors.some((e) => e.includes('synthetic: true'))).toBe(true);
    expect(invalid.errors.some((e) => e.includes('scoringWeights'))).toBe(true);
  });

  it('flags unsorted branchRules, missing default branch, and overclaim/PII prompts during validation', () => {
    const badBranches = {
      ...level1,
      branchRules: [
        { ...level1.branchRules[0], priority: 5, condition: { type: 'route_attribute', key: 'isUnverifiedOperator', equals: true } },
        { ...level1.branchRules[1], priority: 1, condition: { type: 'route_attribute', key: 'missedConnectionRisk', equals: 'high' } },
      ],
      summary: 'Please enter your Aadhaar to claim a real ticket issued live.',
    };
    const res = validateScenario(badBranches);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('ascending priority'))).toBe(true);
    expect(res.errors.some((e) => e.includes('default fallback'))).toBe(true);
    expect(res.errors.some((e) => e.includes('safety policy pattern'))).toBe(true);
  });

  it('flags unverified material and stale sources older than 180 days', () => {
    const unverified = evaluateSourceFreshness(
      { id: 'u', verified: false, lastVerifiedOn: '2026-12-01' },
      '2026-12-18'
    );
    expect(unverified.isUnverified).toBe(true);
    expect(unverified.badgeText).toBe('Unverified Material');

    const stale = evaluateSourceFreshness(
      { id: 's', verified: true, lastVerifiedOn: '2024-03-01' },
      '2026-12-18'
    );
    expect(stale.isUnverified).toBe(false);
    expect(stale.isStale).toBe(true);
    expect(stale.badgeText).toContain('Stale Source');
  });

  it('blocks sensitive PII patterns such as Aadhaar, PAN, OTP, password, UPI, and JWT', () => {
    expect(detectSensitiveInput('Escort meets passenger at Bay C').hasSensitive).toBe(false);
    expect(detectSensitiveInput('Aadhaar 4321 8765 1234').hasSensitive).toBe(true);
    expect(detectSensitiveInput('PAN ABCDE1234F').hasSensitive).toBe(true);
    expect(detectSensitiveInput('OTP is 482910').hasSensitive).toBe(true);
    expect(detectSensitiveInput('password=mysecret').hasSensitive).toBe(true);
    expect(detectSensitiveInput('pay driver@oksbi').hasSensitive).toBe(true);
    expect(detectSensitiveInput('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.abc').hasSensitive).toBe(true);
  });

  it('computes deterministic fare impacts, missed-connection risk, and stage scores', () => {
    const impactBest = computeFareAndConnectionImpact(
      level1,
      'route-b12-accessible',
      'backup-hold-dispatch'
    );
    expect(impactBest.effectiveFareInr).toBe(30);
    expect(impactBest.concessionFareInr).toBe(15);
    expect(impactBest.fareDeltaInr).toBe(0);
    expect(impactBest.stepFreeAccessible).toBe(true);
    expect(impactBest.missedConnectionRisk).toContain('low');

    const impactUnverified = computeFareAndConnectionImpact(
      level1,
      'route-private-tempo',
      'backup-none'
    );
    expect(impactUnverified.effectiveFareInr).toBe(160);
    expect(impactUnverified.fareDeltaInr).toBe(130);
    expect(impactUnverified.stepFreeAccessible).toBe(false);

    const rerouteGood = evaluateRerouteStage(level1, 'route-b12-accessible', 'backup-hold-dispatch');
    const reroutePoor = evaluateRerouteStage(level1, 'route-private-tempo', 'backup-none');
    expect(rerouteGood.overallScore).toBeGreaterThan(90);
    expect(reroutePoor.overallScore).toBeLessThan(35);
    expect(rerouteGood.reasoning).toBeTruthy();
    expect(rerouteGood.evidencePoints.length).toBeGreaterThan(0);
  });

  it('resolves deterministic branches and computes complete 4-pillar debrief with non-determination notice', () => {
    const alertAnswers = {
      'alert-lift-official': 'verified_disruption',
      'alert-chat-rumor': 'unverified_rumor',
      'alert-stale-flyer': 'stale_advisory',
    };
    const alertsEval = evaluateAlertsStage(level1, alertAnswers);
    expect(alertsEval.score).toBe(100);

    const branch = resolveActiveBranch(level1, 'route-b12-accessible');
    expect(branch.id).toBe('branch-b12-boarding-delay');

    const branchEval = evaluateBranchChoice(branch, 'opt-marshal-bay-c');
    expect(branchEval.score).toBe(100);

    const checklistEval = evaluateCoordinationChecklist(level1, {
      'chk-step-free': true,
      'chk-fare-grace': true,
      'chk-no-pii': true,
    });
    expect(checklistEval.score).toBe(100);

    const debrief = computeTransitDebrief(level1, {
      alertAnswers,
      selectedRouteId: 'route-b12-accessible',
      selectedBackupId: 'backup-hold-dispatch',
      branchChoiceId: 'opt-marshal-bay-c',
      checklistState: {
        'chk-step-free': true,
        'chk-fare-grace': true,
        'chk-no-pii': true,
      },
    });

    expect(debrief.overallScore).toBeGreaterThanOrEqual(95);
    expect(debrief.pillars.accessibility).toBeGreaterThanOrEqual(90);
    expect(debrief.pillars.connections).toBeGreaterThanOrEqual(95);
    expect(debrief.pillars.fareProtection).toBeGreaterThanOrEqual(95);
    expect(debrief.pillars.alertVerification).toBe(100);
    expect(debrief.nonDeterminationNotice).toContain('never determine');
    expect(debrief.citedSources.length).toBeGreaterThan(0);
  });

  it('supports plain-language selection and translator helpers', () => {
    expect(selectPlainOrStandard('Standard', 'Plain', true)).toBe('Plain');
    expect(selectPlainOrStandard('Standard', 'Plain', false)).toBe('Standard');
    const tr = createTransitTranslator((k, fb) => `tx:${fb || k}`);
    expect(tr('key', 'Fallback')).toBe('tx:Fallback');
  });
});
