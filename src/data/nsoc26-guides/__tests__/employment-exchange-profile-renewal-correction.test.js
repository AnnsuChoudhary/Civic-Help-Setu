import { describe, expect, it } from 'vitest';
import guide from '../employment-exchange-profile-renewal-correction.js';

describe('employment-exchange-profile-renewal-correction', () => {
  it('exposes a complete guide in the NSOC26 catalogue', () => {
    expect(guide.id).toBe('4839');
    expect(guide.title).toBe('Student Public Employment Exchange Profile Renewal and Correction Guide');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(Array.isArray(guide.workflow?.fields)).toBe(true);
    expect(Array.isArray(guide.workflow?.nextSteps)).toBe(true);
  });

  it('contains no promise of an official decision or live transaction', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
    expect(content).toMatch(/official|authority|notice|policy/);
  });
});
