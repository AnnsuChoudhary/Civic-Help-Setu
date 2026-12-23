import { describe, expect, it } from 'vitest';
import guide from '../public-recruitment-exam-scribe-compensatory-time-request.js';

describe('public-recruitment-exam-scribe-compensatory-time-request', () => {
  it('provides a notice-specific recruitment workflow', () => {
    expect(guide.id).toBe('4841');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not promise an allocation change or accommodation approval', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|not guarantee/);
    expect(text).toMatch(/official|notice|authority/);
  });
});
