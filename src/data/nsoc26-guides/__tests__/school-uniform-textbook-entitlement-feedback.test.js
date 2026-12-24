import { describe, expect, it } from 'vitest';
import guide from '../school-uniform-textbook-entitlement-feedback.js';

describe('school-uniform-textbook-entitlement-feedback', () => {
  it('provides a complete, issue-specific guide for issue 4823', () => {
    expect(guide.id).toBe('4823');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('preserves official-source review and jurisdiction safeguards', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(guide.sourcePolicy.staleHandling).toMatch(/re-verification/i);
    expect(guide.jurisdictionNote.length).toBeGreaterThan(30);
  });
  it('does not present reports or outcomes as verified facts', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/not assume|do not assume|unverified|not a guarantee|not verified/);
    expect(content).toMatch(/personal|private|student|child|sensitive/);
  });
});
