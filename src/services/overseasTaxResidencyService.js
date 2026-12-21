/**
 * Overseas Indian Tax Residency and Double Taxation Resource Navigator Service (#3948)
 *
 * Implements:
 * - Runtime-validated domain models (CountryPair, Jurisdiction, TaxCategory, Authority,
 *   Evidence, Source, WorkflowState, Consent, UserControlledData).
 * - Strict 4-layer separation: Indian central rules, Indian state procedures,
 *   destination-country law, and private-provider policies.
 * - Country-pair routing & decision paths with explicit unknown, unsupported-country,
 *   conflicting-source, stale-content, offline, empty, and error state handling.
 * - Source freshness checks, version history, reviewer notes, and human-review updates.
 * - Explicit separation of authentication pathways, filing requirements, and professional advice.
 * - Zero-credential/PII local validation, URL/analytics/log sanitization, and export builders.
 * - Hard guardrail: NEVER calculates tax liability or declares definitive residency outcomes.
 */

import {
  ALLOWED_RETENTION_DAYS,
  AUTHORITY_MODELS,
  CONSENT_STATUS,
  COUNTRY_PAIR_MODELS,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  DEFAULT_STALE_AFTER_DAYS,
  DESTINATION_PRESENCE_BANDS,
  ESCALATION_TRIGGERS,
  EVIDENCE_MODELS,
  EVIDENCE_STATUS,
  EXPIRING_SOON_WINDOW_DAYS,
  FINANCIAL_YEAR_OPTIONS,
  FRESHNESS_STATUS,
  FTC_DOCUMENTATION_ITEMS,
  GLOSSARY_ITEMS,
  HIGH_IMPACT_STALE_AFTER_DAYS,
  IMPACT_LEVELS,
  INCOME_CHECKLIST_ITEMS,
  INDIA_PRESENCE_BANDS,
  INDIAN_STATE_MODELS,
  LINK_HEALTH_STATUS,
  MAX_NOTE_LENGTH,
  MAX_TIMELINE_NOTE_LENGTH,
  NON_DETERMINATION_NOTICE,
  NON_FILING_BOUNDARY_NOTICE,
  PATHWAY_TYPES,
  PATHWAY_TYPE_LABELS,
  PRIVACY_MINIMISATION_NOTICE,
  REVIEWER_STATUSES,
  RULE_LAYERS,
  SCHEMA_VERSION,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_REGISTRY,
  SUPPORT_STATUS,
  TAX_CATEGORIES,
  TAX_CATEGORY_MODELS,
  TAX_RULE_ITEMS,
  TIMELINE_MILESTONE_TEMPLATES,
  WORKFLOW_STATES,
} from '../data/overseasTaxResidencyData.js';

export { SCHEMA_VERSION };

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'tax_reviewer',
  'policy_moderator',
  'admin',
]);

