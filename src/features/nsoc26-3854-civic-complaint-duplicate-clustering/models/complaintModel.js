/**
 * src/features/nsoc26-3854-civic-complaint-duplicate-clustering/models/complaintModel.js
 * 
 * Data model for civic complaints with provenance tracking.
 * 
 * Invariants:
 * - Sensitive information (Aadhaar, PAN, phone numbers) is never stored in the complaint payload
 * - Every complaint has a source provenance trail
 * - Version dates and change history are preserved
 * - Reviewer decisions are auditable
 */

// ---------------------------------------------------------------------------
// COMPLAINT DATA MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a civic complaint with full provenance tracking.
 * 
 * @property {string} caseId - Unique case identifier (e.g., COMPLAINT-2026-WD3-001)
 * @property {string} title - Plain-language complaint title
 * @property {string} description - Detailed complaint description
 * @property {string} category - Complaint category (e.g., 'Road', 'Water', 'Electricity')
 * @property {string} jurisdiction - Geographic jurisdiction (e.g., 'Delhi Ward 5')
 * @property {string} submittedBy - User ID or 'citizen_local'
 * @property {Date} submittedAt - Timestamp of original submission
 * @property {string} confirmedReferenceId - User-confirmed reference number (e.g., 'RC/2026/1')
 * @property {Object} sourceProvenance - Source tracking metadata
 * @property {Date} versionLastVerified - When the record was last verified
 * @property {Array<Object>} changeHistory - Audit trail of modifications
 * @property {boolean} isActive - Whether the complaint is active
 */
export class Complaint {
  constructor(data = {}) {
    this.caseId = data.caseId || `COMPLAINT-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.title = data.title || '';
    this.description = data.description || '';
    this.category = data.category || '';
    this.jurisdiction = data.jurisdiction || '';
    this.submittedBy = data.submittedBy || 'citizen_local';
    this.submittedAt = data.submittedAt ? new Date(data.submittedAt) : new Date();
    this.confirmedReferenceId = data.confirmedReferenceId || '';
    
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
    
    // Status
    this.isActive = data.isActive !== false; // default to true
    
    // Validate no forbidden PII
    if (hasForbiddenPII(this)) {
      throw new Error('Complaint must not contain Aadhaar, PAN, or personal phone numbers.');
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
    return new Complaint(newObj);
  }
  
  /**
   * Mark as verified with a reviewer
   */
  markVerified(reviewerId) {
    return this.update({
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),  // Keep as Date object, not string
      },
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
      category: this.category,
      jurisdiction: this.jurisdiction,
      submittedBy: this.submittedBy,
      submittedAt: this.submittedAt.toISOString(),
      confirmedReferenceId: this.confirmedReferenceId,
      sourceProvenance: this.sourceProvenance,
      versionLastVerified: this.versionLastVerified.toISOString(),
      changeHistory: this.changeHistory,
      isActive: this.isActive,
    };
  }
  
  static fromJSON(json) {
    const complaint = new Complaint(json);
    // Ensure changeHistory is an array
    if (!Array.isArray(complaint.changeHistory)) {
      complaint.changeHistory = [];
    }
    // Convert date strings to Date objects
    if (typeof complaint.versionLastVerified === 'string') {
      complaint.versionLastVerified = new Date(complaint.versionLastVerified);
    }
    if (complaint.submittedAt && typeof complaint.submittedAt === 'string') {
      complaint.submittedAt = new Date(complaint.submittedAt);
    }
    if (complaint.sourceProvenance && complaint.sourceProvenance.lastVerifiedAt && typeof complaint.sourceProvenance.lastVerifiedAt === 'string') {
      complaint.sourceProvenance.lastVerifiedAt = new Date(complaint.sourceProvenance.lastVerifiedAt);
    }
    // Ensure changeHistory entries have date objects
    complaint.changeHistory = complaint.changeHistory.map(entry => {
      if (entry.timestamp && typeof entry.timestamp === 'string') {
        return { ...entry, timestamp: new Date(entry.timestamp) };
      }
      return entry;
    });
    return complaint;
  }
}

// ---------------------------------------------------------------------------
// DUPLICATE CLUSTER MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a cluster of duplicate/related complaints.
 * 
 * @property {string} clusterId - Unique cluster identifier
 * @property {Array<string>} caseIds - Original complaint IDs preserved in the cluster
 * @property {string} primaryCaseId - The earliest/primary complaint ID
 * @property {string} category - Common category across cluster members
 * @property {string} jurisdiction - Common jurisdiction
 * @property {number} confidenceScore - AI/algorithmic confidence (0-1)
 * @property {Array<string>} confidenceReasons - Human-readable reasons for clustering
 * @property {Array<Object>} memberHistory - History of member additions/removals
 * @property {Object} ownership - Cross-department ownership assignment
 * @property {Date} createdAt - When the cluster was first formed
 * @property {Date} lastUpdatedAt - When the cluster was last modified
 * @property {Array<Object>> reviewerDecisions - Human-reviewed decisions
 */
export class DuplicateCluster {
  constructor(data = {}) {
    this.clusterId = data.clusterId || `CLUSTER-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.caseIds = data.caseIds || [];
    this.primaryCaseId = data.primaryCaseId || (data.caseIds?.[0] || null);
    this.category = data.category || '';
    this.jurisdiction = data.jurisdiction || '';
    this.confidenceScore = data.confidenceScore !== undefined ? Number(data.confidenceScore) : 0;
    this.confidenceReasons = data.confidenceReasons || [];
    this.memberHistory = data.memberHistory || [];
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
    this.lastUpdatedAt = this.createdAt;
    
    // Cross-department ownership
    this.ownership = data.ownership || {
      primaryDepartment: null,
      assignedDepartments: [], // [{ department, caseId, assignedAt }]
      routingStatus: 'unassigned', // 'unassigned', 'assigned', 'escalated', 'resolved'
      lastRoutingAttemptAt: null,
    };
    
    // Reviewer decisions audit trail
    this.reviewerDecisions = data.reviewerDecisions || [];
    
    // Validate consistency
    if (this.caseIds.length > 0 && !this.primaryCaseId) {
      this.primaryCaseId = this.caseIds[0];
    }
    if (this.confidenceScore < 0) this.confidenceScore = 0;
    if (this.confidenceScore > 1) this.confidenceScore = 1;
  }
  
