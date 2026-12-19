import { describe, it, expect } from 'vitest';
import {
  ASSET_TYPES,
  FACILITY_MAINTENANCE_SCENARIOS,
  LEVEL_DEFINITIONS,
  SCENARIO_BY_ID,
} from './facilityMaintenanceScenarios/index.js';
import {
  ASSET_CATEGORIES,
  evaluateSourceFreshness,
  getUnverifiedEvidenceItems,
  validateAllScenarios,
} from '../services/facilityMaintenanceGameService.js';

describe('facilityMaintenanceScenarios data integrity', () => {
  it('validates every scenario against the reusable data-driven schema', () => {
    const result = validateAllScenarios(FACILITY_MAINTENANCE_SCENARIOS);
    expect(result.valid, JSON.stringify(result.results, null, 2)).toBe(true);
    expect(FACILITY_MAINTENANCE_SCENARIOS.length).toBeGreaterThanOrEqual(3);
  });

  it('registers unique IDs, levels, and covers all 4 facility categories in every scenario', () => {
    const ids = FACILITY_MAINTENANCE_SCENARIOS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Object.keys(SCENARIO_BY_ID)).toEqual(ids);
    expect(ASSET_TYPES.map((t) => t.id)).toEqual(ASSET_CATEGORIES);

    FACILITY_MAINTENANCE_SCENARIOS.forEach((scenario, idx) => {
      expect(scenario.level).toBe(idx + 1);
      expect(scenario.synthetic).toBe(true);
      expect(scenario.disclaimer.toLowerCase()).toContain('never a legal determination');
      const typesInScenario = new Set(scenario.facilities.map((f) => f.assetType));
      ASSET_CATEGORIES.forEach((cat) => {
        expect(typesInScenario.has(cat), `${scenario.id} missing ${cat}`).toBe(true);
      });
    });

    expect(LEVEL_DEFINITIONS.length).toBe(FACILITY_MAINTENANCE_SCENARIOS.length);
  });

  it('includes traceable jurisdiction/version/effectiveDate metadata and flags stale/unverified sources', () => {
    FACILITY_MAINTENANCE_SCENARIOS.forEach((scenario) => {
      const freshness = evaluateSourceFreshness(scenario.ruleSources, '2026-12-17');
      expect(freshness.length).toBeGreaterThan(0);
      freshness.forEach((src) => {
        expect(src.jurisdiction).toBeTruthy();
        expect(src.sourceVersion).toBeTruthy();
        expect(src.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
      // Every scenario includes at least one unverified or stale item so players practice spotting them
      const hasFlagged =
        freshness.some((s) => s.needsWarning) || getUnverifiedEvidenceItems(scenario).length > 0;
      expect(hasFlagged).toBe(true);
    });
  });
});
