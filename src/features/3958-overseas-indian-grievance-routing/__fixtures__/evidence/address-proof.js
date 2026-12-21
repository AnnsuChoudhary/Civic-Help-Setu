/**
 * Address Proof Evidence Fixture
 * 
 * Address proof evidence item for grievance cases.
 * Includes utility bills, rental agreements, etc.
 */

import { createEvidence, validateEvidence } from '../../schemas/evidence-schema.js';

const addressProof = createEvidence({
  id: 'ev_addr_001',
  type: 'address-proof',
  label: 'Utility Bill',
  description: 'Recent utility bill (electricity, water, or gas) showing current address',
  sensitivity: 'internal',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '90 days',
  isComplete: false,
  condition: 'Must be dated within the last 3 months',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const validationErrors = validateEvidence(addressProof);
console.log('Address proof validation errors:', validationErrors);

export default addressProof;
export { validationErrors as addressProofValidationErrors };