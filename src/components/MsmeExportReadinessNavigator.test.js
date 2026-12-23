import { describe, expect, it } from 'vitest';
import { calculateReadiness } from './MsmeExportReadinessNavigator.jsx';

describe('calculateReadiness', () => {
  it('starts with no completed areas and exposes priority checks', () => {
    const result = calculateReadiness([]);
    expect(result.completed).toBe(0);
    expect(result.total).toBe(12);
    expect(result.percent).toBe(0);
    expect(result.blockers).toHaveLength(5);
  });

  it('calculates progress and removes completed priority checks', () => {
    const result = calculateReadiness(['hs', 'buyer', 'iec', 'standards', 'payments', 'product']);
    expect(result.completed).toBe(6);
    expect(result.percent).toBe(50);
    expect(result.blockers).toHaveLength(0);
  });

  it('ignores unknown identifiers and counts each known area once', () => {
    const result = calculateReadiness(['product', 'product', 'not-a-step']);
    expect(result.completed).toBe(1);
    expect(result.percent).toBe(8);
  });
});
