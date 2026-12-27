/**
 * @file privacy.js
 * @description Privacy-preserving redaction and URL safety helpers for user-entered
 * references, notes, and community-knowledge drafts.
 *
 * Reuses shared platform utilities (`dataMinimization.js` and `safeContent.js`)
 * and adds biodiversity-specific protections for sensitive habitat coordinates,
 * bank/IFSC/UPI/OTP secrets, and personal identifiers.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl as baseSafeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  // One-time passwords / PINs / passcodes
  [/\b(?:otp|pin|passcode)\s*(?:is|code|:|=)?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Decimal GPS coordinates with optional N/S/E/W labels (protect sacred groves & endangered species)
  [/\b\d{1,3}\.\d{2,}\s*°?\s*[NSns][,\s]+\d{1,3}\.\d{2,}\s*°?\s*[EWew]\b/g, '[REDACTED_HABITAT_COORDS]'],
  // DMS coordinates like 10°12'34"N 76°15'20"E
  [/\b\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[NSns][,\s]+\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[EWew]\b/g, '[REDACTED_HABITAT_COORDS]'],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles (name@bank) — run carefully after email redaction
  [/\b[a-z0-9._-]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/gi, '[REDACTED_UPI]'],
  // Long numeric IDs (bank account / card-like 13-19 digits)
  [/\b(?:\d[\s-]?){13,19}\b/g, '[REDACTED_ACCOUNT_OR_CARD]'],
  // Indian vehicle registration numbers
  [/\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/g, '[REDACTED_VEHICLE_PLATE]'],
  // Local grievance / PBR diary refs entered by users (keep generic marker)
  [/\b(?:PBR|BMC|RTI|APP|REF)-[A-Z0-9-]{4,}\b/gi, '[REDACTED_LOCAL_REF]'],
];

/**
 * Strips markup/control characters, redacts PII/secrets using shared utilities,
 * and masks sensitive habitat GPS coordinates or user-entered reference IDs.
 *
 * @param {unknown} input
 * @param {{ max?: number, multiline?: boolean }} [options]
 * @returns {{ text: string, wasRedacted: boolean }}
 */
export function redactBiodiversityText(input, options = {}) {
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
 * Sanitizes an official source URL, permitting only http/https with no embedded
 * credentials or control characters.
 *
 * @param {unknown} url
 * @returns {string}
 */
export function safeHttpUrl(url) {
  return baseSafeHttpUrl(url);
}

/**
 * Masks any sensitive fields in a user-entered request/correction draft before
 * displaying a summary or storing locally.
 *
 * @param {object} draft
 * @returns {{ draft: object, redactedFields: string[] }}
 */
export function redactDraftObject(draft = {}) {
  const textFields = ['committeeRef', 'requestSummary', 'speciesOrHabitatNote', 'evidenceNote', 'userRefNote'];
  const out = { ...draft };
  const redactedFields = [];

  for (const field of textFields) {
    if (typeof out[field] === 'string') {
      const result = redactBiodiversityText(out[field], {
        max: field === 'requestSummary' ? 1200 : 500,
        multiline: field === 'requestSummary' || field === 'evidenceNote',
      });
      out[field] = result.text;
      if (result.wasRedacted) redactedFields.push(field);
    }
  }

  // Always force local-only status — never represent user notes as official government status
  out.officialStatus = 'local_draft_unverified';
  return { draft: out, redactedFields };
}
