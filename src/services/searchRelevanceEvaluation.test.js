import { describe, expect, it } from 'vitest';
import { SEARCH_RELEVANCE_CASES, evaluateSearchRelevance, formatEvaluationReport } from './searchRelevanceEvaluation.js';

describe('search relevance evaluation', () => {
  it('uses the production ranking API with its filter-object signature', () => {
    const services = [
      { id: 'birth-certificate', name: 'Birth Certificate', shortDescription: 'Register a birth', category: 'Certificates', department: 'Registrar' },
      { id: 'trade-licence', name: 'Trade Licence', shortDescription: 'Business permission', category: 'Business', department: 'Municipal' },
    ];
    const report = evaluateSearchRelevance(services, [{ query: 'birth certificate', relevantIds: ['birth-certificate'] }]);
    expect(report.rows[0].returned[0]).toBe('birth-certificate');
    expect(report.meanReciprocalRank).toBe(1);
  });

  it('calculates precision, recall, reciprocal rank and nDCG at the requested cutoff', () => {
    const report = evaluateSearchRelevance([], [{ query: 'pension', relevantIds: ['pension', 'benefit'] }], {
      k: 3,
      search: () => [{ id: 'other' }, { id: 'pension' }, { id: 'benefit' }],
    });
    expect(report.meanPrecisionAtK).toBeCloseTo(2 / 3);
    expect(report.meanRecallAtK).toBe(1);
    expect(report.meanReciprocalRank).toBe(0.5);
    expect(report.meanNdcgAtK).toBeGreaterThan(0.8);
  });

  it('skips malformed evaluation cases instead of crashing', () => {
    const report = evaluateSearchRelevance([], [{ query: '', relevantIds: [] }, null]);
    expect(report.evaluatedCases).toBe(0);
    expect(report.skippedCases).toHaveLength(2);
    expect(report.meanReciprocalRank).toBe(0);
  });

  it('reports empty results and formats contributor-readable metrics', () => {
    const report = evaluateSearchRelevance([], [{ query: 'unknown', relevantIds: ['missing'] }], { search: () => [] });
    expect(report.rows[0].hit).toBe(false);
    expect(report.meanPrecisionAtK).toBe(0);
    expect(formatEvaluationReport(report)).toContain('MISS');
    expect(formatEvaluationReport(report)).toContain('nDCG');
  });
  it('builds default cases from real catalogue identifiers', () => {
    expect(SEARCH_RELEVANCE_CASES.length).toBeGreaterThan(0);
    expect(SEARCH_RELEVANCE_CASES.every((item) => item.relevantIds.length === 1 && item.query)).toBe(true);
  });

  it('handles invalid cutoffs and malformed search responses safely', () => {
    const report = evaluateSearchRelevance([], [{ query: 'sample', relevantIds: ['sample'] }], {
      k: -5,
      search: () => null,
    });
    expect(report.k).toBe(5);
    expect(report.rows[0].returned).toEqual([]);
    expect(report.rows[0].precisionAtK).toBe(0);
  });

});
