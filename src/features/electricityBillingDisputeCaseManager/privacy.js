/**
 * @file privacy.js
 * @description Data-minimization, redaction of personal and utility account
 * identifiers, HTTPS-only URL enforcement, and CSV formula-injection defense
 * for the Electricity Billing Dispute and Meter Testing Case Manager (#7283).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_REDACTION_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Electricity consumer / CA / K / IVRS / service / meter / USC numbers
  [
    /\b(?:ca|k|ivrs|sc|usc|bp|rr|consumer|acct?|account|meter|service)\s*(?:no\.?|number|id|#)?\s*[:#=-]?\s*[A-Z0-9/-]{5,20}\b/gi,
    '[REDACTED_UTILITY_ID]',
  ],
  // CGRF / Ombudsman / DISCOM / Sec 126 / complaint docket IDs
  [
    /\b(?:cgrf|omb|ombudsman|discom|docket|cmp|comp|grf|uue|sec126|brpl|bypl|tpddl|msedcl|bescom|tnpdcl|mvvnl|puvvnl|wbsedcl)[-/][A-Z0-9/-]{3,}\b/gi,
    '[REDACTED_REF]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [
    /\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm)\b/gi,
    '[REDACTED_UPI]',
  ],
  // House / flat / plot / door / survey numbers
  [
    /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|s\.?no\.?|khasra)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_ADDRESS]',
  ],
  // Standalone long numeric IDs (9+ digits) that could be bank, consumer, or Aadhaar IDs
  [/(?<!\d)\d{9,18}(?!\d)/g, '[REDACTED_NUMBER]'],
];

/**
 * Strips markup, credentials, personal identifiers, and electricity account /
 * meter / grievance reference IDs before saving locally or exporting.
 */
export function redactCaseText(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Detects which sensitive pattern categories appeared in raw text so the UI
 * can show a clear privacy notice whenever automatic redaction triggers.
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
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').replace(/_/g, ' ').toLowerCase());
    }
    pattern.lastIndex = 0;
  }

  return Array.from(new Set(findings));
}

/**
 * Allows only HTTPS URLs without embedded credentials or dangerous protocols.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Removes query strings and fragments before displaying/sharing an external URL.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR) and quotes cell.
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Sanitizes a local follow-up case log entry prior to persistence or export.
 */
export function sanitizeCaseLogForStorage(entry = {}) {
  return {
    id: sanitizePlainText(String(entry.id || ''), { max: 80, multiline: false }),
    shortLabel: redactCaseText(entry.shortLabel || '', { max: 100, multiline: false }),
    stateId: sanitizePlainText(String(entry.stateId || ''), { max: 40, multiline: false }),
    discomId: sanitizePlainText(String(entry.discomId || ''), { max: 60, multiline: false }),
    disputeType: sanitizePlainText(String(entry.disputeType || 'abnormal_bill'), { max: 40, multiline: false }),
    stage: sanitizePlainText(String(entry.stage || 'bill_review_draft'), { max: 40, multiline: false }),
    triggerDate: sanitizePlainText(String(entry.triggerDate || ''), { max: 10, multiline: false }),
    nextDeadlineDate: sanitizePlainText(String(entry.nextDeadlineDate || ''), { max: 10, multiline: false }),
    notes: redactCaseText(entry.notes || '', { max: 600, multiline: true }),
    dataKind: 'local_case_note',
    updatedAt: sanitizePlainText(String(entry.updatedAt || ''), { max: 25, multiline: false }),
  };
}
