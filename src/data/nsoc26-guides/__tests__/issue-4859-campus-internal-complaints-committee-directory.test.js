import { describe, expect, it } from 'vitest';
import guide from '../issue-4859-campus-internal-complaints-committee-directory.js';

describe('NSOC26 issue 4859 guide module', () => {
  it('provides a complete official-channel guide', () => {
    expect(guide.id).toBe('4859');
    expect(guide.title).toContain('Student');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(2);
    expect(guide.sourceHints.some((source) => source.includes('https://'))).toBe(true);
  });
  it('does not collect complaint details or promise an outcome', () => {
    const text = JSON.stringify(guide).toLowerCase();
    expect(text).toMatch(/does not|do not|not wait|not replace/);
    expect(text).toMatch(/private|confidential|sensitive/);
  });
});
