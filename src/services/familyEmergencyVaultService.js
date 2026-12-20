/**
 * Indian Family Emergency Contact and Overseas Document Access Vault Service (#3961)
 *
 * Implements:
 * - Runtime-validated typed models: Country, Language, Authority, Source, Consent,
 *   UserControlledData (encrypted emergency profile), and WorkflowState.
 * - Strict 3-layer separation: Indian rules/missions, destination-country government rules,
 *   and third-party commercial provider policies.
 * - Local Web Crypto AES-256-GCM + PBKDF2-SHA256 authenticated encryption via vaultCryptoService.
 * - Jurisdiction- and language-aware routing with explicit LOCKED, OFFLINE_CACHED,
 *   UNSUPPORTED_COUNTRY, UNSUPPORTED_LANGUAGE, CONFLICTING_SOURCES, STALE_CONTENT, EMPTY, ERROR states.
 * - Source freshness monitoring, conflict suppression, immutable version history, and reviewer notes.
 * - Data minimisation, zero-credential & no-scan enforcement, opt-in scoped family share grants,
 *   access expiry, immediate revocation, sanitized access logs, and safe URL/export builders.
 */

import {
  ACCESS_LOG_ACTIONS,
  ALLOWED_RETENTION_DAYS,
  AUTHORITATIVE_BOUNDARY_NOTICE,
  AUTHORITY_MODELS,
  CONSENT_STATUS,
  CONTACT_CHANNELS,
  COUNTRY_MODELS,
  COUNTRY_SUPPORT_STATUS,
  DEFAULT_REFERENCE_DATE,
  DEFAULT_RETENTION_DAYS,
  DEFAULT_STALE_AFTER_DAYS,
  DOCUMENT_HINT_CATEGORIES,
  EMERGENCY_GLOSSARY,
  EXPIRING_SOON_WINDOW_DAYS,
  FRESHNESS_STATUS,
  INITIAL_REVIEW_QUEUE_FIXTURES,
  LANGUAGE_MODELS,
  LANGUAGE_SUPPORT_STATUS,
  LINK_HEALTH_STATUS,
  MAX_ACCESS_LOGS,
  MAX_HINT_LENGTH,
  MAX_ITEMS_PER_LIST,
  MAX_LABEL_LENGTH,
  MAX_NOTE_LENGTH,
  POLICY_TYPES,
  PREPARATION_CHECKLIST_ITEMS,
  PRIVACY_MINIMISATION_NOTICE,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPES,
  REVIEWER_STATUSES,
  RULE_LAYERS,
  SCHEMA_VERSION,
  SHARE_GRANT_STATUS,
  SHARE_SCOPES,
  SOURCE_MODELS,
  TRANSLATION_PROVENANCE_STATUS,
  UI_COPY,
  VAULT_RULE_ITEMS,
  WORKFLOW_STATES,
} from '../data/familyEmergencyVaultData.js';
import {
  decryptVaultPayload,
  encryptVaultPayload,
  isEncryptedVaultEnvelope,
  rotateEncryptedEnvelope,
  validateVaultPassphrase,
} from './vaultCryptoService.js';

export { SCHEMA_VERSION, isEncryptedVaultEnvelope, validateVaultPassphrase };

export const ALLOWED_REVIEWER_ROLES = Object.freeze([
  'reviewer',
  'consular_reviewer',
  'policy_moderator',
  'admin',
]);

const SAFE_URL_QUERY_KEYS = new Set(['country', 'lang', 'lowBw', 'plain', 'tab']);

