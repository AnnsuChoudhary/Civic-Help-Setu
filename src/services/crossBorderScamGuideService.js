/**
 * Cross-Border Online Scam and Cybercrime Reporting Guide Service (#3960)
 *
 * Implements:
 * - Runtime validators for Country, Jurisdiction, IncidentCategory, Authority,
 *   Evidence, Source, WorkflowState, Consent, and UserControlledData models.
 * - Strict 3-layer channel separation: Indian Government, Destination-Country
 *   Authorities, and Private Providers (with explicit scope & no-recovery disclaimers).
 * - Urgent financial/physical safety triage separated from routine complaints.
 * - Country-aware cross-border routing with UNKNOWN origin, UNSUPPORTED country,
 *   CONFLICTING_JURISDICTION (split caller vs payment nexus), CONFLICTING_SOURCES,
 *   STALE_CONTENT, OFFLINE_CACHED, EMPTY, and ERROR state handling.
 * - Local zero-credential / zero-card / zero-remote-access-code validation.
 * - Source freshness monitoring, version history, reviewer notes, and review queue.
 * - Minimised chronology builder, printable/exportable dossier (.md/.json),
 *   opt-in revocable sharing, and sanitized URL/analytics helpers.
 */

import {
  ALLOWED_RETENTION_DAYS,
  AUTHORITATIVE_BOUNDARY_NOTICE,
  AUTHORITY_MODELS,
  CHANNEL_LAYERS,
  CONSENT_STATUS,
  COUNTRY_MODELS,
  COUNTRY_SUPPORT_STATUS,
  CROSS_BORDER_JURISDICTION_OVERVIEW,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  DEFAULT_STALE_AFTER_DAYS,
  EVIDENCE_CHECKLIST_ITEMS,
  EXPIRING_SOON_WINDOW_DAYS,
  FRESHNESS_STATUS,
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_MODELS,
  INITIAL_REVIEW_QUEUE_FIXTURES,
  JURISDICTION_CONFLICT_STATUS,
  JURISDICTION_MODELS,
  LINK_HEALTH_STATUS,
  MAX_CHRONOLOGY_ITEMS,
  MAX_NOTE_LENGTH,
  NO_SECRET_COLLECTION_NOTICE,
  RECOVERY_SCAM_WARNING,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPES,
  REVIEWER_STATUSES,
  SCAM_GLOSSARY,
  SCHEMA_VERSION,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_REGISTRY,
  URGENCY_LEVELS,
  WORKFLOW_STATES,
} from '../data/crossBorderScamGuideData.js';

export { SCHEMA_VERSION };

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'cyber_reviewer',
  'moderator',
  'admin',
]);

const SAFE_URL_QUERY_KEYS = new Set([
  'cat',
  'origin',
  'payCountry',
  'lowBw',
  'plain',
  'tab',
]);

const PROHIBITED_DATA_PATTERNS = [
  {
    code: 'OTP_OR_PIN',
    regex: /\b(?:otp|one[\s_-]*time[\s_-]*password|upi[\s_-]*pin|mpin|atm[\s_-]*pin|pin[\s_-]*code)\b(?:\s*(?:is|was|:|=|-))?\s*\d{4,8}\b/i,
  },
  {
    code: 'CVV_OR_CVC',
    regex: /\b(?:cvv|cvc|security[\s_-]*code)\b(?:\s*(?:is|was|:|=|-))?\s*\d{3,4}\b/i,
  },
  {
    code: 'FULL_CARD_NUMBER',
    regex: /\b(?:\d{4}[\s-]?){3}\d{1,7}\b/,
  },
  {
    code: 'PASSWORD_OR_SECRET',
    regex: /\b(?:password|passcode|netbanking[\s_-]*pwd|secret[\s_-]*key|seed[\s_-]*phrase)\b(?:\s*(?:is|was|:|=|-))\s*\S+/i,
  },
  {
    code: 'REMOTE_ACCESS_CODE',
    regex: /(?:\b(?:anydesk|teamviewer|rustdesk|quicksupport|ultraviewer)\b[\s\w:#=-]{0,20}(?:\d[\s-]?){6,12}|\bremote[\s_-]*access[\s_-]*(?:id|code|pin|password)\s*(?:is|:|=|-)?\s*(?:[A-Za-z0-9][\s-]?){4,16})/i,
  },
  {
    code: 'JWT_OR_BEARER',
    regex: /(?:bearer\s+[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+|eyJ[A-Za-z0-9\-_=]{8,}\.[A-Za-z0-9\-_=]+)/i,
  },
  {
    code: 'AADHAAR',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/,
  },
  {
    code: 'PAN',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/,
  },
  {
    code: 'PASSPORT_NUMBER',
    regex: /\b(?:passport|visa)\s*(?:no|number|#|is|:|=)?\s*[A-Z]{1,2}\d{6,9}\b/i,
  },
  {
    code: 'VOTER_ID',
    regex: /\b[A-Z]{3}\d{7}\b/,
  },
  {
    code: 'PHONE_NUMBER',
    regex: /(?:\+91[\s-]?)?[6-9]\d{9}\b/,
  },
  {
    code: 'EMAIL_ADDRESS',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  },
  {
    code: 'IFSC_OR_BANK',
    regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/,
  },
  {
    code: 'DOCUMENT_SCAN_BASE64',
    regex: /data:(?:image|application)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/i,
  },
];

const PROHIBITED_FIELD_NAMES = new Set([
  'otp',
  'pin',
  'mpin',
  'upipin',
  'cvv',
  'cvc',
  'password',
  'passcode',
  'cardnumber',
  'debitcard',
  'creditcard',
  'remoteaccesscode',
  'anydeskid',
  'teamviewerid',
  'rustdeskid',
  'aadhaar',
  'aadhar',
  'pan',
  'passport',
  'passportnumber',
  'phone',
  'mobile',
  'email',
  'ifsc',
  'bankaccount',
  'seedphrase',
  'token',
  'documentscan',
  'idscan',
  'filedata',
]);

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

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

export function parseIsoDateToUtcMs(dateValue) {
  if (!dateValue || typeof dateValue !== 'string') return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())
    ? `${dateValue.trim()}T00:00:00.000Z`
    : dateValue.trim();
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

function isValidIsoDateString(value) {
  return typeof value === 'string' && parseIsoDateToUtcMs(value) !== null;
}

function collectStringsAndKeys(value, outStrings, outKeys, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return;
  if (typeof value === 'string') {
    if (value.trim()) outStrings.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStringsAndKeys(item, outStrings, outKeys, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const [key, val] of Object.entries(value)) {
      const normalized = String(key).toLowerCase().replace(/[^a-z]/g, '');
      if (
        PROHIBITED_FIELD_NAMES.has(normalized) &&
        val !== null &&
        val !== undefined &&
        String(val).trim() !== ''
      ) {
        outKeys.push(key);
      }
      collectStringsAndKeys(val, outStrings, outKeys, depth + 1);
    }
  }
}

export function validateNoProhibitedSecretsOrPII(input) {
  const strings = [];
  const prohibitedKeys = [];
  collectStringsAndKeys(input, strings, prohibitedKeys);

  const violations = new Set(prohibitedKeys.map((k) => `PROHIBITED_FIELD:${k}`));
  for (const text of strings) {
    for (const pattern of PROHIBITED_DATA_PATTERNS) {
      if (pattern.regex.test(text)) {
        violations.add(pattern.code);
      }
    }
  }
  return {
    safe: violations.size === 0,
    valid: violations.size === 0,
    violations: [...violations],
  };
}

// Runtime Model Validators

export function validateCountryModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['CountryModel must be an object'] };
  }
  if (!model.code || typeof model.code !== 'string') errors.push('CountryModel.code is required');
  if (!model.name || typeof model.name !== 'string') errors.push('CountryModel.name is required');
  if (!Object.values(COUNTRY_SUPPORT_STATUS).includes(model.supportStatus)) {
    errors.push('CountryModel.supportStatus invalid');
  }
  if (!model.portalDisclaimer || typeof model.portalDisclaimer !== 'string') {
    errors.push('CountryModel.portalDisclaimer is required');
  }
  if (!Array.isArray(model.supportedCategories)) {
    errors.push('CountryModel.supportedCategories must be an array');
  }
  return { valid: errors.length === 0, errors };
}

export function validateJurisdictionModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['JurisdictionModel must be an object'] };
  }
  if (!model.id || typeof model.id !== 'string') errors.push('JurisdictionModel.id is required');
  if (!model.name || typeof model.name !== 'string') errors.push('JurisdictionModel.name is required');
  if (!Object.values(CHANNEL_LAYERS).includes(model.layer)) {
    errors.push('JurisdictionModel.layer invalid');
  }
  if (!model.filingBoundary || typeof model.filingBoundary !== 'string') {
    errors.push('JurisdictionModel.filingBoundary is required');
  }
  if (model.recoveryGuarantee !== false) {
    errors.push('JurisdictionModel.recoveryGuarantee must be false');
  }
  return { valid: errors.length === 0, errors };
}

