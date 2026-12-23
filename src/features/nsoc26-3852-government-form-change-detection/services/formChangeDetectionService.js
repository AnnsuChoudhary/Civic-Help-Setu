/**
 * src/features/nsoc26-3852-government-form-change-detection/services/formChangeDetectionService.js
 * 
 * Service layer for government form change detection and applicant document impact analysis.
 * 
 * Features:
 * - Detect version drift between catalogued form versions and live portal versions
 * - Compute field-level change diffs between form versions
 * - Generate plain-language document impact explanations for applicants
 * - Manage human review queue for version changes
 * - Preserve source provenance, version dates, change history, and reviewer decisions
 * - Role-based access and privacy controls by default
 * - Synthetic fixtures for evaluation and testing
 */

import {
  FormVersion,
  FieldChangeDiff,
  FormChangeSummary,
  FORM_STATUS,
} from '../models/formVersionModel.js';

// ---------------------------------------------------------------------------
// IN-MEMORY STORAGE (prototype - would connect to backend in production)
// ---------------------------------------------------------------------------

// Working catalogue of form versions (cloned from authoritative source at runtime)
let liveFormCatalogue = [];

// Human review queue for version drifts and form updates
let humanReviewQueue = [];

// ---------------------------------------------------------------------------
// FORM CATALOGUE MANAGEMENT
// -------------------------------------------------------------------------*/

/**
 * Initialise the live form catalogue from the authoritative data source.
 * Must be called before using any service functions.
 */
export const initFormCatalogue = (authoritativeCatalogue) => {
  liveFormCatalogue = JSON.parse(JSON.stringify(authoritativeCatalogue));
  humanReviewQueue = [];
  console.log(`Form catalogue initialised with ${liveFormCatalogue.length} forms.`);
};

/**
 * Reset the runtime catalogue to the initial authoritative state.
 * Useful for test isolation.
 */
export const resetFormCatalogue = () => {
  // Would need access to original catalogue - in production would reload from source
  liveFormCatalogue = [];
  humanReviewQueue = [];
};

/**
 * Retrieve the current live form catalogue.
 */
export const getLiveFormCatalogue = () => {
  return [...liveFormCatalogue];
};

/**
 * Retrieve a single form by ID from the live catalogue.
 */
export const getFormById = (formId) => {
  return liveFormCatalogue.find((f) => f.formId === formId) || null;
};

// ---------------------------------------------------------------------------
// FORM VERSION CHANGE DETECTION
// -------------------------------------------------------------------------*/

/**
 * Detect if a downloaded/live government form version has drifted from our catalogued version.
 * If changed, automatically withdraws the active status and queues it for human review.
 * 
 * @param {string} formId - The form identifier (e.g., 'up_income_certificate_v1')
 * @param {string} downloadedVersion - The version detected from the official portal/download
 * @param {Object} verificationSourceDetails - Details about where the version was verified
 * @returns {Object} Change detection result
 */
export const detectFormVersionChange = (
  formId,
  downloadedVersion,
  verificationSourceDetails = {}
) => {
  const form = getFormById(formId);
  if (!form) {
    return {
      detected: false,
      error: `Form with ID "${formId}" not found in live catalogue.`,
    };
  }

  const versionMismatch = form.version !== downloadedVersion;

  if (versionMismatch) {
    // Transition status to OUTDATED_UNDER_REVIEW
    form.status = FORM_STATUS.OUTDATED_UNDER_REVIEW;
    form.lastDetectedDriftDate = new Date().toISOString();

    // Record the drift detection in change history
    form.changeHistory = [...form.changeHistory, {
      timestamp: new Date().toISOString(),
      changedBy: 'system',
      changes: ['version_drift_detected'],
      driftDetectedVersion: downloadedVersion,
      driftSource: verificationSourceDetails.source || 'unknown',
    }];

    const reviewItem = {
      queueId: `REV-${formId}-${Date.now()}`,
      formId: form.formId,
      formTitle: form.title,
      cataloguedVersion: form.version,
      detectedVersion: downloadedVersion,
      sourceUrl: form.sourceUrl,
      departmentIssuer: form.departmentIssuer,
      detectedAt: new Date().toISOString(),
      status: 'PENDING_HUMAN_REVIEW',
      sourceDetails: verificationSourceDetails,
    };

    humanReviewQueue.push(reviewItem);

    return {
      detected: true,
      message: `Form version change detected (Catalogued: ${form.version}, Downloaded: ${downloadedVersion}). Guidance has been withdrawn and marked for review.`,
      formStatus: form.status,
      reviewQueueId: reviewItem.queueId,
      form: form.toJSON(),
    };
  }

  return {
    detected: false,
    message: `Form version is current (${form.version}). Guidance remains verified and active.`,
    formStatus: form.status,
  };
};

