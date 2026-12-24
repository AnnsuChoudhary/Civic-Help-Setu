import { describe, expect, it } from 'vitest';
import guide from '../government-internship-attendance-dispute-leave-rules.js';

describe('government-internship-attendance-dispute-leave-rules', () => {
  it('provides an issue-specific internship workflow', () => {
    expect(guide.id).toBe('4845');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('avoids inventing certificate or attendance entitlements', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|varies/);
    expect(text).toMatch(/official|programme|host/);
  });
});