const PROHIBITED_DATA_PATTERNS = [
  { code: 'OTP_OR_PIN', regex: /\b(?:otp|one[\s_-]*time[\s_-]*password|pin[\s_-]*code|upi[\s_-]*pin|cvv)\b(?:\s*(?:is|was|:|=|-))?\s*\d{3,8}\b/i },
  { code: 'PASSWORD_OR_SECRET', regex: /\b(?:password|passcode|secret[\s_-]*key|portal[\s_-]*pin|login[\s_-]*pwd|netbanking[\s_-]*pwd)\b(?:\s*(?:is|:|=|-))\s*\S+/i },
  { code: 'JWT_OR_BEARER', regex: /(?:bearer\s+[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+|eyJ[A-Za-z0-9\-_=]{8,}\.[A-Za-z0-9\-_=]+)/i },
  { code: 'AADHAAR', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { code: 'PASSPORT_NUMBER', regex: /(?:\b[A-PR-WYa-pr-wy][1-9]\d{6}\b|\b(?:passport|visa)\s*(?:no|number|#|is|:|=)?\s*(?:[A-Z]{1,2}\d{6,9}|\d{7,10})\b)/i },
  { code: 'VOTER_ID', regex: /\b[A-Z]{3}\d{7}\b/ },
  { code: 'PHONE_NUMBER', regex: /(?:^|[^\d])(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/ },
  { code: 'EMAIL_ADDRESS', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'IFSC_OR_BANK', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  { code: 'CARD_NUMBER', regex: /(?:^|[^\d])(?:\d{4}[ -]?){3}\d{1,4}(?!\d)/ },
  { code: 'DOCUMENT_SCAN_BASE64', regex: /data:(?:image|application)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/i },
];

const PROHIBITED_FIELD_NAMES = new Set([
  'otp',
  'password',
  'passcode',
  'pin',
  'cvv',
  'upipin',
  'aadhaar',
  'aadhar',
  'pan',
  'passport',
  'passportnumber',
  'visanumber',
  'filenumber',
  'phone',
  'mobile',
  'email',
  'ifsc',
  'bankaccount',
  'cardnumber',
  'token',
  'documentscan',
  'idscan',
  'passportscan',
  'aadhaarfile',
  'biometric',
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

export function parseDateToUtcMs(dateValue) {
  if (!dateValue || typeof dateValue !== 'string') return null;
  const normalized = dateValue.includes('T') ? dateValue : `${dateValue}T00:00:00.000Z`;
  const ms = Date.parse(normalized);
  return Number.isFinite(ms) ? ms : null;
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

/**
 * Local zero-credential, zero-ID-scan, and PII-minimisation validator.
 * Rejects passwords, OTPs, PINs, CVVs, Aadhaar, PAN, raw passport numbers, phone numbers,
 * email addresses, IFSC/card numbers, JWTs, and base64 document scans.
 */
export function validateNoCredentialsOrSensitiveData(payload) {
  const strings = [];
  const forbiddenKeys = [];
  collectStringsAndKeys(payload, strings, forbiddenKeys);

  const violations = [];
  for (const key of forbiddenKeys) {
    violations.push(`PROHIBITED_FIELD:${key}`);
  }
  for (const text of strings) {
    for (const pattern of PROHIBITED_DATA_PATTERNS) {
      if (pattern.regex.test(text) && !violations.includes(pattern.code)) {
        violations.push(pattern.code);
      }
    }
  }

  return {
    safe: violations.length === 0,
    violations,
  };
}

export function sanitizePublicUrlParams(rawParams = {}) {
  const clean = {};
  if (!rawParams || typeof rawParams !== 'object') return clean;

  if (typeof rawParams.country === 'string') {
    const code = rawParams.country.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code)) clean.country = code;
  }
  if (typeof rawParams.lang === 'string') {
    const lang = rawParams.lang.trim().toLowerCase();
    if (/^[a-z]{2,5}$/.test(lang)) clean.lang = lang;
  }
  if (rawParams.lowBw === true || rawParams.lowBw === '1' || rawParams.lowBw === 'true') {
    clean.lowBw = '1';
  }
  if (rawParams.plain === true || rawParams.plain === '1' || rawParams.plain === 'true') {
    clean.plain = '1';
  }
  if (typeof rawParams.tab === 'string' && /^[a-z-]{1,20}$/.test(rawParams.tab)) {
    clean.tab = rawParams.tab;
  }

  return clean;
}

export function buildPublicShareUrlQueryString(rawParams = {}) {
  const clean = sanitizePublicUrlParams(rawParams);
  const searchParams = new URLSearchParams();
  for (const key of Object.keys(clean)) {
    if (SAFE_URL_QUERY_KEYS.has(key)) {
      searchParams.set(key, clean[key]);
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export function buildSafeAuditMetadata(metadata = {}) {
  const safe = {};
  if (!metadata || typeof metadata !== 'object') return safe;
  const ALLOWED_AUDIT_KEYS = [
    'countryCode',
    'languageCode',
    'action',
    'outcome',
    'retentionDays',
    'grantId',
    'scopeCount',
    'sourceId',
    'decision',
    'actorRole',
    'workflowState',
    'encrypted',
  ];
  for (const key of ALLOWED_AUDIT_KEYS) {
    if (metadata[key] !== undefined && metadata[key] !== null) {
      const val = String(metadata[key]);
      if (validateNoCredentialsOrSensitiveData(val).safe) {
        safe[key] = val.slice(0, 80);
      }
    }
  }
  return safe;
}

// ---------------------------------------------------------------------------
// Typed Runtime Model Validators
// ---------------------------------------------------------------------------

export function validateCountryModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['CountryModel must be an object'] };
  }
  if (!model.code || !/^[A-Z]{2}$/.test(model.code)) errors.push('Invalid ISO alpha-2 country code');
  if (!model.name || typeof model.name !== 'string') errors.push('Missing country name');
  if (!Object.values(COUNTRY_SUPPORT_STATUS).includes(model.supportStatus)) {
    errors.push('Invalid supportStatus');
  }
  if (!Array.isArray(model.supportedCategories)) errors.push('supportedCategories must be an array');
  if (!model.portalDisclaimer || typeof model.portalDisclaimer !== 'string') {
    errors.push('Missing portalDisclaimer');
  }
  return { valid: errors.length === 0, errors };
}

export function validateLanguageModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['LanguageModel must be an object'] };
  }
  if (!model.code || !/^[a-z]{2,5}$/.test(model.code)) errors.push('Invalid language code');
  if (!model.name || !model.nativeName) errors.push('Missing language name or nativeName');
  if (!Object.values(LANGUAGE_SUPPORT_STATUS).includes(model.supportStatus)) {
    errors.push('Invalid language supportStatus');
  }
  if (!Object.values(TRANSLATION_PROVENANCE_STATUS).includes(model.defaultTranslationStatus)) {
    errors.push('Invalid defaultTranslationStatus');
  }
  if (!Array.isArray(model.fallbackChain)) errors.push('fallbackChain must be an array');
  return { valid: errors.length === 0, errors };
}

export function validateAuthorityModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['AuthorityModel must be an object'] };
  }
  if (!model.id || typeof model.id !== 'string') errors.push('Missing authority id');
  if (!model.name || typeof model.name !== 'string') errors.push('Missing authority name');
  if (!Object.values(RULE_LAYERS).includes(model.layer)) {
    errors.push('Authority layer must be INDIAN_AUTHORITY, DESTINATION_GOVERNMENT, or THIRD_PARTY_PROVIDER');
  }
  if (!safeHttpUrl(model.canonicalUrl)) errors.push('Invalid canonicalUrl');
  if (!model.boundaryNotice) errors.push('Missing boundaryNotice');
  return { valid: errors.length === 0, errors };
}

export function validateSourceModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['SourceModel must be an object'] };
  }
  if (!model.id || !model.title) errors.push('Missing source id or title');
  if (!model.issuingAuthorityId || !AUTHORITY_MODELS[model.issuingAuthorityId]) {
    errors.push('Unknown or missing issuingAuthorityId');
  }
  if (!Object.values(RULE_LAYERS).includes(model.layer)) errors.push('Invalid layer');
  if (!safeHttpUrl(model.canonicalUrl)) errors.push('Invalid canonical official URL');
  if (parseDateToUtcMs(model.effectiveDate) === null) errors.push('Invalid effectiveDate');
  if (parseDateToUtcMs(model.lastVerifiedAt) === null) errors.push('Invalid lastVerifiedAt');
  if (!Array.isArray(model.versionHistory) || model.versionHistory.length === 0) {
    errors.push('versionHistory must contain at least one snapshot');
  }
  if (!Array.isArray(model.reviewerNotes)) errors.push('reviewerNotes must be an array');
  return { valid: errors.length === 0, errors };
}

export function validateConsentModel(consent) {
  const errors = [];
  if (!consent || typeof consent !== 'object') {
    return { valid: false, errors: ['ConsentModel must be an object'] };
  }
  if (typeof consent.storageConsentGranted !== 'boolean') {
    errors.push('storageConsentGranted must be boolean');
  }
  if (typeof consent.shareOptIn !== 'boolean') {
    errors.push('shareOptIn must be boolean');
  }
  if (!ALLOWED_RETENTION_DAYS.includes(Number(consent.retentionDays))) {
    errors.push('retentionDays must be 7, 30, or 90');
  }
  if (!Object.values(CONSENT_STATUS).includes(consent.status)) {
    errors.push('Invalid consent status');
  }
  return { valid: errors.length === 0, errors };
}

