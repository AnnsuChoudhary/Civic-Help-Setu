import { describe, expect, it } from 'vitest';
import { findPotentialDuplicateServices, scoreDuplicatePair, summarizeDuplicateReview, filterDuplicateReview } from './duplicateServiceReview.js';
const service = (id, name, extra = {}) => ({ id, name, category: 'Certificates', department: 'Revenue', officialSources: [{ url: 'https://example.gov.in/apply' }], ...extra });
describe('duplicate service review', () => {
 it('flags shared authoritative sources as review suggestions', () => { const result = scoreDuplicatePair(service('a','Income Certificate'), service('b','Income Proof')); expect(result.reasons).toContain('shared-official-source'); expect(result.reviewOnly).toBe(true); });
 it('does not compare a record with itself or identical ids', () => { expect(scoreDuplicatePair(service('a','A'), service('a','A'))).toBeNull(); });
 it('does not flag unrelated titles without shared sources', () => { expect(scoreDuplicatePair(service('a','Driving Licence'), service('b','Birth Certificate',{officialSources:[]}))).toBeNull(); });
 it('sorts pair suggestions by confidence and summarizes review workload', () => { const pairs=findPotentialDuplicateServices([service('a','Income Certificate'),service('b','Income Certificate'),service('c','Unrelated',{officialSources:[]})]); expect(pairs.length).toBe(1); expect(summarizeDuplicateReview(pairs).automaticChanges).toBe(0); expect(filterDuplicateReview(pairs,'income')).toHaveLength(1); });
});
