import { describe, expect, it } from 'vitest';
import guide from '../issue-4860-student-legal-aid-education-rights-directory.js';

describe('NSOC26 issue 4860 guide module', () => {
  it('provides a catalogue-compatible, jurisdiction-aware workflow', () => {
    expect(guide.id).toBe('4860');
    expect(guide.title).toContain('Student');
    expect(guide.summary).toBeTruthy();
    expect(guide.jurisdictionNote).toBeTruthy();
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('clearly states the limits of the guide and privacy safeguards', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/not legal advice|does not|do not|not assume/);
    expect(text).toMatch(/password|otp|credentials|personal data/);
  });
});
