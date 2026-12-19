/**
 * Public Evacuation Route Accessibility and Shelter Capacity Audit Service
 * Issue #3816 | Level 3 Feature
 *
 * Models jurisdiction-aware evacuation routes, shelter capacity data,
 * step-free access audit, community observations, confidence labels
 * and correction workflow.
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

import {
  EVACUATION_SERVICE_CATEGORIES,
  AUDIT_ENTRY_STATUS,
  CONFIDENCE_LEVEL,
  EVACUATION_GLOSSARY,
  computeRecordFreshness,
  validateEvacuationRecord,
  addCommunityObservation,
  getRoutesByJurisdiction,
  getShelterAuditsByJurisdiction,
  getRouteById,
  getShelterAuditByShelterId,
} from '../data/evacuationRoutes.js';

/**
 * Module metadata for source verification and provenance.
 */
export const MODULE_METADATA = Object.freeze({
  issueNumber: 3816,
  title: 'Public Evacuation Route Accessibility and Shelter Capacity Audit',
  domain: 'evacuation-shelter-accessibility',
  officialSource: 'https://www.india.gov.in/',
  lastVerified: '2026-06-18',
  status: 'active',
  collectsSensitivePII: false,
});

/**
 * Sensitive field patterns for redaction (privacy-by-design).
 * Never collects or stores Aadhaar numbers, OTPs, passwords, bank account numbers,
 * or raw personal identity documents.
 */
export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

/**
 * Workflow stages for the evacuation/shelter audit process.
 */
export const WORKFLOW_STAGES = Object.freeze([
  { id: 'intake', label: 'Intake & Route Identification', order: 1, requiresAuth: false },
  { id: 'audit', label: 'Accessibility Audit', order: 2, requiresAuth: false },
  { id: 'capacity', label: 'Capacity Assessment', order: 3, requiresAuth: false },
  { id: 'observation', label: 'Community Observation', order: 4, requiresAuth: false },
  { id: 'review', label: 'Human Review Queue', order: 5, requiresAuth: true },
  { id: 'resolve', label: 'Conflict Resolution', order: 6, requiresAuth: true },
  { id: 'close', label: 'Close & Publish', order: 7, requiresAuth: true },
]);

/**
 * Default checklist items for an evacuation/shelter audit.
 */
export const DEFAULT_CHECKLIST_ITEMS = Object.freeze([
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
    id: 'chk-accessibility',
    label: 'Assess step-free access and accessibility features',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-capacity',
    label: 'Confirm total and accessible capacity figures',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-staleness',
    label: 'Check data freshness (>180 days = stale/unavailable)',
    mandatory: true,
    verified: false,
  },
  {
    id: 'chk-conflicts',
    label: 'Identify conflicting observations or records',
    mandatory: false,
    verified: false,
  },
]);

/**
 * Validate a record input against the schema.
 * Returns { valid: boolean, errors: string[] }
 * @param {Object} raw - The raw record data
 * @param {boolean} isOfficial - Whether this is an official record
 */
