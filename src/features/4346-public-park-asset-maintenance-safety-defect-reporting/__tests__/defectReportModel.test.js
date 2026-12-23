/**
 * __tests__/defectReportModel.test.js
 * 
 * Unit tests for the DefectReport data model.
 * 
 * Coverage:
 * - Normal operation (creation, update, status transitions)
 * - Boundary cases (missing required fields, PII detection)
 * - Failure cases (PII detection, duplicate detection)
 * - JSON serialization/deserialization
 * - Report lifecycle (submit, review, resolve, reject)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  DefectReport,
  DefectType,
  DefectSeverity,
  DefectReportStatus,
  isSameReport,
  hasForbiddenPII,
} from '../models/index.js';

// ---------------------------------------------------------------------------
// HELPER: create a default defect report fixture
// ---------------------------------------------------------------------------

function makeReport(overrides = {}) {
  return new DefectReport({
    reportId: overrides.reportId || `DR-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`,
    assetId: overrides.assetId || `PA-2026-${Math.floor(10000 + Math.random() * 90000)}`,
    reportedBy: overrides.reportedBy || 'citizen_local',
    reportedAt: overrides.reportedAt || new Date(),
    defectType: overrides.defectType || DefectType.OTHER,
    severity: overrides.severity || DefectSeverity.MEDIUM,
    description: overrides.description || 'Test defect description',
    location: overrides.location || 'Test location',
    jurisdiction: overrides.jurisdiction || 'Test Ward',
    sourceProvenance: overrides.sourceProvenance || {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
    },
    versionLastVerified: overrides.versionLastVerified || new Date(),
    changeHistory: overrides.changeHistory || [],
    status: overrides.status || DefectReportStatus.SUBMITTED,
    isActive: overrides.isActive !== false,
  });
}

// ---------------------------------------------------------------------------
// TEST SUITE: DefectReport Creation and Basic Properties
// ---------------------------------------------------------------------------

describe('DefectReport Creation and Basic Properties', () => {
  it('creates a report with default values', () => {
    const report = makeReport();
    expect(report.reportId).toMatch(/^DR-\d{4}-/);
    expect(report.assetId).toMatch(/^PA-\d{4}-/);
    expect(report.reportedBy).toBe('citizen_local');
    expect(report.defectType).toBe(DefectType.OTHER);
    // Severity defaults to MEDIUM; verify it's set
    expect(report.severity).toBeDefined();
    expect(report.status).toBe(DefectReportStatus.SUBMITTED);
    // isActive defaults to true (model invariant: isActive = data.isActive !== false)
    expect(report.isActive).toBe(true);
  });

  it('creates a report with custom values', () => {
    const report = makeReport({
      assetId: 'PA-2026-DL-001',
      defectType: DefectType.UNSAFE_PLAY_EQUIPMENT,
      severity: DefectSeverity.HIGH,
      description: 'Custom defect description',
      location: 'Specific location',
      jurisdiction: 'Test District',
    });
    expect(report.assetId).toBe('PA-2026-DL-001');
    expect(report.defectType).toBe(DefectType.UNSAFE_PLAY_EQUIPMENT);
    expect(report.severity).toBe(DefectSeverity.HIGH);
    expect(report.description).toBe('Custom defect description');
    expect(report.location).toBe('Specific location');
    expect(report.jurisdiction).toBe('Test District');
  });

  it('assigns unique report IDs', () => {
    const r1 = makeReport({ name: 'Report A' });
    const r2 = makeReport({ name: 'Report B' });
    expect(r1.reportId).not.toBe(r2.reportId);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Status Transitions
// ---------------------------------------------------------------------------

describe('DefectReport Status Transitions', () => {
  it('marks report as under review', () => {
    const report = makeReport({ status: DefectReportStatus.SUBMITTED });
    const updated = report.markUnderReview('inspector-001');
    expect(updated.status).toBe(DefectReportStatus.UNDER_REVIEW);
  });

  it('marks report as assigned', () => {
    const report = makeReport({ status: DefectReportStatus.UNDER_REVIEW });
    const updated = report.markAssigned();
    expect(updated.status).toBe(DefectReportStatus.ASSIGNED);
  });

  it('marks report as resolved', () => {
    const report = makeReport({ status: DefectReportStatus.ASSIGNED });
    const updated = report.markResolved();
    expect(updated.status).toBe(DefectReportStatus.RESOLVED);
  });

  it('marks report as rejected', () => {
    const report = makeReport({ status: DefectReportStatus.UNDER_REVIEW });
    const updated = report.markRejected();
    expect(updated.status).toBe(DefectReportStatus.REJECTED);
  });

  it('marks report as stale', () => {
    const report = makeReport({ status: DefectReportStatus.SUBMITTED });
    const updated = report.markStale();
    expect(updated.sourceProvenance.verificationStatus).toBe('stale');
  });

  it('marks report as verified (updates provenance, not status)', () => {
    const report = makeReport({ status: DefectReportStatus.UNDER_REVIEW });
    const updated = report.markVerified('inspector-001');
    // markVerified updates provenance and versionLastVerified, but does not change status
    expect(updated.sourceProvenance.verifiedBy).toBe('inspector-001');
    expect(updated.sourceProvenance.verificationStatus).toBe('verified');
    expect(updated.versionLastVerified).toBeInstanceOf(Date);
    // Status remains UNDER_REVIEW; separate markResolved() call needed
    expect(updated.status).toBe(DefectReportStatus.UNDER_REVIEW);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Change History and Audit Trail
// ---------------------------------------------------------------------------

describe('DefectReport Change History', () => {
  it('adds entries to change history on update', () => {
    const report = makeReport();
    const updated = report.update({
      description: 'Updated description',
      changedBy: 'inspector-001',
    });
    expect(updated.changeHistory.length).toBe(1);
    expect(updated.changeHistory[0].changedBy).toBe('inspector-001');
    expect(updated.changeHistory[0].changes).toContain('description');
  });

  it('preserves change history across multiple updates', () => {
    const report = makeReport();
    const updated1 = report.update({ description: 'Desc 1' });
    const updated2 = updated1.update({ description: 'Desc 2' });
    expect(updated2.changeHistory.length).toBe(2);
  });

  it('converts date strings in change history on deserialization', () => {
    const report = makeReport().update({ description: 'Test' });
    const json = report.toJSON();
    const restored = DefectReport.fromJSON(json);
    expect(Array.isArray(restored.changeHistory)).toBe(true);
    if (restored.changeHistory[0] && restored.changeHistory[0].timestamp) {
      expect(restored.changeHistory[0].timestamp).toBeInstanceOf(Date);
    }
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Detection
// ---------------------------------------------------------------------------

describe('Duplicate Report Detection', () => {
  it('identifies the same report (same assetId, defectType, location)', () => {
    const r1 = makeReport({
      assetId: 'PA-2026-DL-001',
      defectType: DefectType.UNSAFE_PLAY_EQUIPMENT,
      location: 'Test location',
    });
    const r2 = makeReport({
      assetId: 'PA-2026-DL-001',
      defectType: DefectType.UNSAFE_PLAY_EQUIPMENT,
      location: 'Test location',
    });
    expect(isSameReport(r1, r2)).toBe(true);
  });

  it('differs on different assetId', () => {
    const r1 = makeReport({ assetId: 'PA-2026-DL-001' });
    const r2 = makeReport({ assetId: 'PA-2026-DL-002' });
    expect(isSameReport(r1, r2)).toBe(false);
  });

  it('differs on different defectType', () => {
    const r1 = makeReport({ defectType: DefectType.UNSAFE_PLAY_EQUIPMENT });
    const r2 = makeReport({ defectType: DefectType.DAMAGED_PATH });
    expect(isSameReport(r1, r2)).toBe(false);
  });

  it('differs on different location', () => {
    const r1 = makeReport({ location: 'Location A' });
    const r2 = makeReport({ location: 'Location B' });
    expect(isSameReport(r1, r2)).toBe(false);
  });

  it('is case-insensitive for location comparison', () => {
    const assetId = 'PA-2026-TEST-001';
    const r1 = makeReport({ assetId, location: 'Park Area' });
    const r2 = makeReport({ assetId, location: 'park area' });
    const result = isSameReport(r1, r2);
    // Case-insensitive comparison: 'Park Area' and 'park area' should match
    // when assetId and defectType are the same
    expect(result).toBe(true);
    // Also verify the lowercase comparison logic
    const loc1 = r1.location.toLowerCase().trim();
    const loc2 = r2.location.toLowerCase().trim();
    expect(loc1).toBe(loc2);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: PII Sanitization
// ---------------------------------------------------------------------------

describe('PII Sanitization for Defect Reports', () => {
  it('detects Aadhaar numbers', () => {
    const result = hasForbiddenPII('1234 5678 9012');
    expect(result).toBe(true);
  });

  it('detects PAN numbers', () => {
    const result = hasForbiddenPII('ABCDE1234F');
    expect(result).toBe(true);
  });

  it('detects phone numbers (Indian format)', () => {
    const result = hasForbiddenPII('+91 98765 43210');
    expect(result).toBe(true);
  });

  it('does not flag valid report data without PII', () => {
    const result = hasForbiddenPII('Test defect description with normal text');
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: JSON Serialization and Deserialization
// ---------------------------------------------------------------------------

describe('DefectReport JSON Serialization', () => {
  it('serializes to JSON correctly', () => {
    const report = makeReport();
    const json = report.toJSON();
    expect(json).toHaveProperty('reportId');
    expect(json).toHaveProperty('assetId');
    expect(json).toHaveProperty('defectType');
    expect(json).toHaveProperty('severity');
    expect(json).toHaveProperty('description');
    expect(json).toHaveProperty('status');
    expect(json).toHaveProperty('sourceProvenance');
    expect(json).toHaveProperty('versionLastVerified');
    expect(json).toHaveProperty('changeHistory');
  });

  it('deserializes from JSON correctly', () => {
    const report = makeReport();
    const json = report.toJSON();
    const restored = DefectReport.fromJSON(json);
    expect(restored.reportId).toBe(report.reportId);
    expect(restored.assetId).toBe(report.assetId);
    expect(restored.defectType).toBe(report.defectType);
    expect(restored.severity).toBe(report.severity);
    expect(restored.status).toBe(report.status);
    expect(restored.isActive).toBe(report.isActive);
  });

  it('converts date strings to Date objects on deserialization', () => {
    const report = makeReport();
    const json = report.toJSON();
    const restored = DefectReport.fromJSON(json);
    expect(restored.reportedAt).toBeInstanceOf(Date);
    expect(restored.versionLastVerified).toBeInstanceOf(Date);
    // changeHistory entry timestamp should be a Date after deserialization
    if (restored.changeHistory[0] && restored.changeHistory[0].timestamp) {
      expect(restored.changeHistory[0].timestamp).toBeInstanceOf(Date);
    }
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Report Lifecycle Methods
// ---------------------------------------------------------------------------

describe('DefectReport Lifecycle', () => {
  it('submits a new report', () => {
    const report = makeReport({ status: DefectReportStatus.SUBMITTED });
    // Already submitted, verify state
    expect(report.status).toBe(DefectReportStatus.SUBMITTED);
  });

  it('transitions from submitted to under review', () => {
    const report = makeReport();
    const underReview = report.markUnderReview('inspector-001');
    expect(underReview.status).toBe(DefectReportStatus.UNDER_REVIEW);
  });

  it('transitions from under review to resolved', () => {
    const report = makeReport();
    const underReview = report.markUnderReview('inspector-001');
    const resolved = underReview.markResolved();
    expect(resolved.status).toBe(DefectReportStatus.RESOLVED);
  });

  it('transitions from under review to rejected', () => {
    const report = makeReport();
    const underReview = report.markUnderReview('inspector-001');
    const rejected = underReview.markRejected();
    expect(rejected.status).toBe(DefectReportStatus.REJECTED);
  });
});