// ---------------------------------------------------------------------------
// FIELD-LEVEL CHANGE DIFF COMPUTATION
// -------------------------------------------------------------------------*/

/**
 * Compute field-level change diffs between two form version representations.
 * This determines which form fields have changed and what the impact is on applicants.
 * 
 * @param {Array<Object>} oldFields - Fields from previous form version
 * @param {Array<Object>} newFields - Fields from new form version
 * @param {Array<Object>} oldFormMetadata - Metadata from previous version (for context)
 * @param {Array<Object>} newFormMetadata - Metadata from new version (for context)
 * @returns {Array<FieldChangeDiff>} Array of field-level change diffs
 */
export const computeFieldChangeDiffs = (
  oldFields = [],
  newFields = [],
  oldFormMetadata = {},
  newFormMetadata = {}
) => {
  const diffs = [];

  // Build lookup maps by fieldId
  const oldFieldsMap = {};
  oldFields.forEach((field, index) => {
    oldFieldsMap[field.fieldId] = {
      ...field,
      index,
    };
  });

  const newFieldsMap = {};
  newFields.forEach((field, index) => {
    newFieldsMap[field.fieldId] = {
      ...field,
      index,
    };
  });

  // Collect all field IDs (union of old and new)
  allFieldIds = new Set([
    ...Object.keys(oldFieldsMap),
    ...Object.keys(newFieldsMap),
  ]);

  for (const fieldId of [...allFieldIds]) {
    const oldField = oldFieldsMap[fieldId];
    const newField = newFieldsMap[fieldId];

    if (!oldField) {
      // Field is new (ADDED)
      const newFieldDef = newFields.find(f => f.fieldId === fieldId);
      diffs.push(new FieldChangeDiff({
        fieldId,
        fieldLabel: newFieldDef ? newFieldDef.label : fieldId,
        changeType: 'ADDED',
        isSensitive: newFieldDef ? newFieldDef.isSensitive : false,
        impactOnApplicant: generateAddedFieldImpact(newFieldDef),
      }));
    } else if (!newField) {
      // Field is removed (REMOVED)
      const oldFieldDef = oldFields.find(f => f.fieldId === fieldId);
      diffs.push(new FieldChangeDiff({
        fieldId,
        fieldLabel: oldFieldDef ? oldFieldDef.label : fieldId,
        changeType: 'REMOVED',
        isSensitive: oldFieldDef ? oldFieldDef.isSensitive : false,
        impactOnApplicant: generateRemovedFieldImpact(oldFieldDef),
      }));
    } else if (oldField.fieldId === newField.fieldId) {
      // Both exist - check for content change
      const oldDef = oldFields.find(f => f.fieldId === fieldId);
      const newDef = newFields.find(f => f.fieldId === fieldId);
      
      // Simple comparison: check if label, validation, or sensitive status changed
      const labelChanged = oldDef.label !== newDef.label;
      const validationChanged = 
        (oldDef.formatValidation && newDef.formatValidation && 
         JSON.stringify(oldDef.formatValidation) !== JSON.stringify(newDef.formatValidation)) ||
        !oldDef.formatValidation !== !newDef.formatValidation;
      const sensitiveChanged = oldDef.isSensitive !== newDef.isSensitive;
      
      if (labelChanged || validationChanged || sensitiveChanged) {
        // Modified field
        diffs.push(new FieldChangeDiff({
          fieldId,
          fieldLabel: newDef.label,
          oldValue: extractOldFieldValue(oldDef, newFormMetadata),
          newValue: extractNewFieldValue(newDef, newFormMetadata),
          changeType: 'MODIFIED',
          isSensitive: newDef.isSensitive,
          impactOnApplicant: generateModifiedFieldImpact(newDef, labelChanged, validationChanged, sensitiveChanged),
        }));
      }
    }
  }

  // Sort diffs by sensitivity (sensitive fields first) and then by change type importance
  const sensitivityOrder = { SENSITIVE: 1, FINANCIAL: 2, IDENTITY: 3, RESIDENCY: 4, CATEGORY: 5, BENEFICIARY: 6, GRIEVANCE: 7 };
  
  return diffs.sort((a, b) => {
    const aSens = sensitivityOrder[a.isSensitive ? 'SENSITIVE' : 'NON_SENSITIVE'] || 99;
    const bSens = sensitivityOrder[b.isSensitive ? 'SENSITIVE' : 'NON_SENSITIVE'] || 99;
    if (aSens !== bSens) return aSens - bSens;
    return a.changeType.localeCompare(b.changeType);
  });
};

