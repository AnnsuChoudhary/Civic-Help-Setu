/**
 * @file privacy.js
 * @description Privacy minimization, health/identity/hospital-record redaction,
 * scope-boundary warnings (clinical/emergency, legal determination, unsafe
 * evidence collection), HTTPS-only URL enforcement, and CSV formula-injection
 * neutralization for Public Hospital Patient Rights, Medical Records and
 * Referral Escalation (#6930).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_HEALTH_RECORD_PATTERNS = [
  // OTP / PIN / passcode / verification codes
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_OTP]'],
  // ABHA 14-digit health IDs (optional 2-4-4-4 grouping)
  [/\b\d{2}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ABHA]'],
  // Hospital, medical record, MLC, scheme, billing, RTI & grievance reference IDs
  [
    /\b(?:UHID|MRN|MRD|OPD|IPD|MLC|PMR|BILL|INV|INVOICE|RCPT|RECEIPT|PMJAY|ABPMJAY|CGHS|ESIC|CLM|CLAIM|CASE|CPGRAMS|RTI|RKS|NMC|SMC|NHRC|HFR|REF|WARD|BED|LAB|RPT)[-/:#\s]*[A-Z0-9][A-Z0-9/-]{3,}\b/gi,
    '[REDACTED_RECORD_ID]',
  ],
  // IFSC codes (4 letters + 0 + 6 alphanumeric)
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  // UPI handles
  [
    /\b[A-Za-z0-9._-]{2,}@(?:ok(?:axis|hdfcbank|icici|sbi)|ybl|upi|ibl|paytm|axl|fbl)\b/gi,
    '[REDACTED_UPI]',
  ],
  // Bank account numbers
  [/\b(?:acct?|account|a\/c|bank\s*no\.?)\s*[:#-]?\s*\d{6,18}\b/gi, '[REDACTED_ACCOUNT]'],
  // House / flat / ward / bed / room / cabin / plot numbers
  [
    /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|bed\s*no\.?|room\s*no\.?|cabin\s*no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,12}\b/gi,
    '[REDACTED_LOCATION_DETAIL]',
  ],
  // Labeled sensitive patient, clinical, diagnostic, or contact details
  [
    /\b(?:patient\s*name|attendant\s*name|relative\s*name|complainant\s*name|doctor\s*name|dr\.?\s*name|nurse\s*name|staff\s*name|diagnosis|disease|symptom|medical\s*condition|blood\s*group|prescription|medication|medicine|treatment\s*detail|hiv|pregnancy|psychiatric|mental\s*health|home\s*address|street\s*address)\s*[:=-]\s*[^\n,;]{2,100}/gi,
    '[REDACTED_HEALTH_INFO]',
  ],
];

const SCOPE_QUERY_PATTERNS = {
  emergency_clinical: [
    /\b(?:chest\s+pain|severe\s+bleeding|unconscious|not\s+breathing|breathing\s+difficulty|stroke|heart\s+attack|seizure|emergency\s+right\s+now|collapse|critical\s+condition)\b/i,
    /\b(?:what\s+medicine|which\s+tablet|dosage|should\s+i\s+(?:take|stop|discharge)|diagnose|is\s+this\s+fatal)\b/i,
  ],
  legal_determination: [
    /\b(?:is\s+this|was\s+this|prove)\s+(?:medical\s+negligence|malpractice|illegal|criminal|contempt|violation)\b/i,
    /\b(?:will\s+i\s+win|can\s+i\s+sue|how\s+much\s+compensation|guarantee\s+compensation|legal\s+verdict|court\s+order\s+now)\b/i,
  ],
  unsafe_evidence: [
    /\b(?:secretly\s+record|hidden\s+camera|covert\s+recording|record\s+without\s+consent|block\s+(?:the\s+)?(?:gate|ward|icu|ambulance)|snatch\s+(?:the\s+)?file)\b/i,
  ],
};

const SENSITIVE_TERM_DETECTORS = [
  [/\b(?:otp|pin|passcode)\s*[:=-]?\s*\d{4,8}\b/i, 'OTP/PIN'],
  [/\b\d{2}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, 'ABHA-like 14-digit ID'],
  [/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, 'Aadhaar-like 12-digit number'],
  [/(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/, 'Phone number'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, 'Email address'],
  [/\b(?:UHID|MRN|MRD|OPD|IPD|MLC|PMJAY|CGHS|ESIC|RTI|CPGRAMS|BILL|RCPT)[-/:#\s]*[A-Z0-9][A-Z0-9/-]{3,}\b/i, 'Hospital/record/case ID'],
  [/\b(?:patient\s*name|doctor\s*name|diagnosis|disease|symptom|prescription|blood\s*group|home\s*address)\s*[:=-]/i, 'Labeled health/identity detail'],
];

/**
 * Strips HTML/control chars and applies shared + health-specific redaction.
 */
