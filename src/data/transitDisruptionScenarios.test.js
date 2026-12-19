import { describe, it, expect } from 'vitest';
import {
  TRANSIT_DISRUPTION_SCENARIOS,
  TRANSIT_LEVEL_CATALOG,
  findTransitDisruptionScenario,
  loadTransitDisruptionScenarios,
} from './transitDisruptionScenarios/index.js';
import {
  DATA_SCHEMA_VERSION,
  resolveActiveBranch,
  summarizeSourceHealth,
  validateAllScenarios,
} from '../services/transitDisruptionGameService.js';

describe('transitDisruptionScenarios catalog & schema integrity', () => {
  it('validates every scenario in the catalog against the reusable schema', () => {
    const scenarios = loadTransitDisruptionScenarios();
    expect(scenarios.length).toBe(3);
    expect(TRANSIT_LEVEL_CATALOG.map((l) => l.level)).toEqual([1, 2, 3]);

    const res = validateAllScenarios(scenarios);
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
  });

  it('enforces schemaVersion, synthetic=true, provenance, and unverified/stale flags in every scenario', () => {
    TRANSIT_DISRUPTION_SCENARIOS.forEach((sc) => {
      expect(sc.schemaVersion).toBe(DATA_SCHEMA_VERSION);
      expect(sc.synthetic).toBe(true);
      expect(sc.dataSourceMode).toBe('simulated_offline_fallback');
      expect(sc.jurisdiction).toBeTruthy();
      expect(sc.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const health = summarizeSourceHealth(sc, '2026-12-18');
      expect(health.verifiedCount).toBeGreaterThanOrEqual(2);
      expect(health.unverifiedCount).toBeGreaterThanOrEqual(1);
      expect(health.staleCount).toBeGreaterThanOrEqual(1);
    });
  });

  it('resolves distinct deterministic branches for recommended, high-risk, and unverified routes', () => {
    TRANSIT_DISRUPTION_SCENARIOS.forEach((sc) => {
      const rec = sc.routeOptions.find((r) => r.isRecommended);
      const highRisk = sc.routeOptions.find((r) => r.missedConnectionRisk === 'high');
      const unverified = sc.routeOptions.find((r) => r.isUnverifiedOperator);

      expect(rec).toBeTruthy();
      expect(highRisk).toBeTruthy();
      expect(unverified).toBeTruthy();

      const branchRec = resolveActiveBranch(sc, rec.id);
      const branchHigh = resolveActiveBranch(sc, highRisk.id);
      const branchUnverified = resolveActiveBranch(sc, unverified.id);

      expect(new Set([branchRec.id, branchHigh.id, branchUnverified.id]).size).toBe(3);
    });
  });

  it('finds scenarios by slug and returns null for unknown slugs', () => {
    expect(findTransitDisruptionScenario('suryapur-metro-lift-outage')?.level).toBe(1);
    expect(findTransitDisruptionScenario('nandini-monsoon-bus-diversion')?.level).toBe(2);
    expect(findTransitDisruptionScenario('kaveri-suburban-rail-disruption')?.level).toBe(3);
    expect(findTransitDisruptionScenario('unknown-slug')).toBeNull();
  });
});
