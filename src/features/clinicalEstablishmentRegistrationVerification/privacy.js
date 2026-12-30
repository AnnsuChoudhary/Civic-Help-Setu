/**
 * @file privacy.js
 * @description Privacy minimization, health/identity/registration-number
 * redaction, scope-boundary detection (legal/clinical/emergency queries),
 * HTTPS-only URL enforcement, and CSV formula-injection neutralization for
 * Clinical Establishment Registration Verification and Complaint Evidence (#6931).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_CLINICAL_PATTERNS = [
  // OTP / PIN / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // ABHA 14-digit health IDs (optional 2-4-4-4 grouping)
  [/\b\d{2}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ABHA]'],
  // Clinical registration, licence, billing, hospital, insurance & grievance IDs
  [
    /\b(?:UHID|MRN|OPD|IPD|BILL|INV|INVOICE|RCPT|RECEIPT|CEA|KPME|BNHRA|WBCERC|NHC|REG|LIC|LICENSE|LICENCE|CERT|PMJAY|ABPMJAY|CGHS|ESIC|CLM|CLAIM|CASE|CPGRAMS|NMC|SMC|HFR|LAB|RPT)[-/:#\s]*[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
    '[REDACTED_CASE_ID]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [
    /\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm|axl|fbl)\b/gi,
    '[REDACTED_UPI]',
  ],
  // Bank account references
  [/\b(?:acct?|account|a\/c|bank\s*no\.?)\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // House / flat / ward / bed / room / cabin / plot numbers
  [
    /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|ward\s*bed|bed\s*no\.?|room\s*no\.?|cabin\s*no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_ADDRESS]',
  ],
  // Labeled patient, doctor, staff, diagnosis, symptom, treatment, or address fields
  [
    /\b(?:patient\s*name|attendant\s*name|complainant\s*name|doctor\s*name|dr\.?\s*name|staff\s*name|owner\s*name|diagnosis|disease|symptom|medical\s*condition|blood\s*group|prescription|treatment\s*detail|medicine|home\s*address|street\s*address)\s*[:=-]\s*[^\n,;]{2,90}/gi,
    '[REDACTED_HEALTH_INFO]',
  ],
];

const SCOPE_QUERY_PATTERNS = {
  legal_determination: [
    /\b(?:is\s+this|was\s+this|prove)\s+(?:medical\s+negligence|illegal|fraud|quackery|malpractice)\b/i,
    /\b(?:will\s+i\s+win|guarantee\s+compensation|how\s+much\s+compensation|legal\s+verdict|file\s+my\s+case\s+for\s+me)\b/i,
  ],
  clinical_or_emergency: [
    /\b(?:chest\s+pain|not\s+breathing|unconscious|severe\s+bleeding|stroke\s+symptom|heart\s+attack)\b/i,
    /\b(?:should\s+i\s+take|what\s+dose|stop\s+my\s+medicine|diagnose\s+my)\b/i,
  ],
  covert_evidence_risk: [
    /\b(?:secretly\s+record|hidden\s+camera|sneak\s+into|without\s+consent\s+video|hack\s+(?:their|the)\s+portal)\b/i,
  ],
};

/**
 * Strips HTML/scripts, secrets, personal IDs, hospital/bill/registration IDs,
 * and labeled health/address details before local storage or draft export.
 */
export function sanitizeClinicalNote(value, { max = 1000, multiline = true } = {}) {
  const cleaned = sanitizePlainText(value, { max: max * 2, multiline });
  let redacted = minimizeForExternal(cleaned);
  for (const [pattern, replacement] of EXTRA_CLINICAL_PATTERNS) {
    redacted = redacted.replace(pattern, replacement);
  }
  return redacted.trim().slice(0, max);
}

export function sanitizePlainLine(value, max = 160) {
  return sanitizePlainText(value, { max, multiline: false });
}

/**
 * Detects sensitive data categories without echoing raw sensitive values back.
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

  for (const [pattern, label] of EXTRA_CLINICAL_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(cleaned)) {
      findings.push(label.replace(/^\[REDACTED_|\]$/g, '').toLowerCase().replace(/_/g, ' '));
    }
    pattern.lastIndex = 0;
  }

  return Array.from(new Set(findings));
}

/**
 * Detects legal-verdict, clinical/emergency, or unsafe evidence-gathering
 * requests so the UI shows a clear boundary notice instead of advising them.
 */
export function detectScopeBoundaryRequest(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return { flagged: false, categories: [] };
  }
  const cleaned = sanitizePlainText(value, { max: 1500, multiline: true });
  const categories = [];
  for (const [category, patterns] of Object.entries(SCOPE_QUERY_PATTERNS)) {
    if (patterns.some((pattern) => pattern.test(cleaned))) {
      categories.push(category);
    }
  }
  return { flagged: categories.length > 0, categories };
}

/**
 * Allows HTTPS URLs only; rejects http:, javascript:, data:, credentials,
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
