/**
 * Basic Workflow State Fixture
 * 
 * Example workflow state at different stages of the grievance case preparation journey.
 */

import { createWorkflowState, transitionToNextStep, markEvidenceComplete, addChronologyEvent, validateWorkflowState } from '../../schemas/workflow-state-schema.js';

// Start a new workflow state
const initialState = createWorkflowState({
  currentStep: 'issue-classification'
});

console.log('Initial state:', {
  id: initialState.id,
  currentStep: initialState.currentStep,
  saveStatus: initialState.saveStatus,
  timestamps: initialState.timestamps
});

// Transition to routing step
const routingState = transitionToNextStep(initialState, 'routing');
console.log('After routing transition:', {
  currentStep: routingState.currentStep,
  saveStatus: routingState.saveStatus
});

// Mark evidence as complete
const evidenceState = markEvidenceComplete(routingState, 'ev_id_001');
console.log('After marking evidence complete:', {
  currentStep: evidenceState.currentStep,
  evidence: evidenceState.evidence.map(e => ({ id: e.id, isComplete: e.isComplete }))
});

// Add a chronology event
const chronologyState = addChronologyEvent(evidenceState, {
  event: 'Grievance filed',
  description: 'Filed grievance regarding employment issue abroad',
  timestamp: new Date().toISOString(),
  source: 'https://www.mea.gov.in'
});
console.log('After adding chronology event:', {
  currentStep: chronologyState.currentStep,
  chronology: chronologyState.chronology.length,
  saveStatus: chronologyState.saveStatus
});

// Validate the final state
const validationErrors = validateWorkflowState(chronologyState);
console.log('Final state validation errors:', validationErrors);

export { initialState, routingState, evidenceState, chronologyState };
export { validationErrors as basicWorkflowValidationErrors };