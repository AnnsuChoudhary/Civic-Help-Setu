/**
 * src/features/nsoc26-3854-civic-complaint-duplicate-clustering/__fixtures__/complaint-fixtures.js
 * 
 * Synthetic fixtures for the Civic Complaint Duplicate Clustering and
 * Cross-Department Ownership Resolver feature.
 * 
 * These fixtures cover normal, boundary, failure, and stale-data scenarios
 * as required by the acceptance criteria.
 */

// ---------------------------------------------------------------------------
// NORMAL OPERATION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Fixture: Two complaints with same category, jurisdiction, and reference ID
 * expected: LIKELY_DUPLICATE classification
 */
export const NORMAL_DUPLICATE_FIXTURE = {
  id: 'normal-1',
  caseA: {
    caseId: 'COMPLAINT-2026-001',
    title: 'Water leakage in main pipeline',
    description: 'Persistent water leakage on Main Street near the bus stop',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/101',
    submittedAt: '2026-11-20T10:00:00Z',
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-11-20T09:30:00Z',
    },
  },
  caseB: {
    caseId: 'COMPLAINT-2026-002',
    title: 'Water pipe burst',
    description: 'Burst pipe causing water logging at the same location',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/101',
    submittedAt: '2026-11-22T10:00:00Z',
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-11-22T10:15:00Z',
    },
  },
  expectedClassification: 'LIKELY_DUPLICATE',
  expectedConfidenceRange: [0.7, 1.0],
};

// ---------------------------------------------------------------------------
// BOUNDARY FIXTURES
// ---------------------------------------------------------------------------

/**
 * Fixture: Same category but different jurisdiction - should NOT be duplicate
 */
export const BOUNDARY_DIFFERENT_JURISDICTION = {
  id: 'boundary-1',
  caseA: {
    caseId: 'COMPLAINT-2026-010',
    title: 'Streetlight not working',
    description: 'Streetlight damaged in recent storm',
    category: 'Streetlight',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'SL/2026/200',
    submittedAt: '2026-11-20T10:00:00Z',
  },
  caseB: {
    caseId: 'COMPLAINT-2026-011',
    title: 'Streetlight outage',
    description: 'Different area, same category',
    category: 'Streetlight',
    jurisdiction: 'Pune PCMC Zone D',
    confirmedReferenceId: 'SL/2026/300',
    submittedAt: '2026-11-21T10:00:00Z',
  },
  expectedClassification: 'RELATED_CASE', // low confidence due to different jurisdiction
  expectedMaxConfidence: 0.3, // below typical threshold
};

/**
 * Fixture: Same jurisdiction but different category - should NOT be duplicate
 */
export const BOUNDARY_DIFFERENT_CATEGORY = {
  id: 'boundary-2',
  caseA: {
    caseId: 'COMPLAINT-2026-020',
    title: 'Water leakage',
    description: 'Pipe leaking in the colony',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/400',
    submittedAt: '2026-11-20T10:00:00Z',
  },
  caseB: {
    caseId: 'COMPLAINT-2026-021',
    title: 'Pothole on road',
    description: 'Road damaged needs repair',
    category: 'Road',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'ROAD/2026/400',
    submittedAt: '2026-11-21T10:00:00Z',
  },
  expectedClassification: 'MARK_DISTINCT',
  expectedMaxConfidence: 0.3, // category mismatch reduces score significantly
};

/**
 * Fixture: Submitted far outside time window - should NOT be duplicate
 */
export const BOUNDARY_OUTSIDE_TIME_WINDOW = {
  id: 'boundary-3',
  caseA: {
    caseId: 'COMPLAINT-2026-030',
    title: 'Water pipe leak',
    description: 'Leak detected in household pipeline',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/500',
    submittedAt: '2026-06-01T10:00:00Z', // 5 months ago
  },
  caseB: {
    caseId: 'COMPLAINT-2026-031',
    title: 'New water leakage report',
    description: 'New leak reported recently',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/500',
    submittedAt: '2026-11-20T10:00:00Z', // recent
  },
  expectedClassification: 'MARK_DISTINCT',
  expectedMaxConfidence: 0.1, // way outside 30-day window
};

/**
 * Fixture: Exact same reference ID but different time - boundary case
 */
export const BOUNDARY_SAME_REF_DIFFERENT_TIME = {
  id: 'boundary-4',
  caseA: {
    caseId: 'COMPLAINT-2026-040',
    title: 'Ration card issue',
    description: 'Missing ration card details',
    category: 'Ration Card',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'RC/2026/777',
    submittedAt: '2026-11-20T10:00:00Z',
  },
  caseB: {
    caseId: 'COMPLAINT-2026-041',
    title: 'Ration card replacement',
    description: 'Applying for new ration card',
    category: 'Ration Card',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'RC/2026/777',
    submittedAt: '2026-12-01T10:00:00Z', // 11 days later, still within window
  },
  expectedClassification: 'LIKELY_DUPLICATE', // same ref, same category, within window
  expectedMinConfidence: 0.5, // reference ID gives strong signal
};

// ---------------------------------------------------------------------------
// FAILURE FIXTURES
// ---------------------------------------------------------------------------

/**
 * Fixture: PII in complaint payload should throw error
 */
export const FAILURE_PII_DETECTED = {
  id: 'failure-1',
  // Intentionally includes patterns that match PII regexes
  complaintWithPII: {
    caseId: 'COMPLAINT-2026-PI',
    title: 'Test complaint with Aadhaar 1234 5678 9012',
    description: 'Test description with PAN ABCDE1234F',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/999',
    submittedAt: '2026-11-20T10:00:00Z',
  },
  expectedError: 'Case payload must not contain Aadhaar, PAN, or personal phone numbers.',
};

