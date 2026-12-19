import { describe, it, expect } from 'vitest';
import DATA_INTEROP_SCENARIOS, {
  DATA_VERSION,
  INTEROP_DOMAINS,
  SCENARIO_SCHEMA_VERSION,
} from './dataInteropScenarios/index.js';
import {
  computeMaxPossibleScore,
  validateScenario,
} from '../services/dataInteropQuestService.js';

describe('dataInteropScenarios catalog (#3563)', () => {
  it('includes distinct scenarios for assets, projects, and service requests', () => {
    expect(DATA_INTEROP_SCENARIOS.length).toBeGreaterThanOrEqual(3);
    const domains = new Set(DATA_INTEROP_SCENARIOS.map((s) => s.domain));
    expect(domains).toEqual(new Set(Object.keys(INTEROP_DOMAINS)));
  });

  it('passes reusable schema validation and data versioning checks for every scenario', () => {
    for (const scenario of DATA_INTEROP_SCENARIOS) {
      const result = validateScenario(scenario);
      expect(result.errors, `Validation errors for ${scenario.slug}`).toEqual([]);
      expect(result.valid).toBe(true);
      expect(scenario.schemaVersion).toBe(SCENARIO_SCHEMA_VERSION);
      expect(scenario.dataVersion).toBe(DATA_VERSION);
      expect(computeMaxPossibleScore(scenario)).toBeGreaterThan(0);
    }
  });

  it('clearly labels synthetic non-personal data and provides plain-language variants', () => {
    for (const scenario of DATA_INTEROP_SCENARIOS) {
      expect(scenario.fictionalNotice.toLowerCase()).toMatch(/synthetic|fictional/);
      expect(scenario.plainLanguageTitle).toBeTruthy();
      expect(scenario.plainLanguageSummary).toBeTruthy();
      expect(scenario.plainLanguageProblemStatement).toBeTruthy();
    }
  });

  it('includes verified, stale, and unverified provenance examples across the catalog', () => {
    const statuses = new Set(
      DATA_INTEROP_SCENARIOS.flatMap((sc) =>
        sc.officialReferences.map((ref) => ref.verificationStatus)
      )
    );
    expect(statuses.has('verified')).toBe(true);
    expect(statuses.has('stale')).toBe(true);
    expect(statuses.has('unverified')).toBe(true);
  });
});
