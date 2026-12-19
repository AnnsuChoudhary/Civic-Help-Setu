import { describe, it, expect } from 'vitest';
import {
  LEVEL_DEFINITIONS,
  SCENARIO_BY_ID,
  SERVICE_RELIABILITY_SCENARIOS,
} from './serviceReliabilityScenarios/index.js';
import {
  FAILURE_CATEGORY_IDS,
  evaluateSourceFreshness,
  validateAllScenarios,
} from '../services/serviceReliabilitySchemas.js';

describe('serviceReliabilityScenarios pack', () => {
  it('passes full schema validation with unique ids, slugs, and level numbers', () => {
    const result = validateAllScenarios(SERVICE_RELIABILITY_SCENARIOS);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(SERVICE_RELIABILITY_SCENARIOS.length).toBe(5);
    expect(LEVEL_DEFINITIONS.length).toBe(5);
    expect(Object.keys(SCENARIO_BY_ID).length).toBe(5);
  });

  it('covers all 5 required failure root-cause categories across the 5 levels', () => {
    const covered = new Set(SERVICE_RELIABILITY_SCENARIOS.map((s) => s.diagnosis.correctCategory));
    FAILURE_CATEGORY_IDS.forEach((catId) => {
      expect(covered.has(catId), `Missing scenario for failure category "${catId}"`).toBe(true);
    });
  });

  it('labels every scenario as synthetic with traceable provenance and flagged unverified references', () => {
    const refDate = '2026-12-18';
    SERVICE_RELIABILITY_SCENARIOS.forEach((scenario) => {
      expect(scenario.synthetic).toBe(true);
      expect(scenario.fictionalPortal.toLowerCase()).toContain('fictional');
      expect(scenario.syntheticCaseRef).toMatch(/^DEMO-/);

      const audits = scenario.officialSources.map((src) =>
        evaluateSourceFreshness(src, refDate)
      );
      expect(audits.some((a) => a.isFlagged)).toBe(true);
    });
  });

  it('provides at least one safe option summing to full branch points in every branch rule', () => {
    SERVICE_RELIABILITY_SCENARIOS.forEach((scenario) => {
      scenario.branchRules.forEach((rule) => {
        expect(rule.options.some((opt) => opt.isSafe)).toBe(true);
      });
      expect(scenario.supportStage.retryOptions.some((o) => o.isSafe && o.score === 5)).toBe(true);
      expect(scenario.supportStage.supportPaths.some((o) => o.isOfficialChannel && o.score === 5)).toBe(true);
    });
  });
});