export function validateIncidentCategoryModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['IncidentCategoryModel must be an object'] };
  }
  if (!Object.values(INCIDENT_CATEGORIES).includes(model.id)) {
    errors.push('IncidentCategoryModel.id invalid');
  }
  if (!model.title || !model.plainLanguageTitle) {
    errors.push('IncidentCategoryModel requires title and plainLanguageTitle');
  }
  if (!Object.values(URGENCY_LEVELS).includes(model.defaultUrgency)) {
    errors.push('IncidentCategoryModel.defaultUrgency invalid');
  }
  if (!Array.isArray(model.keyEvidenceIds) || model.keyEvidenceIds.length === 0) {
    errors.push('IncidentCategoryModel.keyEvidenceIds must be non-empty');
  }
  if (!model.noCredentialReminder) errors.push('IncidentCategoryModel.noCredentialReminder is required');
  return { valid: errors.length === 0, errors };
}

export function validateAuthorityModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['AuthorityModel must be an object'] };
  }
  if (!model.id || !model.name) errors.push('AuthorityModel id and name required');
  if (!Object.values(CHANNEL_LAYERS).includes(model.layer)) {
    errors.push('AuthorityModel.layer invalid');
  }
  if (!safeHttpUrl(model.onlinePortalUrl)) {
    errors.push('AuthorityModel.onlinePortalUrl must be valid http/https');
  }
  if (!model.limitations || !model.recoveryDisclaimer) {
    errors.push('AuthorityModel must specify limitations and recoveryDisclaimer');
  }
  if (!model.sourceId) errors.push('AuthorityModel.sourceId is required');
  return { valid: errors.length === 0, errors };
}

export function validateEvidenceModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['EvidenceModel must be an object'] };
  }
  if (!model.id || !model.label || !model.plainLanguageLabel) {
    errors.push('EvidenceModel requires id, label, and plainLanguageLabel');
  }
  if (!Array.isArray(model.categoryIds) || model.categoryIds.length === 0) {
    errors.push('EvidenceModel.categoryIds must be non-empty');
  }
  if (!model.neverIncludeWarning) errors.push('EvidenceModel.neverIncludeWarning is required');
  return { valid: errors.length === 0, errors };
}

export function validateSourceModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['SourceModel must be an object'] };
  }
  if (!model.id || !model.title || !model.issuingAuthorityName) {
    errors.push('SourceModel requires id, title, and issuingAuthorityName');
  }
  if (!safeHttpUrl(model.canonicalUrl)) {
    errors.push('SourceModel.canonicalUrl must be a valid http/https URL');
  }
  if (!isValidIsoDateString(model.effectiveDate)) {
    errors.push('SourceModel.effectiveDate must be valid ISO date');
  }
  if (!isValidIsoDateString(model.lastCheckedAt) || !isValidIsoDateString(model.lastVerifiedAt)) {
    errors.push('SourceModel.lastCheckedAt and lastVerifiedAt must be valid ISO dates');
  }
  if (!Object.values(LINK_HEALTH_STATUS).includes(model.linkHealth)) {
    errors.push('SourceModel.linkHealth invalid');
  }
  if (!Object.values(REVIEWER_STATUSES).includes(model.reviewerStatus)) {
    errors.push('SourceModel.reviewerStatus invalid');
  }
  if (!Array.isArray(model.versionHistory) || model.versionHistory.length === 0) {
    errors.push('SourceModel.versionHistory must contain at least one snapshot');
  }
  if (!Array.isArray(model.reviewerNotes)) {
    errors.push('SourceModel.reviewerNotes must be an array');
  }
  return { valid: errors.length === 0, errors };
}

export function validateWorkflowStateModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['WorkflowStateModel must be an object'] };
  }
  if (!Object.values(WORKFLOW_STATES).includes(model.state)) {
    errors.push('WorkflowStateModel.state invalid');
  }
  if (!Object.values(URGENCY_LEVELS).includes(model.urgencyLevel)) {
    errors.push('WorkflowStateModel.urgencyLevel invalid');
  }
  if (typeof model.isOnline !== 'boolean') errors.push('WorkflowStateModel.isOnline must be boolean');
  if (!Object.values(JURISDICTION_CONFLICT_STATUS).includes(model.jurisdictionConflictStatus)) {
    errors.push('WorkflowStateModel.jurisdictionConflictStatus invalid');
  }
  return { valid: errors.length === 0, errors };
}

export function createDefaultConsentModel(actorScope = 'citizen_anon') {
  return {
    schemaVersion: SCHEMA_VERSION,
    actorScope,
    storageConsentGranted: false,
    shareOptIn: false,
    retentionDays: DEFAULT_RETENTION_DAYS,
    grantedAt: null,
    expiresAt: null,
    revokedAt: null,
    status: CONSENT_STATUS.NOT_GRANTED,
  };
}

export function validateConsentModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['ConsentModel must be an object'] };
  }
  if (typeof model.storageConsentGranted !== 'boolean') {
    errors.push('ConsentModel.storageConsentGranted must be boolean');
  }
  if (typeof model.shareOptIn !== 'boolean') {
    errors.push('ConsentModel.shareOptIn must be boolean');
  }
  if (!ALLOWED_RETENTION_DAYS.includes(Number(model.retentionDays))) {
    errors.push('ConsentModel.retentionDays must be 7, 30, or 90');
  }
  if (!Object.values(CONSENT_STATUS).includes(model.status)) {
    errors.push('ConsentModel.status invalid');
  }
  return { valid: errors.length === 0, errors };
}

