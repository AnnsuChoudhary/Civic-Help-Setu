import { describe, expect, it } from 'vitest';
import guide from '../student-patent-filing-assistance-ip-cell-directory.js';

describe('student-patent-filing-assistance-ip-cell-directory', () => {
  it('provides a complete catalogue-compatible support guide', () => {
    expect(guide.id).toBe('4851');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('states professional and privacy boundaries', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/not|does not|do not/);
    expect(text).toMatch(/official|professional|private|confidential/);
  });
});
