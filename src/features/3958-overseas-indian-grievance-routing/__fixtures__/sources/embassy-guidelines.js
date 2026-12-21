/**
 * Embassy Guidelines Source Fixture
 * 
 * Indian Embassy guidelines for grievance submission from overseas Indians.
 * Provides specific contact channels and procedures.
 */

import { createSource, validateSource, checkSourceFreshness, getStaleWarning } from '../../schemas/source-schema.js';

const embassyGuidelines = createSource({
  id: 'src_emb_001',
  title: 'Indian Embassy Grievance Submission Guidelines',
  issuingAuthority: 'Indian Embassy, Washington DC',
  canonicalUrl: 'https://india.usembassy.gov/grievance-guidance',
  effectiveDate: '2023-06-15',
  lastVerified: '2025-11-20T14:15:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'guideline',
  summary: 'Official guidelines for submitting grievances to Indian diplomatic missions overseas.',
  applicableTo: [
    { countryCode: 'US' },
    { countryCode: 'CA' }
  ],
  version: '2.1.0',
  reviewerNotes: 'Updated November 2025 to add online portal link.',
  createdAt: '2023-06-15T00:00:00Z',
  freshnessTtlDays: 180
});

const validationErrors = validateSource(embassyGuidelines);
console.log('Embassy Guidelines validation errors:', validationErrors);
const freshness = checkSourceFreshness(embassyGuidelines.lastVerified, embassyGuidelines.freshnessTtlDays);
console.log('Embassy Guidelines freshness:', freshness);
const staleWarning = getStaleWarning(embassyGuidelines.lastVerified, embassyGuidelines.freshnessTtlDays);
console.log('Stale warning:', staleWarning);

export default embassyGuidelines;
export { validationErrors as embassyGuidelinesValidationErrors, freshness as embassyGuidelinesFreshness, staleWarning as embassyGuidelinesStaleWarning };