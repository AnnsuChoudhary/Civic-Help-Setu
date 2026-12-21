import { describe, expect, it } from 'vitest';
import { calculateServiceRelevance } from './searchRankingEngine.js';
import { canonicalizeServiceSearchTerm, expandServiceSearchTerms, scoreServiceAliasMatch, getAliasGroups } from './serviceSearchAliases.js';
describe('service search aliases',()=>{
 it('normalizes spelling variants and common Hindi transliterations',()=>{expect(canonicalizeServiceSearchTerm('Driving License')).toBe('driving licence');expect(canonicalizeServiceSearchTerm('janam praman patra')).toBe('birth certificate');});
 it('does not expand an empty query',()=>{expect(expandServiceSearchTerms('')).toEqual([]);});
 it('boosts title matches while retaining non-matches at zero',()=>{expect(scoreServiceAliasMatch({name:'Birth Certificate'},'birth cert')).toBeGreaterThan(0);expect(scoreServiceAliasMatch({name:'Trade Licence'},'birth cert')).toBe(0);});
 it('returns a defensive copy of the alias catalogue',()=>{const groups=getAliasGroups();groups[0].aliases.push('unsafe');expect(getAliasGroups()[0].aliases).not.toContain('unsafe');});
});
