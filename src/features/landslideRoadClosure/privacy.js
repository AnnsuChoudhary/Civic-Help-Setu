/**
 * @file privacy.js
 * @description Data-minimization and sensitive-data redaction helpers for the
 * Landslide-Prone Road Closure Notice Tracker (#6488).
 * Reuses repository-wide helpers from src/utils/dataMinimization.js and
 * src/utils/safeContent.js.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  {
    label: 'OTP / verification code',
    pattern: /\b(?:otp|one[\s-]?time[\s-]?password|verification\s*code|passcode)\s*[:=#-]?\s*\d{4,8}\b/gi,
    replacement: '[REDACTED_OTP]',
  },
  {
    label: 'Password / PIN',
    pattern: /\b(?:password|passwd|pwd|pin\s*code|login\s*pin|mpin|upi\s*pin)\s*[:=]\s*[^\s,;]+/gi,
    replacement: '[REDACTED_CREDENTIAL]',
  },
  {
    label: 'Bank account number',
    pattern: /\b(?:a\/c|acct|account(?:\s*no\.?|\s*number)?)\s*[:=#-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    label: 'IFSC code',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED_IFSC]',
  },
  {
    label: 'UPI ID',
    pattern: /\b[A-Za-z0-9._-]{2,64}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl|apl)\b/gi,
    replacement: '[REDACTED_UPI]',
  },
  {
    label: 'Payment card number',
    pattern: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    replacement: '[REDACTED_CARD]',
  },
  {
    label: 'Driving licence number',
    pattern: /\b[A-Z]{2}[-\s]?\d{2}[-\s]?(?:19|20)\d{2}[-\s]?\d{7}\b/g,
    replacement: '[REDACTED_ID]',
  },
  {
    label: 'Vehicle registration number',
    pattern: /\b[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{4}\b/g,
    replacement: '[REDACTED_VEHICLE_REF]',
  },
];

const REPO_REDACTION_LABELS = [
  { token: '[REDACTED_SECRET]', label: 'Secret / token' },
  { token: '[REDACTED_EMAIL]', label: 'Email address' },
  { token: '[REDACTED_PHONE]', label: 'Phone number' },
  { token: '[REDACTED_AADHAAR]', label: '12-digit ID / Aadhaar-like number' },
  { token: '[REDACTED_PAN]', label: 'PAN-like identifier' },
  { token: '[REDACTED_ID]', label: 'Identity document number' },
  { token: '[REDACTED_REF]', label: 'Personal reference ID' },
  { token: '[REDACTED_LOCATION]', label: 'Precise coordinates' },
];

/**
 * Strips HTML/control chars and redacts personal identifiers, credentials,
 * vehicle numbers, and precise coordinates before saving locally or printing.
 *
 * @param {unknown} input
 * @param {{ maxLength?: number }} [options]
 * @returns {{ text: string, redactedKinds: string[], hadSensitiveData: boolean }}
 */
export function redactSensitiveText(input, { maxLength = 1500 } = {}) {
  const cleaned = sanitizePlainText(input, { max: maxLength, multiline: true });
  if (!cleaned) {
    return { text: '', redactedKinds: [], hadSensitiveData: false };
  }

  const foundLabels = new Set();
  let next = cleaned;

  for (const rule of EXTRA_SENSITIVE_PATTERNS) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(next)) {
      foundLabels.add(rule.label);
      rule.pattern.lastIndex = 0;
      next = next.replace(rule.pattern, rule.replacement);
    }
  }

  next = minimizeForExternal(next);

  for (const marker of REPO_REDACTION_LABELS) {
    if (next.includes(marker.token)) {
      foundLabels.add(marker.label);
    }
  }

  const redactedKinds = Array.from(foundLabels);
  return {
    text: next,
    redactedKinds,
    hadSensitiveData: redactedKinds.length > 0,
  };
}

/**
 * Detects whether text contains prohibited sensitive data or credentials.
 */
export function detectSensitiveData(input) {
  const result = redactSensitiveText(input);
  return {
    safe: !result.hadSensitiveData,
    findings: result.redactedKinds,
  };
}

/**
 * Redacts all user-editable string fields inside a saved local reference note.
 */
export function sanitizeReferenceEntry(entry = {}) {
  const fieldsToRedact = ['referenceCode', 'corridorLabel', 'authorityNote', 'observationNote'];
  const redactedKinds = new Set();
  const sanitized = { ...entry };

  for (const field of fieldsToRedact) {
    if (field in entry) {
      const res = redactSensitiveText(entry[field], { maxLength: field === 'referenceCode' ? 80 : 600 });
      sanitized[field] = res.text;
      res.redactedKinds.forEach((label) => redactedKinds.add(label));
    }
  }

  const findings = Array.from(redactedKinds);
  return {
    entry: sanitized,
    redactedKinds: findings,
    hadSensitiveData: findings.length > 0,
  };
}

export function isSafeHttpUrl(value) {
  return Boolean(safeHttpUrl(value));
}

export { safeHttpUrl, sanitizePlainText };
