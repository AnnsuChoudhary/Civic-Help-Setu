import { describe, it, expect } from 'vitest';
import { HEAT_EQUITY_SCENARIOS } from './heatEquityScenarios';
import {
  computeAggregationBlindSpots,
  loadScenarios,
  summarizeSourceHealth,
  validateScenario,
} from '../services/heatEquityDetectiveService';

describe('heatEquityScenarios registry & data validation', () => {
  it('loads 3 distinct synthetic scenarios covering all levels', () => {
    const scenarios = loadScenarios();
    expect(scenarios.length).toBe(3);

    const slugs = scenarios.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(3);

    const levels = new Set(scenarios.map((s) => s.level));
    expect(levels).toEqual(new Set(['foundational', 'intermediate', 'advanced']));
  });

  it('every scenario passes strict schema, privacy, provenance, and plain-language validation', () => {
    HEAT_EQUITY_SCENARIOS.forEach((scenario) => {
      const validation = validateScenario(scenario);
      expect(validation.errors, `Errors in ${scenario.slug}`).toEqual([]);
      expect(validation.valid).toBe(true);
    });
  });

  it('every scenario produces deterministic aggregation blind spots and missing-resident estimates', () => {
    HEAT_EQUITY_SCENARIOS.forEach((scenario) => {
      const analysis = computeAggregationBlindSpots(scenario);
      expect(analysis.zones.length).toBe(6);
      expect(analysis.blindSpotZones.length).toBeGreaterThanOrEqual(2);
      expect(analysis.totalEstimatedMissing).toBeGreaterThan(1500);
    });
  });

  it('surfaces stale or unverified reference warnings visibly across the scenario pack', () => {
    const healthSummaries = HEAT_EQUITY_SCENARIOS.map((s) =>
      summarizeSourceHealth(s, new Date('2026-12-17'))
    );
    expect(healthSummaries.some((h) => h.hasWarnings)).toBe(true);
  });
});
