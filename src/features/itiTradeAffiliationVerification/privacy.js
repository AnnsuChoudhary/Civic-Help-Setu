/**
 * @file privacy.js
 * @description Data-minimization, redaction, and safe URL helpers for
 * District ITI Trade Affiliation, Workshop Equipment and Apprenticeship Seat
 * Verification (#6492).
 *
 * Reuses repository-wide helpers from src/utils/dataMinimization.js and
 * src/utils/safeContent.js so personal IDs, contact details, trainee roll
 * numbers, and credentials are stripped before local storage or printing.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_PATTERNS = [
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
    label: 'Trainee roll / PRN / registration ID',
    pattern: /\b(?:roll(?:\s*no\.?)?|prn|reg(?:istration)?(?:\s*id|\s*no\.?)|trainee\s*id|candidate\s*id)\s*[:=#-]?\s*[A-Z0-9/-]{5,24}\b/gi,
    replacement: '[REDACTED_TRAINEE_REF]',
  },
];

const REPO_MARKERS = [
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
 * Redacts sensitive personal data and credentials from free-text input.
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

  const found = new Set();
  let next = cleaned;

  for (const rule of EXTRA_PATTERNS) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(next)) {
      found.add(rule.label);
      rule.pattern.lastIndex = 0;
      next = next.replace(rule.pattern, rule.replacement);
    }
  }

  next = minimizeForExternal(next);

  for (const marker of REPO_MARKERS) {
    if (next.includes(marker.token)) {
      found.add(marker.label);
    }
  }

  const redactedKinds = Array.from(found);
  return {
    text: next,
    redactedKinds,
    hadSensitiveData: redactedKinds.length > 0,
  };
}

/**
 * Checks whether an input string contains sensitive personal identifiers.
 *
 * @param {unknown} input
 * @returns {{ safe: boolean, findings: string[] }}
 */
export function detectSensitiveData(input) {
  const result = redactSensitiveText(input);
  return { safe: !result.hadSensitiveData, findings: result.redactedKinds };
}

/**
 * Validates a user-entered institute code (non-personal public reference such as
 * GR27000101 or PR27000209-DEMO) while rejecting phone numbers, emails, Aadhaar,
 * or trainee identifiers.
 *
 * @param {unknown} rawValue
 * @returns {{ valid: boolean, normalized: string, warning: string }}
 */
export function validateInstituteCodeInput(rawValue) {
  const text = sanitizePlainText(rawValue, { max: 40, multiline: false }).toUpperCase();
  if (!text) {
    return { valid: true, normalized: '', warning: '' };
  }

  const privacy = detectSensitiveData(text);
  if (!privacy.safe) {
    return {
      valid: false,
      normalized: '',
      warning: `Removed possible personal data (${privacy.findings.join(', ')}). Enter only a public institute MIS/DGT code.`,
    };
  }

  if (/^\d{10,12}$/.test(text)) {
    return {
      valid: false,
      normalized: '',
      warning: 'Do not enter a phone number or 12-digit ID. Public DGT/MIS codes start with GR/PR/GU/PU followed by digits.',
    };
  }

  if (!/^[A-Z]{2,4}[0-9A-Z-]{4,24}$/.test(text)) {
    return {
      valid: false,
      normalized: text,
      warning: 'Format should look like GR27000101 or PR27000209-DEMO (letters, digits, hyphens only).',
    };
  }

  return { valid: true, normalized: text, warning: '' };
}

/**
 * Redacts all user-editable fields of a discrepancy report draft.
 */
export function sanitizeReportDraft(draft = {}) {
  const fields = ['instituteCode', 'summary', 'evidenceDescription', 'referenceNote'];
  const redactedKinds = new Set();
  const sanitized = { ...draft };

  for (const field of fields) {
    if (field in draft) {
      const res = redactSensitiveText(draft[field], { maxLength: field === 'summary' ? 600 : 1200 });
      sanitized[field] = res.text;
      res.redactedKinds.forEach((k) => redactedKinds.add(k));
    }
  }

  const findings = Array.from(redactedKinds);
  return {
    draft: sanitized,
    redactedKinds: findings,
    hadSensitiveData: findings.length > 0,
  };
}

export function isSafeHttpUrl(value) {
  return Boolean(safeHttpUrl(value));
}

export { safeHttpUrl, sanitizePlainText };
