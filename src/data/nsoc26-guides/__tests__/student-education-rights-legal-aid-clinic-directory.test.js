import { describe, expect, it } from 'vitest';
import guide from '../student-education-rights-legal-aid-clinic-directory.js';

describe('student-education-rights-legal-aid-clinic-directory', () => {
  it('exposes a complete guide to the existing NSOC26 catalogue', () => {
    expect(guide.id).toBe('4860');
    expect(guide.title).toBe('[NSOC26][level2][feature] Student Public Legal Aid Clinic and Education Rights Support Directory');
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
