import { describe, it, expect } from 'vitest';
import TRANSLATION_TOURNAMENT_SCENARIOS, {
  LEVEL_METADATA,
  TRANSLATION_HAZARD_TYPES,
} from './translationTournamentScenarios/index.js';
import {
  summarizeSourceHealth,
  validateScenario,
} from '../services/translationTournamentService.js';

describe('Translation Tournament Scenarios data integrity', () => {
  it('provides three distinct valid scenarios covering all hazard types and levels', () => {
    expect(TRANSLATION_TOURNAMENT_SCENARIOS).toHaveLength(3);
    const hazardTypes = new Set(TRANSLATION_TOURNAMENT_SCENARIOS.map((s) => s.hazardType));
    const levels = new Set(TRANSLATION_TOURNAMENT_SCENARIOS.map((s) => s.level));

    expect(hazardTypes).toEqual(new Set(Object.keys(TRANSLATION_HAZARD_TYPES)));
    expect(levels).toEqual(new Set(Object.keys(LEVEL_METADATA)));

    for (const scenario of TRANSLATION_TOURNAMENT_SCENARIOS) {
      const validation = validateScenario(scenario);
      expect(validation.errors, `Errors in ${scenario.slug}`).toEqual([]);
      expect(validation.valid).toBe(true);
    }
  });

  it('clearly marks synthetic fixtures and avoids real Aadhaar/PAN numbers', () => {
    for (const scenario of TRANSLATION_TOURNAMENT_SCENARIOS) {
      expect(scenario.fictionalNotice.toLowerCase()).toContain('synthetic');
      expect(scenario.jurisdiction.toLowerCase()).toContain('fictional');
      const serialized = JSON.stringify(scenario);
      expect(serialized).not.toMatch(/\b\d{4}\s?\d{4}\s?\d{4}\b/);
      expect(serialized).not.toMatch(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    }
  });

  it('includes verified, stale, and unverified references in every scenario', () => {
    for (const scenario of TRANSLATION_TOURNAMENT_SCENARIOS) {
      const health = summarizeSourceHealth(scenario.officialReferences);
      expect(health.verifiedCount).toBeGreaterThanOrEqual(1);
      expect(health.hasStaleWarning).toBe(true);
      expect(health.hasUnverifiedWarning).toBe(true);
    }
  });
});
