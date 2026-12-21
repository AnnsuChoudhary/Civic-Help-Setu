import { describe, expect, it } from 'vitest';
import { ELIGIBILITY_GLOSSARY, findEligibilityGlossaryTerm, getEligibilityTermsForService, glossaryEditorialStatus } from './eligibilityGlossary.js';

describe('eligibility glossary', () => {
  it('contains cautious general definitions and marks jurisdiction-specific terms for verification', () => {
    expect(ELIGIBILITY_GLOSSARY.length).toBeGreaterThan(5);
    expect(ELIGIBILITY_GLOSSARY.some((entry) => entry.status === 'verify')).toBe(true);
  });

  it('finds contextual phrases in the service eligibility content', () => {
    const terms = getEligibilityTermsForService({ eligibility: ['Applicant must satisfy the income ceiling'] });
    expect(terms.map((entry) => entry.term)).toContain('Income ceiling');
  });

  it('matches known terms case-insensitively and never invents unknown definitions', () => {
    expect(findEligibilityGlossaryTerm('domicile')?.term).toBe('Domicile');
    expect(findEligibilityGlossaryTerm('unlisted legal test')).toBeNull();
    expect(findEligibilityGlossaryTerm('')).toBeNull();
  });

  it('does not infer a definition from an unrelated service description', () => {
    expect(getEligibilityTermsForService({ shortDescription: 'Renew a driving licence online' })).toEqual([]);
  });

  it('keeps editorial verification warnings explicit', () => {
    expect(glossaryEditorialStatus({ status: 'verify' })).toContain('verification required');
    expect(glossaryEditorialStatus({ status: 'general' })).toContain('General explanatory wording');
  });
});