/**
 * Fixture: Missing required fields should give validation error
 */
export const FAILURE_MISSING_REQUIRED = {
  id: 'failure-2',
  incompleteCase: {
    caseId: 'COMPLAINT-2026-MR',
    title: '', // empty title
    description: 'Test',
    category: '', // empty category
    jurisdiction: '', // empty jurisdiction
  },
  expectedBehavior: 'Validation should catch missing required fields',
};

/**
 * Fixture: Stale data - complaint last verified a long time ago
 */
export const FAILURE_STALE_DATA = {
  id: 'failure-3',
  staleCase: {
    caseId: 'COMPLAINT-2026-SD',
    title: 'Old water complaint',
    description: 'Water issue from last year',
    category: 'Water Supply',
    jurisdiction: 'Delhi Ward 5',
    confirmedReferenceId: 'WS/2026/111',
    submittedAt: '2025-01-15T10:00:00Z', // over a year ago
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2025-01-15T09:30:00Z',
      lastVerifiedAt: '2025-02-01T00:00:00Z', // very old verification
      verificationStatus: 'pending',
    },
    versionLastVerified: '2025-02-01T00:00:00Z',
  },
  expectedBehavior: 'Should flag stale data and allow re-verification',
};

// ---------------------------------------------------------------------------
// CONFLICTING SOURCES FIXTURES
// ---------------------------------------------------------------------------

/**
 * Fixture: Conflicting source information between two complaints
 */
export const CONFLICTING_SOURCES = {
  id: 'conflict-1',
  caseA: {
    caseId: 'COMPLAINT-2026-CONF-1',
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
  },
  caseB: {
    caseId: 'COMPLAINT-2026-CONF-2',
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
  },
  description: 'Same reference ID but conflicting verification status - should still detect as related but flag for reviewer review',
  expectedClassification: 'RELATED_CASE', // related but not likely duplicate due to dispute
};

// ---------------------------------------------------------------------------
// EVALUATION FIXTURES (same as service layer)
// ---------------------------------------------------------------------------

/**
 * Full set of synthetic evaluation fixtures covering all scenarios
 */
export const DUPLICATE_EVAL_FIXTURES = Object.freeze([
  // Normal duplicate detection
  {
    id: 'eval-normal-1',
    expectedDuplicate: true,
    caseA: {
      caseId: 'COMPLAINT-101',
      title: 'Water leakage in main pipeline',
      description: 'Persistent water leakage on Main Street',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/101',
      submittedAt: '2026-11-20T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-102',
      title: 'Water pipe burst',
      description: 'Burst pipe causing water logging',
      category: 'Water Supply',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'WS/2026/101',
      submittedAt: '2026-11-22T10:00:00Z',
    },
  },
  // Same category, different jurisdiction
  {
    id: 'eval-boundary-1',
    expectedDuplicate: false,
    caseA: {
      caseId: 'COMPLAINT-201',
      title: 'Streetlight not working',
      description: 'Streetlight damaged in storm',
      category: 'Streetlight',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'SL/2026/44',
      submittedAt: '2026-11-18T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-202',
      title: 'Streetlight outage',
      description: 'Different area',
      category: 'Streetlight',
      jurisdiction: 'Pune PCMC Zone D',
      confirmedReferenceId: 'SL/2026/55',
      submittedAt: '2026-11-19T10:00:00Z',
    },
  },
  // Same jurisdiction, different category
  {
    id: 'eval-boundary-2',
    expectedDuplicate: false,
    caseA: {
      caseId: 'COMPLAINT-301',
      title: 'Ration card issue',
      description: 'Missing ration card',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'RC/2026/901',
      submittedAt: '2026-11-20T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-302',
      title: 'Pension delay',
      description: 'Senior pension not received',
      category: 'Pension',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'PEN/2026/55',
      submittedAt: '2026-11-21T10:00:00Z',
    },
  },
  // Outside time window
  {
    id: 'eval-failure-1',
    expectedDuplicate: false,
    caseA: {
      caseId: 'COMPLAINT-401',
      title: 'Streetlight out',
      description: 'Streetlight not working',
      category: 'Streetlight',
      jurisdiction: 'Lucknow Ward 2',
      confirmedReferenceId: 'SL/2026/11',
      submittedAt: '2026-06-01T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-402',
      title: 'Streetlight out',
      description: 'Another streetlight issue',
      category: 'Streetlight',
      jurisdiction: 'Lucknow Ward 2',
      confirmedReferenceId: 'SL/2026/99',
      submittedAt: '2026-11-25T10:00:00Z',
    },
  },
  // Same ref, same category, within window
  {
    id: 'eval-normal-2',
    expectedDuplicate: true,
    caseA: {
      caseId: 'COMPLAINT-501',
      title: 'Ration card issue',
      description: 'Missing ration card details',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'RC/2026/222',
      submittedAt: '2026-11-20T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-502',
      title: 'Ration card replacement',
      description: 'Applying for new ration card',
      category: 'Ration Card',
      jurisdiction: 'Delhi Ward 5',
      confirmedReferenceId: 'RC/2026/222',
      submittedAt: '2026-11-25T10:00:00Z',
    },
  },
]);

// Export all fixtures
export {
  NORMAL_DUPLICATE_FIXTURE,
  BOUNDARY_DIFFERENT_JURISDICTION,
  BOUNDARY_DIFFERENT_CATEGORY,
  BOUNDARY_OUTSIDE_TIME_WINDOW,
  BOUNDARY_SAME_REF_DIFFERENT_TIME,
  FAILURE_PII_DETECTED,
  FAILURE_MISSING_REQUIRED,
  FAILURE_STALE_DATA,
  CONFLICTING_SOURCES,
  DUPLICATE_EVAL_FIXTURES,
};
