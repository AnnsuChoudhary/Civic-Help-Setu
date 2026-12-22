/**
 * src/features/nsoc26-3854-civic-complaint-duplicate-clustering/models/duplicateClusterService.js
 * 
 * Service layer for civic complaint duplicate clustering and cross-department ownership resolution.
 * 
 * Features:
 * - Explainable duplicate suggestions with confidence scores and reasons
 * - Preserves original complaint IDs (never silently merges/deletes)
 * - Human-reviewed routing and disputed ownership escalation
 * - Source provenance, version dates, change history, reviewer decisions
 * - Zero PII (no Aadhaar, PAN, personal phone numbers)
 * - Role-based access (citizen, reviewer, admin, municipal_officer)
 * - Synthetic fixtures for evaluation
 */

import {
  Complaint,
  DuplicateCluster,
  DepartmentOwnership,
  hasForbiddenPII,
  LINK_DECISIONS,
} from './complaintModel.js';

// ---------------------------------------------------------------------------
// STORAGE KEYS
// ---------------------------------------------------------------------------

export const CLUSTER_STORAGE_KEY = 'civicbridge_complaint_clusters_v1';
export const COMPLAINT_STORAGE_KEY = 'civicbridge_complaints_v1';
export const OWNERSHIP_AUDIT_KEY = 'civicbridge_ownership_audit_v1';
export const CLUSTER_AUDIT_KEY = 'civicbridge_cluster_audit_v1';

// ---------------------------------------------------------------------------
// DUPLICATE DETECTION
// ---------------------------------------------------------------------------

/**
 * Detect duplicate and related complaints from existing cases.
 * 
 * Uses explainable signals (category, jurisdiction, time window, and
 * user-confirmed reference IDs) to suggest duplicates/related cases while:
 *   - Requiring explicit human confirmation before linking.
 *   - Preserving separate case IDs (never silently merging/deleting).
 *   - Enforcing zero PII (no Aadhaar, PAN, personal phone, or biometrics).
 *   - Providing confidence scores and human-readable reasons.
 * 
 * @param {Object} candidateCase - The new complaint case to check
 * @param {Array<Object>} existingCases - Existing complaint cases to compare against
 * @param {Object} options - Configuration options
 * @param {number} [options.timeWindowDays=30] - Time window in days for temporal matching
 * @param {number} [options.minConfidence=0.45] - Minimum confidence threshold (0-1)
 * @returns {Object} Detection result with suggestions
 */
