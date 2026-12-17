import { describe, it, expect } from 'vitest';
import { IMPACT_EVALUATION_SCENARIOS } from './impactEvaluationScenarios';
import { loadScenarios, validateScenario } from '../services/civicImpactEvaluationService';

describe('impactEvaluationScenarios registry & schema validation', () => {
  it('loads at least 3 synthetic scenarios with unique slugs and valid schemas', () => {
    const loaded = loadScenarios();
    expect(loaded.length).toBeGreaterThanOrEqual(3);
    expect(loaded.length).toBe(IMPACT_EVALUATION_SCENARIOS.length);

    const slugs = new Set(loaded.map((s) => s.slug));
    expect(slugs.size).toBe(loaded.length);

    loaded.forEach((sc) => {
      expect(validateScenario(sc)).toEqual([]);
      expect(sc.fictionalNotice.toLowerCase()).toContain('synthetic');
    });
  });
});
