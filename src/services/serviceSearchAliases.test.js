import { describe, expect, it } from 'vitest';
import { calculateServiceRelevance } from './searchRankingEngine.js';
import { canonicalizeServiceSearchTerm, expandServiceSearchTerms, scoreServiceAliasMatch, getAliasGroups } from './serviceSearchAliases.js';
describe('service search aliases',()=>{
 it('normalizes spelling variants and common Hindi transliterations',()=>{expect(canonicalizeServiceSearchTerm('Driving License')).toBe('driving licence');expect(canonicalizeServiceSearchTerm('janam praman patra')).toBe('birth certificate');});
 it('does not expand an empty query',()=>{expect(expandServiceSearchTerms('')).toEqual([]);});
 it('boosts title matches while retaining non-matches at zero',()=>{expect(scoreServiceAliasMatch({name:'Birth Certificate'},'birth cert')).toBeGreaterThan(0);expect(scoreServiceAliasMatch({name:'Trade Licence'},'birth cert')).toBe(0);});
 it('returns a defensive copy of the alias catalogue',()=>{const groups=getAliasGroups();groups[0].aliases.push('unsafe');expect(getAliasGroups()[0].aliases).not.toContain('unsafe');});
  it('expands aliases embedded in a longer natural-language query', () => {
    expect(expandServiceSearchTerms('please help with janam praman patra')).toContain('birth certificate');
    expect(scoreServiceAliasMatch({ name: 'Birth Certificate' }, 'please help with janam praman patra')).toBeGreaterThan(0);
  });

  it('covers additional civic vocabulary without matching unrelated service names', () => {
    expect(canonicalizeServiceSearchTerm('e-shram')).toBe('e shram card');
    expect(canonicalizeServiceSearchTerm('vivah praman patra')).toBe('marriage certificate');
    expect(scoreServiceAliasMatch({ name: 'Electricity Connection' }, 'bijli connection')).toBeGreaterThan(0);
    expect(scoreServiceAliasMatch({ name: 'Passport Renewal' }, 'bijli connection')).toBe(0);
  });

  it('keeps alias groups deterministic and avoids duplicate expansions', () => {
    const expanded = expandServiceSearchTerms('income tax return');
    expect(new Set(expanded).size).toBe(expanded.length);
    expect(expanded).toContain('income tax return');
  });

});