export function evaluateConsentStatus(consent, now = new Date().toISOString()) {
  if (!consent || typeof consent !== 'object') {
    return { status: CONSENT_STATUS.NOT_GRANTED, isActive: false, isExpired: false };
  }
  if (consent.revokedAt || consent.status === CONSENT_STATUS.REVOKED) {
    return { status: CONSENT_STATUS.REVOKED, isActive: false, isExpired: false };
  }
  if (!consent.storageConsentGranted) {
    return { status: CONSENT_STATUS.NOT_GRANTED, isActive: false, isExpired: false };
  }
  const nowMs = parseIsoDateToUtcMs(now) ?? Date.now();
  const expMs = parseIsoDateToUtcMs(consent.expiresAt);
  if (expMs !== null && nowMs >= expMs) {
    return { status: CONSENT_STATUS.EXPIRED, isActive: false, isExpired: true };
  }
  return { status: CONSENT_STATUS.ACTIVE, isActive: true, isExpired: false };
}

export function createUserControlledDataModel(overrides = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    incidentCategory: overrides.incidentCategory || INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
    claimedOriginCountry: overrides.claimedOriginCountry || 'US',
    paymentDestinationCountry: overrides.paymentDestinationCountry || 'US',
    hasMoneyMoved: Boolean(overrides.hasMoneyMoved),
    hasPhysicalThreat: Boolean(overrides.hasPhysicalThreat),
    hasRemoteAccessInstalled: Boolean(overrides.hasRemoteAccessInstalled),
    checklistProgress:
      overrides.checklistProgress && typeof overrides.checklistProgress === 'object'
        ? { ...overrides.checklistProgress }
        : {},
    chronologyEntries: Array.isArray(overrides.chronologyEntries)
      ? overrides.chronologyEntries.slice(0, MAX_CHRONOLOGY_ITEMS)
      : [],
    prepNotes: typeof overrides.prepNotes === 'string' ? overrides.prepNotes.slice(0, MAX_NOTE_LENGTH) : '',
    shareGrants: Array.isArray(overrides.shareGrants) ? overrides.shareGrants : [],
    updatedAt: overrides.updatedAt || null,
  };
}

export function validateUserControlledDataModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['UserControlledDataModel must be an object'] };
  }
  if (!Object.values(INCIDENT_CATEGORIES).includes(model.incidentCategory)) {
    errors.push('Invalid incidentCategory');
  }
  if (typeof model.prepNotes === 'string' && model.prepNotes.length > MAX_NOTE_LENGTH) {
    errors.push(`prepNotes exceeds ${MAX_NOTE_LENGTH} characters`);
  }
  if (!Array.isArray(model.chronologyEntries)) {
    errors.push('chronologyEntries must be an array');
  }
  const secretCheck = validateNoProhibitedSecretsOrPII(model);
  if (!secretCheck.safe) {
    errors.push(`Prohibited sensitive data detected: ${secretCheck.violations.join(', ')}`);
  }
  return { valid: errors.length === 0, errors };
}

// Freshness & Conflict Checks

export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      freshnessStatus: FRESHNESS_STATUS.UNKNOWN,
      isStale: true,
      isExpired: false,
      isBrokenLink: true,
      hasConflict: false,
      suppressed: true,
      requiresHumanVerification: true,
      warningReasons: ['SOURCE_MISSING'],
      daysSinceVerified: null,
    };
  }

  const refMs = parseIsoDateToUtcMs(referenceDate) ?? parseIsoDateToUtcMs(DEFAULT_REFERENCE_DATE);
  const verifiedMs = parseIsoDateToUtcMs(source.lastVerifiedAt);
  const expiresMs = source.expiresAt ? parseIsoDateToUtcMs(source.expiresAt) : null;
  const staleWindowDays = Number(source.staleAfterDays) || DEFAULT_STALE_AFTER_DAYS;

  const warningReasons = [];
  let freshnessStatus = FRESHNESS_STATUS.FRESH;
  let daysSinceVerified = null;

  if (verifiedMs === null) {
    freshnessStatus = FRESHNESS_STATUS.UNKNOWN;
    warningReasons.push('UNVERIFIED_DATE');
  } else {
    daysSinceVerified = Math.floor((refMs - verifiedMs) / (24 * 60 * 60 * 1000));
    if (daysSinceVerified > staleWindowDays) {
      freshnessStatus = FRESHNESS_STATUS.STALE;
      warningReasons.push('STALE_VERIFICATION');
    } else if (daysSinceVerified >= staleWindowDays - EXPIRING_SOON_WINDOW_DAYS) {
      freshnessStatus = FRESHNESS_STATUS.EXPIRING_SOON;
    }
  }

  const isExpired = expiresMs !== null && refMs >= expiresMs;
  if (isExpired) {
    freshnessStatus = FRESHNESS_STATUS.EXPIRED;
    warningReasons.push('SOURCE_EXPIRED');
  }

  const isBrokenLink =
    source.linkHealth === LINK_HEALTH_STATUS.STALE_LINK ||
    source.linkHealth === LINK_HEALTH_STATUS.UNREACHABLE ||
    !safeHttpUrl(source.canonicalUrl);
  if (isBrokenLink) warningReasons.push(`LINK_${source.linkHealth || 'INVALID'}`);

  const hasConflict =
    (Array.isArray(source.conflictsWith) && source.conflictsWith.length > 0) ||
    source.reviewerStatus === REVIEWER_STATUSES.CONFLICT_FLAGGED;
  if (hasConflict) warningReasons.push('CONFLICTING_SOURCES');

  if (source.reviewerStatus === REVIEWER_STATUSES.PENDING_HUMAN_REVIEW) {
    warningReasons.push('PENDING_HUMAN_REVIEW');
  }
  if (source.reviewerStatus === REVIEWER_STATUSES.STALE_REVERIFY) {
    warningReasons.push('STALE_REVERIFY');
  }

  const isStale =
    freshnessStatus === FRESHNESS_STATUS.STALE ||
    freshnessStatus === FRESHNESS_STATUS.EXPIRED ||
    freshnessStatus === FRESHNESS_STATUS.UNKNOWN ||
    source.reviewerStatus === REVIEWER_STATUSES.STALE_REVERIFY;

  const suppressed =
    isStale ||
    isBrokenLink ||
    hasConflict ||
    source.reviewerStatus === REVIEWER_STATUSES.PENDING_HUMAN_REVIEW;

  return {
    freshnessStatus,
    isStale,
    isExpired,
    isBrokenLink,
    hasConflict,
    suppressed,
    requiresHumanVerification: suppressed,
    warningReasons,
    daysSinceVerified,
  };
}

export function detectSourceConflicts(sourcesMap = SOURCE_REGISTRY) {
  const conflicts = [];
  const seenPairs = new Set();

  for (const source of Object.values(sourcesMap)) {
    for (const peerId of source.conflictsWith || []) {
      const pairKey = [source.id, peerId].sort().join('::');
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      const peer = sourcesMap[peerId] || null;
      conflicts.push({
        pairKey,
        primarySourceId: source.id,
        conflictingSourceId: peerId,
        primaryUrl: safeHttpUrl(source.canonicalUrl),
        conflictingUrl: peer ? safeHttpUrl(peer.canonicalUrl) : null,
        summary:
          source.reviewerNotes?.[0]?.note ||
          'Conflicting official source rules detected; verify directly with canonical portals.',
      });
    }
  }
  return conflicts;
}

