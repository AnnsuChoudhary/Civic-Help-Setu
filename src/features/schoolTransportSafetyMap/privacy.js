/**
 * @file privacy.js
 * @description Zero student-level location & PII guards, sensitive-key blocking,
 * automated text redaction, official HTTPS URL validation, least-privilege RBAC for
 * moderation and editorial review, and formula-safe CSV/JSON export controls (#5608).
 */

import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';
import {
  OUT_OF_SCOPE_NOTICE,
  REVIEW_STATUSES,
  STUDENT_PRIVACY_NOTICE,
} from './schemas.js';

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
  [ROLES.EDITOR]: 'Transport Data Editor',
  [ROLES.MAINTAINER]: 'Portal Maintainer',
});

export const PERMISSIONS = Object.freeze({
  READ_PUBLIC_DIRECTORY: 'read_public_directory',
  INSPECT_PROVENANCE: 'inspect_provenance',
  SUBMIT_PUBLIC_NOTE: 'submit_public_note',
  FLAG_SOURCE_ISSUE: 'flag_source_issue',
  EXPORT_PUBLIC_DIRECTORY: 'export_public_directory',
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
    PERMISSIONS.READ_PUBLIC_DIRECTORY,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DIRECTORY,
  ]),
  [ROLES.CONTRIBUTOR]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DIRECTORY,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DIRECTORY,
    PERMISSIONS.VIEW_MODERATION_QUEUE,
  ]),
  [ROLES.REVIEWER]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DIRECTORY,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DIRECTORY,
    PERMISSIONS.VIEW_MODERATION_QUEUE,
    PERMISSIONS.TRIAGE_MODERATION_ITEM,
    PERMISSIONS.HOLD_SENSITIVE_RECORD,
    PERMISSIONS.VERIFY_MODERATION_ITEM,
  ]),
  [ROLES.EDITOR]: Object.freeze([
    PERMISSIONS.READ_PUBLIC_DIRECTORY,
    PERMISSIONS.INSPECT_PROVENANCE,
    PERMISSIONS.SUBMIT_PUBLIC_NOTE,
    PERMISSIONS.FLAG_SOURCE_ISSUE,
    PERMISSIONS.EXPORT_PUBLIC_DIRECTORY,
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

export function canTransitionModeration(role, fromStatus, toStatus, { containsSensitive = false } = {}) {
  const normalizedRole = normalizeRole(role);
  if (!REVIEW_STATUSES.includes(fromStatus) || !REVIEW_STATUSES.includes(toStatus)) {
    return false;
  }
  const allowedTargets = ALLOWED_MODERATION_TRANSITIONS[fromStatus] || [];
  if (!allowedTargets.includes(toStatus)) return false;

  if (toStatus === 'held_sensitive') {
    return hasPermission(normalizedRole, PERMISSIONS.HOLD_SENSITIVE_RECORD);
  }
  if (['under_review', 'needs_official_source', 'rejected'].includes(toStatus)) {
    return hasPermission(normalizedRole, PERMISSIONS.TRIAGE_MODERATION_ITEM);
  }
  if (toStatus === 'conflict_unresolved') {
    return hasPermission(normalizedRole, PERMISSIONS.TRIAGE_MODERATION_ITEM);
  }
  if (toStatus === 'verified_for_update') {
    if (containsSensitive) return false;
    return hasPermission(normalizedRole, PERMISSIONS.VERIFY_MODERATION_ITEM);
  }
  if (toStatus === 'resolved_applied') {
    if (containsSensitive) return false;
    return hasPermission(normalizedRole, PERMISSIONS.RESOLVE_CONFLICT_ITEM);
  }
  return false;
}

const OFFICIAL_DOMAIN_SUFFIXES = Object.freeze(['.gov.in', '.nic.in', '.edu.in', '.ac.in']);

export function isOfficialGovernmentUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
  } catch {
    return false;
  }
}

