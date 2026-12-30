/**
 * @file privacy.js
 * @description Privacy safeguards, sensitive-key blocking, PII text redaction,
 * official HTTPS URL enforcement, RBAC permission boundaries for moderation and editorial
 * review, and formula-safe CSV/JSON export controls (#5607).
 */

import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';
import { OUT_OF_SCOPE_NOTICE, REVIEW_STATUSES } from './schemas.js';

export const ROLES = Object.freeze({
  PUBLIC_VIEWER: 'public_viewer',
  CONTRIBUTOR: 'contributor',
  REVIEWER: 'reviewer',
  EDITOR: 'editor',
  MAINTAINER: 'maintainer',
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.PUBLIC_VIEWER]: 'Public Viewer',
  [ROLES.CONTRIBUTOR]: 'Civic Contributor',
  [ROLES.REVIEWER]: 'Editorial Reviewer',
  [ROLES.EDITOR]: 'Data Registry Editor',
  [ROLES.MAINTAINER]: 'Portal Maintainer',
});

export const PERMISSIONS = Object.freeze({
  READ_PUBLIC_DISCLOSURES: 'read_public_disclosures',
  INSPECT_PROVENANCE: 'inspect_provenance',
  SUBMIT_PUBLIC_NOTE: 'submit_public_note',
  FLAG_SOURCE_ISSUE: 'flag_source_issue',
  EXPORT_PUBLIC_DISCLOSURE: 'export_public_disclosure',
  VIEW_MODERATION_QUEUE: 'view_moderation_queue',
  TRIAGE_MODERATION_ITEM: 'triage_moderation_item',
  HOLD_SENSITIVE_RECORD: 'hold_sensitive_record',
  VERIFY_MODERATION_ITEM: 'verify_moderation_item',
  RESOLVE_CONFLICT_ITEM: 'resolve_conflict_item',
  RUN_INGESTION_BATCH: 'run_ingestion_batch',
  EXPORT_AUDIT_BUNDLE: 'export_audit_bundle',
});

const ROLE_PERMISSION_MATRIX = Object.freeze({
  [ROLES.PUBLIC_VIEWER]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DISCLOSURES,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DISCLOSURE,
  ]),
  [ROLES.CONTRIBUTOR]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DISCLOSURES,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DISCLOSURE,
    PERMISSIONS.VIEW_MODERATION_QUEUE,
  ]),
  [ROLES.REVIEWER]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DISCLOSURES,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DISCLOSURE,
    PERMISSIONS.VIEW_MODERATION_QUEUE,
    PERMISSIONS.TRIAGE_MODERATION_ITEM,
    PERMISSIONS.HOLD_SENSITIVE_RECORD,
    PERMISSIONS.VERIFY_MODERATION_ITEM,
  ]),
  [ROLES.EDITOR]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DISCLOSURES,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DISCLOSURE,
    PERMISSIONS.VIEW_MODERATION_QUEUE,
    PERMISSIONS.TRIAGE_MODERATION_ITEM,
    PERMISSIONS.HOLD_SENSITIVE_RECORD,
    PERMISSIONS.VERIFY_MODERATION_ITEM,
    PERMISSIONS.RESOLVE_CONFLICT_ITEM,
    PERMISSIONS.RUN_INGESTION_BATCH,
    PERMISSIONS.EXPORT_AUDIT_BUNDLE,
  ]),
  [ROLES.MAINTAINER]: Object.freeze(Object.values(PERMISSIONS)),
});

export function normalizeRole(role) {
  if (typeof role !== 'string') return ROLES.PUBLIC_VIEWER;
  const key = role.trim().toLowerCase();
  return Object.hasOwn(ROLE_PERMISSION_MATRIX, key) ? key : ROLES.PUBLIC_VIEWER;
}

export function hasPermission(role, permission) {
  return ROLE_PERMISSION_MATRIX[normalizeRole(role)].includes(permission);
}

export function assertPermission(role, permission) {
  if (!hasPermission(role, permission)) {
    throw new Error(
      `Permission denied: role "${ROLE_LABELS[normalizeRole(role)]}" lacks "${permission}".`,
    );
  }
}

export const ALLOWED_MODERATION_TRANSITIONS = Object.freeze({
  queued: Object.freeze([
    'under_review',
    'conflict_unresolved',
    'held_sensitive',
    'needs_official_source',
    'rejected',
  ]),
  under_review: Object.freeze([
    'conflict_unresolved',
    'held_sensitive',
    'needs_official_source',
    'verified_for_update',
    'rejected',
  ]),
  conflict_unresolved: Object.freeze(['under_review', 'verified_for_update', 'rejected']),
  held_sensitive: Object.freeze(['under_review', 'rejected']),
  needs_official_source: Object.freeze(['under_review', 'verified_for_update', 'rejected']),
  verified_for_update: Object.freeze(['resolved_applied', 'under_review']),
  resolved_applied: Object.freeze([]),
  rejected: Object.freeze([]),
});

