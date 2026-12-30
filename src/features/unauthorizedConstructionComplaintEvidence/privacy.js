/**
 * @file privacy.js
 * @description Privacy, URL-safety, evidence-metadata inspection, and
 * neutral-language safeguards for Issue #7279:
 * - Allowlisted HTTPS-only official portal URL validator
 * - Automatic detection & redaction of Aadhaar-like IDs, PAN, email, UPI, phone,
 *   high-precision GPS (4+ decimals), secrets/OTPs, bank/IFSC, and labeled private
 *   owner/builder/complainant/resident names
 * - Neutral-language checker flagging conclusive/accusatory terms so citizens
 *   write factual observations instead of declaring violations
 * - Metadata-only local evidence file inspector (never reads or uploads bytes)
 * - Masked reference & acknowledgement token validators
 * - Control-character scrubber & CWE-1236 CSV formula neutralization
 */

const BLOCKED_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'rb.gy',
  'shorturl.at',
]);

export const ALLOWED_OFFICIAL_HOSTS = Object.freeze([
  'mohua.gov.in',
  'indiacode.nic.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'stf.dda.org.in',
  'dda.gov.in',
  'mcdonline.nic.in',
  'ndmc.gov.in',
  'portal.mcgm.gov.in',
  'mcgm.gov.in',
  'bbmpeaasthi.karnataka.gov.in',
  'bbmptax.karnataka.gov.in',
  'ipgrs.karnataka.gov.in',
  'gccservices.chennaicorporation.gov.in',
  'chennaicorporation.gov.in',
  'cmdachennai.gov.in',
  'tgbpass.telangana.gov.in',
  'ghmc.gov.in',
  'igs.ghmc.gov.in',
  'prajavani.cgg.gov.in',
  'jansunwai.up.nic.in',
  'kmcgov.in',
  'ksmart.lsgkerala.gov.in',
  'ahmedabadcity.gov.in',
  'echhawani.gov.in',
  'asi.nic.in',
  'nmanoc.nic.in',
]);

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

