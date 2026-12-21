import { describe, expect, it } from 'vitest';
import { ELIGIBILITY_GLOSSARY, findEligibilityGlossaryTerm, getEligibilityTermsForService, glossaryEditorialStatus } from './eligibilityGlossary.js';
describe('eligibility glossary',()=>{
 it('contains cautious general definitions and marks uncertain terms for verification',()=>{expect(ELIGIBILITY_GLOSSARY.length).toBeGreaterThan(5);expect(ELIGIBILITY_GLOSSARY.some(x=>x.status==='verify')).toBe(true);});
 it('finds contextual phrases in service content',()=>{const terms=getEligibilityTermsForService({eligibility:['Applicant must satisfy the income ceiling']});expect(terms.map(x=>x.term)).toContain('Income ceiling');});
 it('does not invent a definition for an unknown phrase',()=>{expect(findEligibilityGlossaryTerm('unlisted legal test')).toBeNull();expect(glossaryEditorialStatus({status:'verify'})).toContain('verification required');});
});
