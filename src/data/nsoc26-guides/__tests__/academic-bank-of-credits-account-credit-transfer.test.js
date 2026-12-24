import { describe, expect, it } from 'vitest';
import guide from '../academic-bank-of-credits-account-credit-transfer.js';

describe('academic-bank-of-credits-account-credit-transfer', () => {
  it('provides a complete catalogue guide for issue 4832', () => {
    expect(guide.id).toBe('4832');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('keeps claims bounded and protects credentials', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|institution/);
    expect(content).toMatch(/password|otp|credentials|do not share/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
  });
});
