/**
 * Bank Policy Source Fixture
 * 
 * Individual bank NRI account policy. Distinguished from RBI/FEMA regulations.
 * Bank-specific processes, not primary regulations.
 */

import { createSource, validateSource } from '../../schemas/source-schema.js';

const bankPolicy = createSource({
  id: 'src_bank_001',
  title: 'SBI NRI Account Terms and Conditions',
  issuingAuthority: 'State Bank of India',
  canonicalUrl: 'https://www.sbi.co.in/deposit-products/nri-accounts',
  effectiveDate: '2024-11-01',
  lastVerified: '2025-12-15T10:30:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'policy',
  summary: 'SBI-specific NRE/NRO/FCNR account terms, fees, and conversion prompts. Bank policy, not RBI regulation.',
  applicableTo: [
    { countryCode: 'IN', accountType: 'NRE' },
    { countryCode: 'IN', accountType: 'NRO' },
    { countryCode: 'IN', accountType: 'FCNR' },
    { countryCode: 'US', accountType: 'NRE' },
  ],
  version: '2024-11-01',
  reviewerNotes: 'Bank policy reviewed December 2025. Terms subject to change; verify with branch.',
  createdAt: '2024-11-01T00:00:00Z',
  freshnessTtlDays: 365,
  regulationType: 'bank-policy',
});

const validationErrors = validateSource(bankPolicy);
console.log('Bank Policy validation errors:', validationErrors);

export default bankPolicy;
export { validationErrors as bankPolicyValidationErrors };