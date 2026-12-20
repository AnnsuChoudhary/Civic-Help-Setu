import { describe, it, expect } from 'vitest';
import WARD_BOUNDARY_SCENARIOS, { LEVEL_CATALOG } from './wardBoundaryScenarios';
import { validateScenario } from '../services/wardBoundarySimulatorService';

describe('wardBoundaryScenarios catalog', () => {
  it('provides three distinct synthetic scenarios covering all three difficulty levels', () => {
    expect(WARD_BOUNDARY_SCENARIOS.length).toBe(3);
    const levels = new Set(WARD_BOUNDARY_SCENARIOS.map((s) => s.level));
    LEVEL_CATALOG.forEach((lvl) => {
      expect(levels.has(lvl.id)).toBe(true);
    });
  });

  it('validates every scenario pack against schema, branching, map, and provenance rules', () => {
    WARD_BOUNDARY_SCENARIOS.forEach((scenario) => {
      const result = validateScenario(scenario);
      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
      expect(scenario.isSynthetic).toBe(true);
      expect(scenario.plainTitle).toBeTruthy();
      expect(scenario.plainSummary).toBeTruthy();
      expect(scenario.mapComparison.beforeWards.length).toBeGreaterThan(0);
      expect(scenario.mapComparison.afterWards.length).toBeGreaterThan(0);
      expect(scenario.mapComparison.blocks.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('covers all four municipal service domains in every scenario map', () => {
    WARD_BOUNDARY_SCENARIOS.forEach((scenario) => {
      scenario.mapComparison.blocks.forEach((blk) => {
        expect(blk.beforeServices).toHaveProperty('jurisdiction');
        expect(blk.beforeServices).toHaveProperty('polling');
        expect(blk.beforeServices).toHaveProperty('waste');
        expect(blk.beforeServices).toHaveProperty('grievance');
        expect(blk.afterServices).toHaveProperty('jurisdiction');
        expect(blk.afterServices).toHaveProperty('polling');
        expect(blk.afterServices).toHaveProperty('waste');
        expect(blk.afterServices).toHaveProperty('grievance');
      });
    });
  });

  it('includes both verified and unverified/stale scenarios for provenance testing', () => {
    const statuses = WARD_BOUNDARY_SCENARIOS.map((s) => s.verificationStatus);
    expect(statuses).toContain('verified');
    expect(statuses).toContain('unverified');
  });
});
