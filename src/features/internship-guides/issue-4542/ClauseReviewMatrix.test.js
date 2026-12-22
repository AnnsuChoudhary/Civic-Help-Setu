import { describe, expect, it } from 'vitest';
import { getClauseSummary } from './ClauseReviewMatrix';

describe('agreement clause review matrix', () => {
  it('starts with every clause area unreviewed', () => {
    expect(getClauseSummary([])).toEqual({ total: 12, reviewed: 0, remaining: 12, percent: 0 });
  });
  it('counts only known clause identifiers', () => {
    expect(getClauseSummary(['bond', 'stipend', 'unknown'])).toEqual({ total: 12, reviewed: 2, remaining: 10, percent: 17 });
  });
  it('reports complete review when all known clauses are marked', () => {
    const ids = ['duration','bond','training','deposit','notice','stipend','hours','role','ip','confidentiality','noncompete','disputes'];
    expect(getClauseSummary(ids)).toEqual({ total: 12, reviewed: 12, remaining: 0, percent: 100 });
  });
});

describe('clause review summary edge cases', () => {
  it('does not count duplicate review identifiers twice', () => {
    expect(getClauseSummary(['bond', 'bond', 'training'])).toEqual({
      total: 12, reviewed: 2, remaining: 10, percent: 17
    });
  });

  it('does not allow unknown identifiers to inflate progress', () => {
    expect(getClauseSummary(['made-up-clause', 'another-unknown'])).toEqual({
      total: 12, reviewed: 0, remaining: 12, percent: 0
    });
  });

  it('keeps the remaining count non-negative for an over-complete input', () => {
    const ids = ['duration', 'bond', 'training', 'deposit', 'notice', 'stipend',
      'hours', 'role', 'ip', 'confidentiality', 'noncompete', 'disputes', 'unknown'];
    expect(getClauseSummary(ids).remaining).toBe(0);
  });
});
