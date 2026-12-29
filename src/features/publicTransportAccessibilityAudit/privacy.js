/**
 * @file privacy.js
 * @description Privacy minimization, sensitive-data redaction, safe HTTPS URL
 * checks, and CSV formula-injection neutralization for the Public Transport
 * Accessibility Audit and Complaint Workflow (#7285).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_REDACTION_PATTERNS = [
  // OTP / verification codes / PINs
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Indian vehicle registration numbers (e.g. MH 12 AB 1234, DL-01-CA-9999)
  [/\b[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,2}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE]'],
  // PNR / Booking / Ticket numbers
  [/\b(?:pnr|ticket|booking|tkt|pass)\s*(?:no\.?|number|id)?\s*[:#=-]?\s*[A-Z0-9-]{6,16}\b/gi, '[REDACTED_TICKET]'],
  // UDID / Disability Certificate numbers (e.g. MH0123456789012345 or UDID-...)
  [/\b(?:udid|swavlamban|disability\s*(?:id|cert(?:ificate)?))\s*(?:no\.?|number|id)?\s*[:#=-]?\s*[A-Z0-9/-]{6,22}\b/gi, '[REDACTED_DISABILITY_ID]'],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm)\b/gi, '[REDACTED_UPI]'],
  // House / flat / door / plot numbers
  [/\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|s\.?no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi, '[REDACTED_ADDRESS]'],
  // Complaint / RailMadad / CPGRAMS / RTI / CCPD / SCPD reference IDs
  [/\b(?:CMP|COMP|RM|RAILMADAD|CPGRAMS|PG|RTI|CCPD|SCPD|BMTC|BEST|DTC|DMRC|CMRL|KMRL|MTC|BMRC)[-/][A-Z0-9/-]{4,}\b/gi, '[REDACTED_REF]'],
  // Bank / account numbers
  [/\b(?:acct?|account|a\/c)\s*(?:no\.?|number)?\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
];

/**
 * Strips HTML markup, secrets, personal identifiers, ticket/PNR codes,
 * disability card IDs, and complaint reference numbers from free text.
 */
export function redactCivicNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_REDACTION_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Detects which sensitive data categories were present in user text so the UI
 * can show a clear, plain-language privacy shield warning.
 */
export function detectSensitivePatterns(value) {
  if (typeof value !== 'string' || !value.trim()) return [];
  const findings = [];
  const cleaned = sanitizePlainText(value, { max: 2500, multiline: true });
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
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').replaceAll('_', ' ').toLowerCase());
    }
    pattern.lastIndex = 0;
  }

  return Array.from(new Set(findings));
}

/**
 * Checks whether a filename suggests sensitive personal or medical records
 * that should never be attached to an informational civic tool.
 */
export function looksLikeSensitiveFilename(filename) {
  if (typeof filename !== 'string' || !filename.trim()) return false;
  return /(?:^|[^a-z0-9])(?:aadhaar|aadhar|pan|passport|voter|udid|medical|prescription|discharge|diagnosis|bank|statement|salary|passbook)(?:$|[^a-z0-9])/i.test(
    filename
  );
}

/**
 * Allows only valid HTTPS URLs with no embedded credentials.
 */
export function safeHttpsUrl(value) {
  const candidate = safeHttpUrl(value);
  if (!candidate || !candidate.startsWith('https://')) return '';
  return candidate;
}

/**
 * Strips query parameters and hash fragments from HTTPS URLs before sharing.
 */
export function safeShareableHttpsUrl(value) {
  const valid = safeHttpsUrl(value);
  if (!valid) return '';
  const stripped = stripUrlForSharing(valid);
  return stripped && stripped.startsWith('https://') ? stripped : valid;
}

/**
 * Neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR).
 */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Sanitizes an accessible evidence metadata descriptor before storing locally.
 */
export function sanitizeEvidenceItemForStorage(item) {
  return {
    id: sanitizePlainText(String(item?.id || ''), { max: 80, multiline: false }),
    modality: sanitizePlainText(String(item?.modality || 'plain_text_log'), { max: 40, multiline: false }),
    sourceMode: item?.sourceMode === 'local_file_reference' ? 'local_file_reference' : 'metadata_only',
    summary: redactCivicNote(item?.summary || '', { max: 350, multiline: true }),
    altTextOrTranscript: redactCivicNote(item?.altTextOrTranscript || '', { max: 600, multiline: true }),
    fileLabel: redactCivicNote(item?.fileLabel || '', { max: 120, multiline: false }),
    fileType: sanitizePlainText(String(item?.fileType || ''), { max: 60, multiline: false }),
    fileSizeBytes: typeof item?.fileSizeBytes === 'number' && Number.isFinite(item.fileSizeBytes)
      ? Math.max(0, Math.floor(item.fileSizeBytes))
      : 0,
    facesAndPlatesRemoved: Boolean(item?.facesAndPlatesRemoved),
    noPersonalOrMedicalDataConfirmed: Boolean(item?.noPersonalOrMedicalDataConfirmed),
    capturedDate: sanitizePlainText(String(item?.capturedDate || ''), { max: 10, multiline: false }),
  };
}

/**
 * Sanitizes a follow-up tracker entry before persistence or export.
 */
export function sanitizeFollowUpForStorage(entry) {
  const evidenceItems = Array.isArray(entry?.evidenceItems)
    ? entry.evidenceItems.slice(0, 12).map(sanitizeEvidenceItemForStorage)
    : [];

  return {
    id: sanitizePlainText(String(entry?.id || ''), { max: 80, multiline: false }),
    shortLabel: redactCivicNote(entry?.shortLabel || '', { max: 120, multiline: false }),
    generalLocation: redactCivicNote(entry?.generalLocation || '', { max: 160, multiline: false }),
    jurisdictionId: sanitizePlainText(String(entry?.jurisdictionId || 'generic'), { max: 40, multiline: false }),
    assetType: sanitizePlainText(String(entry?.assetType || 'station'), { max: 40, multiline: false }),
    barrierType: sanitizePlainText(String(entry?.barrierType || ''), { max: 60, multiline: false }),
    operatorMode: sanitizePlainText(String(entry?.operatorMode || 'unknown_operator'), { max: 40, multiline: false }),
    severity: sanitizePlainText(String(entry?.severity || 'partial_barrier'), { max: 40, multiline: false }),
    stage: sanitizePlainText(String(entry?.stage || 'draft_prepared'), { max: 40, multiline: false }),
    observedDate: sanitizePlainText(String(entry?.observedDate || ''), { max: 10, multiline: false }),
    nextReviewDate: sanitizePlainText(String(entry?.nextReviewDate || ''), { max: 10, multiline: false }),
    notes: redactCivicNote(entry?.notes || '', { max: 600, multiline: true }),
    hasWrittenRef: Boolean(entry?.hasWrittenRef),
    isSystemicBarrier: Boolean(entry?.isSystemicBarrier),
    evidenceItems,
    dataKind: 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry?.updatedAt || ''), { max: 25, multiline: false }),
  };
}
