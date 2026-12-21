/**
 * Workflow State Schema
 * States and transitions for the grievance/incident handling workflow.
 *
 * Workflow stages:
 * 1. classify - User classifies their issue
 * 2. evidence - User collects and submits evidence
 * 3. route - System routes to appropriate authorities
 * 4. resources - User receives jurisdiction-specific resources
 * 5. action - User takes action (or is guided on next steps)
 * 6. complete - Grievance marked complete/resolved
 * 7. save-resume - Progress saved for later continuation
 */
export const workflowStates = {
  // Initial state - user starts here
  classify: {
    id: 'classify',
    name: 'Classify Your Issue',
    description: 'Select the type of grievance and country involved',
    isTerminal: false,
    nextStates: ['evidence'],
    validation: {
      required: ['country', 'incidentCategory'],
      optional: ['previousExperience'],
    },
  },
  // User collects and documents evidence
  evidence: {
    id: 'evidence',
    name: 'Document Evidence',
    description: 'Upload and categorize evidence documents',
    isTerminal: false,
    nextStates: ['route', 'classify'],
    validation: {
      required: ['evidenceItems'],
      optional: ['chronology'],
    },
    // Minimum evidence required per category
    minimumEvidence: {
      'agent-fraud': ['advertisement', 'agent-credentials', 'payment-receipt'],
      'tuition-refund': ['offer-letter', 'payment-receipt', 'refund-clause'],
      'visa-rejection': ['visa-rejection-letter', 'payment-receipt'],
      'misrepresentation': ['advertisement', 'payment-receipt'],
      'scholarship-fraud': ['scholarship-document', 'payment-receipt'],
    },
  },
  // System routes to appropriate authorities
  route: {
    id: 'route',
    name: 'Routing & Authorities',
    description: 'Receive jurisdiction-specific next steps and authorities',
    isTerminal: false,
    nextStates: ['resources', 'evidence'],
    validation: {
      required: ['routedAuthorities', 'sourceCitations'],
      optional: ['alternativeRoutes'],
    },
  },
  // User receives resources and plain-language explanations
  resources: {
    id: 'resources',
    name: 'Resources & Next Steps',
    description: 'Jurisdiction-specific guidance, forms, and contact information',
    isTerminal: false,
    nextStates: ['action', 'route'],
    validation: {
      required: ['countrySpecificResources', 'plainLanguageExplanations'],
      optional: ['additionalLinks'],
    },
  },
  // User takes action or is guided on what to do
  action: {
    id: 'action',
    name: 'Take Action',
    description: 'Guided actions or user-controlled next steps',
    isTerminal: false,
    nextStates: ['complete', 'resources'],
    validation: {
      required: ['urgentActions', 'userControlledActions'],
      optional: ['templateMessages'],
    },
    // Distinguishes urgent vs routine
    urgentActions: [
      'Contact bank to stop payment',
      'Report to embassy for physical safety',
      'Freeze compromised accounts',
    ],
    routineActions: [
      'File complaint with consumer forum',
      'Write to institution',
      'Submit to regulator',
    ],
  },
  // Grievance marked complete/resolved
  complete: {
    id: 'complete',
    name: 'Complete',
    description: 'Grievance processed; user receives export and summary',
    isTerminal: true,
    nextStates: [],
    validation: {
      required: ['exportData', 'summary'],
      optional: ['feedback'],
    },
  },
  // Save/resume state
  saveResume: {
    id: 'save-resume',
    name: 'Save Progress',
    description: 'Save current progress for later continuation',
    isTerminal: false,
    nextStates: ['classify', 'evidence', 'route'],
    validation: {
      required: ['savedState'],
      optional: ['lastVisitedState'],
    },
  },
}

export default {
  workflowStates,
  // Get state by ID
  getById: (id) => {
    return Object.values(workflowStates).find(s => s.id === id) || { id: 'unknown', name: 'Unknown', isTerminal: false }
  },
  // Get all states
  getAll: () => Object.values(workflowStates),
  // Get next state from current
  getNextState: (currentId) => {
    const current = this.getById(currentId)
    return current.nextStates[current.nextStates.length - 1] || 'evidence'
  },
  // Get previous state
  getPreviousState: (currentId) => {
    const current = this.getById(currentId)
    const allIds = Object.keys(workflowStates)
    const currentIndex = allIds.indexOf(currentId)
    return currentIndex > 0 ? allIds[currentIndex - 1] : null
  },
  // Check if state is terminal
  isTerminal: (id) => {
    const state = this.getById(id)
    return state.isTerminal
  },
  // Get urgent actions for a state
  getUrgentActions: (id) => {
    const state = this.getById(id)
    if (state.id === 'action') {
      return workflowStates.action.urgentActions
    }
    return []
  },
  // Get routine actions for a state
  getRoutineActions: (id) => {
    const state = this.getById(id)
    if (state.id === 'action') {
      return workflowStates.action.routineActions
    }
    return []
  },
}