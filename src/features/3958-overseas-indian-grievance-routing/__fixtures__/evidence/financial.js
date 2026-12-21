/**
 * Financial Evidence Fixture
 * 
 * Financial evidence item for grievance cases.
 * Includes bank statements, payment records, etc.
 */

import { createEvidence, validateEvidence } from '../../schemas/evidence-schema.js';

const financial = createEvidence({
  id: 'ev_fin_001',
  type: 'financial',
  label: 'Bank Statement',
  description: 'Bank statement showing remittance or financial transaction records',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '180 days',
  isComplete: false,
  condition: 'Must show last 6 months of transactions',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const validationErrors = validateEvidence(financial);
console.log('Financial validation errors:', validationErrors);

export default financial;
export { validationErrors as financialValidationErrors };