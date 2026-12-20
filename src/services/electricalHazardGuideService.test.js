import { describe, expect, it } from 'vitest';
import {
  buildHazardSummary,
  normalizeHazardDescription,
  normalizeHazardLocation,
} from './electricalHazardGuideService';

describe('electrical hazard guide service', () => {
  it('normalizes approximate location and safe-distance text', () => {
    expect(normalizeHazardLocation('  Near   the  east gate ')).toBe('Near the east gate');
    expect(normalizeHazardDescription('  Visible from pavement  ')).toBe('Visible from pavement');
  });

  it('builds a concise summary without a dispatch promise', () => {
    const summary = buildHazardSummary({
      hazardId: 'exposed-wire',
      location: 'Near market gate',
      description: 'Observed from pavement',
    });
    expect(summary).toContain('Hazard: Exposed conductor or wire');
    expect(summary).toContain('is not dispatching responders');
  });

  it('returns no summary for unknown hazards', () => {
    expect(buildHazardSummary({ hazardId: 'unknown' })).toBeNull();
  });
});
