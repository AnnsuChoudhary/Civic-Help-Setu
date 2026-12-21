/**
 * Identity Proof Evidence Fixture
 * 
 * Identity proof evidence item for grievance cases.
 * Includes Aadhaar, passport, voter ID, etc.
 */

import { createEvidence, validateEvidence } from '../../schemas/evidence-schema.js';

const identityProof = createEvidence({
  id: 'ev_id_001',
  type: 'identity-proof',
  label: 'Valid Passport',
  description: 'Current valid passport with at least 6 months validity remaining',
  sensitivity: 'restricted',
  containsPersonalData: true,
  isMandatory: true,
  retentionPeriod: '180 days',
  isComplete: false,
  condition: 'Must be the original passport or a certified copy',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const validationErrors = validateEvidence(identityProof);
console.log('Identity proof validation errors:', validationErrors);

export default identityProof;
export { validationErrors as identityProofValidationErrors };