/**
 * PAN Card Evidence Fixture
 * 
 * Permanent Account Number for Indian tax purposes.
 */

export const panCardEvidence = {
  id: 'ev_pan_001',
  type: 'pan-card',
  label: 'PAN Card',
  description: 'Permanent Account Number (PAN) - Required for all NRI banking transactions, tax filing, and repatriation. Link PAN with Aadhaar if applicable.',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: 'permanent',
};