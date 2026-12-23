import { describe, expect, it } from 'vitest';
import guide from '../government-recruitment-application-fee-exemption-evidence.js';

describe('government-recruitment-application-fee-exemption-evidence', () => {
  it('exposes a complete guide to the existing NSOC26 catalogue', () => {
    expect(guide.id).toBe('4840');
    expect(guide.title).toBe('[NSOC26][level2][feature] Student Government Job Application Fee Exemption Evidence Guide');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('contains no promise of an official decision or live transaction', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
    expect(content).toMatch(/official|authority|notice|policy/);
  });
});
