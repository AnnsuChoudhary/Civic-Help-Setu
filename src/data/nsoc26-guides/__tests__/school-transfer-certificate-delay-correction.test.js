import { describe, expect, it } from 'vitest';
import guide from '../school-transfer-certificate-delay-correction.js';

describe('school-transfer-certificate-delay-correction', () => {
  it('provides a complete, issue-specific guide for issue 4821', () => {
    expect(guide.id).toBe('4821');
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
