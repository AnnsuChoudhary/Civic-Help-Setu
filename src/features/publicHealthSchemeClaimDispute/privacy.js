/**
 * @file privacy.js
 * @description Privacy minimization, sensitive health/identity redaction,
 * HTTPS-only URL enforcement, and CSV formula-injection neutralization for
 * the Public Health Scheme Claim Rejection and Hospital Empanelment Dispute
 * guide (#6934).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_HEALTH_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // ABHA IDs (14 digits, optionally 2-4-4-4)
  [/\b\d{2}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ABHA]'],
  // PM-JAY / Ayushman / Family / Scheme / Pre-auth / Claim / HEM / Hospital IDs
  [
    /\b(?:PMJAY|ABPMJAY|MJPJAY|CGHS|ECHS|ESIC|SHA|DGRC|SGRC|NGRC|CGRMS|PREAUTH|CLAIM|CLM|HEM|TPA|ISA|CASE|POL|POLICY|UHID|MRN|IPD|OPD|CPGRAMS)[-/:#\s]*[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
    '[REDACTED_SCHEME_ID]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm|axl|fbl)\b/gi, '[REDACTED_UPI]'],
  // Bank account references
  [/\b(?:acct?|account|a\/c|bank\s*no\.?)\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // House / flat / ward-bed / room numbers
  [
    /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|ward\s*bed|bed\s*no\.?|room\s*no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_ADDRESS]',
  ],
  // Explicit patient/beneficiary/diagnosis labels that should not be saved
  [
    /\b(?:patient\s*name|beneficiary\s*name|diagnosis|disease|prescription)\s*[:=-]\s*[^\n,;]{2,60}/gi,
    '[REDACTED_HEALTH_INFO]',
  ],
];

/**
 * Strips markup, secrets, personal identifiers, scheme/claim/pre-auth IDs,
 * and labeled clinical details from free-text inputs before saving locally
 * or generating copyable drafts.
 */
export function redactHealthDisputeNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_HEALTH_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Detects which sensitive data categories appear in text so the UI can warn
 * residents transparently without echoing back the sensitive value itself.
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
    if (afterBase.includes('[REDACTED_LOCATION]')) findings.push('GPS coordinates');
    if (afterBase.includes('[REDACTED_REF]')) findings.push('reference ID');
    if (afterBase.includes('[REDACTED_SECRET]')) findings.push('token or credential');
    if (afterBase.includes('[REDACTED_ID]')) findings.push('ID document number');
  }

  for (const [pattern, label] of EXTRA_HEALTH_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(cleaned)) {
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase().replace(/_/g, ' '));
    }
    pattern.lastIndex = 0;
  }

  return Array.from(new Set(findings));
}

/**
 * Allows HTTPS URLs only, rejecting http:, javascript:, data:, credentials,
 * or control characters.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Strips query parameters and fragments from HTTPS URLs before displaying or
 * copying links externally.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Escapes CSV cells and neutralizes spreadsheet formula injection characters
 * (`=`, `+`, `-`, `@`, tab, CR).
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
    id: sanitizePlainText(String(entry?.id || ''), { max: 80, multiline: false }),
    shortLabel: redactHealthDisputeNote(entry?.shortLabel || '', { max: 100, multiline: false }),
    districtHint: redactHealthDisputeNote(entry?.districtHint || '', { max: 100, multiline: false }),
    stateId: sanitizePlainText(String(entry?.stateId || ''), { max: 40, multiline: false }),
    schemeTier: sanitizePlainText(String(entry?.schemeTier || 'pmjay'), { max: 40, multiline: false }),
    disputeType: sanitizePlainText(String(entry?.disputeType || 'claim_rejection'), { max: 50, multiline: false }),
    localContext: sanitizePlainText(String(entry?.localContext || 'private_empanelled'), { max: 40, multiline: false }),
    stage: sanitizePlainText(String(entry?.stage || 'draft_prepared'), { max: 40, multiline: false }),
    eventDate: sanitizePlainText(String(entry?.eventDate || ''), { max: 10, multiline: false }),
    nextReviewDate: sanitizePlainText(String(entry?.nextReviewDate || ''), { max: 10, multiline: false }),
    safeNotes: redactHealthDisputeNote(entry?.safeNotes || '', { max: 600, multiline: true }),
    writtenNoticeReceived: Boolean(entry?.writtenNoticeReceived),
    dataKind: 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry?.updatedAt || ''), { max: 25, multiline: false }),
  };
}
