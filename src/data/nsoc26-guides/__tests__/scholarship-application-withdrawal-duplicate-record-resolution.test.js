import { describe, expect, it } from 'vitest';
import guide from '../scholarship-application-withdrawal-duplicate-record-resolution.js';

describe('scholarship-application-withdrawal-duplicate-record-resolution', () => {
  it('exposes a complete catalogue-compatible guide', () => {
    expect(guide.id).toBe('4864');
    expect(guide.title).toContain('Scholarship Application Withdrawal');
    expect(guide.summary).toBeTruthy();
    expect(guide.jurisdictionNote).toBeTruthy();
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });

  it('does not promise automatic withdrawal or collect credentials', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toContain('does not cancel an application');
    expect(text).toContain('otp');
    expect(text).toContain('do not assume');
  });
});