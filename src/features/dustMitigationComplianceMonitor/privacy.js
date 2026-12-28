/**
 * @file privacy.js
 * @description Privacy-conscious redaction and URL sanitization helpers for the
 * Urban Construction Dust Mitigation Inspection & Roadside Compliance Monitor (#6481).
 *
 * Reuses shared platform utilities (`dataMinimization.js` and `safeContent.js`)
 * and adds construction-dust-specific masking for vehicle plates, GPS coordinates,
 * OTPs/banking identifiers, and user-entered complaint/notice reference numbers.
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl as baseSafeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  // One-time passwords / PINs / passcodes
  [/\b(?:otp|pin|passcode)\s*(?:is|code|:|=)?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Decimal GPS coordinates with optional N/S/E/W indicators (avoid exposing home locations)
  [/\b\d{1,3}\.\d{2,}\s*°?\s*[NSns][,\s]+\d{1,3}\.\d{2,}\s*°?\s*[EWew]\b/g, '[REDACTED_COORDS]'],
  // DMS coordinates like 28°36'50"N 77°12'32"E
  [/\b\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[NSns][,\s]+\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[EWew]\b/g, '[REDACTED_COORDS]'],
  // Indian vehicle registration numbers (e.g., DL01AB1234, MH-12-CD-5678)
  [/\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE_PLATE]'],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[a-z0-9._-]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/gi, '[REDACTED_UPI]'],
  // Long account / card-like digit sequences
  [/\b(?:\d[\s-]?){13,19}\b/g, '[REDACTED_ACCOUNT_OR_CARD]'],
  // User-entered local complaint/notice/inspection tracking references
  [/\b(?:DUST|CMP|NTC|INS|MCD|DPCC|BMC|PMC|BBMP|UPPCB|REF|RTI|APP)-[A-Z0-9-]{4,}\b/gi, '[REDACTED_LOCAL_REF]'],
];

/**
 * Sanitizes markup/control chars and redacts personal identifiers, secrets,
 * coordinates, vehicle plates, and local reference numbers.
 *
 * @param {unknown} input
 * @param {{ max?: number, multiline?: boolean }} [options]
 * @returns {{ text: string, wasRedacted: boolean }}
 */
export function redactDustText(input, options = {}) {
  const cleaned = sanitizePlainText(input, options);
  if (!cleaned) return { text: '', wasRedacted: false };

  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }

  return {
    text: redacted,
    wasRedacted: redacted !== cleaned,
  };
}

/**
 * Validates and returns a safe http/https URL (rejecting javascript:, data:,
 * credentials, and control characters).
 *
 * @param {unknown} url
 * @returns {string}
 */
export function safeHttpUrl(url) {
  return baseSafeHttpUrl(url);
}

/**
 * Validates a user-entered reference URL and strips query parameters and
 * fragments so embedded tokens or personal IDs are never stored or shared.
 *
 * @param {unknown} url
 * @returns {string}
 */
export function sanitizeUserReferenceUrl(url) {
  const safe = baseSafeHttpUrl(url);
  if (!safe) return '';
  return stripUrlForSharing(safe);
}

/**
 * Redacts all user-entered text and URL fields in a local complaint/observation
 * preparation draft and enforces `officialStatus: 'unverified_local_draft'`.
 *
 * @param {object} draft
 * @returns {{ draft: object, redactedFields: string[] }}
 */
export function redactDraftObject(draft = {}) {
  const out = { ...draft };
  const redactedFields = [];

  const textFieldLimits = [
    ['wardOrCorridor', 200, false],
    ['observationSummary', 1200, true],
    ['userReferenceNote', 400, false],
    ['priorComplaintNote', 400, false],
  ];

  for (const [field, max, multiline] of textFieldLimits) {
    if (typeof out[field] === 'string') {
      const result = redactDustText(out[field], { max, multiline });
      out[field] = result.text;
      if (result.wasRedacted) redactedFields.push(field);
    }
  }

  if (typeof out.externalUrl === 'string' && out.externalUrl.trim()) {
    const cleanedUrl = sanitizeUserReferenceUrl(out.externalUrl);
    if (cleanedUrl !== out.externalUrl.trim()) redactedFields.push('externalUrl');
    out.externalUrl = cleanedUrl;
  }

  // Never allow a local user draft to claim official verification or submission
  out.officialStatus = 'unverified_local_draft';
  out.isSubmitted = false;
  out.isOfficialFinding = false;

  return { draft: out, redactedFields };
}
