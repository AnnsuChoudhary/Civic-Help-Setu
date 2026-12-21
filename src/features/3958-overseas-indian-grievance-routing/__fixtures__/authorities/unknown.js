/**
 * Unknown Authority Fixture
 * 
 * Represents an unknown or unsupported authority for error state handling.
 * Used when a grievance category or jurisdiction cannot be matched.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const unknownAuthority = createAuthority({
  id: 'auth_unknown_001',
  name: 'Unsupported Authority',
  authorityType: 'private-provider',
  countryCode: 'XX',
  department: '',
  contactUrl: null,
  handlesCategories: [],
  intakeMethod: 'none',
  requiresAppointment: false,
  address: {},
  source: null,
  lastVerified: new Date().toISOString(),
  reviewerNotes: 'No matching authority found - user may need to contact local legal counsel.',
  versionHistory: []
});

const validationErrors = validateAuthority(unknownAuthority);
console.log('Unknown authority validation errors:', validationErrors);

export default unknownAuthority;
export { validationErrors as unknownAuthorityValidationErrors };