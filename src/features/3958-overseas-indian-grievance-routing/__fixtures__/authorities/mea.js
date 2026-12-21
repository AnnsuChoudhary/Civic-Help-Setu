/**
 * MEA Authority Fixture
 * 
 * Ministry of External Affairs (India) authority for overseas grievance routing.
 * The primary MEA channel for handling Indian citizen grievances abroad.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const meaAuthority = createAuthority({
  id: 'auth_mea_001',
  name: 'Ministry of External Affairs (MEA)',
  authorityType: 'mea',
  countryCode: 'IN',
  department: 'Overseas Indian Affairs',
  contactUrl: 'https://www.mea.gov.in',
  handlesCategories: ['cat_emp_001', 'cat_fin_001', 'cat_leg_001', 'cat_cons_001'],
  intakeMethod: 'online-portal',
  requiresAppointment: false,
  source: 'https://www.mea.gov.in',
  lastVerified: '2025-12-15T10:30:00Z',
  reviewerNotes: 'MEA updated overseas grievance routing guidelines December 2025.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-01-15T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial MEA authority definition'
    },
    {
      version: '1.1.0',
      verifiedAt: '2025-12-01T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Added digital submission pathway for overseas grievances'
    }
  ]
});

const validationErrors = validateAuthority(meaAuthority);
console.log('MEA validation errors:', validationErrors);

export default meaAuthority;
export { validationErrors as meaAuthorityValidationErrors };