  /**
   * Add a complaint case to the cluster
   */
  addCaseCase(caseId, addedBy, reason) {
    if (!this.caseIds.includes(caseId)) {
      this.caseIds.push(caseId);
      this.primaryCaseId = this.caseIds[0]; // Keep first as primary
      this.lastUpdatedAt = new Date();
      
      this.memberHistory.push({
        caseId,
        action: 'added',
        addedBy,
        addedAt: new Date().toISOString(),
        reason,
      });
    }
  }
  
  /**
   * Remove a complaint case from the cluster
   */
  removeCase(caseId, removedBy, reason) {
    const index = this.caseIds.indexOf(caseId);
    if (index > -1) {
      this.caseIds.splice(index, 1);
      // If removing the primary, set new primary
      if (this.primaryCaseId === caseId && this.caseIds.length > 0) {
        this.primaryCaseId = this.caseIds[0];
      } else if (this.caseIds.length === 0) {
        this.primaryCaseId = null;
      }
      this.lastUpdatedAt = new Date();
      
      this.memberHistory.push({
        caseId,
        action: 'removed',
        removedBy,
        removedAt: new Date().toISOString(),
        reason,
      });
    }
  }
  
  /**
   * Update ownership assignment
   */
  updateOwnership(assignment) {
    this.ownership = {
      ...this.ownership,
      ...assignment,
      lastRoutingAttemptAt: new Date().toISOString(),
    };
    this.lastUpdatedAt = new Date();
    
    this.reviewerDecisions.push({
      type: 'ownership_update',
      assignment,
      decidedBy: assignment.assignedBy || 'system',
      decidedAt: new Date().toISOString(),
    });
  }
  
