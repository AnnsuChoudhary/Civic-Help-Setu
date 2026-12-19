/**
 * Community Disaster Volunteer Credential and Training Verification Directory Service
 * Issue #3815 | Level 3 Feature
 *
 * Models jurisdiction-aware volunteer training credentials, issuer verification,
 * renewal details and community preparedness checklist.
 *
 * Authority, geography, service category and effective period are explicit.
 * Official source URLs and retain publication/effective/verification dates.
 * Distinguish official records from community-submitted observations.
 * Support private user-entered case milestones and downloadable chronology.
 * Add a human review queue for corrections, conflicts and outdated entries.
 * Include multilingual content, keyboard navigation, screen-reader labels
 * and low-bandwidth mode.
 * Avoid collecting credentials or unnecessary sensitive personal data.
 *
 * Never infer eligibility, deadlines, amounts or legal outcomes without a
 * current authoritative source.
 * Clearly show unknown, unavailable and conflicting information.
 * All user reports remain private until explicitly shared and moderated.
 */

// Service categories for volunteer training and credential programmes
export const VOLUNTEER_SERVICE_CATEGORIES = Object.freeze([
  'Search and Rescue',
  'Emergency Shelter Management',
  'First Aid and Medical',
  'Disaster Preparedness Education',
  'Damage Assessment',
  'Logistics and Supply Chain',
  'Community Early Warning',
  'Psychosocial Support',
  'Recovery and Reconstruction',
  'Volunteer Coordination',
]);

// Status labels for credential entries
export const CREDENTIAL_ENTRY_STATUS = Object.freeze({
  ACTIVE: 'active',
  STALE: 'stale',
  EXPIRED: 'expired',
  CONFLICTING: 'conflicting',
  UNKNOWN: 'unknown',
  UNAVAILABLE: 'unavailable',
  AWAITING_VERIFICATION: 'awaiting_verification',
});

// Confidence level for observations
export const CONFIDENCE_LEVEL = Object.freeze({
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  UNVERIFIED: 'unverified',
});

// ============================================================
// Module Metadata
// ============================================================

/**
 * Module metadata for source verification and provenance.
 * Unique to this service - not re-exported from data module.
 */
export const SERVICE_MODULE_METADATA = Object.freeze({
  issueNumber: 3815,
  title: 'Community Disaster Volunteer Credential and Training Verification Directory',
  domain: 'volunteer-credential-directory',
  officialSource: 'https://www.india.gov.in/',
  lastVerified: '2026-12-19',
  status: 'active',
  collectsSensitivePII: false,
});

// Sensitive field patterns for redaction (privacy-by-design).
// Never collects or stores Aadhaar numbers, OTPs, passwords, bank account numbers,
// or raw personal identity documents.
// These are service-specific and do not conflict with data module exports.
export const SERVICE_SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'credentialNumber', regex: /\b\d{6,12}\b/g, replacement: '[REDACTED-NUMBER]' },
]);

// ============================================================
// Workflow Stages
// ============================================================

/**
 * Workflow stages for the volunteer credential verification process.
 */
export const SERVICE_WORKFLOW_STAGES = Object.freeze([
  { id: 'intake', label: 'Intake & Credential Identification', order: 1, requiresAuth: false },
  { id: 'verification', label: 'Source Verification', order: 2, requiresAuth: false },
  { id: 'assessment', label: 'Training Assessment', order: 3, requiresAuth: false },
  { id: 'issuance', label: 'Credential Issuance', order: 4, requiresAuth: false },
  { id: 'observation', label: 'Community Observation', order: 5, requiresAuth: false },
  { id: 'review', label: 'Human Review Queue', order: 6, requiresAuth: true },
  { id: 'resolve', label: 'Conflict Resolution', order: 7, requiresAuth: true },
  { id: 'close', label: 'Close & Publish', order: 8, requiresAuth: true },
]);

/**
 * Default checklist items for a volunteer credential verification.
 */
export const SERVICE_DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-jurisdiction',
    label: 'Confirm jurisdiction and geography match official records',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-source',
    label: 'Verify official source URL and last-verified date',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-category',
    label: 'Confirm service category matches training programme',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-effective',
    label: 'Check effective period (publication/effective/verification dates)',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-freshness',
    label: 'Assess record freshness (not stale >180 days)',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-conflicts',
    label: 'Check for conflicting information or records',
    mandatory: false,
    verified: false,
  },
]);

// ============================================================
// Low-Bandwidth Compaction
// ============================================================

