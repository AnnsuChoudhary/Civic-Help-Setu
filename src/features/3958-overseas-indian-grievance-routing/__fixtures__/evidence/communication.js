/**
 * Communication Evidence Fixture
 * 
 * Communication evidence item for grievance cases.
 * Includes emails, letters, call records, etc.
 */

import { createEvidence, validateEvidence } from '../../schemas/evidence-schema.js';

const communication = createEvidence({
  id: 'ev_comm_001',
  type: 'communication',
  label: 'Employer Email Correspondence',
  description: 'Email threads with employer regarding grievance issue',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: false,
  retentionPeriod: '365 days',
  isComplete: false,
  condition: 'Print or save PDF copies of relevant email threads',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const validationErrors = validateEvidence(communication);
console.log('Communication validation errors:', validationErrors);

export default communication;
export { validationErrors as communicationValidationErrors };