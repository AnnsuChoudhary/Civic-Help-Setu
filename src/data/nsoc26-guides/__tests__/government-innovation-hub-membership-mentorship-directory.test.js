import { describe, expect, it } from 'vitest';
import guide from '../government-innovation-hub-membership-mentorship-directory.js';

describe('government-innovation-hub-membership-mentorship-directory', () => {
  it('provides an issue-specific catalogue workflow', () => {
    expect(guide.id).toBe('4849');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not promise access, funding or selection', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|not guarantee/);
    expect(text).toMatch(/official|programme|policy/);
  });
});