export function validateUserControlledDataModel(data) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['UserControlledDataModel must be an object'] };
  }
  if (data.passportScansStored === true) {
    errors.push('Storing passport scans is prohibited by default');
  }
  if (data.financialCredentialsStored === true) {
    errors.push('Storing financial credentials is prohibited by default');
  }
  if (!data.countryCode || typeof data.countryCode !== 'string') errors.push('Missing countryCode');
  if (!data.languageCode || typeof data.languageCode !== 'string') errors.push('Missing languageCode');
  if (typeof data.travellerLabel !== 'string' || data.travellerLabel.length > MAX_LABEL_LENGTH) {
    errors.push('travellerLabel must be a string within length limits');
  }
  if (!Array.isArray(data.selectedContacts) || data.selectedContacts.length > MAX_ITEMS_PER_LIST) {
    errors.push('selectedContacts exceeds maximum items');
  }
  if (!Array.isArray(data.policyReferences) || data.policyReferences.length > MAX_ITEMS_PER_LIST) {
    errors.push('policyReferences exceeds maximum items');
  }
  if (!Array.isArray(data.documentLocationHints) || data.documentLocationHints.length > MAX_ITEMS_PER_LIST) {
    errors.push('documentLocationHints exceeds maximum items');
  }
  if (typeof data.prepNotes !== 'string' || data.prepNotes.length > MAX_NOTE_LENGTH) {
    errors.push('prepNotes must be a string within max length');
  }
  if (!Array.isArray(data.shareGrants)) errors.push('shareGrants must be an array');
  if (!Array.isArray(data.accessLogs)) errors.push('accessLogs must be an array');

  const safetyCheck = validateNoCredentialsOrSensitiveData(data);
  if (!safetyCheck.safe) {
    errors.push(`Sensitive or prohibited data detected: ${safetyCheck.violations.join(', ')}`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateWorkflowStateModel(model) {
  const errors = [];
  if (!model || typeof model !== 'object') {
    return { valid: false, errors: ['WorkflowStateModel must be an object'] };
  }
  if (!Object.values(WORKFLOW_STATES).includes(model.state)) {
    errors.push('Invalid workflow state');
  }
  if (typeof model.hasConsent !== 'boolean') errors.push('hasConsent must be boolean');
  if (typeof model.isEncrypted !== 'boolean') errors.push('isEncrypted must be boolean');
  if (typeof model.isLocked !== 'boolean') errors.push('isLocked must be boolean');
  if (typeof model.isOffline !== 'boolean') errors.push('isOffline must be boolean');
  if (!Array.isArray(model.notices)) errors.push('notices must be an array');
  if (!Array.isArray(model.warnings)) errors.push('warnings must be an array');
  return { valid: errors.length === 0, errors };
}

// ---------------------------------------------------------------------------
// Consent, Emergency Profile & Encryption Operations
// ---------------------------------------------------------------------------

export function createDefaultConsentModel(actorScope = 'guest') {
  return {
    schemaVersion: SCHEMA_VERSION,
    actorScope: String(actorScope || 'guest'),
    storageConsentGranted: false,
    encryptedAtRest: true,
    shareOptIn: false,
    retentionDays: DEFAULT_RETENTION_DAYS,
    grantedAt: null,
    expiresAt: null,
    revokedAt: null,
    status: CONSENT_STATUS.NOT_GRANTED,
  };
}

export function evaluateConsentStatus(consent, now = new Date().toISOString()) {
  if (!consent || !consent.storageConsentGranted) {
    return {
      status: consent?.revokedAt ? CONSENT_STATUS.REVOKED : CONSENT_STATUS.NOT_GRANTED,
      isActive: false,
      isExpired: false,
    };
  }
  if (consent.status === CONSENT_STATUS.REVOKED || consent.revokedAt) {
    return { status: CONSENT_STATUS.REVOKED, isActive: false, isExpired: false };
  }
  const nowMs = parseDateToUtcMs(now) ?? Date.now();
  const expiresMs = parseDateToUtcMs(consent.expiresAt);
  if (expiresMs !== null && nowMs >= expiresMs) {
    return { status: CONSENT_STATUS.EXPIRED, isActive: false, isExpired: true };
  }
  return { status: CONSENT_STATUS.ACTIVE, isActive: true, isExpired: false };
}

export function createDefaultEmergencyProfile({
  countryCode = 'AE',
  languageCode = 'en',
  travellerLabel = '',
  now = new Date().toISOString(),
  retentionDays = DEFAULT_RETENTION_DAYS,
} = {}) {
  const safeRetention = ALLOWED_RETENTION_DAYS.includes(Number(retentionDays))
    ? Number(retentionDays)
    : DEFAULT_RETENTION_DAYS;
  const nowMs = parseDateToUtcMs(now) ?? Date.now();
  const expiresAt = new Date(nowMs + safeRetention * 24 * 60 * 60 * 1000).toISOString();

  return {
    schemaVersion: SCHEMA_VERSION,
    countryCode: COUNTRY_MODELS[countryCode] ? countryCode : 'AE',
    languageCode: LANGUAGE_MODELS[languageCode] ? languageCode : 'en',
    travellerLabel: String(travellerLabel || '').trim().slice(0, MAX_LABEL_LENGTH),
    passportScansStored: false,
    financialCredentialsStored: false,
    selectedContacts: [],
    policyReferences: [],
    missionReferenceIds: ['auth-in-mea-madad', 'auth-in-mea-missions', 'auth-in-mea-passport'],
    documentLocationHints: [],
    checklistProgress: {},
    prepNotes: '',
    shareGrants: [],
    accessLogs: [],
    updatedAt: new Date(nowMs).toISOString(),
    expiresAt,
  };
}

export function appendAccessLog(profile, {
  action,
  outcome = 'SUCCESS',
  actorScope = 'guest',
  grantId = null,
  summary = '',
  now = new Date().toISOString(),
} = {}) {
  const validAction = Object.values(ACCESS_LOG_ACTIONS).includes(action)
    ? action
    : ACCESS_LOG_ACTIONS.VAULT_ENCRYPTED_SAVE;

  const cleanSummary = validateNoCredentialsOrSensitiveData(summary).safe
    ? String(summary || '').trim().slice(0, 140)
    : 'Action recorded (sensitive details omitted)';

  const entry = {
    id: `log-${(Date.parse(now) || Date.now()).toString(36)}-${(profile?.accessLogs?.length || 0) + 1}`,
    timestamp: now,
    action: validAction,
    outcome: String(outcome || 'SUCCESS').slice(0, 32),
    actorScope: String(actorScope || 'guest').slice(0, 48),
    grantId: grantId ? String(grantId).slice(0, 48) : null,
    summary: cleanSummary,
  };

  const existing = Array.isArray(profile?.accessLogs) ? profile.accessLogs : [];
  return [...existing, entry].slice(-MAX_ACCESS_LOGS);
}

export function addFamilyContactHint(profile, input = {}, now = new Date().toISOString()) {
  const base = profile || createDefaultEmergencyProfile({ now });
  if (base.selectedContacts.length >= MAX_ITEMS_PER_LIST) {
    return { ok: false, error: `Maximum ${MAX_ITEMS_PER_LIST} emergency contact hints allowed.` };
  }
  const displayLabel = String(input.displayLabel || '').trim().slice(0, MAX_LABEL_LENGTH);
  const relationship = String(input.relationship || '').trim().slice(0, 60);
  const reachabilityHint = String(input.reachabilityHint || '').trim().slice(0, MAX_HINT_LENGTH);
  const preferredChannel = Object.values(CONTACT_CHANNELS).includes(input.preferredChannel)
    ? input.preferredChannel
    : CONTACT_CHANNELS.FAMILY_CALL_HINT;

  if (!displayLabel || !relationship || !reachabilityHint) {
    return { ok: false, error: 'Contact label, relationship, and reachability hint are required.' };
  }

  const candidate = {
    id: `cnt-${(Date.parse(now) || Date.now()).toString(36)}-${base.selectedContacts.length + 1}`,
    displayLabel,
    relationship,
    preferredChannel,
    reachabilityHint,
    allowedScopes: Array.isArray(input.allowedScopes) && input.allowedScopes.length > 0
      ? input.allowedScopes.filter((s) => Object.values(SHARE_SCOPES).includes(s))
      : [SHARE_SCOPES.MISSIONS_AND_RULES, SHARE_SCOPES.DOCUMENT_HINTS],
    addedAt: now,
  };

  const safety = validateNoCredentialsOrSensitiveData(candidate);
  if (!safety.safe) {
    return {
      ok: false,
      error: `Blocked by privacy guard (${safety.violations.join(', ')}). Use a masked hint instead of raw phone numbers, emails, ID numbers, or credentials.`,
      violations: safety.violations,
    };
  }

  return {
    ok: true,
    profile: {
      ...base,
      selectedContacts: [...base.selectedContacts, candidate],
      updatedAt: now,
    },
    contact: candidate,
  };
}

export function addPolicyReferenceHint(profile, input = {}, now = new Date().toISOString()) {
  const base = profile || createDefaultEmergencyProfile({ now });
  if (base.policyReferences.length >= MAX_ITEMS_PER_LIST) {
    return { ok: false, error: `Maximum ${MAX_ITEMS_PER_LIST} policy references allowed.` };
  }
  const providerName = String(input.providerName || '').trim().slice(0, MAX_LABEL_LENGTH);
  const policyType = Object.values(POLICY_TYPES).includes(input.policyType)
    ? input.policyType
    : POLICY_TYPES.TRAVEL_MEDICAL_INSURANCE;
  const referenceHint = String(input.referenceHint || '').trim().slice(0, MAX_HINT_LENGTH);
  const storageLocationHint = String(input.storageLocationHint || '').trim().slice(0, MAX_HINT_LENGTH);
  const claimsGuidanceUrl = input.claimsGuidanceUrl ? safeHttpUrl(input.claimsGuidanceUrl) : null;

  if (!providerName || !referenceHint) {
    return { ok: false, error: 'Insurer/provider name and masked policy reference hint are required.' };
  }
  if (input.claimsGuidanceUrl && !claimsGuidanceUrl) {
    return { ok: false, error: 'Claims guidance URL must be a valid http(s) URL without credentials.' };
  }

  const candidate = {
    id: `pol-${(Date.parse(now) || Date.now()).toString(36)}-${base.policyReferences.length + 1}`,
    providerName,
    policyType,
    referenceHint,
    storageLocationHint: storageLocationHint || 'Stored in family shared cloud / physical folder',
    claimsGuidanceUrl,
    addedAt: now,
  };

  const safety = validateNoCredentialsOrSensitiveData(candidate);
  if (!safety.safe) {
    return {
      ok: false,
      error: `Blocked by privacy guard (${safety.violations.join(', ')}). Never enter card numbers, CVVs, IFSC, bank accounts, or portal passwords.`,
      violations: safety.violations,
    };
  }

  return {
    ok: true,
    profile: {
      ...base,
      policyReferences: [...base.policyReferences, candidate],
      updatedAt: now,
    },
    policy: candidate,
  };
}

export function addDocumentLocationHint(profile, input = {}, now = new Date().toISOString()) {
  const base = profile || createDefaultEmergencyProfile({ now });
  if (base.documentLocationHints.length >= MAX_ITEMS_PER_LIST) {
    return { ok: false, error: `Maximum ${MAX_ITEMS_PER_LIST} document-location hints allowed.` };
  }
  const documentCategory = Object.values(DOCUMENT_HINT_CATEGORIES).includes(input.documentCategory)
    ? input.documentCategory
    : DOCUMENT_HINT_CATEGORIES.PASSPORT_BOOKLET_HINT;
  const physicalOrDigitalLocationHint = String(input.physicalOrDigitalLocationHint || '').trim().slice(0, MAX_HINT_LENGTH);
  const custodianRole = String(input.custodianRole || '').trim().slice(0, 80);
  const backupNote = String(input.backupNote || '').trim().slice(0, MAX_HINT_LENGTH);

  if (!physicalOrDigitalLocationHint || !custodianRole) {
    return { ok: false, error: 'Document location hint and custodian role are required.' };
  }

  const candidate = {
    id: `doc-${(Date.parse(now) || Date.now()).toString(36)}-${base.documentLocationHints.length + 1}`,
    documentCategory,
    physicalOrDigitalLocationHint,
    custodianRole,
    backupNote,
    addedAt: now,
  };

  const safety = validateNoCredentialsOrSensitiveData(candidate);
  if (!safety.safe) {
    return {
      ok: false,
      error: `Blocked by privacy guard (${safety.violations.join(', ')}). Store only where copies live — never passport scans, Aadhaar/PAN, or passwords.`,
      violations: safety.violations,
    };
  }

  return {
    ok: true,
    profile: {
      ...base,
      documentLocationHints: [...base.documentLocationHints, candidate],
      updatedAt: now,
    },
    hint: candidate,
  };
}

export async function encryptEmergencyProfile(profile, passphrase, options = {}) {
  const validation = validateUserControlledDataModel(profile);
  if (!validation.valid) {
    throw new Error(`Invalid emergency profile: ${validation.errors.join('; ')}`);
  }
  const minimized = {
    ...profile,
    passportScansStored: false,
    financialCredentialsStored: false,
  };
  return encryptVaultPayload(
    {
      format: 'chs-family-emergency-vault-payload',
      schemaVersion: SCHEMA_VERSION,
      profile: minimized,
    },
    passphrase,
    options
  );
}

export async function decryptEmergencyProfile(envelope, passphrase) {
  const unwrapped = await decryptVaultPayload(envelope, passphrase);
  if (!unwrapped || unwrapped.format !== 'chs-family-emergency-vault-payload' || !unwrapped.profile) {
    throw new Error('Decrypted payload is not a valid Family Emergency Vault profile.');
  }
  const validation = validateUserControlledDataModel(unwrapped.profile);
  if (!validation.valid) {
    throw new Error(`Corrupted emergency profile payload: ${validation.errors.join('; ')}`);
  }
  return unwrapped.profile;
}

export async function rotateEmergencyProfilePassphrase(envelope, currentPassphrase, newPassphrase, options = {}) {
  return rotateEncryptedEnvelope(envelope, currentPassphrase, newPassphrase, options);
}

// ---------------------------------------------------------------------------
// Opt-in Scoped Family Share Grants & Revocation
// ---------------------------------------------------------------------------

export function createFamilyShareGrant({
  recipientLabel,
  allowedScopes = [SHARE_SCOPES.MISSIONS_AND_RULES, SHARE_SCOPES.DOCUMENT_HINTS],
  expiryHours = 72,
  consentExpiresAt = null,
  existingCount = 0,
  now = new Date().toISOString(),
} = {}) {
  const cleanLabel = String(recipientLabel || '').trim().slice(0, 80);
  if (!cleanLabel) {
    throw new Error('Trusted family recipient label is required.');
  }
  const safety = validateNoCredentialsOrSensitiveData(cleanLabel);
  if (!safety.safe) {
    throw new Error(`Recipient label blocked by privacy guard: ${safety.violations.join(', ')}`);
  }

  const validScopes = Array.isArray(allowedScopes)
    ? [...new Set(allowedScopes.filter((s) => Object.values(SHARE_SCOPES).includes(s)))]
    : [];
  if (validScopes.length === 0) {
    throw new Error('At least one emergency share scope must be selected.');
  }

  const nowMs = parseDateToUtcMs(now) ?? Date.now();
  const clampedHours = Math.max(1, Math.min(24 * 90, Number(expiryHours) || 72));
  let grantExpiresMs = nowMs + clampedHours * 60 * 60 * 1000;
  const consentMs = parseDateToUtcMs(consentExpiresAt);
  if (consentMs !== null && consentMs < grantExpiresMs) {
    grantExpiresMs = consentMs;
  }

  return {
    grantId: `fam-${nowMs.toString(36)}-${existingCount + 1}`,
    recipientLabel: cleanLabel,
    allowedScopes: validScopes,
    createdAt: new Date(nowMs).toISOString(),
    expiresAt: new Date(grantExpiresMs).toISOString(),
    revokedAt: null,
    status: SHARE_GRANT_STATUS.ACTIVE,
    accessCount: 0,
    lastAccessedAt: null,
  };
}

export function evaluateFamilyShareAccess(grant, consent, now = new Date().toISOString()) {
  const consentState = evaluateConsentStatus(consent, now);
  if (!consentState.isActive || !consent?.shareOptIn) {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED, reason: 'SHARING_DISABLED_OR_CONSENT_INACTIVE' };
  }
  if (!grant) {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED, reason: 'GRANT_NOT_FOUND' };
  }
  if (grant.status === SHARE_GRANT_STATUS.REVOKED || grant.revokedAt) {
    return { allowed: false, status: SHARE_GRANT_STATUS.REVOKED, reason: 'GRANT_REVOKED' };
  }
  const nowMs = parseDateToUtcMs(now) ?? Date.now();
  const expiresMs = parseDateToUtcMs(grant.expiresAt);
  if (expiresMs !== null && nowMs >= expiresMs) {
    return { allowed: false, status: SHARE_GRANT_STATUS.EXPIRED, reason: 'GRANT_EXPIRED' };
  }
  return { allowed: true, status: SHARE_GRANT_STATUS.ACTIVE, reason: null };
}

