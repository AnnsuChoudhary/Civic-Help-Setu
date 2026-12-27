/**
 * Privacy-conscious sanitization and redaction for user-entered exam references.
 * Reuses repository-level dataMinimization and safeContent utilities.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText, safeHttpUrl } from '../../utils/safeContent.js';

const EXAM_SENSITIVE_PATTERNS = [
  // Bank IFSC code: 4 letters + 0 + 6 alphanumeric
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI ID-like pattern (after email check in dataMinimization, still catch short handles)
  [/\b[a-zA-Z0-9._-]{2,}@(?:upi|okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm)\b/gi, '[REDACTED_UPI]'],
  // OTP / PIN mentions
  [/\b(?:otp|pin|passcode)\s*[:=#-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Bank account / long numeric reference (>= 9 digits)
  [/\b\d{9,18}\b/g, '[REDACTED_NUMBER]'],
  // UDID / certificate / roll / hall-ticket labelled values
  [/\b(?:udid|roll\s*(?:no|number)?|hall\s*ticket|admit\s*(?:card)?\s*(?:no|id)|reg(?:istration)?\s*(?:no|id)|app(?:lication)?\s*(?:no|id)|account\s*(?:no|number)?|a\/c)\s*[:=#-]\s*[A-Z0-9/-]{4,}/gi, '[REDACTED_EXAM_REF]'],
  // Date-of-birth style explicit label
  [/\b(?:dob|date\s*of\s*birth)\s*[:=#-]?\s*\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/gi, '[REDACTED_DOB]'],
];

/**
 * Redacts personal data, secrets, and exam-specific identifiers from free text.
 */
export function redactExamText(input = '') {
  const cleaned = sanitizePlainText(input, { max: 2000, multiline: true });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXAM_SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted;
}

/**
 * Detects whether a user-entered string appears to contain sensitive data
 * that should NOT be saved or printed in full.
 */
export function detectSensitiveEntries(input = '') {
  const text = String(input || '');
  if (!text.trim()) return [];
  const findings = [];
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) findings.push('Possible Aadhaar-like 12-digit number');
  if (/\b[A-Z]{5}[0-9]{4}[A-Z]\b/i.test(text)) findings.push('Possible PAN number');
  if (/(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/.test(text)) findings.push('Possible phone number');
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text)) findings.push('Possible email address');
  if (/\b[A-Z]{4}0[A-Z0-9]{6}\b/i.test(text)) findings.push('Possible bank IFSC code');
  if (/\b\d{9,18}\b/.test(text)) findings.push('Long numeric ID / bank account / roll number');
  if (/\b(?:otp|pin|password|passcode)\s*[:=#-]?\s*[A-Za-z0-9]{4,}/i.test(text)) findings.push('Possible OTP, PIN, or password');
  if (/\b(?:dob|date\s*of\s*birth)\s*[:=#-]?\s*\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/i.test(text)) findings.push('Possible date of birth');
  return findings;
}

/**
 * Returns a masked display label for a candidate-entered reference code.
 * Never exposes more than the last 2 characters of non-demo inputs.
 */
export function maskReferenceCode(raw = '') {
  const cleaned = sanitizePlainText(raw, { max: 60, multiline: false });
  if (!cleaned) return '';
  if (/^••••(?:-[A-Z0-9]{2})?$/.test(cleaned)) {
    return cleaned;
  }
  if (/^DEMO-/i.test(cleaned)) {
    return cleaned.replace(/[^A-Za-z0-9-]/g, '').slice(0, 24);
  }
  const alnum = cleaned.replace(/[^A-Za-z0-9]/g, '');
  if (alnum.length <= 4) return '••••';
  return `••••-${alnum.slice(-2).toUpperCase()}`;
}

/**
 * Validates and normalizes an external official URL, returning '' if unsafe.
 */
export function safeOfficialUrl(url) {
  return safeHttpUrl(url);
}