export const FORBIDDEN_STUDENT_LOCATION_AND_PII_KEYS = Object.freeze([
  'studentName',
  'studentId',
  'childName',
  'childAge',
  'rollNumber',
  'apaarId',
  'penNumber',
  'guardianName',
  'parentName',
  'parentPhone',
  'studentHomeAddress',
  'homeAddress',
  'homeCoordinates',
  'studentCoordinates',
  'studentLocation',
  'pickupHouseNo',
  'dropHouseNo',
  'homeLat',
  'homeLng',
  'gpsTrack',
  'deviceLocation',
  'liveStudentTelemetry',
  'driverPhone',
  'driverName',
  'driverLicenceNo',
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'email',
  'phone',
  'mobile',
  'bankAccount',
  'ifsc',
  'upiId',
  'otp',
]);

const FORBIDDEN_KEY_SET = new Set(
  FORBIDDEN_STUDENT_LOCATION_AND_PII_KEYS.map((k) => k.toLowerCase()),
);

export function findForbiddenSensitiveKeys(value, prefix = '') {
  const found = [];
  if (!value || typeof value !== 'object') return found;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      found.push(...findForbiddenSensitiveKeys(item, `${prefix}[${idx}]`));
    });
    return found;
  }
  for (const [key, nested] of Object.entries(value)) {
    const fullPath = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_KEY_SET.has(key.toLowerCase())) {
      found.push(fullPath);
    }
    if (nested && typeof nested === 'object') {
      found.push(...findForbiddenSensitiveKeys(nested, fullPath));
    }
  }
  return found;
}

const TEXT_SENSITIVE_PATTERNS = Object.freeze([
  { id: 'email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, replacement: '[REDACTED_EMAIL]' },
  { id: 'indian_phone', pattern: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[REDACTED_PHONE]' },
  { id: 'aadhaar_like', pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED_ID]' },
  { id: 'pan_like', pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g, replacement: '[REDACTED_PAN]' },
  { id: 'gps_coords', pattern: /\b-?\d{1,2}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,}\b/g, replacement: '[REDACTED_COORDS]' },
  {
    id: 'student_or_home_label',
    pattern: /\b(?:Student|Child|Parent|Guardian|Driver|Conductor|Home\s*Address|House\s*No|Flat\s*No|Roll\s*No|APAAR)\s*[:#-]\s*[^,;\n]{2,60}/gi,
    replacement: '[REDACTED_PERSONAL_DETAIL]',
  },
]);

export function detectSensitiveText(text) {
  const clean = sanitizePlainText(String(text || ''), { max: 2000 });
  const hits = [];
  for (const { id, pattern } of TEXT_SENSITIVE_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(clean)) hits.push(id);
  }
  return hits;
}

export function redactSensitiveText(text, maxLen = 600) {
  let clean = sanitizePlainText(String(text || ''), { max: maxLen });
  for (const { pattern, replacement } of TEXT_SENSITIVE_PATTERNS) {
    pattern.lastIndex = 0;
    clean = clean.replace(pattern, replacement);
  }
  return clean.trim();
}

export function escapeCsvFormulaCell(value) {
  const raw = sanitizePlainText(String(value ?? ''), { max: 1500, multiline: false });
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function stripForbiddenKeysDeep(value) {
  if (Array.isArray(value)) return value.map((item) => stripForbiddenKeysDeep(item));
  if (!value || typeof value !== 'object') return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (FORBIDDEN_KEY_SET.has(key.toLowerCase())) continue;
    out[key] = stripForbiddenKeysDeep(item);
  }
  return out;
}

export function buildPublicExportHeader({ referenceDate, includePublicSubmissions = false }) {
  return {
    exportedAt: referenceDate,
    nonCertificationDisclaimer: OUT_OF_SCOPE_NOTICE,
    studentPrivacyDisclaimer: STUDENT_PRIVACY_NOTICE,
    includesUnverifiedPublicSubmissions: Boolean(includePublicSubmissions),
  };
}