export function revokeFamilyShareGrant(grant, now = new Date().toISOString()) {
  return {
    ...grant,
    status: SHARE_GRANT_STATUS.REVOKED,
    revokedAt: now,
  };
}

export function buildFamilyEmergencyBrief({
  profile,
  grant,
  consent,
  routedResult,
  now = new Date().toISOString(),
} = {}) {
  const access = evaluateFamilyShareAccess(grant, consent, now);
  if (!access.allowed) {
    return {
      allowed: false,
      status: access.status,
      reason: access.reason,
      brief: null,
    };
  }
  if (!profile) {
    return {
      allowed: false,
      status: 'LOCKED',
      reason: 'VAULT_LOCKED_OR_EMPTY',
      brief: null,
    };
  }

  const scopes = new Set(grant.allowedScopes);
  const brief = {
    schemaVersion: SCHEMA_VERSION,
    grantId: grant.grantId,
    recipientLabel: grant.recipientLabel,
    generatedAt: now,
    expiresAt: grant.expiresAt,
    countryCode: profile.countryCode,
    travellerLabel: profile.travellerLabel || 'Unspecified Trip Label',
    disclaimers: [AUTHORITATIVE_BOUNDARY_NOTICE, PRIVACY_MINIMISATION_NOTICE],
    allowedScopes: [...scopes],
    missionsAndRules: scopes.has(SHARE_SCOPES.MISSIONS_AND_RULES)
      ? {
          indianAuthorities: (routedResult?.layers?.[RULE_LAYERS.INDIAN_AUTHORITY] || []).map((r) => ({
            title: r.title,
            authorityName: r.issuingAuthority?.name,
            canonicalUrl: r.sourceCitation?.canonicalUrl,
            lastVerifiedAt: r.sourceCitation?.lastVerifiedAt,
            suppressed: r.freshness?.suppressed,
          })),
          destinationAuthorities: (routedResult?.layers?.[RULE_LAYERS.DESTINATION_GOVERNMENT] || []).map((r) => ({
            title: r.title,
            authorityName: r.issuingAuthority?.name,
            canonicalUrl: r.sourceCitation?.canonicalUrl,
            lastVerifiedAt: r.sourceCitation?.lastVerifiedAt,
            suppressed: r.freshness?.suppressed,
          })),
        }
      : null,
    emergencyContacts: scopes.has(SHARE_SCOPES.EMERGENCY_CONTACTS)
      ? deepClone(profile.selectedContacts || [])
      : null,
    policyReferences: scopes.has(SHARE_SCOPES.POLICY_REFERENCES)
      ? deepClone(profile.policyReferences || [])
      : null,
    documentLocationHints: scopes.has(SHARE_SCOPES.DOCUMENT_HINTS)
      ? deepClone(profile.documentLocationHints || [])
      : null,
    readinessChecklist: scopes.has(SHARE_SCOPES.READINESS_CHECKLIST)
      ? deepClone(profile.checklistProgress || {})
      : null,
  };

  return {
    allowed: true,
    status: SHARE_GRANT_STATUS.ACTIVE,
    reason: null,
    brief,
  };
}

