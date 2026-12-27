/**
 * @file privacy.js
 * @description Privacy-conscious sanitization, redaction, and payment-safety checks for
 * Public University Degree Verification, Duplicate Certificate and Transcript Dispatch Tracker (#6493).
 * Reuses repository-wide helpers from src/utils/safeContent.js and src/utils/dataMinimization.js.
 */

import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  {
    label: 'OTP / verification code',
    pattern: /\b(?:otp|one[\s-]?time[\s-]?password|verification\s*code|passcode)\s*[:=#-]?\s*\d{4,8}\b/gi,
    replacement: '[REDACTED_OTP]',
  },
  {
    label: 'Password / PIN',
    pattern: /\b(?:password|passwd|pwd|pin\s*code|login\s*pin|mpin|upi\s*pin)\s*[:=]\s*[^\s,;]+/gi,
    replacement: '[REDACTED_CREDENTIAL]',
  },
  {
    label: 'Bank account number',
    pattern: /\b(?:a\/c|acct|account(?:\s*no\.?|\s*number)?)\s*[:=#-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED_BANK_ACCOUNT]',
  },
  {
    label: 'IFSC code',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED_IFSC]',
  },
  {
    label: 'UPI ID',
    pattern: /\b[A-Za-z0-9._-]{2,64}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl|apl)\b/gi,
    replacement: '[REDACTED_UPI]',
  },
  {
    label: 'Payment card number',
    pattern: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    replacement: '[REDACTED_CARD]',
  },
];

const UNOFFICIAL_PAYMENT_PATTERNS = [
  {
    label: 'Personal UPI payment link',
    pattern: /upi:\/\/pay/i,
  },
  {
    label: 'Chat-app payment request',
    pattern: /\b(?:whatsapp|telegram)\b[\s\S]{0,40}\b(?:pay|upi|fee|transfer|send)\b|\b(?:pay|upi|fee|transfer|send)\b[\s\S]{0,40}\b(?:whatsapp|telegram)\b/i,
  },
  {
    label: 'Agent / middleman / fast-track claim',
    pattern: /\b(?:middleman|agent\s*fee|broker|cash\s*to\s*clerk|under[\s-]?the[\s-]?table|guaranteed\s*(?:degree|dispatch|fast[\s-]?track)|tatkal\s*agent)\b/i,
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
 * Sanitizes free-text input as plain text and redacts sensitive personal data
 * or credentials before storing locally or exporting summaries.
 */
export function redactSensitiveText(input, { maxLength = 1200 } = {}) {
  const cleaned = sanitizePlainText(input, { max: maxLength, multiline: true });
  if (!cleaned) {
    return { text: '', redactedKinds: [], hadSensitiveData: false };
  }

  const found = new Set();
  let next = cleaned;

  for (const rule of EXTRA_SENSITIVE_PATTERNS) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(next)) {
      found.add(rule.label);
      rule.pattern.lastIndex = 0;
      next = next.replace(rule.pattern, rule.replacement);
    }
  }

  next = minimizeForExternal(next);

  for (const marker of REPO_REDACTION_LABELS) {
    if (next.includes(marker.token)) {
      found.add(marker.label);
    }
  }

  const redactedKinds = Array.from(found);
  return {
    text: next,
    redactedKinds,
    hadSensitiveData: redactedKinds.length > 0,
  };
}

/**
 * Flags unofficial payment instructions or middleman/agent claims so citizens
 * are warned before sending money or acting on unofficial messages.
 */
export function detectUnofficialPaymentSignals(input) {
  const text = typeof input === 'string' ? input : '';
  if (!text.trim()) {
    return { hasWarning: false, warnings: [] };
  }
  const warnings = UNOFFICIAL_PAYMENT_PATTERNS.filter((rule) => rule.pattern.test(text)).map(
    (rule) => rule.label
  );
  return {
    hasWarning: warnings.length > 0,
    warnings,
  };
}

/**
 * Redacts all user-editable string fields inside a tracker entry before local persistence.
 */
export function sanitizeTrackerEntry(entry = {}) {
  const fields = ['label', 'departmentOrCollege', 'applicationRef', 'feeReceiptRef', 'trackingRef', 'notes'];
  const redactedKinds = new Set();
  const paymentWarnings = new Set();
  const sanitized = { ...entry };

  for (const field of fields) {
    if (field in entry) {
      const paymentCheck = detectUnofficialPaymentSignals(entry[field]);
      paymentCheck.warnings.forEach((w) => paymentWarnings.add(w));

      const res = redactSensitiveText(entry[field], { maxLength: field === 'notes' ? 800 : 180 });
      sanitized[field] = res.text;
      res.redactedKinds.forEach((k) => redactedKinds.add(k));
    }
  }

  return {
    entry: sanitized,
    redactedKinds: Array.from(redactedKinds),
    hadSensitiveData: redactedKinds.size > 0,
    paymentWarnings: Array.from(paymentWarnings),
    hasPaymentWarning: paymentWarnings.size > 0,
  };
}

/**
 * Masks a reference string for privacy-conscious compact display (e.g. showing only last 4 chars).
 */
export function maskReference(value) {
  const cleaned = sanitizePlainText(value, { max: 120, multiline: false });
  if (!cleaned) return '';
  if (cleaned.length <= 4) return '••••';
  return `${'•'.repeat(Math.min(cleaned.length - 4, 8))}${cleaned.slice(-4)}`;
}

export { safeHttpUrl, sanitizePlainText };
