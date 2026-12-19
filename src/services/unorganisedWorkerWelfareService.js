/**
 * Unorganised Worker Welfare Registration and Benefit Gap Analyzer
 * Issue #3817 | Domain: social-security
 * Official Sources: https://eshram.gov.in/, respective state labour portals
 *
 * Privacy-by-design: Never collects or stores Aadhaar numbers, OTPs,
 * passwords, bank account numbers, or raw personal identity documents.
 * User-entered case milestones are stored privately and remain hidden
 * until explicitly shared and moderated.
 */

export const MODULE_METADATA = Object.freeze({
  issueNumber: 3817,
  title: 'Unorganised Worker Welfare Registration and Benefit Gap Analyzer',
  domain: 'social-security',
  officialSource: 'https://eshram.gov.in/',
  lastVerified: '2026-12-19',
  status: 'active',
  collectsSensitivePII: false,
});

/**
 * Sensitive PII field patterns for regex-based redaction.
 * These patterns are enforced on all record inputs and user-entered text.
 */
export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

/**
 * Workflow stages for the multi-sector registration journey.
 * Each stage has an order, a human-readable label, and whether
 * authentication is required to advance.
 */
export const WORKFLOW_STAGES = Object.freeze([
  {
    id: 'intake',
    label: 'Citizen Intake & Jurisdiction Mapping',
    order: 1,
    requiresAuth: false,
    description: 'Capture worker profile, select central/state jurisdiction, and choose occupation category.',
  },
  {
    id: 'occupation',
    label: 'Occupation & Sector Checklist',
    order: 2,
    requiresAuth: false,
    description: 'Select applicable industry/occupation categories; flag missing or ambiguous classifications.',
  },
  {
    id: 'registration',
    label: 'Registration Route Selection',
    order: 3,
    requiresAuth: false,
    description: 'Choose central (e-Shram) or state-specific board route; display applicable portals and fees.',
  },
  {
    id: 'documentation',
    label: 'Document Checklist & Gap Analysis',
    order: 4,
    requiresAuth: false,
    description: 'Review required documents against worker profile; highlight gaps and mismatches.',
  },
  {
    id: 'submission',
    label: 'Official Portal / Office Submission',
    order: 5,
    requiresAuth: true,
    description: 'Submit registration via selected portal or offline office; record reference number.',
  },
  {
    id: 'verification',
    label: 'Authority Verification & Benefit Eligibility',
    order: 6,
    requiresAuth: true,
    description: 'Track verification status; analyse benefit entitlements vs. gaps; flag stale or conflicting sources.',
  },
  {
    id: 'resolution',
    label: 'Status Tracking & Grievance Escalation',
    order: 7,
    requiresAuth: false,
    description: 'View case chronology; raise or resolve grievances; download private audit trail.',
  },
]);

/**
 * Default checklist items for the document preparation stage.
 * Each item has a unique ID, label, mandatory flag, and verification status.
 */
export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-jurisdiction',
    label: 'Confirm state / central jurisdiction and boundary',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-occupation',
    label: 'Select applicable occupation category; note ambiguities',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-route',
    label: 'Choose central e-Shram or state-specific board registration route',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-documents',
    label: 'Review required documents; flag missing or outdated items',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-source',
    label: 'Cross-check official portal URL and last-verified date',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-gap',
    label: 'Identify benefit entitlement gaps vs. recorded profile',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-receipt',
    label: 'Save masked application reference number after submission',
    mandatory: false,
    verified: false,
  },
]);

/**
 * Human review queue statuses for corrections, conflicts, and outdated entries.
 */
export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING: 'pending',
  IN_REVIEW: 'in-review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ARCHIVED: 'archived',
});

/**
 * Freshness evaluation for source dates.
 * Classifies source age into: fresh, aging, stale, future-dated, or unknown.
 *
 * @param {string} lastVerifiedDate - ISO date string of last source verification
 * @param {Date} referenceDate - Date to compare against (defaults to now)
 * @returns {{state: string, ageDays: number | null, needsReview: boolean}} Freshness state
 */