// ---------------------------------------------------------------------------
// Source Freshness, Conflict Monitoring & Human Review Store
// ---------------------------------------------------------------------------

export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source) {
    return {
      freshnessStatus: FRESHNESS_STATUS.UNKNOWN,
      suppressed: true,
      suppressionReasons: ['MISSING_SOURCE'],
      warningMessage: 'Official source record missing; actionable guidance withheld.',
      canDisplayActionableGuidance: false,
      daysSinceVerified: null,
    };
  }

  const refMs = parseDateToUtcMs(referenceDate) ?? Date.now();
  const verifiedMs = parseDateToUtcMs(source.lastVerifiedAt);
  const expiresMs = parseDateToUtcMs(source.expiresAt);
  const staleDays = Number(source.staleAfterDays) || DEFAULT_STALE_AFTER_DAYS;

  const suppressionReasons = [];
  let freshnessStatus = FRESHNESS_STATUS.FRESH;
  let daysSinceVerified = null;

  if (verifiedMs === null) {
    freshnessStatus = FRESHNESS_STATUS.UNKNOWN;
    suppressionReasons.push('UNVERIFIED_DATE');
  } else {
    daysSinceVerified = Math.max(0, Math.floor((refMs - verifiedMs) / (24 * 60 * 60 * 1000)));
    if (expiresMs !== null && refMs >= expiresMs) {
      freshnessStatus = FRESHNESS_STATUS.EXPIRED;
      suppressionReasons.push('EXPIRED_SOURCE');
    } else if (daysSinceVerified > staleDays) {
      freshnessStatus = FRESHNESS_STATUS.STALE;
      suppressionReasons.push('STALE_VERIFICATION_AGE');
    } else if (
      expiresMs !== null &&
      Math.floor((expiresMs - refMs) / (24 * 60 * 60 * 1000)) <= EXPIRING_SOON_WINDOW_DAYS
    ) {
      freshnessStatus = FRESHNESS_STATUS.EXPIRING_SOON;
    }
  }

  if (source.linkHealth !== LINK_HEALTH_STATUS.LIVE) {
    suppressionReasons.push(`LINK_${source.linkHealth}`);
  }
  if (Array.isArray(source.conflictsWith) && source.conflictsWith.length > 0) {
    suppressionReasons.push('CONFLICTING_SOURCES');
  }
  if (source.reviewerStatus !== REVIEWER_STATUSES.REVIEWED_APPROVED) {
    suppressionReasons.push(`REVIEW_${source.reviewerStatus}`);
  }

  const suppressed = suppressionReasons.length > 0;
  return {
    freshnessStatus,
    suppressed,
    suppressionReasons,
    warningMessage: suppressed
      ? `Verification warning (${suppressionReasons.join(', ')}): Verify directly on official portal before acting.`
      : 'Verified within freshness policy.',
    canDisplayActionableGuidance: !suppressed,
    daysSinceVerified,
  };
}