/**
 * Low-bandwidth compaction mode - reduces data loaded for slow connections.
 * @param {Object} record - A volunteer credential record
 * @returns {Object} Compact record with only essential fields
 */
export function SERVICE_compactForLowBandwidth(record) {
  if (!record) return null;

  return {
    id: record.id,
    name: record.name,
    jurisdiction: record.jurisdiction,
    serviceCategory: record.serviceCategory,
    status: record.status,
    confidence: record.confidence,
    effectivePeriod: record.effectivePeriod
      ? {
          publishedAt: record.effectivePeriod.publishedAt,
          verifiedAt: record.effectivePeriod.verifiedAt,
        }
      : null,
    sourceUrl: record.source?.url || null,
    lastAudited: record.lastAudited,
  };
}

// ============================================================
// Utility Functions
// ============================================================

/**
 * Get records filtered by jurisdiction and status.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @param {string} status - Optional status filter
 * @returns {Array} Matching records
 */
/**
 * Get volunteer credentials by jurisdiction and optional status filter.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @param {string} status - Optional status filter
 * @returns {Array} Matching records
 */
export function getRecordsByJurisdiction(jurisdiction, status) {
  let records = VOLUNTEER_CREDENTIALS.filter(
    (record) => record.jurisdiction === jurisdiction
  );

  if (status) {
    records = records.filter((record) => record.status === status);
  }

  return records;
}

/**
 * Get records filtered by jurisdiction and status.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @param {string} status - Optional status filter
 * @returns {Array} Matching records
 */
function getFilteredRecords(jurisdiction, status) {
  let records = getRecordsByJurisdiction(jurisdiction, status);

  return records;
}

/**
 * Get active credentials for a jurisdiction.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @returns {Array} Active credentials
 */
export function SERVICE_getActiveCredentials(jurisdiction) {
  return getFilteredRecords(jurisdiction, CREDENTIAL_ENTRY_STATUS.ACTIVE);
}

/**
 * Get stale credentials for a jurisdiction.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @returns {Array} Stale credentials
 */
export function SERVICE_getStaleCredentials(jurisdiction) {
  return getFilteredRecords(jurisdiction, CREDENTIAL_ENTRY_STATUS.STALE);
}

/**
 * Get expired credentials for a jurisdiction.
 * @param {string} jurisdiction - The jurisdiction to filter by
 * @returns {Array} Expired credentials
 */
export function SERVICE_getExpiredCredentials(jurisdiction) {
  return getFilteredRecords(jurisdiction, CREDENTIAL_ENTRY_STATUS.EXPIRED);
}

/**
 * Get credentials by service category and jurisdiction.
 * @param {string} category - The service category
 * @param {string} jurisdiction - The jurisdiction
 * @returns {Array} Matching credentials
 */
export function SERVICE_getCredentialsByCategoryAndJurisdiction(category, jurisdiction) {
  return VOLUNTEER_CREDENTIALS.filter(
    (record) =>
      record.serviceCategory === category && record.jurisdiction === jurisdiction
  );
}

/**
 * Get all service categories.
 * @returns {Array} Service categories
 */
export function SERVICE_getAllServiceCategories() {
  return VOLUNTEER_SERVICE_CATEGORIES;
}

/**
 * Get all status labels.
 * @returns {Object} Status labels
 */
export function SERVICE_getAllStatusLabels() {
  return CREDENTIAL_ENTRY_STATUS;
}

/**
 * Get all confidence levels.
 * @returns {Object} Confidence levels
 */
export function SERVICE_getAllConfidenceLevels() {
  return CONFIDENCE_LEVEL;
}

// ============================================================
// Glossary
// ============================================================

/**
 * Get glossary definitions.
 * @returns {Object} Glossary definitions
 */
export function SERVICE_getGlossary() {
  return {
    credential: 'Official document verifying volunteer training and competence',
    issuer: 'The authorised organisation issuing the credential',
    jurisdiction: 'The geographical area the credential applies to',
    effectivePeriod: 'The time window during which the credential is valid',
    publicationDate: 'The date the official source document was published',
    effectiveFrom: 'The date from which the credential becomes valid',
    verifiedAt: 'The date the credential was last verified against the source',
    renewal: 'The process of re-verifying and extending credential validity',
    serviceCategory: 'The type of disaster volunteer training programme',
    authorityType: 'Whether the issuer is government, non-profit, or community',
    stale: 'A credential whose verification date is older than 180 days',
    conflicting: 'Information from multiple sources that contradict each other',
    unknown: 'Information that could not be verified or is unavailable',
    unavailable: 'Official source data is not currently accessible',
    awaitingVerification: 'A credential or source awaiting official verification',
    communityObservation: 'A user-submitted observation, not an official record',
    userMilestone: 'A private user-entered date or event in their volunteer journey',
    downloadableChronology: "A private record of a user's volunteer credential history",
  };
}

