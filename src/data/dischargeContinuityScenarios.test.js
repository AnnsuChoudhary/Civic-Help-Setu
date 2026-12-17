import { describe, it, expect } from 'vitest';
import {
  DISCHARGE_CONTINUITY_SCENARIOS,
  DISCHARGE_SCENARIO_LEVELS,
} from './dischargeContinuityScenarios/index.js';
import {
  detectProhibitedPersonalInput,
  summarizeSourceHealth,
  validateScenarioSchema,
} from '../services/dischargeContinuitySimulatorService.js';

describe('dischargeContinuityScenarios catalog', () => {
  it('defines at least 3 scenarios covering foundational, intermediate, and advanced levels', () => {
    expect(DISCHARGE_CONTINUITY_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    const levels = new Set(DISCHARGE_CONTINUITY_SCENARIOS.map((s) => s.level));
    DISCHARGE_SCENARIO_LEVELS.forEach((lvl) => {
      expect(levels.has(lvl.id)).toBe(true);
    });
  });

  it('passes strict schema validation and has unique slugs and IDs', () => {
    const slugs = new Set();
    const ids = new Set();
    DISCHARGE_CONTINUITY_SCENARIOS.forEach((scenario) => {
      const res = validateScenarioSchema(scenario);
      expect(res.errors, `${scenario.slug}: ${res.errors.join('; ')}`).toEqual([]);
      expect(res.valid).toBe(true);
      expect(slugs.has(scenario.slug)).toBe(false);
      expect(ids.has(scenario.id)).toBe(false);
      slugs.add(scenario.slug);
      ids.add(scenario.id);
    });
  });

  it('marks every scenario as fictional with zero real PII/credentials and includes plain-language text', () => {
    DISCHARGE_CONTINUITY_SCENARIOS.forEach((scenario) => {
      expect(scenario.fictional).toBe(true);
      expect(scenario.syntheticPatientProfile.containsRealPii).toBe(false);
      expect(scenario.plainTitle).toBeTruthy();
      expect(scenario.plainSummary).toBeTruthy();

      const serialized = JSON.stringify(scenario);
      const guard = detectProhibitedPersonalInput(serialized);
      expect(guard.blocked, `Prohibited pattern in ${scenario.slug}: ${guard.reason}`).toBe(false);
    });
  });

  it('includes jurisdiction, version, effectiveDate, and visibly flags unverified/stale sources', () => {
    let totalUnverified = 0;
    let totalStale = 0;

    DISCHARGE_CONTINUITY_SCENARIOS.forEach((scenario) => {
      expect(scenario.jurisdiction).toBeTruthy();
      expect(scenario.sourceVersion).toBeTruthy();
      expect(scenario.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      const health = summarizeSourceHealth(scenario, '2026-12-17');
      expect(health.total).toBeGreaterThan(0);
      totalUnverified += health.unverifiedCount;
      totalStale += health.staleCount;
    });

    expect(totalUnverified).toBeGreaterThan(0);
    expect(totalStale).toBeGreaterThan(0);
  });
});
