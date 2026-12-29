import { describe, expect, it } from 'vitest';
import guide from './public-toilet-accessibility-maintenance.js';

describe('Public toilet accessibility and maintenance guide', () => {
  it('provides a complete, jurisdiction-aware preparation workflow', () => {
    expect(guide.id).toBe('public-toilet-accessibility-maintenance');
    expect(guide.steps.length).toBeGreaterThanOrEqual(5);
    expect(guide.checklist.length).toBeGreaterThanOrEqual(5);
    expect(guide.workflow.fields.some((field) => field.name === 'localBody')).toBe(true);
    expect(guide.workflow.fields.some((field) => field.name === 'issueCategory')).toBe(true);
    expect(guide.scenarios.length).toBeGreaterThanOrEqual(3);
  });

  it('does not claim live verification or collect identity credentials', () => {
    expect(guide.maintainerVerification.lastVerified).toBeNull();
    expect(guide.maintainerVerification.liveStatusConnected).toBe(false);
    expect(guide.workflow.description).toMatch(/does not submit/i);
    expect(guide.workflow.description).toMatch(/identity/i);
    expect(guide.sourceHints.length).toBeGreaterThanOrEqual(3);
  });
});
