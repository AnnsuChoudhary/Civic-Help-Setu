import { describe, expect, it } from 'vitest';
import guide from '../academic-transcript-consolidation-grade-conversion-request.js';

describe('academic-transcript-consolidation-grade-conversion-request', () => {
  it('contains the complete issue-specific workflow', () => {
    expect(guide.id).toBe('4806');
    expect(guide.steps).toHaveLength(6);
    expect(guide.checklist).toHaveLength(6);
    expect(guide.scenarios).toHaveLength(3);
    expect(guide.workflow.fields.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.nextSteps.length).toBeGreaterThanOrEqual(3);
  });
  it('keeps official source freshness and jurisdiction explicit', () => {
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
    expect(guide.sourcePolicy.publicationDate).toMatch(/date/i);
    expect(guide.sourcePolicy.lastVerified).toMatch(/actually checked/i);
    expect(guide.sourcePolicy.staleHandling).toMatch(/expired/i);
    expect(guide.jurisdictionNote.length).toBeGreaterThan(30);
  });
  it('avoids invented eligibility, costs, deadlines and guaranteed outcomes', () => {
    const content = JSON.stringify(guide).toLowerCase();
    expect(content).toMatch(/do not assume|does not|not guarantee|vary by|institution-specific/);
    expect(content).toMatch(/official|authority|institution/);
    expect(content).toMatch(/password|otp|sensitive|private|credentials|personal/);
  });
});
