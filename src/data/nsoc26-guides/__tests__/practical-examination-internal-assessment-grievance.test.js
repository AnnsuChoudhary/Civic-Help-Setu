import { describe, expect, it } from 'vitest';
import guide from '../practical-examination-internal-assessment-grievance.js';

describe('practical-examination-internal-assessment-grievance', () => {
  it('provides a complete catalogue guide for issue 4830', () => {
    expect(guide.id).toBe('4830');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('keeps claims bounded and protects private records', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|institution|board/);
    expect(content).toMatch(/password|otp|credentials|private records|identity/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
  });
});
