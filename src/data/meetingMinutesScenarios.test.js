import { describe, it, expect } from 'vitest';
import {
  MEETING_MINUTES_SCENARIOS,
  SCENARIO_BY_ID,
  getScenarioById,
} from './meetingMinutesScenarios/index.js';
import {
  RECORD_TYPE_IDS,
  evaluateSourceFreshness,
  validateAllScenarios,
} from '../services/meetingMinutesSchemas.js';

describe('meetingMinutesScenarios dataset', () => {
  it('passes full schema validation across all 4 levels', () => {
    expect(MEETING_MINUTES_SCENARIOS.length).toBe(4);
    const result = validateAllScenarios(MEETING_MINUTES_SCENARIOS);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('covers all 4 meeting record types and exposes provenance flags in every level', () => {
    const refDate = new Date('2026-12-19T00:00:00Z');
    MEETING_MINUTES_SCENARIOS.forEach((sc) => {
      expect(sc.synthetic).toBe(true);
      expect(sc.syntheticCaseRef.startsWith('DEMO-MIN-')).toBe(true);
      expect(SCENARIO_BY_ID[sc.id]).toBe(sc);
      expect(getScenarioById(sc.id)).toBe(sc);

      const types = new Set(sc.records.map((r) => r.recordType));
      RECORD_TYPE_IDS.forEach((rt) => expect(types.has(rt)).toBe(true));

      const flagged = sc.officialSources.filter(
        (src) => evaluateSourceFreshness(src, refDate).isFlagged
      );
      expect(flagged.length).toBeGreaterThan(0);
    });

    expect(getScenarioById('does-not-exist')).toBeNull();
  });
});