const TRANSITION_PERMISSION = Object.freeze({
  under_review: PERMISSIONS.TRIAGE_MODERATION_ITEM,
  conflict_unresolved: PERMISSIONS.TRIAGE_MODERATION_ITEM,
  held_sensitive: PERMISSIONS.HOLD_SENSITIVE_RECORD,
  needs_official_source: PERMISSIONS.TRIAGE_MODERATION_ITEM,
  rejected: PERMISSIONS.TRIAGE_MODERATION_ITEM,
  verified_for_update: PERMISSIONS.VERIFY_MODERATION_ITEM,
  resolved_applied: PERMISSIONS.RESOLVE_CONFLICT_ITEM,
});

export function canTransitionModeration(role, currentStatus, nextStatus, { containsSensitive = false } = {}) {
  if (!REVIEW_STATUSES.includes(nextStatus)) return false;
  const allowed = ALLOWED_MODERATION_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) return false;
  if (containsSensitive && ['verified_for_update', 'resolved_applied'].includes(nextStatus)) {
    return false;
  }
  const needed = TRANSITION_PERMISSION[nextStatus];
  return needed ? hasPermission(role, needed) : false;
}

export const FORBIDDEN_SENSITIVE_KEYS = Object.freeze([
  'aadhaar',
  'aadhar',
  'pan',
  'panNumber',
  'bankAccount',
  'accountNumber',
  'ifsc',
  'upiId',
  'phone',
  'mobile',
  'email',
  'homeAddress',
  'residentialAddress',
  'citizenName',
  'staffName',
  'officerPhone',
  'personalPhone',
  'otp',
  'password',
  'biometric',
]);

const SENSITIVE_TEXT_RULES = Object.freeze([
  { id: 'email', re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, replacement: '[redacted-email]' },
  { id: 'aadhaar', re: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[redacted-id-12]' },
  { id: 'phone', re: /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[redacted-phone]' },
  { id: 'pan', re: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[redacted-pan]' },
  { id: 'ifsc', re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g, replacement: '[redacted-ifsc]' },
  { id: 'upi', re: /\b[a-z0-9._-]{2,}@(?:upi|ybl|okaxis|okicici|okhdfcbank|oksbi|paytm|ibl)\b/gi, replacement: '[redacted-upi]' },
  { id: 'bank_or_secret', re: /\b(?:account(?:\s*no\.?| number)?|otp|password|passcode)\s*[:=#-]?\s*\S+/gi, replacement: '[redacted-secret]' },
  { id: 'labeled_person', re: /\b(?:officer|resident|employee|signatory|engineer)\s*[:=-]\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}/g, replacement: '[redacted-person]' },
]);

export function findForbiddenSensitiveKeys(value, path = '') {
  if (!value || typeof value !== 'object') return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => findForbiddenSensitiveKeys(item, `${path}[${index}]`));
  }
  const found = [];
  for (const [key, item] of Object.entries(value)) {
    const nextPath = path ? `${path}.${key}` : key;
    const lowered = key.toLowerCase();
    if (FORBIDDEN_SENSITIVE_KEYS.some((bad) => lowered === bad.toLowerCase())) {
      found.push(nextPath);
    }
    if (item && typeof item === 'object') {
      found.push(...findForbiddenSensitiveKeys(item, nextPath));
    }
  }
  return found;
}

export function detectSensitiveText(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const hits = [];
  for (const rule of SENSITIVE_TEXT_RULES) {
    rule.re.lastIndex = 0;
    if (rule.re.test(value)) hits.push(rule.id);
    rule.re.lastIndex = 0;
  }
  return hits;
}

export function redactSensitiveText(value, max = 600) {
  let clean = sanitizePlainText(value, { max, multiline: false });
  for (const rule of SENSITIVE_TEXT_RULES) {
    rule.re.lastIndex = 0;
    clean = clean.replace(rule.re, rule.replacement);
    rule.re.lastIndex = 0;
  }
  return clean.trim();
}

export function isOfficialGovernmentUrl(value) {
  const safe = safeHttpUrl(value);
  if (!safe) return false;
  try {
    const url = new URL(safe);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    return (
      host === 'gov.in' ||
      host.endsWith('.gov.in') ||
      host === 'nic.in' ||
      host.endsWith('.nic.in') ||
      host === 'edu.in' ||
      host.endsWith('.edu.in') ||
      host === 'ac.in' ||
      host.endsWith('.ac.in') ||
      host.endsWith('.gov')
    );
  } catch {
    return false;
  }
}

/**
 * Neutralizes spreadsheet formula injection (CSV/TSV cells starting with =, +, -, @, tab, CR).
 */
export function csvSafeCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildExportEnvelope(payload, { includePublicSubmissions = false, role = ROLES.PUBLIC_VIEWER } = {}) {
  if (includePublicSubmissions) {
    assertPermission(role, PERMISSIONS.EXPORT_AUDIT_BUNDLE);
  } else {
    assertPermission(role, PERMISSIONS.EXPORT_PUBLIC_DISCLOSURE);
  }
  return {
    schemaVersion: '1.0.0',
    disclaimer: OUT_OF_SCOPE_NOTICE,
    publicSubmissionIncluded: Boolean(includePublicSubmissions),
    ...payload,
  };
}
