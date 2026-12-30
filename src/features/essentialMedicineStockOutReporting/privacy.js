/**
 * @file privacy.js
 * @description Privacy minimization, sensitive health/medicine/identity
 * redaction, clinical-advice boundary detection, HTTPS-only URL enforcement,
 * and CSV formula-injection neutralization for Essential Medicine Availability
 * and Public Hospital Stock-Out Reporting (#6932).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_MEDICINE_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // ABHA 14-digit health IDs (optional 2-4-4-4 grouping)
  [/\b\d{2}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ABHA]'],
  // Prescription, hospital, stock-slip, vertical programme, and grievance IDs
  [
    /\b(?:RX|UHID|MRN|OPD|IPD|DVDMS|SLIP|NA[-_ ]?SLIP|BATCH|LOT|ABPMJAY|PMJAY|NIKSHAY|NTEP|ART|NACO|GRV|CPGRAMS|CASE|CLM|CLAIM|JSSK|FDSI|REQ|PHARM|TOKEN)[-/:#\s]*[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
    '[REDACTED_CASE_ID]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm|axl|fbl)\b/gi, '[REDACTED_UPI]'],
  // Bank account references
  [/\b(?:acct?|account|a\/c|bank\s*no\.?)\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // House / flat / ward / bed / room / cabin numbers
  [
    /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|ward\s*bed|bed\s*no\.?|room\s*no\.?|cabin\s*no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_ADDRESS]',
  ],
  // Labeled patient, doctor, pharmacist, diagnosis, dosage, or home address fields
  [
    /\b(?:patient\s*name|attendant\s*name|doctor\s*name|pharmacist\s*name|diagnosis|disease|symptom|medical\s*condition|blood\s*group|prescription\s*detail|dose|dosage|home\s*address|street\s*address)\s*[:=-]\s*[^\n,;]{2,80}/gi,
    '[REDACTED_HEALTH_INFO]',
  ],
];

const CLINICAL_ADVICE_PATTERNS = [
  /\b(?:substitute|alternative|replace(?:ment)?)\s+(?:for|medicine|drug|tablet|syrup|injection|dose)\b/i,
  /\bwhich\s+(?:other\s+)?(?:medicine|drug|tablet|brand|generic)\s+(?:can|should)\s+i\s+(?:take|use|buy)\b/i,
  /\b(?:can|should)\s+i\s+(?:stop|skip|double|halve|change|adjust)\s+(?:my\s+|the\s+)?(?:dose|dosage|medicine|drug|tablet|insulin|treatment)\b/i,
  /\b(?:what\s+dose|how\s+many\s+(?:mg|ml|tablets|pills))\b/i,
];

/**
 * Strips HTML/scripts, secrets, personal IDs, hospital/Rx/programme IDs, and
 * labeled clinical/address details from free-text input before local storage
 * or copyable draft generation.
 */
export function sanitizeMedicineNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_MEDICINE_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

export function sanitizePlainLine(value, max = 160) {
  return sanitizePlainText(value, { max, multiline: false });
}

/**
 * Detects sensitive data categories present in text so the UI can warn the
 * resident transparently without echoing back the raw sensitive value.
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

  for (const [pattern, label] of EXTRA_MEDICINE_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(cleaned)) {
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase().replace(/_/g, ' '));
    }
    pattern.lastIndex = 0;
  }

  return Array.from(new Set(findings));
}

/**
 * Flags requests that ask for medication substitution, dosage adjustments, or
 * stopping treatment so the UI can display a firm clinical-safety refusal and
 * direct the resident back to the prescribing Medical Officer.
 */
export function detectClinicalAdviceRequest(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return { flagged: false, matchedCategories: [] };
  }
  const cleaned = sanitizePlainText(value, { max: 1500, multiline: true });
  const matchedCategories = [];
  if (CLINICAL_ADVICE_PATTERNS[0].test(cleaned) || CLINICAL_ADVICE_PATTERNS[1].test(cleaned)) {
    matchedCategories.push('medication_substitution');
  }
  if (CLINICAL_ADVICE_PATTERNS[2].test(cleaned) || CLINICAL_ADVICE_PATTERNS[3].test(cleaned)) {
    matchedCategories.push('dosage_or_treatment_change');
  }
  return {
    flagged: matchedCategories.length > 0,
    matchedCategories,
  };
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
 * Strips query parameters and fragments from HTTPS URLs before display/export.
 */
export function safeDisplayUrl(value) {
  const safe = safeHttpsUrl(value);
  if (!safe) return '';
  return stripUrlForSharing(safe);
}

/**
 * Escapes a single CSV cell and neutralizes spreadsheet formula injection
 * (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
