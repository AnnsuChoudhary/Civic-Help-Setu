import { describe, it, expect } from 'vitest';
import {
  advanceStage,
  applyStageDecision,
  buildReproduciblePlainTextReport,
  computeEvaluationCalculations,
  computeLearningSummary,
  createSessionState,
  DESIGN_METHODS,
  isReferenceStale,
  LAB_MODES,
  loadScenarios,
  migrateProgressPayload,
  revealHint,
  runAntiOverclaimCheck,
  sanitizeEvaluationNote,
  selectEvaluationDesign,
  summarizeSourceHealth,
  toggleConfounderSelection,
  toggleInspectedRow,
  toggleLimitationSelection,
  validateScenario,
} from './civicImpactEvaluationService';

const scenarios = loadScenarios();
const noorpur = scenarios.find((s) => s.slug === 'noorpur-streetlight-walkability-eval');
const kaveripura = scenarios.find((s) => s.slug === 'kaveripura-phc-hours-eval');
const devgarh = scenarios.find((s) => s.slug === 'devgarh-attendance-millet-eval');

describe('civicImpactEvaluationService — reproducible calculations', () => {
  it('computes Before/After, Post-Only, DiD, and Stratified DiD deterministically for Noorpur', () => {
    const ba = computeEvaluationCalculations(noorpur, DESIGN_METHODS.BEFORE_AFTER);
    expect(ba.treatmentPreMean).toBe(40);
    expect(ba.treatmentPostMean).toBe(64);
    expect(ba.treatmentDelta).toBe(24);
    expect(ba.activeEstimate).toBe(24);
    expect(ba.distortionFromReference).toBe(14);

    const did = computeEvaluationCalculations(noorpur, DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);
    expect(did.comparisonDelta).toBe(14);
    expect(did.didEstimate).toBe(10);
    expect(did.activeEstimate).toBe(10);
    expect(did.parallelTrendGap).toBe(0);
    expect(did.distortionFromReference).toBe(0);
    expect(did.formulaSteps.join(' ')).toContain('+10');
  });

  it('captures negative Post-Only selection bias vs +16.0 Stratified DiD in Kaveripura', () => {
    const postOnly = computeEvaluationCalculations(kaveripura, DESIGN_METHODS.POST_ONLY);
    expect(postOnly.baselineGap).toBe(-26);
    expect(postOnly.activeEstimate).toBe(-10);

    const strat = computeEvaluationCalculations(kaveripura, DESIGN_METHODS.STRATIFIED_DID);
    expect(strat.stratifiedDidEstimate).toBe(16);
    expect(strat.activeEstimate).toBe(16);
    expect(strat.strataBreakdown).toHaveLength(2);
    expect(strat.strataBreakdown.every((s) => s.matched && s.stratumDid === 16)).toBe(true);
  });

  it('separates unadjusted DiD (+7.5) from Stratified DiD (+5.0) in Devgarh', () => {
    const did = computeEvaluationCalculations(devgarh, DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);
    expect(did.didEstimate).toBe(7.5);
    expect(did.distortionFromReference).toBe(2.5);

    const strat = computeEvaluationCalculations(devgarh, DESIGN_METHODS.STRATIFIED_DID);
    expect(strat.stratifiedDidEstimate).toBe(5);
    expect(strat.activeEstimate).toBe(5);
  });
});

describe('civicImpactEvaluationService — anti-overclaim & PII sanitization', () => {
  it('blocks PII and HTML tags in evaluation notes', () => {
    expect(sanitizeEvaluationNote('<b>Good</b> summary').text).toBe('bGood/b summary');
    const aadhaar = sanitizeEvaluationNote('Resident Aadhaar 4321 8765 1234');
    expect(aadhaar.blocked).toBe(true);
    const otp = sanitizeEvaluationNote('otp=991122');
    expect(otp.blocked).toBe(true);
  });

  it('flags causal proof, weak design mismatch, overclaim text, and missing limitations', () => {
    const failProof = runAntiOverclaimCheck(noorpur, {
      designMethod: DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES,
      claimedConclusionType: 'causal_proof',
      selectedLimitationIds: ['non_random_wards', 'short_post_window', 'synthetic_practice_scope'],
      customSummaryNote: '',
    });
    expect(failProof.passed).toBe(false);
    expect(failProof.verdictLevel).toBe('overclaim_blocked');

    const failWeakDesign = runAntiOverclaimCheck(noorpur, {
      designMethod: DESIGN_METHODS.BEFORE_AFTER,
      claimedConclusionType: 'quasi_experimental_estimate',
      selectedLimitationIds: ['non_random_wards', 'short_post_window', 'synthetic_practice_scope'],
      customSummaryNote: 'This proves 100% caused impact.',
    });
    expect(failWeakDesign.passed).toBe(false);
    expect(failWeakDesign.issues.some((i) => i.id === 'weak_design_strong_claim')).toBe(true);
    expect(failWeakDesign.issues.some((i) => i.id === 'note_causal_certainty')).toBe(true);

    const failMissingCaveat = runAntiOverclaimCheck(noorpur, {
      designMethod: DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES,
      claimedConclusionType: 'quasi_experimental_estimate',
      selectedLimitationIds: ['non_random_wards'],
      customSummaryNote: 'Observed +10 pedestrians/hr net difference with limits.',
    });
    expect(failMissingCaveat.passed).toBe(false);
    expect(failMissingCaveat.verdictLevel).toBe('needs_caveats');

    const pass = runAntiOverclaimCheck(noorpur, {
      designMethod: DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES,
      claimedConclusionType: 'quasi_experimental_estimate',
      selectedLimitationIds: ['non_random_wards', 'short_post_window', 'synthetic_practice_scope'],
      customSummaryNote: 'Comparison wards gained +14/hr, leaving +10/hr DiD under non-random assignment.',
    });
    expect(pass.passed).toBe(true);
    expect(pass.verdictLevel).toBe('calibrated');
  });
});

