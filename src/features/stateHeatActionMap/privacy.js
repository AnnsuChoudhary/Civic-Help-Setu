import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { sanitizePlainText, safeHttpUrl } from '../../utils/safeContent.js';

const EXTRA_SENSITIVE_PATTERNS = [
  [/\b(?:otp|pin|cvv|mpin)\s*[:=-]?\s*\d{4,8}\b/gi, '[REDACTED_SECRET]'],
  [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED_IFSC]'],
  [/\b[A-Za-z0-9._-]{1,}@(?:upi|ybl|okaxis|okhdfcbank|okicici|oksbi|paytm|ibl|axl)\b/gi, '[REDACTED_UPI]'],
  [/\b(?:\d[ -]?){13,19}\b/g, '[REDACTED_CARD]'],
  [
    /\b(?:diagnosed with|medical history|blood sugar|diabetes|asthma|pregnant|pregnancy|prescription|medication|heart patient|bp is|symptoms?:)\s*[^.,;\n]{0,60}/gi,
    '[REDACTED_HEALTH_INFO]',
  ],
  [
    /\b(?:house no\.?|h\.?\s*no\.?|flat no\.?|door no\.?)\s*[A-Za-z0-9/-]{1,20}/gi,
    '[REDACTED_ADDRESS]',
  ],
];

const REFERENCE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9/_-]{2,31}$/;

/**
 * Redacts personal data, secrets, health notes, coordinates, and home-address markers
 * from free text before local storage or summary generation.
 */
export function redactHeatNoteText(rawText) {
  const sanitized = sanitizePlainText(rawText ?? '', { max: 400, multiline: false });
  if (!sanitized) return { text: '', redactions: [] };

  let text = minimizeForExternal(sanitized);
  const found = new Set();

  for (const tag of text.match(/\[REDACTED_[A-Z_]+\]/g) || []) {
    found.add(tag);
  }

  for (const [pattern, replacement] of EXTRA_SENSITIVE_PATTERNS) {
    if (pattern.test(text)) {
      found.add(replacement);
      pattern.lastIndex = 0;
      text = text.replace(pattern, replacement);
    }
  }

  return {
    text,
    redactions: [...found],
  };
}

/**
 * Validates a user-entered helpline/grievance reference code format.
 */
export function validateReferenceCode(rawRef) {
  const trimmed = sanitizePlainText(rawRef ?? '', { max: 64, multiline: false });
  if (!trimmed) return { valid: true, value: '', error: '' };
  if (!REFERENCE_PATTERN.test(trimmed)) {
    return {
      valid: false,
      value: '',
      error: 'Reference code may only contain letters, digits, hyphens, slashes, or underscores (3–32 chars).',
    };
  }
  return { valid: true, value: trimmed, error: '' };
}

/**
 * Masks a reference code so raw ticket/helpline IDs are never stored or displayed in full.
 * Example: "LMC-2026-8472" -> "*********8472"
 */
export function maskReferenceCode(rawRef) {
  const cleaned = sanitizePlainText(rawRef ?? '', { max: 64, multiline: false }).replace(/\s+/g, '');
  if (!cleaned) return '';
  if (cleaned.length <= 4) {
    return `${'*'.repeat(Math.max(cleaned.length - 1, 1))}${cleaned.slice(-1)}`;
  }
  const visible = cleaned.slice(-4);
  return `${'*'.repeat(cleaned.length - 4)}${visible}`;
}

/**
 * Validates that an external government link is HTTPS without embedded credentials.
 */
export function safeOfficialHttpsUrl(value) {
  const normalized = safeHttpUrl(value);
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch {
    return '';
  }
}

/**
 * Sanitizes a citizen's local check-in/reference entry before storing it.
 */
export function buildRedactedReferenceEntry({
  referenceCode = '',
  note = '',
  stateCode = '',
  district = '',
  ward = '',
  createdAt = new Date().toISOString(),
}) {
  const refCheck = validateReferenceCode(referenceCode);
  if (!refCheck.valid) {
    return { ok: false, errorCode: 'invalid_ref', error: refCheck.error };
  }

  const redactedNote = redactHeatNoteText(note);
  if (!refCheck.value && !redactedNote.text) {
    return {
      ok: false,
      errorCode: 'empty',
      error: 'Enter a reference code or a short landmark note before saving.',
    };
  }

  return {
    ok: true,
    entry: {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      maskedReference: maskReferenceCode(refCheck.value),
      note: redactedNote.text,
      redactions: redactedNote.redactions,
      stateCode: sanitizePlainText(stateCode, { max: 20, multiline: false }),
      district: sanitizePlainText(district, { max: 80, multiline: false }),
      ward: sanitizePlainText(ward, { max: 80, multiline: false }),
      createdAt,
    },
  };
}
