import { describe, it, expect } from 'vitest';
import SCENARIOS from './civicBiasScenarios/index.js';
import {
  BIAS_TYPES,
  computeSubgroupDisparities,
  validateScenario,
} from '../services/civicBiasInvestigationService.js';

describe('civicBiasScenarios catalog', () => {
  it('covers sampling, coverage, and proxy bias across distinct fictional municipalities', () => {
    const biasTypes = new Set(SCENARIOS.map((s) => s.primaryBiasType));
    for (const type of BIAS_TYPES) {
      expect(biasTypes.has(type)).toBe(true);
    }

    const jurisdictions = new Set(SCENARIOS.map((s) => s.jurisdiction));
    expect(jurisdictions.size).toBe(SCENARIOS.length);
  });

  it('ensures every scenario passes validation and contains measurable underrepresentation', () => {
    for (const sc of SCENARIOS) {
      expect(validateScenario(sc)).toEqual([]);
      const primaryDisparities = computeSubgroupDisparities(sc.datasets[0]);
      expect(primaryDisparities.underrepresentedGroups.length).toBeGreaterThanOrEqual(1);
    }
  });
});