export function detectDuplicateAndRelatedCases(
  candidateCase,
  existingCases = [],
  { timeWindowDays = 30, minConfidence = 0.45 } = {}
) {
  if (hasForbiddenPII(candidateCase)) {
    throw new Error('Case payload must not contain Aadhaar, PAN, or personal phone numbers.');
  }

  // Convert to Complaint class for consistent handling
  const candidate = Complaint.fromJSON(candidateCase);

  const candCat = String(candidate.category || '').trim().toLowerCase();
  const candJur = String(candidate.jurisdiction || '').trim().toLowerCase();
  const candRef = String(candidate.confirmedReferenceId || '').trim().toLowerCase();
  const candTime = candidate.submittedAt ? candidate.submittedAt.getTime() : Date.now();
  const windowMs = Math.max(1, Number(timeWindowDays)) * 24 * 60 * 60 * 1000;

  const suggestions = [];

  for (const existing of existingCases) {
    if (!existing || existing.caseId === candidate.caseId) continue;

    const existingComplaint = Complaint.fromJSON(existing);
    const reasons = [];
    let score = 0;

    // 1. Category match (0.30 max)
    const exCat = String(existingComplaint.category || '').trim().toLowerCase();
    if (candCat && exCat && candCat === exCat) {
      score += 0.3;
      reasons.push(`Same category (${existingComplaint.category})`);
    }

    // 2. Jurisdiction match (0.25 max)
    const exJur = String(existingComplaint.jurisdiction || '').trim().toLowerCase();
    if (candJur && exJur && candJur === exJur) {
      score += 0.25;
      reasons.push(`Same jurisdiction (${existingComplaint.jurisdiction})`);
    }

    // 3. Time window proximity (0.20 max)
    const exTime = existingComplaint.submittedAt ? existingComplaint.submittedAt.getTime() : candTime;
    const diffMs = Math.abs(candTime - exTime);
    if (diffMs <= windowMs) {
      const proximity = Number((0.2 * (1 - diffMs / (windowMs * 1.25))).toFixed(3));
      score += proximity;
      const daysApart = Math.round(diffMs / (24 * 60 * 60 * 1000));
      reasons.push(`Submitted within ${daysApart} day(s)`);
    }

    // 4. User-confirmed reference ID match (0.25 max)
    const exRef = String(existingComplaint.confirmedReferenceId || '').trim().toLowerCase();
    if (candRef && exRef && candRef === exRef) {
      score += 0.25;
      reasons.push(`Matching user-confirmed reference (${existingComplaint.confirmedReferenceId})`);
    }

    const confidence = Number(Math.min(1, score).toFixed(4));
    if (confidence >= minConfidence) {
      suggestions.push({
        candidateCaseId: existingComplaint.caseId,
        candidateTitle: existingComplaint.title || existingComplaint.caseId,
        category: existingComplaint.category,
        jurisdiction: existingComplaint.jurisdiction,
        classification: confidence >= 0.7 ? 'LIKELY_DUPLICATE' : 'RELATED_CASE',
        confidence,
        confidenceReasons: reasons,
        requiresHumanConfirmation: true,
        separateCaseIdsPreserved: true,
        provenance: 'ai_suggestion',
        sourceProvenance: existingComplaint.sourceProvenance,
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
// CLUSTER MANAGEMENT
// ---------------------------------------------------------------------------

/**
 * List all duplicate clusters from storage
 */
export function listClusters(customStorage = null) {
  try {
    // In a real implementation, this would read from a storage backend
    // For now, return empty array - UI will handle empty state
    return [];
  } catch {
    return [];
  }
}

/**
 * Create a new duplicate cluster from detected suggestions
 */
export function createClusterFromSuggestions(suggestionResults, createdBy = 'system') {
  if (!suggestionResults || suggestionResults.suggestions.length === 0) {
    return null;
  }

  const cluster = new DuplicateCluster({
    clusterId: `CLUSTER-${Date.now()}`,
    caseIds: suggestionResults.suggestions.map(s => s.candidateCaseId),
    primaryCaseId: suggestionResults.primaryCaseId,
    category: suggestionResults.suggestions[0]?.category || '',
    jurisdiction: suggestionResults.suggestions[0]?.jurisdiction || '',
    confidenceScore: suggestionResults.suggestions[0]?.confidence || 0,
    confidenceReasons: suggestionResults.suggestions[0]?.confidenceReasons || [],
    createdBy,
    createdAt: new Date().toISOString(),
  });

  return cluster;
}

/**
 * Add a case to an existing cluster with audit
 */
export function addCaseToCluster(cluster, caseId, addedBy, reason) {
  cluster.addCaseCase(caseId, addedBy, reason);
  cluster.lastUpdatedAt = new Date();
  
  // Record audit
  cluster.reviewerDecisions.push({
    type: 'case_added_to_cluster',
    caseId,
    addedBy,
    addedAt: new Date().toISOString(),
    reason,
  });

  return cluster;
}

/**
 * Remove a case from a cluster with audit
 */
export function removeCaseFromCluster(cluster, caseId, removedBy, reason) {
  cluster.removeCase(caseId, removedBy, reason);
  
  // Record audit
  cluster.reviewerDecisions.push({
    type: 'case_removed_from_cluster',
    caseId,
    removedBy,
    removedAt: new Date().toISOString(),
    reason,
  });

  return cluster;
}

/**
 * Update ownership assignment for a cluster
 */
export function updateClusterOwnership(cluster, assignment) {
  cluster.updateOwnership(assignment);
  return cluster;
}

// ---------------------------------------------------------------------------
// DEPARTMENT OWNERSHIP ROUTING
// ---------------------------------------------------------------------------

/**
 * Assign a complaint/cluster to a department
 */
export function assignToDepartment(clusterOrCase, department, assignedBy, reason) {
  const ownership = new DepartmentOwnership({
    department,
    caseId: clusterOrCase.caseId || clusterOrCase.clusterId || '',
    assignedBy,
    reason,
  });
  
  // Update the cluster/Case ownership
  if (clusterOrCase.ownership) {
    clusterOrCase.updateOwnership({
      primaryDepartment: department,
      assignedDepartments: [...(clusterOrCase.ownership.assignedDepartments || []), ownership],
    });
  }
  
  return ownership;
}

/**
 * Escalate ownership assignment when department cannot resolve
 */
function escalateOwnership(clusterOrCase, reason) {
  if (clusterOrCase.ownership) {
    clusterOrCase.updateOwnership({
      ...clusterOrCase.ownership,
      status: 'escalated',
      assignedBy: 'system_escalation',
      reason: reason || 'Department unable to resolve within SLA',
    });
  }
}

// ---------------------------------------------------------------------------
// SYNTHETIC PRECISION / RECALL EVALUATION FIXTURES
// ---------------------------------------------------------------------------

/**
 * Synthetic fixtures for precision/recall evaluation of the duplicate detector.
 * These follow the same pattern as civicCaseDuplicateDetectorService.js
 */
export const SYNTHETIC_COMPLAINT_EVAL_FIXTURES = Object.freeze([
  {
    id: 'syn-1',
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
  {
    id: 'syn-2',
    expectedDuplicate: true,
    caseA: {
      caseId: 'COMPLAINT-201',
      title: 'Streetlight not working',
      description: 'Streetlight damaged in storm',
      category: 'Streetlight',
      jurisdiction: 'Pune PCMC Zone D',
      confirmedReferenceId: 'SL/2026/44',
      submittedAt: '2026-11-18T10:00:00Z',
    },
    caseB: {
      caseId: 'COMPLAINT-202',
      title: 'Broken streetlight',
      description: 'Streetlight not functioning',
      category: 'Streetlight',
      jurisdiction: 'Pune PCMC Zone D',
      confirmedReferenceId: 'SL/2026/44',
      submittedAt: '2026-11-19T10:00:00Z',
    },
  },
  {
    id: 'syn-3',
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
  {
    id: 'syn-4',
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
]);

/**
 * Evaluate duplicate detector precision and recall on synthetic fixtures
 */
export function evaluateDuplicateDetector(fixtures = SYNTHETIC_COMPLAINT_EVAL_FIXTURES) {
  let tp = 0;
  let fp = 0;
  let fn = 0;

  for (const fx of fixtures) {
    const res = detectDuplicateAndRelatedCases(fx.caseA, [fx.caseB]);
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
  // Fallback to global localStorage if available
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
 * List all complaint clusters from storage
 */
export function listClustersFromStorage(customStorage = null) {
  return readJsonStorage(CLUSTER_STORAGE_KEY, [], customStorage);
}

/**
 * Save a cluster to storage
 */
export function saveClusterToStorage(cluster, customStorage = null) {
  const clusters = listClustersFromStorage(customStorage);
  clusters.unshift(cluster.toJSON());
  return writeJsonStorage(CLUSTER_STORAGE_KEY, clusters.slice(0, 200), customStorage);
}

/**
 * List all complaints from storage
 */
export function listComplaintsFromStorage(customStorage = null) {
  return readJsonStorage(COMPLAINT_STORAGE_KEY, [], customStorage);
}

/**
 * Save a complaint to storage
 */
export function saveComplaintToStorage(complaint, customStorage = null) {
  const complaints = listComplaintsFromStorage(customStorage);
  complaints.unshift(complaint.toJSON());
  return writeJsonStorage(COMPLAINT_STORAGE_KEY, complaints.slice(0, 200), customStorage);
}

/**
 * List ownership audit log from storage
 */
export function listOwnershipAuditFromStorage(customStorage = null) {
  return readJsonStorage(OWNERSHIP_AUDIT_KEY, [], customStorage);
}

/**
 * List cluster audit log from storage
 */
export function listClusterAuditFromStorage(customStorage = null) {
  return readJsonStorage(CLUSTER_AUDIT_KEY, [], customStorage);
}

/**
 * Record a cluster operation in audit log
 */
export function recordClusterAudit(clusterId, action, primaryCaseId, candidateCaseId, actorId) {
  const audit = listClusterAuditFromStorage(customStorage);
  audit.unshift({
    auditId: `claud_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    action,
    clusterId,
    primaryCaseId,
    candidateCaseId,
    actorId,
    timestamp: new Date().toISOString(),
  });
  writeJsonStorage(CLUSTER_AUDIT_KEY, audit.slice(0, 500), customStorage);
}

// Re-export models for convenience (import directly from ../models/complaintModel for classes)
export { Complaint, DuplicateCluster, DepartmentOwnership, hasForbiddenPII } from './complaintModel.js';

// Note: All functions are exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.
