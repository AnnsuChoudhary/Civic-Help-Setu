/**
 * @file privacy.js
 * @description Data minimization, redaction, HTTPS-only URL checks, and CSV
 * formula-injection protection for the Electricity Connection Guide for Tenants
 * and Informal Settlement Residents (#7284).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_REDACTION_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Electricity consumer / CA / K / IVRS / service connection / meter numbers
  [
    /\b(?:ca|k|ivrs|bp|sc|service|consumer|meter|acct?|account|a\/c|reg(?:istration)?)\s*(?:no\.?|number|id|#)?\s*[:#=-]?\s*[A-Z0-9-]{6,20}\b/gi,
    '[REDACTED_UTILITY_ID]',
  ],
  // Grievance / CGRF / Ombudsman / application reference codes
  [
    /\b(?:CGRF|OMB|DISCOM|APP|REQ|CMP|COMP|TKT|DERC|MERC|TNERC|UPERC|GERC|OERC|WBERC|KERC|RERC)[-/][A-Z0-9/-]{4,}\b/gi,
    '[REDACTED_REF]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm)\b/gi, '[REDACTED_UPI]'],
  // House / flat / room / plot / jhuggi / door numbers
  [
    /\b(?:house|flat|apt|apartment|room|door|plot|jhuggi|basti|survey|h\.?no\.?|s\.?no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_ADDRESS]',
  ],
  // Standalone 10-18 digit numeric identifiers (e.g. bank/account/meter numbers)
  [/\b\d{10,18}\b/g, '[REDACTED_NUMBER]'],
];

/**
 * Strips markup, secrets, personal identifiers, and electricity account/meter IDs
 * from free-text inputs before saving locally, previewing drafts, or exporting.
 */
export function redactResidentNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Detects sensitive patterns so the UI can warn the user transparently when
 * personal or utility identifiers were redacted.
 */
export function detectSensitivePatterns(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const findings = [];
  const cleaned = sanitizePlainText(value, { max: 2000, multiline: true });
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
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase().replace(/_/g, ' '));
    }
    pattern.lastIndex = 0;
  }
  return Array.from(new Set(findings));
}

/**
 * Allows only valid HTTPS URLs with no embedded credentials or dangerous schemes.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Strips query strings and fragments before displaying or copying external URLs.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Neutralizes CSV formula injection (`=`, `+`, `-`, `@`, tab, CR) and quotes cell.
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Sanitizes a follow-up entry before local persistence or export.
 */
export function sanitizeFollowUpForStorage(entry) {
  return {
    id: sanitizePlainText(String(entry.id || ''), { max: 80, multiline: false }),
    shortLabel: redactResidentNote(entry.shortLabel || '', { max: 100, multiline: false }),
    stateId: sanitizePlainText(String(entry.stateId || ''), { max: 40, multiline: false }),
    tenancySituation: sanitizePlainText(String(entry.tenancySituation || ''), { max: 48, multiline: false }),
    stage: sanitizePlainText(String(entry.stage || 'preparing_documents'), { max: 40, multiline: false }),
    submittedDate: sanitizePlainText(String(entry.submittedDate || ''), { max: 10, multiline: false }),
    nextFollowUpDate: sanitizePlainText(String(entry.nextFollowUpDate || ''), { max: 10, multiline: false }),
    notes: redactResidentNote(entry.notes || '', { max: 600, multiline: true }),
    noSensitiveDataConfirmed: Boolean(entry.noSensitiveDataConfirmed),
    dataKind: 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry.updatedAt || ''), { max: 25, multiline: false }),
  };
}
