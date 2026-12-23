/**
 * # Workflow State Schema v2.0.0
 * Defines the structure of workflow state records for telecom outage and
 * consumer compensation claim journey.
 * 
 * Tracks the user's progress through the outage reporting, compensation
 * claim, and escalation workflow, supporting save/resume functionality
 * and auditable change history.
 */

/**
 * Validate a workflow state record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateWorkflowState(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Workflow state data must be an object'];
  }

  if (!data.id || typeof data.id !== 'string' || data.id.length === 0) {
    errors.push('id is required and must be a non-empty string');
  }

  if (!data.currentStep || typeof data.currentStep !== 'string') {
    errors.push('currentStep is required and must be a string');
  } else {
    const validSteps = [
      'outage-report',
      'service-status',
      'compensation-assess',
      'claim-form',
      'evidence-submit',
      'escalation-queue',
      'review',
      'resolution',
      'complete',
    ];
    if (!validSteps.includes(data.currentStep)) {
      errors.push(`currentStep must be one of: ${validSteps.join(', ')}`);
    }
  }

  return errors;
}

/**
 * Create a new workflow state record with defaults.
 * @param {Object} options - Options for workflow state creation
 * @returns {Object} Valid workflow state record
 */
export function createWorkflowState(options = {}) {
  const state = {
    id: options.id || `wf_telecom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    currentStep: options.currentStep || 'outage-report',
    outage: options.outage || {
      reportedAt: new Date().toISOString(),
      serviceType: 'broadband',
      affectedAreas: [],
      severity: 'medium',
      reportedBy: 'user',
    },
    compensation: options.compensation || {
      claimed: false,
      amount: null,
      status: 'not-claimed',
      eligibility: null,
      lastReviewed: null,
    },
    evidence: options.evidence || [],
    escalation: options.escalation || {
      requested: false,
      level: 1,
      requestedAt: null,
      reviewedBy: null,
      status: 'pending',
    },
    userConsent: options.userConsent || {
      dataShare: false,
      receiveUpdates: false,
      anonymizedAnalytics: true,
    },
    saveStatus: 'unsaved',
    timestamps: {
      startedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      savedAt: null,
    },
    error: options.error || {},
    reviewHistory: options.reviewHistory || [],
  };

  const validationErrors = validateWorkflowState(state);
  if (validationErrors.length > 0) {
    console.error('Failed to create workflow state:', validationErrors);
    return { ...state, saveStatus: 'error' };
  }

  return state;
}

/**
 * Transition to the next workflow step.
 * @param {Object} currentState - Current workflow state
 * @param {string} nextStep - Next step to transition to
 * @returns {Object} Updated workflow state
 */
export function transitionToNextStep(currentState, nextStep) {
  const validSteps = [
    'outage-report',
    'service-status',
    'compensation-assess',
    'claim-form',
    'evidence-submit',
    'escalation-queue',
    'review',
    'resolution',
    'complete',
  ];

  if (!validSteps.includes(nextStep)) {
    console.error(`Invalid next step: ${nextStep}`);
    return currentState;
  }

  const updatedState = {
    ...currentState,
    currentStep: nextStep,
    timestamps: {
      ...currentState.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };

  // Update save status based on step
  if (nextStep === 'complete') {
    updatedState.saveStatus = 'saved';
    updatedState.timestamps.savedAt = new Date().toISOString();
  }

  // Add to review history
  if (nextStep === 'review' || nextStep === 'resolution') {
    const reviewEntry = {
      step: nextStep,
      timestamp: new Date().toISOString(),
      userId: currentState.userConsent ? currentState.userConsent.userId : undefined,
    };
    updatedState.reviewHistory = [...(currentState.reviewHistory || []), reviewEntry];
  }

  return updatedState;
}

/**
 * Mark an evidence item as complete.
 * @param {Object} state - Current workflow state
 * @param {string} evidenceId - Evidence item ID to mark complete
 * @returns {Object} Updated workflow state
 */
export function markEvidenceComplete(state, evidenceId) {
  const updatedEvidence = state.evidence.map((item) =>
    item.id === evidenceId
      ? { ...item, isComplete: true, updatedAt: new Date().toISOString() }
      : item
  );

  return {
    ...state,
    evidence: updatedEvidence,
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}

/**
 * Add an escalation record to the workflow state.
 * @param {Object} state - Current workflow state
 * @param {Object} escalation - Escalation details to add
 * @returns {Object} Updated workflow state
 */
export function addEscalation(state, escalation) {
  const updatedEscalation = {
    ...state.escalation,
    ...escalation,
    requestedAt: escalation.requestedAt || new Date().toISOString(),
    status: escalation.status || 'pending',
  };

  return {
    ...state,
    escalation: updatedEscalation,
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}

/**
 * Update the compensation claim status.
 * @param {Object} state - Current workflow state
 * @param {Object} compensation - Compensation details to update
 * @returns {Object} Updated workflow state
 */
export function updateCompensation(state, compensation) {
  return {
    ...state,
    compensation: {
      ...state.compensation,
      ...compensation,
      lastReviewed: new Date().toISOString(),
    },
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}

/**
 * Set an error state in the workflow.
 * @param {Object} state - Current workflow state
 * @param {Object} error - Error details
 * @returns {Object} Updated workflow state
 */
export function setError(state, error) {
  return {
    ...state,
    error: {
      code: error.code || 'unknown_error',
      message: error.message || 'An unexpected error occurred',
      recoverable: error.recoverable !== undefined ? error.recoverable : true,
      timestamp: new Date().toISOString(),
    },
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}

/**
 * Clear the error state in the workflow.
 * @param {Object} state - Current workflow state
 * @returns {Object} Updated workflow state
 */
export function clearError(state) {
  return {
    ...state,
    error: {},
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}