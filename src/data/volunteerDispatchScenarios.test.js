import { describe, it, expect } from 'vitest';
import scenarios from './volunteerDispatchScenarios/index.js';
import {
  loadScenarios,
  summarizeSourceHealth,
  validateScenario,
} from '../services/volunteerDispatchSimulationService.js';

describe('volunteerDispatchScenarios data pack validation', () => {
  it('loads all 3 synthetic civic drive scenarios cleanly with unique slugs', () => {
    const loaded = loadScenarios(scenarios);
    expect(loaded.length).toBe(3);
    const slugs = new Set(loaded.map((s) => s.slug));
    expect(slugs.size).toBe(loaded.length);
  });

  it('passes schema and safety validation for every scenario', () => {
    for (const sc of scenarios) {
      const res = validateScenario(sc);
      expect(res.errors, `Validation errors in ${sc.slug}`).toEqual([]);
      expect(res.valid).toBe(true);
      expect(sc.fictionalNotice).toBeTruthy();
      expect(sc.plainLanguageFictionalNotice).toBeTruthy();
      expect(sc.jurisdiction).toBeTruthy();
      expect(sc.sourceVersion).toBeTruthy();
      expect(sc.effectiveDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('exposes verified, stale, and unverified reference states across the pack', () => {
    const statuses = new Set();
    for (const sc of scenarios) {
      const summary = summarizeSourceHealth(sc);
      for (const detail of summary.details) {
        statuses.add(detail.health.status);
        expect(detail.jurisdiction).toBeTruthy();
        expect(detail.sourceVersion).toBeTruthy();
        expect(detail.effectiveDate).toBeTruthy();
      }
    }
    expect(statuses.has('verified')).toBe(true);
    expect(statuses.has('stale')).toBe(true);
    expect(statuses.has('unverified')).toBe(true);
  });
});