const SAFE_URL_QUERY_KEYS = new Set(['pair', 'state', 'cat', 'fy', 'lowBw', 'plain', 'tab']);
const VALID_TABS = new Set(['explorer', 'checklists', 'timeline', 'glossary', 'privacy', 'sources']);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const PROHIBITED_DATA_PATTERNS = [
  { code: 'OTP_OR_PIN', regex: /\b(?:otp|one[\s_-]*time[\s_-]*password|pin[\s_-]*code|evc)\b(?:\s*(?:is|was|:|=|-))?\s*\d{4,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', regex: /\b(?:password|passcode|secret[\s_-]*key|portal[\s_-]*pwd|login[\s_-]*password)\b(?:\s*(?:is|:|=|-))\s*\S+/i },
  { code: 'JWT_OR_BEARER', regex: /(?:bearer\s+[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+|eyJ[A-Za-z0-9\-_=]{8,}\.[A-Za-z0-9\-_=]+)/i },
  { code: 'AADHAAR', regex: /(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/ },
  { code: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { code: 'SSN_OR_ITIN', regex: /\b(?:ssn|itin)\b(?:\s*(?:is|no|number|:|=|-))?\s*\d{3}[\s-]?\d{2}[\s-]?\d{4}\b/i },
  { code: 'PASSPORT_NUMBER', regex: /(?:\b[A-Z][1-9]\d{6}\b|\b(?:passport|visa)\s*(?:no|number|#|is|:|=)?\s*(?:[A-Z]{1,2}\d{6,9}|\d{7,10})\b)/i },
  { code: 'PHONE_NUMBER', regex: /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/ },
  { code: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'IFSC_OR_BANK', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { code: 'DOCUMENT_SCAN_BASE64', regex: /data:(?:image|application)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/i },
];

const PROHIBITED_FIELD_NAMES = new Set([
  'otp',
  'evc',
  'password',
  'passcode',
  'pin',
  'aadhaar',
  'aadhar',
  'pan',
  'tin',
  'ssn',
  'itin',
  'nino',
  'passport',
  'passportnumber',
  'visanumber',
  'phone',
  'mobile',
  'email',
  'ifsc',
  'bankaccount',
  'accountnumber',
  'token',
  'documentscan',
  'idscan',
  'passportscan',
  'trcfile',
  'filedata',
]);

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Validates that a URL is canonical http/https and contains no embedded credentials.
 * @param {string} rawUrl
 * @returns {string|null}
 */
export function safeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Parses an ISO date or timestamp into UTC milliseconds; returns null if invalid.
 * @param {string|null|undefined} dateInput
 * @returns {number|null}
 */
export function parseIsoDateUtcMs(dateInput) {
  if (!dateInput || typeof dateInput !== 'string') return null;
  const trimmed = dateInput.trim();
  if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(trimmed)) return null;
  const normalized = trimmed.length === 10 ? `${trimmed}T00:00:00.000Z` : trimmed;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
}

function collectStringsAndKeys(value, outStrings, outKeys, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === 'string') {
    outStrings.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) collectStringsAndKeys(entry, outStrings, outKeys, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      outKeys.push(k);
      collectStringsAndKeys(v, outStrings, outKeys, depth + 1);
    }
  }
}

/**
 * Rejects passwords, OTPs, PAN/Aadhaar/SSN/passport numbers, bank details, and base64 scans.
 * @param {unknown} payload
 * @returns {{ valid: boolean, violations: string[] }}
 */
export function validateNoCredentialsOrSensitiveData(payload) {
  const strings = [];
  const keys = [];
  collectStringsAndKeys(payload, strings, keys);

  const violations = [];
  for (const key of keys) {
    const normalized = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (PROHIBITED_FIELD_NAMES.has(normalized)) {
      violations.push(`PROHIBITED_FIELD:${key}`);
    }
  }
  for (const str of strings) {
    for (const pattern of PROHIBITED_DATA_PATTERNS) {
      if (pattern.regex.test(str)) {
        violations.push(pattern.code);
      }
    }
  }
  const uniqueViolations = [...new Set(violations)];
  return {
    valid: uniqueViolations.length === 0,
    violations: uniqueViolations,
  };
}

/**
 * Validates optional user-entered residency-day counts locally (0..366 integer) without drawing conclusions.
 * @param {{ indiaDays?: string|number, destinationDays?: string|number }} input
 */
export function validateResidencyDayPrompts({ indiaDays = '', destinationDays = '' } = {}) {
  const errors = [];
  const checkField = (raw, label, key) => {
    const str = String(raw ?? '').trim();
    if (!str) return null;
    if (!/^\d{1,3}$/.test(str)) {
      errors.push(`${label} must be a whole number between 0 and 366.`);
      return null;
    }
    const num = Number(str);
    if (!Number.isInteger(num) || num < 0 || num > 366) {
      errors.push(`${label} must be between 0 and 366 days.`);
      return null;
    }
    return { key, num };
  };

  const parsedIndia = checkField(indiaDays, 'India physical-presence days', 'indiaDays');
  const parsedDest = checkField(destinationDays, 'Destination physical-presence days', 'destinationDays');

  return {
    valid: errors.length === 0,
    errors,
    indiaDays: parsedIndia?.num ?? null,
    destinationDays: parsedDest?.num ?? null,
  };
}

export function validateCountryPairModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Country pair must be an object.'] };
  }
  if (!/^IN-[A-Z]{2}$/.test(String(model.id || ''))) {
    errors.push('Country pair id must follow IN-<ISO2> format.');
  }
  if (model.originCountry !== 'IN') errors.push('originCountry must be IN.');
  if (!/^[A-Z]{2}$/.test(String(model.destinationCountry || ''))) {
    errors.push('destinationCountry must be a 2-letter code.');
  }
  if (!model.label || !model.treatyTitle) {
    errors.push('label and treatyTitle are required.');
  }
  if (!Object.values(SUPPORT_STATUS).includes(model.supportStatus)) {
    errors.push('Invalid supportStatus.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateJurisdictionModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Jurisdiction must be an object.'] };
  }
  if (!model.id || !model.label) errors.push('id and label are required.');
  if (!['CENTRAL', 'STATE', 'DESTINATION', 'PRIVATE_POLICY'].includes(model.level)) {
    errors.push('Invalid jurisdiction level.');
  }
  if (!model.authorityScopeNote) errors.push('authorityScopeNote is required.');
  return { valid: errors.length === 0, errors };
}

export function validateTaxCategoryModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Tax category must be an object.'] };
  }
  if (!Object.values(TAX_CATEGORIES).includes(model.id)) errors.push('Invalid tax category id.');
  if (!model.label || !model.plainLanguage) errors.push('label and plainLanguage are required.');
  if (!model.authenticationPathwayNote || !model.filingRequirementNote || !model.professionalAdviceTrigger) {
    errors.push('Must separate authentication pathway, filing requirement, and professional advice trigger.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateAuthorityModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Authority must be an object.'] };
  }
  if (!model.id || !model.name) errors.push('id and name are required.');
  if (!Object.values(RULE_LAYERS).includes(model.layer)) errors.push('Invalid rule layer.');
  if (!safeHttpUrl(model.portalUrl)) errors.push('portalUrl must be a safe http/https URL.');
  if (typeof model.isStatutoryAuthority !== 'boolean') errors.push('isStatutoryAuthority must be boolean.');
  if (model.layer === RULE_LAYERS.PRIVATE_PROVIDER_POLICIES && model.isStatutoryAuthority) {
    errors.push('Private-provider policy cannot claim isStatutoryAuthority=true.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateEvidenceModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Evidence must be an object.'] };
  }
  if (!model.id || !model.title || !model.purpose) errors.push('id, title, and purpose are required.');
  if (!Object.values(TAX_CATEGORIES).includes(model.category)) errors.push('Invalid evidence category.');
  if (!model.sensitiveWarning) errors.push('sensitiveWarning is required.');
  return { valid: errors.length === 0, errors };
}

export function validateSourceModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Source must be an object.'] };
  }
  if (!model.id || !model.title || !model.issuingAuthority) {
    errors.push('id, title, and issuingAuthority are required.');
  }
  if (!Object.values(RULE_LAYERS).includes(model.layer)) errors.push('Invalid layer.');
  if (!safeHttpUrl(model.canonicalUrl)) errors.push('canonicalUrl must be a valid https/http URL.');
  if (parseIsoDateUtcMs(model.effectiveDate) === null) errors.push('effectiveDate must be a valid ISO date.');
  if (parseIsoDateUtcMs(model.lastVerifiedAt) === null) errors.push('lastVerifiedAt must be a valid ISO date.');
  if (!Array.isArray(model.versionHistory) || model.versionHistory.length === 0) {
    errors.push('versionHistory must contain at least one entry.');
  }
  if (!Array.isArray(model.reviewerNotes)) {
    errors.push('reviewerNotes must be an array.');
  }
  if (!Object.values(REVIEWER_STATUSES).includes(model.reviewerStatus)) {
    errors.push('Invalid reviewerStatus.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateWorkflowStateModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['Workflow state must be an object.'] };
  }
  if (!Object.values(WORKFLOW_STATES).includes(model.state)) {
    errors.push('Invalid workflow state.');
  }
  if (typeof model.isOnline !== 'boolean') errors.push('isOnline must be boolean.');
  if (!model.statusBanner) errors.push('statusBanner is required.');
  return { valid: errors.length === 0, errors };
}

