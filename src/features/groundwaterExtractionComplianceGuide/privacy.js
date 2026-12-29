/**
 * Privacy, data-minimization, URL safety, and CSV escaping utilities
 * for the Groundwater Extraction Permission and Borewell Compliance Guide (#6856).
 *
 * Reuses repository-wide helpers in src/utils/dataMinimization.js and
 * src/utils/safeContent.js, adding groundwater-specific identifier redaction.
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  // OTPs and short verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // Indian vehicle registration numbers (e.g. MH12AB1234 or DL 01 AA 1234)
  [/\b[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b/gi, '[REDACTED_VEHICLE]'],
  // IFSC codes
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/g, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:upi|ybl|okhdfcbank|okaxis|oksbi|okicici|paytm|ibl|axl)\b/gi, '[REDACTED_UPI]'],
  // Bank account / long standalone numeric identifiers (9-18 digits)
  [/\b\d{9,18}\b/g, '[REDACTED_NUMBER]'],
  // Plot / Khasra / Survey / Khata / Gata / Dag / Holding numbers
  [
    /\b(?:khasra|khata|khatauni|survey|gat|gata|plot|dag|holding|patta)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[A-Za-z0-9/-]{1,24}\b/gi,
    '[REDACTED_LAND_ID]',
  ],
  // House / Flat / Door / Street numbers
  [
    /\b(?:house|flat|apt|apartment|door|ward\s*house|h\.?\s*no\.?)\s*(?:no\.?|number|#)?\s*[:=-]?\s*[A-Za-z0-9/-]{1,20}\b/gi,
    '[REDACTED_ADDRESS_ID]',
  ],
  // Groundwater NOC / CGWA / Borewell / Rig registration reference numbers
  [
    /\b(?:cgwa|bhuneer|nocap|sgwa|gsda|kgwa|pwrda|hwra|upgwd|swid|djb|walta|borewell|tubewell|rig)\s*(?:noc|id|reg|ref|no\.?|number|#)?\s*[:=/-]?\s*[A-Z0-9/-]{4,30}\b/gi,
    (match) => (/\d/.test(match) ? '[REDACTED_PERMIT_REF]' : match),
  ],
  // Coordinates written with N/S E/W labels
  [/\b\d{1,3}\.\d{2,}\s*°?\s*[NS]\s*,?\s*\d{1,3}\.\d{2,}\s*°?\s*[EW]\b/gi, '[REDACTED_LOCATION]'],
];

const SENSITIVE_HINT_RE =
  /\[REDACTED_(?:EMAIL|PHONE|AADHAAR|PAN|ID|REF|LOCATION|SECRET|OTP|VEHICLE|IFSC|UPI|NUMBER|LAND_ID|ADDRESS_ID|PERMIT_REF)\]/;

/**
 * Strips HTML/control chars and redacts personal, financial, secret, location,
 * land-parcel, and permit/borewell identifiers from free text.
 */
export function redactGroundwaterText(value, { max = 1000, multiline = true } = {}) {
  if (value === null || value === undefined) return '';
  const cleaned = sanitizePlainText(String(value), { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_SENSITIVE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

/**
 * Returns true if the input contained sensitive patterns that were scrubbed.
 */
export function detectAndRedactGroundwaterText(value, options) {
  const original = sanitizePlainText(String(value ?? ''), {
    max: (options?.max ?? 1000) * 2,
    multiline: options?.multiline ?? true,
  });
  const redacted = redactGroundwaterText(original, options);
  return {
    text: redacted,
    wasRedacted: SENSITIVE_HINT_RE.test(redacted) && redacted !== original,
  };
}

/**
 * Allows only valid HTTPS URLs with no embedded credentials. Returns '' otherwise.
 */
export function safeHttpsUrl(value) {
  const checked = safeHttpUrl(value);
  if (!checked) return '';
  try {
    const parsed = new URL(checked);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
}

/**
 * Safe origin+path URL helper for copying/sharing without query/fragment leakage.
 */
export function safeShareableHttpsUrl(value) {
  const checked = safeHttpsUrl(value);
  if (!checked) return '';
  return stripUrlForSharing(checked);
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and quotes CSV cells safely.
 */
export function escapeCsvCell(value) {
  const raw = sanitizePlainText(String(value ?? ''), { max: 2000, multiline: false });
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

/**
 * Sanitizes a local compliance log entry before persistence.
 */
export function sanitizeComplianceLogEntry(entry) {
  const labelResult = detectAndRedactGroundwaterText(entry?.label || '', {
    max: 100,
    multiline: false,
  });
  const notesResult = detectAndRedactGroundwaterText(entry?.notes || '', {
    max: 500,
    multiline: true,
  });
  return {
    entry: {
      id: sanitizePlainText(String(entry?.id || ''), { max: 80, multiline: false }),
      label: labelResult.text,
      stateCode: sanitizePlainText(String(entry?.stateCode || ''), { max: 16, multiline: false }),
      useCategory: sanitizePlainText(String(entry?.useCategory || ''), { max: 60, multiline: false }),
      category: sanitizePlainText(String(entry?.category || ''), { max: 40, multiline: false }),
      status: sanitizePlainText(String(entry?.status || ''), { max: 40, multiline: false }),
      dueDate: sanitizePlainText(String(entry?.dueDate || ''), { max: 16, multiline: false }),
      notes: notesResult.text,
      createdAt: sanitizePlainText(String(entry?.createdAt || ''), { max: 40, multiline: false }),
    },
    wasRedacted: labelResult.wasRedacted || notesResult.wasRedacted,
  };
}
