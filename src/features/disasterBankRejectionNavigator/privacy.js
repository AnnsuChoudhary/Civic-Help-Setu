/**
 * @file privacy.js
 * @description Privacy-by-default PII detection, redaction, masked reference validation,
 * HTTPS-only official URL guard, CSV formula neutralization, and safe log redaction
 * for the Public Disaster Compensation Bank Rejection and Aadhaar Seeding Correction Navigator (#6485).
 */

const REDACTION_PATTERNS = [
  {
    type: 'password_or_credential',
    label: 'Password / credential / secret',
    regex:
      /\b(?:password|passwd|pwd|passcode|login\s*pin|mpin|tpin|upi\s*pin|atm\s*pin|cvv|cvc)\s*[:=-]?\s*\S+/gi,
    replacement: '[REDACTED-CREDENTIAL]',
  },
  {
    type: 'otp_or_pin',
    label: 'OTP / verification code',
    regex:
      /\b(?:otp|one[\s-]*time[\s-]*password|verification\s*code)\s*[:=-]?\s*\d{4,8}\b/gi,
    replacement: '[REDACTED-OTP]',
  },
  {
    type: 'email',
    label: 'Email address',
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
  },
  {
    type: 'upi_id',
    label: 'UPI ID',
    regex:
      /\b[a-zA-Z0-9._-]{2,}@(?:upi|ybl|oksbi|okhdfcbank|okaxis|okicici|paytm|ibl|axl|sbi|hdfcbank|icici|kotak|apl)\b/gi,
    replacement: '[REDACTED-UPI]',
  },
  {
    type: 'pan',
    label: 'PAN number',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
    replacement: '[REDACTED-PAN]',
  },
  {
    type: 'bank_account_labeled',
    label: 'Bank account number',
    regex:
      /\b(?:a\/c|acct|account(?:\s*(?:no|num|number))?)\s*[:#=-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED-ACCOUNT]',
  },
  {
    type: 'ifsc_labeled',
    label: 'Full IFSC code with account context',
    regex:
      /\b(?:ifsc)\s*[:#=-]?\s*[A-Z]{4}0[A-Z0-9]{6}\b/gi,
    replacement: '[REDACTED-IFSC]',
  },
  {
    type: 'card_number',
    label: 'Card number',
    regex: /\b(?:\d[ -]?){13,19}\b/g,
    replacement: '[REDACTED-CARD]',
  },
  {
    type: 'aadhaar_number',
    label: '12-digit ID / Aadhaar-like number',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED-AADHAAR]',
  },
  {
    type: 'long_account_digits',
    label: 'Long numeric bank/ID identifier',
    regex: /\b\d{9,18}\b/g,
    replacement: '[REDACTED-NUMBER]',
  },
  {
    type: 'phone_number',
    label: 'Mobile / phone number',
    regex: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    type: 'identity_doc',
    label: 'Identity document identifier',
    regex:
      /\b(?:epic|passport|dl|ration|voter)\s*(?:no|num|number|#|:)?\s*[A-Z0-9/-]{6,20}\b/gi,
    replacement: '[REDACTED-DOC-ID]',
  },
];

/**
 * Scans free-form user text and redacts sensitive personal identifiers and credentials.
 */
export function scanAndRedactSensitiveText(input) {
  const original = String(input ?? '');
  let redactedText = original;
  const findings = [];

  for (const rule of REDACTION_PATTERNS) {
    const matches = redactedText.match(rule.regex);
    if (matches && matches.length > 0) {
      findings.push({
        type: rule.type,
        label: rule.label,
        count: matches.length,
      });
      redactedText = redactedText.replace(rule.regex, rule.replacement);
    }
  }

  return {
    redactedText,
    hadSensitiveData: findings.length > 0,
    findings,
    redactedCount: findings.reduce((sum, item) => sum + item.count, 0),
  };
}

/**
 * Validates that a user-supplied relief/grievance reference alias is masked
 * and does not include raw Aadhaar, full account numbers, phones, emails, PAN, or OTPs.
 */
export function validateMaskedReference(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return { valid: true, sanitized: '', reason: '' };
  }

  if (trimmed.length > 48) {
    return {
      valid: false,
      sanitized: trimmed.slice(0, 48),
      reason: 'Reference alias must be 48 characters or fewer.',
    };
  }

  const scan = scanAndRedactSensitiveText(trimmed);
  if (scan.hadSensitiveData) {
    return {
      valid: false,
      sanitized: scan.redactedText,
      reason: `Remove sensitive details (${scan.findings.map((f) => f.label).join(', ')}). Use a masked alias such as REL-****-42 or GRV-2026-XX9.`,
    };
  }

  if (!/^[A-Za-z0-9*_#./\-\s]+$/.test(trimmed)) {
    return {
      valid: false,
      sanitized: trimmed.replace(/[^A-Za-z0-9*_#./\-\s]/g, ''),
      reason: 'Use only letters, numbers, spaces, asterisks (*), hyphens, slashes, dots, underscores, or #.',
    };
  }

  return { valid: true, sanitized: trimmed, reason: '' };
}

/**
 * Ensures only safe HTTPS URLs are rendered as outbound official links.
 * Rejects javascript:, data:, http:, relative strings, or malformed URLs.
 */
export function getSafeOfficialUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (!parsed.hostname || parsed.username || parsed.password) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Neutralizes spreadsheet formula injection characters before CSV export.
 */
export function csvEscape(value) {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Redacts PII inside structured objects before diagnostic logging.
 */
export function redactForLog(payload) {
  if (payload == null) return payload;
  if (typeof payload === 'string') {
    return scanAndRedactSensitiveText(payload).redactedText;
  }
  if (Array.isArray(payload)) {
    return payload.map((item) => redactForLog(item));
  }
  if (typeof payload === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(payload)) {
      if (/password|token|secret|otp|aadhaar|account|pan|pin|phone|email/i.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = redactForLog(val);
      }
    }
    return out;
  }
  return payload;
}

/**
 * Safely masks a user-supplied last-4-only label if someone enters digits only.
 */
export function formatMaskedLast4Hint(value) {
  const cleaned = String(value ?? '').replace(/\D/g, '');
  if (!cleaned) return '';
  if (cleaned.length > 4) {
    return `****${cleaned.slice(-4)}`;
  }
  return `****${cleaned}`;
}