// ============================================================
// Freshness Computation
// ============================================================

/**
 * Compute freshness for a credential record.
 * @param {Object} record - The credential record
 * @returns {Object} Freshness status and note
 */
export function SERVICE_computeFreshness(record) {
  if (!record.effectivePeriod || !record.effectivePeriod.verifiedAt) {
    return {
      status: 'unavailable',
      note: 'Verification date not available',
    };
  }

  const verifiedAt = new Date(record.effectivePeriod.verifiedAt);
  const now = new Date();
  const diffDays = Math.floor((now - verifiedAt) / (1000 * 60 * 60 * 24));

  if (diffDays > 180) {
    return {
      status: 'stale',
      note: `Verification is ${diffDays} days old (>180 days). Re-verification required.`,
    };
  }

  if (diffDays > 90) {
    return {
      status: 'warning',
      note: `Verification is ${diffDays} days old. Consider re-verification soon.`,
    };
  }

  return {
    status: 'fresh',
    note: `Verification is ${diffDays} days old. Current.`,
  };
}

// ============================================================
// Validation
// ============================================================

/**
 * Validate a volunteer credential record input.
 * @param {Object} input - The record input to validate
 * @param {boolean} isOfficial - Whether this is an official record (true) or community observation (false)
 * @returns {Object} Validation result with valid flag and errors array
 */
