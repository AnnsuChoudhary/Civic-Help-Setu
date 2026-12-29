import { describe, expect, it } from 'vitest';
import guide from './student-income-certificate-application.js';

describe('Student income certificate application guide', () => {
  it('includes jurisdiction-aware steps, checklist and education-specific scenarios', () => {
    expect(guide.id).toBe('student-income-certificate-application');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'purpose')).toBe(true);
    expect(guide.workflow.fields.some((field) => field.name === 'incomePeriod')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('keeps application submission and sensitive household data outside the guide', () => {
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
    expect(guide.workflow.description).toMatch(/does not submit/i);
    expect(guide.workflow.description).toMatch(/Aadhaar/i);
    expect(guide.sourceHints.some((source) => source.includes('Revenue Department'))).toBe(true);
  });
});