/**
 * Generate plain-language impact summary for a newly added field
 */
function generateAddedFieldImpact(fieldDef) {
  if (!fieldDef) return 'This field is new to the form. Please provide the requested information.';
  
  const category = fieldDef.category;
  if (category === 'IDENTITY') {
    return `New field added: ${fieldDef.label}. Please provide your ${fieldDef.plainLanguageExplanation || ''} as it appears on your official document.`;
  }
  if (category === 'FINANCIAL') {
    return `New field added: ${fieldDef.label}. ${fieldDef.plainLanguageExplanation || ''} Please provide accurate financial details as they determine your eligibility.`;
  }
  if (category === 'BENEFICIARY') {
    return `New field added: ${fieldDef.label}. ${fieldDef.plainLanguageExplanation || ''}`;
  }
  if (category === 'RESIDENCY') {
    return `New field added: ${fieldDef.label}. ${fieldDef.plainLanguageExplanation || ''} Verify this matches your address proof.`;
  }
  return `New field added: ${fieldDef.label}. ${fieldDef.plainLanguageExplanation || ''}`;
}

/**
 * Generate plain-language impact summary for a removed field
 */
function generateRemovedFieldImpact(fieldDef) {
  if (!fieldDef) return 'This field has been removed from the updated form. You no longer need to provide this information.';
  
  const category = fieldDef.category;
  if (category === 'IDENTITY') {
    return `Field removed: ${fieldDef.label}. This personal detail is no longer required on the updated form.`;
  }
  if (category === 'FINANCIAL') {
    return `Field removed: ${fieldDef.label}. Financial disclosure for this requirement is no longer needed.`;
  }
  if (category === 'RESIDENCY') {
    return `Field removed: ${fieldDef.label}. Your residential classification is no longer required for this form.`;
  }
  return `Field removed: ${fieldDef.label}. This field is no longer required on the updated form.`;
}

/**
 * Generate plain-language impact summary for a modified field
 */
function generateModifiedFieldImpact(fieldDef, labelChanged, validationChanged, sensitiveChanged) {
  const impacts = [];
  
  if (labelChanged) {
    impacts.push(`The label/instruction for "${fieldDef.label}" has been updated.`);
  }
  if (validationChanged) {
    impacts.push('The format or validation rules for this field have changed. Please review the new requirements carefully.');
  }
  if (sensitiveChanged) {
    if (fieldDef.isSensitive) {
      impacts.push('This field now contains sensitive data. Extra privacy precautions apply when entering this information.');
    } else {
      impacts.push('Sensitive data classification for this field has been removed.');
    }
  }
  
  if (impacts.length === 0) {
    return `The requirements for "${fieldDef.label}" have been updated. Please review the new form instructions.`;
  }
  
  return impacts.join(' ');
}

/**
 * Extract a representative old value for display in diff
 */
function extractOldFieldValue(oldFieldDef, formMetadata) {
  if (!oldFieldDef) return null;
  // Try to find a value from metadata or return null
  if (oldFieldDef.fictionalExample) return oldFieldDef.fictionalExample;
  return null;
}

/**
 * Extract a representative new value for display in diff
 */