describe('civicImpactEvaluationService — branching, hints, validation, migration', () => {
  it('routes weak design selection through remedial branch and completes debrief', () => {
    let s = createSessionState(noorpur, LAB_MODES.PRACTICE);
    s = toggleInspectedRow(s, 'noorpur-w2');
    s = toggleInspectedRow(s, 'noorpur-w3');

    // Step 1: pick naive Before/After -> branches to remedial stage
    s = applyStageDecision(s, noorpur, 'stage-design', 'opt-before-after');
    expect(s.lastFeedback.nextStageId).toBe('stage-remedial-trend');
    s = advanceStage(s, noorpur);
    expect(s.currentStageId).toBe('stage-remedial-trend');

    // Hint reveal
    s = revealHint(s, noorpur, 'stage-remedial-trend');
    expect(s.revealedHintsByStage['stage-remedial-trend']).toBe(1);

    // Remedial fix -> DiD
    s = applyStageDecision(s, noorpur, 'stage-remedial-trend', 'opt-remedial-fix');
    expect(s.selectedDesign).toBe(DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);
    s = advanceStage(s, noorpur);
    expect(s.currentStageId).toBe('stage-confounders');

    // Confounders
    s = toggleConfounderSelection(s, 'seasonal_monsoon_shift');
    s = toggleConfounderSelection(s, 'festival_patrol_cointervention');
    s = applyStageDecision(s, noorpur, 'stage-confounders', 'opt-conf-both');
    expect(s.lastFeedback.confounderCheck.matchedAllActive).toBe(true);
    s = advanceStage(s, noorpur);

    // Anti-overclaim
    s = toggleLimitationSelection(s, 'non_random_wards');
    s = toggleLimitationSelection(s, 'short_post_window');
    s = toggleLimitationSelection(s, 'synthetic_practice_scope');
    s = applyStageDecision(s, noorpur, 'stage-anti-overclaim', 'opt-claim-calibrated');
    expect(s.antiOverclaimResult.passed).toBe(true);
    s = advanceStage(s, noorpur);

    expect(s.completed).toBe(true);
    const summary = computeLearningSummary(s, noorpur);
    expect(summary.isUntimed).toBe(true);
    expect(summary.isNonCompetitive).toBe(true);
    expect(summary.identifiedActiveConfounders).toBe(2);
    expect(summary.includedRequiredLimitations).toBe(3);

    const report = buildReproduciblePlainTextReport(s, noorpur);
    expect(report).toContain('SYNTHETIC DATA ONLY');
    expect(report).toContain('+10');
  });

  it('detects stale and unverified references', () => {
    expect(summarizeSourceHealth(noorpur).hasWarnings).toBe(false);
    expect(summarizeSourceHealth(kaveripura).staleCount).toBe(1);
    expect(summarizeSourceHealth(devgarh).unverifiedCount).toBe(1);
    expect(isReferenceStale(kaveripura.officialReferences[1])).toBe(true);
  });

  it('validates scenarios and rejects unsafe or cyclic definitions', () => {
    scenarios.forEach((sc) => {
      expect(validateScenario(sc)).toEqual([]);
    });

    const bad = {
      ...noorpur,
      slug: 'Bad Slug!',
      summary: '<script>alert(1)</script>',
      stages: [
        {
          ...noorpur.stages[0],
          options: [
            { ...noorpur.stages[0].options[0], nextStageId: 'stage-design' },
            noorpur.stages[0].options[2],
          ],
        },
        ...noorpur.stages.slice(1),
      ],
    };
    const probs = validateScenario(bad);
    expect(probs.length).toBeGreaterThan(0);
    expect(probs.some((p) => p.includes('cycle'))).toBe(true);
  });

  it('migrates valid snapshots and safely resets mismatched dataVersion', () => {
    const s = selectEvaluationDesign(createSessionState(noorpur), DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);
    const ok = migrateProgressPayload(s, noorpur);
    expect(ok.ok).toBe(true);
    expect(ok.state.selectedDesign).toBe(DESIGN_METHODS.DIFFERENCE_IN_DIFFERENCES);

    const staleData = migrateProgressPayload({ ...s, dataVersion: '1999.1.0' }, noorpur);
    expect(staleData.ok).toBe(false);
    expect(staleData.reason).toBe('data_version_updated');

    const badSchema = migrateProgressPayload({ ...s, schemaVersion: '0.0.1' }, noorpur);
    expect(badSchema.ok).toBe(false);
  });
});
