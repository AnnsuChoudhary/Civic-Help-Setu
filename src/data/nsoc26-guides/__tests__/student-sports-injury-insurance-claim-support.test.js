import { describe, expect, it } from 'vitest';
import guide from '../student-sports-injury-insurance-claim-support.js';

describe('student-sports-injury-insurance-claim-support', () => {
  it('provides an issue-specific catalogue workflow', () => {
    expect(guide.id).toBe('4854');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not promise coverage, selection or real-time availability', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|not promise/);
    expect(text).toMatch(/official|policy|notice/);
  });
});