export function sanitizePatientNote(input, options = {}) {
  const { max = 600, multiline = true } = options;
  let text = sanitizePlainText(input, { max: Math.max(max * 2, 1200), multiline });
  text = minimizeForExternal(text);
  for (const [pattern, replacement] of EXTRA_HEALTH_RECORD_PATTERNS) {
    text = text.replace(pattern, replacement);
  }
  if (!multiline) {
    text = text.replace(/\s+/g, ' ');
  }
  return text.trim().slice(0, max);
}

/**
 * Sanitizes short metadata identifiers (never intended for free-form medical text).
 */
export function sanitizePlainLine(input, max = 120) {
  return sanitizePlainText(input, { max, multiline: false });
}

/**
 * Detects whether text contains sensitive identifiers before local save or export.
 */
export function detectSensitiveData(text = '') {
  const raw = typeof text === 'string' ? text : String(text || '');
  const findings = [];
  for (const [regex, label] of SENSITIVE_TERM_DETECTORS) {
    if (regex.test(raw)) {
      findings.push(label);
    }
  }
  return findings;
}

/**
 * Detects out-of-scope clinical/emergency, legal-determination, or unsafe-evidence queries
 * so the UI can surface a clear safety notice without making verdicts.
 */
export function detectScopeWarnings(text = '') {
  const raw = typeof text === 'string' ? text : '';
  const warnings = [];

  if (SCOPE_QUERY_PATTERNS.emergency_clinical.some((re) => re.test(raw))) {
    warnings.push({
      code: 'emergency_clinical',
      title: 'Emergency & Clinical Safety Notice',
      message:
        'Civic Help Setu cannot triage symptoms, advise treatment, or dispatch ambulances. For urgent or life-threatening emergencies, call 112 (or 108 ambulance) or go directly to the nearest emergency department immediately.',
    });
  }
  if (SCOPE_QUERY_PATTERNS.legal_determination.some((re) => re.test(raw))) {
    warnings.push({
      code: 'legal_determination',
      title: 'Not Legal Advice or Determination',
      message:
        'This tool cannot decide negligence, liability, statutory violations, or likely court/compensation outcomes. For free legal guidance where eligible, contact your District Legal Services Authority (DLSA) or a qualified lawyer.',
    });
  }
  if (SCOPE_QUERY_PATTERNS.unsafe_evidence.some((re) => re.test(raw))) {
    warnings.push({
      code: 'unsafe_evidence',
      title: 'Safe Evidence & Care-Continuity Boundary',
      message:
        'Do not interfere with clinical care, block hospital movement, take files without permission, or record covertly. Focus on requesting written copies, dated acknowledgements, and official referral notes.',
    });
  }

  return warnings;
}

/**
 * Allows HTTPS URLs only (rejects http:, javascript:, data:, embedded creds),
 * and strips query strings and fragments to prevent token/identifier leakage.
 */
export function safeOfficialHttpsUrl(rawUrl) {
  const checked = safeHttpUrl(rawUrl);
  if (!checked) return '';
  try {
    const parsed = new URL(checked);
    if (parsed.protocol !== 'https:') return '';
    return stripUrlForSharing(parsed.href);
  } catch {
    return '';
  }
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) in exported CSV cells.
 */
export function csvSafeCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildPrivacyChecklist() {
  return Object.freeze([
    'Do not enter patient names, phone numbers, email addresses, Aadhaar, ABHA, UHID/MRN, or diagnosis details into this browser tool.',
    'All checklists, request drafts, and local log notes stay only on this device inside browser storage — nothing is uploaded.',
    'Use a redacted summary (e.g., "IPD record delay — request handed at desk") instead of clinical narratives.',
    'When filing externally on official portals (e.g., CPGRAMS, RTI Online, NHRC), provide required identity details only on the verified HTTPS government portal itself.',
    'Before sharing or using a shared/hospital kiosk computer, click "Clear All Local Data".',
  ]);
}
