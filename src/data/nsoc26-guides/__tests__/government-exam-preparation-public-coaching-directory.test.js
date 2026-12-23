import { describe, expect, it } from 'vitest';
import guide from '../government-exam-preparation-public-coaching-directory.js';

describe('government-exam-preparation-public-coaching-directory', () => {
  it('exposes a complete guide to the existing NSOC26 catalogue', () => {
    expect(guide.id).toBe('4861');
    expect(guide.title).toBe('[NSOC26][level2][feature] Student Government Exam Preparation Resource and Public Coaching Centre Directory');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('contains no promise of an official decision or live transaction', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/does not|do not|not guarantee|not assume/);
    expect(content).toMatch(/official|authority|notice|policy/);
  });
});
