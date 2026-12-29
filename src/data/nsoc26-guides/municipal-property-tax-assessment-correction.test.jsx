import { describe, expect, it } from 'vitest';
import guide from './municipal-property-tax-assessment-correction.js';

describe('Municipal property tax assessment correction guide', () => {
  it('covers jurisdiction, assessment review and correction preparation', () => {
    expect(guide.id).toBe('municipal-property-tax-assessment-correction');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'assessmentYear')).toBe(true);
    expect(guide.workflow.fields.some((field) => field.name === 'issueType')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('does not claim to calculate an official demand or store property identifiers', () => {
    expect(guide.workflow.description).toMatch(/does not calculate/i);
    expect(guide.workflow.description).toMatch(/property identification numbers/i);
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
  });
});
