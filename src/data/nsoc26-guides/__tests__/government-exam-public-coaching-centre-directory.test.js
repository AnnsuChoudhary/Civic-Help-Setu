import { describe, expect, it } from 'vitest';
import guide from '../government-exam-public-coaching-centre-directory.js';

describe('government-exam-public-coaching-centre-directory', () => {
  it('provides a catalogue-compatible, jurisdiction-aware workflow', () => {
    expect(guide.id).toBe('4861');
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
