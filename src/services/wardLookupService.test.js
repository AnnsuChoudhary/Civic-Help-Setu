import { describe, expect, it } from 'vitest';
import {
  createWardLookupFixture,
  normalizeLocalityQuery,
  resolveFixtureLocation,
  sanitizeCoordinate,
} from './wardLookupService';

describe('ward lookup fixtures', () => {
  it('normalizes locality input and rejects unsafe coordinate values', () => {
    expect(normalizeLocalityQuery('  North   Test  ')).toBe('North Test');
    expect(sanitizeCoordinate('28.6105', -90, 90)).toBe(28.6105);
    expect(sanitizeCoordinate('91', -90, 90)).toBeNull();
    expect(sanitizeCoordinate('', -90, 90)).toBeNull();
  });

  it('resolves a point in the synthetic north fixture', () => {
    const result = resolveFixtureLocation(createWardLookupFixture(), 28.6105, 77.2005, 5);
    expect(result.status).toBe('confident');
    expect(result.candidates[0].wardId).toBe('WARD-N');
  });

  it('returns ambiguous or unavailable states instead of a public claim', () => {
    const registry = createWardLookupFixture();
    const ambiguous = resolveFixtureLocation(registry, 28.608, 77.203, 100);
    expect(['ambiguous', 'overlap', 'no_match']).toContain(ambiguous.status);
    expect(ambiguous.advisory).toBe(true);
  });
});
