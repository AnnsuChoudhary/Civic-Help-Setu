/**
 * @file privacy.js
 * @description Privacy-preserving redaction, URL sanitization, and reference masking
 * for the Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 *
 * Reuses repository-standard `dataMinimization.js` and `safeContent.js` helpers and adds
 * dust-monitoring-specific patterns (vehicle registration plates, OTPs, bank/IFSC/UPI,
 * and municipal/SPCB complaint reference codes).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl as repoSafeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';
import { isAllowedOfficialUrl } from './schema.js';

const DOMAIN_REDACTION_PATTERNS = [
  // Indian vehicle registration plates (e.g., MH12AB1234, DL 01 C AA 1234)
  [/\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/gi, '[REDACTED_PLATE]'],
  // One-time passwords
  [/\b(?:otp|one[\s-]?time[\s-]?password)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // IFSC codes
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI IDs (handle@provider)
  [/\b[A-Za-z0-9._-]{2,}@(?:upi|ybl|oksbi|okhdfcbank|okaxis|okicici|paytm|ibl|axl|apl)\b/gi, '[REDACTED_UPI]'],
  // Bank account numbers explicitly labeled
  [/\b(?:a\/c|acct|account)\s*(?:no\.?|number|#)?\s*[:=-]?\s*\d{9,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // Municipal / pollution-board complaint or notice reference IDs embedded in free text
  [/\b(?:MCD|BMC|BBMP|GCC|DPCC|MPCB|KSPCB|TNPCB|CPCB|CAQM|PGMS|CPGRAMS)[/-][A-Z0-9/-]{4,}\b/gi, '[REDACTED_REF]'],
  // Decimal GPS coordinates with optional N/S/E/W markers
  [/\b\d{1,2}\.\d{3,}\s*°?\s*[NS]\s*[,;]?\s*\d{1,3}\.\d{3,}\s*°?\s*[EW]\b/gi, '[REDACTED_LOCATION]'],
];

/**
 * Strips markup, control characters, secrets, PII, vehicle plates, and exact GPS
 * coordinates from citizen-entered free text before local storage or print export.
 */
export function redactFreeText(value, maxLength = 800) {
  const plain = sanitizePlainText(value, { max: maxLength, multiline: true });
  if (!plain) return '';
  const minimized = minimizeForExternal(plain);
  return DOMAIN_REDACTION_PATTERNS
    .reduce((out, [pattern, label]) => out.replace(pattern, label), minimized)
    .trim();
}

/**
 * Masks a user-entered complaint, ticket, or notice reference so only the last
 * four alphanumeric characters remain visible (`MCD-2026-4821` -> `*********4821`).
 * Never stores the full reference code.
 */
export function maskReferenceCode(raw) {
  const plain = sanitizePlainText(raw, { max: 60, multiline: false }).replace(/\s+/g, '');
  if (!plain) return '';
  const alnumCount = (plain.match(/[A-Za-z0-9]/g) || []).length;
  if (alnumCount <= 4) {
    return '*'.repeat(Math.max(alnumCount, 4));
  }
  const tail = plain.slice(-4);
  const maskedPrefix = '*'.repeat(Math.min(Math.max(plain.length - 4, 4), 16));
  return `${maskedPrefix}${tail}`;
}

/**
 * Returns true if the input appears to contain personal, credential, or plate data
 * that should be warned about and automatically redacted.
 */
export function detectSensitiveContent(raw) {
  const plain = sanitizePlainText(raw, { max: 2000, multiline: true });
  if (!plain) return false;
  return redactFreeText(plain, 2000) !== plain;
}

/**
 * Safely returns an HTTPS `.gov.in` / `.nic.in` URL or empty string.
 */
export function safeOfficialHref(url) {
  const sanitized = repoSafeHttpUrl(url);
  if (!sanitized || !isAllowedOfficialUrl(sanitized)) return '';
  return sanitized;
}

/**
 * Strips query parameters and fragments from shareable official URLs.
 */
export function shareableOfficialUrl(url) {
  const safe = safeOfficialHref(url);
  if (!safe) return '';
  return stripUrlForSharing(safe);
}

/**
 * Builds a privacy-safe local note record before persisting to browser storage.
 * Raw reference numbers are never stored — only `maskedRefCode`.
 */
export function sanitizeLocalNoteRecord(draft, nowIsoDate) {
  const rawSummary = String(draft?.summary || '');
  const rawCorridor = String(draft?.corridorLabel || '');
  const rawWard = String(draft?.wardLabel || '');
  const rawRef = String(draft?.externalRefCode || '');

  const redactionTriggered =
    detectSensitiveContent(rawSummary)
    || detectSensitiveContent(rawCorridor)
    || detectSensitiveContent(rawWard);

  return {
    id: sanitizePlainText(draft?.id || `note-${Date.now()}`, { max: 64, multiline: false }),
    dataKind: 'local_user_note',
    recordClass: 'citizen_report',
    verificationStatus: 'unverified_citizen_note',
    submittedToGovernment: false,
    stateId: sanitizePlainText(draft?.stateId || 'OTHER', { max: 16, multiline: false }),
    wardLabel: redactFreeText(rawWard, 80),
    corridorLabel: redactFreeText(rawCorridor, 120),
    issueType: sanitizePlainText(draft?.issueType || 'uncovered_stockpile', { max: 48, multiline: false }),
    observedDate: sanitizePlainText(draft?.observedDate || nowIsoDate, { max: 10, multiline: false }),
    summary: redactFreeText(rawSummary, 800),
    maskedRefCode: maskReferenceCode(rawRef),
    sourceUrl: safeOfficialHref(draft?.sourceUrl || ''),
    redactionApplied: redactionTriggered,
    savedAt: nowIsoDate,
  };
}
