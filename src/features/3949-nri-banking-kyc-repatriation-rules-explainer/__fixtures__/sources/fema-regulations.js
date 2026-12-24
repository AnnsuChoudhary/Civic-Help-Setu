/**
 * FEMA Regulations Source Fixture
 * 
 * Foreign Exchange Management Act regulations for NRI banking and
 * repatriation. Distinguishes FEMA from RBI master directions.
 */

import { createSource, validateSource } from '../../schemas/source-schema.js';

const femaRegulations = createSource({
  id: 'src_fema_001',
  title: 'FEMA Regulations - NRI Investment and Repatriation',
  issuingAuthority: 'Government of India, Ministry of Finance',
  canonicalUrl: 'https://www.fema.gov.in/',
  effectiveDate: '1999-06-01',
  lastVerified: '2025-12-18T08:00:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'regulation',
  summary: 'Foreign Exchange Management Act (FEMA) guidelines for NRI investment, account types, and repatriation of funds.',
  applicableTo: [
    { countryCode: 'IN', accountType: 'NRE' },
    { countryCode: 'IN', accountType: 'NRO' },
    { countryCode: 'IN', accountType: 'FCNR' },
    { countryCode: 'US', accountType: 'NRE' },
    { countryCode: 'CA', accountType: 'NRE' },
  ],
  version: '1999-06-01',
  reviewerNotes: 'FEMA 1999 as amended. Last verified December 2025. Rules on repatriation of NRO funds updated 2020.',
  createdAt: '2023-07-01T00:00:00Z',
  freshnessTtlDays: 365,
  regulationType: 'fema',
});

const validationErrors = validateSource(femaRegulations);
console.log('FEMA Regulations validation errors:', validationErrors);

export default femaRegulations;
export { validationErrors as femaRegulationsValidationErrors };