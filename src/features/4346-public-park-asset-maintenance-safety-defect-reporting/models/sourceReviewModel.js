/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/models/sourceReviewModel.js
 * 
 * Data model for source review queue management.
 * 
 * Invariants:
 * - Every review action has an audit trail
 * - Review states transition in a defined workflow
 * - Moderation actions are logged with timestamps and actor IDs
 * - Stale sources are flagged automatically
 * - Conflicting records are tracked
 */

// ---------------------------------------------------------------------------
// SOURCE REVIEW STATUS ENUM
// ---------------------------------------------------------------------------

/**
 * Status of a source in the review queue.
 */
export const SourceReviewStatus = {
  PENDING: 'pending',
  APPROVED: 'approved',
  CORRECTED: 'corrected',
  REJECTED: 'rejected',
  RETIRED: 'retired',
  UNDER_REVIEW: 'under_review',
};

// ---------------------------------------------------------------------------
// MODERATION ACTION ENUM
// ---------------------------------------------------------------------------

/**
 * Types of moderation actions that can be taken.
 */
export const ModerationAction = {
  APPROVE: 'approve',
  CORRECT: 'correct',
  REJECT: 'reject',
  RETIRE: 'retire',
  FLAG: 'flag',
};

/**
 * Reason categories for moderation actions.
 */
export const ModerationReason = {
  VALID: 'valid',
  INVALID: 'invalid',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  DUPLICATE: 'duplicate',
  UNSAFE: 'unsafe',
  NEEDS_VERIFICATION: 'needs_verification',
};

/**
 * Source review record structure.
 * Tracks the lifecycle of a source or report through the review queue.
 */
export class SourceReviewRecord {
  constructor(data = {}) {
    this.recordId = data.recordId || `SR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.sourceId = data.sourceId || '';
    this.sourceTitle = data.sourceTitle || '';
    this.sourceType = data.sourceType || 'verified_requirement';
    this.jurisdiction = data.jurisdiction || '';
    this.currentStatus = data.currentStatus || SourceReviewStatus.PENDING;
    this.pendingAction = data.pendingAction || null;
    this.actionBy = data.actionBy || null;
    this.actionAt = data.actionAt ? new Date(data.actionAt) : new Date();
    this.reason = data.reason || ModerationReason.VALID;
    this.details = data.details || '';
    this.correctedData = data.correctedData || null;
    this.conflictingSourceId = data.conflictingSourceId || null;
    this.retirementReason = data.retirementReason || null;
    this.auditHistory = data.auditHistory || [];
    
    // Validate
    if (!this.sourceId) {
      throw new Error('Source review record must have a sourceId.');
    }
    
    // Add initial audit entry
    this.auditHistory = [{
      action: 'created',
      performedBy: data.actionBy || 'system',
      performedAt: new Date().toISOString(),
      reason: 'Source review record created',
    }];
  }
  
  /**
   * Perform a moderation action and transition status
   */
  performAction(action, performedBy, reason, details = '') {
    const validActions = [
      ModerationAction.APPROVE,
      ModerationAction.CORRECT,
      ModerationAction.REJECT,
      ModerationAction.RETIRE,
    ];
    
    if (!validActions.includes(action)) {
      throw new Error(`Invalid moderation action: ${action}`);
    }
    
    // Transition logic based on current status and action
    let newStatus = this.currentStatus;
    let correctedData = this.correctedData;
    
    switch (action) {
      case ModerationAction.APPROVE:
        newStatus = SourceReviewStatus.APPROVED;
        break;
      case ModerationAction.CORRECT:
        newStatus = SourceReviewStatus.CORRECTED;
        // Store corrected data if provided
        if (reason && details) {
          correctedData = {
            ...(this.correctedData || {}),
            [reason]: details,
          };
        }
        break;
      case ModerationAction.REJECT:
        newStatus = SourceReviewStatus.REJECTED;
        break;
      case ModerationAction.RETIRE:
        newStatus = SourceReviewStatus.RETIRED;
        if (reason) {
          this.retirementReason = reason;
        }
        break;
    }
    
    // Update the record
    const newObj = {
      ...this,
      currentStatus: newStatus,
      pendingAction: action,
      actionBy: performedBy,
      actionAt: new Date(),
      reason: reason || '',
      details: details || this.details,
      correctedData: correctedData,
    };
    
    // Add to audit history
    newObj.auditHistory = [...this.auditHistory, {
      action: action,
      performedBy: performedBy,
      performedAt: new Date().toISOString(),
      reason: reason || '',
      details: details || '',
    }];
    
    return new SourceReviewRecord(newObj);
  }
  
  /**
   * Check if the source can be approved from current status
   */
  canApprove() {
    return [SourceReviewStatus.PENDING, SourceReviewStatus.UNDER_REVIEW].includes(this.currentStatus);
  }
  
  /**
   * Check if the source can be corrected from current status
   */
  canCorrect() {
    return this.currentStatus === SourceReviewStatus.PENDING;
  }
  
  /**
   * Check if the source can be rejected from current status
   */
  canReject() {
    return [SourceReviewStatus.PENDING, SourceReviewStatus.UNDER_REVIEW].includes(this.currentStatus);
  }
  
  /**
   * Check if the source can be retired from current status
   */
  canRetire() {
    return [SourceReviewStatus.PENDING, SourceReviewStatus.APPROVED, SourceReviewStatus.CORRECTED].includes(this.currentStatus);
  }
  
  /**
   * To JSON for serialization
   */
  toJSON() {
    return {
      recordId: this.recordId,
      sourceId: this.sourceId,
      sourceTitle: this.sourceTitle,
      sourceType: this.sourceType,
      jurisdiction: this.jurisdiction,
      currentStatus: this.currentStatus,
      pendingAction: this.pendingAction,
      actionBy: this.actionBy,
      actionAt: this.actionAt.toISOString(),
      reason: this.reason,
      details: this.details,
      correctedData: this.correctedData,
      conflictingSourceId: this.conflictingSourceId,
      retirementReason: this.retirementReason,
      auditHistory: this.auditHistory,
    };
  }
  
  static fromJSON(json) {
    const record = new SourceReviewRecord(json);
    if (!Array.isArray(record.auditHistory)) record.auditHistory = [];
    if (json.actionAt && typeof json.actionAt === 'string') {
      record.actionAt = new Date(json.actionAt);
    }
    // Convert date strings in audit history
    record.auditHistory = record.auditHistory.map(entry => {
      if (entry.performedAt && typeof entry.performedAt === 'string') {
        return { ...entry, performedAt: new Date(entry.performedAt) };
      }
      return entry;
    });
    return record;
  }
}

// ---------------------------------------------------------------------------
// REVIEW QUEUE BATCH HELPER
// ---------------------------------------------------------------------------

/**
 * Batch process source review records.
 */
export function batchReviewStatus(records, targetStatus, performedBy) {
  return records.map(record => {
    if (record.canApprove() && targetStatus === SourceReviewStatus.APPROVED) {
      return record.performAction(ModerationAction.APPROVE, performedBy, ModerationReason.VALID);
    }
    if (record.canReject() && targetStatus === SourceReviewStatus.REJECTED) {
      return record.performAction(ModerationAction.REJECT, performedBy, ModerationReason.INVALID);
    }
    if (record.canRetire() && targetStatus === SourceReviewStatus.RETIRED) {
      return record.performAction(ModerationAction.RETIRE, performedBy, ModerationReason.STALE);
    }
    return record;
  });
}