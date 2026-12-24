import { describe, expect, it } from 'vitest';
import guide from '../public-library-membership-book-reservation.js';

describe('public-library-membership-book-reservation', () => {
  it('provides a complete, issue-specific guide for issue 4826', () => {
    expect(guide.id).toBe('4826');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('preserves source provenance and avoids unsupported real-time claims', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.publicationDate).toMatch(/date/i);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(JSON.stringify(guide).toLowerCase()).toMatch(/official|authority|institution/);
  });
  it('includes privacy and jurisdiction safeguards', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/password|otp|personal|private|child|credential|sensitive/);
    expect(content).toMatch(/state|district|jurisdiction|branch/);
  });
});
