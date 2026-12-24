import { describe, expect, it } from 'vitest';
import guide from '../digilocker-academic-document-retrieval-mismatch.js';

describe('digilocker-academic-document-retrieval-mismatch', () => {
  it('provides a complete catalogue guide for issue 4833', () => {
    expect(guide.id).toBe('4833');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('keeps claims bounded and protects credentials', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|issuer|institution/);
    expect(content).toMatch(/password|otp|credentials|never disclose/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
  });
});
