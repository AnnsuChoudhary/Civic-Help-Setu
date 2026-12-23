/**
 * src/features/nsoc26-3849-public-utility-bill-dispute-meter-test/__fixtures__/utility-bill-fixtures.js
 * 
 * Synthetic fixtures for the utility bill dispute and meter-test workflow.
 * 
 * These fixtures cover:
 * - Normal operation scenarios
 * - Boundary conditions
 * - Conflict resolution (conflicting sources)
 * - Offline/error handling
 * - Privacy safeguards
 * - Version changes and stale data detection
 */

import {
  UtilityBill,
  hasForbiddenPII,
  UTILITY_TYPES,
  DISPUTE_STATUSES,
  METER_TEST_STATUSES,
  METER_TEST_REQUEST_REASONS,
  validateMeterTestEligibility,
  detectDuplicateAndRelatedBills,
  processNewBillSubmission,
  submitBillDispute,
  requestMeterTest,
  markMeterTestInProgress,
  markMeterTestCompleted,
  addGrievanceRoute,
  evaluateBillDuplicateDetector,
} from '../../models/billService.js';
import { Clamp } from 'react';

// ---------------------------------------------------------------------------
// NORMAL OPERATION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Normal bill submission without duplicates
 */
export const NORMAL_BILL_SUBMISSION = {
  title: 'High electricity bill this month',
  description: 'Monthly electricity bill much higher than usual',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billReferenceId: 'EB/2026/101',
  billAmount: 8500,
  billingPeriod: '2026-11',
  billDate: '2026-11-15T10:00:00Z',
};

/**
 * Normal bill submission with valid data
 */
export const NORMAL_BILL_WITH_DUPLICATE = {
  title: 'High electricity bill this month',
  description: 'Monthly electricity bill much higher than usual',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billReferenceId: 'EB/2026/101',
  billAmount: 8500,
  billingPeriod: '2026-11',
  billDate: '2026-11-15T10:00:00Z',
};

/**
 * Bill submission that should trigger duplicate detection
 */
export const BILL_WITH_POTENTIAL_DUPLICATE = {
  title: 'High water bill this month',
  description: 'Monthly water bill much higher than usual',
  utilityType: 'Water',
  jurisdiction: 'Mumbai Circle 2',
  consumerNumber: 'MC2-2026-0456',
  billReferenceId: 'WS/2026/101',
  billAmount: 3200,
  billingPeriod: '2026-11',
  billDate: '2026-11-10T10:00:00Z',
};

// ---------------------------------------------------------------------------
// BOUNDARY CONDITION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Boundary: Empty utility type
 */
export const BOUNDARY_EMPTY_UTILITY = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: '',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
};

/**
 * Boundary: Empty jurisdiction
 */
export const BOUNDARY_EMPTY_JURISDICTION = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: 'Electricity',
  jurisdiction: '',
  consumerNumber: 'DW5-2026-00123',
};

/**
 * Boundary: Bill amount zero (should fail meter test eligibility)
 */
export const BOUNDARY_BILL_AMOUNT_ZERO = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billAmount: 0,
  billingPeriod: '2026-11',
  billDate: '2026-11-15T10:00:00Z',
};

/**
 * Boundary: Bill amount negative
 */
export const BOUNDARY_BILL_AMOUNT_NEGATIVE = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billAmount: -100,
  billingPeriod: '2026-11',
  billDate: '2026-11-15T10:00:00Z',
};

/**
 * Boundary: Very old bill (beyond 180 days for meter test)
 */
export const BOUNDARY_OLD_BILL = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billAmount: 8500,
  billingPeriod: '2026-01', // Old - January 2026
  billDate: '2026-01-15T10:00:00Z', // Beyond 180 days
};

/**
 * Boundary: Future bill date
 */
export const BOUNDARY_FUTURE_BILL = {
  title: 'Test bill',
  description: 'Test description',
  utilityType: 'Electricity',
  jurisdiction: 'Delhi Ward 5',
  consumerNumber: 'DW5-2026-00123',
  billAmount: 8500,
  billingPeriod: '2026-11',
  billDate: '2027-01-15T10:00:00Z', // Future date
};

// ---------------------------------------------------------------------------
// CONFLICTING SOURCES FIXTURES
// ---------------------------------------------------------------------------