// Incident Classification & Urgent vs Routine Triage

export function classifyCrossBorderIncident({
  incidentCategory = INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
  hasMoneyMoved = false,
  hasPhysicalThreat = false,
  hasRemoteAccessInstalled = false,
} = {}) {
  const category =
    INCIDENT_CATEGORY_MODELS[incidentCategory] ||
    INCIDENT_CATEGORY_MODELS[INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD];

  let urgencyLevel = category.defaultUrgency;
  if (hasPhysicalThreat || category.id === INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION) {
    urgencyLevel = URGENCY_LEVELS.PHYSICAL_SAFETY_EMERGENCY;
  } else if (hasMoneyMoved || hasRemoteAccessInstalled) {
    urgencyLevel = URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR;
  }

  const urgentSafetyActions = [];
  const urgentFinancialActions = [];
  const routineFilingSteps = [];

  if (urgencyLevel === URGENCY_LEVELS.PHYSICAL_SAFETY_EMERGENCY || hasPhysicalThreat) {
    urgentSafetyActions.push(
      {
        id: 'act-112-safety',
        title: 'Call 112 (India Emergency) immediately if you face physical danger or acute distress',
        detail:
          'Physical safety comes before online forms. Hang up on coercion or "digital arrest" video threats. If an Indian national abroad faces immediate danger, contact the nearest Indian Mission or MEA MADAD (madad.gov.in).',
        channelId: 'auth-in-112',
      },
      {
        id: 'act-no-extortion-pay',
        title: 'Do NOT pay extortion or blackmail demands',
        detail:
          'Paying rarely stops blackmailers and typically escalates demands. Preserve threat screenshots offline without paying.',
        channelId: null,
      }
    );
  }

  if (
    urgencyLevel === URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR ||
    hasMoneyMoved ||
    hasRemoteAccessInstalled
  ) {
    urgentFinancialActions.push({
      id: 'act-1930-golden-hour',
      title: 'Call 1930 immediately (National Financial Cyber Fraud Helpline / CFCFRMS)',
      detail:
        'Call 1930 first with the exact transaction time, amount, and payment rail so banks can attempt a domestic lien freeze before funds leave Indian accounts. No recovery is guaranteed.',
      channelId: 'auth-in-1930-i4c',
    });
    urgentFinancialActions.push({
      id: 'act-bank-block',
      title: 'Call your Bank / Card Issuer on the official number printed on your physical card or official app',
      detail:
        'Block compromised cards/UPI/netbanking and obtain a written Bank Fraud Ticket / SRN. Never use phone numbers sent inside SMS/WhatsApp scam messages.',
      channelId: 'auth-priv-bank-npci',
    });
  }

  if (hasRemoteAccessInstalled) {
    urgentFinancialActions.push({
      id: 'act-isolate-device',
      title: 'Disconnect Wi-Fi/mobile data & uninstall remote-access apps (AnyDesk / TeamViewer / RustDesk)',
      detail:
        'If a scammer gained screen control or you entered credentials on a fake link, turn off internet on that device and reset banking/email passwords from a DIFFERENT clean device.',
      channelId: 'auth-in-cert-in',
    });
  }

  routineFilingSteps.push(
    {
      id: 'routine-cybercrime-portal',
      title: 'File full incident complaint & evidence packet at cybercrime.gov.in',
      detail:
        'Upload unedited screenshots, transaction receipts, and caller/platform handles directly on the official portal. Keep the generated Acknowledgement Number.',
      channelId: 'auth-in-1930-i4c',
    },
    {
      id: 'routine-chakshu',
      title: 'Report spoofed international numbers, scam calls, or impersonation SMS/WhatsApp to Chakshu',
      detail:
        'Use Sanchar Saathi Chakshu (sancharsaathi.gov.in) to flag scam numbers/handles even if no money was lost.',
      channelId: 'auth-in-dot-chakshu',
    },
    {
      id: 'routine-destination-and-platform',
      title: 'Submit destination-country tips (where verified & applicable) and platform abuse reports',
      detail:
        'File on relevant foreign authorities and payment/platform abuse forms after preserving evidence screenshots locally.',
      channelId: null,
    }
  );

  return {
    category,
    urgencyLevel,
    isUrgent: urgencyLevel !== URGENCY_LEVELS.ROUTINE_REPORTING,
    urgentActionsSeparatedFromRoutine: true,
    urgentSafetyActions,
    urgentFinancialActions,
    routineFilingSteps,
  };
}

// Country-Aware Cross-Border Jurisdiction Routing

function enrichAuthorityCard(authority, source, freshness, jurisdictionRole, plainLanguage) {
  const juris = JURISDICTION_MODELS[authority.jurisdictionId] || null;
  const canonicalUrl = safeHttpUrl(source?.canonicalUrl || authority.onlinePortalUrl);

  return {
    ...authority,
    jurisdiction: juris,
    jurisdictionRole,
    displaySummary: plainLanguage ? authority.plainLanguageSummary : authority.scopeSummary,
    canonicalUrl,
    sourceCitation: source
      ? {
          id: source.id,
          title: source.title,
          issuingAuthorityName: source.issuingAuthorityName,
          effectiveDate: source.effectiveDate,
          lastCheckedAt: source.lastCheckedAt,
          lastVerifiedAt: source.lastVerifiedAt,
          expiresAt: source.expiresAt,
          linkHealth: source.linkHealth,
          version: source.version,
          canonicalUrl,
          reviewerStatus: source.reviewerStatus,
          reviewerNotes: source.reviewerNotes || [],
          versionHistory: source.versionHistory || [],
          conflictsWith: source.conflictsWith || [],
        }
      : null,
    freshness,
    proceduralDetailsWithheld: Boolean(freshness?.suppressed),
    withheldNotice: freshness?.suppressed
      ? `Source verification notice (${freshness.warningReasons.join(', ')}): Procedural assertions are withheld pending human verification. Verify current rules directly at ${canonicalUrl || 'the official portal'}.`
      : null,
  };
}

