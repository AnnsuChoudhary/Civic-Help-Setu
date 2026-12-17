import { describe, it, expect } from 'vitest';
import {
  POLLUTION_EVIDENCE_SCENARIOS,
  OBSERVATION_DOMAINS,
} from './pollutionEvidenceScenarios/index.js';
import { validateScenario } from '../services/pollutionEvidenceQuestService.js';

describe('Pollution Evidence Quest synthetic scenarios (#3574)', () => {
  it('covers air, water, and noise observation domains across progressive levels', () => {
    expect(POLLUTION_EVIDENCE_SCENARIOS).toHaveLength(3);
    const domains = POLLUTION_EVIDENCE_SCENARIOS.map((s) => s.domain);
    expect(new Set(domains)).toEqual(new Set(['air', 'water', 'noise']));
    expect(Object.keys(OBSERVATION_DOMAINS)).toEqual(['air', 'water', 'noise']);

    const levels = POLLUTION_EVIDENCE_SCENARIOS.map((s) => s.levelNumber);
    expect(levels).toEqual([1, 2, 3]);
  });

  it('validates every scenario against schema, branching targets, metadata, and references', () => {
    const slugs = new Set();
    for (const scenario of POLLUTION_EVIDENCE_SCENARIOS) {
      expect(slugs.has(scenario.slug)).toBe(false);
      slugs.add(scenario.slug);

      const validation = validateScenario(scenario);
      expect(validation.errors, `${scenario.slug} errors`).toEqual([]);
      expect(validation.valid).toBe(true);

      // Fictionality & no-PII checks
      expect(scenario.jurisdiction.toLowerCase()).toMatch(/fictional|synthetic/);
      expect(scenario.fictionalNotice.toLowerCase()).toMatch(/fictional|synthetic/);
      expect(scenario.fictionalNotice.toLowerCase()).toMatch(/otp|aadhaar|pan|id/);

      // Must include both verified and stale/unverified reference states
      const statuses = new Set(scenario.officialReferences.map((r) => r.verificationStatus));
      expect(statuses.has('verified')).toBe(true);
      expect(statuses.has('stale')).toBe(true);
      expect(statuses.has('unverified')).toBe(true);
    }
  });
});