/**
 * Conflicting utility types (Electricity vs Water)
 */
export const CONFLICTING_UTILITY_TYPES = {
  caseA: {
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  caseB: {
    title: 'High water bill',
    description: 'Test',
    utilityType: 'Water',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'WS/2026/101',
    billAmount: 3200,
    billingPeriod: '2026-11',
    billDate: '2026-11-17T10:00:00Z',
  },
};

/**
 * Conflicting jurisdictions (same utility, different jurisdiction)
 */
export const CONFLICTING_JURISDICTIONS = {
  caseA: {
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  caseB: {
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Mumbai Circle 2',
    consumerNumber: 'MC2-2026-0456',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-17T10:00:00Z',
  },
};

/**
 * Conflicting billing periods (same month vs different month)
 */
export const CONFLICTING_BILLING_PERIODS = {
  caseA: {
    title: 'November electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  caseB: {
    title: 'May electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-05', // Different billing period
    billDate: '2026-05-15T10:00:00Z',
  },
};

/**
 * Confirmed reference ID match (should increase confidence)
 */
export const MATCHING_REFERENCE_IDS = {
  caseA: {
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  caseB: {
    title: 'Same electricity bill reference',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101', // Same reference ID
    billAmount: 8700,
    billingPeriod: '2026-11',
    billDate: '2026-11-17T10:00:00Z',
  },
};

// ---------------------------------------------------------------------------
// OFFLINE/ERROR HANDLING FIXTURES
// ---------------------------------------------------------------------------

/**
 * Error: Forbidden PII detection
 */
export const ERROR_PII_DETECTION = {
  billData: {
    title: 'Test bill',
    description: 'Test with Aadhaar 1234 5678 9012',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'Aadhaar:123456789012', // Should trigger PII check
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  expectError: 'Bill must not contain full account numbers, PAN, or personal phone numbers beyond jurisdiction-scoped consumer identifiers.',
};

/**
 * Error: Invalid utility type
 */
export const ERROR_INVALID_UTILITY_TYPE = {
  billData: {
    title: 'Test bill',
    description: 'Test description',
    utilityType: 'Internet', // Invalid type
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
  },
  expectError: 'Invalid utility type: Internet. Must be one of: Electricity, Water, Gas.',
};

/**
 * Error: Missing required fields
 */
export const ERROR_MISSING_REQUIRED = {
  billData: {
    title: '',
    description: '',
    utilityType: '',
    jurisdiction: '',
    consumerNumber: '',
  },
  expectError: 'Jurisdiction is required for utility bill submission',
};

// ---------------------------------------------------------------------------
// VERSION CHANGES AND STALE DATA FIXTURES
// ---------------------------------------------------------------------------

/**
 * Version change: Updating bill amount
 */
export const VERSION_CHANGE_BILL_AMOUNT = {
  originalBill: {
    caseId: 'UTILITYBILL-101',
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
    submittedAt: new Date(),
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    disputeStatus: 'none',
    meterTestRequested: 'none',
    meterTestStatus: null,
    grievanceRoutes: [],
    changeHistory: [],
    isActive: true,
  },
  updatedBillAmount: 9200,
  expectedUpdatedAmount: 9200,
};

/**
 * Version change: Submitting dispute
 */
export const VERSION_CHANGE_SUBMIT_DISPUTE = {
  originalBill: {
    caseId: 'UTILITYBILL-101',
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
    submittedAt: new Date(),
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    disputeStatus: 'none',
    meterTestRequested: 'none',
    meterTestStatus: null,
    grievanceRoutes: [],
    changeHistory: [],
    isActive: true,
  },
  expectedDisputeStatus: 'submitted',
};

/**
 * Stale data: Bill version outdated (change history detection)
 */
export const STALE_DATA_DETECTION = {
  staleBill: {
    caseId: 'UTILITYBILL-101',
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
    versionLastVerified: '2026-11-20T10:00:00Z', // Stale - 3 days ago
    changeHistory: [],
  },
  currentDate: new Date('2026-11-25T10:00:00Z'), // 5 days later - should detect stale
};

/**
 * Change history entry test
 */
export const CHANGE_HISTORY_ENTRY = {
  billWithChanges: {
    caseId: 'UTILITYBILL-101',
    title: 'High electricity bill',
    description: 'Test',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123',
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
    submittedAt: new Date(),
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    disputeStatus: 'none',
    meterTestRequested: 'none',
    meterTestStatus: null,
    grievanceRoutes: [],
    changeHistory: [
      {
        timestamp: new Date('2026-11-20T10:00:00Z').toISOString(),
        changedBy: 'reviewer_local',
        changes: ['disputeStatus'],
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// PRIVACY SAFEGUARDS FIXTURES
// ---------------------------------------------------------------------------

/**
 * Privacy: No full account numbers stored
 */
export const PRIVACY_NO_FULL_ACCOUNT = {
  billData: {
    title: 'Test bill',
    description: 'Test description',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'DW5-2026-00123', // Only jurisdiction-scoped
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  expectNoPII: true,
};

/**
 * Privacy: PAN number should be rejected
 */
export const PRIVACY_PAN_REJECTION = {
  billData: {
    title: 'Test bill',
    description: 'Test with PAN',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: 'ABCDE1234F', // PAN pattern - should be rejected
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  expectError: 'Bill must not contain full account numbers, PAN, or personal phone numbers beyond jurisdiction-scoped consumer identifiers.',
};

/**
 * Privacy: Personal phone number should be rejected
 */
export const PRIVACY_PHONE_REJECTION = {
  billData: {
    title: 'Test bill',
    description: 'Test with phone',
    utilityType: 'Electricity',
    jurisdiction: 'Delhi Ward 5',
    consumerNumber: '9810098100', // Phone pattern - should be rejected
    billReferenceId: 'EB/2026/101',
    billAmount: 8500,
    billingPeriod: '2026-11',
    billDate: '2026-11-15T10:00:00Z',
  },
  expectError: 'Bill must not contain full account numbers, PAN, or personal phone numbers beyond jurisdiction-scoped consumer identifiers.',
};

// ---------------------------------------------------------------------------
// EVALUATION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Precision/recall evaluation fixtures for the bill duplicate detector
 */
export const BILL_EVAL_FIXTURES = Object.freeze([
  {
    id: 'bill-syn-1',
    expectedDuplicate: true,
    caseA: {
      caseId: 'UTILITYBILL-101',
      title: 'High electricity bill discrepancy',
      description: 'Monthly electricity bill much higher than usual',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billReferenceId: 'EB/2026/101',
      billAmount: 8500,
      billingPeriod: '2026-11',
      billDate: '2026-11-15T10:00:00Z',
      submittedAt: '2026-11-20T10:00:00Z',
    },
    caseB: {
      caseId: 'UTILITYBILL-102',
      title: 'Electricity bill much higher than usual',
      description: 'Monthly electricity bill much higher than usual - duplicate report',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-00123',
      billReferenceId: 'EB/2026/101',
      billAmount: 8700,
      billingPeriod: '2026-11',
      billDate: '2026-11-17T10:00:00Z',
      submittedAt: '2026-11-22T10:00:00Z',
    },
  },
  {
    id: 'bill-syn-2',
    expectedDuplicate: true,
    caseA: {
      caseId: 'UTILITYBILL-201',
      title: 'Water leakage causing high bill',
      description: 'Water bill suddenly increased due to leakage',
      utilityType: 'Water',
      jurisdiction: 'Mumbai Circle 2',
      consumerNumber: 'MC2-2026-0456',
      billReferenceId: 'WS/2026/44',
      billAmount: 3200,
      billingPeriod: '2026-11',
      billDate: '2026-11-10T10:00:00Z',
      submittedAt: '2026-11-18T10:00:00Z',
    },
    caseB: {
      caseId: 'UTILITYBILL-202',
      title: 'High water bill due to leakage',
      description: 'Water bill increased due to detected leakage',
      utilityType: 'Water',
      jurisdiction: 'Mumbai Circle 2',
      consumerNumber: 'MC2-2026-0456',
      billReferenceId: 'WS/2026/44',
      billAmount: 3100,
      billingPeriod: '2026-11',
      billDate: '2026-11-12T10:00:00Z',
      submittedAt: '2026-11-20T10:00:00Z',
    },
  },
  {
    id: 'bill-syn-3',
    expectedDuplicate: false,
    caseA: {
      caseId: 'UTILITYBILL-301',
      title: 'Gas leak safety concern',
      description: 'Smell of gas near meter, safety inspection needed',
      utilityType: 'Gas',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-0987',
      billReferenceId: 'GB/2026/901',
      billAmount: 1200,
      billingPeriod: '2026-11',
      billDate: '2026-11-20T10:00:00Z',
      submittedAt: '2026-11-21T10:00:00Z',
    },
    caseB: {
      caseId: 'UTILITYBILL-302',
      title: 'Water pipe burst',
      description: 'Burst pipe causing water logging',
      utilityType: 'Water',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-0111',
      billReferenceId: 'WS/2026/55',
      billAmount: 4500,
      billingPeriod: '2026-11',
      billDate: '2026-11-18T10:00:00Z',
      submittedAt: '2026-11-22T10:00:00Z',
    },
  },
  {
    id: 'bill-syn-4',
    expectedDuplicate: false,
    caseA: {
      caseId: 'UTILITYBILL-401',
      title: 'Winter electricity spike',
      description: 'Electricity bill unusually high during winter months',
      utilityType: 'Electricity',
      jurisdiction: 'Lucknow Ward 2',
      consumerNumber: 'LW2-2026-0222',
      billReferenceId: 'EB/2026/11',
      billAmount: 7200,
      billingPeriod: '2026-11',
      billDate: '2026-11-01T10:00:00Z',
      submittedAt: '2026-11-05T10:00:00Z',
    },
    caseB: {
      caseId: 'UTILITYBILL-402',
      title: 'Summer electricity spike',
      description: 'Electricity bill unusually high during summer months',
      utilityType: 'Electricity',
      jurisdiction: 'Lucknow Ward 2',
      consumerNumber: 'LW2-2026-0333',
      billReferenceId: 'EB/2026/99',
      billAmount: 6800,
      billingPeriod: '2026-05', // Different billing period
      billDate: '2026-05-15T10:00:00Z',
      submittedAt: '2026-05-20T10:00:00Z',
    },
  },
  {
    id: 'bill-syn-5',
    expectedDuplicate: false,
    caseA: {
      caseId: 'UTILITYBILL-501',
      title: 'Commercial electricity dispute',
      description: 'High electricity bill for commercial premises',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-0555',
      billReferenceId: 'EB/2026/222',
      billAmount: 15000,
      billingPeriod: '2026-11',
      billDate: '2026-11-10T10:00:00Z',
      submittedAt: '2026-11-15T10:00:00Z',
    },
    caseB: {
      caseId: 'UTILITYBILL-502',
      title: 'Residential electricity dispute',
      description: 'High electricity bill for residential premises',
      utilityType: 'Electricity',
      jurisdiction: 'Delhi Ward 5',
      consumerNumber: 'DW5-2026-0666',
      billReferenceId: 'EB/2026/333',
      billAmount: 4500,
      billingPeriod: '2026-11',
      billDate: '2026-11-12T10:00:00Z',
      submittedAt: '2026-11-17T10:00:00Z',
    },
  },
]);

/**
 * Evaluate bill duplicate detector precision and recall on synthetic fixtures
 */
export function evaluateBillWorkflow(fixtures = BILL_EVAL_FIXTURES) {
  let tp = 0;
  let fp = 0;
  let fn = 0;

  for (const fx of fixtures) {
    const res = detectDuplicateAndRelatedBills(fx.caseA, [fx.caseB]);
    const predictedDuplicate = res.suggestions.some((s) => s.classification === 'LIKELY_DUPLICATE');
    if (predictedDuplicate && fx.expectedDuplicate) tp += 1;
    else if (predictedDuplicate && !fx.expectedDuplicate) fp += 1;
    else if (!predictedDuplicate && fx.expectedDuplicate) fn += 1;
  }

  const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : 1;
  const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : 1;
  return { totalFixtures: fixtures.length, tp, fp, fn, precision, recall };
}

// Export all fixtures and utilities for test imports
export {
  UTILITY_TYPES,
  DISPUTE_STATUSES,
  METER_TEST_STATUSES,
  METER_TEST_REQUEST_REASONS,
  validateMeterTestEligibility,
  hasForbiddenPII,
  UtilityBill,
};