export function routeCrossBorderScamGuidance({
  incidentCategory = INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
  claimedOriginCountry = 'US',
  paymentDestinationCountry = 'US',
  hasMoneyMoved = false,
  hasPhysicalThreat = false,
  hasRemoteAccessInstalled = false,
  searchQuery = '',
  isOnline = true,
  lowBandwidthMode = false,
  plainLanguage = true,
  referenceDate = DEFAULT_REFERENCE_DATE,
  store = null,
} = {}) {
  const sourcesMap = store ? store.getSourcesMap() : SOURCE_REGISTRY;
  const classification = classifyCrossBorderIncident({
    incidentCategory,
    hasMoneyMoved,
    hasPhysicalThreat,
    hasRemoteAccessInstalled,
  });

  const originCountryModel =
    COUNTRY_MODELS[claimedOriginCountry] || {
      code: String(claimedOriginCountry || 'XX'),
      name: String(claimedOriginCountry || 'Unknown Country'),
      region: 'Unlisted',
      supportStatus: COUNTRY_SUPPORT_STATUS.UNSUPPORTED,
      portalDisclaimer:
        'Unlisted or unsupported country code. Destination-country channels are never fabricated.',
      supportedCategories: [],
    };

  const paymentCountryModel =
    COUNTRY_MODELS[paymentDestinationCountry] || {
      code: String(paymentDestinationCountry || 'XX'),
      name: String(paymentDestinationCountry || 'Unknown Country'),
      region: 'Unlisted',
      supportStatus: COUNTRY_SUPPORT_STATUS.UNSUPPORTED,
      portalDisclaimer:
        'Unlisted or unsupported payment destination country. Destination-country channels are never fabricated.',
      supportedCategories: [],
    };

  // Determine cross-border jurisdiction status
  const originSupported = originCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.SUPPORTED ||
    originCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.PARTIAL;
  const paymentSupported = paymentCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.SUPPORTED ||
    paymentCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.PARTIAL;

  const isUnsupportedCountry =
    originCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.UNSUPPORTED ||
    paymentCountryModel.supportStatus === COUNTRY_SUPPORT_STATUS.UNSUPPORTED;

  const isUnknownOrigin =
    originCountryModel.code === 'UNKNOWN' ||
    paymentCountryModel.code === 'UNKNOWN';

  const hasSplitJurisdictionConflict =
    originSupported &&
    paymentSupported &&
    originCountryModel.code !== paymentCountryModel.code;

  let jurisdictionConflictStatus = JURISDICTION_CONFLICT_STATUS.CLEAR_INDIA_PRIMARY;
  if (hasSplitJurisdictionConflict) {
    jurisdictionConflictStatus = JURISDICTION_CONFLICT_STATUS.CONFLICTING_JURISDICTION;
  } else if (isUnsupportedCountry) {
    jurisdictionConflictStatus = JURISDICTION_CONFLICT_STATUS.UNSUPPORTED_DESTINATION;
  } else if (isUnknownOrigin) {
    jurisdictionConflictStatus = JURISDICTION_CONFLICT_STATUS.UNKNOWN_ORIGIN;
  } else if (originSupported && paymentSupported) {
    jurisdictionConflictStatus = JURISDICTION_CONFLICT_STATUS.DUAL_NEXUS_ALIGNED;
  }

  const normalizedQuery = String(searchQuery || '').trim().toLowerCase();
  const matchesQuery = (authority) => {
    if (!normalizedQuery) return true;
    const haystack = `${authority.name} ${authority.shortName} ${authority.scopeSummary} ${authority.plainLanguageSummary} ${authority.countryCode}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  // Layer 1: Indian Government Channels (always primary)
  const indianGovernmentChannels = [];
  // Layer 2: Destination-Country Official Authorities
  const destinationCountryAuthorities = [];
  // Layer 3: Private Provider Processes
  const privateProviderProcesses = [];

  const targetDestinationCodes = new Set();
  if (originSupported) targetDestinationCodes.add(originCountryModel.code);
  if (paymentSupported) targetDestinationCodes.add(paymentCountryModel.code);

  let staleSourceCount = 0;
  let conflictingSourceCount = 0;
  let suppressedSourceCount = 0;

  for (const authority of Object.values(AUTHORITY_MODELS)) {
    const source = sourcesMap[authority.sourceId] || null;
    const freshness = evaluateSourceFreshness(source, referenceDate);

    if (authority.layer === CHANNEL_LAYERS.INDIAN_GOVERNMENT) {
      const relevant =
        authority.relevantCategories.includes(classification.category.id) ||
        authority.id === 'auth-in-1930-i4c' ||
        authority.id === 'auth-in-cbi-mlat';
      if (relevant && matchesQuery(authority)) {
        if (freshness.isStale) staleSourceCount += 1;
        if (freshness.hasConflict) conflictingSourceCount += 1;
        if (freshness.suppressed) suppressedSourceCount += 1;
        indianGovernmentChannels.push(
          enrichAuthorityCard(authority, source, freshness, 'INDIA_PRIMARY_ANCHOR', plainLanguage)
        );
      }
      continue;
    }

    if (authority.layer === CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY) {
      if (!targetDestinationCodes.has(authority.countryCode)) continue;
      if (!matchesQuery(authority)) continue;
      if (freshness.isStale) staleSourceCount += 1;
      if (freshness.hasConflict) conflictingSourceCount += 1;
      if (freshness.suppressed) suppressedSourceCount += 1;

      const roles = [];
      if (authority.countryCode === originCountryModel.code) roles.push('CLAIMED_CALLER_ORIGIN');
      if (authority.countryCode === paymentCountryModel.code) roles.push('PAYMENT_DESTINATION');

      destinationCountryAuthorities.push(
        enrichAuthorityCard(
          authority,
          source,
          freshness,
          roles.join(' + ') || 'DESTINATION_NEXUS',
          plainLanguage
        )
      );
      continue;
    }

    if (authority.layer === CHANNEL_LAYERS.PRIVATE_PROVIDER) {
      if (
        (authority.relevantCategories.includes(classification.category.id) ||
          authority.id === 'auth-priv-bank-npci') &&
        matchesQuery(authority)
      ) {
        if (freshness.isStale) staleSourceCount += 1;
        if (freshness.hasConflict) conflictingSourceCount += 1;
        if (freshness.suppressed) suppressedSourceCount += 1;
        privateProviderProcesses.push(
          enrichAuthorityCard(authority, source, freshness, 'PRIVATE_COMMERCIAL_PROCESS', plainLanguage)
        );
      }
    }
  }

  // Filter Evidence Checklist
  const evidenceChecklist = EVIDENCE_CHECKLIST_ITEMS.filter((item) => {
    const matchesCat = item.categoryIds.includes(classification.category.id);
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return `${item.label} ${item.plainLanguageLabel} ${item.howToCaptureSafely}`
      .toLowerCase()
      .includes(normalizedQuery);
  }).map((item) => ({
    ...item,
    displayLabel: plainLanguage ? item.plainLanguageLabel : item.label,
  }));

  const totalChannels =
    indianGovernmentChannels.length +
    destinationCountryAuthorities.length +
    privateProviderProcesses.length;

  const statusBanners = [];
  if (!isOnline) {
    statusBanners.push({
      severity: 'warning',
      code: WORKFLOW_STATES.OFFLINE_CACHED,
      message:
        'Offline Mode: Displaying locally bundled verified official contacts, urgent triage steps, and checklists. External links require internet access when you submit on official portals.',
    });
  }
  if (classification.isUrgent) {
    statusBanners.push({
      severity: 'error',
      code: WORKFLOW_STATES.URGENT_FINANCIAL_OR_SAFETY,
      message: classification.category.urgentActionRule,
    });
  }
  if (hasSplitJurisdictionConflict) {
    statusBanners.push({
      severity: 'warning',
      code: WORKFLOW_STATES.CONFLICTING_JURISDICTION,
      message: `Cross-Border Jurisdiction Split (${originCountryModel.code} claimed origin vs ${paymentCountryModel.code} payment destination): Scammers often spoof caller origins while routing funds elsewhere. Keep India (1930 + cybercrime.gov.in) as your primary filing anchor and review both destination tracks separately below.`,
    });
  }
  if (isUnsupportedCountry) {
    statusBanners.push({
      severity: 'warning',
      code: WORKFLOW_STATES.UNSUPPORTED_COUNTRY,
      message:
        'Unsupported Destination Country: No verified foreign cybercrime portal exists in our registry for the selected unlisted country. Foreign channels are never fabricated; rely on Indian Government channels (1930 / cybercrime.gov.in) and bank fraud desks.',
    });
  }
  if (isUnknownOrigin) {
    statusBanners.push({
      severity: 'info',
      code: WORKFLOW_STATES.UNKNOWN_ORIGIN,
      message:
        'Unknown or Spoofed Caller Origin: Do not guess a destination country from a masked VoIP prefix. Anchor your complaint in India (1930, cybercrime.gov.in, Chakshu) and let your bank trace the real payment destination.',
    });
  }
  if (conflictingSourceCount > 0) {
    statusBanners.push({
      severity: 'warning',
      code: WORKFLOW_STATES.CONFLICTING_SOURCES,
      message:
        'Conflicting Official Source Guidance Detected: Disputed procedural rules are suppressed. Verify directly via the canonical official URLs listed.',
    });
  }
  if (staleSourceCount > 0) {
    statusBanners.push({
      severity: 'warning',
      code: WORKFLOW_STATES.STALE_CONTENT,
      message:
        'Stale Source Warning: One or more cached destination sources exceed the verification freshness window. Unverified procedural notes are withheld; verify on the official link.',
    });
  }
  if (totalChannels === 0 && evidenceChecklist.length === 0) {
    statusBanners.push({
      severity: 'info',
      code: WORKFLOW_STATES.EMPTY,
      message: 'No channels or checklist items matched your search filter. Clear the search box to restore verified routes.',
    });
  }

  let workflowState = WORKFLOW_STATES.READY;
  if (totalChannels === 0 && evidenceChecklist.length === 0) {
    workflowState = WORKFLOW_STATES.EMPTY;
  } else if (conflictingSourceCount > 0) {
    workflowState = WORKFLOW_STATES.CONFLICTING_SOURCES;
  } else if (staleSourceCount > 0) {
    workflowState = WORKFLOW_STATES.STALE_CONTENT;
  } else if (hasSplitJurisdictionConflict) {
    workflowState = WORKFLOW_STATES.CONFLICTING_JURISDICTION;
  } else if (isUnsupportedCountry) {
    workflowState = WORKFLOW_STATES.UNSUPPORTED_COUNTRY;
  } else if (isUnknownOrigin) {
    workflowState = WORKFLOW_STATES.UNKNOWN_ORIGIN;
  } else if (!isOnline) {
    workflowState = WORKFLOW_STATES.OFFLINE_CACHED;
  } else if (classification.isUrgent) {
    workflowState = WORKFLOW_STATES.URGENT_FINANCIAL_OR_SAFETY;
  }

  const allConflicts = detectSourceConflicts(sourcesMap);

  return {
    schemaVersion: SCHEMA_VERSION,
    referenceDate,
    isOnline: Boolean(isOnline),
    lowBandwidthMode: Boolean(lowBandwidthMode),
    plainLanguage: Boolean(plainLanguage),
    workflowState,
    workflowStateModel: {
      state: workflowState,
      urgencyLevel: classification.urgencyLevel,
      isOnline: Boolean(isOnline),
      jurisdictionConflictStatus,
      suppressedSourceCount,
      staleSourceCount,
      conflictingSourceCount,
      humanVerificationRequired: suppressedSourceCount > 0,
      statusBanners,
    },
    classification,
    originCountry: originCountryModel,
    paymentCountry: paymentCountryModel,
    jurisdictionConflictStatus,
    jurisdictionExplanation: {
      ...CROSS_BORDER_JURISDICTION_OVERVIEW,
      splitNexusActive: hasSplitJurisdictionConflict,
      unknownOriginActive: isUnknownOrigin,
      unsupportedActive: isUnsupportedCountry,
    },
    layers: {
      indianGovernmentChannels,
      destinationCountryAuthorities,
      privateProviderProcesses,
    },
    evidenceChecklist,
    glossary: SCAM_GLOSSARY,
    conflicts: allConflicts,
    statusBanners,
    notices: {
      authoritativeBoundary: AUTHORITATIVE_BOUNDARY_NOTICE,
      noSecretCollection: NO_SECRET_COLLECTION_NOTICE,
      recoveryScamWarning: RECOVERY_SCAM_WARNING,
    },
  };
}

export function safeRouteCrossBorderScamGuidance(params = {}) {
  try {
    return routeCrossBorderScamGuidance(params);
  } catch {
    return {
      schemaVersion: SCHEMA_VERSION,
      workflowState: WORKFLOW_STATES.ERROR,
      isOnline: Boolean(params.isOnline ?? true),
      lowBandwidthMode: Boolean(params.lowBandwidthMode),
      plainLanguage: Boolean(params.plainLanguage ?? true),
      statusBanners: [
        {
          severity: 'error',
          code: WORKFLOW_STATES.ERROR,
          message:
            'Unable to compute custom route view safely. Call 1930 for financial cyber fraud, 112 for physical danger, or visit cybercrime.gov.in directly.',
        },
      ],
      layers: {
        indianGovernmentChannels: [],
        destinationCountryAuthorities: [],
        privateProviderProcesses: [],
      },
      evidenceChecklist: [],
      glossary: SCAM_GLOSSARY,
      notices: {
        authoritativeBoundary: AUTHORITATIVE_BOUNDARY_NOTICE,
        noSecretCollection: NO_SECRET_COLLECTION_NOTICE,
        recoveryScamWarning: RECOVERY_SCAM_WARNING,
      },
    };
  }
}

// Chronology & Printable / Exportable Summary

export function createChronologyEntry({
  timestamp,
  layer = CHANNEL_LAYERS.INDIAN_GOVERNMENT,
  channelOrActor,
  summary,
  id,
} = {}) {
  const cleanTimestamp = String(timestamp || '').trim();
  if (!cleanTimestamp || parseIsoDateToUtcMs(cleanTimestamp) === null) {
    throw new Error('Chronology entry requires a valid date or ISO timestamp (YYYY-MM-DD or ISO-8601).');
  }
  const cleanActor = String(channelOrActor || '').trim();
  if (!cleanActor) {
    throw new Error('Chronology entry requires a channel or counterparty label (e.g., Bank Fraud Desk, 1930, Caller).');
  }
  const cleanSummary = String(summary || '').trim().slice(0, MAX_NOTE_LENGTH);
  if (!cleanSummary) {
    throw new Error('Chronology entry requires a short non-empty summary.');
  }
  if (!Object.values(CHANNEL_LAYERS).includes(layer)) {
    throw new Error('Invalid chronology layer.');
  }

  const secretCheck = validateNoProhibitedSecretsOrPII({
    channelOrActor: cleanActor,
    summary: cleanSummary,
  });
  if (!secretCheck.safe) {
    throw new Error(
      `Blocked chronology entry containing sensitive or credential data (${secretCheck.violations.join(', ')}). Never include OTPs, PINs, passwords, full card numbers, Aadhaar, PAN, phone numbers, emails, or remote-access codes.`
    );
  }

  return {
    id: id || `chr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: cleanTimestamp,
    layer,
    channelOrActor: cleanActor,
    summary: cleanSummary,
  };
}

