/**
 * Privacy-by-default detection and redaction utilities for the
 * Government School Transfer Certificate Delay and Escalation Guide (#6093).
 *
 * Prohibits storing or exporting passwords, OTPs, full identity numbers
 * (Aadhaar, PAN, student IDs / roll numbers), bank account/IFSC details,
 * phone numbers, email addresses, JWT tokens, or raw document uploads.
 */

export const PRIVACY_REMINDER =
  'Do not enter Aadhaar numbers, OTPs, passwords, bank credentials, full account numbers, student IDs, phone numbers, emails, or copies of identity documents.';

export const SENSITIVE_PATTERNS = Object.freeze([
  {
    code: 'JWT_TOKEN',
    label: 'Authentication token',
    regex: /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.?[A-Za-z0-9_./+-]*/g,
  },
  {
    code: 'RAW_BASE64_DOC',
    label: 'Embedded document/file upload',
    regex: /data:(?:application|image)\/[A-Za-z0-9.+-]+;base64,[A-Za-z0-9+/=]{40,}/gi,
  },
  {
    code: 'AADHAAR_NUMBER',
    label: '12-digit Aadhaar-like number',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  },
  {
    code: 'PAN_NUMBER',
    label: 'PAN-like identifier',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  },
  {
    code: 'IFSC_CODE',
    label: 'Bank IFSC code',
    regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
  },
  {
    code: 'BANK_ACCOUNT',
    label: 'Long bank/account-like number (9-18 digits)',
    regex: /\b\d{9,18}\b/g,
  },
  {
    code: 'PHONE_NUMBER',
    label: 'Phone/mobile number',
    regex: /(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g,
  },
  {
    code: 'EMAIL_ADDRESS',
    label: 'Email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    code: 'OTP_VALUE',
    label: 'OTP / verification code',
    regex: /\b(?:otp|one[\s-]?time[\s-]?password|verification\s+code|pin)\s*(?:is|[:=])\s*\d{4,8}\b/gi,
  },
  {
    code: 'PASSWORD_CREDENTIAL',
    label: 'Password or secret credential',
    regex: /\b(?:password|passcode|secret|auth[\s_-]?token|bank\s+pin)\s*(?:is|[:=])\s*\S+/gi,
  },
  {
    code: 'STUDENT_ID',
    label: 'Full student ID / PEN / roll number',
    regex: /\b(?:roll\s*(?:no|number)|student\s*id|pen\s*(?:no|number)|admission\s*(?:no|number)|aadhaar)\s*(?:is|[:=#-])\s*[A-Za-z0-9/-]{5,}/gi,
  },
]);

/**
 * Strips angle brackets and normalizes whitespace safely.
 * @param {unknown} value
 * @returns {string}
 */
export function cleanPlainText(value) {
  return String(value ?? '').replace(/[<>]/g, '').trim();
}

/**
 * Detects prohibited sensitive patterns in a string.
 * Returns unique issue descriptors without echoing matched secret values.
 * @param {unknown} value
 * @returns {Array<{ code: string, label: string }>}
 */
export function detectSensitiveData(value) {
  const text = String(value ?? '');
  if (!text.trim()) return [];
  const found = [];
  const seen = new Set();

  for (const rule of SENSITIVE_PATTERNS) {
    const matcher = new RegExp(rule.regex.source, rule.regex.flags);
    if (matcher.test(text) && !seen.has(rule.code)) {
      seen.add(rule.code);
      found.push({ code: rule.code, label: rule.label });
    }
  }
  return found;
}

/**
 * Returns true if any prohibited sensitive pattern is present.
 * @param {unknown} value
 * @returns {boolean}
 */
export function hasSensitiveData(value) {
  return detectSensitiveData(value).length > 0;
}

/**
 * Redacts sensitive patterns from text for safe logs, previews, and exports.
 * @param {unknown} value
 * @returns {string}
 */
export function redactSensitiveText(value) {
  let text = String(value ?? '');
  if (!text) return '';

  for (const rule of SENSITIVE_PATTERNS) {
    const matcher = new RegExp(rule.regex.source, rule.regex.flags);
    text = text.replace(matcher, `[REDACTED:${rule.code}]`);
  }
  return text;
}

/**
 * Scans an object of string fields and returns a map of fieldName -> issue labels.
 * @param {Record<string, unknown>} record
 * @returns {Record<string, Array<{ code: string, label: string }>>}
 */
export function scanFieldsForSensitiveData(record = {}) {
  const issues = {};
  for (const [key, val] of Object.entries(record)) {
    if (typeof val !== 'string') continue;
    const found = detectSensitiveData(val);
    if (found.length > 0) {
      issues[key] = found;
    }
  }
  return issues;
}