export function SERVICE_validateRecordInputFn(input, isOfficial) {
  const errors = [];

  // Official records require certain fields
  if (isOfficial) {
    if (!input.name || input.name.trim().length === 0) {
      errors.push('Name is required for official records');
    }
    if (!input.jurisdiction || input.jurisdiction.trim().length === 0) {
      errors.push('Jurisdiction is required for official records');
    }
    if (!input.serviceCategory) {
      errors.push('Service category is required for official records');
    }
    if (!input.effectivePeriod) {
      errors.push('Effective period is required for official records');
    } else {
      const { publishedAt, effectiveFrom, verifiedAt } = input.effectivePeriod;
      if (!publishedAt) {
        errors.push('Published date is required');
      }
      if (!verifiedAt) {
        errors.push('Verification date is required');
      }
    }
    if (!input.source || !input.source.url) {
      errors.push('Official source URL is required');
    }
    if (!input.issuer) {
      errors.push('Issuer information is required');
    }
  }

  // Community observations must distinguish from official
  if (!isOfficial) {
    if (input.isOfficial === true) {
      errors.push('Community observations must have isOfficial=false');
    }
    // Community observations should not require all official fields
    if (input.effectivePeriod) {
      errors.push('Community observations should not include full effectivePeriod');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================================
// Plain Language Instructions
// ============================================================

/**
 * Get plain-language instructions for a credential.
 * @param {Object} credential - The credential record
 * @returns {Array} Plain language steps
 */
export function SERVICE_getInstructions(credential) {
  if (!credential || !credential.content || !credential.content.plainLanguageSteps) {
    return ['No plain-language instructions available'];
  }
  return credential.content.plainLanguageSteps;
}

/**
 * Get glossary definitions for a credential.
 * @param {Object} credential - The credential record
 * @returns {Object} Glossary definitions
 */
export function SERVICE_getCredentialGlossary(credential) {
  if (!credential) return {};
  return {
    credential: 'Official document verifying volunteer training and competence',
    issuer: 'The authorised organisation issuing the credential',
    jurisdiction: 'The geographical area the credential applies to',
    effectivePeriod: 'The time window during which the credential is valid',
    publicationDate: 'The date the official source document was published',
    effectiveFrom: 'The date from which the credential becomes valid',
    verifiedAt: 'The date the credential was last verified against the source',
    renewal: 'The process of re-verifying and extending credential validity',
    serviceCategory: 'The type of disaster volunteer training programme',
    authorityType: 'Whether the issuer is government, non-profit, or community',
  };
}

// ============================================================
// Community Observations and Milestones
// ============================================================

/**
 * Add a community observation to a credential.
 * @param {string} credentialId - The credential ID
 * @param {Object} observation - The observation to add
 * @returns {boolean} Whether the observation was added successfully
 */
export function SERVICE_addObservation(credentialId, observation) {
  const credential = VOLUNTEER_CREDENTIALS.find((record) => record.id === credentialId);
  if (!credential) return false;

  // Only official records can have community observations added
  if (credential.isOfficial) {
    credential.communityObservations.push({
      id: `obs-${Date.now()}`,
      ...observation,
    });
    return true;
  }
  return false;
}

/**
 * Add a private user milestone to a credential.
 * @param {string} credentialId - The credential ID
 * @param {Object} milestone - The milestone to add
 * @returns {boolean} Whether the milestone was added successfully
 */
export function SERVICE_addMilestone(credentialId, milestone) {
  const credential = VOLUNTEER_CREDENTIALS.find((record) => record.id === credentialId);
  if (!credential) return false;

  credential.userMilestones.push({
    id: `milestone-${Date.now()}`,
    ...milestone,
  });
  return true;
}

/**
 * Mark a credential as having a conflict and requiring review.
 * @param {string} credentialId - The credential ID
 * @param {string} conflictType - Type of conflict
 * @returns {boolean} Whether the conflict was recorded
 */
export function SERVICE_flagForReview(credentialId, conflictType) {
  const credential = VOLUNTEER_CREDENTIALS.find((record) => record.id === credentialId);
  if (!credential) return false;

  credential.status = CREDENTIAL_ENTRY_STATUS.CONFLICTING;
  credential.confidence = CONFIDENCE_LEVEL.MEDIUM;
  credential.auditNote = `Conflict marked: ${conflictType}. Requires human review.`;
  return true;
}

// ============================================================
// Workflow Stages Getter
// ============================================================

/**
 * Get workflow stages for the credential verification process.
 * @returns {Array} Workflow stages
 */
export function SERVICE_getWorkflowStages() {
  return SERVICE_WORKFLOW_STAGES;
}

/**
 * Get default checklist items for credential verification.
 * @returns {Array} Default checklist items
 */
export function SERVICE_getDefaultChecklistItems() {
  return SERVICE_DEFAULT_CHECKLIST_ITEMS;
}

/**
 * Get module metadata.
 * @returns {Object} Module metadata
 */
export function SERVICE_getModuleMetadata() {
  return SERVICE_MODULE_METADATA;
}

/**
 * Get records that need human review (conflicting, stale, or with observations pending).
 * @param {string} jurisdiction - Optional jurisdiction filter
 * @returns {Array} Records needing review
 */
export function SERVICE_getRecordsNeedingReview(jurisdiction) {
  const records = jurisdiction
    ? getRecordsByJurisdiction(jurisdiction)
    : [...VOLUNTEER_CREDENTIALS];

  return records.filter(
    (record) =>
      record.status === CREDENTIAL_ENTRY_STATUS.CONFLICTING ||
      record.status === CREDENTIAL_ENTRY_STATUS.STALE ||
      (record.communityObservations &&
        record.communityObservations.length > 0 &&
        record.status !== CREDENTIAL_ENTRY_STATUS.ACTIVE)
  );
}

/**
 * Get summary metrics for a jurisdiction.
 * @param {string} jurisdiction - The jurisdiction to summarize
 * @returns {Object} Summary metrics
 */
export function SERVICE_getSummaryMetrics(jurisdiction) {
  const records = getRecordsByJurisdiction(jurisdiction);

  const total = records.length;
  const active = records.filter(
    (r) => r.status === CREDENTIAL_ENTRY_STATUS.ACTIVE
  ).length;
  const stale = records.filter(
    (r) => r.status === CREDENTIAL_ENTRY_STATUS.STALE
  ).length;
  const expired = records.filter(
    (r) => r.status === CREDENTIAL_ENTRY_STATUS.EXPIRED
  ).length;
  const conflicting = records.filter(
    (r) => r.status === CREDENTIAL_ENTRY_STATUS.CONFLICTING
  ).length;
  const awaitingVerification = records.filter(
    (r) => r.status === CREDENTIAL_ENTRY_STATUS.AWAITING_VERIFICATION
  ).length;

  const freshCount = records.filter(
    (r) => SERVICE_computeFreshness(r).status === 'fresh'
  ).length;

  return {
    total,
    active,
    stale,
    expired,
    conflicting,
    awaitingVerification,
    fresh: freshCount,
    totalByCategory: {},
  };
}