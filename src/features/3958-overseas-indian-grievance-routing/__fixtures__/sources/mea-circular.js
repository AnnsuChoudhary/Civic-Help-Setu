/**
 * MEA Circular Source Fixture
 * 
 * Ministry of External Affairs circular for overseas Indian grievance routing.
 * Official primary source with issuing authority, effective date, and canonical URL.
 */

import { createSource, validateSource, checkSourceFreshness, getStaleWarning } from '../../schemas/source-schema.js';

const meaCircular = createSource({
  id: 'src_mea_001',
  title: 'Ministry of External Affairs Circular on Overseas Grievance Redressal',
  issuingAuthority: 'Ministry of External Affairs (MEA), Government of India',
  canonicalUrl: 'https://www.mea.gov.in/divisions-and-wings/foreign-service-establishment.html',
  effectiveDate: '2024-01-01',
  lastVerified: '2025-12-15T10:30:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'circular',
  summary: 'MEA guidelines for routing overseas Indian grievances to appropriate Indian missions or channels.',
  applicableTo: [
    { countryCode: 'IN' },
    { countryCode: 'US' },
    { countryCode: 'CA' },
    { countryCode: 'AE' },
    { countryCode: 'AU' }
  ],
  version: '1.0.0',
  reviewerNotes: 'Updated December 2025 to include new digital submission pathways.',
  createdAt: '2024-01-15T00:00:00Z',
  freshnessTtlDays: 365
});

// Validate and check freshness
const validationErrors = validateSource(meaCircular);
console.log('MEA Circular validation errors:', validationErrors);
const freshness = checkSourceFreshness(meaCircular.lastVerified, meaCircular.freshnessTtlDays);
console.log('MEA Circular freshness:', freshness);
const staleWarning = getStaleWarning(meaCircular.lastVerified, meaCircular.freshnessTtlDays);
console.log('Stale warning:', staleWarning);

export default meaCircular;
export { validationErrors as meaCircularValidationErrors, freshness as meaCircularFreshness, staleWarning as meaCircularStaleWarning };