import { describe, it, expect } from 'vitest';
import {
  LEVEL_DEFINITIONS,
  NOISE_EVIDENCE_LAB_SCENARIOS,
  SCENARIO_BY_ID,
} from './noiseEvidenceLabScenarios/index.js';
import {
  DATA_VERSION,
  SCHEMA_VERSION,
  evaluateSourceFreshness,
  validateAllScenarios,
  validateScenario,
} from '../services/noiseEvidenceLabService.js';

describe('noiseEvidenceLabScenarios data & schema integrity', () => {
  it('defines 3 unique synthetic scenario levels matching current schemaVersion and dataVersion', () => {
    expect(NOISE_EVIDENCE_LAB_SCENARIOS).toHaveLength(3);
    expect(LEVEL_DEFINITIONS.map((l) => l.level)).toEqual([1, 2, 3]);
    expect(Object.keys(SCENARIO_BY_ID)).toHaveLength(3);

    NOISE_EVIDENCE_LAB_SCENARIOS.forEach((sc) => {
      expect(sc.synthetic).toBe(true);
      expect(sc.schemaVersion).toBe(SCHEMA_VERSION);
      expect(sc.dataVersion).toBe(DATA_VERSION);
    });
  });

  it('passes validateAllScenarios without errors', () => {
    const summary = validateAllScenarios(NOISE_EVIDENCE_LAB_SCENARIOS);
    expect(summary.errors).toEqual([]);
    expect(summary.valid).toBe(true);
    NOISE_EVIDENCE_LAB_SCENARIOS.forEach((sc) => {
      expect(validateScenario(sc).valid).toBe(true);
    });
  });

  it('includes both verified official sources and flagged stale/unverified examples with plain-language copy', () => {
    NOISE_EVIDENCE_LAB_SCENARIOS.forEach((sc) => {
      const evaluated = sc.ruleSources.map((src) => evaluateSourceFreshness(src));
      expect(evaluated.some((e) => e.isVerified && !e.isStale)).toBe(true);
      expect(evaluated.some((e) => !e.isVerified || e.isStale)).toBe(true);
      expect(sc.plainTitle).toBeTruthy();
      expect(sc.plainSummary).toBeTruthy();
      expect(Array.isArray(sc.safetyChecklist) && sc.safetyChecklist.length >= 3).toBe(true);
    });
  });
});
