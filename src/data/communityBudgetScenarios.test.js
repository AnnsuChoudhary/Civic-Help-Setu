import { describe, it, expect } from 'vitest';
import {
  COMMUNITY_BUDGET_SCENARIOS,
  LEVEL_DEFINITIONS,
  SCENARIO_BY_ID,
} from './communityBudgetScenarios/index.js';
import {
  evaluateSourceFreshness,
  validateAllScenarios,
  validateScenario,
} from '../services/communityBudgetGameService.js';

describe('communityBudgetScenarios data-driven registry', () => {
  it('validates all built-in synthetic ward budget scenarios with zero errors', () => {
    expect(COMMUNITY_BUDGET_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    const summary = validateAllScenarios(COMMUNITY_BUDGET_SCENARIOS);
    expect(summary.valid).toBe(true);
    summary.results.forEach((res) => {
      expect(res.errors).toEqual([]);
    });
  });

  it('ensures unique ids, slugs, levels, and lookup parity', () => {
    const ids = COMMUNITY_BUDGET_SCENARIOS.map((s) => s.id);
    const slugs = COMMUNITY_BUDGET_SCENARIOS.map((s) => s.slug);
    const levels = COMMUNITY_BUDGET_SCENARIOS.map((s) => s.level);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(levels).size).toBe(levels.length);
    expect(LEVEL_DEFINITIONS.length).toBe(COMMUNITY_BUDGET_SCENARIOS.length);

    COMMUNITY_BUDGET_SCENARIOS.forEach((s) => {
      expect(SCENARIO_BY_ID[s.id]).toBe(s);
      expect(s.synthetic).toBe(true);
      expect(s.disclaimer.toLowerCase()).toContain('never');
    });
  });

  it('includes traceable rule metadata and visible stale/unverified warnings in every scenario', () => {
    COMMUNITY_BUDGET_SCENARIOS.forEach((scenario) => {
      const freshness = evaluateSourceFreshness(scenario.ruleSources);
      expect(freshness.some((f) => f.needsWarning)).toBe(true);
      scenario.ruleSources.forEach((src) => {
        expect(src.jurisdiction).toBeTruthy();
        expect(src.sourceVersion).toBeTruthy();
        expect(src.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(src.lastVerifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
    });
  });

  it('rejects non-synthetic or overclaiming scenario definitions', () => {
    const invalid = {
      ...COMMUNITY_BUDGET_SCENARIOS[0],
      synthetic: false,
      summary: 'This provides guaranteed approval and binding municipal order.',
    };
    const res = validateScenario(invalid);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('synthetic: true'))).toBe(true);
  });
});
