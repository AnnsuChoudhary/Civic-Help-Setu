/**
 * US Employment Rights Authority Fixture
 * 
 * US Employment Rights authority for grievance handling in the United States.
 * For workplace-related grievances faced by overseas Indians in the US.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const usEmployment = createAuthority({
  id: 'auth_us_emp_001',
  name: 'US Department of Labor - Wage and Hour Division',
  authorityType: 'destination-country',
  countryCode: 'US',
  department: 'Wage and Hour Division',
  contactUrl: 'https://www.dol.gov/agencies/whd',
  handlesCategories: ['cat_emp_001'],
  intakeMethod: 'online-portal',
  requiresAppointment: false,
  address: {
    street: '200 Constitution Avenue, NW',
    city: 'Washington, DC',
    postalCode: '20210',
    country: 'US'
  },
  source: 'https://www.dol.gov/whd',
  lastVerified: '2025-11-01T00:00:00Z',
  reviewerNotes: 'Updated with new remote worker protections for overseas Americans/NRIs.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-01-15T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial US DOL authority definition'
    }
  ]
});

const validationErrors = validateAuthority(usEmployment);
console.log('US Employment validation errors:', validationErrors);

export default usEmployment;
export { validationErrors as usEmploymentValidationErrors };