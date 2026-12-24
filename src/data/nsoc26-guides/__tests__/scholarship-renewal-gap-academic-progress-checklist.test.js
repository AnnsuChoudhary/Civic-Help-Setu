import { describe, expect, it } from 'vitest';
import guide from '../scholarship-renewal-gap-academic-progress-checklist.js';

describe('scholarship-renewal-gap-academic-progress-checklist', () => {
  it('provides a complete, issue-specific guide for issue 4817', () => {
    expect(guide.id).toBe('4817');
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
  it('protects sensitive information and avoids guarantees', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/password|otp|private|sensitive|personal|credential/);
    expect(content).toMatch(/do not assume|does not|not guarantee|not verified/);
  });
});
