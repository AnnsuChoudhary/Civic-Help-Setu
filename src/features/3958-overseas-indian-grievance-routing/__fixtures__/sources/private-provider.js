/**
 * Private Provider Source Fixture
 * 
 * Source for private-provider/employer grievance handling procedures.
 * Represents employer-employee grievance mechanisms abroad.
 */

import { createSource, validateSource, checkSourceFreshness, getStaleWarning } from '../../schemas/source-schema.js';

const privateProvider = createSource({
  id: 'src_pp_001',
  title: 'Employer Grievance Handling Policy',
  issuingAuthority: 'Private Employer / Company HR Department',
  canonicalUrl: 'https://www.example-company.com/hr/policies/grievance',
  effectiveDate: '2024-05-01',
  lastVerified: '2025-06-01T12:00:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'stale',
  sourceType: 'policy',
  summary: 'Company internal policy for handling employee grievances overseas.',
  applicableTo: [
    { countryCode: 'US' },
    { countryCode: 'CA' }
  ],
  version: '1.0.0',
  reviewerNotes: 'Last verified June 2025 - may be outdated. Recommend verifying with current HR.',
  createdAt: '2024-05-01T00:00:00Z',
  freshnessTtlDays: 180
});

const validationErrors = validateSource(privateProvider);
console.log('Private Provider validation errors:', validationErrors);
const freshness = checkSourceFreshness(privateProvider.lastVerified, privateProvider.freshnessTtlDays);
console.log('Private Provider freshness:', freshness);
const staleWarning = getStaleWarning(privateProvider.lastVerified, privateProvider.freshnessTtlDays);
console.log('Stale warning:', staleWarning);

export default privateProvider;
export { validationErrors as privateProviderValidationErrors, freshness as privateProviderFreshness, staleWarning as privateProviderStaleWarning };