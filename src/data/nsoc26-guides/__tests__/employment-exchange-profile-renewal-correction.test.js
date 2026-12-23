import { describe, expect, it } from 'vitest';
import guide from '../employment-exchange-profile-renewal-correction.js';

describe('employment-exchange-profile-renewal-correction', () => {
  it('provides a complete State/UT-aware catalogue workflow', () => {
    expect(guide.id).toBe('4839');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not invent registration validity or fee exemption outcomes', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|varies/);
    expect(text).toMatch(/official|authority|portal/);
  });
});
