/**
 * Privacy-conscious redaction and URL safety helpers (#6486).
 *
 * Reuses repository utilities (`src/utils/dataMinimization.js` and
 * `src/utils/safeContent.js`) and adds shelter/authority-correction-specific
 * masking for reference IDs, official badge numbers, phone/email/UPI strings,
 * and precise personal coordinates before saving drafts locally or exporting.
 */

import {
  minimizeForExternal,
  stripUrlForSharing,
} from '../../utils/dataMinimization.js';
import {
  safeHttpUrl,
  sanitizePlainText,
} from '../../utils/safeContent.js';

const EXTRA_SHELTER_PATTERNS = [
  // UPI or email-like handles
  [/\b[A-Za-z0-9._%+-]{2,}@[A-Za-z0-9.-]{2,}(?=\b|$)/g, '[REDACTED_CONTACT]'],
  // Official employee / badge / ticket / shelter notice references
  [/\b(?:DDMA|SDMA|SHL|CORR|NOTICE|REF|ACK|GRV|TKT|EMP|ID)-[A-Z0-9-]{3,}\b/gi, '[REDACTED_REF]'],
  // Ration / disability / medical card IDs prefixed explicitly
  [/\b(?:UDID|PMJAY|ABHA|RATION)\s*[:#=-]?\s*[A-Z0-9-]{6,}\b/gi, '[REDACTED_ID]'],
  // 10+ consecutive digits (landline/account/ID strings missed by mobile pattern)
  [/\b\d{10,18}\b/g, '[REDACTED_NUMBER]'],
  // OTP / passcode mentions
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{3,8}\b/gi, '[REDACTED_CODE]'],
];

/**
 * Strips markup, control chars, personal data, secrets, and reference numbers
 * from user-entered text before local storage, preview, or export.
 */
export function redactUserText(value = '', { max = 1200, multiline = true } = {}) {
  const cleaned = sanitizePlainText(String(value ?? ''), { max, multiline });
  let masked = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_SHELTER_PATTERNS) {
    masked = masked.replace(pattern, replacement);
  }
  return masked;
}

/**
 * Detects whether automatic privacy redaction changed user input.
 */
export function detectSensitiveRedactions(value = '', options = {}) {
  const raw = sanitizePlainText(String(value ?? ''), {
    max: options.max ?? 1200,
    multiline: options.multiline ?? true,
  });
  const redacted = redactUserText(raw, options);
  return {
    changed: redacted !== raw,
    redacted,
  };
}

/**
 * Masks a user-entered reference code (e.g., local notice or ticket number)
 * so only the last 4 characters remain visible in summaries.
 */
export function maskReferenceId(rawRef = '') {
  const clean = sanitizePlainText(String(rawRef ?? ''), { max: 80, multiline: false });
  if (!clean) return '';
  if (clean.length <= 4) return '••••';
  return `••••${clean.slice(-4)}`;
}

/**
 * Returns a validated http(s) URL stripped of query params and fragments.
 */
export function safeOfficialUrl(url = '') {
  const valid = safeHttpUrl(url);
  if (!valid) return '';
  return stripUrlForSharing(valid) || valid;
}