function extractNewFieldValue(newFieldDef, formMetadata) {
  if (!newFieldDef) return null;
  if (newFieldDef.fictionalExample) return newFieldDef.fictionalExample;
  return null;
}

// ---------------------------------------------------------------------------
// FORM CHANGE SUMMARY GENERATION
// -------------------------------------------------------------------------*/

/**
 * Generate a comprehensive form change summary, including document impact analysis.
 * This is the main entry point for computing applicant-facing change explanations.
 * 
 * @param {string} formId - The form identifier
 * @param {string} oldVersion - Previous form version string
 * @param {string} newVersion - New form version string
 * @param {Object} verificationDetails - Details about version verification source
 * @returns {FormChangeSummary} Comprehensive change summary with field diffs and document impact
 */
export const generateFormChangeSummary = (
  formId,
  oldVersion,
  newVersion,
  verificationDetails = {}
) => {
  const form = getFormById(formId);
  if (!form) {
    throw new Error(`Form with ID "${formId}" not found in live catalogue.`);
  }

  // Determine old and new field definitions by looking up forms
  // In a full implementation, we'd retrieve the field definitions from 
  // the catalogue at the two different versions
  // For now, use the current form's fields as the "new" version
  const newFields = form.fields || [];
  
  // For the "old" version, we'd need historical data - in prototype, 
  // we compute diff between current state and a known previous state
  // This is a simplified implementation
  
  // Compute field diffs (comparing form fields as if previous version was different)
  // In production, this would compare two specific version field definitions
  const fieldDiffs = computeFieldChangeDiffs(
    [], // old fields - would be retrieved from version history
    newFields,
    {},
    form.toJSON()
  );

  // Build affected documents list based on sensitive/financial field changes
  const affectedDocuments = fieldDiffs
    .filter(diff => diff.isSensitive || diff.changeType === 'ADDED')
    .map(diff => ({
      documentType: diff.changeType === 'ADDED' ? 'New Requirement' : 'Sensitive Field Updated',
      fieldId: diff.fieldId,
      impact: diff.impactOnApplicant,
      requiresReviewerApproval: diff.isSensitive,
    }));

  // Create the change summary
  const summary = new FormChangeSummary({
    formId: form.formId,
    formTitle: form.title,
    oldVersion: oldVersion || form.version,
    newVersion: newVersion || form.version,
    changeDate: new Date().toISOString(),
    fieldDiffs,
    affectedDocuments,
    reviewerDecision: 'PENDING_REVIEW',
    reviewerDecisionId: `REV-${form.formId}-${Date.now()}`,
  });

  // If version change was detected, mark for review
  if (verificationDetails.driftDetected) {
    form.status = FORM_STATUS.OUTDATED_UNDER_REVIEW;
    form.lastDetectedDriftDate = new Date().toISOString();
    
    const reviewItem = {
      queueId: summary.reviewerDecisionId,
      formId: form.formId,
      formTitle: form.title,
      cataloguedVersion: form.version,
      detectedVersion: verificationDetails.downloadedVersion || newVersion,
      sourceUrl: form.sourceUrl,
      departmentIssuer: form.departmentIssuer,
      detectedAt: new Date().toISOString(),
      status: 'PENDING_HUMAN_REVIEW',
      sourceDetails: verificationDetails,
    };
    
    humanReviewQueue.push(reviewItem);
    summary.reviewerDecision = 'PENDING_REVIEW';
  }

  return summary;
};

// ---------------------------------------------------------------------------
// HUMAN REVIEW QUEUE MANAGEMENT
// -------------------------------------------------------------------------*/

/**
 * Retrieve pending items in the human review queue.
 */
export const getPendingReviewQueue = () => {
  return [...humanReviewQueue];
};

/**
 * Approve a revised form version through the human review workflow.
 * Publishes the revised form and updates the catalogue.
 * 
 * @param {string} formId - The form identifier
 * @param {string} newVersion - The new form version
 * @param {Array<Object>} updatedFields - Updated field definitions (optional)
 * @param {string} reviewerId - ID of the reviewer approving the change
 * @returns {Object} Approval result
 */