export function sortChronologyEntries(entries = []) {
  return [...entries].sort((a, b) => {
    const aMs = parseIsoDateToUtcMs(a.timestamp) ?? 0;
    const bMs = parseIsoDateToUtcMs(b.timestamp) ?? 0;
    return aMs - bMs;
  });
}

export function buildPrintableSummary({
  routedResult,
  checklistProgress = {},
  chronologyEntries = [],
  prepNotes = '',
} = {}) {
  const secretCheck = validateNoProhibitedSecretsOrPII({
    prepNotes,
    chronologyEntries,
  });
  if (!secretCheck.safe) {
    throw new Error(
      `Export blocked due to prohibited sensitive data (${secretCheck.violations.join(', ')}).`
    );
  }

  const orderedTimeline = sortChronologyEntries(chronologyEntries);
  const checklist = (routedResult?.evidenceChecklist || []).map((item) => ({
    id: item.id,
    label: item.displayLabel || item.label,
    completed: Boolean(checklistProgress[item.id]),
    requiredForUrgentFreeze: Boolean(item.requiredForUrgentFreeze),
  }));

  const mapChannels = (arr = []) =>
    arr.map((ch) => ({
      id: ch.id,
      name: ch.name,
      layer: ch.layer,
      helplineNumber: ch.helplineNumber,
      canonicalUrl: ch.canonicalUrl,
      lastVerifiedAt: ch.sourceCitation?.lastVerifiedAt || null,
      freshnessStatus: ch.freshness?.freshnessStatus || 'UNKNOWN',
      limitations: ch.limitations,
    }));

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedNotice:
      'Self-Prepared Evidence & Reporting Guide — NOT a submitted complaint or official receipt.',
    authoritativeBoundary: AUTHORITATIVE_BOUNDARY_NOTICE,
    noRecoveryGuarantee: RECOVERY_SCAM_WARNING,
    workflowState: routedResult?.workflowState || WORKFLOW_STATES.READY,
    urgencyLevel: routedResult?.classification?.urgencyLevel || URGENCY_LEVELS.ROUTINE_REPORTING,
    incidentCategory: routedResult?.classification?.category?.title || '',
    claimedOriginCountry: routedResult?.originCountry?.code || 'UNKNOWN',
    paymentDestinationCountry: routedResult?.paymentCountry?.code || 'UNKNOWN',
    jurisdictionConflictStatus: routedResult?.jurisdictionConflictStatus || 'CLEAR_INDIA_PRIMARY',
    urgentSafetyActions: routedResult?.classification?.urgentSafetyActions || [],
    urgentFinancialActions: routedResult?.classification?.urgentFinancialActions || [],
    routineFilingSteps: routedResult?.classification?.routineFilingSteps || [],
    channels: {
      indianGovernment: mapChannels(routedResult?.layers?.indianGovernmentChannels),
      destinationAuthorities: mapChannels(routedResult?.layers?.destinationCountryAuthorities),
      privateProviders: mapChannels(routedResult?.layers?.privateProviderProcesses),
    },
    checklist,
    chronology: orderedTimeline,
    prepNotes: String(prepNotes || '').trim(),
  };
}

