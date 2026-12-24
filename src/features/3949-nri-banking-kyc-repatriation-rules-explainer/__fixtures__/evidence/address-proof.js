/**
 * Address Proof Evidence Fixture
 * 
 * Proof of address for NRI KYC updates.
 */

export const addressProofEvidence = {
  id: 'ev_addr_001',
  type: 'address-proof',
  label: 'Overseas Address Proof',
  description: 'Valid utility bill, bank statement, or rental agreement from country of residence (last 3 months)',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '1 year after account closure',
};