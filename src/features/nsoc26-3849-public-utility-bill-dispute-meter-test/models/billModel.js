/**
 * src/features/nsoc26-3849-public-utility-bill-dispute-meter-test/models/billModel.js
 * 
 * Data model for public utility bill dispute and meter-test request evidence.
 * 
 * Invariants:
 * - Sensitive information (account numbers, consumer IDs beyond jurisdiction-scoped,
 *   phone numbers) is never stored in the bill payload beyond what is jurisdiction-scoped
 * - Every bill entry has a source provenance trail
 * - Version dates and change history are preserved
 * - Reviewer decisions are auditable
 * - No unsupported legal, financial, service or safety conclusions are generated
 * - Verified official facts, computed outputs and user-provided information are clearly separated
 */

// ---------------------------------------------------------------------------
// UTILITY BILL DATA MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a utility bill entry for dispute/meter-test workflow.
 * 
 * @property {string} caseId - Unique case identifier (e.g., UTILITYBILL-2026-ED-001)
 * @property {string} title - Plain-language bill description
 * @property {string} description - Detailed bill description
 * @property {string} utilityType - Type of utility (Electricity, Water, Gas)
 * @property {string} jurisdiction - Geographic jurisdiction (e.g., 'Delhi Ward 5', 'Mumbai Circle 2')
 * @property {string} consumerNumber - Jurisdiction-scoped consumer number (not full account number)
 * @property {string} billReferenceId - User-confirmed reference number (e.g., 'EB/2026/1')
 * @property {number} billAmount - Bill amount in local currency (optional)
 @property {string} billingPeriod - Billing period (e.g., '2026-11')
 * @property {Date} billDate - Date of bill generation
 * @property {Date} submittedAt - Timestamp of original submission
 * @property {Object} sourceProvenance - Source tracking metadata
 * @property {Date} versionLastVerified - When the record was last verified
 * @property {Array<Object>} changeHistory - Audit trail of modifications
 * @property {boolean} isActive - Whether the bill entry is active
 * @property {string} disputeStatus - Current dispute status (none, submitted, under_review, resolved)
 * @property {string} meterTestRequested - Whether meter test was requested (none, requested, in_progress, completed)
 * @property {string} meterTestStatus - Meter test status (optional)
 * @property {Array<string>} grievanceRoutes - Tracked grievance route history
 */
