import { describe, it, expect } from 'vitest';
import {
  SUPPLY_CHAIN_LEVEL_CATALOG,
  SUPPLY_CHAIN_SCENARIOS,
  findSupplyChainScenario,
  loadSupplyChainScenarios,
} from './supplyChainResilienceScenarios/index.js';
import {
  SCENARIO_SCHEMA_FIELDS,
  SUPPLY_DOMAINS,
} from './supplyChainResilienceScenarios/schemas.js';
import {
  summarizeSourceHealth,
  validateAllScenarios,
} from '../services/supplyChainResilienceService.js';

describe('supplyChainResilienceScenarios catalog (#3556)', () => {
  it('loads 3 progressive synthetic scenarios covering water, medicine, and sanitation', () => {
    const scenarios = loadSupplyChainScenarios();
    expect(scenarios).toHaveLength(3);
    expect(SUPPLY_CHAIN_LEVEL_CATALOG).toHaveLength(3);

    const domains = new Set(scenarios.map((s) => s.domain));
    expect(domains).toEqual(
      new Set([SUPPLY_DOMAINS.WATER, SUPPLY_DOMAINS.MEDICINE, SUPPLY_DOMAINS.SANITATION])
    );

    const levels = scenarios.map((s) => s.level);
    expect(levels).toEqual([1, 2, 3]);
  });

  it('passes full schema, uniqueness, non-clinical, and anti-overclaim validation', () => {
    const result = validateAllScenarios(SUPPLY_CHAIN_SCENARIOS);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(SCENARIO_SCHEMA_FIELDS.length).toBeGreaterThan(10);
  });

  it('resolves scenarios by both id and slug cleanly', () => {
    for (const scenario of SUPPLY_CHAIN_SCENARIOS) {
      expect(findSupplyChainScenario(scenario.id)?.slug).toBe(scenario.slug);
      expect(findSupplyChainScenario(scenario.slug)?.id).toBe(scenario.id);
    }
    expect(findSupplyChainScenario('does-not-exist')).toBeNull();
  });

  it('flags both unverified claims and stale >180-day advisories in provenance health', () => {
    for (const scenario of SUPPLY_CHAIN_SCENARIOS) {
      const health = summarizeSourceHealth(scenario, '2026-12-19');
      expect(health.hasWarnings).toBe(true);
      expect(health.unverifiedCount).toBeGreaterThanOrEqual(1);
      expect(health.staleCount).toBeGreaterThanOrEqual(1);
    }
  });
});