  /**
   * Add a reviewer decision
   */
  addReviewerDecision(decision) {
    this.reviewerDecisions.push({
      ...decision,
      decidedAt: new Date().toISOString(),
    });
    this.lastUpdatedAt = new Date();
  }
  
  /**
   * To JSON for serialization
   */
  toJSON() {
    return {
      clusterId: this.clusterId,
      caseIds: this.caseIds,
      primaryCaseId: this.primaryCaseId,
      category: this.category,
      jurisdiction: this.jurisdiction,
      confidenceScore: this.confidenceScore,
      confidenceReasons: this.confidenceReasons,
      memberHistory: this.memberHistory,
      ownership: this.ownership,
      createdAt: this.createdAt.toISOString(),
      lastUpdatedAt: this.lastUpdatedAt.toISOString(),
      reviewerDecisions: this.reviewerDecisions,
    };
  }
  
  static fromJSON(json) {
    const cluster = new DuplicateCluster(json);
    if (!Array.isArray(cluster.memberHistory)) cluster.memberHistory = [];
    if (!Array.isArray(cluster.reviewerDecisions)) cluster.reviewerDecisions = [];
    return cluster;
  }
}

// ---------------------------------------------------------------------------
// CROSS-DEPARTMENT OWNERSHIP MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a cross-department ownership assignment for a complaint or cluster.
 * 
 * @property {string} department - Department name (e.g., 'Roads', 'WaterSupply', 'Health')
 * @property {string} caseId - Associated complaint case ID
 * @property {string} assignedBy - Who made the assignment (user ID or 'system')
 * @property {Date} assignedAt - When the assignment was made
 * @property {string} status - Assignment status ('pending', 'accepted', 'rejected', 'escalated')
 * @property {string} reason - Reason for assignment
 * @property {Date} resolvedAt - When the assignment was resolved (optional)
 */
export class DepartmentOwnership {
  constructor(data = {}) {
    this.department = data.department || '';
    this.caseId = data.caseId || '';
    this.assignedBy = data.assignedBy || 'system';
    this.assignedAt = data.assignedAt ? new Date(data.assignedAt) : new Date();
    this.status = data.status || 'pending';
    this.reason = data.reason || '';
    this.resolvedAt = data.resolvedAt || null;
  }
  
  /**
   * Mark as accepted
   */
  accept() {
    this.status = 'accepted';
    this.resolvedAt = new Date();
  }
  
  /**
   * Mark as rejected
   */
  reject() {
    this.status = 'rejected';
    this.resolvedAt = new Date();
  }
  
  /**
   * Mark as escalated
   */
  escalate() {
    this.status = 'escalated';
    this.resolvedAt = new Date();
  }
  
  /**
   * To JSON for serialization
   */
  toJSON() {
    return {
      department: this.department,
      caseId: this.caseId,
      assignedBy: this.assignedBy,
      assignedAt: this.assignedAt.toISOString(),
      status: this.status,
      reason: this.reason,
      resolvedAt: this.resolvedAt ? this.resolvedAt.toISOString() : null,
    };
  }
  
  static fromJSON(json) {
    const ownership = new DepartmentOwnership(json);
    if (json.resolvedAt) ownership.resolvedAt = new Date(json.resolvedAt);
    return ownership;
  }
}

// ---------------------------------------------------------------------------
// PII SANITIZATION (shared with duplicate-case-detector)
// ---------------------------------------------------------------------------

/**
 * Checks if input contains forbidden PII patterns.
 * Reused pattern from civicCaseDuplicateDetectorService.js
 */
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

export function hasForbiddenPII(input) {
  const s = typeof input === 'string' ? input : JSON.stringify(input || {});
  return AADHAAR_RE.test(s) || PAN_RE.test(s) || PHONE_RE.test(s);
}

// Individual classes are exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.

export const LINK_DECISIONS = Object.freeze({
  LINK_DUPLICATE: 'LINK_DUPLICATE',
  LINK_RELATED: 'LINK_RELATED',
  MARK_DISTINCT: 'MARK_DISTINCT',
});
