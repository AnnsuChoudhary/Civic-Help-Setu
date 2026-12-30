/**
 * @file privacy.js
 * @description Privacy minimization, redaction, safe HTTPS URL handling, and
 * CSV formula-injection neutralization for the Drinking Water Quality Testing
 * and Contamination Response Navigator (#7281).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_REDACTION_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Indian vehicle registration numbers
  [/\b[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,2}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE]'],
  // IFSC codes
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm)\b/gi, '[REDACTED_UPI]'],
  // House / flat / door / plot numbers
  [/\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|s\.?no\.?|k\.?no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,14}\b/gi, '[REDACTED_ADDRESS]'],
  // Water utility, consumer, meter, sample, complaint, RTI, JJM reference IDs
  [
    /\b(?:CMP|COMP|RTI|CAN|CON|METER|MTR|SMP|SAMPLE|LAB|DJB|BMC|BWSSB|CMWSSB|HMWSSB|PHED|JJM|WQMIS|KWA|GWSSB|WATCO|WBPHE|TWAD|MJP|UPJN)[-/][A-Z0-9/-]{4,}\b/gi,
    '[REDACTED_REF]',
  ],
  // Bank / account numbers
  [/\b(?:acct?|account|a\/c)\s*(?:no\.?|number)?\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
];

/**
 * Strips markup, secrets, personal identifiers, and utility/sample/complaint
 * reference IDs from free text before saving locally or exporting.
 */
export function redactWaterNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Reports sensitive pattern categories found in raw input so the UI can warn
 * the user transparently whenever automatic redaction removes something.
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
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase());
    }
    pattern.lastIndex = 0;
  }
  return Array.from(new Set(findings));
}

/**
 * Allows HTTPS URLs only, rejecting http:, javascript:, data:, vbscript:, and credentials.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Strips query strings and fragments before displaying/exporting a shareable HTTPS URL.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Quotes a CSV cell and neutralizes spreadsheet formula injection prefixes.
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Sanitizes a report/response follow-up entry before local persistence or export.
 */
export function sanitizeReportEntryForStorage(entry) {
  return {
    id: sanitizePlainText(String(entry?.id || ''), { max: 80, multiline: false }),
    shortLabel: redactWaterNote(entry?.shortLabel || '', { max: 100, multiline: false }),
    areaHint: redactWaterNote(entry?.areaHint || '', { max: 120, multiline: false }),
    stateId: sanitizePlainText(String(entry?.stateId || 'generic'), { max: 40, multiline: false }),
    supplySetting: sanitizePlainText(String(entry?.supplySetting || 'urban_piped'), {
      max: 40,
      multiline: false,
    }),
    issueCategory: sanitizePlainText(String(entry?.issueCategory || 'discoloured_turbid_water'), {
      max: 40,
      multiline: false,
    }),
    labPathway: sanitizePlainText(String(entry?.labPathway || 'govt_phed_ulb_lab'), {
      max: 40,
      multiline: false,
    }),
    stage: sanitizePlainText(String(entry?.stage || 'draft_prepared'), {
      max: 40,
      multiline: false,
    }),
    reportedDate: sanitizePlainText(String(entry?.reportedDate || ''), {
      max: 10,
      multiline: false,
    }),
    nextFollowUpDate: sanitizePlainText(String(entry?.nextFollowUpDate || ''), {
      max: 10,
      multiline: false,
    }),
    authorityResponseNote: redactWaterNote(entry?.authorityResponseNote || '', {
      max: 600,
      multiline: true,
    }),
    remediationAction: redactWaterNote(entry?.remediationAction || '', {
      max: 400,
      multiline: true,
    }),
    retestConfirmed: Boolean(entry?.retestConfirmed),
    noSensitiveDataConfirmed: Boolean(entry?.noSensitiveDataConfirmed),
    dataKind: 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry?.updatedAt || ''), { max: 25, multiline: false }),
  };
}
