/**
 * Bank Authority Fixture
 * 
 * Individual bank providing NRI account services. Bank-specific policies
 * are distinguished from RBI/FEMA regulations.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const bankAuthority = createAuthority({
  id: 'auth_bank_001',
  name: 'State Bank of India (SBI) - NRI Division',
  authorityType: 'bank',
  countryCode: 'IN',
  department: 'NRI Services',
  contactUrl: 'https://www.sbi.co.in/nri',
  intakeMethod: 'online-portal',
  requiresAppointment: true,
  source: 'https://www.sbi.co.in/deposit-typ nri-accounts',
  lastVerified: '2025-12-15T10:30:00Z',
  reviewerNotes: 'SBI NRI account conversion policy last updated November 2025. Branch-verification recommended.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-06-01T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial SBI NRI account guidelines'
    }
  ]
});

const validationErrors = validateAuthority(bankAuthority);
console.log('Bank validation errors:', validationErrors);

export default bankAuthority;
export { validationErrors as bankAuthorityValidationErrors };