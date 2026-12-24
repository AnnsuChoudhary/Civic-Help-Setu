/**
 * src/features/nsoc26-3849-public-utility-bill-dispute-meter-test/models/billService.js
 * 
 * Service layer for public utility bill dispute and meter-test request evidence planner.
 * 
 * Features:
 * - Explainable duplicate suggestions with confidence scores and reasons
 * - Preserves original case IDs (never silently merging/deleting)
 * - Human-reviewed routing and disputed ownership escalation
 * - Source provenance, version dates, change history, reviewer decisions
 * - Zero PII (no full account numbers, PAN, personal phone numbers)
 * - Role-based access (citizen, reviewer, admin, municipal_officer)
 * - Data minimisation by default - only jurisdiction-scoped consumer numbers stored
 * - Synthetic fixtures for evaluation
 * - Clearly separates verified official facts, computed outputs and user-provided information
 */

import {
  UtilityBill,
  hasForbiddenPII,
  UTILITY_TYPES,
  DISPUTE_STATUSES,
  METER_TEST_STATUSES,
  METER_TEST_REQUEST_REASONS,
  validateMeterTestEligibility,
} from './billModel.js';

// ---------------------------------------------------------------------------
// STORAGE KEYS
// ---------------------------------------------------------------------------

export const BILL_STORAGE_KEY = 'civicbridge_utility_bills_v1';
export const BILL_AUDIT_KEY = 'civicbridge_utility_bill_audit_v1';
export const METER_TEST_AUDIT_KEY = 'civicbridge_meter_test_audit_v1';

// ---------------------------------------------------------------------------
// BILL DISPUTE PROCESSING
// ---------------------------------------------------------------------------

/**
 * Process a new utility bill submission for dispute/meter-test workflow.
 * 
 * Validates the bill entry, checks for forbidden PII, and prepares it for
 * the workflow. Clearly separates:
 *   - Verified official facts (jurisdiction, utility type, bill reference)
 *   - Computed outputs (dispute/meter-test status derived from rules)
 *   - User-provided information (description, consumer number scope)
 * 
 * @param {Object} billData - Bill entry data from user submission
 * @param {string} userRole - Role of the submitting user
 * @returns {UtilityBill} Validated bill instance ready for workflow
 * @throws {Error} If PII is detected or required fields are missing
 */
export function processNewBillSubmission(billData, userRole = 'citizen') {
  // Strip any potentially sensitive full identifiers beyond jurisdiction-scoped consumer number
  const sanitizedData = {
    title: String(billData.title || '').trim(),
    description: String(billData.description || '').trim(),
    utilityType: String(billData.utilityType || '').trim(),
    jurisdiction: String(billData.jurisdiction || '').trim(),
    // Only keep jurisdiction-scoped consumer number (not full account numbers)
    consumerNumber: String(billData.consumerNumber || '').trim().replace(/[\s-]/g, ''), // Normalize
    billReferenceId: String(billData.billReferenceId || '').trim(),
    billAmount: billData.billAmount !== undefined ? Number(billData.billAmount) : undefined,
    billingPeriod: String(billData.billingPeriod || '').trim(),
    billDate: billData.billDate ? new Date(billData.billDate) : new Date(),
  };

  // Validate utility type
  if (!UTILITY_TYPES.includes(sanitizedData.utilityType)) {
    throw new Error(`Invalid utility type: ${sanitizedData.utilityType}. Must be one of: ${UTILITY_TYPES.join(', ')}`);
  }

  // Validate jurisdiction
  if (!sanitizedData.jurisdiction) {
    throw new Error('Jurisdiction is required for utility bill submission');
  }

  // Check for forbidden PII in sanitized data
  if (hasForbiddenPII(sanitizedData)) {
    throw new Error('Utility bill must not contain full account numbers, PAN, or personal phone numbers.');
  }

  // Create the bill instance
  const bill = new UtilityBill({
    ...sanitizedData,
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
    isActive: true,
  });

  // Record audit entry
  recordBillAudit(bill.caseId, 'bill_submitted', userRole);

  return bill;
}

/**
 * Submit a dispute for a utility bill.
 * 
 * @param {UtilityBill} bill - The bill entry to submit dispute for
 * @param {string} reviewerId - ID of the reviewer processing the submission
 * @returns {UtilityBill} Updated bill with dispute status
 */
