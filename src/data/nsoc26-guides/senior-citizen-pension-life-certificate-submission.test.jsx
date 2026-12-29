import { describe, expect, it } from 'vitest';
import guide from './senior-citizen-pension-life-certificate-submission.js';

describe('Senior citizen pension life certificate guide', () => {
  it('covers scheme authority, deadline and submission methods', () => {
    expect(guide.id).toBe('senior-citizen-pension-life-certificate-submission');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'schemeType')).toBe(true);
    expect(guide.workflow.fields.some((field) => field.name === 'submissionMethod')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('does not claim to authenticate pensioners or access accounts', () => {
    expect(guide.workflow.description).toMatch(/does not authenticate/i);
    expect(guide.workflow.description).toMatch(/Aadhaar/i);
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
  });
});
