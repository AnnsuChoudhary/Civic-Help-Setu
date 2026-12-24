/**
 * Workflow State Basic Fixture
 * 
 * Default workflow state for NRI banking guidance journey.
 */

import { createWorkflowState } from '../../schemas/workflow-state-schema.js';

const workflowState = createWorkflowState({
  currentStep: 'status-select',
  residencyStatus: {
    status: 'NRI',
    country: 'US',
    effectiveDate: '2024-06-01',
  },
  country: { code: 'US', name: 'United States' },
  transactionCategory: {
    category: 'pension',
    sourceCountry: 'US',
    isCrossBorder: true,
  },
  accountType: 'NRE',
  kycStatus: {
    kycUpdated: false,
    kycDate: null,
    kycAuthorities: [],
  },
  repatriationStatus: {
    documentationComplete: false,
    documents: [],
    form15caStatus: 'not-started',
  },
  evidence: [],
  consent: {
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
  error: {},
});

export default workflowState;