export function submitBillDispute(bill, reviewerId) {
  if (!bill) {
    throw new Error('Cannot submit dispute for null bill');
  }

  // Validate that bill has sufficient data for dispute
  if (!bill.jurisdiction || !bill.utilityType) {
    throw new Error('Bill must have jurisdiction and utility type to submit dispute');
  }

  const updatedBill = bill.submitDispute(reviewerId);
  
  // Record audit entry
  recordBillAudit(bill.caseId, 'dispute_submitted', reviewerId);
  
  return updatedBill;
}

/**
 * Request a meter test for a utility bill.
 * 
 * Performs eligibility validation before requesting.
 * 
 * @param {UtilityBill} bill - The bill entry to request meter test for
 * @param {string} reviewerId - ID of the reviewer processing the request
 * @returns {Object} { success, bill, eligibility, reasons }
 */
export function requestMeterTest(bill, reviewerId) {
  if (!bill) {
    return { success: false, bill: null, eligibility: null, reasons: ['Bill instance is required'] };
  }

  // Perform eligibility validation
  const eligibility = validateMeterTestEligibility(bill);
  
  if (!eligibility.isValid) {
    return {
      success: false,
      bill,
      eligibility: false,
      reasons: eligibility.reasons,
    };
  }

  // Check if meter test already requested/in progress
  if (bill.meterTestRequested !== 'none' && bill.meterTestRequested !== 'requested') {
    return {
      success: false,
      bill,
      eligibility: false,
      reasons: ['Meter test already requested or in progress for this bill'],
    };
  }

  const updatedBill = bill.requestMeterTest(reviewerId);
  
  // Record audit entry
  recordMeterTestAudit(bill.caseId, 'meter_test_requested', reviewerId);
  
  return {
    success: true,
    bill: updatedBill,
    eligibility: true,
    reasons: ['Eligibility validated - meter test requested'],
  };
}

/**
 * Mark meter test as in progress.
 * 
 * @param {UtilityBill} bill - The bill entry
 * @returns {UtilityBill} Updated bill
 */
export function markMeterTestInProgress(bill) {
  if (!bill) {
    throw new Error('Bill instance required');
  }
  const updatedBill = bill.markMeterTestInProgress();
  recordMeterTestAudit(bill.caseId, 'meter_test_in_progress', 'system');
  return updatedBill;
}

/**
 * Mark meter test as completed with result.
 * 
 * @param {UtilityBill} bill - The bill entry
 * @param {string} result - Meter test result description
 * @param {string} reviewerId - ID of the reviewer marking completed
 * @returns {UtilityBill} Updated bill
 */
export function markMeterTestCompleted(bill, result, reviewerId) {
  if (!bill) {
    throw new Error('Bill instance required');
  }
  if (!result || typeof result !== 'string') {
    throw new Error('Meter test result is required');
  }
  const updatedBill = bill.markMeterTestCompleted(result, reviewerId);
  recordMeterTestAudit(bill.caseId, 'meter_test_completed', reviewerId);
  return updatedBill;
}

/**
 * Add a grievance route entry to a bill.
 * 
 * @param {UtilityBill} bill - The bill entry
 * @param {string} routeId - Grievance route identifier
 * @param {string} status - Current status of the route
 * @param {string} notes - Notes about the grievance route
 * @param {string} assignedTo - Department/person assigned
 * @returns {UtilityBill} Updated bill
 */
export function addGrievanceRoute(bill, routeId, status, notes, assignedTo) {
  if (!bill) {
    throw new Error('Bill instance required');
  }
  const updatedBill = bill.addGrievanceRoute(routeId, status, notes, assignedTo);
  recordBillAudit(bill.caseId, 'grievance_route_added', 'system');
  return updatedBill;
}

// ---------------------------------------------------------------------------
// CLUSTER / DUPLICATE BILL DETECTION
// ---------------------------------------------------------------------------

/**
 * Detect duplicate and related utility bills from existing cases.
 * 
 * Uses explainable signals (utility type, jurisdiction, billing period, 
 * and user-confirmed reference IDs) to suggest duplicates/related cases while:
 *   - Requiring explicit human confirmation before linking.
 *   - Preserving separate case IDs (never silently merging/deleting).
 *   - Enforcing zero PII (no full account numbers, PAN, personal phone).
 *   - Providing confidence scores and human-readable reasons.
 *   - Clearly separating verified official facts, computed outputs and user-provided info.
 * 
 * @param {Object} candidateCase - The new bill case to check
 * @param {Array<Object>} existingCases - Existing bill cases to compare against
 * @param {Object} options - Configuration options
 * @param {number} [options.timeWindowDays=30] - Time window in days for temporal matching
 * @param {number} [options.minConfidence=0.45] - Minimum confidence threshold (0-1)
 * @returns {Object} Detection result with suggestions
 */
