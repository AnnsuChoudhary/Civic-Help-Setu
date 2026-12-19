import { describe, it, expect } from 'vitest';
import { ETHICS_SCENARIOS, ETHICS_SCHEMA_VERSION } from './civicEthicsScenarios';
import { validateScenario, summarizeSourceHealth } from '../services/civicEthicsService';

describe('civicEthicsScenarios dataset', () => {
  it('provides multiple valid synthetic levels with unique ids and slugs', () => {
    expect(ETHICS_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    const ids = new Set(ETHICS_SCENARIOS.map((s) => s.id));
    const slugs = new Set(ETHICS_SCENARIOS.map((s) => s.slug));
    expect(ids.size).toBe(ETHICS_SCENARIOS.length);
    expect(slugs.size).toBe(ETHICS_SCENARIOS.length);

    ETHICS_SCENARIOS.forEach((scenario) => {
      expect(scenario.schemaVersion).toBe(ETHICS_SCHEMA_VERSION);
      expect(scenario.synthetic).toBe(true);
      const result = validateScenario(scenario);
      expect(result.errors, `Errors in ${scenario.id}`).toEqual([]);
      expect(result.valid).toBe(true);
    });
  });

  it('includes traceable provenance with stale or unverified flags surfaced', () => {
    const allSources = ETHICS_SCENARIOS.flatMap((s) => s.sources);
    const health = summarizeSourceHealth(allSources, new Date('2026-12-01T00:00:00Z'));
    expect(health.total).toBeGreaterThanOrEqual(6);
    expect(health.verified).toBeGreaterThanOrEqual(1);
    expect(health.stale + health.unverified).toBeGreaterThanOrEqual(1);
  });
});
