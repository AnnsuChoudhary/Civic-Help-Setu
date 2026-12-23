/**
 * # Telecom Outage and Compensation Workflow State Fixtures (#3850)
 * 
 * Default workflow state records for the telecom outage reporting and
 * consumer compensation claim journey.
 * 
 * These fixtures represent typical user journeys through the outage
 * report -> compensation claim -> escalation -> resolution pipeline.
 */

import { createWorkflowState, transitionToNextStep, markEvidenceComplete, addEscalation, updateCompensation, setError, clearError } from '../../schemas/workflow-state-schema.js';

// Fixture 1: Initial outage report - user just reported a broadband outage
const initialOutageReport = createWorkflowState({
  id: 'wf_outage_001',
  currentStep: 'outage-report',
  outage: {
    reportedAt: new Date().toISOString(),
    serviceType: 'broadband',
    severity: 'high',
    affectedAreas: [
      { pincode: '110001', circle: 'Delhi', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Complete broadband internet outage lasting over 2 hours, no connectivity',
    reportedIssue: 'No internet connectivity',
  },
  compensation: {
    claimed: false,
    amount: null,
    status: 'not-claimed',
    eligibility: null,
    lastReviewed: null,
  },
  evidence: [],
  escalation: {
    requested: false,
    level: 1,
    requestedAt: null,
    reviewedBy: null,
    status: 'pending',
  },
  userConsent: {
    dataShare: false,
    receiveUpdates: false,
    anonymizedAnalytics: true,
  },
  reviewHistory: [],
});

// Fixture 2: Service status check - user verifying outage status with operator
const serviceStatusCheck = createWorkflowState({
  id: 'wf_outage_002',
  currentStep: 'service-status',
  outage: {
    reportedAt: '2025-12-15T14:30:00Z',
    serviceType: 'broadband',
    severity: 'medium',
    affectedAreas: [
      { pincode: '110001', circle: 'Delhi', affectedCount: 3 },
      { pincode: '110002', circle: 'Delhi', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Intermittent broadband connectivity, speeds below promised levels',
    reportedIssue: 'Slow speeds and frequent disconnections',
  },
  compensation: {
    claimed: false,
    amount: null,
    status: 'not-claimed',
    eligibility: null,
    lastReviewed: null,
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'speed-test',
      label: 'Speed test results (3 consecutive tests)',
      description: 'Download/upload speeds measured at 2-5 Mbps vs promised 50 Mbps',
      uploadedAt: '2025-12-15T15:00:00Z',
      isComplete: false,
    },
  ],
  escalation: {
    requested: false,
    level: 1,
    requestedAt: null,
    reviewedBy: null,
    status: 'pending',
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-15T14:35:00Z',
    },
  ],
});

// Fixture 3: Compensation assessment - user filing a compensation claim
const compensationAssessment = createWorkflowState({
  id: 'wf_claim_001',
  currentStep: 'compensation-assess',
  outage: {
    reportedAt: '2025-12-10T09:00:00Z',
    serviceType: 'broadband',
    severity: 'high',
    affectedAreas: [
      { pincode: '110001', circle: 'Delhi', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Complete broadband internet outage lasting 36 hours',
    reportedIssue: 'No internet connectivity for 36 hours',
  },
  compensation: {
    claimed: true,
    amount: 500, // 2% of estimated monthly bill
    status: 'pending',
    eligibility: 'eligible',
    lastReviewed: new Date().toISOString(),
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'bill-screenshot',
      label: 'Monthly broadband bill screenshot',
      description: 'Bill showing INR 2,500 monthly charges',
      uploadedAt: '2025-12-10T10:00:00Z',
      isComplete: true,
    },
    {
      id: 'evidence_2',
      type: 'outage-log',
      label: 'Outage duration log',
      description: 'Documented outage periods from router logs',
      uploadedAt: '2025-12-10T10:30:00Z',
      isComplete: true,
    },
  ],
  escalation: {
    requested: true,
    level: 2,
    requestedAt: '2025-12-11T09:00:00Z',
    reviewedBy: 'nsoc26-reviewer',
    status: 'pending',
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-10T09:10:00Z',
    },
    {
      step: 'compensation-assess',
      timestamp: '2025-12-10T11:00:00Z',
    },
  ],
});

// Fixture 4: Evidence submission - user providing supporting documents
const evidenceSubmission = createWorkflowState({
  id: 'wf_claim_002',
  currentStep: 'evidence-submit',
  outage: {
    reportedAt: '2025-12-12T16:00:00Z',
    serviceType: 'mobile',
    severity: 'medium',
    affectedAreas: [
      { pincode: '400001', circle: 'Mumbai', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Mobile network outage in specific area',
    reportedIssue: 'No mobile signal in area',
  },
  compensation: {
    claimed: false,
    amount: null,
    status: 'not-claimed',
    eligibility: null,
    lastReviewed: null,
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'screenshot',
      label: 'Network signal screenshot',
      description: 'No signal bars displayed',
      uploadedAt: '2025-12-12T16:15:00Z',
      isComplete: true,
    },
    {
      id: 'evidence_2',
      type: 'sms',
      label: 'SMS from operator about outage',
      description: 'Received SMS stating "network maintenance in your area"',
      uploadedAt: '2025-12-12T16:30:00Z',
      isComplete: true,
    },
  ],
  escalation: {
    requested: false,
    level: 1,
    requestedAt: null,
    reviewedBy: null,
    status: 'pending',
  },
  userConsent: {
    dataShare: true,
    receiveUpdates: true,
    anonymizedAnalytics: true,
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-12T16:10:00Z',
    },
  ],
});

// Fixture 5: Escalation queue - claim escalated to higher level
const escalationQueue = createWorkflowState({
  id: 'wf_claim_003',
  currentStep: 'escalation-queue',
  outage: {
    reportedAt: '2025-12-08T08:00:00Z',
    serviceType: 'fiber',
    severity: 'critical',
    affectedAreas: [
      { pincode: '560001', circle: 'Bangalore', affectedCount: 50 },
    ],
    reportedBy: 'user',
    description: 'Critical fiber outage affecting business customers',
    reportedIssue: 'Complete fiber outage, business impact',
  },
  compensation: {
    claimed: true,
    amount: 2000,
    status: 'approved',
    eligibility: 'eligible',
    lastReviewed: '2025-12-15T10:00:00Z',
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'contract',
      label: 'Fiber connection contract',
      description: 'Business fiber connection agreement',
      uploadedAt: '2025-12-08T09:00:00Z',
      isComplete: true,
    },
  ],
  escalation: {
    requested: true,
    level: 3,
    requestedAt: '2025-12-10T08:00:00Z',
    reviewedBy: 'ombudsman',
    status: 'in-review',
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-08T08:10:00Z',
    },
    {
      step: 'compensation-assess',
      timestamp: '2025-12-08T09:00:00Z',
    },
    {
      step: 'escalation-queue',
      timestamp: '2025-12-10T08:00:00Z',
    },
    {
      step: 'review',
      timestamp: '2025-12-15T10:00:00Z',
    },
  ],
});

