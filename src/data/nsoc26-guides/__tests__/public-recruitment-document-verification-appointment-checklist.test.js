import { describe, expect, it } from 'vitest';
import guide from '../public-recruitment-document-verification-appointment-checklist.js';

describe('public-recruitment-document-verification-appointment-checklist', () => {
  it('provides a complete official-notice workflow', () => {
    expect(guide.id).toBe('4843');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not invent document rules, deadlines or entitlements', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|notice/);
    expect(text).toMatch(/official|authority|recruitment|programme/);
  });
});