export class FamilyVaultSourceReviewStore {
  constructor(initialSources = SOURCE_MODELS, initialQueue = INITIAL_REVIEW_QUEUE_FIXTURES) {
    this._sources = deepClone(initialSources);
    this._queue = deepClone(initialQueue);
  }

  listSources() {
    return Object.values(this._sources).map((s) => deepClone(s));
  }

  getSource(sourceId) {
    return this._sources[sourceId] ? deepClone(this._sources[sourceId]) : null;
  }

  getVersionHistory(sourceId) {
    const src = this._sources[sourceId];
    return src ? deepClone(src.versionHistory || []) : [];
  }

  listReviewQueue() {
    return deepClone(this._queue);
  }

  submitSourceFlag({
    sourceId,
    type = REVIEW_QUEUE_TYPES.CORRECTION_REPORT,
    summary,
    submitterRole = 'citizen',
    submittedAt = DEFAULT_REFERENCE_DATE,
  } = {}) {
    const source = this._sources[sourceId];
    if (!source) throw new Error(`Unknown sourceId: ${sourceId}`);
    const cleanSummary = String(summary || '').trim();
    if (cleanSummary.length < 8) {
      throw new Error('Flag summary must be at least 8 characters.');
    }
    const safety = validateNoCredentialsOrSensitiveData(cleanSummary);
    if (!safety.safe) {
      throw new Error(`Flag summary blocked by privacy guard: ${safety.violations.join(', ')}`);
    }

    const item = {
      id: `rev-${Date.now().toString(36)}-${this._queue.length + 1}`,
      sourceId,
      type: Object.values(REVIEW_QUEUE_TYPES).includes(type) ? type : REVIEW_QUEUE_TYPES.CORRECTION_REPORT,
      status: REVIEW_QUEUE_STATUS.PENDING,
      submittedByRole: String(submitterRole || 'citizen'),
      submittedAt,
      summary: cleanSummary.slice(0, 240),
      auditHistory: [
        {
          action: 'SUBMITTED',
          actorRole: String(submitterRole || 'citizen'),
          timestamp: `${submittedAt}T00:00:00.000Z`,
          rationale: cleanSummary.slice(0, 240),
        },
      ],
    };
    this._queue.unshift(item);
    return deepClone(item);
  }

