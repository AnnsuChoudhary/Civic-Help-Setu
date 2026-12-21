/**
 * UAE Ministry Authority Fixture
 * 
 * UAE Ministry of Human Resources and Emiratisation authority for grievance handling
 * in the UAE destination country.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const uaeMinistry = createAuthority({
  id: 'auth_uae_001',
  name: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
  authorityType: 'destination-country',
  countryCode: 'AE',
  department: 'Complaints and Disputes Resolution',
  contactUrl: 'https://www.mohre.gov.ae',
  handlesCategories: ['cat_emp_001'],
  intakeMethod: 'online-portal',
  requiresAppointment: false,
  address: {
    street: 'Government Avenue',
    city: 'Abu Dhabi',
    postalCode: '111111',
    country: 'AE'
  },
  source: 'https://www.mohre.gov.ae/en/Labour-Rights/Complaints-and-Disputes',
  lastVerified: '2025-10-15T09:00:00Z',
  reviewerNotes: 'New online complaint portal launched October 2025.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-03-01T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial UAE MOHRE authority definition'
    }
  ]
});

const validationErrors = validateAuthority(uaeMinistry);
console.log('UAE Ministry validation errors:', validationErrors);

export default uaeMinistry;
export { validationErrors as uaeMinistryValidationErrors };