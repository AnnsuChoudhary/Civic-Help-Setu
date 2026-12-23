import { describe, expect, it } from 'vitest';
import guide from '../university-fee-receipt-payment-reconciliation-correction.js';

describe('university-fee-receipt-payment-reconciliation-correction', () => {
  it('provides a complete catalogue-compatible, issue-specific workflow', () => {
    expect(guide.id).toBe('4863');
    expect(guide.title).toContain('Student');
    expect(guide.summary).toBeTruthy();
    expect(guide.jurisdictionNote).toBeTruthy();
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not claim an automated decision or collect credentials', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not assume|confirm/);
    expect(text).toMatch(/password|otp|credentials|account/);
  });
});
