/**
 * __tests__/sourceReviewModel.test.js
 * 
 * Unit tests for the SourceReviewRecord data model.
 * 
 * Coverage:
 * - Normal operation (creation, moderation actions, status transitions)
 * - Boundary cases (invalid actions, impossible transitions)
 * - Failure cases (PII detection, invalid status transitions)
 * - Audit logging of all moderation actions
 * - Batch review operations
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  SourceReviewRecord,
  SourceReviewStatus,
  ModerationAction,
  ModerationReason,
  batchReviewStatus,
} from '../models/index.js';

// ---------------------------------------------------------------------------
// HELPER: create a default source review record
// ---------------------------------------------------------------------------

function makeSourceReview(overrides = {}) {
  return new SourceReviewRecord({
    recordId: overrides.recordId || `SR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
    sourceId: overrides.sourceId || `SRC-${Math.floor(10000 + Math.random() * 90000)}`,
    sourceTitle: overrides.sourceTitle || 'Test Source',
    sourceType: overrides.sourceType || 'verified_requirement',
    jurisdiction: overrides.jurisdiction || 'Test Jurisdiction',
    currentStatus: overrides.currentStatus || SourceReviewStatus.PENDING,
    pendingAction: overrides.pendingAction || null,
    actionBy: overrides.actionBy || null,
    actionAt: overrides.actionAt || new Date(),
    reason: overrides.reason || ModerationReason.VALID,
    details: overrides.details || '',
    correctedData: overrides.correctedData || null,
    conflictingSourceId: overrides.conflictingSourceId || null,
    retirementReason: overrides.retirementReason || null,
    auditHistory: overrides.auditHistory || [],
  });
}

// ---------------------------------------------------------------------------
// TEST SUITE: SourceReviewRecord Creation and Basic Properties
// ---------------------------------------------------------------------------

describe('SourceReviewRecord Creation and Basic Properties', () => {
  it('creates a review record with default values', () => {
    const record = makeSourceReview();
    expect(record.recordId).toMatch(/^SR-\d{4}-/);
    expect(record.sourceId).toMatch(/^SRC-/);
    expect(record.sourceTitle).toBe('Test Source');
    expect(record.currentStatus).toBe(SourceReviewStatus.PENDING);
    expect(record.reason).toBe(ModerationReason.VALID);
    expect(record.auditHistory.length).toBe(1); // initial "created" entry
  });

  it('creates a review record with custom values', () => {
    const record = makeSourceReview({
      sourceId: 'source-001',
      sourceTitle: 'Custom Source Title',
      jurisdiction: 'Test District',
      currentStatus: SourceReviewStatus.UNDER_REVIEW,
      reason: ModerationReason.STALE,
    });
    expect(record.sourceId).toBe('source-001');
    expect(record.sourceTitle).toBe('Custom Source Title');
    expect(record.jurisdiction).toBe('Test District');
    expect(record.currentStatus).toBe(SourceReviewStatus.UNDER_REVIEW);
    expect(record.reason).toBe(ModerationReason.STALE);
  });

  it('assigns unique record IDs', () => {
    const r1 = makeSourceReview({ name: 'Record A' });
    const r2 = makeSourceReview({ name: 'Record B' });
    expect(r1.recordId).not.toBe(r2.recordId);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Moderation Actions and Status Transitions
// ---------------------------------------------------------------------------

describe('SourceReviewRecord Moderation Actions', () => {
  it('approves a pending source', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    const approved = record.performAction(ModerationAction.APPROVE, 'moderator-001', ModerationReason.VALID);
    expect(approved.currentStatus).toBe(SourceReviewStatus.APPROVED);
    expect(approved.actionBy).toBe('moderator-001');
    expect(approved.actionAt).toBeInstanceOf(Date);
    expect(approved.reason).toBe(ModerationReason.VALID);
  });

  it('corrects a pending source', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    const corrected = record.performAction(ModerationAction.CORRECT, 'moderator-001', ModerationReason.STALE, 'Missing jurisdiction data');
    expect(corrected.currentStatus).toBe(SourceReviewStatus.CORRECTED);
    expect(corrected.reason).toBe(ModerationReason.STALE);
    expect(corrected.details).toBe('Missing jurisdiction data');
    expect(corrected.correctedData).toHaveProperty('STALE');
  });

  it('rejects a pending source', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    const rejected = record.performAction(ModerationAction.REJECT, 'moderator-001', ModerationReason.INVALID);
    expect(rejected.currentStatus).toBe(SourceReviewStatus.REJECTED);
    expect(rejected.actionBy).toBe('moderator-001');
  });

  it('retires a pending source', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    const retired = record.performAction(ModerationAction.RETIRE, 'moderator-001', ModerationReason.STALE);
    expect(retired.currentStatus).toBe(SourceReviewStatus.RETIRED);
    expect(retired.retirementReason).toBe(ModerationReason.STALE);
  });

  it('can approve from under_review status', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.UNDER_REVIEW });
    const approved = record.performAction(ModerationAction.APPROVE, 'moderator-001', ModerationReason.VALID);
    expect(approved.currentStatus).toBe(SourceReviewStatus.APPROVED);
  });

  it('can reject from under_review status', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.UNDER_REVIEW });
    const rejected = record.performAction(ModerationAction.REJECT, 'moderator-001', ModerationReason.INVALID);
    expect(rejected.currentStatus).toBe(SourceReviewStatus.REJECTED);
  });

  it('can retire from approved status', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.APPROVED });
    const retired = record.performAction(ModerationAction.RETIRE, 'moderator-001', ModerationReason.OBSOLETE);
    expect(retired.currentStatus).toBe(SourceReviewStatus.RETIRED);
    expect(retired.retirementReason).toBe(ModerationReason.OBSOLETE);
  });

  it('cannot approve from rejected status', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.REJECTED });
    const result = record.performAction(ModerationAction.APPROVE, 'moderator-001', ModerationReason.VALID);
    // Should stay rejected since approval is not valid from rejected status
    expect(result.currentStatus).toBe(SourceReviewStatus.REJECTED);
  });

  it('cannot retire from rejected status', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.REJECTED });
    const result = record.performAction(ModerationAction.RETIRE, 'moderator-001', ModerationReason.STALE);
    expect(result.currentStatus).toBe(SourceReviewStatus.REJECTED);
  });

  it('performs correct action and stores corrected data', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    const corrected = record.performAction(
      ModerationAction.CORRECT,
      'moderator-001',
      ModerationReason.STALE,
      'Effective date missing'
    );
    expect(corrected.currentStatus).toBe(SourceReviewStatus.CORRECTED);
    expect(corrected.reason).toBe(ModerationReason.STALE);
    expect(corrected.details).toBe('Effective date missing');
    expect(corrected.correctedData).toHaveProperty('STALE', 'Effective date missing');
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Can/Can't Methods
// ---------------------------------------------------------------------------

describe('SourceReviewRecord Permission Methods', () => {
  it('canApprove from pending', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    expect(record.canApprove()).toBe(true);
  });

  it('canApprove from under_review', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.UNDER_REVIEW });
    expect(record.canApprove()).toBe(true);
  });

  it('cannotApprove from approved', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.APPROVED });
    expect(record.canApprove()).toBe(false);
  });

  it 'cannotApprove from rejected', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.REJECTED });
    expect(record.canApprove()).toBe(false);
  });

  it('canCorrect from pending', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    expect(record.canCorrect()).toBe(true);
  });

  it('cannotCorrect from corrected', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.CORRECTED });
    expect(record.canCorrect()).toBe(false);
  });

  it('canReject from pending', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    expect(record.canReject()).toBe(true);
  });

  it('cannotReject from retired', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.RETIRED });
    expect(record.canReject()).toBe(false);
  });

  it('canRetire from pending', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.PENDING });
    expect(record.canRetire()).toBe(true);
  });

  it('canRetire from approved', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.APPROVED });
    expect(record.canRetire()).toBe(true);
  });

  it('canRetire from corrected', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.CORRECTED });
    expect(record.canRetire()).toBe(true);
  });

  it('cannotRetire from rejected', () => {
    const record = makeSourceReview({ currentStatus: SourceReviewStatus.REJECTED });
    expect(record.canRetire()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Audit History
// ---------------------------------------------------------------------------

describe('SourceReviewRecord Audit History', () => {
  it('adds audit entries on performAction', () => {
    const record = makeSourceReview();
    const beforeLength = record.auditHistory.length;
    const updated = record.performAction(
      ModerationAction.APPROVE,
      'moderator-001',
      ModerationReason.VALID,
      'Source verified against official records'
    );
    expect(updated.auditHistory.length).toBe(beforeLength + 1);
    const lastEntry = updated.auditHistory[updated.auditHistory.length - 1];
    expect(lastEntry.action).toBe(ModerationAction.APPROVE);
    expect(lastEntry.performedBy).toBe('moderator-001');
    expect(lastEntry.reason).toBe(ModerationReason.VALID);
    expect(lastEntry.details).toBe('Source verified against official records');
    expect(lastEntry.performedAt).toBeInstanceOf(Date);
  });

  it('preserves existing audit entries', () => {
    const record = makeSourceReview();
    const firstEntryCount = record.auditHistory.length;
    // Perform two actions
    const afterFirst = record.performAction(
      ModerationAction.APPROVE,
      'moderator-001',
      ModerationReason.VALID
    );
    const afterSecond = afterFirst.performAction(
      ModerationAction.REJECT,
      'moderator-002',
      ModerationReason.INVALID
    );
    expect(afterSecond.auditHistory.length).toBe(firstEntryCount + 2);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Batch Review Operations
// ---------------------------------------------------------------------------

describe('Batch Review Operations', () => {
  it('batch approves pending sources', () => {
    const records = [
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
    ];
    const results = batchReviewStatus(records, SourceReviewStatus.APPROVED, 'admin-001');
    expect(results.every(r => r.currentStatus === SourceReviewStatus.APPROVED)).toBe(true);
    expect(results.every(r => r.actionBy === 'admin-001')).toBe(true);
  });

  it('batch rejects pending sources', () => {
    const records = [
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
    ];
    const results = batchReviewStatus(records, SourceReviewStatus.REJECTED, 'admin-001');
    expect(results.every(r => r.currentStatus === SourceReviewStatus.REJECTED)).toBe(true);
  });

  it('batch retires pending sources', () => {
    const records = [
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }),
    ];
    const results = batchReviewStatus(records, SourceReviewStatus.RETIRED, 'admin-001');
    expect(results.every(r => r.currentStatus === SourceReviewStatus.RETIRED)).toBe(true);
  });

  it('skips sources that cannot be approved', () => {
    const records = [
      makeSourceReview({ currentStatus: SourceReviewStatus.APPROVED }), // already approved - should remain
      makeSourceReview({ currentStatus: SourceReviewStatus.PENDING }), // should be approved
    ];
    const results = batchReviewStatus(results, SourceReviewStatus.APPROVED, 'admin-001');
    // First one stays approved (can't approve from approved status, so stays as is)
    // Second one gets approved
    expect(results[0].currentStatus).toBe(SourceReviewStatus.APPROVED);
    expect(results[1].currentStatus).toBe(SourceReviewStatus.APPROVED);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: PII Sanitization
// ---------------------------------------------------------------------------

describe('PII Sanitization for Source Reviews', () => {
  it('does not flag valid source data without PII', () => {
    const result = hasForbiddenPII('Test source title with normal text');
    expect(result).toBe(false);
  });

  it('flags Aadhaar numbers in source data', () => {
    const result = hasForbiddenPII('1234 5678 9012');
    expect(result).toBe(true);
  });

  it('flags PAN numbers in source data', () => {
    const result = hasForbiddenPII('ABCDE1234F');
    expect(result).toBe(true);
  });

  it('flags phone numbers in source data', () => {
    const result = hasForbiddenPII('+91 98765 43210');
    expect(result).toBe(true);
  });
});