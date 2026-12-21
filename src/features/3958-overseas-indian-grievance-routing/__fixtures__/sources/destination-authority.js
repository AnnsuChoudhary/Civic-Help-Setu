/**
 * Destination Country Authority Source Fixture
 * 
 * Source for destination-country authority grievance handling procedures.
 * Separates Indian government channels from destination-country authorities.
 */

import { createSource, validateSource, checkSourceFreshness, getStaleWarning } from '../../schemas/source-schema.js';

const destinationAuthority = createSource({
  id: 'src_da_001',
  title: 'UAE Ministry of Human Resources Grievance Procedures',
  issuingAuthority: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
  canonicalUrl: 'https://www.mohre.gov.ae/en/Labour-Rights/Complaints-and-Disputes',
  effectiveDate: '2024-03-01',
  lastVerified: '2025-10-15T09:00:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'regulation',
  summary: 'Procedures for filing labour and employment grievances in the UAE.',
  applicableTo: [
    { countryCode: 'AE' }
  ],
  version: '1.0.0',
  reviewerNotes: 'Updated October 2025 with new online complaint portal.',
  createdAt: '2024-03-01T00:00:00Z',
  freshnessTtlDays: 365
});

const validationErrors = validateSource(destinationAuthority);
console.log('Destination Authority validation errors:', validationErrors);
const freshness = checkSourceFreshness(destinationAuthority.lastVerified, destinationAuthority.freshnessTtlDays);
console.log('Destination Authority freshness:', freshness);
const staleWarning = getStaleWarning(destinationAuthority.lastVerified, destinationAuthority.freshnessTtlDays);
console.log('Stale warning:', staleWarning);

export default destinationAuthority;
export { validationErrors as destinationAuthorityValidationErrors, freshness as destinationAuthorityFreshness, staleWarning as destinationAuthorityStaleWarning };