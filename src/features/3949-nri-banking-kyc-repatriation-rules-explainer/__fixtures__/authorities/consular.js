/**
 * Consular Authority Fixture
 * 
 * Indian consular missions assisting NRIs with KYC, account status, and
 * repatriation documentation.
 */

import { createAuthority, validateAuthority } from '../../schemas/authority-schema.js';

const consularAuthority = createAuthority({
  id: 'auth_consular_001',
  name: 'Indian Consulate General - New York',
  authorityType: 'consular',
  countryCode: 'US',
  department: 'Consular Services',
  contactUrl: 'https://www.consulate.gov.in-newyork.gov.in',
  intakeMethod: 'in-person',
  requiresAppointment: true,
  source: 'https://newyork.indianconsulate.gov',
  lastVerified: '2025-12-18T08:00:00Z',
  reviewerNotes: 'Consular KYC assistance available by appointment. Walk-in limited to emergency cases.',
  versionHistory: [
    {
      version: '1.0.0',
      verifiedAt: '2024-03-01T00:00:00Z',
      verifiedBy: 'nsoc26-team',
      changes: 'Initial consular KYC assistance guidelines'
    }
  ]
});

const validationErrors = validateAuthority(consularAuthority);
console.log('Consular validation errors:', validationErrors);

export default consularAuthority;
export { validationErrors as consularAuthorityValidationErrors };