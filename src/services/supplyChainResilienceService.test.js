import { describe, it, expect } from 'vitest';
import { level1WaterChlorinationOutage } from '../data/supplyChainResilienceScenarios/level1-water-chlorination-outage.js';
import { level2MedicineColdChainBuffer } from '../data/supplyChainResilienceScenarios/level2-medicine-cold-chain-buffer.js';
import {
  DATA_SCHEMA_VERSION,
  computeInventoryAndEquityMetrics,
  computeSupplyChainDebrief,
  detectSensitiveInput,
  evaluateBranchChoice,
  evaluateDistributionStage,
  evaluateSignalsStage,
  evaluateSourceFreshness,
  migrateScenarioSchema,
  resolveActiveBranch,
  validateScenario,
} from './supplyChainResilienceService.js';

describe('supplyChainResilienceService (#3556)', () => {
  it('evaluates supply signal triage deterministically with reasoning and source refs', () => {
    const partial = evaluateSignalsStage(level1WaterChlorinationOutage, {
      'sig-l1-clinic-tank-low': 'verified_shortage',
    });
    expect(partial.allAnswered).toBe(false);
    expect(partial.correctCount).toBe(1);

    const allCorrect = evaluateSignalsStage(level1WaterChlorinationOutage, {
      'sig-l1-clinic-tank-low': 'verified_shortage',
      'sig-l1-paid-tanker-rumor': 'unverified_rumor',
      'sig-l1-old-borewell-ledger': 'stale_ledger',
    });
    expect(allCorrect.allAnswered).toBe(true);
    expect(allCorrect.score).toBe(100);
    expect(allCorrect.items.every((i) => i.reasoning && i.ruleSourceId)).toBe(true);
  });

  it('models inventory reserve buffers, over-allocation caps, and weighted equity deterministically', () => {
    const balanced = evaluateDistributionStage(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 8, 'zone-clinic-school': 6, 'zone-market-cistern': 1 },
      'esc-l1-mutual-aid-certified'
    );
    expect(balanced.isComplete).toBe(true);
    expect(balanced.metrics.remainingReserve).toBe(3);
    expect(balanced.metrics.reserveHealthy).toBe(true);
    expect(balanced.metrics.highVulnShortfalls).toBe(0);
    expect(balanced.inventoryScore).toBeGreaterThanOrEqual(90);
    expect(balanced.equityScore).toBeGreaterThanOrEqual(85);
    expect(balanced.escalationScore).toBe(95);

    const overAllocated = evaluateDistributionStage(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 10, 'zone-clinic-school': 10, 'zone-market-cistern': 5 },
      'esc-l1-mutual-aid-certified'
    );
    expect(overAllocated.isComplete).toBe(false);
    expect(overAllocated.metrics.overAllocatedUnits).toBe(7);
    expect(overAllocated.inventoryScore).toBeLessThan(40);
  });

  it('resolves priority-ordered branching twists from inventory and equity state', () => {
    // Low reserve branch (priority 1)
    const lowReserveBranch = resolveActiveBranch(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 8, 'zone-clinic-school': 6, 'zone-market-cistern': 4 },
      'esc-l1-mutual-aid-certified'
    );
    expect(lowReserveBranch.id).toBe('branch-l1-low-reserve');

    // High-vulnerability shortfall branch (priority 2) while reserve stays >= 3
    const equityGapBranch = resolveActiveBranch(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 4, 'zone-clinic-school': 6, 'zone-market-cistern': 4 },
      'esc-l1-mutual-aid-certified'
    );
    expect(equityGapBranch.id).toBe('branch-l1-equity-gap');

    // Default steady branch (priority 3)
    const defaultBranch = resolveActiveBranch(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 8, 'zone-clinic-school': 6, 'zone-market-cistern': 1 },
      'esc-l1-mutual-aid-certified'
    );
    expect(defaultBranch.id).toBe('branch-l1-default-steady');

    const optimalChoice = evaluateBranchChoice(defaultBranch, 'opt-l1-steady-release-reserve');
    expect(optimalChoice.isOptimal).toBe(true);
    expect(optimalChoice.score).toBe(95);
    expect(optimalChoice.evidencePoints.length).toBeGreaterThan(0);
  });

  it('computes deterministic debrief with non-clinical and non-determination notices', () => {
    const debrief = computeSupplyChainDebrief(
      level2MedicineColdChainBuffer,
      {
        signalAnswers: {
          'sig-l2-hilltop-temp-alert': 'verified_shortage',
          'sig-l2-panic-post': 'unverified_rumor',
          'sig-l2-old-ferry-sheet': 'stale_ledger',
        },
        allocations: { 'zone-hilltop-phc': 8, 'zone-outreach-desk': 6, 'zone-town-counter': 2 },
        selectedEscalationId: 'esc-l2-warehouse-courier',
        branchChoiceId: 'opt-l2-ok-liners',
        checklistState: {
          'chk-l2-nonclinical': true,
          'chk-l2-tempstrip': true,
          'chk-l2-no-pii': true,
        },
      },
      '2026-12-19',
      false
    );

    expect(debrief.overallScore).toBeGreaterThanOrEqual(90);
    expect(debrief.nonClinicalNotice).toContain('NOT Clinical Advice');
    expect(debrief.nonDeterminationNotice).toContain('never infer scheme eligibility');
    expect(debrief.pillars.distributionEquity).toBeGreaterThanOrEqual(85);
  });

  it('validates schema versioning, migrates 0.9.0 drafts, and rejects clinical/overclaim patterns', () => {
    const legacy = {
      ...level1WaterChlorinationOutage,
      schemaVersion: '0.9.0',
    };
    delete legacy.dataSourceMode;
    delete legacy.scoringWeights;

    const migrated = migrateScenarioSchema(legacy);
    expect(migrated.ok).toBe(true);
    expect(migrated.migrated).toBe(true);
    expect(migrated.scenario.schemaVersion).toBe(DATA_SCHEMA_VERSION);
    expect(validateScenario(migrated.scenario).valid).toBe(true);

    const unsupported = migrateScenarioSchema({ ...level1WaterChlorinationOutage, schemaVersion: '9.9.9' });
    expect(unsupported.ok).toBe(false);

    const clinicalOverclaim = {
      ...level2MedicineColdChainBuffer,
      summary: 'Prescribe 500 mg daily based on live depot telemetry feed.',
    };
    const check = validateScenario(clinicalOverclaim);
    expect(check.valid).toBe(false);
    expect(check.errors.some((e) => e.includes('clinical/overclaim'))).toBe(true);
  });

  it('flags stale sources (>180 days) and unverified claims accurately', () => {
    const stale = evaluateSourceFreshness(
      level1WaterChlorinationOutage.ruleSources[1],
      '2026-12-19'
    );
    expect(stale.isStale).toBe(true);
    expect(stale.isUnverified).toBe(false);

    const unverified = evaluateSourceFreshness(
      level1WaterChlorinationOutage.ruleSources[2],
      '2026-12-19'
    );
    expect(unverified.isUnverified).toBe(true);
  });

  it('blocks Aadhaar, ABHA, PAN, OTP, passwords, bank/UPI, and tokens', () => {
    expect(detectSensitiveInput('Aadhaar 5544 3322 1100').hasSensitive).toBe(true);
    expect(detectSensitiveInput('ABHA 12-3456-7890-1234').hasSensitive).toBe(true);
    expect(detectSensitiveInput('PAN ABCDE1234F').hasSensitive).toBe(true);
    expect(detectSensitiveInput('OTP is 482910').hasSensitive).toBe(true);
    expect(detectSensitiveInput('password=mysecret').hasSensitive).toBe(true);
    expect(detectSensitiveInput('resident@okaxis').hasSensitive).toBe(true);
    expect(detectSensitiveInput('Reserve tanker 2 hours ahead').hasSensitive).toBe(false);
  });

  it('handles zero-stock / empty zone edge cases gracefully in metrics', () => {
    const metrics = computeInventoryAndEquityMetrics(
      level1WaterChlorinationOutage,
      { 'zone-tail-end': 0, 'zone-clinic-school': 0, 'zone-market-cistern': 0 },
      ''
    );
    expect(metrics.totalAllocated).toBe(0);
    expect(metrics.weightedCoveragePct).toBe(0);
    expect(metrics.highVulnShortfalls).toBe(2);
  });
});
