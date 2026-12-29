import { describe, expect, it } from 'vitest';
import guide from './birth-certificate-name-correction.js';

describe('Birth certificate spelling correction guide', () => {
  it('distinguishes correction pathways and includes registrar-specific preparation', () => {
    expect(guide.id).toBe('birth-certificate-name-spelling-correction');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'correctionType')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('does not collect identifying birth-record details or claim to amend records', () => {
    expect(guide.workflow.description).toMatch(/does not amend/i);
    expect(guide.workflow.description).toMatch(/certificate number/i);
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
  });
});
