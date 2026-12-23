/**
 * src/features/nsoc26-3852-government-form-change-detection/models/formVersionModel.js
 * 
 * Data model for versioned official government forms with provenance tracking.
 * 
 * INVARIANTS:
 * - Every form has a source provenance trail linked to official department issuer
 * - Version dates and change history are preserved auditabley
 * - Reviewer decisions are tracked with full audit trail
 * - Sensitive information is never exposed in public views or analytics
 * - Stale/outdated forms are automatically marked for review
 */
 
// ---------------------------------------------------------------------------
// FORM VERSION DATA MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a versioned official government form with full provenance tracking.
 * 
 * @property {string} formId - Unique form identifier (e.g., 'up_income_certificate_v1')
 * @property {string} title - Human-readable form title
 * @property {string} departmentIssuer - Department that issued the form
 * @property {string} jurisdiction - Geographic jurisdiction
 * @property {string} version - Form version string (e.g., '2024.1')
 * @property {string} formCode - Official form code from the portal
 * @property {string} sourceUrl - Official portal URL
 * @property {string} lastVerifiedDate - When the form was last verified against the official source
 * @property {FORM_STATUS} status - Current status (ACTIVE, OUTDATED_UNDER_REVIEW, WITHDRAWN)
 * @property {Date} lastDetectedDriftDate - When version drift was last detected
 * @property {Array<Object>} changeHistory - Audit trail of all modifications
 * @property {Array<Object>} reviewerDecisions - Human-reviewed decisions
 * @property {boolean} isActive - Whether the form is active and guidance is valid
 */
