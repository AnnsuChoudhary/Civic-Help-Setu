/**
 * Workflow State Schema v1.0.0
 * Defines the structure of workflow state records for overseas Indian grievance routing.
 * 
 * Tracks the user's progress through the grievance case preparation journey,
 * supporting save/resume functionality and exportable timelines.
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
    enum: ['issue-classification', 'routing', 'evidence-collection', 'chronology-export', 'status-log', 'complete'],
    type: 'string',
    description: 'Current workflow step',
  },

  /** Grievance category selected */
  grievanceCategory: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      scope: { type: 'string' },
    },
    description: 'Selected grievance category',
  },

  /** Routing decision - which authorities/jurisdictions */
  routing: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        authorityId: { type: 'string' },
        authorityName: { type: 'string' },
        jurisdiction: { type: 'string' },
        authorityType: { type: 'string' },
        selected: { type: 'boolean' },
      },
      required: ['authorityId', 'authorityName', 'authorityType'],
    },
    description: 'Routing decisions for selected authorities',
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

  /** Chronology/timeline of the incident */
  chronology: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        timestamp: { type: 'string', format: 'date-time' },
        event: { type: 'string' },
        description: { type: 'string' },
        source: { type: 'string', format: 'uri', nullable: true },
      },
      required: ['id', 'timestamp', 'event'],
    },
    description: 'User-entered chronology of incidents',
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

  if (!data.currentStep || !['issue-classification', 'routing', 'evidence-collection', 'chronology-export', 'status-log', 'complete'].includes(data.currentStep)) {
    errors.push(`currentStep must be one of: issue-classification, routing, evidence-collection, chronology-export, status-log, complete`);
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
    currentStep: options.currentStep || 'issue-classification',
    grievanceCategory: options.grievanceCategory || {},
    routing: options.routing || [],
    evidence: options.evidence || [],
    chronology: options.chronology || [],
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
 * Add a chronology event.
 * @param {Object} state - Current workflow state
 * @param {Object} event - Event to add
 * @returns {Object} Updated workflow state
 */
export function addChronologyEvent(state, event) {
  const newEvent = {
    id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: event.timestamp || new Date().toISOString(),
    event: event.event || 'Incident',
    description: event.description || '',
    source: event.source || null,
  };

  return {
    ...state,
    chronology: [...state.chronology, newEvent],
    timestamps: {
      ...state.timestamps,
      lastUpdated: new Date().toISOString(),
    },
  };
}