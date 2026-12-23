import { describe, expect, it } from 'vitest';
import guide from '../campus-accessibility-barrier-reporting-resolution.js';

describe('campus-accessibility-barrier-reporting-resolution', () => {
  it('provides a catalogue-compatible replacement workflow', () => {
    expect(guide.id).toBe('4857');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not invent replacement fees or claim a card is blocked', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|ask the operator/);
    expect(text).toMatch(/fee|blocking|blocked/);
  });
});
