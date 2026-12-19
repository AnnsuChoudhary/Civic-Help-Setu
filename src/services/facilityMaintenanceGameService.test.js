import { describe, it, expect } from 'vitest';
import { FACILITY_MAINTENANCE_SCENARIOS } from '../data/facilityMaintenanceScenarios/index.js';
import {
  computeBudgetAllocation,
  computeCompleteDebrief,
  computeFacilityNeedScore,
  computeReferenceRanking,
  createGameTranslator,
  detectSensitiveInput,
  evaluateBranchDecision,
  evaluateEvidenceAudit,
  evaluateJustification,
  evaluateSourceFreshness,
  getStageHints,
  moveRankedItem,
  resolveActiveBranch,
  validateScenario,
} from './facilityMaintenanceGameService.js';

const baseScenario = FACILITY_MAINTENANCE_SCENARIOS[0];

describe('facilityMaintenanceGameService', () => {
  it('deterministically computes facility need scores and prioritizes verified high-risk items', () => {
    const ranked = computeReferenceRanking(baseScenario);
    const rankedAgain = computeReferenceRanking(baseScenario);

    expect(ranked.map((f) => f.id)).toEqual(rankedAgain.map((f) => f.id));
    // Verified drain & clinic should outrank unverified Market Lane road
    const drainIdx = ranked.findIndex((f) => f.id === 'fac-nandapur-drain');
    const roadIdx = ranked.findIndex((f) => f.id === 'fac-nandapur-road');
    expect(drainIdx).toBeLessThan(roadIdx);

    const verifiedScore = computeFacilityNeedScore(baseScenario.facilities[0], 2000);
    expect(verifiedScore.verificationFactor).toBe(1.0);
  });

  it('evaluates evidence audit and cites explanations and rule sources', () => {
    const answers = Object.fromEntries(
      baseScenario.evidenceItems.map((e) => [e.id, e.expectedClassification])
    );
    const res = evaluateEvidenceAudit(baseScenario, answers);
    expect(res.allAnswered).toBe(true);
    expect(res.correctCount).toBe(baseScenario.evidenceItems.length);
    expect(res.percent).toBe(100);
    expect(res.itemResults[0].ruleSourceId).toBeTruthy();
  });

  it('moves ranked items immutably and respects boundaries', () => {
    const ids = ['a', 'b', 'c'];
    expect(moveRankedItem(ids, 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveRankedItem(ids, 2, 1)).toEqual(['a', 'b', 'c']);
    expect(moveRankedItem(ids, 1, -1)).toEqual(['b', 'a', 'c']);
  });

  it('computes budget allocation and selects deterministic branching scenarios', () => {
    const overBudget = computeBudgetAllocation(baseScenario, [
      'fac-nandapur-drain',
      'fac-nandapur-phc',
      'fac-nandapur-road',
    ]);
    expect(overBudget.withinBudget).toBe(false);
    expect(overBudget.spentLakhs).toBe(30);

    // Deferring drain triggers flash-flood branch
    const branchWhenDrainDeferred = resolveActiveBranch(baseScenario, ['fac-nandapur-phc']);
    expect(branchWhenDrainDeferred.id).toBe('branch-drain-deferred');

    // Funding drain + clinic triggers default verification branch
    const defaultBranch = resolveActiveBranch(baseScenario, [
      'fac-nandapur-drain',
      'fac-nandapur-phc',
      'fac-nandapur-streetlight',
    ]);
    expect(defaultBranch.id).toBe('branch-balanced-default');

    const branchEval = evaluateBranchDecision(defaultBranch, 'opt-verify-both');
    expect(branchEval.isRecommended).toBe(true);
    expect(branchEval.scoreDelta).toBe(20);
  });

  it('detects and blocks real PII, OTPs, credentials, UPI, and JWTs', () => {
    expect(detectSensitiveInput('My Aadhaar 1234 5678 9012 is attached').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('OTP: 482910 for approval').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('password=mysecret123').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('pay to citizen@oksbi').hasSensitiveData).toBe(true);
    expect(detectSensitiveInput('Prioritised blocked drain and clinic ramp for safety.').hasSensitiveData).toBe(false);

    const badJust = evaluateJustification(baseScenario, ['pillar-safety'], 'My Aadhaar 1234 5678 9012 and safety priority');
    expect(badJust.valid).toBe(false);
    expect(badJust.sensitiveCheck.hasSensitiveData).toBe(true);
  });

  it('produces complete debrief with non-determination disclaimer and traceable citations', () => {
    const answers = Object.fromEntries(
      baseScenario.evidenceItems.map((e) => [e.id, e.expectedClassification])
    );
    const debrief = computeCompleteDebrief(baseScenario, {
      evidenceClassifications: answers,
      rankOrder: ['fac-nandapur-drain', 'fac-nandapur-phc', 'fac-nandapur-streetlight', 'fac-nandapur-road'],
      fundedIds: ['fac-nandapur-drain', 'fac-nandapur-phc', 'fac-nandapur-streetlight'],
      branchOptionId: 'opt-verify-both',
      selectedPillars: ['pillar-safety', 'pillar-accessibility', 'pillar-evidence'],
      rationaleText: 'Funded the verified drain and clinic ramp first within budget to protect safety and accessibility.',
      hintsUsed: 1,
    });

    expect(debrief.overallPracticePercent).toBeGreaterThanOrEqual(85);
    expect(debrief.disclaimer.toLowerCase()).toContain('never a legal determination');
    expect(debrief.facilityOutcomes.length).toBe(4);
    debrief.facilityOutcomes.forEach((out) => {
      expect(out.citedEvidence.length).toBeGreaterThan(0);
      expect(out.citedRules.length).toBeGreaterThan(0);
    });
  });

  it('supports progressive stage hints, staleness checks, validation failure detection, and localisation fallback', () => {
    const hints = getStageHints(baseScenario, 'evidence-audit', 1);
    expect(hints.visibleHints.length).toBe(1);
    expect(hints.hasMore).toBe(true);

    const freshness = evaluateSourceFreshness(baseScenario.ruleSources, '2026-12-17');
    expect(freshness.some((s) => s.needsWarning)).toBe(true);

    const badValidation = validateScenario({ id: 'broken', synthetic: false });
    expect(badValidation.valid).toBe(false);

    const translator = createGameTranslator('xx-unknown');
    expect(translator.fellBackToEnglish).toBe(true);
    expect(translator.translate('pageTitle')).toContain('Public Facility Maintenance');
  });
});
