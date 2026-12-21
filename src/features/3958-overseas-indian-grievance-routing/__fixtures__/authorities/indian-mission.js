/**
 * Indian Mission Authority Fixture
 * 
 * Indian diplomatic mission authority for overseas grievance handling.
 * Represents Indian embassies and consulates abroad.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const indianMission = createAuthority({
  id: 'auth_ind_mission_001',
  name: 'Indian Embassy / Consulate',
  authorityType: 'consular',
  countryCode: 'XX', // Varies by location
  department: 'Consular Services',
  contactUrl: 'https://www.mea.gov.in',
  handlesCategories: ['cat_pp_001', 'cat_emp_001'], // passport, employment
  intakeMethod: 'online-portal',
  requiresAppointment: true,
  address: {
    street: 'Shantipath',
    city: 'New Delhi',
    postalCode: '110001',
    country: 'IN'
  },
  source: 'https://www.mea.gov.in',
  lastVerified: '2025-12-15T10:30:00Z',
  reviewerNotes: 'Embassies updated with online grievance forms in 2025.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-01-15T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial authority definition'
    }
  ]
});

const validationErrors = validateAuthority(indianMission);
console.log('Indian Mission validation errors:', validationErrors);

export default indianMission;
export { validationErrors as indianMissionValidationErrors };