const REDACTION_PATTERNS = Object.freeze([
  {
    key: 'aadhaar_like',
    label: 'Aadhaar-like 12-digit number',
    pattern: /(?<!\d)(?:\d{4}[\s-]?\d{4}[\s-]?\d{4})(?!\d)/g,
    replacement: '[REDACTED-AADHAAR]',
  },
  {
    key: 'pan',
    label: 'PAN identifier',
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
    replacement: '[REDACTED-PAN]',
  },
  {
    key: 'email',
    label: 'Email address',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
  },
  {
    key: 'upi',
    label: 'UPI ID',
    pattern:
      /\b[a-z0-9._-]{2,}@(?:upi|ybl|ibl|axl|okaxis|okicici|oksbi|okhdfcbank|paytm)\b/gi,
    replacement: '[REDACTED-UPI]',
  },
  {
    key: 'phone',
    label: 'Phone number',
    pattern: /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    key: 'precise_gps',
    label: 'High-precision GPS coordinates (4+ decimals)',
    pattern: /[-+]?\d{1,2}\.\d{4,}\s*[,/]\s*[-+]?\d{1,3}\.\d{4,}/g,
    replacement: '[REDACTED-COORDS]',
  },
  {
    key: 'secret_or_otp',
    label: 'OTP / Password / PIN / Token',
    pattern: /\b(?:otp|pin|password|passcode|token|secret)\s*[:=]\s*[^\s,;]{2,}/gi,
    replacement: '[REDACTED-SECRET]',
  },
  {
    key: 'bank_or_ifsc',
    label: 'Bank account or IFSC code',
    pattern: /\b(?:ifsc|a\/c|acct|account(?:\s+no\.?)?)\s*[:=#]?\s*[A-Z0-9-]{6,22}\b/gi,
    replacement: '[REDACTED-BANK]',
  },
  {
    key: 'private_party_name',
    label: 'Labeled private party / builder / complainant name',
    pattern:
      /\b(?:owner(?:\s+name)?|builder(?:\s+name)?|contractor(?:\s+name)?|complainant(?:\s+name)?|petitioner|accused|resident(?:\s+name)?|tenant(?:\s+name)?|occupant(?:\s+name)?|neighbour(?:\s+name)?|neighbor(?:\s+name)?|landholder|landowner)\s*[:=-]\s*[A-Za-z][A-Za-z .'-]{1,48}(?=[,;\n.]|$)/gi,
    replacement: '[REDACTED-PARTY]',
  },
]);

const ACCUSATORY_TERMS = Object.freeze([
  {
    term: 'illegal construction',
    pattern: /\billegal\s+construction\b/gi,
    suggestion: 'suspected unauthorized construction (permit status unverified)',
  },
  {
    term: 'illegal',
    pattern: /\billegal\b/gi,
    suggestion: 'suspected deviation / subject to official verification',
  },
  {
    term: 'violator',
    pattern: /\bviolators?\b/gi,
    suggestion: 'site / party concerned (pending authority inspection)',
  },
  {
    term: 'encroacher',
    pattern: /\bencroachers?\b/gi,
    suggestion: 'possible obstruction/occupation requiring boundary verification',
  },
  {
    term: 'bribe / corrupt',
    pattern: /\b(?:bribe(?:d|ry)?|corrupt(?:ion)?|payoff|kickback)\b/gi,
    suggestion: 'file separate vigilance/anti-corruption report via official channels instead of mixing unverified allegations',
  },
  {
    term: 'fraud / scam / mafia',
    pattern: /\b(?:fraud|scam|mafia|crook|criminal|guilty)\b/gi,
    suggestion: 'describe only observable physical facts and dates',
  },
  {
    term: 'confirmed violation',
    pattern: /\b(?:confirmed|proven|definite)\s+violation\b/gi,
    suggestion: 'suspected concern for inspection by the competent authority',
  },
]);

const ALLOWED_EVIDENCE_MIME_PREFIXES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

export const MAX_RECOMMENDED_FILE_BYTES = 10 * 1024 * 1024; // 10 MB advisory

/**
 * Strips ASCII control characters and collapses whitespace.
 */
export function sanitizePlainLine(value, maxLength = 300) {
  const input = String(value ?? '');
  let stripped = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    const isDisallowedControl =
      (code >= 0 && code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127;
    stripped += isDisallowedControl ? ' ' : input[i];
  }
  return stripped.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/**
 * Validates that a URL is HTTPS, free of embedded credentials, non-local,
 * non-IP, non-shortener, and hosted on an allowlisted official domain.
 */
export function safeOfficialHttpsUrl(rawUrl, allowedHosts = ALLOWED_OFFICIAL_HOSTS) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local')) return null;
    if (IPV4_PATTERN.test(host) || host.includes(':')) return null;
    if (BLOCKED_SHORTENERS.has(host)) return null;
    const isAllowed = allowedHosts.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
    if (!isAllowed) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Detects and redacts sensitive personal data or high-precision GPS coordinates.
 */
export function redactSensitiveText(input) {
  let sanitized = String(input ?? '');
  const detected = [];
  for (const rule of REDACTION_PATTERNS) {
    const matches = sanitized.match(rule.pattern);
    if (matches && matches.length > 0) {
      detected.push({ key: rule.key, label: rule.label, count: matches.length });
      sanitized = sanitized.replace(rule.pattern, rule.replacement);
    }
  }
  return {
    sanitized,
    detected,
    hasSensitiveData: detected.length > 0,
  };
}

/**
 * Flags conclusive or accusatory wording and suggests neutral factual phrasing
 * so citizen complaints avoid declaring violations before official inspection.
 */
export function detectAccusatoryLanguage(input) {
  const text = String(input ?? '');
  const findings = [];
  for (const rule of ACCUSATORY_TERMS) {
    const matches = text.match(rule.pattern);
    if (matches && matches.length > 0) {
      findings.push({
        term: rule.term,
        count: matches.length,
        suggestion: rule.suggestion,
      });
    }
  }
  return {
    isNeutral: findings.length === 0,
    findings,
  };
}

/**
 * Metadata-only local inspection for an evidence file descriptor.
 * Does NOT read file contents or transmit bytes anywhere.
 */
export function inspectEvidenceFileMeta(fileMeta) {
  if (!fileMeta || typeof fileMeta !== 'object') {
    return { valid: false, warnings: ['Missing file metadata.'], sanitizedName: '' };
  }
  const rawName = sanitizePlainLine(fileMeta.name || '', 120);
  const mimeType = sanitizePlainLine(fileMeta.type || '', 64).toLowerCase();
  const sizeBytes = Number(fileMeta.size || 0);
  const warnings = [];

  if (!rawName) {
    return { valid: false, warnings: ['File name is blank.'], sanitizedName: '' };
  }

  const nameRedaction = redactSensitiveText(rawName);
  if (nameRedaction.hasSensitiveData) {
    warnings.push(
      `Filename may contain sensitive data (${nameRedaction.detected.map((d) => d.label).join(', ')}). Rename it neutrally before submitting externally (e.g., site-west-elevation-2026-12.jpg).`,
    );
  }

  const looksLikeCameraExif = /^(?:img|dsc|pxl|whatsapp|screenshot)[_-]?\d{4,}/i.test(rawName);
  if (looksLikeCameraExif || mimeType === 'image/jpeg' || mimeType === 'image/webp') {
    warnings.push(
      'Photos often embed EXIF GPS/device metadata. Consider stripping EXIF metadata and checking for faces, minors, or licence plates before uploading to an official portal.',
    );
  }

  if (mimeType && !ALLOWED_EVIDENCE_MIME_PREFIXES.includes(mimeType)) {
    warnings.push(
      `File type "${mimeType}" may not be accepted on municipal grievance portals (commonly JPG, PNG, WebP, PDF, or plain text).`,
    );
  }

  if (Number.isFinite(sizeBytes) && sizeBytes > MAX_RECOMMENDED_FILE_BYTES) {
    warnings.push(
      `File is ${(sizeBytes / (1024 * 1024)).toFixed(1)} MB (>10 MB advisory). Many municipal portals cap attachments at 2–5 MB.`,
    );
  }

  return {
    valid: true,
    sanitizedName: nameRedaction.sanitized,
    mimeType: mimeType || 'unknown',
    sizeBytes: Number.isFinite(sizeBytes) && sizeBytes >= 0 ? Math.round(sizeBytes) : 0,
    warnings,
    bytesReadOrUploaded: false,
  };
}

/**
 * Validates a short masked local reference token (e.g., UC-DL-2026-01).
 * Rejects emails, phone numbers, Aadhaar-like numbers, and 10+ digit strings.
 */
export function validateMaskedReference(rawRef) {
  const value = sanitizePlainLine(rawRef, 40).toUpperCase();
  if (!value) {
    return {
      valid: false,
      value: '',
      error: 'Enter a short masked reference (e.g., UC-DL-2026-01).',
    };
  }
  if (/@/.test(value)) {
    return {
      valid: false,
      value,
      error: 'Do not use an email address as a reference token.',
    };
  }
  const digitsOnly = value.replace(/\D/g, '');
  if (digitsOnly.length >= 10) {
    return {
      valid: false,
      value,
      error: 'Reference contains 10+ digits. Mask phone, Aadhaar, or long docket numbers first.',
    };
  }
  if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(value)) {
    return {
      valid: false,
      value,
      error: 'Use 3–32 characters: uppercase letters, digits, and hyphens only (e.g., UC-MH-2026-04).',
    };
  }
  return { valid: true, value, error: null };
}

/**
 * Validates an optional masked external acknowledgement / docket reference.
 * Blank is allowed (for observations not yet submitted externally).
 */
export function validateAcknowledgementRef(rawAck) {
  const value = sanitizePlainLine(rawAck, 40).toUpperCase();
  if (!value) return { valid: true, value: '', error: null };
  if (/@/.test(value)) {
    return {
      valid: false,
      value,
      error: 'Do not paste an email address into the acknowledgement field.',
    };
  }
  const digitsOnly = value.replace(/\D/g, '');
  if (digitsOnly.length >= 10) {
    return {
      valid: false,
      value,
      error: 'For privacy, mask full acknowledgement numbers (keep fewer than 10 digits, e.g., ACK-MCD-XX42).',
    };
  }
  if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(value)) {
    return {
      valid: false,
      value,
      error: 'Use 3–32 uppercase letters, digits, or hyphens (e.g., ACK-GCC-XX19).',
    };
  }
  return { valid: true, value, error: null };
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) before CSV quoting.
 */
export function csvEscapeCell(value) {
  let str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}