export function exportTimelineMarkdown(summary) {
  const lines = [
    '# Cross-Border Scam & Cybercrime Self-Prepared Reporting Guide',
    '',
    `> ${summary.authoritativeBoundary}`,
    '',
    `- **Category**: ${summary.incidentCategory}`,
    `- **Urgency**: ${summary.urgencyLevel}`,
    `- **Claimed Caller Origin**: ${summary.claimedOriginCountry}`,
    `- **Payment Destination**: ${summary.paymentDestinationCountry}`,
    `- **Jurisdiction Status**: ${summary.jurisdictionConflictStatus}`,
    '',
  ];

  if (summary.urgentSafetyActions?.length) {
    lines.push('## Immediate Physical Safety Actions');
    for (const a of summary.urgentSafetyActions) lines.push(`- **${a.title}**: ${a.detail}`);
    lines.push('');
  }
  if (summary.urgentFinancialActions?.length) {
    lines.push('## Immediate Financial Freeze Actions (Golden Hour)');
    for (const a of summary.urgentFinancialActions) lines.push(`- **${a.title}**: ${a.detail}`);
    lines.push('');
  }

  lines.push('## Official & Provider Reporting Routes');
  for (const [label, list] of [
    ['Indian Government Channels', summary.channels.indianGovernment],
    ['Destination-Country Authorities', summary.channels.destinationAuthorities],
    ['Private Provider Processes', summary.channels.privateProviders],
  ]) {
    lines.push(`### ${label}`);
    if (list.length === 0) {
      lines.push('- None listed / withheld or unsupported destination.');
    } else {
      for (const ch of list) {
        lines.push(
          `- **${ch.name}** (${ch.canonicalUrl || 'No URL'}) — Last verified: ${ch.lastVerifiedAt || 'Unknown'} [${ch.freshnessStatus}] — Limit: ${ch.limitations}`
        );
      }
    }
    lines.push('');
  }

  lines.push('## Evidence Checklist');
  for (const item of summary.checklist) {
    lines.push(`- [${item.completed ? 'x' : ' '}] ${item.label}`);
  }
  lines.push('');

  lines.push('## Incident Chronology');
  if (!summary.chronology.length) {
    lines.push('- No chronology events recorded.');
  } else {
    for (const ev of summary.chronology) {
      lines.push(`- **${ev.timestamp}** [${ev.layer}] (${ev.channelOrActor}): ${ev.summary}`);
    }
  }
  if (summary.prepNotes) {
    lines.push('', '## Minimised Preparation Notes', summary.prepNotes);
  }
  return lines.join('\n');
}

export function exportTimelineJson(summary) {
  return JSON.stringify(summary, null, 2);
}

// Public URL & Analytics Sanitization + Opt-in Revocable Share Grants

export function sanitizePublicUrlParams(params = {}) {
  const safe = {};
  for (const key of SAFE_URL_QUERY_KEYS) {
    const val = params[key];
    if (val === undefined || val === null || String(val).trim() === '') continue;
    const str = String(val).trim();
    if (!validateNoProhibitedSecretsOrPII({ [key]: str }).safe) continue;
    if (/^[A-Za-z0-9_-]{1,40}$/.test(str)) {
      safe[key] = str;
    }
  }
  return safe;
}

export function buildPublicShareQueryString(params = {}) {
  const safe = sanitizePublicUrlParams(params);
  const search = new URLSearchParams(safe);
  const str = search.toString();
  return str ? `?${str}` : '';
}

export function buildSafeAnalyticsEvent({
  action = 'VIEW',
  incidentCategory = INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
  claimedOriginCountry = 'UNKNOWN',
  paymentDestinationCountry = 'UNKNOWN',
  workflowState = WORKFLOW_STATES.READY,
  checklistCount = 0,
  chronologyCount = 0,
} = {}) {
  return {
    schemaVersion: SCHEMA_VERSION,
    action: String(action).toUpperCase().slice(0, 32),
    incidentCategory,
    claimedOriginCountry,
    paymentDestinationCountry,
    workflowState,
    checklistCount: Number(checklistCount) || 0,
    chronologyCount: Number(chronologyCount) || 0,
    containsPII: false,
    containsSensitiveEvidence: false,
  };
}

