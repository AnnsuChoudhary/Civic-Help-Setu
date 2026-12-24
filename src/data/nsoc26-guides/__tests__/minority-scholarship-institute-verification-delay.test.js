import { describe, expect, it } from 'vitest';
import guide from '../minority-scholarship-institute-verification-delay.js';

describe('minority-scholarship-institute-verification-delay', () => {
  it('provides a complete, issue-specific guide for issue 4818', () => {
    expect(guide.id).toBe('4818');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('preserves official-source and review-date safeguards', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.publicationDate).toMatch(/date/i);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(guide.sourcePolicy.staleHandling).toMatch(/re-verification/i);
  });
  it('protects sensitive records and avoids unsupported eligibility claims', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/password|otp|private|sensitive|medical|child/);
    expect(content).toMatch(/do not assume|does not|not guarantee|not by itself/);
    expect(guide.jurisdictionNote.length).toBeGreaterThan(30);
  });
});
