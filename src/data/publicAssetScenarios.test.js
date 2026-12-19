import { describe, it, expect } from 'vitest';
import {
  PUBLIC_ASSET_SCENARIOS,
  ASSET_MYSTERY_DOMAINS,
} from './publicAssetScenarios/index.js';
import { validateScenario } from '../services/publicAssetMysteryService.js';

describe('Public Asset Ownership Mystery synthetic scenarios (#3573)', () => {
  it('covers land_building, handover_maintenance, and multi_agency_easement across progressive levels', () => {
    expect(PUBLIC_ASSET_SCENARIOS).toHaveLength(3);
    const domains = PUBLIC_ASSET_SCENARIOS.map((s) => s.domain);
    expect(new Set(domains)).toEqual(
      new Set(['land_building', 'handover_maintenance', 'multi_agency_easement'])
    );
    expect(Object.keys(ASSET_MYSTERY_DOMAINS)).toEqual([
      'land_building',
      'handover_maintenance',
      'multi_agency_easement',
    ]);

    const levels = PUBLIC_ASSET_SCENARIOS.map((s) => s.levelNumber);
    expect(levels).toEqual([1, 2, 3]);
  });

  it('validates every scenario against schema, record types, branching targets, and references', () => {
    const slugs = new Set();
    for (const scenario of PUBLIC_ASSET_SCENARIOS) {
      expect(slugs.has(scenario.slug)).toBe(false);
      slugs.add(scenario.slug);

      const validation = validateScenario(scenario);
      expect(validation.errors, `${scenario.slug} errors`).toEqual([]);
      expect(validation.valid).toBe(true);

      // Fictionality & no-PII checks
      expect(scenario.jurisdiction.toLowerCase()).toMatch(/fictional|synthetic/);
      expect(scenario.fictionalNotice.toLowerCase()).toMatch(/fictional|synthetic/);
      expect(scenario.fictionalNotice.toLowerCase()).toMatch(/aadhaar|pan|otp/);

      // Must include verified, stale, and unverified provenance examples
      const statuses = new Set(scenario.officialReferences.map((r) => r.verificationStatus));
      expect(statuses.has('verified')).toBe(true);
      expect(statuses.has('stale')).toBe(true);
      expect(statuses.has('unverified')).toBe(true);
    }
  });
});