// Fixture 6: Resolution - claim resolved/closed
const resolution = createWorkflowState({
  id: 'wf_claim_004',
  currentStep: 'resolution',
  outage: {
    reportedAt: '2025-12-01T07:00:00Z',
    serviceType: 'landline',
    severity: 'low',
    affectedAreas: [
      { pincode: '600001', circle: 'Chennai', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Landline static noise issue',
    reportedIssue: 'Static noise on landline',
  },
  compensation: {
    claimed: true,
    amount: 100,
    status: 'paid',
    eligibility: 'eligible',
    lastReviewed: '2025-12-15T14:00:00Z',
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'complaint-reference',
      label: 'Complaint reference number',
      description: 'SR number: TN-LL-2025-1201-001',
      uploadedAt: '2025-12-01T08:00:00Z',
      isComplete: true,
    },
  ],
  escalation: {
    requested: false,
    level: 1,
    requestedAt: null,
    reviewedBy: null,
    status: 'resolved',
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-01T07:10:00Z',
    },
    {
      step: 'compensation-assess',
      timestamp: '2025-12-01T08:00:00Z',
    },
    {
      step: 'resolution',
      timestamp: '2025-12-15T14:00:00Z',
    },
  ],
  saveStatus: 'saved',
  timestamps: {
    startedAt: '2025-12-01T07:00:00Z',
    lastUpdated: '2025-12-15T14:30:00Z',
    savedAt: '2025-12-15T14:30:00Z',
  },
});

