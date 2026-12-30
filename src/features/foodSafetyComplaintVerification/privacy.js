/**
 * @file privacy.js
 * @description Data minimization, sensitive-pattern redaction, HTTPS-only URL
 * validation, and CSV formula-injection neutralization for the Food Safety
 * Complaint Investigation and FSSAI Licence Verification Guide (#6935).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_REDACTION_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Indian vehicle registration numbers
  [/\b[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,2}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE]'],
  // IFSC codes
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm)\b/gi, '[REDACTED_UPI]'],
  // House / flat / door / plot identifiers
  [/\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|s\.?no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi, '[REDACTED_ADDRESS]'],
  // Bank account numbers
  [/\b(?:acct?|account|a\/c)\s*(?:no\.?|number)?\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // Payment card / order / invoice / complaint / RTI / sample / notice reference IDs
  [/\b(?:ORD|INV|BILL|RCPT|CMP|COMP|FSC|RTI|SMP|FORM|NTC|ACK)[-/][A-Z0-9/-]{4,}\b/gi, '[REDACTED_REF]'],
  // 13–19 digit payment-card-like strings with separators (e.g. 4111-1111-1111-1111)
  [/\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{1,7}\b/g, '[REDACTED_CARD]'],
];

/**
 * Strips markup, credentials, personal identifiers, and order/complaint refs
 * from free text before storing locally or generating downloadable drafts.
 * Note: An unspaced 14-digit public FSSAI business identifier is NOT matched
 * by the Aadhaar (12-digit) or separated-card patterns.
 */
export function redactFoodSafetyNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Detects whether free text contains sensitive data so the UI can warn the
 * user transparently when auto-redaction removes fields.
 */
export function detectSensitivePatterns(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const findings = [];
  const cleaned = sanitizePlainText(value, { max: 2500, multiline: true });
  const afterBase = minimizeForExternal(cleaned);
  if (afterBase !== cleaned) {
    if (afterBase.includes('[REDACTED_EMAIL]')) findings.push('email address');
    if (afterBase.includes('[REDACTED_PHONE]')) findings.push('phone number');
    if (afterBase.includes('[REDACTED_AADHAAR]')) findings.push('Aadhaar-like number');
    if (afterBase.includes('[REDACTED_PAN]')) findings.push('PAN-like identifier');
    if (afterBase.includes('[REDACTED_LOCATION]')) findings.push('exact GPS coordinates');
    if (afterBase.includes('[REDACTED_REF]')) findings.push('reference ID');
    if (afterBase.includes('[REDACTED_SECRET]')) findings.push('token or credential');
    if (afterBase.includes('[REDACTED_ID]')) findings.push('ID document number');
  }
  for (const [pattern, label] of EXTRA_REDACTION_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(cleaned)) {
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase());
    }
    pattern.lastIndex = 0;
  }
  return Array.from(new Set(findings));
}

/**
 * Allows strictly HTTPS URLs with no embedded credentials or dangerous schemes.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Strips query parameters and fragments before showing or exporting external URLs.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR).
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Keeps only numeric digits up to 14 characters for a public business FSSAI ID.
 */
export function sanitizePublicFssaiNumber(value) {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/\D/g, '');
  return digits.length === 14 ? digits : '';
}

/**
 * Sanitizes a follow-up entry before localStorage persistence or export.
 */
export function sanitizeFollowUpForStorage(entry) {
  return {
    id: sanitizePlainText(String(entry.id || ''), { max: 80, multiline: false }),
    shortLabel: redactFoodSafetyNote(entry.shortLabel || '', { max: 100, multiline: false }),
    areaHint: redactFoodSafetyNote(entry.areaHint || '', { max: 120, multiline: false }),
    stateId: sanitizePlainText(String(entry.stateId || ''), { max: 40, multiline: false }),
    issueCategory: sanitizePlainText(String(entry.issueCategory || ''), { max: 40, multiline: false }),
    businessScope: sanitizePlainText(String(entry.businessScope || 'unknown'), { max: 40, multiline: false }),
    fssaiNumber: sanitizePublicFssaiNumber(entry.fssaiNumber || ''),
    stage: sanitizePlainText(String(entry.stage || 'draft_prepared'), { max: 40, multiline: false }),
    observedDate: sanitizePlainText(String(entry.observedDate || ''), { max: 10, multiline: false }),
    nextReviewDate: sanitizePlainText(String(entry.nextReviewDate || ''), { max: 10, multiline: false }),
    publicObservationNotes: redactFoodSafetyNote(entry.publicObservationNotes || '', { max: 600, multiline: true }),
    anonymousPreference: entry.anonymousPreference !== false,
    sealedSamplePreserved: Boolean(entry.sealedSamplePreserved),
    dataKind: 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry.updatedAt || ''), { max: 25, multiline: false }),
  };
}
