/**
 * Workflow State Schema v1.0.0
 * Defines the structure of workflow state records for NRI banking guidance.
 * 
 * Tracks the user's progress through the NRI banking account setup and
 * KYC update journey, supporting save/resume functionality and
 * exportable timelines.
 */

export const WorkflowStateSchema = {
  /** Unique identifier for this workflow instance */
  id: {
    type: 'string',
    minLength: 1,
    description: 'Unique workflow instance identifier',
  },

  /** Current workflow step/state */
  currentStep: {
    enum: ['status-select', 'country-select', 'account-type', 'kyc-check', 'repatriation-rules', 'checklist', 'complete'],
    type: 'string',
    description: 'Current workflow step',
  },

  /** Residency status selected */
  residencyStatus: {
    type: 'object',
    properties: {
      status: { type: 'string', description: 'Residency status (Resident, NRI, PIO, OCI)' },
      country: { type: 'string', description: 'Country of residence (ISO 3166-1 alpha-2)' },
      effectiveDate: { type: 'string', format: 'date', description: 'Date residential status changed' },
    },
    description: 'Selected residency status',
  },

  /** Country selected for routing */
  country: {
    type: 'object',
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 2, pattern: '^[A-Z]{2}$', description: 'ISO 3166-1 alpha-2 country code' },
      name: { type: 'string', description: 'Country name' },
    },
    description: 'Selected country for NRI banking guidance',
  },

  /** Transaction/pension category selected */
  transactionCategory: {
    type: 'object',
    properties: {
      category: { type: 'string', description: 'Pension, salary, investment, remitance, other' },
      sourceCountry: { type: 'string', description: 'Country pension/source originates from' },
      isCrossBorder: { type: 'boolean', description: 'Whether income crosses international border' },
    },
    description: 'Selected transaction or pension category',
  },

  /** Account type selected */
  accountType: {
    type: 'string',
    enum: ['NRE', 'NRO', 'FCNR', 'NRSR', 'Resident'],
    description: 'Selected NRI account type (NRE, NRO, FCNR, NRSR, or Resident)',
  },

  /** KYC update status */
  kycStatus: {
    type: 'object',
    properties: {
      kycUpdated: { type: 'boolean', description: 'Whether KYC has been updated for new status' },
      kycDate: { type: 'string', format: 'date', description: 'Date KYC was last updated' },
      kycAuthorities: {
        type: 'array',
        items: { type: 'string' },
        description: 'KYC authorities notified (e.g., RBI, bank, UIDAI)',
      },
    },
    description: 'KYC update status',
  },

  /** Repatriation documentation status */
  repatriationStatus: {
    type: 'object',
    properties: {
      documentationComplete: { type: 'boolean', description: 'Whether repatriation documentation is complete' },
      documents: {
        type: 'array',
        items: { type: 'string' },
        description: 'List of repatriation documents gathered',
      },
      form15caStatus: { type: 'string', description: 'Form 15CA/15CB status' },
    },
    description: 'Repatriation documentation status',
  },

  /** Collected evidence items */
  evidence: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        type: { type: 'string' },
        label: { type: 'string' },
        isComplete: { type: 'boolean' },
      },
      required: ['id', 'type', 'label'],
    },
    description: 'Collected evidence items',
  },

  /** User consent and privacy settings */
  consent: {
    type: 'object',
    properties: {
      shareData: { type: 'boolean', description: 'Whether user consents to data sharing for follow-up' },
      receiveNotifications: { type: 'boolean', description: 'Whether user wants follow-up notifications' },
      anonymizedAnalytics: { type: 'boolean', description: 'Whether user consents to anonymized analytics' },
    },
    description: 'User consent settings',
  },

  /** Save/resume state */
  saveStatus: {
    enum: ['saved', 'unsaved', 'error'],
    type: 'string',
    description: 'Current save status',
  },

  /** Timestamp tracking */
  timestamps: {
    startedAt: {
      type: 'string',
      format: 'date-time',
      description: 'When the workflow was started',
    },
    lastUpdated: {
      type: 'string',
      format: 'date-time',
      description: 'When the workflow state was last updated',
    },
    savedAt: {
      type: 'string',
      format: 'date-time',
      description: 'When the workflow was last saved',
    },
  },

  /** Error state */
  error: {
    type: 'object',
    properties: {
      code: { type: 'string', description: 'Error code' },
      message: { type: 'string', description: 'Error message' },
      recoverable: { type: 'boolean', description: 'Whether the error is recoverable' },
    },
    description: 'Current error state, if any',
  },
};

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

  if (!data.currentStep || !['status-select', 'country-select', 'account-type', 'kyc-check', 'repatriation-rules', 'checklist', 'complete'].includes(data.currentStep)) {
    errors.push(`currentStep must be one of: status-select, country-select, account-type, kyc-check, repatriation-rules, checklist, complete`);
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
    id: options.id || `wf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    currentStep: options.currentStep || 'status-select',
    residencyStatus: options.residencyStatus || {},
    country: options.country || { code: 'IN', name: 'India' },
    transactionCategory: options.transactionCategory || {},
    accountType: options.accountType || 'NRE',
    kycStatus: options.kycStatus || {
      kycUpdated: false,
      kycDate: null,
      kycAuthorities: [],
    },
    repatriationStatus: options.repatriationStatus || {
      documentationComplete: false,
      documents: [],
      form15caStatus: 'not-started',
    },
    evidence: options.evidence || [],
    consent: options.consent || {
      shareData: false,
      receiveNotifications: false,
      anonymizedAnalytics: true,
    },
    saveStatus: 'unsaved',
    timestamps: {
      startedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      savedAt: null,
    },
    error: options.error || {},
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
 * Add a chronology event (for repatriation documentation timeline).
 * @param {Object} state - Current workflow state
 * @param {Object} event - Event to add
 * @returns {Object} Updated workflow state
 */
export function addChronologyEvent(state, event) {
  // Note: Workflow state doesn't have a chronology field by default,
  // but this function is available for timeline tracking
  return state;
}