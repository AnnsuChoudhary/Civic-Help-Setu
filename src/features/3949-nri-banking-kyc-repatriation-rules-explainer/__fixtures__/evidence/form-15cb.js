/**
 * Form 15CB Evidence Fixture
 * 
 * Form 15CB for international remittances and repatriation.
 */

export const form15CBEvidence = {
  id: 'ev_15cb_001',
  type: 'form-15cb',
  label: 'Form 15CB',
  description: 'Chartered accountant certificate - Necessity of TDS and tax compliance for repatriation. Required along with Form 15CA for certain remittances.',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: 'permanent',
  condition: 'Required when remittance exceeds $1 million or tax has not been deducted',
};