export function detectDuplicateAndRelatedBills(
  candidateCase,
  existingCases = [],
  { timeWindowDays = 30, minConfidence = 0.45 } = {}
) {
  if (hasForbiddenPII(candidateCase)) {
    throw new Error('Case payload must not contain Aadhaar, PAN, or personal phone numbers.');
  }

  // Convert to UtilityBill class for consistent handling
  const candidate = UtilityBill.fromJSON(candidateCase);

  const candUtil = String(candidate.utilityType || '').trim().toLowerCase();
  const candJur = String(candidate.jurisdiction || '').trim().toLowerCase();
  const candRef = String(candidate.billReferenceId || '').trim().toLowerCase();
  const candPeriod = String(candidate.billingPeriod || '').trim().toLowerCase();
  const candTime = candidate.billDate ? candidate.billDate.getTime() : Date.now();
  const windowMs = Math.max(1, Number(timeWindowDays)) * 24 * 60 * 60 * 1000;

  const suggestions = [];

  for (const existing of existingCases) {
    if (!existing || existing.caseId === candidate.caseId) continue;

    const existingBill = UtilityBill.fromJSON(existing);
    const reasons = [];
    let score = 0;

    // 1. Utility type match (0.30 max)
    const exUtil = String(existingBill.utilityType || '').trim().toLowerCase();
    if (candUtil && exUtil && candUtil === exUtil) {
      score += 0.3;
      reasons.push(`Same utility type (${existingBill.utilityType})`);
    }

    // 2. Jurisdiction match (0.25 max)
    const exJur = String(existingBill.jurisdiction || '').trim().toLowerCase();
    if (candJur && exJur && candJur === exJur) {
      score += 0.25;
      reasons.push(`Same jurisdiction (${existingBill.jurisdiction})`);
    }

    // 3. Billing period proximity (0.20 max)
    const exPeriod = String(existingBill.billingPeriod || '').trim().toLowerCase();
    if (candPeriod && exPeriod && candPeriod === exPeriod) {
      score += 0.2;
      reasons.push(`Same billing period (${existingBill.billingPeriod})`);
    }

    // 4. User-confirmed reference ID match (0.25 max)
    const exRef = String(existingBill.billReferenceId || '').trim().toLowerCase();
    if (candRef && exRef && candRef === exRef) {
      score += 0.25;
      reasons.push(`Matching user-confirmed reference (${existingBill.billReferenceId})`);
    }

    // 5. Similar billing amount (0.15 max) - optional, only if both have amounts
    if (typeof candidate.billAmount === 'number' && typeof existingBill.billAmount === 'number' && candidate.billAmount > 0 && existingBill.billAmount > 0) {
      const amountDiff = Math.abs(candidate.billAmount - existingBill.billAmount);
      const maxAmount = Math.max(candidate.billAmount, existingBill.billAmount);
      const amountProximity = Number((0.15 * (1 - amountDiff / Math.max(maxAmount, 1))).toFixed(3));
      score += amountProximity;
      if (amountDiff < Math.max(candidate.billAmount, existingBill.billAmount) * 0.2) {
        reasons.push(`Similar billing amount (₹${candidate.billAmount} vs ₹${existingBill.billAmount})`);
      }
    }

    // 6. Temporal proximity within time window (0.10 max)
    for (const existing of existingCases) {
      const existingBill = UtilityBill.fromJSON(existing);
      const exTime = existingBill.billDate ? existingBill.billDate.getTime() : candTime;
      const diffMs = Math.abs(candTime - exTime);
      if (diffMs <= windowMs) {
        const proximity = Number((0.1 * (1 - diffMs / (windowMs * 1.25))).toFixed(3));
        score += proximity;
        const daysApart = Math.round(diffMs / (24 * 60 * 60 * 1000));
        reasons.push(`Submitted within ${daysApart} day(s)`);
        break; // Only count once per existing bill
      }
    }

    const confidence = Number(Math.min(1, score).toFixed(4));
    if (confidence >= minConfidence) {
      suggestions.push({
        candidateCaseId: existingBill.caseId,
        candidateTitle: existingBill.title || existingBill.caseId,
        utilityType: existingBill.utilityType,
        jurisdiction: existingBill.jurisdiction,
        billingPeriod: existingBill.billingPeriod,
        classification: confidence >= 0.7 ? 'LIKELY_DUPLICATE' : 'RELATED_CASE',
        confidence,
        confidenceReasons: reasons,
        requiresHumanConfirmation: true,
        separateCaseIdsPreserved: true,
        provenance: 'ai_suggestion',
        sourceProvenance: existingBill.sourceProvenance,
      });
    }
  }

  // Sort by confidence (highest first)
  suggestions.sort((a, b) => b.confidence - a.confidence);

  return {
    primaryCaseId: candidate.caseId,
    suggestions,
    separateCaseIdsPreserved: true,
  };
}

