/**
 * tests/duplicate-cluster-service.test.js
 * 
 * Automated tests for the Civic Complaint Duplicate Clustering and
 * Cross-Department Ownership Resolver service layer.
 * 
 * Coverage:
 * - Normal operation (duplicate detection, cluster creation)
 * - Boundary cases (different jurisdiction, different category, outside time window)
 * - Failure cases (PII detection, missing fields, stale data)
 * - Conflicting sources and version changes
 * - Privacy safeguards
 * - Stale-data scenarios
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  detectDuplicateAndRelatedCases,
  Complaint,
  DuplicateCluster,
  DepartmentOwnership,
  hasForbiddenPII,
  evaluateDuplicateDetector,
  SYNTHETIC_COMPLAINT_EVAL_FIXTURES,
  NORMAL_DUPLICATE_FIXTURE,
  BOUNDARY_DIFFERENT_JURISDICTION,
  BOUNDARY_DIFFERENT_CATEGORY,
  BOUNDARY_OUTSIDE_TIME_WINDOW,
  BOUNDARY_SAME_REF_DIFFERENT_TIME,
  FAILURE_PII_DETECTED,
  FAILURE_MISSING_REQUIRED,
  FAILURE_STALE_DATA,
  CONFLICTING_SOURCES,
  LINK_DECISIONS,
} from '../models/duplicateClusterService.js';

// ---------------------------------------------------------------------------
// HELPER: create mock complaint objects
// ---------------------------------------------------------------------------

function makeComplaint(overrides = {}) {
  return new Complaint({
    caseId: overrides.caseId || `COMPLAINT-${Date.now()}`,
    title: overrides.title || 'Test complaint',
    description: overrides.description || 'Test description',
    category: overrides.category || 'Water Supply',
    jurisdiction: overrides.jurisdiction || 'Delhi Ward 5',
    confirmedReferenceId: overrides.referenceId || '',
    submittedAt: overrides.submittedAt || new Date().toISOString(),
    sourceProvenance: overrides.sourceProvenance || {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
    },
  });
}

function makeExistingCase(overrides = {}) {
  return new Complaint({
    caseId: overrides.caseId || `COMPLAINT-${Date.now()}-OLD`,
    title: overrides.title || 'Existing case',
    description: overrides.description || 'Existing case description',
    category: overrides.category || 'Water Supply',
    jurisdiction: overrides.jurisdiction || 'Delhi Ward 5',
    confirmedReferenceId: overrides.referenceId || '',
    submittedAt: overrides.submittedAt || new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
  });
}

// ---------------------------------------------------------------------------
// TEST SUITE: PII Sanitization
// ---------------------------------------------------------------------------

describe('PII Sanitization', () => {
  it('detects Aadhaar numbers via hasForbiddenPII', () => {
    // Test hasForbiddenPII directly with Aadhaar pattern
    const result = hasForbiddenPII('1234 5678 9012');
    expect(result).toBe(true);

    // Also verify the regex catches formatted Aadhaar
    const result2 = hasForbiddenPII('1234 5678 9012 some text');
    expect(result2).toBe(true);
  });

  it('detects PAN numbers via hasForbiddenPII', () => {
    // Test hasForbiddenPII directly with PAN pattern (continuous, no spaces)
    const result = hasForbiddenPII('ABCDE1234F');
    expect(result).toBe(true);

    // Also verify compact format without spaces
    const result2 = hasForbiddenPII('ABCDE1234Fsomeextra');
    expect(result2).toBe(true);
  });

  it('detects phone numbers via hasForbiddenPII', () => {
    // Test hasForbiddenPII directly with phone pattern
    const result = hasForbiddenPII('+91 98765 43210');
    expect(result).toBe(true);

    const result2 = hasForbiddenPII('098765 43210 some text');
    expect(result2).toBe(true);
  });

  it('allows clean complaint without PII', () => {
    // hasForbiddenPII should return false for clean text
    const result = hasForbiddenPII('Water leakage issue');
    expect(result).toBe(false);

    const result2 = hasForbiddenPII('Persistent water leakage on Main Street');
    expect(result2).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Detection - Normal Operation
// ---------------------------------------------------------------------------

describe('Duplicate Detection - Normal Operation', () => {
  it('detects likely duplicate with same category, jurisdiction, and reference ID', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-NORMAL-1',
      title: 'Water leakage',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-NORMAL-1-OLD',
      title: 'Water pipe burst',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'WS/2026/101',
      submittedAt: '2026-11-22T10:00:00Z',
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    expect(result.primaryCaseId).toBe('COMPLAINT-NORMAL-1');
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0].classification).toBe('LIKELY_DUPLICATE');
    expect(result.suggestions[0].confidence).toBeGreaterThanOrEqual(0.7);
    expect(result.separateCaseIdsPreserved).toBe(true);
  });

  it('provides explainable confidence reasons', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-EXPLAIN-1',
      title: 'Water pressure issue',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-EXPLAIN-1-OLD',
      title: 'Water pipe issue',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'WS/2026/101',
      submittedAt: '2026-11-21T10:00:00Z',
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    const suggestion = result.suggestions[0];
    expect(suggestion.confidenceReasons).toBeInstanceOf(Array);
    expect(suggestion.confidenceReasons.length).toBeGreaterThan(0);
    // Should have reasons like category match, jurisdiction match, reference ID match, time proximity
    const reasonsText = suggestion.confidenceReasons.join('. ');
    expect(reasonsText).toMatch(/same category|same jurisdiction|matching reference|within/);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Detection - Boundary Cases
// ---------------------------------------------------------------------------

describe('Duplicate Detection - Boundary Cases', () => {
  it('suggests related case when jurisdiction differs but category matches', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-BOUNDARY-JURISDICTION',
      title: 'Streetlight issue',
      category: 'Streetlight',
      jurisdiction: 'Delhi Ward 5',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-BOUNDARY-JURISDICTION-OLD',
      title: 'Streetlight issue',
      category: 'Streetlight',
      jurisdiction: 'Pune PCMC Zone D', // different jurisdiction
      submittedAt: '2026-11-21T10:00:00Z',
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    // Should still suggest a related case due to category match + time proximity
    // but classification should NOT be LIKELY_DUPLICATE
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions[0].classification).not.toBe('LIKELY_DUPLICATE');
    // Confidence should be moderate (category match + time proximity, but no jurisdiction match)
    expect(result.suggestions[0].confidence).toBeLessThan(0.7);
  });

  it('rejects duplicate when category differs', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-BOUNDARY-CATEGORY',
      title: 'Ration card issue',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-BOUNDARY-CATEGORY-OLD',
      title: 'Pothole on road',
      category: 'Road', // different category
      jurisdiction: 'Delhi Ward 5',
      submittedAt: '2026-11-21T10:00:00Z',
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    expect(result.suggestions.length).toBe(0);
  });

  it('rejects duplicate when outside time window', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-BOUNDARY-TIME',
      title: 'Water leakage from June',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      submittedAt: '2026-06-01T10:00:00Z', // 5 months ago
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-BOUNDARY-TIME-OLD',
      title: 'New water leakage report',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      submittedAt: '2026-11-20T10:00:00Z', // recent
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    // Outside 30-day window: category match (0.3) only, below minConfidence (0.45)
    // So no suggestions should be returned
    expect(result.suggestions.length).toBe(0);
  });

  it('handles same reference ID but different time within window', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-SAME-REF',
      title: 'Ration card issue',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'RC/2026/777',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const existing = makeExistingCase({
      caseId: 'COMPLAINT-SAME-REF-OLD',
      title: 'Ration card replacement',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      referenceId: 'RC/2026/777',
      submittedAt: '2026-11-25T10:00:00Z', // 5 days later, within 30-day window
    });

    const result = detectDuplicateAndRelatedCases(candidate, [existing]);

    expect(result.suggestions.length).toBeGreaterThan(0);
    // Same reference ID should give strong signal
    expect(result.suggestions[0].confidence).toBeGreaterThanOrEqual(0.5);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Detection - Failure Cases
// ---------------------------------------------------------------------------

describe('Duplicate Detection - Failure Cases', () => {
  it('throws error when PII is present in candidate case payload', () => {
    // Pass raw object with PII to detectDuplicateAndRelatedCases
    // (The service layer validates PII before processing)
    const candidateWithPII = {
      caseId: 'COMPLAINT-FAIL-PII',
      title: 'Test Aadhaar 1234 5678 9012',
      description: '',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/1',
      submittedAt: new Date().toISOString(),
    };

    const existingCases = [
      makeExistingCase({ caseId: 'COMPLAINT-FAIL-PII-OLD' }),
    ];

    expect(() => {
      detectDuplicateAndRelatedCases(candidateWithPII, existingCases);
    }).toThrow('Case payload must not contain Aadhaar, PAN, or personal phone numbers.');
  });

  it('handles empty existing cases array gracefully', () => {
    const candidate = makeComplaint({
      caseId: 'COMPLAINT-EMPTY',
      title: 'New complaint',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      submittedAt: new Date().toISOString(),
    });

    const result = detectDuplicateAndRelatedCases(candidate, []);

    expect(result.suggestions.length).toBe(0);
    expect(result.primaryCaseId).toBe('COMPLAINT-EMPTY');
  });

  it('handles missing candidate case ID gracefully', () => {
    const candidate = {
      // missing caseId
      title: 'New complaint',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    };

    const existingCases = [makeExistingCase()];

    // Should not crash, should return empty or handle gracefully
    const result = detectDuplicateAndRelatedCases(candidate, existingCases);
    // result should still have primaryCaseId or handle missing caseId
    expect(result).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Conflicting Sources
// ---------------------------------------------------------------------------

describe('Conflicting Sources', () => {
  it('detects related case with conflicting verification status', () => {
    const caseA = new Complaint({
      caseId: 'COMPLAINT-CONF-1',
      title: 'Water pressure issue',
      description: 'Low water pressure in the morning',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/888',
      submittedAt: '2026-11-20T10:00:00Z',
      sourceProvenance: {
        type: 'citizen_submission',
        originalSource: 'user_input',
        capturedAt: '2026-11-20T09:30:00Z',
        verifiedBy: 'reviewer-1',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-11-25T00:00:00Z',
      },
    });

    const caseB = new Complaint({
      caseId: 'COMPLAINT-CONF-2',
      title: 'Water pressure restoration',
      description: 'Pressure restored after maintenance',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/888',
      submittedAt: '2026-11-22T10:00:00Z',
      sourceProvenance: {
        type: 'citizen_submission',
        originalSource: 'user_input',
        capturedAt: '2026-11-22T10:15:00Z',
        verifiedBy: 'reviewer-2',
        verificationStatus: 'disputed',
        lastVerifiedAt: '2026-11-23T00:00:00Z',
        disputeReason: 'Maintenance completed, pressure restored',
      },
    });

    const result = detectDuplicateAndRelatedCases(caseA, [caseB]);

    // Should detect as related (same ref, same category) but not likely duplicate
    // due to conflicting verification
    expect(result.suggestions.length).toBeGreaterThan(0);
    // Classification should be RELATED_CASE, not LIKELY_DUPLICATE, due to dispute
    if (result.suggestions.length > 0) {
      const classification = result.suggestions[0].classification;
      expect(classification).toBe('RELATED_CASE');
    }
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Evaluation
// ---------------------------------------------------------------------------

describe('Duplicate Detector Evaluation', () => {
  it('evaluates precision and recall on synthetic fixtures', () => {
    const evaluation = evaluateDuplicateDetector(SYNTHETIC_COMPLAINT_EVAL_FIXTURES);

    expect(evaluation).toHaveProperty('precision');
    expect(evaluation).toHaveProperty('recall');
    expect(evaluation).toHaveProperty('totalFixtures');
    expect(evaluation.precision).toBeGreaterThanOrEqual(0);
    expect(evaluation.precision).toBeLessThanOrEqual(1);
    expect(evaluation.recall).toBeGreaterThanOrEqual(0);
    expect(evaluation.recall).toBeLessThanOrEqual(1);
    expect(evaluation.totalFixtures).toBeGreaterThan(0);
  });

  it('covers all fixture scenarios including boundary and failure cases', () => {
    const evaluation = evaluateDuplicateDetector(SYNTHETIC_COMPLAINT_EVAL_FIXTURES);

    // Should have tested all fixtures
    expect(evaluation.totalFixtures).toBe(SYNTHETIC_COMPLAINT_EVAL_FIXTURES.length);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Cluster Model
// ---------------------------------------------------------------------------

describe('DuplicateCluster Model', () => {
  it('creates a cluster with valid structure', () => {
    const cluster = new DuplicateCluster({
      caseIds: ['COMPLAINT-101', 'COMPLAINT-102'],
      primaryCaseId: 'COMPLAINT-101',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confidenceScore: 0.85,
      confidenceReasons: ['Same category', 'Same jurisdiction', 'Matching reference'],
    });

    expect(cluster.clusterId).toBeDefined();
    expect(cluster.caseIds).toHaveLength(2);
    expect(cluster.primaryCaseId).toBe('COMPLAINT-101');
    expect(cluster.category).toBe('Water Supply');
    expect(cluster.jurisdiction).toBe('Delhi Ward 5');
    expect(cluster.confidenceScore).toBe(0.85);
    expect(cluster.confidenceReasons).toHaveLength(3);
    expect(cluster.createdAt).toBeInstanceOf(Date);
    expect(cluster.lastUpdatedAt).toBeInstanceOf(Date);
  });

  it('adds a case to the cluster', () => {
    const cluster = new DuplicateCluster({
      caseIds: ['COMPLAINT-101'],
      primaryCaseId: 'COMPLAINT-101',
    });

    const newCluster = cluster.addCaseCase('COMPLAINT-102', 'reviewer-1', 'Same issue, same location');

    expect(newCluster.caseIds).toContain('COMPLAINT-102');
    expect(newCluster.primaryCaseId).toBe('COMPLAINT-101'); // first remains primary
    expect(newCluster.memberHistory).toHaveLength(1);
    expect(newCluster.memberHistory[0].action).toBe('added');
    expect(newCluster.memberHistory[0].addedBy).toBe('reviewer-1');
  });

  it('removes a case from the cluster', () => {
    const cluster = new DuplicateCluster({
      caseIds: ['COMPLAINT-101', 'COMPLAINT-102', 'COMPLAINT-103'],
      primaryCaseId: 'COMPLAINT-101',
    });

    const newCluster = cluster.removeCase('COMPLAINT-102', 'reviewer-1', 'Resolved separately');

    expect(newCluster.caseIds).not.toContain('COMPLAINT-102');
    expect(newCluster.caseIds).toHaveLength(2);
    // primary should remain if not removed, or update to first remaining
    expect(newCluster.primaryCaseId).toBe('COMPLAINT-101');
  });

  it('updates ownership assignment', () => {
    const cluster = new DuplicateCluster({
      caseIds: ['COMPLAINT-101'],
    });

    const ownership = {
      primaryDepartment: 'Water Supply',
      assignedDepartments: [],
    };

    const newCluster = cluster.updateOwnership(ownership);

    expect(newCluster.ownership.primaryDepartment).toBe('Water Supply');
    expect(newCluster.ownership.assignedDepartments).toHaveLength(1);
    expect(newCluster.lastUpdatedAt).toBeInstanceOf(Date);
  });

  it('escalates ownership', () => {
    const cluster = new DuplicateCluster({
      caseIds: ['COMPLAINT-101'],
      ownership: {
        primaryDepartment: 'Water Supply',
        assignedDepartments: [],
        status: 'unassigned',
      },
    });

    const escalated = cluster.updateOwnership({
      ...cluster.ownership,
      status: 'escalated',
      assignedBy: 'system_escalation',
      reason: 'Department unable to resolve within SLA',
    });

    expect(escalated.ownership.status).toBe('escalated');
    expect(escalated.ownership.reason).toContain('unable to resolve');
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: DepartmentOwnership Model
// ---------------------------------------------------------------------------

describe('DepartmentOwnership Model', () => {
  it('creates a department ownership assignment', () => {
    const ownership = new DepartmentOwnership({
      department: 'Water Supply',
      caseId: 'COMPLAINT-101',
      assignedBy: 'reviewer-1',
      reason: 'Cross-department routing for water complaint',
    });

    expect(ownership.department).toBe('Water Supply');
    expect(ownership.caseId).toBe('COMPLAINT-101');
    expect(ownership.assignedBy).toBe('reviewer-1');
    expect(ownership.status).toBe('pending');
    expect(ownership.assignedAt).toBeInstanceOf(Date);
  });

  it('accepts the assignment', () => {
    const ownership = new DepartmentOwnership({
      department: 'Water Supply',
      caseId: 'COMPLAINT-101',
    });

    ownership.accept();

    expect(ownership.status).toBe('accepted');
    expect(ownership.resolvedAt).toBeInstanceOf(Date);
  });

  it('rejects the assignment', () => {
    const ownership = new DepartmentOwnership({
      department: 'Water Supply',
      caseId: 'COMPLAINT-101',
    });

    ownership.reject();

    expect(ownership.status).toBe('rejected');
    expect(ownership.resolvedAt).toBeInstanceOf(Date);
  });

  it('escalates the assignment', () => {
    const ownership = new DepartmentOwnership({
      department: 'Water Supply',
      caseId: 'COMPLAINT-101',
    });

    ownership.escalate();

    expect(ownership.status).toBe('escalated');
    expect(ownership.resolvedAt).toBeInstanceOf(Date);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Complaint Model
// ---------------------------------------------------------------------------

describe('Complaint Model', () => {
  it('creates a complaint with valid structure', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-MODEL-1',
      title: 'Water leakage',
      description: 'Pipe is leaking in the main pipeline',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    expect(complaint.caseId).toBe('COMPLAINT-MODEL-1');
    expect(complaint.title).toBe('Water leakage');
    expect(complaint.description).toBe('Pipe is leaking in the main pipeline');
    expect(complaint.category).toBe('Water Supply');
    expect(complaint.jurisdiction).toBe('Delhi Ward 5');
    expect(complaint.confirmedReferenceId).toBe('WS/2026/101');
    expect(complaint.isActive).toBe(true);
    expect(complaint.sourceProvenance.verificationStatus).toBe('pending');
    expect(Array.isArray(complaint.changeHistory)).toBe(true);
  });

  it('marks as verified with reviewer ID', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-VERIFY-1',
      title: 'Water leakage',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    const verified = complaint.markVerified('reviewer-1');

    expect(verified.sourceProvenance.verifiedBy).toBe('reviewer-1');
    expect(verified.sourceProvenance.verificationStatus).toBe('verified');
    expect(verified.sourceProvenance.lastVerifiedAt).toBeInstanceOf(Date);
    // changeHistory should have an entry
    expect(verified.changeHistory).toHaveLength(1);
    expect(verified.changeHistory[0].changedBy).toBe('system');
  });

  it('updates with change history', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-UPDATE-1',
      title: 'Original title',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    const updated = complaint.update({
      title: 'Updated title',
      changedBy: 'reviewer-1',
    });

    expect(updated.title).toBe('Updated title');
    expect(updated.changeHistory).toHaveLength(1);
    expect(updated.changeHistory[0].changedBy).toBe('reviewer-1');
    expect(updated.changeHistory[0].changes).toContain('title');
  });

  it('serializes to JSON and back', () => {
    const original = new Complaint({
      caseId: 'COMPLAINT-SERIALIZE-1',
      title: 'Test complaint',
      description: 'Test description',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/1',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    const json = original.toJSON();
    const restored = Complaint.fromJSON(json);

    expect(restored.caseId).toBe(original.caseId);
    expect(restored.title).toBe(original.title);
    expect(restored.description).toBe(original.description);
    expect(restored.category).toBe(original.category);
    expect(restored.jurisdiction).toBe(original.jurisdiction);
    expect(restored.confirmedReferenceId).toBe(original.confirmedReferenceId);
    expect(restored.isActive).toBe(true);
    expect(Array.isArray(restored.changeHistory)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Privacy Controls
// ---------------------------------------------------------------------------

describe('Privacy Controls', () => {
  it('never exposes Aadhaar numbers in public views', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-PRIVACY-1',
      title: 'Test complaint',
      description: 'Some description',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    // toJSON should not include any PII
    const json = complaint.toJSON();
    expect(json).not.toMatch(/^\d{4}\s?\d{4}\s?\d{4}$/m); // no Aadhaar pattern
  });

  it('data minimisation by default - only store necessary fields', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-MINIMISATION-1',
      title: 'Minimal complaint',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    // Only essential fields should be present
    const json = complaint.toJSON();
    expect(json).toHaveProperty('caseId');
    expect(json).toHaveProperty('title');
    expect(json).toHaveProperty('category');
    expect(json).toHaveProperty('jisdiction');
    // description is optional and may be empty string
    expect(json).toHaveProperty('sourceProvenance');
    expect(json).toHaveProperty('versionLastVerified');
    expect(Array.isArray(json.changeHistory)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Versioning and Change History
// ---------------------------------------------------------------------------

describe('Versioning and Change History', () => {
  it('preserves version dates on verification', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-VERSION-1',
      title: 'Test',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    const verified1 = complaint.markVerified('reviewer-1');
    const verified2 = verified1.markVerified('reviewer-2');

    // versionLastVerified should be updated each time
    expect(verified2.versionLastVerified.getTime()).toBeGreaterThanOrEqual(
      verified1.versionLastVerified.getTime()
    );
  });

  it('records change history entries', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-HISTORY-1',
      title: 'Original',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
    });

    // Initial state should have empty changeHistory
    expect(complaint.changeHistory).toHaveLength(0);

    // After update
    const updated = complaint.update({ title: 'Changed', changedBy: 'user-1' });
    expect(updated.changeHistory).toHaveLength(1);

    // After another update
    const updated2 = updated.update({ description: 'New description', changedBy: 'user-2' });
    expect(updated2.changeHistory).toHaveLength(2);
  });

  it('separates verified official facts from computed outputs and user-provided information', () => {
    const complaint = new Complaint({
      caseId: 'COMPLAINT-SEPARATION-1',
      title: 'Water issue',
      description: 'User described the problem',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/1',
      sourceProvenance: {
        type: 'citizen_submission',
        originalSource: 'user_input',
        capturedAt: '2026-11-20T09:30:00Z',
        verifiedBy: null,
        verificationStatus: 'pending',
      },
      versionLastVerified: new Date('2026-11-20T10:00:00Z'),
    });

    const json = complaint.toJSON();

    // Verified official facts should be distinguishable
    expect(json.confirmedReferenceId).toBe('WS/2026/1'); // official reference
    expect(json.sourceProvenance.verificationStatus).toBe('pending'); // not yet verified
    expect(json.sourceProvenance.originalSource).toBe('user_input'); // user provided
    expect(json.versionLastVerified).toBeDefined(); // version tracking

    // Computed outputs would be added separately (e.g., duplicate classification)
    // User-provided info is in description and title
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Integration - End-to-End Workflow
// ---------------------------------------------------------------------------

describe('End-to-End Workflow', () => {
  it('citizen submits complaint, system detects duplicates, cluster created, ownership assigned', () => {
    // Step 1: Citizen submits a new complaint
    const newComplaint = new Complaint({
      caseId: 'COMPLAINT-E2E-1',
      title: 'Water leakage in pipeline',
      description: 'Pipe leaking near the main road',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    });

    // Step 2: System checks for duplicates with existing cases
    const existingCases = [
      new Complaint({
        caseId: 'COMPLAINT-E2E-1-OLD',
        title: 'Water pipe burst',
        description: 'Burst pipe causing water logging',
        category: 'Water Supply',
        jurisdiction: 'Delhi Ward 5',
        confirmedReferenceId: 'WS/2026/101',
        submittedAt: '2026-11-22T10:00:00Z',
      }),
    ];

    const detectionResult = detectDuplicateAndRelatedCases(
      newComplaint,
      existingCases,
      { timeWindowDays: 30, minConfidence: 0.45 }
    );

    // Step 3: System presents suggestions with explainable confidence
    expect(detectionResult.suggestions.length).toBeGreaterThan(0);
    expect(detectionResult.suggestions[0].classification).toBe('LIKELY_DUPLICATE');
    expect(detectionResult.separateCaseIdsPreserved).toBe(true);

    // Step 4: Cluster can be created from suggestions
    const cluster = new DuplicateCluster({
      caseIds: [newComplaint.caseId, detectionResult.suggestions[0].candidateCaseId],
      primaryCaseId: newComplaint.caseId,
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confidenceScore: detectionResult.suggestions[0].confidence,
      confidenceReasons: detectionResult.suggestions[0].confidenceReasons,
    });

    expect(cluster.caseIds).toHaveLength(2);
    expect(cluster.primaryCaseId).toBe(newComplaint.caseId);

    // Step 5: Ownership can be assigned to a department
    const ownership = new DepartmentOwnership({
      department: 'Water Supply',
      caseId: cluster.clusterId,
      assignedBy: 'reviewer-1',
      reason: 'Cross-department routing for water complaint',
    });

    ownership.accept();

    expect(ownership.status).toBe('accepted');
    expect(ownership.resolvedAt).toBeInstanceOf(Date);

    // Step 6: Audit trail is preserved
    expect(cluster.reviewerDecisions).toBeDefined();
    expect(cluster.reviewerDecisions.length).toBeGreaterThan(0);
    expect(cluster.reviewerDecisions[0].type).toBeDefined();
  });

  it('handles stale data - complaint not verified for long time', () => {
    const staleComplaint = new Complaint({
      caseId: 'COMPLAINT-STALE-1',
      title: 'Old water complaint',
      description: 'Water issue from last year',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/111',
      submittedAt: '2025-01-15T10:00:00Z',
      sourceProvenance: {
        type: 'citizen_submission',
        originalSource: 'user_input',
        capturedAt: '2025-01-15T09:30:00Z',
        lastVerifiedAt: '2025-02-01T00:00:00Z',
        verificationStatus: 'pending',
      },
      versionLastVerified: new Date('2025-02-01T00:00:00Z'),
    });

    // Should not throw error, but should allow re-verification
    expect(() => {
      const verified = staleComplaint.markVerified('reviewer-1');
      // Should update the version and verification status
      expect(verified.sourceProvenance.verificationStatus).toBe('verified');
      expect(verified.sourceProvenance.verifiedBy).toBe('reviewer-1');
    }).not.toThrow();
  });
});
