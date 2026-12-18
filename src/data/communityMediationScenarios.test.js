import { describe, it, expect } from 'vitest';
import {
  COMMUNITY_MEDIATION_SCENARIOS,
  MEDIATION_LEVELS,
  SCHEMA_VERSION,
  validateHint,
  validateLevelMetadata,
  validateScenario,
  validateScoringRubric,
} from './communityMediationScenarios/index.js';

describe('communityMediationScenarios schemas and fixtures (#3560)', () => {
  it('ships valid active scenarios across all three mediation levels', () => {
    expect(COMMUNITY_MEDIATION_SCENARIOS).toHaveLength(3);
    const levels = new Set(COMMUNITY_MEDIATION_SCENARIOS.map((s) => s.level));
    expect(levels).toEqual(new Set(Object.keys(MEDIATION_LEVELS)));

    for (const scenario of COMMUNITY_MEDIATION_SCENARIOS) {
      const res = validateScenario(scenario);
      expect(res.errors, `Scenario ${scenario.id}`).toEqual([]);
      expect(res.valid).toBe(true);
      expect(scenario.schemaVersion).toBe(SCHEMA_VERSION);
      expect(scenario.untimed).toBe(true);
      expect(scenario.claimsLegalDetermination).toBe(false);
      expect(scenario.claimsEligibilityDecision).toBe(false);
      expect(scenario.isCredibilityScore).toBe(false);
      expect(scenario.isRiskAssessment).toBe(false);
    }
  });

  it('rejects scenarios that contain cycles, missing plain-language fields, or legal-determination claims', () => {
    const base = structuredClone(COMMUNITY_MEDIATION_SCENARIOS[0]);
    base.claimsLegalDetermination = true;
    expect(validateScenario(base).valid).toBe(false);

    const cyclic = structuredClone(COMMUNITY_MEDIATION_SCENARIOS[0]);
    cyclic.stages['detour-1a-standing-rush'].options[0].nextStageId = 'stage-1-ground-rules';
    const cycleRes = validateScenario(cyclic);
    expect(cycleRes.valid).toBe(false);
    expect(cycleRes.errors.some((e) => e.includes('Cycle detected'))).toBe(true);

    const badHint = validateHint({ id: 'h1', tier: 'invalid', text: '', plainLanguageText: '', evidenceCue: '' });
    expect(badHint.valid).toBe(false);

    const badLevel = validateLevelMetadata({ level: 'level9', levelNumber: 9, untimed: false });
    expect(badLevel.valid).toBe(false);

    const badRubric = validateScoringRubric({ version: '', maxPoints: 0 });
    expect(badRubric.valid).toBe(false);
  });

  it('labels all cases as synthetic and includes verified, unverified, and stale provenance examples', () => {
    const allRefs = COMMUNITY_MEDIATION_SCENARIOS.flatMap((sc) => sc.references);
    expect(allRefs.some((r) => r.verificationStatus === 'verified')).toBe(true);
    expect(allRefs.some((r) => r.verificationStatus === 'unverified')).toBe(true);
    expect(allRefs.some((r) => r.verificationStatus === 'stale')).toBe(true);

    for (const sc of COMMUNITY_MEDIATION_SCENARIOS) {
      expect(sc.fictionalProfile.caseCode).toMatch(/^SYN-MED-\d+$/);
      expect(sc.fictionalNotice.toLowerCase()).toContain('fictional');
    }
  });
});
