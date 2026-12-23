/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/models/defectReportModel.js
 * 
 * Data model for park asset defect reports.
 * 
 * Invariants:
 * - Every report has a source provenance trail
 * - Reports are linked to existing park assets via assetId
 * - Version dates and change history are preserved
 * - Reviewer decisions are auditable
 * - Duplicate reports are prevented
 */

// ---------------------------------------------------------------------------
// DEFECT REPORT TYPE ENUM
// ---------------------------------------------------------------------------

/**
 * Types of defects that can be reported in a park.
 */
export const DefectType = {
  UNSAFE_PLAY_EQUIPMENT: 'unsafe_play_equipment',
  DAMAGED_PATH: 'damaged_path',
  IRRIGATION_FAULT: 'irrigation_fault',
  LIGHTING_DEFECT: 'lighting_defect',
  DAMAGED_SIGNAGE: 'damaged_signage',
  DAMAGED_AMENITY: 'damaged_amenity',
  OTHER: 'other',
};

// ---------------------------------------------------------------------------
// DEFECT REPORT SEVERITY ENUM
// ---------------------------------------------------------------------------

/**
 * Severity level of a defect.
 */
export const DefectSeverity = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

// ---------------------------------------------------------------------------
// DEFECT REPORT STATUS ENUM
// ---------------------------------------------------------------------------

/**
 * Status of a defect report.
 */
export const DefectReportStatus = {
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  ASSIGNED: 'assigned',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
  REJECTED: 'rejected',
};

// ---------------------------------------------------------------------------
// DEFECT REPORT DATA MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a defect report for a park asset with full provenance tracking.
 * 
 * @property {string} reportId - Unique report identifier (e.g., DR-2026-DL-001)
 * @property {string} assetId - Reference to the associated park asset
 * @property {string} reportedBy - User ID or 'citizen_local'
 * @property {Date} reportedAt - Timestamp of report submission
 * @property {DefectType} defectType - Type of defect
 * @property {DefectSeverity} severity - Severity level
 * @property {string} description - Detailed description of the defect
 * @property {string} location - Specific location within the park
 * @property {string} jurisdiction - Administrative jurisdiction
 * @property {Object} sourceProvenance - Source tracking metadata
 * @property {Date} versionLastVerified - When the record was last verified
 * @property {Array<Object>} changeHistory - Audit trail of modifications
 * @property {boolean} isActive - Whether the report is active
 */
export class DefectReport {
  constructor(data = {}) {
    this.reportId = data.reportId || `DR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.assetId = data.assetId || '';
    this.reportedBy = data.reportedBy || 'citizen_local';
    this.reportedAt = data.reportedAt ? new Date(data.reportedAt) : new Date();
    this.defectType = data.defectType || DefectType.OTHER;
    this.severity = data.severity || DefectSeverity.MEDIUM;
    this.description = data.description || '';
    this.location = data.location || '';
    this.jurisdiction = data.jurisdiction || '';
    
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
    this.status = data.status || DefectReportStatus.SUBMITTED;
    
    // Active status
    this.isActive = data.isActive !== false; // default to true
    
    // Validate no forbidden PII
    if (hasForbiddenPII(this)) {
      throw new Error('Defect report must not contain Aadhaar, PAN, or personal phone numbers.');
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
    return new DefectReport(newObj);
  }
  
  /**
   * Mark as under review
   */
  markUnderReview(reviewerId) {
    return this.update({
      status: DefectReportStatus.UNDER_REVIEW,
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
      },
    });
  }
  
  /**
   * Mark as assigned to authority
   */
  markAssigned() {
    return this.update({ status: DefectReportStatus.ASSIGNED });
  }
  
  /**
   * Mark as resolved
   */
  markResolved() {
    return this.update({ status: DefectReportStatus.RESOLVED });
  }
  
  /**
   * Mark as rejected
   */
  markRejected() {
    return this.update({ status: DefectReportStatus.REJECTED });
  }
  
  /**
   * Mark as stale (awaiting verification)
   */
  markStale() {
    return this.update({
      sourceProvenance: {
        ...this.sourceProvenance,
        verificationStatus: 'stale',
      },
    });
  }
  
  /**
   * Mark as verified
   */
  markVerified(verifierId) {
    return this.update({
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: verifierId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    const versionLastVerifiedISO = this.versionLastVerified && typeof this.versionLastVerified.toISOString === 'function'
      ? this.versionLastVerified.toISOString()
      : this.versionLastVerified || '';
    return {
      reportId: this.reportId,
      assetId: this.assetId,
      reportedBy: this.reportedBy,
      reportedAt: this.reportedAt.toISOString(),
      defectType: this.defectType,
      severity: this.severity,
      description: this.description,
      location: this.location,
      jurisdiction: this.jurisdiction,
      sourceProvenance: this.sourceProvenance,
      versionLastVerified: versionLastVerifiedISO,
      changeHistory: this.changeHistory,
      status: this.status,
    };
  }
  
  static fromJSON(json) {
    const report = new DefectReport(json);
    // Ensure changeHistory is an array
    if (!Array.isArray(report.changeHistory)) {
      report.changeHistory = [];
    }
    // Convert date strings to Date objects
    if (typeof report.reportedAt === 'string') {
      report.reportedAt = new Date(report.reportedAt);
    }
    if (typeof report.versionLastVerified === 'string') {
      report.versionLastVerified = new Date(report.versionLastVerified);
    }
    // Ensure changeHistory entries have date objects
    report.changeHistory = report.changeHistory.map(entry => {
      if (entry.timestamp && typeof entry.timestamp === 'string') {
        return { ...entry, timestamp: new Date(entry.timestamp) };
      }
      return entry;
    });
    return report;
  }
}

// ---------------------------------------------------------------------------
// DUPLICATE REPORT DETECTION HELPER
// ---------------------------------------------------------------------------

/**
 * Checks if two defect reports represent the same reported issue based on
 * assetId, defectType, and location similarity.
 */
export function isSameReport(report1, report2) {
  if (report1.assetId !== report2.assetId) return false;
  if (report1.defectType !== report2.defectType) return false;
  // Case-insensitive location comparison
  const loc1 = report1.location.toLowerCase().trim();
  const loc2 = report2.location.toLowerCase().trim();
  if (loc1 !== loc2) return false;
  return true;
}

// ---------------------------------------------------------------------------
// PII SANITIZATION (shared)
// ---------------------------------------------------------------------------

/**
 * Checks if input contains forbidden PII patterns.
 * Reused pattern from other models in the codebase.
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

export const DEFECT_TYPE = Object.freeze(DefectType);
export const DEFECT_SEVERITY = Object.freeze(DefectSeverity);
export const DEFECT_REPORT_STATUS = Object.freeze(DefectReportStatus);