  decideReviewItem({
    reviewId,
    decision,
    reviewerRole,
    rationale,
    reviewedAt = DEFAULT_REFERENCE_DATE,
  } = {}) {
    if (!ALLOWED_REVIEWER_ROLES.includes(reviewerRole)) {
      throw new Error(`Unauthorized reviewer role: ${reviewerRole}`);
    }
    if (![REVIEW_QUEUE_STATUS.APPROVED, REVIEW_QUEUE_STATUS.REJECTED, REVIEW_QUEUE_STATUS.CHANGES_REQUESTED].includes(decision)) {
      throw new Error(`Invalid review decision: ${decision}`);
    }
    const cleanRationale = String(rationale || '').trim();
    if (cleanRationale.length < 8) {
      throw new Error('Reviewer rationale (minimum 8 characters) is required.');
    }
    const safety = validateNoCredentialsOrSensitiveData(cleanRationale);
    if (!safety.safe) {
      throw new Error(`Reviewer rationale blocked by privacy guard: ${safety.violations.join(', ')}`);
    }

    const item = this._queue.find((q) => q.id === reviewId);
    if (!item) throw new Error(`Review queue item not found: ${reviewId}`);
    const source = this._sources[item.sourceId];
    if (!source) throw new Error(`Source not found: ${item.sourceId}`);

    item.status = decision;
    item.auditHistory.push({
      action: decision,
      actorRole: reviewerRole,
      timestamp: `${reviewedAt}T00:00:00.000Z`,
      rationale: cleanRationale,
    });

    if (decision === REVIEW_QUEUE_STATUS.APPROVED) {
      if (item.type === REVIEW_QUEUE_TYPES.CONFLICTING_SOURCE) {
        const peers = [...(source.conflictsWith || [])];
        source.conflictsWith = [];
        for (const peerId of peers) {
          const peer = this._sources[peerId];
          if (peer && Array.isArray(peer.conflictsWith)) {
            peer.conflictsWith = peer.conflictsWith.filter((id) => id !== source.id);
          }
        }
      }

      const prevLatest = source.versionHistory[source.versionHistory.length - 1];
      const parts = String(source.version || '1.0.0').split('.').map((n) => Number(n) || 0);
      const nextVersion = `${parts[0] || 1}.${(parts[1] || 0) + 1}.0`;
      if (prevLatest) {
        prevLatest.reviewerStatus = REVIEWER_STATUSES.SUPERSEDED;
        prevLatest.supersededBy = nextVersion;
      }
      source.versionHistory.push({
        version: nextVersion,
        effectiveDate: reviewedAt,
        lastCheckedAt: reviewedAt,
        lastVerifiedAt: reviewedAt,
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole,
        circularRef: `REV-${item.id.toUpperCase()}`,
        changeSummary: cleanRationale,
        supersededBy: null,
        supersedes: prevLatest?.version || null,
      });
      source.version = nextVersion;
      source.lastCheckedAt = reviewedAt;
      source.lastVerifiedAt = reviewedAt;
      source.linkHealth = LINK_HEALTH_STATUS.LIVE;
      source.reviewerStatus = REVIEWER_STATUSES.REVIEWED_APPROVED;
      const refMs = parseDateToUtcMs(reviewedAt) ?? Date.now();
      source.expiresAt = new Date(refMs + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      source.reviewerNotes.push({
        authorRole: reviewerRole,
        reviewedAt,
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: cleanRationale,
      });
    } else if (decision === REVIEW_QUEUE_STATUS.REJECTED) {
      source.reviewerStatus = REVIEWER_STATUSES.REJECTED;
      source.reviewerNotes.push({
        authorRole: reviewerRole,
        reviewedAt,
        decision: REVIEWER_STATUSES.REJECTED,
        note: cleanRationale,
      });
    } else {
      source.reviewerStatus = REVIEWER_STATUSES.CHANGES_REQUESTED;
      source.reviewerNotes.push({
        authorRole: reviewerRole,
        reviewedAt,
        decision: REVIEWER_STATUSES.CHANGES_REQUESTED,
        note: cleanRationale,
      });
    }

    return {
      queueItem: deepClone(item),
      source: deepClone(source),
    };
  }
}

export const defaultFamilyVaultSourceStore = new FamilyVaultSourceReviewStore();

// ---------------------------------------------------------------------------
// Jurisdiction- and Language-Aware Routing
// ---------------------------------------------------------------------------

export function resolveLanguageAndTranslation(requestedLanguageCode = 'en') {
  const normalized = String(requestedLanguageCode || 'en').trim().toLowerCase();
  const model = LANGUAGE_MODELS[normalized];

  if (!model || model.supportStatus === LANGUAGE_SUPPORT_STATUS.UNSUPPORTED) {
    return {
      requestedLanguageCode: normalized,
      resolvedLanguageCode: 'en',
      languageModel: LANGUAGE_MODELS.en,
      isFallback: true,
      translationStatus: TRANSLATION_PROVENANCE_STATUS.SOURCE_FALLBACK,
      disclosureNotice: UI_COPY.en.translationFallback,
      uiCopy: UI_COPY.en,
    };
  }

  const copy = UI_COPY[model.code] || UI_COPY.en;
  const isMachine = model.supportStatus === LANGUAGE_SUPPORT_STATUS.LIMITED_REVIEW_PENDING;

  return {
    requestedLanguageCode: normalized,
    resolvedLanguageCode: model.code,
    languageModel: model,
    isFallback: false,
    translationStatus: model.defaultTranslationStatus,
    disclosureNotice: isMachine ? copy.translationMachine : copy.translationReviewed,
    uiCopy: copy,
  };
}

function resolveRuleTranslation(rule, langInfo) {
  const tr = rule.translations?.[langInfo.resolvedLanguageCode];
  if (!tr) {
    const enTr = rule.translations.en;
    return {
      ...enTr,
      translationStatus: TRANSLATION_PROVENANCE_STATUS.SOURCE_FALLBACK,
    };
  }
  return {
    ...tr,
    translationStatus:
      tr.translationStatus ||
      (langInfo.languageModel.defaultTranslationStatus || TRANSLATION_PROVENANCE_STATUS.REVIEWED),
  };
}

export function routeFamilyEmergencyVault({
  countryCode = 'AE',
  languageCode = 'en',
  isOffline = false,
  hasConsent = false,
  isEncrypted = true,
  isLocked = false,
  profile = null,
  referenceDate = DEFAULT_REFERENCE_DATE,
  store = defaultFamilyVaultSourceStore,
} = {}) {
  const normalizedCountry = String(countryCode || 'XX').trim().toUpperCase();
  const countryModel = COUNTRY_MODELS[normalizedCountry] || COUNTRY_MODELS.XX;
  const langInfo = resolveLanguageAndTranslation(languageCode);

  const allSources = store.listSources().reduce((acc, s) => {
    acc[s.id] = s;
    return acc;
  }, {});

  const layers = {
    [RULE_LAYERS.INDIAN_AUTHORITY]: [],
    [RULE_LAYERS.DESTINATION_GOVERNMENT]: [],
    [RULE_LAYERS.THIRD_PARTY_PROVIDER]: [],
  };

  const suppressedSourceIds = [];
  let hasStale = false;
  let hasConflict = false;

  for (const item of VAULT_RULE_ITEMS) {
    const appliesToCountry =
      item.countryCodes.includes('ALL') ||
      item.countryCodes.includes(countryModel.code);
    if (!appliesToCountry) continue;

    // Unsupported destination hides foreign rules cleanly
    if (
      item.layer === RULE_LAYERS.DESTINATION_GOVERNMENT &&
      countryModel.supportStatus === COUNTRY_SUPPORT_STATUS.UNSUPPORTED
    ) {
      continue;
    }

    const source = allSources[item.sourceId] || null;
    const authority = source ? AUTHORITY_MODELS[source.issuingAuthorityId] || null : null;
    const freshness = evaluateSourceFreshness(source, referenceDate);

    if (freshness.suppressed) {
      suppressedSourceIds.push(item.sourceId);
      if (freshness.suppressionReasons.includes('CONFLICTING_SOURCES')) hasConflict = true;
      if (
        freshness.suppressionReasons.includes('STALE_VERIFICATION_AGE') ||
        freshness.suppressionReasons.includes('EXPIRED_SOURCE') ||
        freshness.suppressionReasons.some((r) => r.startsWith('LINK_'))
      ) {
        hasStale = true;
      }
    }

    const copy = resolveRuleTranslation(item, langInfo);
    layers[item.layer].push({
      id: item.id,
      layer: item.layer,
      impactLevel: item.impactLevel,
      legalTermPreserved: item.legalTermPreserved,
      title: copy.title,
      explanation: copy.explanation,
      transliteration: copy.transliteration,
      translationStatus: copy.translationStatus,
      actionableNotice: freshness.suppressed
        ? freshness.warningMessage
        : copy.actionableText,
      freshness,
      sourceCitation: source,
      issuingAuthority: authority,
    });
  }

  const checklist = PREPARATION_CHECKLIST_ITEMS.map((item) => ({
    id: item.id,
    sourceId: item.sourceId,
    text: item.translations?.[langInfo.resolvedLanguageCode] || item.translations.en,
    sourceUrl: allSources[item.sourceId]?.canonicalUrl || null,
    lastVerifiedAt: allSources[item.sourceId]?.lastVerifiedAt || null,
  }));

  const glossary = EMERGENCY_GLOSSARY.map((item) => ({
    term: item.term,
    sourceId: item.sourceId,
    definition: item.translations?.[langInfo.resolvedLanguageCode] || item.translations.en,
    sourceUrl: allSources[item.sourceId]?.canonicalUrl || null,
  }));

  const notices = [];
  const warnings = [];
  if (langInfo.isFallback || langInfo.languageModel.supportStatus !== LANGUAGE_SUPPORT_STATUS.SUPPORTED) {
    notices.push(langInfo.disclosureNotice);
  }
  if (isOffline) notices.push(langInfo.uiCopy.offlineBanner);
  if (countryModel.supportStatus === COUNTRY_SUPPORT_STATUS.UNSUPPORTED) {
    warnings.push(langInfo.uiCopy.unsupportedCountryBanner);
  }
  if (hasConflict) warnings.push(langInfo.uiCopy.conflictBanner);
  if (hasStale) warnings.push(langInfo.uiCopy.staleBanner);

  const profileEmpty =
    profile &&
    (!profile.selectedContacts || profile.selectedContacts.length === 0) &&
    (!profile.policyReferences || profile.policyReferences.length === 0) &&
    (!profile.documentLocationHints || profile.documentLocationHints.length === 0);

  let workflowState = WORKFLOW_STATES.READY;
  if (isLocked) workflowState = WORKFLOW_STATES.LOCKED;
  else if (isOffline) workflowState = WORKFLOW_STATES.OFFLINE_CACHED;
  else if (countryModel.supportStatus === COUNTRY_SUPPORT_STATUS.UNSUPPORTED) {
    workflowState = WORKFLOW_STATES.UNSUPPORTED_COUNTRY;
  } else if (hasConflict) workflowState = WORKFLOW_STATES.CONFLICTING_SOURCES;
  else if (hasStale) workflowState = WORKFLOW_STATES.STALE_CONTENT;
  else if (langInfo.isFallback) workflowState = WORKFLOW_STATES.UNSUPPORTED_LANGUAGE;
  else if (profileEmpty) workflowState = WORKFLOW_STATES.EMPTY;

  const workflowModel = {
    state: workflowState,
    hasConsent: Boolean(hasConsent),
    isEncrypted: Boolean(isEncrypted),
    isLocked: Boolean(isLocked),
    isOffline: Boolean(isOffline),
    notices,
    warnings,
    suppressedSourceIds,
    resolvedCountryCode: countryModel.code,
    resolvedLanguageCode: langInfo.resolvedLanguageCode,
    evaluatedAt: referenceDate,
  };

  return {
    country: countryModel,
    language: langInfo,
    layers,
    checklist,
    glossary,
    workflow: workflowModel,
    disclaimers: {
      authoritativeBoundary: AUTHORITATIVE_BOUNDARY_NOTICE,
      privacyMinimisation: PRIVACY_MINIMISATION_NOTICE,
    },
  };
}

// ---------------------------------------------------------------------------
// Printable, JSON, & Markdown Safe Exporters
// ---------------------------------------------------------------------------

export function buildPrintableEmergencyBrief({
  routed,
  profile = null,
  includePersonalVaultHints = false,
  generatedAt = new Date().toISOString(),
} = {}) {
  const lines = [];
  lines.push('INDIAN FAMILY EMERGENCY CONTACT & OVERSEAS DOCUMENT ACCESS VAULT');
  lines.push(`Generated: ${generatedAt}`);
  lines.push(`Destination: ${routed?.country?.name || 'Unknown'} (${routed?.country?.code || '--'})`);
  lines.push(`Language: ${routed?.language?.languageModel?.name || 'English'} (${routed?.language?.disclosureNotice || ''})`);
  lines.push('');
  lines.push(`NOTICE: ${AUTHORITATIVE_BOUNDARY_NOTICE}`);
  lines.push(`PRIVACY: ${PRIVACY_MINIMISATION_NOTICE}`);
  lines.push('');

  if (routed?.workflow?.warnings?.length) {
    lines.push('WARNINGS:');
    for (const w of routed.workflow.warnings) lines.push(`- ${w}`);
    lines.push('');
  }

  for (const [layerKey, title] of [
    [RULE_LAYERS.INDIAN_AUTHORITY, 'LAYER 1: INDIAN AUTHORITY & MISSION RULES'],
    [RULE_LAYERS.DESTINATION_GOVERNMENT, 'LAYER 2: DESTINATION GOVERNMENT RULES'],
    [RULE_LAYERS.THIRD_PARTY_PROVIDER, 'LAYER 3: THIRD-PARTY PROVIDER POLICIES'],
  ]) {
    const items = routed?.layers?.[layerKey] || [];
    lines.push(title);
    if (items.length === 0) {
      lines.push('- No mapped items for this selection.');
    } else {
      for (const item of items) {
        lines.push(`- ${item.title}`);
        lines.push(`  Guidance: ${item.actionableNotice}`);
        if (item.sourceCitation) {
          lines.push(
            `  Source: ${item.issuingAuthority?.name || item.sourceCitation.issuingAuthorityId} | URL: ${item.sourceCitation.canonicalUrl} | Effective: ${item.sourceCitation.effectiveDate} | Verified: ${item.sourceCitation.lastVerifiedAt} | v${item.sourceCitation.version}`
          );
        }
      }
    }
    lines.push('');
  }

  lines.push('PREPAREDNESS CHECKLIST:');
  for (const chk of routed?.checklist || []) {
    const checked = Boolean(profile?.checklistProgress?.[chk.id]);
    lines.push(`- [${checked ? 'x' : ' '}] ${chk.text}`);
  }
  lines.push('');

  if (includePersonalVaultHints && profile) {
    lines.push(`VAULT SUMMARY (Trip: ${profile.travellerLabel || 'Unspecified'} | Expires: ${profile.expiresAt})`);
    lines.push('Selected Trusted Family Contacts:');
    for (const c of profile.selectedContacts || []) {
      lines.push(`- ${c.displayLabel} (${c.relationship}, ${c.preferredChannel}): ${c.reachabilityHint}`);
    }
    lines.push('Policy References:');
    for (const p of profile.policyReferences || []) {
      lines.push(`- ${p.providerName} (${p.policyType}): ${p.referenceHint} | Stored at: ${p.storageLocationHint}`);
    }
    lines.push('Document-Location Hints (No Raw Scans):');
    for (const d of profile.documentLocationHints || []) {
      lines.push(`- ${d.documentCategory}: ${d.physicalOrDigitalLocationHint} (Custodian: ${d.custodianRole})`);
    }
  } else {
    lines.push('Personal vault hints omitted by default (enable opt-in brief inclusion to print decrypted hints).');
  }

  return lines.join('\n');
}

export function exportVaultGuidanceJson({
  routed,
  profile = null,
  includePersonalVaultHints = false,
  generatedAt = new Date().toISOString(),
} = {}) {
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    countryCode: routed?.country?.code || 'XX',
    languageCode: routed?.language?.resolvedLanguageCode || 'en',
    translationProvenance: routed?.language?.translationStatus,
    workflowState: routed?.workflow?.state,
    disclaimers: [AUTHORITATIVE_BOUNDARY_NOTICE, PRIVACY_MINIMISATION_NOTICE],
    layers: {
      indianAuthority: (routed?.layers?.[RULE_LAYERS.INDIAN_AUTHORITY] || []).map((r) => ({
        id: r.id,
        title: r.title,
        suppressed: r.freshness.suppressed,
        canonicalUrl: r.sourceCitation?.canonicalUrl,
        lastVerifiedAt: r.sourceCitation?.lastVerifiedAt,
      })),
      destinationGovernment: (routed?.layers?.[RULE_LAYERS.DESTINATION_GOVERNMENT] || []).map((r) => ({
        id: r.id,
        title: r.title,
        suppressed: r.freshness.suppressed,
        canonicalUrl: r.sourceCitation?.canonicalUrl,
        lastVerifiedAt: r.sourceCitation?.lastVerifiedAt,
      })),
      thirdPartyProvider: (routed?.layers?.[RULE_LAYERS.THIRD_PARTY_PROVIDER] || []).map((r) => ({
        id: r.id,
        title: r.title,
        suppressed: r.freshness.suppressed,
        canonicalUrl: r.sourceCitation?.canonicalUrl,
        lastVerifiedAt: r.sourceCitation?.lastVerifiedAt,
      })),
    },
    checklist: (routed?.checklist || []).map((c) => ({
      id: c.id,
      text: c.text,
      done: Boolean(profile?.checklistProgress?.[c.id]),
    })),
    personalVaultSummary:
      includePersonalVaultHints && profile
        ? {
            travellerLabel: profile.travellerLabel,
            selectedContacts: profile.selectedContacts,
            policyReferences: profile.policyReferences,
            documentLocationHints: profile.documentLocationHints,
            expiresAt: profile.expiresAt,
          }
        : null,
  };
  return JSON.stringify(payload, null, 2);
}

export function exportVaultGuidanceMarkdown({
  routed,
  profile = null,
  includePersonalVaultHints = false,
  generatedAt = new Date().toISOString(),
} = {}) {
  const plain = buildPrintableEmergencyBrief({
    routed,
    profile,
    includePersonalVaultHints,
    generatedAt,
  });
  return `# Indian Family Emergency & Overseas Document Access Brief\n\n\`\`\`text\n${plain}\n\`\`\`\n`;
}
