import { describe, expect, it } from 'vitest';
import guide from '../issue-4853-government-sports-trial-registration-tracker.js';

describe('NSOC26 issue 4853 guide module', () => {
  it('provides an issue-specific catalogue workflow', () => {
    expect(guide.id).toBe('4853');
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