export function createDefaultConsentModel(actorId = 'guest') {
  return {
    actorId: String(actorId || 'guest'),
    storageConsentGranted: false,
    shareOptIn: false,
    retentionDays: DEFAULT_RETENTION_DAYS,
    status: CONSENT_STATUS.NOT_GRANTED,
    grantedAt: null,
    expiresAt: null,
    revokedAt: null,
  };
}

export function validateConsentModel(consent) {
  const errors = [];
  if (!consent || typeof consent !== 'object') {
    return { valid: false, errors: ['Consent model must be an object.'] };
  }
  if (typeof consent.storageConsentGranted !== 'boolean') errors.push('storageConsentGranted must be boolean.');
  if (typeof consent.shareOptIn !== 'boolean') errors.push('shareOptIn must be boolean.');
  if (!ALLOWED_RETENTION_DAYS.includes(consent.retentionDays)) {
    errors.push('retentionDays must be 7, 30, or 90.');
  }
  if (!Object.values(CONSENT_STATUS).includes(consent.status)) {
    errors.push('Invalid consent status.');
  }
  return { valid: errors.length === 0, errors };
}

export function evaluateConsentStatus(consent, nowIso = new Date().toISOString()) {
  if (!consent || !consent.storageConsentGranted) {
    return {
      status: consent?.revokedAt ? CONSENT_STATUS.REVOKED : CONSENT_STATUS.NOT_GRANTED,
      isActive: false,
      isExpired: false,
    };
  }
  if (consent.revokedAt || consent.status === CONSENT_STATUS.REVOKED) {
    return { status: CONSENT_STATUS.REVOKED, isActive: false, isExpired: false };
  }
  const nowMs = parseIsoDateUtcMs(nowIso) ?? Date.now();
  const expMs = parseIsoDateUtcMs(consent.expiresAt);
  if (expMs !== null && nowMs >= expMs) {
    return { status: CONSENT_STATUS.EXPIRED, isActive: false, isExpired: true };
  }
  return { status: CONSENT_STATUS.ACTIVE, isActive: true, isExpired: false };
}

export function createUserControlledDataModel(input = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    pairId: typeof input.pairId === 'string' && COUNTRY_PAIR_MODELS[input.pairId] ? input.pairId : 'IN-US',
    stateCode: typeof input.stateCode === 'string' && INDIAN_STATE_MODELS[input.stateCode] ? input.stateCode : 'NONE',
    taxCategory:
      typeof input.taxCategory === 'string' && Object.values(TAX_CATEGORIES).includes(input.taxCategory)
        ? input.taxCategory
        : TAX_CATEGORIES.ALL_CATEGORIES,
    financialYear:
      typeof input.financialYear === 'string' && FINANCIAL_YEAR_OPTIONS.some((fy) => fy.id === input.financialYear)
        ? input.financialYear
        : FINANCIAL_YEAR_OPTIONS[0].id,
    indiaPresenceBand:
      typeof input.indiaPresenceBand === 'string' && INDIA_PRESENCE_BANDS.some((b) => b.id === input.indiaPresenceBand)
        ? input.indiaPresenceBand
        : 'UNSURE',
    destinationPresenceBand:
      typeof input.destinationPresenceBand === 'string' &&
      DESTINATION_PRESENCE_BANDS.some((b) => b.id === input.destinationPresenceBand)
        ? input.destinationPresenceBand
        : 'UNSURE',
    tieBreakerUncertain: Boolean(input.tieBreakerUncertain),
    checklistProgress:
      input.checklistProgress && typeof input.checklistProgress === 'object' ? { ...input.checklistProgress } : {},
    evidenceStatuses:
      input.evidenceStatuses && typeof input.evidenceStatuses === 'object' ? { ...input.evidenceStatuses } : {},
    customMilestones: Array.isArray(input.customMilestones) ? input.customMilestones.slice(0, 12) : [],
    prepNotes: typeof input.prepNotes === 'string' ? input.prepNotes : '',
    shareGrants: Array.isArray(input.shareGrants) ? [...input.shareGrants] : [],
    updatedAt: input.updatedAt || new Date().toISOString(),
  };
}

