/**
 * Form 15CA Evidence Fixture
 * 
 * Form 15CA for international remittances and repatriation.
 */

export const form15CAEvidence = {
  id: 'ev_15ca_001',
  type: 'form-15ca',
  label: 'Form 15CA',
  description: 'Section 195 of Income Tax Act - Details of remittance outside India. Required for repatriation from NRO accounts.',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: 'permanent',
  condition: 'Required for all outward remittances from NRO accounts',
};