export class UtilityBill {
  constructor(data = {}) {
    this.caseId = data.caseId || `UTILITYBILL-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.title = data.title || '';
    this.description = data.description || '';
    this.utilityType = data.utilityType || ''; // Electricity, Water, Gas
    this.jurisdiction = data.jurisdiction || '';
    this.consumerNumber = data.consumerNumber || ''; // Jurisdiction-scoped only
    this.billReferenceId = data.billReferenceId || ''; // User-confirmed reference number
    this.billAmount = data.billAmount; // Optional, may be undefined
    this.billingPeriod = data.billingPeriod || ''; // e.g., '2026-11'
    this.billDate = data.billDate ? new Date(data.billDate) : new Date();
    this.submittedAt = data.submittedAt ? new Date(data.submittedAt) : new Date();
    
    // Source provenance tracking
    this.sourceProvenance = data.sourceProvenance || {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    };
    
    // Version tracking
    this.versionLastVerified = data.versionLastVerified || new Date();
    
    // Change history for audit trail
    this.changeHistory = data.changeHistory || [];
    
    // Dispute and meter-test status
    this.disputeStatus = data.disputeStatus || 'none'; // none, submitted, under_review, resolved
    this.meterTestRequested = data.meterTestRequested || 'none'; // none, requested, in_progress, completed
    this.meterTestStatus = data.meterTestStatus || null; // Optional detailed status
    this.grievanceRoutes = data.grievanceRoutes || [];
    this.isActive = data.isActive !== false; // default to true, following same pattern as Complaint model
    
    // Validate no forbidden PII (full account numbers, personal phone numbers beyond jurisdiction-scoped)
    if (hasForbiddenPII(this)) {
      throw new Error('Utility bill must not contain full account numbers, PAN, or personal phone numbers beyond jurisdiction-scoped consumer identifiers.');
    }
  }
  
  /**
   * Creates a shallow copy with updated fields
   */
  update(fields) {
    const newObj = { ...this, ...fields };
    // Add to change history
    newObj.changeHistory = [...this.changeHistory, {
      timestamp: new Date().toISOString(),
      changedBy: fields.changedBy || 'system',
      changes: Object.keys(fields).filter(k => this[k] !== fields[k]),
    }];
    return new UtilityBill(newObj);
  }
  
  /**
   * Mark dispute as submitted
   */
  submitDispute(reviewerId) {
    return this.update({
      disputeStatus: 'submitted',
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'pending',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * Mark meter test as requested
   */
  requestMeterTest(reviewerId) {
    return this.update({
      meterTestRequested: 'requested',
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'pending',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * Mark meter test as in progress
   */
  markMeterTestInProgress() {
    return this.update({
      meterTestRequested: 'in_progress',
    });
  }
  
  /**
   * Mark meter test as completed
   */
  markMeterTestCompleted(result, reviewerId) {
    return this.update({
      meterTestRequested: 'completed',
      meterTestStatus: result,
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * Add a grievance route entry
   */
  addGrievanceRoute(routeId, status, notes, assignedTo) {
    return this.update({
      grievanceRoutes: [...this.grievanceRoutes, {
        routeId,
        status,
        notes,
        assignedTo,
        createdAt: new Date().toISOString(),
      }],
    });
  }
  
  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    return {
      caseId: this.caseId,
      title: this.title,
      description: this.description,
      utilityType: this.utilityType,
      jurisdiction: this.jurisdiction,
      consumerNumber: this.consumerNumber,
      billReferenceId: this.billReferenceId,
      billAmount: this.billAmount,
      billingPeriod: this.billingPeriod,
      billDate: this.billDate.toISOString(),
      submittedAt: this.submittedAt.toISOString(),
      sourceProvenance: this.sourceProvenance,
      versionLastVerified: this.versionLastVerified.toISOString(),
      changeHistory: this.changeHistory,
      isActive: this.isActive,
      disputeStatus: this.disputeStatus,
      meterTestRequested: this.meterTestRequested,
      meterTestStatus: this.meterTestStatus,
      grievanceRoutes: this.grievanceRoutes,
    };
  }
  
  static fromJSON(json) {
    const bill = new UtilityBill(json);
    // Ensure changeHistory is an array
    if (!Array.isArray(bill.changeHistory)) {
      bill.changeHistory = [];
    }
    // Convert date strings to Date objects
    if (typeof bill.versionLastVerified === 'string') {
      bill.versionLastVerified = new Date(bill.versionLastVerified);
    }
    if (typeof bill.billDate === 'string') {
      bill.billDate = new Date(bill.billDate);
    }
    if (typeof bill.submittedAt === 'string') {
      bill.submittedAt = new Date(bill.submittedAt);
    }
    if (bill.sourceProvenance && bill.sourceProvenance.lastVerifiedAt && typeof bill.sourceProvenance.lastVerifiedAt === 'string') {
      bill.sourceProvenance.lastVerifiedAt = new Date(bill.sourceProvenance.lastVerifiedAt);
    }
    // Ensure changeHistory entries have date objects
    bill.changeHistory = bill.changeHistory.map(entry => {
      if (entry.timestamp && typeof entry.timestamp === 'string') {
        return { ...entry, timestamp: new Date(entry.timestamp) };
      }
      return entry;
    });
    // Ensure date objects where needed
    if (bill.billDate && !(bill.billDate instanceof Date)) {
      bill.billDate = new Date(bill.billDate);
    }
    if (bill.submittedAt && !(bill.submittedAt instanceof Date)) {
      bill.submittedAt = new Date(bill.submittedAt);
    }
    return bill;
  }
}

// ---------------------------------------------------------------------------
// JURISDICTION-SPECIFIC METER TEST VALIDATION
// ---------------------------------------------------------------------------

/**
 * Validates that a meter test request is appropriate for the given utility type and jurisdiction.
 * 
 * @param {UtilityBill} bill - The utility bill entry
 * @returns {Object} Validation result with isValid flag and reason
 */
export function validateMeterTestEligibility(bill) {
  const validUtilityTypes = ['Electricity', 'Water', 'Gas'];
  const reasons = [];
  let isValid = true;
  
  // Check utility type
  if (!validUtilityTypes.includes(bill.utilityType)) {
    isValid = false;
    reasons.push(`Unsupported utility type: ${bill.utilityType}. Supported types: ${validUtilityTypes.join(', ')}`);
  }
  
  // Check jurisdiction has meter test provision
  if (!bill.jurisdiction) {
    isValid = false;
    reasons.push('Jurisdiction is required for meter test eligibility');
  }
  
  // Check bill has been submitted and is active
  if (bill.disputeStatus === 'none') {
    isValid = false;
    reasons.push('Bill must have a submitted dispute status before meter test can be requested');
  }
  
  // Check meter test not already requested or in progress
  if (bill.meterTestRequested !== 'none' && bill.meterTestRequested !== 'requested') {
    isValid = false;
    reasons.push('Meter test already requested or in progress for this bill');
  }
  
  // Check bill amount is present (required for meter test processing)
  if (typeof bill.billAmount === 'undefined' || bill.billAmount === null || bill.billAmount <= 0) {
    isValid = false;
    reasons.push('Bill amount is required and must be positive for meter test request');
  }
  
  // Check billing period is recent enough (within last 180 days)
  if (bill.billDate) {
    const daysSinceBill = (Date.now() - bill.billDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceBill > 180) {
      isValid = false;
      reasons.push(`Bill is too old (${Math.round(daysSinceBill)} days old). Meter tests require bills within 180 days.`);
    }
  }
  
  return {
    isValid,
    reasons,
  };
}

// ---------------------------------------------------------------------------
// PII SANITIZATION
// ---------------------------------------------------------------------------

/**
 * Checks if input contains forbidden PII patterns.
 * - Aadhaar: 12-digit number with optional spaces (e.g., 1234 5678 9012)
 * - PAN: 10-character alphanumeric (e.g., ABCDE1234F)
 * - Phone: 10-digit Indian phone number
 * - Full account numbers: 14-16 digit numbers without spaces (potential full utility account numbers)
 */
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/;
const FULL_ACCOUNT_RE = /\b\d{14,16}\b/; // 14-16 digit full account numbers

export function hasForbiddenPII(input) {
  const s = typeof input === 'string' ? input : JSON.stringify(input || {});
  return AADHAAR_RE.test(s) || PAN_RE.test(s) || PHONE_RE.test(s) || FULL_ACCOUNT_RE.test(s);
}

// Export classes at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.

export const UTILITY_TYPES = Object.freeze(['Electricity', 'Water', 'Gas']);
export const DISPUTE_STATUSES = Object.freeze(['none', 'submitted', 'under_review', 'resolved']);
export const METER_TEST_STATUSES = Object.freeze(['none', 'requested', 'in_progress', 'completed']);
export const METER_TEST_REQUEST_REASONS = Object.freeze([
  'highBillAnomaly',
  'inconsistentReadings',
  'physicalDamageSuspected',
  'regulatoryRequirement',
  'citizenRequest',
]);


// Note: All functions and classes are exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.