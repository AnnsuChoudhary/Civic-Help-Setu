/**
 * @file privacy.js
 * @description Privacy-preserving redaction and URL safety helpers for industrial air
 * pollution complaint drafts, complainant notes, and user-entered references.
 *
 * Reuses shared platform utilities (`dataMinimization.js` and `safeContent.js`) and adds
 * pollution-complaint-specific protections for complaint/consent IDs, home GPS coordinates,
 * OTP/PIN/bank/IFSC/UPI secrets, and vehicle registration numbers.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl as baseSafeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  // One-time passwords / PINs / passcodes
  [/\b(?:otp|pin|passcode)\s*(?:is|code|:|=)?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Decimal GPS coordinates with optional N/S/E/W labels (protect complainant home/vantage coordinates)
  [/\b\d{1,3}\.\d{2,}\s*°?\s*[NSns][,\s]+\d{1,3}\.\d{2,}\s*°?\s*[EWew]\b/g, '[REDACTED_COORDS]'],
  // DMS coordinates like 18°31'13"N 73°51'24"E
  [/\b\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[NSns][,\s]+\d{1,3}\s*°\s*\d{1,2}\s*'\s*(?:\d{1,2}(?:\.\d+)?\s*"?\s*)?[EWew]\b/g, '[REDACTED_COORDS]'],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles (name@bank)
  [/\b[a-z0-9._-]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi)\b/gi, '[REDACTED_UPI]'],
  // Long numeric IDs (bank account / card-like 13-19 digits)
  [/\b(?:\d[\s-]?){13,19}\b/g, '[REDACTED_ACCOUNT_OR_CARD]'],
  // Indian vehicle registration numbers (e.g. MH 12 AB 1234)
  [/\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/g, '[REDACTED_VEHICLE_PLATE]'],
  // Pollution / grievance / consent / RTI reference IDs entered by complainants
  [/\b(?:SPCB|MPCB|GPCB|DPCC|TNPCB|UPPCB|HSPCB|KSPCB|WBPCB|RSPCB|OSPCB|CPCB|CAQM|SAMEER|OCEMS|CTO|CTE|CPG|CPGRAMS|RTI|APP|REF|GRV)-[A-Z0-9-]{4,}\b/gi, '[REDACTED_COMPLAINT_REF]'],
  // Explicit house/flat numbers when someone pastes a residential address snippet
  [/\b(?:flat|house|h\.?\s*no\.?|door\s*no\.?|plot\s*no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi, '[REDACTED_ADDRESS_DETAIL]'],
];

/**
 * Strips markup/control characters, redacts PII/secrets using shared utilities,
 * and masks sensitive coordinates, vehicle plates, and complaint reference IDs.
 *
 * @param {unknown} input
 * @param {{ max?: number, multiline?: boolean }} [options]
 * @returns {{ text: string, wasRedacted: boolean }}
 */
export function redactPollutionText(input, options = {}) {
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
 * Redacts all free-text fields in a local complaint draft object and enforces
 * complainant anonymity/location-masking choices. Always forces `officialStatus`
 * to `'local_draft_unverified'`.
 *
 * @param {object} draft
 * @returns {{ draft: object, redactedFields: string[] }}
 */
export function redactComplaintDraft(draft = {}) {
  const textFields = [
    'complainantLabel',
    'landmarkNote',
    'unitHint',
    'observationSummary',
    'evidenceNote',
    'priorComplaintRef',
  ];
  const out = { ...draft };
  const redactedFields = [];

  for (const field of textFields) {
    if (typeof out[field] === 'string') {
      const result = redactPollutionText(out[field], {
        max: field === 'observationSummary' ? 1200 : 400,
        multiline: field === 'observationSummary' || field === 'evidenceNote',
      });
      out[field] = result.text;
      if (result.wasRedacted) redactedFields.push(field);
    }
  }

  if (out.keepAnonymous !== false) {
    if (out.complainantLabel) {
      redactedFields.push('complainantLabel');
    }
    out.complainantLabel = 'Anonymous / Withheld locally';
  }

  if (out.maskExactLocation === true && out.landmarkNote) {
    out.landmarkNote = `[AREA ONLY] ${out.landmarkNote}`;
  }

  // Always force local-only status — never claim official submission or verification.
  out.officialStatus = 'local_draft_unverified';
  return { draft: out, redactedFields: [...new Set(redactedFields)] };
}
