import { describe, expect, it } from 'vitest';
import { evaluateSearchRelevance, formatEvaluationReport } from './searchRelevanceEvaluation.js';
describe('search relevance evaluation',()=>{
 it('calculates precision and reciprocal rank for deterministic search results',()=>{const report=evaluateSearchRelevance([], [{query:'pension',relevantIds:['pension']}],{k:3,search:()=>[{id:'other'},{id:'pension'}]});expect(report.meanPrecisionAtK).toBe(0.5);expect(report.meanReciprocalRank).toBe(0.5);});
 it('returns a useful zero report for empty cases',()=>{const report=evaluateSearchRelevance([],[],{search:()=>[]});expect(report.totalCases).toBe(0);expect(report.meanReciprocalRank).toBe(0);});
 it('formats a contributor-readable report',()=>{const report=evaluateSearchRelevance([],[{query:'x',relevantIds:['x']}],{search:()=>[{id:'x'}]});expect(formatEvaluationReport(report)).toContain('HIT');expect(formatEvaluationReport(report)).toContain('MRR');});
});