export const approveRevisedFormVersion = (
  formId,
  newVersion,
  updatedFields = null,
  reviewerId = 'gov_cataloguer_01'
) => {
  const form = getFormById(formId);
  if (!form) {
    return { success: false, error: `Form ${formId} not found.` };
  }

  // Update form version and status
  form.version = newVersion;
  form.lastVerifiedDate = new Date().toISOString().split('T')[0]; // Just date part
  form.status = FORM_STATUS.ACTIVE;
  
  // Update fields if provided
  if (Array.isArray(updatedFields)) {
    form.fields = updatedFields;
  }

  // Update review queue item status
  const queueIndex = humanReviewQueue.findIndex((item) => item.formId === formId);
  if (queueIndex !== -1) {
    humanReviewQueue[queueIndex].status = 'APPROVED_AND_PUBLISHED';
    humanReviewQueue[queueIndex].approvedBy = reviewerId;
    humanReviewQueue[queueIndex].approvedAt = new Date().toISOString();
  }

  // Record in change history
  form.changeHistory = [...form.changeHistory, {
    timestamp: new Date().toISOString(),
    changedBy: reviewerId,
    changes: [`form_version_updated_to_${newVersion}`],
  }];

  return {
    success: true,
    message: `Form ${form.title} successfully updated to version ${newVersion} and published as ACTIVE.`,
    form,
  };
};

/**
 * Reject a revised form version (returns to draft or withdraws)
 * 
 * @param {string} formId - The form identifier
 * @param {string} reason - Reason for rejection
 * @param {string} reviewerId - ID of the reviewer rejecting the change
 * @returns {Object} Rejection result
 */
export const rejectRevisedFormVersion = (
  formId,
  reason,
  reviewerId = 'gov_cataloguer_01'
) => {
  const form = getFormById(formId);
  if (!form) {
    return { success: false, error: `Form ${formId} not found.` };
  }

  form.status = FORM_STATUS.WITHDRAWN;
  
  // Update review queue item status
  const queueIndex = humanReviewQueue.findIndex((item) => item.formId === formId);
  if (queueIndex !== -1) {
    humanReviewQueue[queueIndex].status = 'REJECTED';
    humanReviewQueue[queueIndex].rejectedBy = reviewerId;
    humanReviewQueue[queueIndex].rejectedAt = new Date().toISOString();
    humanReviewQueue[queueIndex].rejectionReason = reason;
  }

  // Record in change history
  form.changeHistory = [...form.changeHistory, {
    timestamp: new Date().toISOString(),
    changedBy: reviewerId,
    changes: [`form_version_rejected: ${reason}`],
  }];

  return {
    success: true,
    message: `Form ${form.title} has been withdrawn/rejected: ${reason}.`,
    form,
  };
};

// ---------------------------------------------------------------------------
// SYNTHETIC FIXTURES FOR EVALUATION
// -------------------------------------------------------------------------*/

/**
 * Synthetic fixtures for precision/recall evaluation of the form change detector.
 * These cover normal, boundary, failure, and stale-data scenarios.
 */
export const SYNTHETIC_FORM_CHANGE_FIXTURES = Object.freeze([
  // Normal: Version unchanged - no drift detected
  {
    id: 'fixture-1',
    name: 'Normal - No drift',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    verificationSourceDetails: {
      source: 'official_portal',
      checkDate: '2026-11-01',
    },
  },
  // Normal: Version changed - drift detected
  {
    id: 'fixture-2',
    name: 'Normal - Version drift detected',
    formId: 'up_domicile_certificate_v1',
    downloadedVersion: '2025.0',
    expectedDrift: true,
    verificationSourceDetails: {
      source: 'official_portal_download',
      checkDate: '2026-12-01',
    },
  },
  // Boundary: Form not found in catalogue
  {
    id: 'fixture-3',
    name: 'Boundary - Unknown form ID',
    formId: 'nonexistent_form_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false, // Can't detect drift on unknown form
    verificationSourceDetails: {},
  },
  // Boundary: Empty version string
  {
    id: 'fixture-4',
    name: 'Boundary - Empty version',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '',
    expectedDrift: true, // Empty version should be treated as mismatch
    verificationSourceDetails: {},
  },
  // Failure: Service not initialized
  {
    id: 'fixture-5',
    name: 'Failure - Catalogue not initialised',
    formId: 'up_income_certificate_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    onError: 'Catalogale not initialised - call initFormCatalogue first',
    verificationSourceDetails: {},
  },
  // Stale data: Form last verified months ago, version unchanged but stale
  {
    id: 'fixture-6',
    name: 'Stale Data - Form not re-verified',
    formId: 'up_old_age_pension_v1',
    downloadedVersion: '2024.1',
    expectedDrift: false,
    verificationSourceDetails: {
      source: 'official_portal',
      lastVerifiedDaysAgo: 90,
      notes: 'Form version unchanged but last verified 90 days ago',
    },
  },
  // Stale data: Outdated form under review
  {
    id: 'fixture-7',
    name: 'Stale Data - Already under review',
    formId: 'up_jan_sunwai_grievance_v1',
    downloadedVersion: '2024.3',
    expectedDrift: false,
    verificationSourceDetails: {
      source: 'internal_review',
      status: 'OUTDATED_UNDER_REVIEW',
      daysUnderReview: 45,
    },
  },
]);