// Fixture 7: Stale source scenario - for testing stale data handling
const staleSourceState = createWorkflowState({
  id: 'wf_stale_001',
  currentStep: 'compensation-assess',
  outage: {
    reportedAt: '2025-11-01T08:00:00Z',
    serviceType: 'broadband',
    severity: 'high',
    affectedAreas: [
      { pincode: '110001', circle: 'Delhi', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Broadband outage from November',
    reportedIssue: 'Old outage report',
  },
  compensation: {
    claimed: false,
    amount: null,
    status: 'not-claimed',
    eligibility: 'pending',
    lastReviewed: '2024-01-15T00:00:00Z', // Very old - stale
  },
  evidence: [],
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-11-01T08:10:00Z',
    },
  ],
});

// Fixture 8: Error state - for testing error handling
const errorState = createWorkflowState({
  id: 'wf_error_001',
  currentStep: 'outage-report',
  error: {
    code: 'offline',
    message: 'Network connection unavailable. Please check your internet connection and try again.',
    recoverable: true,
  },
  timestamps: {
    startedAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
    savedAt: null,
  },
});

// Fixture 9: Complete workflow - end-to-end journey
const completeWorkflow = createWorkflowState({
  id: 'wf_complete_001',
  currentStep: 'complete',
  outage: {
    reportedAt: '2025-12-01T10:00:00Z',
    serviceType: 'broadband',
    severity: 'medium',
    affectedAreas: [
      { pincode: '110001', circle: 'Delhi', affectedCount: 1 },
    ],
    reportedBy: 'user',
    description: 'Broadband service interruption',
    reportedIssue: 'Internet not working',
  },
  compensation: {
    claimed: true,
    amount: 500,
    status: 'paid',
    eligibility: 'eligible',
    lastReviewed: '2025-12-15T12:00:00Z',
  },
  evidence: [
    {
      id: 'evidence_1',
      type: 'bill-screenshot',
      label: 'Monthly bill',
      description: 'Broadband bill screenshot',
      uploadedAt: '2025-12-01T10:30:00Z',
      isComplete: true,
    },
  ],
  escalation: {
    requested: false,
    level: 1,
    requestedAt: null,
    reviewedBy: null,
    status: 'resolved',
  },
  reviewHistory: [
    {
      step: 'outage-report',
      timestamp: '2025-12-01T10:05:00Z',
    },
    {
      step: 'compensation-assess',
      timestamp: '2025-12-01T10:30:00Z',
    },
    {
      step: 'escalation-queue',
      timestamp: '2025-12-05T09:00:00Z',
    },
    {
      step: 'review',
      timestamp: '2025-12-10T14:00:00Z',
    },
    {
      step: 'resolution',
      timestamp: '2025-12-15T12:00:00Z',
    },
  ],
  saveStatus: 'saved',
  timestamps: {
    startedAt: '2025-12-01T10:00:00Z',
    lastUpdated: '2025-12-15T12:00:00Z',
    savedAt: '2025-12-15T12:00:00Z',
  },
});

/**
 * Transition examples for workflow state.
 */
const transitionedFromInitial = transitionToNextStep(initialOutageReport, 'service-status');
const transitionedToClaim = transitionToNextStep(compensationAssessment, 'evidence-submit');
const evidenceMarked = markEvidenceComplete(compensationAssessment, 'evidence_1');
const escalationAdded = addEscalation(compensationAssessment, {
  requested: true,
  level: 2,
  status: 'pending',
});
const compensationUpdated = updateCompensation(compensationAssessment, {
  status: 'approved',
  assessedAmount: 500,
  eligibility: 'eligible',
});

// Export all workflow state fixtures
export const WorkflowFixtures = {
  INITIAL_OUTAGE_REPORT: initialOutageReport,
  SERVICE_STATUS_CHECK: serviceStatusCheck,
  COMPENSATION_ASSESSMENT: compensationAssessment,
  EVIDENCE_SUBMISSION: evidenceSubmission,
  ESCALATION_QUEUE: escalationQueue,
  RESOLUTION: resolution,
  STALE_SOURCE: staleSourceState,
  ERROR_STATE: errorState,
  COMPLETE_WORKFLOW: completeWorkflow,
};

// Export transition examples
export { transitionedFromInitial, transitionedToClaim, evidenceMarked, escalationAdded, compensationUpdated };

// Export individual fixtures for direct imports
export default {
  initialOutageReport,
  serviceStatusCheck,
  compensationAssessment,
  evidenceSubmission,
  escalationQueue,
  resolution,
  staleSourceState,
  errorState,
  completeWorkflow,
};