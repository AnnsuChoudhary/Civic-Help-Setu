/**
 * Identity Proof Evidence Fixture
 * 
 * Proof of identity for NRI KYC updates.
 */

export const identityProofEvidence = {
  id: 'ev_id_001',
  type: 'identity-proof',
  label: 'Passport',
  description: 'Valid Indian passport with valid visa/residence permit of country of residence',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '1 year after account closure',
};