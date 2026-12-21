/**
 * Income Proof Evidence Fixture
 * 
 * Proof of income/pension for NRI banking categories.
 */

export const incomeProofEvidence = {
  id: 'ev_income_001',
  type: 'income-proof',
  label: 'Pension Statement',
  description: 'Monthly pension statement from foreign source. Required for NRI pension repatriation guidance.',
  sensitivity: 'internal',
  containsPersonalData: false,
  isMandatory: false,
  retentionPeriod: '6 months',
};