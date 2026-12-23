import { describe, expect, it } from 'vitest';
import guide from '../government-student-counselling-career-guidance-appointments.js';

describe('government-student-counselling-career-guidance-appointments', () => {
  it('provides a complete, issue-specific guide for issue 4813', () => {
    expect(guide.id).toBe('4813');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('preserves source review and jurisdiction safeguards', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(guide.sourcePolicy.staleHandling).toMatch(/re-verification/i);
    expect(guide.jurisdictionNote.length).toBeGreaterThan(30);
  });
  it('does not invent availability or present reports as verified outcomes', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/not assume|do not assume|not guarantee|not verified|not a verified/);
    expect(content).toMatch(/official|authority|institution/);
  });
});
