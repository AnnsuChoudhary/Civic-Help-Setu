/**
 * @file privacy.js
 * @description Student-identity protection, sensitive-data redaction, and safe
 * complaint-reference masking for the Government School Midday Meal Menu,
 * Inspection and Food Safety Complaint Tracker (#6490).
 *
 * Reuses repository-wide helpers from src/utils/dataMinimization.js and
 * src/utils/safeContent.js.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const STUDENT_AND_EXTRA_PATTERNS = [
  {
    kind: 'student_identifier',
    label: 'Student roll / admission / PEN number',
    pattern:
      /(?:\b(?:roll|admission|scholar)(?:\s*no\.?|\s*number)?|\b(?:srn|apaar|pen)(?:\s*no\.?|\s*number)?|\b(?:student|pupil)\s+id)\s*(?:[:=#-]\s*|\s+)(?=[A-Z0-9/-]*\d)[A-Z0-9/-]{3,20}\b/gi,
    replacement: '[REDACTED_STUDENT_ID]',
  },
  {
    kind: 'student_name_hint',
    label: 'Possible student name reference',
    pattern:
      /\b(?:[Ss]tudent|[Cc]hild|[Pp]upil|[Ss]on\s+of|[Dd]aughter\s+of|[Ww]ard\s+of)\s+(?:[Nn]ame\s*[:=-]\s*)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g,
    replacement: '[REDACTED_CHILD_REF]',
  },
  {
    kind: 'otp',
    label: 'OTP / verification code',
    pattern:
      /\b(?:otp|one[\s-]?time[\s-]?password|verification\s*code|passcode)\s*[:=#-]?\s*\d{4,8}\b/gi,
    replacement: '[REDACTED_OTP]',
  },
  {
    kind: 'password',
    label: 'Password / PIN',
    pattern:
      /\b(?:password|passwd|pwd|pin\s*code|login\s*pin|mpin|upi\s*pin)\s*[:=]\s*[^\s,;]+/gi,
    replacement: '[REDACTED_CREDENTIAL]',
  },
  {
    kind: 'bank_account',
    label: 'Bank account number',
    pattern: /\b(?:a\/c|acct|account(?:\s*no\.?|\s*number)?)\s*[:=#-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    kind: 'ifsc',
    label: 'IFSC code',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED_IFSC]',
  },
  {
    kind: 'upi',
    label: 'UPI ID',
    pattern:
      /\b[A-Za-z0-9._-]{2,64}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl|apl)\b/gi,
    replacement: '[REDACTED_UPI]',
  },
  {
    kind: 'card',
    label: 'Payment card number',
    pattern: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    replacement: '[REDACTED_CARD]',
  },
  {
    kind: 'aadhaar_like',
    label: '12-digit ID / Aadhaar-like number',
    pattern: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED_AADHAAR]',
  },
  {
    kind: 'medical_detail',
    label: 'Possible child medical/health detail',
    pattern:
      /\b(?:diagnosed\s+with|allergy\s*[:=-]|hospitalised\s+at|medical\s+record|blood\s+group\s*[:=-]?\s*(?:A|B|AB|O)[+-])\b[^.;\n]{0,60}/gi,
    replacement: '[REDACTED_HEALTH_INFO]',
  },
];

const REPO_REDACTION_LABELS = [
  { token: '[REDACTED_SECRET]', label: 'Secret / token' },
  { token: '[REDACTED_EMAIL]', label: 'Email address' },
  { token: '[REDACTED_PHONE]', label: 'Phone number' },
  { token: '[REDACTED_AADHAAR]', label: '12-digit ID / Aadhaar-like number' },
  { token: '[REDACTED_PAN]', label: 'PAN-like identifier' },
  { token: '[REDACTED_ID]', label: 'Identity document number' },
  { token: '[REDACTED_REF]', label: 'Personal reference ID' },
  { token: '[REDACTED_LOCATION]', label: 'Precise coordinates' },
];

/**
 * Sanitizes free-text input as plain text and redacts student identifiers,
 * personal data, health details, or credentials before local storage, logging,
 * or printable summary generation.
 *
 * @param {unknown} input
 * @param {{ maxLength?: number }} [options]
 * @returns {{ text: string, redactedKinds: string[], hadSensitiveData: boolean }}
 */
