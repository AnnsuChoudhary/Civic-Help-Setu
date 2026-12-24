import { describe, expect, it } from 'vitest';
import guide from '../public-research-fellowship-joining-nonjoining-reporting.js';

describe('public-research-fellowship-joining-nonjoining-reporting', () => {
  it('provides a complete, issue-specific guide for issue 4809', () => {
    expect(guide.id).toBe('4809');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('preserves scheme-specific source and review safeguards', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(guide.sourcePolicy.jurisdiction).toMatch(/scheme|institution/i);
    expect(guide.jurisdictionNote.length).toBeGreaterThan(30);
  });
  it('avoids invented thresholds, guarantees and sensitive data collection', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/do not assume|does not|not guarantee|scheme-specific|sanction letter/);
    expect(content).toMatch(/password|otp|private|sensitive|personal|bank/);
  });
});
