import { describe, it, expect } from 'vitest';
import {
  buildTransparentDecisionLog,
  computeBudgetAllocation,
  computeCompleteDebrief,
  computeProposalEquityScore,
  computeReferenceAllocation,
  createGameTranslator,
  daysBetweenIsoDates,
  detectSensitiveInput,
  evaluateAnonymousBallot,
  evaluateBranchDecision,
  evaluateScrutinyRound,
  evaluateSourceFreshness,
  generateAnonymousBallotReceipt,
  moveProposalRank,
  resolveActiveBranch,
  selectPlainOrStandard,
  validateScenario,
} from './communityBudgetGameService.js';
import { COMMUNITY_BUDGET_SCENARIOS } from '../data/communityBudgetScenarios/index.js';

const scenario = COMMUNITY_BUDGET_SCENARIOS[0];
const tightScenario = COMMUNITY_BUDGET_SCENARIOS[2];

describe('communityBudgetGameService pure engine', () => {
  it('computes deterministic equity scores favouring verified high-reach accessible proposals', () => {
    const drain = scenario.proposals.find((p) => p.id === 'prop-amrit-drain');
    const arch = scenario.proposals.find((p) => p.id === 'prop-amrit-arch');
    expect(computeProposalEquityScore(drain)).toBeGreaterThan(computeProposalEquityScore(arch));
    expect(computeProposalEquityScore(drain)).toBe(computeProposalEquityScore(drain));
  });

  it('computes deterministic reference allocation within budget ceiling', () => {
    const ref = computeReferenceAllocation(scenario);
    expect(ref.referenceFundedIds).toContain('prop-amrit-drain');
    expect(ref.referenceFundedIds).not.toContain('prop-amrit-arch');
    expect(ref.referenceRemainingLakhs).toBeGreaterThanOrEqual(0);
  });

  it('evaluates Stage 1 scrutiny round accurately with rule citations', () => {
    const perfect = Object.fromEntries(
      scenario.scrutinyItems.map((ev) => [ev.id, ev.expectedClassification])
    );
    const res = evaluateScrutinyRound(scenario, perfect);
    expect(res.score).toBe(100);
    expect(res.correctCount).toBe(scenario.scrutinyItems.length);
    res.breakdown.forEach((b) => {
      expect(b.ruleCitation).toContain('effective');
    });
  });

  it('supports keyboard rank reordering and budget constraint checking', () => {
    const startOrder = scenario.proposals.map((p) => p.id);
    const moved = moveProposalRank(startOrder, 0, 1);
    expect(moved[1]).toBe(startOrder[0]);
    expect(moved[0]).toBe(startOrder[1]);
    // Out-of-bounds move returns unchanged copy
    expect(moveProposalRank(startOrder, 0, -1)).toEqual(startOrder);

    const within = computeBudgetAllocation(scenario, ['prop-amrit-drain', 'prop-amrit-clinic-ramp', 'prop-amrit-lights']);
    expect(within.withinBudget).toBe(true);
    expect(within.totalCostLakhs).toBe(28);
    expect(within.remainingLakhs).toBe(2);

    const over = computeBudgetAllocation(scenario, [
      'prop-amrit-drain',
      'prop-amrit-clinic-ramp',
      'prop-amrit-lights',
      'prop-amrit-arch',
    ]);
    expect(over.withinBudget).toBe(false);
    expect(over.remainingLakhs).toBe(-10);
    expect(over.unverifiedOrStaleFunded.length).toBe(1);
  });

  it('resolves deterministic branching rules based on player allocation', () => {
    const unverifiedBranch = resolveActiveBranch(scenario, ['prop-amrit-arch']);
    expect(unverifiedBranch.id).toBe('branch-amrit-unverified');

    const missedDrainBranch = resolveActiveBranch(scenario, ['prop-amrit-clinic-ramp', 'prop-amrit-lights']);
    expect(missedDrainBranch.id).toBe('branch-amrit-missed-drain');

    const balancedBranch = resolveActiveBranch(scenario, ['prop-amrit-drain', 'prop-amrit-clinic-ramp', 'prop-amrit-lights']);
    expect(balancedBranch.id).toBe('branch-amrit-balanced');

    const overBudgetBranch = resolveActiveBranch(tightScenario, [
      'prop-lohia-drain',
      'prop-lohia-toilet',
      'prop-lohia-lighting',
      'prop-lohia-bench-shade',
    ]);
    expect(overBudgetBranch.id).toBe('branch-lohia-over-budget');

    const branchEval = evaluateBranchDecision(scenario, balancedBranch, 'opt-amrit-contingency');
    expect(branchEval.completed).toBe(true);
    expect(branchEval.score).toBe(100);
    expect(branchEval.ruleSource?.sourceVersion).toBeTruthy();
  });

  it('generates deterministic non-identifying anonymous ballot receipts and blocks PII in rationale', () => {
    const r1 = generateAnonymousBallotReceipt(scenario.id, ['prop-amrit-drain', 'prop-amrit-clinic-ramp'], ['tag-underserved-equity']);
    const r2 = generateAnonymousBallotReceipt(scenario.id, ['prop-amrit-clinic-ramp', 'prop-amrit-drain'], ['tag-underserved-equity']);
    expect(r1).toMatch(/^ANON-SLIP-[0-9A-F]{8}$/);
    expect(r1).toBe(r2);

    const blocked = evaluateAnonymousBallot(
      scenario,
      ['prop-amrit-drain'],
      ['tag-underserved-equity'],
      'Call me or Aadhaar 1234 5678 9012 for priority'
    );
    expect(blocked.valid).toBe(false);
    expect(blocked.blockedBySensitiveGuard).toBe(true);

    const clean = evaluateAnonymousBallot(
      scenario,
      ['prop-amrit-drain', 'prop-amrit-clinic-ramp'],
      ['tag-underserved-equity', 'tag-rpwd-access'],
      'Funded verified drainage and accessible clinic ramp within the ₹30L ward ceiling.'
    );
    expect(clean.valid).toBe(true);
    expect(clean.score).toBe(100);
    expect(clean.receiptCode).toBe(
      generateAnonymousBallotReceipt(
        scenario.id,
        ['prop-amrit-drain', 'prop-amrit-clinic-ramp'],
        ['tag-underserved-equity', 'tag-rpwd-access']
      )
    );
  });

  it('detects sensitive inputs (Aadhaar, PAN, OTP, password, UPI, JWT)', () => {
    expect(detectSensitiveInput('1234 5678 9012').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('ABCDE1234F').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('otp: 482910').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('password=secret123').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('citizen@okicici').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('Prioritised Lower Basti drainage within budget.').hasSensitiveData).toBe(false);
  });

  it('evaluates source staleness (>180 days) and builds complete transparent decision log & debrief', () => {
    expect(daysBetweenIsoDates('2025-08-10', '2026-12-18')).toBeGreaterThan(180);
    const freshness = evaluateSourceFreshness(scenario.ruleSources, '2026-12-18');
    expect(freshness.find((f) => f.id === 'rule-cost-schedule-old')?.needsWarning).toBe(true);

    const runState = {
      scrutinyClassifications: Object.fromEntries(
        scenario.scrutinyItems.map((ev) => [ev.id, ev.expectedClassification])
      ),
      rankOrder: scenario.proposals.map((p) => p.id),
      fundedIds: ['prop-amrit-drain', 'prop-amrit-clinic-ramp', 'prop-amrit-lights'],
      branchOptionId: 'opt-amrit-contingency',
      ballotChoices: ['prop-amrit-drain', 'prop-amrit-clinic-ramp', 'prop-amrit-lights'],
      ballotCast: true,
      selectedReasonTags: ['tag-underserved-equity', 'tag-rpwd-access'],
      rationaleText: 'Prioritised verified drainage, clinic access, and night lighting within budget.',
    };

    const log = buildTransparentDecisionLog(scenario, runState);
    expect(log).toHaveLength(4);
    expect(log[3].summary).toContain('ANON-SLIP-');

    const debrief = computeCompleteDebrief(scenario, runState);
    expect(debrief.practiceIndex).toBeGreaterThanOrEqual(90);
    expect(debrief.nonDeterminationNotice).toContain('never a legal determination');
    expect(debrief.decisionLog).toHaveLength(4);
  });

  it('supports localisation fallback and plain-language helpers', () => {
    const trEn = createGameTranslator('en');
    expect(trEn.fellBackToEnglish).toBe(false);
    expect(trEn.translate('restartBtn')).toBe('Restart Assembly');

    const trFr = createGameTranslator('fr');
    expect(trFr.fellBackToEnglish).toBe(true);
    expect(trFr.translate('restartBtn')).toBe('Restart Assembly');

    const trCustom = createGameTranslator('hi', { hi: { restartBtn: 'फिर से शुरू करें' } });
    expect(trCustom.fellBackToEnglish).toBe(false);
    expect(trCustom.translate('restartBtn')).toBe('फिर से शुरू करें');

    expect(selectPlainOrStandard('Standard text', 'Simple text', true)).toBe('Simple text');
    expect(selectPlainOrStandard('Standard text', 'Simple text', false)).toBe('Standard text');
  });

  it('catches invalid scenario fields cleanly', () => {
    const bad = validateScenario({ id: 'x', synthetic: false, budgetLakhs: -5 });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(3);
  });
});