export function validateUserControlledDataModel(userData) {
  const errors = [];
  if (!userData || typeof userData !== 'object') {
    return { valid: false, errors: ['User data must be an object.'] };
  }
  if (String(userData.prepNotes || '').length > MAX_NOTE_LENGTH) {
    errors.push(`prepNotes cannot exceed ${MAX_NOTE_LENGTH} characters.`);
  }
  for (const status of Object.values(userData.evidenceStatuses || {})) {
    if (!Object.values(EVIDENCE_STATUS).includes(status)) {
      errors.push(`Invalid evidence status: ${status}`);
    }
  }
  for (const milestone of userData.customMilestones || []) {
    if (!milestone || typeof milestone.title !== 'string' || !milestone.title.trim()) {
      errors.push('Each custom milestone requires a non-empty title.');
    } else if (milestone.title.length > MAX_TIMELINE_NOTE_LENGTH) {
      errors.push(`Milestone title cannot exceed ${MAX_TIMELINE_NOTE_LENGTH} characters.`);
    }
  }
  const piiCheck = validateNoCredentialsOrSensitiveData(userData);
  if (!piiCheck.valid) {
    errors.push(`Prohibited sensitive data detected: ${piiCheck.violations.join(', ')}`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Evaluates source freshness, link health, conflict status, and reviewer gate.
 * @param {object} source
 * @param {{ referenceDate?: string }} [options]
 */
export function evaluateSourceFreshness(source, { referenceDate = DEFAULT_REFERENCE_DATE } = {}) {
  if (!source || typeof source !== 'object') {
    return {
      status: FRESHNESS_STATUS.UNKNOWN,
      suppressed: true,
      reasons: ['MISSING_SOURCE'],
      ageDays: null,
      staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
      staleWarning: 'Official source metadata is missing; guidance is withheld.',
      canonicalUrl: null,
    };
  }

  const canonicalUrl = safeHttpUrl(source.canonicalUrl);
  const reasons = [];
  const refMs = parseIsoDateUtcMs(referenceDate) ?? parseIsoDateUtcMs(DEFAULT_REFERENCE_DATE);
  const verifiedMs = parseIsoDateUtcMs(source.lastVerifiedAt);
  const staleWindow =
    source.impactLevel === IMPACT_LEVELS.HIGH
      ? Math.min(Number(source.staleAfterDays) || DEFAULT_STALE_AFTER_DAYS, HIGH_IMPACT_STALE_AFTER_DAYS)
      : Number(source.staleAfterDays) || DEFAULT_STALE_AFTER_DAYS;

  let ageDays = null;
  if (verifiedMs === null || refMs === null) {
    reasons.push('MISSING_VERIFICATION_DATE');
  } else {
    ageDays = Math.floor((refMs - verifiedMs) / MS_PER_DAY);
    if (ageDays > staleWindow) {
      reasons.push('STALE_VERIFICATION_WINDOW');
    }
  }

  if (!canonicalUrl) reasons.push('INVALID_CANONICAL_URL');
  if (source.linkHealth === LINK_HEALTH_STATUS.UNREACHABLE || source.linkHealth === LINK_HEALTH_STATUS.STALE_LINK) {
    reasons.push(`LINK_${source.linkHealth}`);
  }
  if (Array.isArray(source.conflictsWith) && source.conflictsWith.length > 0) {
    reasons.push('CONFLICTING_SOURCES');
  }
  if (source.reviewerStatus !== REVIEWER_STATUSES.REVIEWED_APPROVED) {
    reasons.push(`REVIEWER_${source.reviewerStatus || 'UNREVIEWED'}`);
  }

  let status = FRESHNESS_STATUS.FRESH;
  if (reasons.includes('CONFLICTING_SOURCES')) {
    status = FRESHNESS_STATUS.CONFLICTING;
  } else if (reasons.some((r) => r.startsWith('LINK_'))) {
    status = FRESHNESS_STATUS.UNREACHABLE;
  } else if (reasons.includes('STALE_VERIFICATION_WINDOW') || reasons.includes('MISSING_VERIFICATION_DATE')) {
    status = FRESHNESS_STATUS.STALE;
  } else if (reasons.some((r) => r.startsWith('REVIEWER_'))) {
    status = FRESHNESS_STATUS.PENDING_REVIEW;
  } else if (ageDays !== null && staleWindow - ageDays <= EXPIRING_SOON_WINDOW_DAYS) {
    status = FRESHNESS_STATUS.EXPIRING_SOON;
  }

  const suppressed =
    status === FRESHNESS_STATUS.CONFLICTING ||
    status === FRESHNESS_STATUS.STALE ||
    status === FRESHNESS_STATUS.EXPIRED ||
    status === FRESHNESS_STATUS.UNREACHABLE ||
    status === FRESHNESS_STATUS.PENDING_REVIEW ||
    status === FRESHNESS_STATUS.UNKNOWN;

  const staleWarning = suppressed
    ? `Actionable guidance withheld (${status}): check the official primary source directly before relying on this rule.`
    : status === FRESHNESS_STATUS.EXPIRING_SOON
      ? `Verification expires soon (${ageDays}/${staleWindow} days old). Re-check official portal updates.`
      : '';

  return {
    status,
    suppressed,
    reasons,
    ageDays,
    staleAfterDays: staleWindow,
    staleWarning,
    canonicalUrl,
  };
}

export function detectSourceConflicts(sources = []) {
  const conflicts = [];
  const seenPairs = new Set();
  const byId = new Map(sources.map((src) => [src.id, src]));
  for (const src of sources) {
    for (const otherId of src.conflictsWith || []) {
      const pairKey = [src.id, otherId].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      const other = byId.get(otherId) || null;
      conflicts.push({
        sourceAId: src.id,
        sourceBId: otherId,
        sourceATitle: src.title,
        sourceBTitle: other?.title || otherId,
        reason: src.reviewerNotes?.[0] || 'Conflicting source notes detected; check official authority directly.',
      });
    }
  }
  return conflicts;
}

export function getSourceVersionHistory(source) {
  if (!source) return { versions: [], reviewerNotes: [] };
  const versions = [...(source.versionHistory || [])].sort((a, b) =>
    String(b.verifiedAt || '').localeCompare(String(a.verifiedAt || ''))
  );
  return {
    versions,
    reviewerNotes: [...(source.reviewerNotes || [])],
  };
}

/**
 * Stateful, append-only source review workflow store for maintainer review notes & re-verification.
 */
export class OverseasTaxReviewStore {
  constructor(initialRegistry = SOURCE_REGISTRY) {
    this.sources = deepClone(initialRegistry);
    this.auditTrail = [];
  }

  getSource(sourceId) {
    return this.sources[sourceId] ? deepClone(this.sources[sourceId]) : null;
  }

  getAllSources() {
    return deepClone(this.sources);
  }

  appendReviewerNote({ sourceId, reviewerRole, note, timestamp = DEFAULT_REFERENCE_DATE }) {
    if (!ALLOWED_REVIEWER_ROLES.includes(reviewerRole)) {
      throw new Error(`Unauthorized reviewer role: ${reviewerRole}`);
    }
    const source = this.sources[sourceId];
    if (!source) throw new Error(`Unknown sourceId: ${sourceId}`);
    const cleanNote = String(note || '').trim();
    if (!cleanNote) throw new Error('Reviewer note cannot be empty.');
    const pii = validateNoCredentialsOrSensitiveData({ note: cleanNote });
    if (!pii.valid) throw new Error(`Sensitive data rejected in reviewer note: ${pii.violations.join(', ')}`);

    source.reviewerNotes = [...(source.reviewerNotes || []), cleanNote];
    this.auditTrail.push({
      action: 'APPEND_REVIEWER_NOTE',
      sourceId,
      reviewerRole,
      timestamp,
    });
    return deepClone(source);
  }

  markSourceReverified({
    sourceId,
    reviewerRole,
    verifiedAt,
    version,
    summary,
    clearConflicts = false,
  }) {
    if (!ALLOWED_REVIEWER_ROLES.includes(reviewerRole)) {
      throw new Error(`Unauthorized reviewer role: ${reviewerRole}`);
    }
    const source = this.sources[sourceId];
    if (!source) throw new Error(`Unknown sourceId: ${sourceId}`);
    if (parseIsoDateUtcMs(verifiedAt) === null) throw new Error('Invalid verifiedAt ISO date.');
    const cleanSummary = String(summary || '').trim();
    if (!cleanSummary) throw new Error('Verification summary is required.');
    const pii = validateNoCredentialsOrSensitiveData({ summary: cleanSummary });
    if (!pii.valid) throw new Error(`Sensitive data rejected: ${pii.violations.join(', ')}`);

    source.lastVerifiedAt = verifiedAt;
    source.linkHealth = LINK_HEALTH_STATUS.LIVE;
    source.reviewerStatus = REVIEWER_STATUSES.REVIEWED_APPROVED;
    if (clearConflicts) source.conflictsWith = [];
    source.versionHistory = [
      ...(source.versionHistory || []),
      {
        version: version || `${(source.versionHistory?.length || 0) + 1}.0.0`,
        verifiedAt,
        effectiveDate: source.effectiveDate,
        summary: cleanSummary,
      },
    ];
    this.auditTrail.push({
      action: 'MARK_SOURCE_REVERIFIED',
      sourceId,
      reviewerRole,
      timestamp: verifiedAt,
    });
    return deepClone(source);
  }
}

/**
 * Resolves country-pair guidance, 4-layer separation, decision paths, and explicit edge states.
 */
export function routeTaxResidencyNavigator({
  pairId = 'IN-US',
  destinationCountry = null,
  stateCode = 'NONE',
  taxCategory = TAX_CATEGORIES.ALL_CATEGORIES,
  financialYear = FINANCIAL_YEAR_OPTIONS[0].id,
  indiaPresenceBand = 'UNSURE',
  destinationPresenceBand = 'UNSURE',
  indiaDaysInput = '',
  destinationDaysInput = '',
  tieBreakerUncertain = false,
  searchQuery = '',
  isOnline = true,
  referenceDate = DEFAULT_REFERENCE_DATE,
  sourceRegistry = SOURCE_REGISTRY,
  errorMessage = '',
} = {}) {
  const resolvedPairId = destinationCountry
    ? `IN-${String(destinationCountry).trim().toUpperCase()}`
    : String(pairId || 'IN-US').trim().toUpperCase();

  const knownPair = COUNTRY_PAIR_MODELS[resolvedPairId];
  const pairModel = knownPair || {
    ...COUNTRY_PAIR_MODELS['IN-XX'],
    id: /^IN-[A-Z]{2}$/.test(resolvedPairId) ? resolvedPairId : 'IN-XX',
    destinationCountry: resolvedPairId.replace(/^IN-/, '') || 'XX',
    destinationName: `Unmapped Jurisdiction (${resolvedPairId.replace(/^IN-/, '') || 'XX'})`,
  };

  const stateModel = INDIAN_STATE_MODELS[stateCode] || INDIAN_STATE_MODELS.XX_STATE;
  const fyModel = FINANCIAL_YEAR_OPTIONS.find((fy) => fy.id === financialYear) || FINANCIAL_YEAR_OPTIONS[0];
  const indiaBand = INDIA_PRESENCE_BANDS.find((b) => b.id === indiaPresenceBand) || INDIA_PRESENCE_BANDS[4];
  const destBand =
    DESTINATION_PRESENCE_BANDS.find((b) => b.id === destinationPresenceBand) || DESTINATION_PRESENCE_BANDS[3];
  const dayValidation = validateResidencyDayPrompts({
    indiaDays: indiaDaysInput,
    destinationDays: destinationDaysInput,
  });

  if (errorMessage) {
    return {
      schemaVersion: SCHEMA_VERSION,
      workflowState: WORKFLOW_STATES.ERROR,
      statusBanner: errorMessage,
      isOnline: Boolean(isOnline),
      pairModel,
      stateModel,
      fyModel,
      residencyPromptGuidance: {
        disclaimer:
          'Workspace error active; residency-day prompt guidance will resume once recovered.',
        indiaPrompt: indiaBand.promptSummary,
        destinationPrompt: destBand.promptSummary,
        dayInputsRecorded: {
          indiaDays: dayValidation.indiaDays,
          destinationDays: dayValidation.destinationDays,
        },
        needsTieBreakerEscalation: false,
      },
      dayValidation,
      layers: {
        indianCentralRules: [],
        indianStateProcedures: [],
        destinationCountryLaw: [],
        privateProviderPolicies: [],
      },
      pathwayBreakdown: {
        authenticationPathways: [],
        filingRequirements: [],
        professionalAdvice: [],
      },
      conflicts: [],
      uncertaintyFlags: ['NAVIGATION_ERROR'],
      checklists: [],
      ftcDocumentation: FTC_DOCUMENTATION_ITEMS,
      escalationTriggers: ESCALATION_TRIGGERS,
      timelineTemplates: TIMELINE_MILESTONE_TEMPLATES,
      glossary: GLOSSARY_ITEMS,
      evidenceCatalog: Object.values(EVIDENCE_MODELS),
      liabilityCalculation: null,
      residencyConclusion: null,
      eligibilityGuarantee: false,
      claimsToFileReturns: false,
      nonDeterminationNotice: NON_DETERMINATION_NOTICE,
      nonFilingNotice: NON_FILING_BOUNDARY_NOTICE,
      privacyNotice: PRIVACY_MINIMISATION_NOTICE,
    };
  }

  const normalizedQuery = String(searchQuery || '').trim().toLowerCase();
  const isUnsupportedCountry = pairModel.supportStatus === SUPPORT_STATUS.UNSUPPORTED;

  const pairSources = Object.values(sourceRegistry).filter((src) =>
    (src.countryPairIds || []).includes(isUnsupportedCountry ? 'IN-XX' : pairModel.id)
  );
  const conflicts = detectSourceConflicts(pairSources);

  const decorateRule = (rule) => {
    const source = sourceRegistry[rule.sourceId] || null;
    const authority = AUTHORITY_MODELS[rule.authorityId] || null;
    const freshness = evaluateSourceFreshness(source, { referenceDate });
    return {
      ...rule,
      sourceCitation: source,
      authority,
      freshness,
      suppressed: freshness.suppressed,
      pathwayMeta: PATHWAY_TYPE_LABELS[rule.pathwayType],
    };
  };

  const matchesCategoryAndSearch = (rule) => {
    const matchesCat =
      taxCategory === TAX_CATEGORIES.ALL_CATEGORIES || (rule.taxCategoryIds || []).includes(taxCategory);
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    const haystack = [
      rule.title,
      rule.plainLanguage,
      rule.statutoryDetail,
      rule.actionableGuidance,
      rule.authority?.name || '',
      rule.sourceCitation?.issuingAuthority || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const candidateRules = TAX_RULE_ITEMS.filter((rule) => {
    if (rule.layer === RULE_LAYERS.DESTINATION_COUNTRY_LAW) {
      if (isUnsupportedCountry) return false;
      return (rule.countryPairIds || []).includes(pairModel.id);
    }
    if (rule.layer === RULE_LAYERS.INDIAN_STATE_PROCEDURES) {
      if (stateModel.code === 'NONE') return true;
      if (!stateModel.supported) return false;
      return rule.stateCode === stateModel.code;
    }
    return (rule.countryPairIds || []).includes(isUnsupportedCountry ? 'IN-XX' : pairModel.id);
  })
    .map(decorateRule)
    .filter(matchesCategoryAndSearch);

  const layers = {
    indianCentralRules: candidateRules.filter((r) => r.layer === RULE_LAYERS.INDIAN_CENTRAL_RULES),
    indianStateProcedures: candidateRules.filter((r) => r.layer === RULE_LAYERS.INDIAN_STATE_PROCEDURES),
    destinationCountryLaw: candidateRules.filter((r) => r.layer === RULE_LAYERS.DESTINATION_COUNTRY_LAW),
    privateProviderPolicies: candidateRules.filter((r) => r.layer === RULE_LAYERS.PRIVATE_PROVIDER_POLICIES),
  };

  const pathwayBreakdown = {
    authenticationPathways: candidateRules.filter((r) => r.pathwayType === PATHWAY_TYPES.AUTHENTICATION_PATHWAY),
    filingRequirements: candidateRules.filter((r) => r.pathwayType === PATHWAY_TYPES.FILING_REQUIREMENT),
    professionalAdvice: candidateRules.filter((r) => r.pathwayType === PATHWAY_TYPES.PROFESSIONAL_ADVICE),
  };

  const hasConflictingRules =
    conflicts.length > 0 || candidateRules.some((r) => r.freshness.status === FRESHNESS_STATUS.CONFLICTING);
  const hasStaleRules = candidateRules.some((r) => r.freshness.status === FRESHNESS_STATUS.STALE || r.freshness.status === FRESHNESS_STATUS.UNREACHABLE);
  const hasPendingReview = candidateRules.some((r) => r.freshness.status === FRESHNESS_STATUS.PENDING_REVIEW);
  const totalRules = candidateRules.length;

  let workflowState = WORKFLOW_STATES.READY;
  let statusBanner = `Verified country-pair guidance ready for ${pairModel.label}.`;

  if (!isOnline) {
    workflowState = WORKFLOW_STATES.OFFLINE_CACHED;
    statusBanner =
      'Offline mode: cached reference pack and local checklists remain usable. External official tax portal links require internet access.';
  } else if (isUnsupportedCountry) {
    workflowState = WORKFLOW_STATES.UNSUPPORTED_COUNTRY;
    statusBanner =
      'Unsupported destination jurisdiction: no destination-specific rules are fabricated. Review CBDT DTAA / Section 91 portals and consult a qualified cross-border tax professional.';
  } else if (hasConflictingRules) {
    workflowState = WORKFLOW_STATES.CONFLICTING_SOURCES;
    statusBanner =
      'Conflicting sources detected for this corridor: actionable interpretation is suppressed. Verify directly with the issuing authority or qualified tax counsel.';
  } else if (hasStaleRules) {
    workflowState = WORKFLOW_STATES.STALE_CONTENT;
    statusBanner =
      'Stale verification warning: one or more rules exceed the freshness window and are withheld pending human re-verification.';
  } else if (hasPendingReview) {
    workflowState = WORKFLOW_STATES.PENDING_HUMAN_REVIEW;
    statusBanner =
      'Pending human review: one or more rule records await reviewer approval before actionable display.';
  } else if (totalRules === 0) {
    workflowState = WORKFLOW_STATES.EMPTY;
    statusBanner = 'No rules match the current search query and category filter. Clear filters to view all layers.';
  }

  const uncertaintyFlags = [];
  if (fyModel.transitionalFlag) uncertaintyFlags.push('TRANSITIONAL_TAX_YEAR_CHECK');
  if (indiaBand.isUncertain) uncertaintyFlags.push('INDIA_DAY_BAND_REQUIRES_STATUTORY_CHECK');
  if (destBand.isUncertain) uncertaintyFlags.push('DESTINATION_DAY_BAND_REQUIRES_STATUTORY_CHECK');
  if (tieBreakerUncertain) uncertaintyFlags.push('ARTICLE_4_TIE_BREAKER_ESCALATION');
  if (isUnsupportedCountry) uncertaintyFlags.push('UNSUPPORTED_DESTINATION_CORRIDOR');
  if (!stateModel.supported) uncertaintyFlags.push('UNSUPPORTED_INDIAN_STATE_PORTAL');
  if (hasConflictingRules) uncertaintyFlags.push('CONFLICTING_SOURCES_SUPPRESSED');
  if (hasStaleRules) uncertaintyFlags.push('STALE_SOURCES_SUPPRESSED');

  const relevantChecklist = INCOME_CHECKLIST_ITEMS.filter(
    (item) => taxCategory === TAX_CATEGORIES.ALL_CATEGORIES || item.category === taxCategory
  );

  const residencyPromptGuidance = {
    disclaimer:
      'These prompts identify which statutory questions to check. They NEVER determine ROR/RNOR/NR status, calculate tax liability, or assert treaty relief.',
    indiaPrompt: indiaBand.promptSummary,
    destinationPrompt: destBand.promptSummary,
    dayInputsRecorded: {
      indiaDays: dayValidation.indiaDays,
      destinationDays: dayValidation.destinationDays,
    },
    needsTieBreakerEscalation:
      tieBreakerUncertain ||
      (indiaBand.id === '182_OR_MORE' && destBand.id === '183_OR_MORE') ||
      pairModel.id === 'IN-AE',
  };

  return {
    schemaVersion: SCHEMA_VERSION,
    workflowState,
    statusBanner,
    isOnline: Boolean(isOnline),
    referenceDate,
    pairModel,
    stateModel,
    fyModel,
    taxCategoryModel:
      taxCategory === TAX_CATEGORIES.ALL_CATEGORIES ? null : TAX_CATEGORY_MODELS[taxCategory] || null,
    residencyPromptGuidance,
    dayValidation,
    layers,
    pathwayBreakdown,
    conflicts,
    uncertaintyFlags,
    checklists: relevantChecklist,
    ftcDocumentation: FTC_DOCUMENTATION_ITEMS,
    escalationTriggers: ESCALATION_TRIGGERS,
    timelineTemplates: TIMELINE_MILESTONE_TEMPLATES,
    glossary: GLOSSARY_ITEMS,
    evidenceCatalog: Object.values(EVIDENCE_MODELS),
    liabilityCalculation: null,
    residencyConclusion: null,
    eligibilityGuarantee: false,
    claimsToFileReturns: false,
    nonDeterminationNotice: NON_DETERMINATION_NOTICE,
    nonFilingNotice: NON_FILING_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_MINIMISATION_NOTICE,
  };
}

/**
 * Builds a sanitized, non-PII exportable preparation timeline and checklist package.
 */
export function buildExportableTimeline({
  routedResult,
  checklistProgress = {},
  evidenceStatuses = {},
  customMilestones = [],
  prepNotes = '',
} = {}) {
  const piiCheck = validateNoCredentialsOrSensitiveData({
    prepNotes,
    customMilestones,
  });
  if (!piiCheck.valid) {
    throw new Error(`Export blocked due to sensitive personal or credential patterns: ${piiCheck.violations.join(', ')}`);
  }

  const allRules = [
    ...(routedResult?.layers?.indianCentralRules || []),
    ...(routedResult?.layers?.indianStateProcedures || []),
    ...(routedResult?.layers?.destinationCountryLaw || []),
    ...(routedResult?.layers?.privateProviderPolicies || []),
  ];

  const uniqueSources = [];
  const seenSourceIds = new Set();
  for (const rule of allRules) {
    if (!rule.sourceCitation || seenSourceIds.has(rule.sourceCitation.id)) continue;
    seenSourceIds.add(rule.sourceCitation.id);
    uniqueSources.push({
      id: rule.sourceCitation.id,
      title: rule.sourceCitation.title,
      issuingAuthority: rule.sourceCitation.issuingAuthority,
      layer: rule.layer,
      effectiveDate: rule.sourceCitation.effectiveDate,
      lastVerifiedAt: rule.sourceCitation.lastVerifiedAt,
      freshnessStatus: rule.freshness.status,
      suppressed: rule.freshness.suppressed,
      canonicalUrl: rule.freshness.canonicalUrl,
    });
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    pairId: routedResult?.pairModel?.id || 'IN-US',
    destinationName: routedResult?.pairModel?.destinationName || 'Unknown',
    stateCode: routedResult?.stateModel?.code || 'NONE',
    financialYear: routedResult?.fyModel?.id || FINANCIAL_YEAR_OPTIONS[0].id,
    workflowState: routedResult?.workflowState || WORKFLOW_STATES.READY,
    uncertaintyFlags: routedResult?.uncertaintyFlags || [],
    residencyDayPrompts: routedResult?.residencyPromptGuidance || null,
    checklist: (routedResult?.checklists || []).map((item) => ({
      id: item.id,
      title: item.title,
      pathwayType: item.pathwayType,
      completed: Boolean(checklistProgress[item.id]),
    })),
    evidenceStatusSummary: (routedResult?.evidenceCatalog || []).map((ev) => ({
      id: ev.id,
      title: ev.title,
      status: evidenceStatuses[ev.id] || EVIDENCE_STATUS.NOT_STARTED,
    })),
    timelineMilestones: [
      ...(routedResult?.timelineTemplates || []).map((tpl) => ({
        id: tpl.id,
        phase: tpl.phase,
        title: tpl.title,
        timingGuidance: tpl.timingGuidance,
        authorityRef: tpl.authorityRef,
        isCustom: false,
      })),
      ...(customMilestones || []).map((cm) => ({
        id: cm.id,
        phase: 'User Preparation Milestone',
        title: cm.title,
        timingGuidance: cm.targetWindow || 'Verify deadline on official portal',
        authorityRef: 'User note (non-binding)',
        isCustom: true,
      })),
    ],
    sourcesCited: uniqueSources,
    prepNotes: String(prepNotes || '').trim(),
    disclaimers: [NON_DETERMINATION_NOTICE, NON_FILING_BOUNDARY_NOTICE],
  };
}

export function exportTimelineMarkdown(bundle) {
  const lines = [
    `# Overseas Indian Tax Residency & DTAA Preparation Timeline (${bundle.pairId})`,
    '',
    `- **Financial Year:** ${bundle.financialYear}`,
    `- **State Context:** ${bundle.stateCode}`,
    `- **Workflow State:** ${bundle.workflowState}`,
    `- **Uncertainty Flags:** ${bundle.uncertaintyFlags.length ? bundle.uncertaintyFlags.join(', ') : 'None'}`,
    '',
    '## Important Guardrails',
    ...bundle.disclaimers.map((d) => `- ${d}`),
    '',
    '## Preparation Checklist',
    ...bundle.checklist.map((item) => `- [${item.completed ? 'x' : ' '}] ${item.title} (${item.pathwayType})`),
    '',
    '## Exportable Compliance & Documentation Timeline',
    ...bundle.timelineMilestones.map(
      (m) => `- **${m.phase}**: ${m.title} — _${m.timingGuidance}_ (${m.authorityRef})`
    ),
    '',
    '## Cited Official Sources',
    ...bundle.sourcesCited.map(
      (s) =>
        `- **${s.title}** (${s.issuingAuthority} · Verified: ${s.lastVerifiedAt} · ${s.suppressed ? 'SUPPRESSED' : s.freshnessStatus}): ${s.canonicalUrl || 'Unavailable'}`
    ),
  ];
  if (bundle.prepNotes) {
    lines.push('', '## Minimised Preparation Notes', bundle.prepNotes);
  }
  return `${lines.join('\n')}\n`;
}

export function exportTimelineJson(bundle) {
  return JSON.stringify(bundle, null, 2);
}

export function buildPrintableChecklistSummary(bundle) {
  return exportTimelineMarkdown(bundle);
}

/**
 * Allows only non-sensitive UI routing keys in public URLs.
 */
export function sanitizePublicUrlParams(rawParams = {}) {
  const safe = {};
  if (!rawParams || typeof rawParams !== 'object') return safe;
  for (const [key, value] of Object.entries(rawParams)) {
    if (!SAFE_URL_QUERY_KEYS.has(key)) continue;
    const str = String(value ?? '').trim();
    if (!str) continue;
    if (key === 'pair' && /^IN-[A-Z]{2}$/.test(str)) safe.pair = str;
    else if (key === 'state' && INDIAN_STATE_MODELS[str]) safe.state = str;
    else if (key === 'cat' && Object.values(TAX_CATEGORIES).includes(str)) safe.cat = str;
    else if (key === 'fy' && FINANCIAL_YEAR_OPTIONS.some((f) => f.id === str)) safe.fy = str;
    else if (key === 'lowBw' && (str === '1' || str === 'true')) safe.lowBw = '1';
    else if (key === 'plain' && (str === '0' || str === '1' || str === 'true' || str === 'false')) {
      safe.plain = str === '0' || str === 'false' ? '0' : '1';
    } else if (key === 'tab' && VALID_TABS.has(str)) safe.tab = str;
  }
  return safe;
}

export function buildPublicShareUrlQueryString(rawParams = {}) {
  const safe = sanitizePublicUrlParams(rawParams);
  const search = new URLSearchParams(safe);
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}

export function buildSafeAuditMetadata(event = {}) {
  const candidate = {
    action: String(event.action || 'NAVIGATOR_VIEW').slice(0, 64),
    pairId: /^IN-[A-Z]{2}$/.test(String(event.pairId || '')) ? event.pairId : 'IN-XX',
    stateCode: INDIAN_STATE_MODELS[event.stateCode] ? event.stateCode : 'NONE',
    taxCategory: Object.values(TAX_CATEGORIES).includes(event.taxCategory)
      ? event.taxCategory
      : TAX_CATEGORIES.ALL_CATEGORIES,
    workflowState: Object.values(WORKFLOW_STATES).includes(event.workflowState)
      ? event.workflowState
      : WORKFLOW_STATES.READY,
    timestamp: event.timestamp || new Date().toISOString(),
  };
  const check = validateNoCredentialsOrSensitiveData(candidate);
  if (!check.valid) {
    throw new Error('Audit metadata violated privacy policy.');
  }
  return candidate;
}

export function createShareGrant({
  scope = SHARE_SCOPES.CHECKLIST_ONLY,
  ttlHours = 24,
  now = new Date().toISOString(),
  grantId = `tax_shr_${Date.now()}`,
} = {}) {
  if (!Object.values(SHARE_SCOPES).includes(scope)) {
    throw new Error(`Invalid share scope: ${scope}`);
  }
  const boundedHours = Math.max(1, Math.min(168, Number(ttlHours) || 24));
  const issuedMs = parseIsoDateUtcMs(now) ?? Date.now();
  return {
    id: String(grantId),
    scope,
    issuedAt: new Date(issuedMs).toISOString(),
    expiresAt: new Date(issuedMs + boundedHours * 60 * 60 * 1000).toISOString(),
    revokedAt: null,
    status: SHARE_GRANT_STATUS.ACTIVE,
  };
}

export function evaluateShareGrantAccess(grant, now = new Date().toISOString()) {
  if (!grant) return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED };
  if (grant.revokedAt || grant.status === SHARE_GRANT_STATUS.REVOKED) {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED };
  }
  const nowMs = parseIsoDateUtcMs(now) ?? Date.now();
  const expMs = parseIsoDateUtcMs(grant.expiresAt);
  if (expMs !== null && nowMs >= expMs) {
    return { allowed: false, status: SHARE_GRANT_STATUS.EXPIRED };
  }
  return { allowed: true, status: SHARE_GRANT_STATUS.ACTIVE };
}

export function revokeShareGrant(grants = [], grantId, now = new Date().toISOString()) {
  return grants.map((grant) =>
    grant.id === grantId
      ? {
          ...grant,
          revokedAt: now,
          status: SHARE_GRANT_STATUS.REVOKED,
        }
      : grant
  );
}