export function redactSensitiveText(input, { maxLength = 2000 } = {}) {
  const cleaned = sanitizePlainText(input, { max: maxLength, multiline: true });
  if (!cleaned) {
    return { text: '', redactedKinds: [], hadSensitiveData: false };
  }

  const foundLabels = new Set();
  let next = cleaned;

  for (const rule of STUDENT_AND_EXTRA_PATTERNS) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(next)) {
      foundLabels.add(rule.label);
      rule.pattern.lastIndex = 0;
      next = next.replace(rule.pattern, rule.replacement);
    }
  }

  next = minimizeForExternal(next);

  for (const marker of REPO_REDACTION_LABELS) {
    if (next.includes(marker.token)) {
      foundLabels.add(marker.label);
    }
  }

  const redactedKinds = Array.from(foundLabels);
  return {
    text: next,
    redactedKinds,
    hadSensitiveData: redactedKinds.length > 0,
  };
}

/**
 * Checks whether input contains student identity, health, or credential data.
 *
 * @param {unknown} input
 * @returns {{ safe: boolean, findings: string[] }}
 */
export function detectSensitiveData(input) {
  const result = redactSensitiveText(input);
  return {
    safe: !result.hadSensitiveData,
    findings: result.redactedKinds,
  };
}

/**
 * Masks a user-entered official complaint/grievance reference code so only the
 * last 3-4 characters remain visible by default (e.g. "PGMS-2026-8472" -> "**********8472").
 * Keeps reference strings safe on shared screens and in exported summaries.
 *
 * @param {unknown} refValue
 * @returns {string}
 */
export function maskReferenceCode(refValue) {
  const cleaned = sanitizePlainText(refValue, { max: 80, multiline: false }).trim();
  if (!cleaned) return '';
  if (cleaned.length <= 4) {
    return '*'.repeat(Math.max(cleaned.length - 1, 1)) + cleaned.slice(-1);
  }
  const visible = cleaned.slice(-4);
  const hiddenCount = Math.min(cleaned.length - 4, 10);
  return `${'*'.repeat(hiddenCount)}${visible}`;
}

/**
 * Redacts a complaint tracker draft before saving locally or exporting.
 * Strips raw sensitive text while keeping a masked display version of the
 * user-entered reference code.
 */
export function sanitizeComplaintDraft(draft = {}) {
  const redactedKinds = new Set();
  const safeDraft = {
    state: sanitizePlainText(draft.state, { max: 80, multiline: false }),
    district: sanitizePlainText(draft.district, { max: 80, multiline: false }),
    block: sanitizePlainText(draft.block, { max: 80, multiline: false }),
    schoolLabel: sanitizePlainText(draft.schoolLabel, { max: 120, multiline: false }),
    schoolType: sanitizePlainText(draft.schoolType, { max: 40, multiline: false }),
    department: sanitizePlainText(draft.department, { max: 80, multiline: false }),
    categoryId: sanitizePlainText(draft.categoryId, { max: 60, multiline: false }),
    observedDate: sanitizePlainText(draft.observedDate, { max: 20, multiline: false }),
    mealSession: sanitizePlainText(draft.mealSession, { max: 40, multiline: false }),
    channelId: sanitizePlainText(draft.channelId, { max: 80, multiline: false }),
    referenceCode: sanitizePlainText(draft.referenceCode, { max: 60, multiline: false }),
    maskedReference: '',
    statusNote: '',
    summary: '',
    evidenceNote: '',
    officialStatus: 'not_verified_by_civic_help_setu',
  };

  // Validate reference code against sensitive patterns (don't allow phone/Aadhaar stored as reference)
  const refCheck = redactSensitiveText(safeDraft.referenceCode, { maxLength: 60 });
  if (refCheck.hadSensitiveData) {
    safeDraft.referenceCode = '';
    refCheck.redactedKinds.forEach((k) => redactedKinds.add(k));
  } else {
    safeDraft.maskedReference = maskReferenceCode(safeDraft.referenceCode);
  }

  for (const field of ['schoolLabel', 'summary', 'evidenceNote', 'statusNote']) {
    const rawValue =
      field === 'schoolLabel'
        ? draft.schoolLabel
        : field === 'summary'
          ? draft.summary
          : field === 'evidenceNote'
            ? draft.evidenceNote
            : draft.statusNote;
    const res = redactSensitiveText(rawValue, { maxLength: field === 'summary' ? 600 : 1000 });
    if (field === 'schoolLabel') safeDraft.schoolLabel = res.text;
    if (field === 'summary') safeDraft.summary = res.text;
    if (field === 'evidenceNote') safeDraft.evidenceNote = res.text;
    if (field === 'statusNote') safeDraft.statusNote = res.text;
    res.redactedKinds.forEach((k) => redactedKinds.add(k));
  }

  const findings = Array.from(redactedKinds);
  return {
    draft: safeDraft,
    redactedKinds: findings,
    hadSensitiveData: findings.length > 0,
  };
}

export function isSafeHttpUrl(value) {
  return Boolean(safeHttpUrl(value));
}

export { safeHttpUrl, sanitizePlainText };