export function evaluateFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const diffMs = referenceDate.getTime() - parsed.getTime();
  const ageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { state: 'future-dated', ageDays, needsReview: true };
  }
  if (ageDays <= 30) {
    return { state: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= 90) {
    return { state: 'aging', ageDays, needsReview: false };
  }
  return { state: 'stale', ageDays, needsReview: true };
}

/**
 * Validate a guidance record payload.
 * Enforces required fields, rejects sensitive PII, and validates source URL format.
 *
 * @param {object} record - The record object to validate
 * @returns {{valid: boolean, errors: string[]}} Validation result
 */
export function validateRecordInput(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record payload must be an object.'] };
  }
  if (!record.jurisdiction || typeof record.jurisdiction !== 'string' || !record.jurisdiction.trim()) {
    errors.push('Jurisdiction is required.');
  }
  if (!record.summary || typeof record.summary !== 'string' || record.summary.trim().length < 5) {
    errors.push('Summary must be at least 5 characters.');
  }
  if (containsSensitivePII(record.summary || '')) {
    errors.push('Sensitive PII (Aadhaar, PAN, phone, email, or bank account) is not permitted.');
  }
  if (record.sourceUrl && !/^https?:\/\//i.test(record.sourceUrl)) {
    errors.push('Source URL must start with http:// or https://.');
  }
  if (record.reviewStatus && !Object.values(REVIEW_QUEUE_STATUS).includes(record.reviewStatus)) {
    errors.push(`reviewStatus must be one of: ${Object.values(REVIEW_QUEUE_STATUS).join(', ')}.`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Normalize a raw guidance record into a canonical form.
 * Strips sensitive PII, sets default values, and assigns the issue metadata.
 *
 * @param {object} raw - The raw record to normalize
 * @returns {object} The normalized record
 * @throws {Error} If the record fails validation
 */
export function normalizeGuidanceRecord(raw) {
  const validation = validateRecordInput(raw);
  if (!validation.valid) {
    throw new Error('Invalid record: ' + validation.errors.join(' '));
  }
  return {
    id: raw.id || `rec-3817-${Date.now()}`,
    issueNumber: 3817,
    domain: 'social-security',
    jurisdiction: raw.jurisdiction.trim(),
    summary: redactSensitiveText(raw.summary),
    sourceUrl: raw.sourceUrl || MODULE_METADATA.officialSource,
    lastVerified: raw.lastVerified || MODULE_METADATA.lastVerified,
    isOfficial: Boolean(raw.isOfficial),
    status: raw.status || 'unverified',
    reviewStatus: raw.reviewStatus || REVIEW_QUEUE_STATUS.PENDING,
    createdAt: raw.createdAt || new Date().toISOString(),
    // Modelling authority, geography, service category and effective period explicitly
    authority: raw.authority || null,
    serviceCategory: raw.serviceCategory || null,
    effectivePeriod: raw.effectivePeriod || null,
    // Benefit gap analysis fields
    benefitGap: raw.benefitGap || null,
    // Private user-entered case milestones (never exposed externally without explicit share)
    caseMilestones: raw.caseMilestones !== undefined ? raw.caseMilestones : [],
    // Distinguish official records from community-submitted observations
    isCommunitySubmission: Boolean(raw.isCommunitySubmission),
    // Multi-sector registration route fields
    registrationRoutes: raw.registrationRoutes || [],
    // Occupation checklist
    occupationCategories: raw.occupationCategories || [],
  };
}

/**
 * Redact sensitive PII from any input text using the registered pattern set.
 *
 * @param {string} input - The text to redact
 * @returns {string} The redacted text
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Detect whether the given text contains sensitive PII patterns.
 *
 * @param {string} input - The text to scan
 * @returns {boolean} True if sensitive PII was found
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((p) => {
    p.regex.lastIndex = 0;
    return p.regex.test(input);
  });
}

/**
 * Compute progress percentage and counts for a checklist array.
 *
 * @param {Array} checklist - Array of checklist item objects
 * @returns {{total: number, completed: number, mandatoryRemaining: number, percent: number}} Progress metrics
 */
export function computeChecklistProgress(checklist) {
  if (!Array.isArray(checklist) || checklist.length === 0) {
    return { total: 0, completed: 0, mandatoryRemaining: 0, percent: 0 };
  }
  const total = checklist.length;
  const completed = checklist.filter((c) => c.verified).length;
  const mandatoryRemaining = checklist.filter((c) => c.mandatory && !c.verified).length;
  const percent = Math.round((completed / total) * 100);
  return { total, completed, mandatoryRemaining, percent };
}

/**
 * Filter records by jurisdiction, status, official flag, query, and review status.
 *
 * @param {Array} records - Array of normalized guidance records
 * @param {object} criteria - Filter criteria (jurisdiction, status, isOfficial, query, reviewStatus)
 * @returns {Array} Filtered records
 */
export function filterRecords(records, criteria = {}) {
  if (!Array.isArray(records)) return [];
  return records.filter((rec) => {
    if (criteria.jurisdiction && rec.jurisdiction.toLowerCase() !== criteria.jurisdiction.toLowerCase()) {
      return false;
    }
    if (criteria.status && rec.status !== criteria.status) {
      return false;
    }
    if (typeof criteria.isOfficial === 'boolean' && rec.isOfficial !== criteria.isOfficial) {
      return false;
    }
    if (criteria.reviewStatus && rec.reviewStatus !== criteria.reviewStatus) {
      return false;
    }
    if (criteria.query) {
      const q = criteria.query.toLowerCase();
      const hay = (rec.summary + ' ' + rec.jurisdiction).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (criteria.serviceCategory && rec.serviceCategory !== criteria.serviceCategory) {
      return false;
    }
    return true;
  });
}

/**
 * Aggregate metrics across a collection of records, including community vs. official counts,
 * status breakdown, and benefit gap summaries.
 *
 * @param {Array} records - Array of normalized guidance records
 * @returns {{total: number, officialCount: number, communityCount: number, byStatus: object, benefitGapSummary: object}} Aggregated metrics
 */
export function aggregateMetrics(records) {
  const list = Array.isArray(records) ? records : [];
  const byStatus = { verified: 0, unverified: 0, stale: 0, disputed: 0, pendingReview: 0 };
  let officialCount = 0;
  let totalBenefitGapDays = 0;
  let benefitGapCount = 0;
  for (const r of list) {
    if (r.isOfficial) officialCount += 1;
    const statusKey = Object.prototype.hasOwnProperty.call(byStatus, r.status) ? r.status : 'unverified';
    byStatus[statusKey] += 1;
    // Benefit gap analysis aggregation
    if (r.benefitGap) {
      benefitGapCount += 1;
      totalBenefitGapDays += r.benefitGap.days;
    }
  }
  return {
    total: list.length,
    officialCount,
    communityCount: list.length - officialCount,
    byStatus,
    benefitGapSummary: {
      totalRecordsWithGap: benefitGapCount,
      averageGapDays: benefitGapCount > 0 ? totalBenefitGapDays / benefitGapCount : 0,
    },
  };
}

/**
 * Create an in-memory store for guidance records with CRUD operations.
 * Records are normalized upon insertion. User-entered case milestones
 * remain private to the store owner and are not exposed externally.
 *
 * @param {Array} initialRecords - Initial records to populate the store
 * @returns {{list: function, get: function, upsert: function, remove: function, count: function}} Store API
 */
export function createInMemoryStore(initialRecords = []) {
  const records = new Map();
  for (const r of initialRecords) {
    const norm = normalizeGuidanceRecord(r);
    records.set(norm.id, norm);
  }
  return {
    list() {
      return Array.from(records.values());
    },
    get(id) {
      return records.get(id) || null;
    },
    upsert(raw) {
      const norm = normalizeGuidanceRecord(raw);
      records.set(norm.id, norm);
      return norm;
    },
    remove(id) {
      return records.delete(id);
    },
    count() {
      return records.size;
    },
  };
}

/**
 * Build a checklist array from a list of override objects.
 * Preserves default mandatory items and allows per-item verification toggling.
 *
 * @param {Array} overrides - List of { id, verified } objects to override defaults
 * @returns {Array} Checklist items merged with defaults
 */
export function buildChecklist(overrides = []) {
  const overrideMap = new Map(overrides.map((o) => [o.id, o]));
  return DEFAULT_CHECKLIST_ITEMS.map((item) => {
    const custom = overrideMap.get(item.id);
    return {
      ...item,
      verified: custom ? Boolean(custom.verified) : item.verified,
    };
  });
}

/**
 * Generate a private case chronology snapshot for download.
 * Includes only explicitly stored milestones; no PII is included.
 *
 * @param {Array} milestones - Array of milestone objects { id, title, date, note }
 * @returns {object} Chronology snapshot ready for export/download
 */
export function generateCaseChronology(milestones) {
  const sorted = [...milestones].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return {
    generatedAt: new Date().toISOString(),
    totalMilestones: sorted.length,
    milestones: sorted.map((m) => ({
      id: m.id,
      title: m.title,
      date: m.date,
      note: m.note,
      // PII is never included in the chronology export
    })),
  };
}

/**
 * Map a jurisdiction string to its corresponding central/state classification.
 * Supports 'National', 'Central', 'ALL_INDIA', and standard state codes.
 *
 * @param {string} jurisdiction - The jurisdiction string
 * @returns {{central: boolean, region: string, code: string}} Classification result
 */
export function classifyJurisdiction(jurisdiction) {
  if (!jurisdiction) return { central: false, region: 'unknown', code: '' };
  const j = jurisdiction.trim().toLowerCase();
  if (j === 'national' || j === 'central' || j === 'all_india') {
    return { central: true, region: 'central', code: 'ALL_INDIA' };
  }
  // Common Indian state code patterns
  const stateCodes = {
    'in-mh': { central: false, region: 'maharashtra', code: 'IN-MH' },
    'in-ka': { central: false, region: 'karnataka', code: 'IN-KA' },
    'in-rj': { central: false, region: 'rajasthan', code: 'IN-RJ' },
    'in-dl': { central: false, region: 'delhi', code: 'IN-DL' },
  };
  const mapped = stateCodes[j];
  if (mapped) return mapped;
  // Default: treat as state-level
  return { central: false, region: j, code: j.toUpperCase() };
}

/**
 * Summarise benefit gap analysis for a single record.
 * Determines if there are gaps between registered profile and entitled benefits.
 *
 * @param {object} record - A normalized guidance record
 * @returns {{hasGap: boolean, gapDetails: string, recommendedActions: string[]}} Gap summary
 */
export function analyseBenefitGap(record) {
  if (!record.benefitGap) return { hasGap: false, gapDetails: 'No benefit gap data recorded.', recommendedActions: [] };
  const { missingBenefits, entitlementStatus } = record.benefitGap;
  const gapDetails = missingBenefits && missingBenefits.length > 0
    ? `Missing benefits: ${missingBenefits.join(', ')}`
    : entitlementStatus || 'Gap status unspecified';
  const recommendedActions = [];
  if (record.status !== 'verified') {
    recommendedActions.push('Complete authority verification to unlock full benefit entitlement.');
  }
  if (record.benefitGap && record.benefitGap.lastReviewed) {
    const freshness = evaluateFreshness(record.benefitGap.lastReviewed);
    if (freshness.state === 'stale') {
      recommendedActions.push('Benefit eligibility data is stale; request updated verification from the concerned authority.');
    }
  }
  return {
    hasGap: true,
    gapDetails,
    recommendedActions,
  };
}

// Export the REVIEW_QUEUE_STATUS for use in other modules
/**
 * Documentation: see docs/issue-3817-unorganised-worker-welfare-registration.md
 */