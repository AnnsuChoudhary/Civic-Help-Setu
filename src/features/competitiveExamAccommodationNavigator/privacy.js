/**
 * @file privacy.js
 * @description Privacy-first safeguards for Issue #6939:
 * - Allowlisted HTTPS-only official URL validation (blocks credentials, localhost,
 *   IP literals, shorteners, and unapproved non-government hosts)
 * - Automatic detection & redaction of PII, credentials, UDID/roll/admit numbers,
 *   bank/IFSC, high-precision GPS, labeled private names, and clinical diagnoses
 * - Masked preparation reference validation (rejects raw Aadhaar/PAN/phone/UDID/long IDs)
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
  'depwd.gov.in',
  'disabilityaffairs.gov.in',
  'swavlambancard.gov.in',
  'ccdisabilities.nic.in',
  'dopt.gov.in',
  'upsc.gov.in',
  'ssc.gov.in',
  'nta.ac.in',
  'www.nta.ac.in',
  'indiacode.nic.in',
  'indiacode.gov.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'nalsa.gov.in',
  'mpsc.gov.in',
  'depwd.maharashtra.gov.in',
  'tnpsc.gov.in',
  'cmcell.tn.gov.in',
  'kpsc.kar.nic.in',
  'karnataka.nalsa.gov.in',
  'jansunwai.up.nic.in',
  'up.gov.in',
  'bpsc.bihar.gov.in',
  'lokshikayat.bihar.gov.in',
  'rpsc.rajasthan.gov.in',
  'rajasthan.gov.in',
  'maharashtra.gov.in',
  'tn.gov.in',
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
    pattern: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED-PHONE]',
  },
  {
    key: 'secret_or_otp',
    label: 'OTP / Password / PIN / Token',
    pattern: /\b(?:otp|pin|password|passcode|token|secret)\s*[:=]\s*[^\s,;]{2,}/gi,
    replacement: '[REDACTED-SECRET]',
  },
  {
    key: 'udid_or_exam_id',
    label: 'UDID, roll, or admit-card identifier',
    pattern:
      /\b(?:udid|roll(?:\s+no\.?)?|admit(?:\s+card)?(?:\s+no\.?)?|reg(?:istration)?(?:\s+no\.?)?)\s*[:=#-]?\s*[A-Z0-9/-]{6,24}\b/gi,
    replacement: '[REDACTED-EXAM-ID]',
  },
  {
    key: 'bank_or_ifsc',
    label: 'Bank account or IFSC code',
    pattern: /\b(?:ifsc|a\/c|acct|account(?:\s+no\.?)?)\s*[:=#]?\s*[A-Z0-9-]{6,22}\b/gi,
    replacement: '[REDACTED-BANK]',
  },
  {
    key: 'high_precision_gps',
    label: 'High-precision GPS coordinates (5+ decimals)',
    pattern: /[-+]?\d{1,2}\.\d{5,}\s*[,/]\s*[-+]?\d{1,3}\.\d{5,}/g,
    replacement: '[REDACTED-COORDS]',
  },
  {
    key: 'clinical_detail',
    label: 'Clinical diagnosis or medical detail',
    pattern:
      /\b(?:diagnosis|disorder|syndrome|condition|medication|prescription|medical\s+history)\s*[:=-]\s*[^.;,\n]{2,60}/gi,
    replacement: '[REDACTED-MEDICAL]',
  },
  {
    key: 'party_name',
    label: 'Labeled private name (candidate / scribe / invigilator)',
    pattern:
      /\b(?:candidate|applicant|student|scribe|reader|parent|guardian|invigilator|doctor|complainant|witness)(?:\s+name)?\s*[:=-]\s*(?!\[REDACTED)[A-Za-z][A-Za-z.'-]*(?:\s+(?!(?:at|on|via|phone|mobile|email|pending|for|and|with|by|in|from|to|reported|submitted|noted|near|is|was|has)\b)[A-Za-z][A-Za-z.'-]*){0,3}/gi,
    replacement: '[REDACTED-NAME]',
  },
]);

export function sanitizePlainLine(value, maxLength = 240) {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      out += value[i];
    } else if (code === 0x09 || code === 0x0a || code === 0x0d) {
      out += ' ';
    }
  }
  return out.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function safeHttpsUrl(rawUrl, allowlist = ALLOWED_OFFICIAL_HOSTS) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== '443') return null;

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local')) return null;
  if (IPV4_PATTERN.test(host) || host.startsWith('[') || host.includes(':')) {
    return null;
  }
  if (BLOCKED_SHORTENERS.has(host)) return null;

  const isAllowed = allowlist.some(
    (entry) => host === entry || host.endsWith(`.${entry}`),
  );
  if (!isAllowed) return null;

  return parsed.toString();
}

export function scanSensitiveText(rawText) {
  if (typeof rawText !== 'string' || !rawText) {
    return { hasSensitiveData: false, findings: [] };
  }
  const findings = [];
  for (const item of REDACTION_PATTERNS) {
    const regex = new RegExp(item.pattern.source, item.pattern.flags);
    const matches = rawText.match(regex);
    if (matches && matches.length > 0) {
      findings.push({
        key: item.key,
        label: item.label,
        count: matches.length,
      });
    }
  }
  return {
    hasSensitiveData: findings.length > 0,
    findings,
  };
}

export function redactSensitiveText(rawText, maxLength = 500) {
  if (typeof rawText !== 'string' || !rawText) {
    return { sanitized: '', redactions: [] };
  }
  let working = sanitizePlainLine(rawText, maxLength * 2);
  const redactions = [];
  for (const item of REDACTION_PATTERNS) {
    const regex = new RegExp(item.pattern.source, item.pattern.flags);
    let count = 0;
    working = working.replace(regex, () => {
      count += 1;
      return item.replacement;
    });
    if (count > 0) {
      redactions.push({ key: item.key, label: item.label, count });
    }
  }
  return {
    sanitized: working.slice(0, maxLength).trim(),
    redactions,
  };
}

export function validateMaskedReference(rawRef) {
  const cleaned = sanitizePlainLine(rawRef, 40).toUpperCase();
  if (!cleaned) {
    return {
      valid: false,
      value: '',
      error: 'Enter a short masked reminder label (e.g. EX-MH-2026-XX).',
    };
  }
  const scan = scanSensitiveText(cleaned);
  if (scan.hasSensitiveData) {
    return {
      valid: false,
      value: '',
      error:
        'Remove personal identifiers (Aadhaar, PAN, phone, UDID, roll number, or email). Use a masked placeholder only.',
    };
  }
  if (/\d{7,}/.test(cleaned)) {
    return {
      valid: false,
      value: '',
      error:
        'Do not enter long unmasked roll, application, or UDID numbers. Replace middle digits with X (e.g. SSC-26-XXXX).',
    };
  }
  if (!/^[A-Z0-9][A-Z0-9/_ -]{2,29}$/.test(cleaned)) {
    return {
      valid: false,
      value: '',
      error: 'Use 3–30 letters, digits, spaces, hyphens, or slashes only.',
    };
  }
  return { valid: true, value: cleaned, error: '' };
}

export function neutralizeCsvCell(value) {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const trimmed = str.trimStart();
  const needsPrefix =
    trimmed.length > 0 && ['=', '+', '-', '@', '\t', '\r'].includes(trimmed[0]);
  const safe = needsPrefix ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