export function createShareGrant({
  scope = SHARE_SCOPES.CHECKLIST_ONLY,
  ttlHours = 24,
  now = new Date().toISOString(),
  grantId = null,
} = {}) {
  const validScope = Object.values(SHARE_SCOPES).includes(scope)
    ? scope
    : SHARE_SCOPES.CHECKLIST_ONLY;
  const boundedHours = Math.max(1, Math.min(168, Number(ttlHours) || 24));
  const nowMs = parseIsoDateToUtcMs(now) ?? Date.now();
  return {
    id: grantId || `shr_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    scope: validScope,
    ttlHours: boundedHours,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(nowMs + boundedHours * 60 * 60 * 1000).toISOString(),
    revokedAt: null,
    status: SHARE_GRANT_STATUS.ACTIVE,
  };
}

export function evaluateShareGrantAccess(grant, now = new Date().toISOString()) {
  if (!grant || typeof grant !== 'object') {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED };
  }
  if (grant.revokedAt || grant.status === SHARE_GRANT_STATUS.REVOKED) {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED };
  }
  const nowMs = parseIsoDateToUtcMs(now) ?? Date.now();
  const expMs = parseIsoDateToUtcMs(grant.expiresAt);
  if (expMs !== null && nowMs >= expMs) {
    return { allowed: false, status: SHARE_GRANT_STATUS.EXPIRED };
  }
  return { allowed: true, status: SHARE_GRANT_STATUS.ACTIVE };
}

export function revokeShareGrant(grants = [], grantId, now = new Date().toISOString()) {
  return (Array.isArray(grants) ? grants : []).map((grant) =>
    grant.id === grantId
      ? { ...grant, revokedAt: now, status: SHARE_GRANT_STATUS.REVOKED }
      : grant
  );
}

// Human Review & Source Governance Store

function bumpMinorVersion(version = '1.0.0') {
  const parts = String(version).split('.').map((n) => Number(n) || 0);
  while (parts.length < 3) parts.push(0);
  parts[1] += 1;
  parts[2] = 0;
  return parts.join('.');
}

export class CrossBorderScamSourceReviewStore {
  constructor(
    initialSources = SOURCE_REGISTRY,
    initialQueue = INITIAL_REVIEW_QUEUE_FIXTURES
  ) {
    this._sources = deepClone(initialSources);
    this._queue = deepClone(initialQueue);
  }

  getSourcesMap() {
    return deepClone(this._sources);
  }

  listSources() {
    return Object.values(this._sources).map((s) => deepClone(s));
  }

  getSource(sourceId) {
    return this._sources[sourceId] ? deepClone(this._sources[sourceId]) : null;
  }

  listReviewQueue() {
    return deepClone(this._queue);
  }

  submitSourceIssueReport({
    sourceId,
    type = REVIEW_QUEUE_TYPES.STALE_SOURCE,
    summary,
    canonicalRef = '',
    actorRole = 'citizen',
    submittedAt = DEFAULT_REFERENCE_DATE,
  } = {}) {
    if (!this._sources[sourceId]) {
      throw new Error(`Unknown sourceId: ${sourceId}`);
    }
    if (!Object.values(REVIEW_QUEUE_TYPES).includes(type)) {
      throw new Error(`Invalid review queue type: ${type}`);
    }
    const cleanSummary = String(summary || '').trim().slice(0, MAX_NOTE_LENGTH);
    if (!cleanSummary) {
      throw new Error('Issue summary is required.');
    }
    const secretCheck = validateNoProhibitedSecretsOrPII({ cleanSummary, canonicalRef });
    if (!secretCheck.safe) {
      throw new Error(`Issue report rejected: prohibited sensitive data (${secretCheck.violations.join(', ')}).`);
    }

    const dup = this._queue.find(
      (item) =>
        item.sourceId === sourceId &&
        item.type === type &&
        item.status === REVIEW_QUEUE_STATUS.PENDING
    );
    if (dup) {
      return { duplicate: true, queueItem: deepClone(dup) };
    }

    const item = {
      id: `rev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      sourceId,
      type,
      status: REVIEW_QUEUE_STATUS.PENDING,
      submittedByRole: String(actorRole || 'citizen'),
      submittedAt,
      summary: cleanSummary,
      canonicalRef: safeHttpUrl(canonicalRef) || this._sources[sourceId].canonicalUrl,
      rationale: '',
      auditHistory: [
        {
          at: submittedAt,
          actorRole: String(actorRole || 'citizen'),
          action: 'OPENED',
          note: cleanSummary,
        },
      ],
    };
    this._queue.unshift(item);
    return { duplicate: false, queueItem: deepClone(item) };
  }

  reviewQueueDecision({
    reviewId,
    decision,
    reviewerRole,
    rationale,
    reviewedAt = DEFAULT_REFERENCE_DATE,
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(reviewerRole)) {
      throw new Error(`Unauthorized reviewer role '${reviewerRole}'.`);
    }
    if (
      ![
        REVIEW_QUEUE_STATUS.APPROVED,
        REVIEW_QUEUE_STATUS.CHANGES_REQUESTED,
        REVIEW_QUEUE_STATUS.REJECTED,
      ].includes(decision)
    ) {
      throw new Error(`Unsupported review decision: ${decision}`);
    }
    const cleanRationale = String(rationale || '').trim().slice(0, MAX_NOTE_LENGTH);
    if (!cleanRationale) {
      throw new Error('Written reviewer rationale is mandatory.');
    }
    const secretCheck = validateNoProhibitedSecretsOrPII({ cleanRationale });
    if (!secretCheck.safe) {
      throw new Error(`Reviewer rationale rejected (${secretCheck.violations.join(', ')}).`);
    }

    const idx = this._queue.findIndex((item) => item.id === reviewId);
    if (idx === -1) throw new Error(`Review item not found: ${reviewId}`);
    const queueItem = this._queue[idx];
    const source = this._sources[queueItem.sourceId];
    if (!source) throw new Error(`Linked source missing: ${queueItem.sourceId}`);

    queueItem.status = decision;
    queueItem.rationale = cleanRationale;
    queueItem.auditHistory.push({
      at: reviewedAt,
      actorRole: reviewerRole,
      action: decision,
      note: cleanRationale,
    });

    if (decision === REVIEW_QUEUE_STATUS.APPROVED) {
      const nextVersion = bumpMinorVersion(source.version);
      source.version = nextVersion;
      source.lastCheckedAt = reviewedAt;
      source.lastVerifiedAt = reviewedAt;
      source.linkHealth = LINK_HEALTH_STATUS.LIVE;
      source.reviewerStatus = REVIEWER_STATUSES.APPROVED;
      source.conflictsWith = [];
      source.expiresAt = '2027-12-31';
      source.versionHistory.push({
        version: nextVersion,
        updatedAt: reviewedAt,
        effectiveDate: source.effectiveDate,
        summary: cleanRationale,
        changedByRole: reviewerRole,
      });
      source.reviewerNotes.push({
        reviewedAt,
        authorRole: reviewerRole,
        decision: REVIEWER_STATUSES.APPROVED,
        note: cleanRationale,
      });
    } else if (decision === REVIEW_QUEUE_STATUS.CHANGES_REQUESTED) {
      source.reviewerStatus = REVIEWER_STATUSES.STALE_REVERIFY;
      source.reviewerNotes.push({
        reviewedAt,
        authorRole: reviewerRole,
        decision: REVIEW_QUEUE_STATUS.CHANGES_REQUESTED,
        note: cleanRationale,
      });
    }

    return {
      queueItem: deepClone(queueItem),
      source: deepClone(source),
    };
  }
}

export const crossBorderScamSourceReviewStore = new CrossBorderScamSourceReviewStore();
