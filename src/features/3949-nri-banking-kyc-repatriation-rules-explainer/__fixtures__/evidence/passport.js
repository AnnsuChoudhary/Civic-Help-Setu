/**
 * Passport Evidence Fixture
 * 
 * Valid passport for NRI identification.
 */

export const passportEvidence = {
  id: 'ev_passport_001',
  type: 'passport',
  label: 'Indian Passport',
  description: 'Valid Indian passport with valid visa/residence permit of country of residence. Primary identity document for NRI status.',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '1 year after account closure',
};