// ---------------------------------------------------------------------------
// SYNTHETIC PRECISION / RECALL EVALUATION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Synthetic fixtures for precision/recall evaluation of the bill duplicate detector.
 * These follow the same pattern as civicCaseDuplicateDetectorService.js and billModel.js
 */
export const SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES = Object.freeze([
  {
    id: 'syn-1',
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
    id: 'syn-2',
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
    id: 'syn-3',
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
    id: 'syn-4',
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
      billingPeriod: '2026-05',
      billDate: '2026-05-15T10:00:00Z',
      submittedAt: '2026-05-20T10:00:00Z',
    },
  },
  {
    id: 'syn-5',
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
export function evaluateBillDuplicateDetector(fixtures = SYNTHETIC_UTILITY_BILL_EVAL_FIXTURES) {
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

// ---------------------------------------------------------------------------
// STORAGE INTEROPERABILITY (localStorage-backed for prototype)
// ---------------------------------------------------------------------------

/**
 * Read JSON from storage with fallback
 */
function readJsonStorage(key, fallback, customStorage = null) {
  if (customStorage) {
    try {
      const raw = customStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }
  } catch {
    // localStorage not available, continue to return fallback
  }
  return fallback;
}

/**
 * Write JSON to storage with fallback
 */
function writeJsonStorage(key, value, customStorage = null) {
  if (customStorage) {
    try {
      customStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    }
  } catch {
    // localStorage not available or quota exceeded
  }
  return false;
}

/**
 * List all utility bills from storage
 */
export function listBillsFromStorage(customStorage = null) {
  return readJsonStorage(BILL_STORAGE_KEY, [], customStorage);
}

/**
 * Save a bill to storage
 */
export function saveBillToStorage(bill, customStorage = null) {
  const bills = listBillsFromStorage(customStorage);
  bills.unshift(bill.toJSON());
  return writeJsonStorage(BILL_STORAGE_KEY, bills.slice(0, 200), customStorage);
}

/**
 * List bill audit log from storage
 */
export function listBillAuditFromStorage(customStorage = null) {
  return readJsonStorage(BILL_AUDIT_KEY, [], customStorage);
}

/**
 * Record a bill operation in audit log
 */
export function recordBillAudit(caseId, action, actorId) {
  const audit = listBillAuditFromStorage(customStorage);
  audit.unshift({
    auditId: `billaud_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    action,
    caseId,
    actorId,
    timestamp: new Date().toISOString(),
  });
  writeJsonStorage(BILL_AUDIT_KEY, audit.slice(0, 500), customStorage);
}

/**
 * List meter test audit log from storage
 */
export function listMeterTestAuditFromStorage(customStorage = null) {
  return readJsonStorage(METER_TEST_AUDIT_KEY, [], customStorage);
}

/**
 * Record a meter test operation in audit log
 */
export function recordMeterTestAudit(caseId, action, actorId) {
  const audit = listMeterTestAuditFromStorage(customStorage);
  audit.unshift({
    auditId: `meteraud_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    action,
    caseId,
    actorId,
    timestamp: new Date().toISOString(),
  });
  writeJsonStorage(METER_TEST_AUDIT_KEY, audit.slice(0, 500), customStorage);
}

// Re-export models for convenience
export { UtilityBill, hasForbiddenPII, UTILITY_TYPES, DISPUTE_STATUSES, METER_TEST_STATUSES, METER_TEST_REQUEST_REASONS, validateMeterTestEligibility } from './billModel.js';