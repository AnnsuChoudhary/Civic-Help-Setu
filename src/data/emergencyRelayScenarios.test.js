import { describe, it, expect } from 'vitest';
import {
  EMERGENCY_RELAY_SCENARIOS,
  LEVEL_DEFINITIONS,
  RELAY_CHANNELS,
  findEmergencyRelayScenario,
  loadEmergencyRelayScenarios,
} from './emergencyRelayScenarios/index.js';
import {
  REQUIRED_RELAY_CHANNELS,
  evaluateSourceFreshness,
  validateAllScenarios,
} from '../services/emergencyRelayGameService.js';

describe('emergencyRelayScenarios registry & data validation', () => {
  it('loads 3 synthetic multi-level scenarios with unique slugs and all 4 relay channels', () => {
    const scenarios = loadEmergencyRelayScenarios();
    expect(scenarios.length).toBe(3);
    expect(LEVEL_DEFINITIONS.map((l) => l.level)).toEqual([1, 2, 3]);
    expect(RELAY_CHANNELS.map((c) => c.id)).toEqual(REQUIRED_RELAY_CHANNELS);

    const validation = validateAllScenarios(scenarios);
    expect(validation.errors).toEqual([]);
    expect(validation.valid).toBe(true);
  });

  it('finds scenarios by id or slug and returns null for unknown ids', () => {
    const first = EMERGENCY_RELAY_SCENARIOS[0];
    expect(findEmergencyRelayScenario(first.slug)?.id).toBe(first.id);
    expect(findEmergencyRelayScenario(first.id)?.slug).toBe(first.slug);
    expect(findEmergencyRelayScenario('non-existent-drill')).toBeNull();
    expect(findEmergencyRelayScenario('')).toBeNull();
  });

  it('includes traceable versioned rule sources plus explicit unverified/stale references', () => {
    const scenarios = loadEmergencyRelayScenarios();
    scenarios.forEach((sc) => {
      expect(sc.synthetic).toBe(true);
      expect(sc.simulationNotice).toContain('SIMULATION ONLY');
      const freshnessList = sc.ruleSources.map((src) =>
        evaluateSourceFreshness(src, '2026-12-17')
      );
      expect(freshnessList.some((f) => f.isVerified && !f.isStale)).toBe(true);
      expect(freshnessList.some((f) => f.isUnverified || f.isStale)).toBe(true);
    });
  });
});