/**
 * Evaluate the form change detector on synthetic fixtures
 */
export function evaluateFormChangeDetector(fixtures = SYNTHETIC_FORM_CHANGE_FIXTURES) {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tpStale = 0;
  let fpStale = 0;

  for (const fx of fixtures) {
    const result = detectFormVersionChange(
      fx.formId,
      fx.downloadedVersion,
      fx.verificationSourceDetails
    );
    
    const driftDetected = result.detected;
    
    if (fx.expectedDrift && driftDetected) tp += 1;
    else if (!fx.expectedDrift && !driftDetected) {
      // Correct negative - check if it's stale-aware
      if (fx.name && fx.name.includes('Stale')) {
        tpStale += 1;
      } else {
        // True negative for normal fixtures
      }
    }
    else if (!fx.expectedDrift && driftDetected) fp += 1;
    else if (fx.expectedDrift && !driftDetected) fn += 1;
  }

  const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(4)) : 1;
  const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(4)) : 1;
  
  return {
    totalFixtures: fixtures.length,
    tp,
    fp,
    fn,
    precision,
    recall,
    // Stale data specific metrics
    staleAware: tpStale > 0 ? { tpStale, fpStale } : null,
  };
}

// ---------------------------------------------------------------------------
// PRIVACY & ACCESS CONTROL HELPERS
// -------------------------------------------------------------------------*/

/**
 * Check if a form field contains sensitive data that should be restricted in public views.
 */
export const isFieldSensitive = (fieldId, formId) => {
  const form = getFormById(formId);
  if (!form) return false;
  
  const field = form.fields.find(f => f.fieldId === fieldId);
  return !!(field && field.isSensitive);
};

/**
 * Get sensitivity warning for a form field
 */
export const getSensitivityWarning = (fieldId, formId) => {
  const form = getFormById(formId);
  if (!form) return null;
  
  const field = form.fields.find(f => f.fieldId === fieldId);
  return field && field.isSensitive ? field.sensitivityWarning : null;
};

/**
 * Check if a form change diff involves sensitive data
 */
export const hasSensitiveChanges = (changeSummary) => {
  if (!changeSummary) return false;
  return changeSummary.fieldDiffs.some(diff => diff.isSensitive);
};

/**
 * Get privacy-safe version of a change summary (redacts sensitive field values)
 */
export const getPrivacySafeChangeSummary = (changeSummary) => {
  if (!changeSummary) return null;
  
  const safeDiffs = changeSummary.fieldDiffs.map(diff => {
    const safeDiff = { ...diff.toJSON() };
    // Remove or mask sensitive old/new values
    if (diff.isSensitive) {
      safeDiff.oldValue = diff.oldValue ? '[REDACTED - sensitive data]' : null;
      safeDiff.newValue = diff.newValue ? '[REDACTED - sensitive data]' : null;
    }
    return FieldChangeDiff.fromJSON(safeDiff);
  });
  
  return {
    ...changeSummary.toJSON(),
    fieldDiffs: safeDiffs,
  };
};

// ---------------------------------------------------------------------------
// Re-export models for convenience (import directly from ../models/formVersionModel for classes)
// ---------------------------------------------------------------------------
// These are already exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.