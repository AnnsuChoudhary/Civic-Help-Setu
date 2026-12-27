/**
 * Privacy-conscious redaction and URL safety helpers (#6489).
 *
 * Reuses repository utilities (`src/utils/dataMinimization.js` and
 * `src/utils/safeContent.js`) and adds relief-donation-specific masking
 * for UPI handles, bank account numbers, IFSC codes, OTPs, and receipt/
 * challan references entered by citizens locally.
 */

import {
  minimizeForExternal,
  stripUrlForSharing,
} from '../../utils/dataMinimization.js';
import {
  safeHttpUrl,
  sanitizePlainText,
} from '../../utils/safeContent.js';

const EXTRA_DONATION_PATTERNS = [
  // UPI IDs (e.g. name@okaxis, 9876543210@ybl)
  [/\b[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}(?=\b|$)/g, '[REDACTED_UPI_OR_EMAIL]'],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // OTP / PIN mentions
  [/\b(?:otp|pin|cvv|passcode)\s*[:=-]?\s*\d{3,8}\b/gi, '[REDACTED_OTP]'],
  // Card-like sequences (13-19 digits with optional spaces/dashes)
  [/\b(?:\d[ -]?){13,19}\b/g, '[REDACTED_CARD_OR_ACCOUNT]'],
  // Bank account numbers (9-18 consecutive digits)
  [/\b\d{9,18}\b/g, '[REDACTED_ACCOUNT]'],
  // Receipt / challan / gate pass references (e.g. RCPT-2026-0042, CHL-12345, GP-9081)
  [/\b(?:RCPT|CHL|CHALLAN|GP|DON|REF|ACK)-[A-Z0-9-]{3,}\b/gi, '[REDACTED_RECEIPT_REF]'],
];

/**
 * Redacts personal data, secrets, financial identifiers, and reference IDs
 * from user-entered text before local storage or printable output.
 */
export function redactCitizenText(value = '', { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(String(value ?? ''), { max, multiline });
  let masked = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_DONATION_PATTERNS) {
    masked = masked.replace(pattern, replacement);
  }
  return masked;
}

/**
 * Returns whether redaction modified the input text (useful for transparent UX notices).
 */
export function detectSensitiveRedactions(value = '') {
  const raw = sanitizePlainText(String(value ?? ''), { max: 1000, multiline: true });
  const redacted = redactCitizenText(raw, { max: 1000, multiline: true });
  return {
    changed: redacted !== raw,
    redacted,
  };
}

/**
 * Safe display label for donor notes / pledges (never stores raw personal phone/ID).
 */
export function maskReceiptReference(rawRef = '') {
  const clean = sanitizePlainText(String(rawRef ?? ''), { max: 80, multiline: false });
  if (!clean) return '';
  if (clean.length <= 4) return '••••';
  const tail = clean.slice(-4);
  return `••••${tail}`;
}

/**
 * Validates and strips query/fragment parameters before displaying or sharing official URLs.
 */
export function safeOfficialUrl(url = '') {
  const valid = safeHttpUrl(url);
  if (!valid) return '';
  return stripUrlForSharing(valid) || valid;
}
