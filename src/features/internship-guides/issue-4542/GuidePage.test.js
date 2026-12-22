import { describe, expect, it } from 'vitest';
import guide from './config';
import { buildFollowUpDraft, getProgress } from './GuidePage';

describe('issue guide configuration', () => {
  it('identifies the requested issue and title', () => {
    expect(guide.issue).toBe(4542);
    expect(guide.title).toBe("Internship Agreement and Unfair Bond Clause Explainer");
    expect(guide.steps.length).toBeGreaterThanOrEqual(8);
  });
  it('includes evidence, questions, cautions and actionable next steps', () => {
    expect(guide.evidence.length).toBeGreaterThanOrEqual(4);
    expect(guide.questions.length).toBeGreaterThanOrEqual(4);
    expect(guide.cautions.length).toBeGreaterThanOrEqual(3);
    expect(guide.actions.length).toBeGreaterThanOrEqual(3);
  });
  it('uses HTTPS official starting points with jurisdiction labels', () => {
    expect(guide.sources.length).toBeGreaterThanOrEqual(2);
    guide.sources.forEach((source) => {
      expect(new URL(source.url).protocol).toBe('https:');
      expect(source.scope).toContain('India');
    });
  });
});
describe('checklist progress calculations', () => {
  it('counts only known completed checklist steps', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(getProgress(items, ['a', 'c', 'unknown'])).toEqual({ total: 3, done: 2, percent: 67 });
  });
  it('handles an empty checklist without dividing by zero', () => {
    expect(getProgress([], [])).toEqual({ total: 0, done: 0, percent: 0 });
  });
});
describe('follow-up message builder', () => {
  it('uses neutral language and does not invent missing details', () => {
    const result = buildFollowUpDraft({ role: '', dates: '', reference: '', request: '' });
    expect(result).toContain('Not specified');
    expect(result).toContain('Please acknowledge receipt');
    expect(result).not.toContain('A legal violation has occurred');
  });
  it('includes supplied context without requiring private account details', () => {
    const result = buildFollowUpDraft({
      role: 'Student placement', dates: 'June to July',
      reference: 'TICKET-12', request: 'Please confirm the next step.'
    });
    expect(result).toContain('Student placement');
    expect(result).toContain('TICKET-12');
    expect(result).toContain('Please confirm the next step.');
  });
});
