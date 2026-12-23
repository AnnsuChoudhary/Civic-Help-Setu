import { describe, expect, it } from 'vitest';
import guide from '../public-laboratory-safety-induction-equipment-booking.js';

describe('public-laboratory-safety-induction-equipment-booking', () => {
  it('provides a complete safety or research approval workflow', () => {
    expect(guide.id).toBe('4848');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not imply access or research approval is automatic', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/do not|does not|wait for|before beginning/);
    expect(text).toMatch(/official|supervisor|committee|authorisation/);
  });
});
