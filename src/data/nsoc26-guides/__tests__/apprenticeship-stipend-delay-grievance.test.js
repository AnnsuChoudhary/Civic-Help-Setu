import { describe, expect, it } from 'vitest';
import guide from '../apprenticeship-stipend-delay-grievance.js';

describe('apprenticeship-stipend-delay-grievance', () => {
  it('provides a complete issue-specific catalogue guide', () => {
    expect(guide.id).toBe('4835');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('does not request credentials or claim guaranteed payment', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/password|otp|bank credentials/);
    expect(content).toMatch(/does not|do not|not assume|not guarantee/);
  });
});