export function validateRecordInput(raw, isOfficial = true) {
  const errors = [];

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Record payload must be an object.'] };
  }

  // Required fields for all records
  if (!raw.name || typeof raw.name !== 'string' || raw.name.trim().length === 0) {
    errors.push('Name is required and must be a non-empty string.');
  }

  if (!raw.jurisdiction || typeof raw.jurisdiction !== 'string' || raw.jurisdiction.trim().length === 0) {
    errors.push('Jurisdiction is required and must be a non-empty string.');
  }

  // Official records must have source URL and effective period
  if (isOfficial) {
    if (!raw.sourceUrl || !/^https?:\/\//i.test(raw.sourceUrl)) {
      errors.push('Official records must have a valid source URL starting with http:// or https://.');
    }
    if (!raw.effectivePeriod) {
      errors.push('Official records must have an effective period.');
    } else {
      const { publishedAt, effectiveFrom, verifiedAt } = raw.effectivePeriod;
      function isValidISODate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  // Accept common ISO date formats: YYYY-MM-DDTHH:MM:SS, YYYY-MM-DDTHH:MM:SS.sssZ, etc.
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/.test(dateStr);
}

if (publishedAt && !isValidISODate(publishedAt)) {
        errors.push('publishedAt must be a valid ISO date.');
      }
      if (effectiveFrom && !isValidISODate(effectiveFrom)) {
        errors.push('effectiveFrom must be a valid ISO date.');
      }
      if (verifiedAt && !isValidISODate(verifiedAt)) {
        errors.push('verifiedAt must be a valid ISO date.');
      }
    }
  } else {
    // Community observations need at minimum a note
    if (!raw.note || typeof raw.note !== 'string' || raw.note.trim().length === 0) {
      errors.push('Community observations must have a note/description.');
    }
  }

  // Capacity validation
  if (raw.capacityTotal !== undefined && typeof raw.capacityTotal === 'number' && raw.capacityTotal < 1) {
    errors.push('capacityTotal must be at least 1.');
  }

  // Accessibility validation (for official records)
  if (isOfficial && raw.accessibility) {
    const a = raw.accessibility;
    if (a.stepFreeAccess !== undefined && typeof a.stepFreeAccess !== 'boolean') {
      errors.push('stepFreeAccess must be a boolean if provided.');
    }
    if (a.wheelchairUser !== undefined && typeof a.wheelchairUser !== 'boolean') {
      errors.push('wheelchairUser must be a boolean if provided.');
    }
    if (a.hearingImpaired !== undefined && typeof a.hearingImpaired !== 'boolean') {
      errors.push('hearingImpaired must be a boolean if provided.');
    }
    if (a.visuallyImpaired !== undefined && typeof a.visuallyImpaired !== 'boolean') {
      errors.push('visuallyImpaired must be a boolean if provided.');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Normalize a raw record into the standard format.
 * @param {Object} raw - The raw record data
 * @param {boolean} isOfficial - Whether this is an official record
 * @returns {Object} The normalized record
 */
export function normalizeGuidanceRecord(raw, isOfficial = true) {
  const validation = validateRecordInput(raw, isOfficial);
  if (!validation.valid) {
    throw new Error('Invalid record: ' + validation.errors.join(' '));
  }

  const freshness = computeRecordFreshness(raw);

  return {
    id: raw.id || 'rec-3816-' + Date.now(),
    issueNumber: 3816,
    domain: 'evacuation-shelter-accessibility',
    jurisdiction: raw.jurisdiction.trim(),
    name: raw.name.trim(),
    serviceCategory: raw.serviceCategory || 'Evacuation Route',
    isOfficial: Boolean(isOfficial),
    status: raw.status || (freshness.state === 'unknown' ? 'unverified' : 'active'),
    effectivePeriod: {
      publishedAt: raw.effectivePeriod?.publishedAt || '2026-01-01T00:00:00.000Z',
      effectiveFrom: raw.effectivePeriod?.effectiveFrom || '2026-01-01T00:00:00.000Z',
      verifiedAt: raw.effectivePeriod?.verifiedAt || '2026-01-01T00:00:00.000Z',
    },
    lastVerified: raw.lastVerified || new Date().toISOString(),
    // Accessibility data
    accessibility: raw.accessibility || {
      stepFreeAccess: false,
      wheelchairUser: false,
      hearingImpaired: false,
      visuallyImpaired: false,
      tactilePavement: false,
      signageClarity: 'unknown',
      surfaceCondition: 'unknown',
      kerbRamps: [],
      routeLengthKm: null,
      estimatedTravelTimeMin: null,
    },
    // Capacity data
    capacity: raw.capacity || {
      totalCapacity: 0,
      accessibleCapacity: 0,
    },
    // Source information
    source: raw.source || {
      title: 'Official Source',
      url: MODULE_METADATA.officialSource,
      publisher: 'Government Authority',
      edition: '2026',
    },
    // Community observations (array, starts empty)
    communityObservations: raw.communityObservations || [],
    // Audit metadata
    status: raw.status || AUDIT_ENTRY_STATUS.ACTIVE,
    auditHistory: raw.auditHistory || [
      {
        id: 'h-001',
        type: isOfficial ? 'official_initial' : 'community_submission',
        byRole: isOfficial ? 'operator' : 'citizen',
        byRef: isOfficial ? 'system' : 'citizen-unknown',
        at: new Date().toISOString(),
        note: isOfficial
          ? 'Initial official audit record.'
          : 'Community submission received.',
      },
    ],
    // Low-bandwidth mode flag
    lowBandwidth: raw.lowBandwidth !== undefined ? raw.lowBandwidth : true,
    // Multilingual plain-language summary
    plainLanguage: raw.plainLanguage || {
      title: raw.name || 'Unnamed Route/Shelter',
      summary: raw.summary || 'No plain-language summary available. Verify with official sources.',
      keyInstructions: raw.keyInstructions || ['Verify with official sources before relying.'],
    },
    // Glossary terms used in descriptions
    glossaryTerms: raw.glossaryTerms || [],
    // Confidence level (for observations)
    confidence: raw.confidence || CONFIDENCE_LEVEL.UNVERIFIED,
    // Freshness state
    freshnessState: freshness.state,
    freshnessAgeDays: freshness.ageDays,
    needsReview: freshness.needsReview,
  };
}

/**
 * Create an in-memory store for evacuation route and shelter data.
 * @param {Array} initialRecords - Initial records to populate the store
 * @returns {Object} The store with list, get, upsert, remove, count methods
 */
export function createInMemoryStore(initialRecords = []) {
  const records = new Map();

  for (const r of initialRecords) {
    try {
      const norm = normalizeGuidanceRecord(r, true);
      records.set(norm.id, norm);
    } catch (e) {
      console.warn(`Skipping invalid record: ${e.message}`);
    }
  }

  return {
    list() {
      return Array.from(records.values());
    },
    get(id) {
      return records.get(id) || null;
    },
    upsert(raw) {
      const norm = normalizeGuidanceRecord(raw, true);
      records.set(norm.id, norm);
      return norm;
    },
    remove(id) {
      return records.delete(id);
    },
    count() {
      return records.size;
    },
    // Filter records by criteria
    filter(criteria = {}) {
      const list = this.list();
      return filterRecords(list, criteria);
    },
    // Get routes by jurisdiction
    getRoutes(jurisdiction) {
      return getRoutesByJurisdiction(jurisdiction);
    },
    // Get shelter audits by jurisdiction
    getShelters(jurisdiction) {
      return getShelterAuditsByJurisdiction(jurisdiction);
    },
    // Get freshness state for a record
    getFreshness(id) {
      const record = this.get(id);
      if (!record) return { state: 'unknown', ageDays: null, needsReview: true };
      return computeRecordFreshness(record);
    },
  };
}

/**
 * Filter records by criteria (jurisdiction, status, isOfficial, query).
 * @param {Array} records - The records to filter
 * @param {Object} criteria - Filter criteria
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
    if (criteria.query) {
      const q = criteria.query.toLowerCase();
      const hay = (rec.name + ' ' + rec.jurisdiction).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (criteria.serviceCategory && rec.serviceCategory !== criteria.serviceCategory) {
      return false;
    }
    if (criteria.confidence && rec.confidence !== criteria.confidence) {
      return false;
    }
    return true;
  });
}

/**
 * Compute aggregate metrics for a set of records.
 * @param {Array} records - The records to compute metrics for
 * @returns {Object} Metrics object
 */
export function aggregateMetrics(records) {
  const list = Array.isArray(records) ? records : [];
  const byStatus = { active: 0, stale: 0, conflicting: 0, unknown: 0, unavailable: 0 };
  const byCategory = Object.fromEntries(EVACUATION_SERVICE_CATEGORIES.map((c) => [c, 0]));
  let officialCount = 0;
  let communityCount = 0;
  let totalNeedsReview = 0;

  for (const r of list) {
    if (r.isOfficial) officialCount += 1;else communityCount += 1;

    const statusKey = Object.prototype.hasOwnProperty.call(byStatus, r.status) ? r.status : 'unknown';
    byStatus[statusKey] += 1;

    if (r.serviceCategory && byCategory[r.serviceCategory] !== undefined) {
      byCategory[r.serviceCategory] += 1;
    }

    if (r.needsReview) totalNeedsReview += 1;
  }

  return {
    total: list.length,
    officialCount,
    communityCount,
    byStatus,
    byCategory,
    totalNeedsReview,
    lowBandwidthCount: list.filter((r) => r.lowBandwidth).length,
  };
}

/**
 * Get stale entries that need review.
 * @param {Array} records - The records to check
 * @returns {Array} Entries needing review
 */
function getStaleEntries(records) {
  const list = Array.isArray(records) ? records : [];
  return list.filter((r) => {
    const freshness = computeRecordFreshness(r);
    return freshness.needsReview && r.status !== AUDIT_ENTRY_STATUS.CONFLICTING;
  });
}

/**
 * Get conflicting entries.
 * @param {Array} records - The records to check
 * @returns {Array} Conflicting entries
 */
function getConflictingEntries(records) {
  const list = Array.isArray(records) ? records : [];
  return list.filter((r) => r.status === AUDIT_ENTRY_STATUS.CONFLICTING);
}

/**
 * Low-bandwidth mode helper - strips non-essential data for slow connections.
 * @param {Object} record - The record to compact
 * @returns {Object} Compact record with only essential fields
 */
export function compactForLowBandwidth(record) {
  const { plainLanguage, glossaryTerms, ...rest } = record;
  return {
    id: rest.id,
    name: rest.name,
    jurisdiction: rest.jurisdiction,
    status: rest.status,
    isOfficial: rest.isOfficial,
    plainLanguage: {
      title: plainLanguage.title,
      summary: plainLanguage.summary,
    },
    lowBandwidth: true,
  };
}

/**
 * Get plain-language instructions for display.
 * @param {Object} record - The record
 * @returns {Array} Plain-language instructions
 */
export function getPlainLanguageInstructions(record) {
  if (!record.plainLanguage) return ['No plain-language instructions available.'];

  const { title, summary, keyInstructions } = record.plainLanguage;
  const instructions = [];

  if (title) instructions.push(`**${title}**`);
  if (summary) instructions.push(summary);
  if (keyInstructions && keyInstructions.length > 0) {
    instructions.push(...keyInstructions.map((instr) => `- ${instr}`));
  }

  return instructions;
}

/**
 * Get glossary term definitions for display.
 * @param {Array} terms - Glossary terms
 * @returns {Object} Term definitions
 */
export function getGlossaryDefinitions(terms) {
  if (!terms || terms.length === 0) return {};

  const definitions = {};
  terms.forEach((term) => {
    const lower = term.toLowerCase();
    if (EVACUATION_GLOSSARY[lower] !== undefined) {
      definitions[term] = EVACUATION_GLOSSARY[lower];
    } else {
      definitions[term] = `${term}: See glossary for definition.`;
    }
  });
  return definitions;
}

export {
  computeRecordFreshness,
  EVACUATION_SERVICE_CATEGORIES,
} from '../data/evacuationRoutes.js';

console.log('Evacuation Route Accessibility and Shelter Capacity Audit Service loaded.');