export class FormVersion {
  constructor(data = {}) {
    this.formId = data.formId || `form-${Date.now()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.title = data.title || '';
    this.departmentIssuer = data.departmentIssuer || '';
    this.jurisdiction = data.jurisdiction || '';
    this.version = data.version || '0.0.1';
    this.formCode = data.formCode || '';
    this.sourceUrl = data.sourceUrl || '';
    this.lastVerifiedDate = data.lastVerifiedDate ? new Date(data.lastVerifiedDate) : new Date();
    this.status = data.status || 'ACTIVE';
    this.lastDetectedDriftDate = data.lastDetectedDriftDate || null;
    
    // Change history for audit trail
    this.changeHistory = data.changeHistory || [];
    
    // Reviewer decisions audit trail
    this.reviewerDecisions = data.reviewerDecisions || [];
    
    // Status
    this.isActive = data.isActive !== false; // default to true
    
    // Validate required fields
    if (!this.title || !this.departmentIssuer) {
      throw new Error('Form version must have title and departmentIssuer.');
    }
  }
  
  /**
   * Creates a shallow copy with updated fields, recording the change in history
   */
  update(fields = {}) {
    const newObj = { ...this, ...fields };
    // Add to change history
    newObj.changeHistory = [...this.changeHistory, {
      timestamp: new Date().toISOString(),
      changedBy: fields.changedBy || 'system',
      changes: Object.keys(fields).filter(k => this[k] !== fields[k]),
    }];
    return new FormVersion(newObj);
  }
  
  /**
   * Mark as verified by a reviewer
   */
  markVerified(reviewerId) {
    return this.update({
      versionLastVerified: new Date(), // Will be tracked via change history
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: reviewerId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * Mark as outdated - form version has changed externally
   */
  markOutdated(detectedVersion, sourceDetails) {
    return this.update({
      status: 'OUTDATED_UNDER_REVIEW',
      lastDetectedDriftDate: new Date().toISOString(),
      // Record the drift detection in change history
      changeHistory: [...this.changeHistory, {
        timestamp: new Date().toISOString(),
        changedBy: 'system',
        changes: ['version_drift_detected'],
        driftDetectedVersion: detectedVersion,
        driftSource: sourceDetails,
      }],
    });
  }
  
  /**
   * Mark as withdrawn
   */
  markWithdrawn(reviewerId) {
    return this.update({
      status: 'WITHDRAWN',
      lastVerifiedDate: new Date().toISOString(),
      reviewerDecisions: [...this.reviewerDecisions, {
        type: 'withdrawal',
        decidedBy: reviewerId,
        decidedAt: new Date().toISOString(),
        reason: 'Form withdrawn by department',
      }],
    });
  }
  
  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    return {
      formId: this.formId,
      title: this.title,
      departmentIssuer: this.departmentIssuer,
      jurisdiction: this.jurisdiction,
      version: this.version,
      formCode: this.formCode,
      sourceUrl: this.sourceUrl,
      lastVerifiedDate: this.lastVerifiedDate.toISOString(),
      status: this.status,
      lastDetectedDriftDate: this.lastDetectedDriftDate ? this.lastDetectedDriftDate.toISOString() : null,
      changeHistory: this.changeHistory,
      reviewerDecisions: this.reviewerDecisions,
      isActive: this.isActive,
    };
  }
  
  static fromJSON(json) {
    const form = new FormVersion(json);
    // Convert date strings to Date objects
    if (typeof form.lastVerifiedDate === 'string') {
      form.lastVerifiedDate = new Date(form.lastVerifiedDate);
    }
    if (typeof form.lastDetectedDriftDate === 'string') {
      form.lastDetectedDriftDate = new Date(form.lastDetectedDriftDate);
    }
    // Ensure changeHistory is an array
    if (!Array.isArray(form.changeHistory)) {
      form.changeHistory = [];
    }
    // Ensure reviewerDecisions entries have date objects
    form.reviewerDecisions = form.reviewerDecisions.map(entry => {
      if (entry.decidedAt && typeof entry.decidedAt === 'string') {
        return { ...entry, decidedAt: new Date(entry.decidedAt) };
      }
      return entry;
    });
    // Ensure changeHistory entries have date objects
    form.changeHistory = form.changeHistory.map(entry => {
      if (entry.timestamp && typeof entry.timestamp === 'string') {
        return { ...entry, timestamp: new Date(entry.timestamp) };
      }
      return entry;
    });
    return form;
  }
}

// ---------------------------------------------------------------------------
// FIELD CHANGE DIFF MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a field-level change diff between two form versions.
 * Used for computing document requirement impacts on applicants.
 * 
 * @property {string} fieldId - The form field identifier
 * @property {string} fieldLabel - Human-readable field label
 * @property {any} oldValue - Value from previous form version
 * @property {any} newValue - Value from new form version (or null if removed)
 * @property {string} changeType - Type of change (ADDED, REMOVED, MODIFIED, CONDITIONAL_CHANGED)
 * @property {string} impactOnApplicant - Plain-language explanation of impact
 * @property {boolean} isSensitive - Whether the field contains sensitive data
 */
export class FieldChangeDiff {
  constructor(data = {}) {
    this.fieldId = data.fieldId || '';
    this.fieldLabel = data.fieldLabel || '';
    this.oldValue = data.oldValue;
    this.newValue = data.newValue;
    this.changeType = data.changeType || 'MODIFIED';
    this.impactOnApplicant = data.impactOnApplicant || '';
    this.isSensitive = data.isSensitive || false;
    
    // Validate change type
    const validTypes = ['ADDED', 'REMOVED', 'MODIFIED', 'CONTENT_CHANGED', 'CONDITIONAL_CHANGED'];
    if (!validTypes.includes(this.changeType)) {
      this.changeType = 'MODIFIED';
    }
  }
  
  /**
   * Get a plain-language summary of the change impact for the applicant
   */
  getImpactSummary() {
    if (this.changeType === 'ADDED') {
      return `New field added: ${this.fieldLabel}. ${this.impactOnApplicant || 'Please provide this information when completing the form.'}`;
    }
    if (this.changeType === 'REMOVED') {
      return `Field removed: ${this.fieldLabel}. ${this.impactOnApplicant || 'This field is no longer required on the updated form.'}`;
    }
    if (this.changeType === 'MODIFIED') {
      return `Field updated: ${this.fieldLabel}. ${this.impactOnApplicant || 'The requirements for this field have changed. Please review the updated instructions.'}`;
    }
    if (this.changeType === 'CONDITIONAL_CHANGED') {
      return `Conditional requirement changed: ${this.fieldLabel}. ${this.impactOnApplicant || "This field's applicability depends on other form responses."}`;
    }
    return `${this.changeType}: ${this.fieldLabel}. ${this.impactOnApplicant || ''}`;
  }
  
  /**
   * To JSON for serialization
   */
  toJSON() {
    return {
      fieldId: this.fieldId,
      fieldLabel: this.fieldLabel,
      oldValue: this.oldValue,
      newValue: this.newValue,
      changeType: this.changeType,
      impactOnApplicant: this.impactOnApplicant,
      isSensitive: this.isSensitive,
    };
  }
  
  static fromJSON(json) {
    const diff = new FieldChangeDiff(json);
    return diff;
  }
}

// ---------------------------------------------------------------------------
// FORM CHANGE SUMMARY MODEL
// ---------------------------------------------------------------------------

/**
 * Aggregated change summary for a form version change, linking to document impact explanations.
 * 
 * @property {string} formId - The form identifier
 * @property {string} formTitle - Human-readable form title
 * @property {string} oldVersion - Previous form version
 * @property {string} newVersion - New form version
 * @property {string} changeDate - When the change was detected
 * @property {Array<FieldChangeDiff>} fieldDiffs - Per-field change differences
 * @property {Array<Object>} affectedDocuments - Documents potentially affected for applicants
 * @property {string} reviewerDecision - Pending/reviewer decision
 * @property {string} reviewerDecisionId - ID of the review queue item
 */
export class FormChangeSummary {
  constructor(data = {}) {
    this.formId = data.formId || '';
    this.formTitle = data.formTitle || '';
    this.oldVersion = data.oldVersion || '';
    this.newVersion = data.newVersion || '';
    this.changeDate = data.changeDate ? new Date(data.changeDate) : new Date();
    this.fieldDiffs = data.fieldDiffs || [];
    this.affectedDocuments = data.affectedDocuments || [];
    this.reviewerDecision = data.reviewerDecision || 'PENDING_REVIEW';
    this.reviewerDecisionId = data.reviewerDecisionId || null;
    
    // Validate
    if (!this.formId) {
      throw new Error('Form change summary must have a formId.');
    }
  }
  
  /**
   * Get overall change status label
   */
  getStatusLabel() {
    if (this.reviewerDecision === 'APPROVED_AND_PUBLISHED') {
      return 'Published';
    }
    if (this.reviewerDecision === 'PENDING_REVIEW') {
      return 'Pending Review';
    }
    if (this.reviewerDecision === 'WITHDRAWN') {
      return 'Withdrawn';
    }
    return this.reviewerDecision || 'Unknown';
  }
  
  /**
   * Get concise change description
   */
  getChangeDescription() {
    const versionChange = `Form version changed from ${this.oldVersion} to ${this.newVersion}`;
    const diffCount = this.fieldDiffs.length;
    const diffSummary = diffCount > 0 
      ? `${diffCount} field${diffCount !== 1 ? 's' : ''} changed`
      : 'No field-level changes detected';
    
    const statusPrefix = this.reviewerDecision ? `[${this.getStatusLabel()}] ` : '';
    return `${statusPrefix}${versionChange}. ${diffSummary}.`;
  }
  
  /**
   * To JSON for serialization
   */
  toJSON() {
    return {
      formId: this.formId,
      formTitle: this.formTitle,
      oldVersion: this.oldVersion,
      newVersion: this.newVersion,
      changeDate: this.changeDate.toISOString(),
      fieldDiffs: this.fieldDiffs.map(d => d.toJSON()),
      affectedDocuments: this.affectedDocuments,
      reviewerDecision: this.reviewerDecision,
      reviewerDecisionId: this.reviewerDecisionId,
    };
  }
  
  static fromJSON(json) {
    const summary = new FormChangeSummary(json);
    if (summary.changeDate && typeof summary.changeDate === 'string') {
      summary.changeDate = new Date(summary.changeDate);
    }
    if (!Array.isArray(summary.fieldDiffs)) {
      summary.fieldDiffs = [];
    }
    // Convert field diff date if present
    summary.fieldDiffs = summary.fieldDiffs.map(d => FieldChangeDiff.fromJSON(d));
    return summary;
  }
}
export { FORM_STATUS }
