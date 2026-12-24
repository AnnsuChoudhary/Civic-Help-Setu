// Workflow model for international travel compliance checker
// Defines the end-to-end process for generating medicine compliance checklists.

/**
 * Workflow model representing the end-to-end process for generating
 * medicine import compliance checklists for international travel.
 */
export const workflowSchema = {
  // Unique identifier for this workflow instance
  id: String,

  // Name/title of the workflow
  name: String,

  // Description of what this workflow does
  description: String,

  // The stages/steps in the workflow
  stages: {
    // Step 1: Route selection (destination, transit, carrier)
    routeSelection: {
      // Whether this stage is complete
      complete: Boolean,

      // Selected destination country
      destination: String,

      // Selected transit countries
      transitCountries: Array,

      // Selected carrier/airline
      carrier: String,

      // Selected route details
      routeDetails: Object,
    },

    // Step 2: Traveller need profiling (medicines, quantities, accessories)
    needProfiling: {
      complete: Boolean,

      // List of medicines the traveller carries
      medicines: Array,

      // Accessibility needs
      accessibilityNeeds: Array,

      // Special requirements
      specialRequirements: Array,
    },

    // Step 3: Rule matching (match needs to destination/transit/airline rules)
    ruleMatching: {
      complete: Boolean,

      // List of applicable rules from all sources
      applicableRules: Array,

      // Rules that are satisfied/Met
      satisfiedRules: Array,

      // Rules that are flagged/unknown
      flaggedRules: Array,

      // Rules that have conflicting information
      conflictingRules: Array,
    },

    // Step 4: Checklist generation
    checklistGeneration: {
      complete: Boolean,

      // Generated printable checklist
      checklist: Object,

      // Exportable itinerary
      itinerary: Object,

      // Save/resume state
      saveState: Object,
    },

    // Step 5: User review and export
    userReview: {
      complete: Boolean,

      // User confirmation of checklist accuracy
      userConfirmed: Boolean,

      // Exported format (PDF, CSV, printable)
      exportFormat: String,

      // Export destination
      exportDestination: String,
    },
  },

  // Overall workflow status
  status: {
    // Current active stage
    currentStage: String, // "routeSelection", "needProfiling", "ruleMatching", "checklistGeneration", "userReview"

    // Whether the workflow is in progress
    inProgress: Boolean,

    // Whether the workflow is complete
    complete: Boolean,

    // Error state, if any
    error: String | null,

    // Last update timestamp
    lastUpdated: String,
  },

  // Metadata
  createdAt: String,
  updatedAt: String,

  // Source references for the workflow
  sourceReferences: Array, // List of source IDs used in this workflow

  // Data minimisation tracking
  dataMinimisation: {
    // What sensitive data was excluded from the output
    excludedSensitiveData: Array,

    // Consent status for data sharing
    consentGiven: Boolean,

    // Retention period (in days)
    retentionDays: Number,
  },
}

/**
 * Creates a new workflow model instance with default values.
 * @param {Object} opts - Options for creating the workflow
 * @param {string} opts.id - Workflow ID
 * @param {string} opts.name - Workflow name
 * @param {string} opts.description - Workflow description
 * @param {Object} opts.stages - Workflow stages
 * @param {Object} opts.status - Workflow status
 * @param {string} opts.createdAt - Creation timestamp
 * @param {string} opts.updatedAt - Last update timestamp
 * @param {Array} opts.sourceReferences - Source references
 * @param {Object} opts.dataMinimisation - Data minimisation tracking
 * @returns {Object} Workflow model instance
 */
export function createWorkflow(opts = {}) {
  const now = new Date().toISOString()

  return {
    id: opts.id || '',
    name: opts.name || 'Indian Traveller Foreign Prescription and Medicine Import Compliance Checker',
    description:
      opts.description ||
      'Generates country-specific medicine compliance checklists for Indian travellers',
    stages: {
      routeSelection: {
        complete: false,
        destination: '',
        transitCountries: [],
        carrier: '',
        routeDetails: {},
      },
      needProfiling: {
        complete: false,
        medicines: [],
        accessibilityNeeds: [],
        specialRequirements: [],
      },
      ruleMatching: {
        complete: false,
        applicableRules: [],
        satisfiedRules: [],
        flaggedRules: [],
        conflictingRules: [],
      },
      checklistGeneration: {
        complete: false,
        checklist: {},
        itinerary: {},
        saveState: {},
      },
      userReview: {
        complete: false,
        userConfirmed: false,
        exportFormat: '',
        exportDestination: '',
      },
    },
    status: {
      currentStage: 'routeSelection',
      inProgress: false,
      complete: false,
      error: null,
      lastUpdated: now,
    },
    createdAt: now,
    updatedAt: now,
    sourceReferences: opts.sourceReferences || [],
    dataMinimisation: {
      excludedSensitiveData: [],
      consentGiven: false,
      retentionDays: 30, // Default 30-day retention
    },
  }
}

/**
 * Advances the workflow to the next stage.
 * @param {Object} workflow - Current workflow instance
 * @param {string} nextStage - Name of the next stage
 * @returns {Object} Updated workflow instance
 */
export function advanceStage(workflow, nextStage) {
  const stageNames = [
    'routeSelection',
    'needProfiling',
    'ruleMatching',
    'checklistGeneration',
    'userReview',
  ]
  const currentIndex = stageNames.indexOf(workflow.status.currentStage)
  const nextIndex = currentIndex + 1

  if (nextIndex >= stageNames.length) {
    // Workflow is complete
    workflow.status.currentStage = 'userReview'
    workflow.status.complete = true
    workflow.status.inProgress = false
    workflow.updatedAt = new Date().toISOString()
    return workflow
  }

  workflow.status.currentStage = stageNames[nextIndex]
  workflow.status.inProgress = true
  workflow.status.complete = false
  workflow.updatedAt = new Date().toISOString()
  return workflow
}

/**
 * Completes the workflow and generates a summary.
 * @param {Object} workflow - Current workflow instance
 * @returns {Object} Updated workflow instance with completion summary
 */
export function completeWorkflow(workflow) {
  workflow.status.currentStage = 'userReview'
  workflow.status.complete = true
  workflow.status.inProgress = false
  workflow.updatedAt = new Date().toISOString()

  // Generate summary
  workflow.summary = {
    totalRulesEvaluated: workflow.stages.ruleMatching.applicableRules.length,
    rulesSatisfied: workflow.stages.ruleMatching.satisfiedRules.length,
    rulesFlagged: workflow.stages.ruleMatching.flaggedRules.length,
    rulesConflicting: workflow.stages.ruleMatching.conflictingRules.length,
    destination: workflow.stages.routeSelection.destination,
    workflowId: workflow.id,
  }

  return workflow
}

/**
 * Validates a workflow model instance.
 * @param {Object} workflow - Workflow model to validate
 * @returns {Object} Validation result with isValid and errors array
 */
export function validateWorkflow(workflow) {
  const errors = []

  if (!workflow.id) errors.push('Workflow ID is required')
  if (!workflow.name) errors.push('Workflow name is required')
  if (!workflow.stages) errors.push('Workflow stages are required')

  // Validate stages exist
  const requiredStages = [
    'routeSelection',
    'needProfiling',
    'ruleMatching',
    'checklistGeneration',
    'userReview',
  ]
  const stageNames = Object.keys(workflow.stages)
  for (const stage of requiredStages) {
    if (!stageNames.includes(stage)) {
      errors.push(`Missing required stage: ${stage}`)
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}