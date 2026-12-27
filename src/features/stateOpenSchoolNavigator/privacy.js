/**
 * @file privacy.js
 * @description Authority URL allowlist checks, PII/reference scanning & redaction,
 * masked reference helpers, unsafe-claim guardrails, and CWE-1236-safe CSV
 * neutralization for Issue #6491.
 */

import { ALLOWED_AUTHORITY_HOSTS } from './catalog.js';

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /(?:\+91[\s-]?)?[6-9]\d{9}\b/g;
const AADHAAR_SPACED_PATTERN = /\b\d{4}\s\d{4}\s\d{4}\b/g;
const AADHAAR_COMPACT_PATTERN = /\b(?:aadhaar|uidai|aadhar)[\s:#-]*\d{12}\b/gi;
const PAN_PATTERN = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
const BANK_ACCOUNT_PATTERN =
  /\b(?:acct|account|a\/c|acc|utr|txn|rrn)(?:\s+(?:no\.?|number|id))?[\s.:#-]*\d{9,18}\b/gi;
const LONG_DIGIT_REF_PATTERN = /\b\d{10,16}\b/g;
const UPI_PATTERN =
  /\b[a-z0-9._-]{2,}@(?:okicici|oksbi|okhdfcbank|okaxis|ybl|ibl|paytm|upi|apl)\b/gi;
const CREDENTIAL_PATTERN =
  /\b(?:otp|pin|password|passcode|secret|mpin|login[\s_-]*pass)[\s:=#-]*[a-z0-9@#$_-]{3,}/gi;

const PII_DETECTORS = [
  { category: 'email', pattern: EMAIL_PATTERN },
  { category: 'phone', pattern: PHONE_PATTERN },
  { category: 'aadhaar', pattern: AADHAAR_SPACED_PATTERN },
  { category: 'aadhaar', pattern: AADHAAR_COMPACT_PATTERN },
  { category: 'pan', pattern: PAN_PATTERN },
  { category: 'bank_or_txn_ref', pattern: BANK_ACCOUNT_PATTERN },
  { category: 'long_numeric_id', pattern: LONG_DIGIT_REF_PATTERN },
  { category: 'upi', pattern: UPI_PATTERN },
  { category: 'credential', pattern: CREDENTIAL_PATTERN },
];

const UNSAFE_CLAIM_PATTERNS = [
  /\b(?:civic\s+help\s+setu|this\s+(?:tool|navigator|page|app))\s+(?:has\s+)?(?:submitted|filed|approved|verified|issued|guaranteed)\s+(?:my|the|your)?\s*(?:admission|application|eligibility|subject\s+change|hall\s+ticket|certificate|marksheet)\b/i,
  /\b(?:guaranteed?\s+(?:pass|admission|approval|refund|certificate))\b/i,
];

/**
 * Validates that an external link uses HTTPS without embedded credentials and resolves
 * to an allowlisted official authority domain.
 */
export function isSafeAuthorityUrl(rawUrl, allowedHosts = ALLOWED_AUTHORITY_HOSTS) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, status: 'unavailable', normalizedUrl: '', host: '' };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, status: 'invalid_url', normalizedUrl: '', host: '' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, status: 'invalid_url', normalizedUrl: '', host: '' };
  }
  if (parsed.protocol === 'http:') {
    return {
      valid: false,
      status: 'insecure_http',
      normalizedUrl: '',
      host: parsed.hostname.toLowerCase(),
    };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, status: 'invalid_url', normalizedUrl: '', host: '' };
  }

  const host = parsed.hostname.toLowerCase();
  if (Array.isArray(allowedHosts) && allowedHosts.length > 0) {
    const allowed = allowedHosts.some((entry) => {
      const normalized = String(entry).toLowerCase();
      return host === normalized || host.endsWith(`.${normalized}`);
    });
    if (!allowed) {
      return { valid: false, status: 'unlisted_host', normalizedUrl: '', host };
    }
  }

  return { valid: true, status: 'verified', normalizedUrl: parsed.toString(), host };
}

/**
 * Scans user-supplied text for PII, credentials, or unmasked enrolment/payment IDs.
 */
export function scanSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitive: false, categories: [] };
  }
  const found = [];
  for (const detector of PII_DETECTORS) {
    detector.pattern.lastIndex = 0;
    if (detector.pattern.test(text) && !found.includes(detector.category)) {
      found.push(detector.category);
    }
    detector.pattern.lastIndex = 0;
  }
  return { hasSensitive: found.length > 0, categories: found };
}

/**
 * Redacts PII, credentials, and long numeric identifiers from free-form text.
 */
export function redactSensitiveText(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(EMAIL_PATTERN, '[REDACTED-EMAIL]')
    .replace(CREDENTIAL_PATTERN, '[REDACTED-CREDENTIAL]')
    .replace(AADHAAR_SPACED_PATTERN, '[REDACTED-ID]')
    .replace(AADHAAR_COMPACT_PATTERN, '[REDACTED-ID]')
    .replace(PAN_PATTERN, '[REDACTED-PAN]')
    .replace(UPI_PATTERN, '[REDACTED-UPI]')
    .replace(BANK_ACCOUNT_PATTERN, '[REDACTED-REF]')
    .replace(PHONE_PATTERN, '[REDACTED-PHONE]')
    .replace(LONG_DIGIT_REF_PATTERN, '[REDACTED-REF]');
}

/**
 * Converts a user-entered reference (enrolment / roll / receipt) into a masked
 * format showing only up to the last 4 characters.
 */
export function maskReferenceCode(rawRef) {
  if (typeof rawRef !== 'string') return '';
  const trimmed = rawRef.trim();
  if (!trimmed) return '';
  const compact = trimmed.replace(/\s+/g, '');
  if (compact.length <= 4) return 'XXXX';
  return `XXXX-${compact.slice(-4).toUpperCase()}`;
}

/**
 * Rejects claims implying Civic Help Setu submits forms, verifies eligibility, or
 * guarantees board approval/pass outcomes.
 */
export function scanUnsafeClaims(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasUnsafeClaim: false, reasons: [] };
  }
  const reasons = [];
  if (UNSAFE_CLAIM_PATTERNS.some((re) => re.test(text))) {
    reasons.push(
      'Civic Help Setu cannot submit applications, verify eligibility, or guarantee approval/results. Phrase your note factually for the official board authority.',
    );
  }
  return { hasUnsafeClaim: reasons.length > 0, reasons };
}

/**
 * Neutralizes CSV cells against spreadsheet formula injection (CWE-1236) and redacts PII.
 */
export function sanitizeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  const cleaned = redactSensitiveText(str).replace(/\r\n|\r|\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
