import { describe, expect, it } from 'vitest';
import guide from '../board-examination-name-date-of-birth-correction.js';

describe('board-examination-name-date-of-birth-correction', () => {
  it('provides a complete catalogue guide for issue 4829', () => {
    expect(guide.id).toBe('4829');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
  });
  it('keeps claims bounded and protects private records', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/official|authority|institution|board/);
    expect(content).toMatch(/password|otp|credentials|private records|identity/);
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
  });
});
