/**
 * @file privacy.js
 * @description Privacy-conscious redaction and URL safety helpers for user-entered
 * EPR references, GSTIN/CIN numbers, inspection notes, and local drafts.
 *
 * Reuses shared platform helpers (`dataMinimization.js` and `safeContent.js`).
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl as baseSafeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EPR_SENSITIVE_PATTERNS = [
  // One-time passwords / PINs / passcodes
  [/\b(?:otp|pin|passcode)\s*(?:is|code|:|=)?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Indian GSTIN (15 chars: 2 digits + 10-char PAN + 1 entity + Z + 1 check char)
  [/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/gi, '[REDACTED_GSTIN]'],
  // Corporate Identity Number (CIN: L/U + 5 digits + 2 letters + 4 digits + 3 letters + 6 digits)
  [/\b[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/gi, '[REDACTED_CIN]'],
  // EPR registration / certificate / acknowledgement references
  [/\b(?:EPR|CPCB|SPCB|PCC|PWM|CTO|CTE|BO|IM|PR|PWP|APP|REF)-[A-Z0-9/_-]{4,}\b/gi, '[REDACTED_EPR_REF]'],
  // IFSC codes
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[a-z0-9._-]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/gi, '[REDACTED_UPI]'],
  // Bank account / card-like numeric sequences (13-19 digits)
  [/\b(?:\d[\s-]?){13,19}\b/g, '[REDACTED_ACCOUNT_OR_CARD]'],
  // Vehicle registration numbers
  [/\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE_PLATE]'],
  // Coordinates with N/S/E/W markers
  [/\b\d{1,3}\.\d{2,}\s*°?\s*[NSns][,\s]+\d{1,3}\.\d{2,}\s*°?\s*[EWew]\b/g, '[REDACTED_LOCATION]'],
];

/**
 * Strips markup/control chars, redacts standard PII/secrets via `dataMinimization`,
 * and masks EPR registration/certificate IDs, GSTIN, CIN, OTPs, bank refs, and plates.
 *
 * @param {unknown} input
 * @param {{ max?: number, multiline?: boolean }} [options]
 * @returns {{ text: string, wasRedacted: boolean }}
 */
export function redactEprText(input, options = {}) {
  const cleaned = sanitizePlainText(input, options);
  if (!cleaned) return { text: '', wasRedacted: false };

  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EPR_SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }

  return {
    text: redacted,
    wasRedacted: redacted !== cleaned,
  };
}

/**
 * Permits only http/https URLs without embedded credentials or control chars.
 *
 * @param {unknown} url
 * @returns {string}
 */
export function safeHttpUrl(url) {
  return baseSafeHttpUrl(url);
}

/**
 * Applies redaction across all free-text fields in a local verification note draft.
 *
 * @param {object} draft
 * @returns {{ draft: object, redactedFields: string[] }}
 */
export function redactDraftObject(draft = {}) {
  const textFields = [
    'district',
    'entityName',
    'referenceCode',
    'reportingPeriod',
    'observationNote',
    'customSourceAuthority',
  ];
  const out = { ...draft };
  const redactedFields = [];

  for (const field of textFields) {
    if (typeof out[field] === 'string') {
      const { text, wasRedacted } = redactEprText(out[field], {
        max: field === 'observationNote' ? 1200 : 200,
        multiline: field === 'observationNote',
      });
      if (wasRedacted) redactedFields.push(field);
      out[field] = text;
    }
  }

  if (typeof out.customSourceUrl === 'string') {
    const trimmed = out.customSourceUrl.trim();
    const safe = trimmed ? safeHttpUrl(trimmed) : '';
    if (trimmed && !safe) {
      redactedFields.push('customSourceUrl');
    }
    out.customSourceUrl = safe;
  }

  return { draft: out, redactedFields };
}
