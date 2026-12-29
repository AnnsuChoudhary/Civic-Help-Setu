/**
 * @file privacy.js
 * @description Privacy-first safeguards for Issue #6938:
 * - Strict allowlisted HTTPS-only official URL validation (blocks credentials, localhost,
 *   IP literals, shorteners, HTTP, and unapproved non-government domains)
 * - Automatic detection & redaction of sensitive scholarship/banking PII:
 *   Aadhaar, PAN, bank account numbers, IFSC codes, OTP/PIN/password/tokens,
 *   phone numbers, email addresses, UPI IDs, high-precision GPS, and labeled names
 * - Masked reference ID validation (rejects raw Aadhaar/PAN/phone/long numeric IDs)
 * - CWE-1236 CSV formula neutralization
 * - Plain-text control-character scrubbing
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
  'scholarships.gov.in',
  'pfms.nic.in',
  'dbtbharat.gov.in',
  'uidai.gov.in',
  'myaadhaar.uidai.gov.in',
  'npci.org.in',
  'www.npci.org.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'nalsa.gov.in',
  'socialjustice.gov.in',
  'tribal.nic.in',
  'minorityaffairs.gov.in',
  'scholarship.up.gov.in',
  'mahadbt.maharashtra.gov.in',
  'ssp.postmatric.karnataka.gov.in',
  'ssp.karnataka.gov.in',
  'pmsonline.bih.nic.in',
  'oasis.gov.in',
  'scholarship.odisha.gov.in',
  'sje.rajasthan.gov.in',
  'tnadw.tn.gov.in',
  'escholarship.tn.gov.in',
  'telanganaepass.cgg.gov.in',
  'digitalgujarat.gov.in',
  'scholarships.punjab.gov.in',
  'jansunwai.up.nic.in',
  'grievances.maharashtra.gov.in',
]);

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

const REDACTION_PATTERNS = Object.freeze([
  {
    key: 'aadhaar_like',
    label: 'Aadhaar-like 12-digit number',
    pattern: /\b(?:\d{4}[\s-]?\d{4}[\s-]?\d{4})\b/g,
    replacement: '[REDACTED-AADHAAR]',
  },
  {
    key: 'pan',
    label: 'PAN identifier',
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/gi,
    replacement: '[REDACTED-PAN]',
  },
  {
    key: 'ifsc',
    label: 'IFSC code',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi,
    replacement: '[REDACTED-IFSC]',
  },
  {
    key: 'bank_account',
    label: 'Bank account number',
    pattern: /\b(?:a\/c|acct|account)\s*(?:no\.?|number|#)?\s*[:=-]?\s*\d{9,18}\b/gi,
    replacement: '[REDACTED-ACCOUNT]',
  },
  {
    key: 'utr_raw',
    label: 'Raw UTR / transaction reference',
    pattern: /\b(?:utr|txn|transaction)\s*(?:no\.?|id|#)?\s*[:=-]?\s*[A-Z0-9]{10,22}\b/gi,
    replacement: '[REDACTED-UTR]',
  },
  {
    key: 'phone',
    label: 'Phone number',
    pattern: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    key: 'long_digit_id',
    label: 'Unmasked 9-18 digit account/ID number',
    pattern: /\b\d{9,18}\b/g,
    replacement: '[REDACTED-ID]',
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
    key: 'high_precision_gps',
    label: 'High-precision GPS coordinates (5+ decimals)',
    pattern: /[-+]?\d{1,2}\.\d{5,}\s*[,/]\s*[-+]?\d{1,3}\.\d{5,}/g,
    replacement: '[REDACTED-COORDS]',
  },
  {
    key: 'secret_or_otp',
    label: 'OTP / Password / PIN / Token',
    pattern: /\b(?:otp|pin|password|passcode|token|secret)\s*[:=]\s*[^\s,;]{2,}/gi,
    replacement: '[REDACTED-SECRET]',
  },
  {
    key: 'labeled_name',
    label: 'Labeled personal name (student / parent / officer)',
    pattern:
      /\b(?:[Ss]tudent|[Aa]pplicant|[Bb]eneficiary|[Pp]arent|[Gg]uardian|[Ff]ather|[Mm]other|[Oo]fficer|[Nn]odal|[Nn]ame)\s*[:=-]\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}/g,
    replacement: '[REDACTED-NAME]',
  },
]);

export function sanitizePlainText(value, maxLength = 400) {
  if (typeof value !== 'string') return '';
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 || code === 9 || code === 10 || code === 13) {
      result += value[i];
    }
  }
  return result.trim().slice(0, maxLength);
}

export function isOfficialUrlAllowed(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { allowed: false, reason: 'Empty URL.' };
  }
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { allowed: false, reason: 'Malformed URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { allowed: false, reason: 'Only HTTPS official links are permitted.' };
  }
  if (parsed.username || parsed.password) {
    return { allowed: false, reason: 'Embedded credentials are not allowed in URLs.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || IPV4_PATTERN.test(host) || host.includes(':')) {
    return { allowed: false, reason: 'Localhost and IP-literal URLs are blocked.' };
  }
  if (BLOCKED_SHORTENERS.has(host)) {
    return { allowed: false, reason: 'URL shorteners are blocked for transparency.' };
  }
  if (!ALLOWED_OFFICIAL_HOSTS.includes(host)) {
    return { allowed: false, reason: `Host "${host}" is not on the verified official allowlist.` };
  }
  return { allowed: true, reason: '', normalizedUrl: parsed.toString() };
}

export function redactSensitiveText(input, maxLength = 600) {
  const cleaned = sanitizePlainText(input, maxLength);
  if (!cleaned) {
    return { text: '', redactedCount: 0, findings: [] };
  }

  let text = cleaned;
  let redactedCount = 0;
  const findings = [];

  for (const rule of REDACTION_PATTERNS) {
    const matcher = new RegExp(rule.pattern.source, rule.pattern.flags);
    const matches = text.match(matcher);
    if (matches && matches.length > 0) {
      redactedCount += matches.length;
      findings.push({ key: rule.key, label: rule.label, count: matches.length });
      text = text.replace(matcher, rule.replacement);
    }
  }

  return { text, redactedCount, findings };
}

export function validateMaskedCaseRef(value) {
  const cleaned = sanitizePlainText(value, 40).toUpperCase();
  if (!cleaned) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a short masked reference (for example, SCH-UP-2026-XX41).',
    };
  }
  if (cleaned.length < 4 || cleaned.length > 32) {
    return {
      valid: false,
      normalized: '',
      error: 'Reference must be between 4 and 32 characters.',
    };
  }
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(cleaned)) {
    return {
      valid: false,
      normalized: '',
      error: 'Use only letters, numbers, hyphens, and underscores.',
    };
  }
  if (/\d{9,}/.test(cleaned.replace(/[-_]/g, ''))) {
    return {
      valid: false,
      normalized: '',
      error: 'Do not enter raw Aadhaar, mobile, or full bank account/application numbers. Mask middle digits (e.g. XXXX).',
    };
  }
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(cleaned)) {
    return {
      valid: false,
      normalized: '',
      error: 'PAN numbers are not permitted as case references.',
    };
  }
  if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleaned)) {
    return {
      valid: false,
      normalized: '',
      error: 'IFSC codes are not permitted as case references.',
    };
  }
  return { valid: true, normalized: cleaned, error: '' };
}

export function neutralizeCsvCell(value) {
  const text = sanitizePlainText(String(value ?? ''), 500);
  const formulaPrefix = /^[=+\-@\t\r]/.test(text);
  const safe = formulaPrefix ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildPrivacySafeCsv(rows) {
  const headers = [
    'Masked Case Ref',
    'State/UT',
    'Payment Channel',
    'Discrepancy Type',
    'Status',
    'Provenance',
    'Notes (Redacted)',
    'Updated On',
  ];
  const lines = [headers.map((h) => neutralizeCsvCell(h)).join(',')];
  for (const row of rows || []) {
    lines.push(
      [
        row.maskedCaseRef,
        row.stateCode,
        row.channelId,
        row.discrepancyType,
        row.status,
        row.provenance,
        redactSensitiveText(row.notes || '', 400).text,
        row.updatedAt,
      ]
        .map((cell) => neutralizeCsvCell(cell))
        .join(','),
    );
  }
  return lines.join('\n');
}

export function buildRedactedCorrectionDraft({
  sourceId,
  issueType,
  stateCode,
  summary,
  proposedOfficialUrl,
  referenceDate,
}) {
  const safeSummary = redactSensitiveText(summary, 600);
  let urlCheck = { allowed: true, reason: '' };
  if (proposedOfficialUrl && proposedOfficialUrl.trim()) {
    urlCheck = isOfficialUrlAllowed(proposedOfficialUrl);
  }

  return {
    draftId: `CORR-${String(stateCode || 'IN').toUpperCase()}-${String(referenceDate || '2026-12-30')}`,
    sourceId: sanitizePlainText(sourceId || 'general', 80),
    issueType: sanitizePlainText(issueType || 'outdated_url', 60),
    stateCode: sanitizePlainText(stateCode || 'ALL', 10).toUpperCase(),
    summary: safeSummary.text,
    redactedCount: safeSummary.redactedCount,
    redactionFindings: safeSummary.findings,
    proposedOfficialUrl: urlCheck.allowed ? sanitizePlainText(proposedOfficialUrl || '', 240) : '',
    urlWarning: urlCheck.allowed ? '' : urlCheck.reason,
    createdAt: referenceDate || '2026-12-30',
    transmitted: false,
    note: 'Stored locally only (transmitted: false). Do not include Aadhaar, bank account numbers, IFSC, OTPs, or student phone numbers when forwarding to maintainers.',
  };
}
