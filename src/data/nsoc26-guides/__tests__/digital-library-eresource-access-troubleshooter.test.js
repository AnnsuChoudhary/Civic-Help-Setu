import { describe, expect, it } from 'vitest';
import guide from '../digital-library-eresource-access-troubleshooter.js';

describe('digital-library-eresource-access-troubleshooter', () => {
  it('provides a complete catalogue guide for issue 4827', () => {
    expect(guide.id).toBe('4827');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('protects credentials and avoids unsupported access claims', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|institution|platform/);
    expect(content).toMatch(/password|otp|credentials|never share/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
  });
});
