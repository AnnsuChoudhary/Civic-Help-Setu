/**
 * RBI Authority Fixture
 * 
 * Reserve Bank of India - the primary regulatory authority for NRI banking,
 * KYC, account conversions, and repatriation rules.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const rbiAuthority = createAuthority({
  id: 'auth_rbi_001',
  name: 'Reserve Bank of India (RBI)',
  authorityType: 'rbi',
  countryCode: 'IN',
  department: 'Department of Banking Regulation',
  contactUrl: 'https://www.rbi.org.in',
  intakeMethod: 'online-portal',
  requiresAppointment: false,
  source: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12345',
  lastVerified: '2025-12-20T00:00:00Z',
  reviewerNotes: 'RBI Master Direction on NRI Accounts updated Q4 2025. Verified against latest circulars.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2025-01-15T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial version with NRE/NRO/FCNR guidelines'
    },
    {
      version: '1.1.0',
      verifiedAt: '2025-07-01T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Added Form 15CA/15CB repatriation requirements'
    }
  ]
});

const validationErrors = validateAuthority(rbiAuthority);
console.log('RBI validation errors:', validationErrors);

export default rbiAuthority;
export { validationErrors as rbiAuthorityValidationErrors };