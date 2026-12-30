/**
 * @file privacy.js
 * @description Privacy minimization, automatic PII/secret redaction, strict
 * HTTPS official-host allowlisting, and CWE-1236 CSV formula neutralization
 * for the Groundwater Extraction Permission and Borewell Compliance Guide (#7282).
 */

import { minimizeForExternal, stripUrlForSharing } from '../../utils/dataMinimization.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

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

/**
 * Explicitly verified official Indian government / statutory authority hosts
 * referenced by this guide's catalog.
 */
export const ALLOWED_OFFICIAL_HOSTS = Object.freeze([
  'cgwb.gov.in',
  'cgwa-bhuneer.mowr.gov.in',
  'indiawris.gov.in',
  'jalshakti-dowr.gov.in',
  'bharatkosh.gov.in',
  'pgportal.gov.in',
  'rtionline.gov.in',
  'greentribunal.gov.in',
  'indiacode.nic.in',
  'pib.gov.in',
  'egazette.gov.in',
  'mpcb.gov.in',
  'environmentclearance.nic.in',
  'antharjala.karnataka.gov.in',
  'upgwd.gov.in',
  'upgwdonline.in',
  'gsda.maharashtra.gov.in',
  'delhijalboard.delhi.gov.in',
  'hwra.org.in',
  'wrd.punjab.gov.in',
  'groundwater.kerala.gov.in',
  'wbwridd.gov.in',
  'goawrd.gov.in',
  'wrd.tn.gov.in',
  'groundwatertnpwd.org.in',
]);

const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

const EXTRA_REDACTION_PATTERNS = Object.freeze([
  {
    key: 'upi',
    label: 'UPI handle',
    pattern:
      /\b[a-z0-9._-]{2,}@(?:upi|ybl|ibl|axl|okaxis|okicici|oksbi|okhdfcbank|paytm)\b/gi,
    replacement: '[REDACTED-UPI]',
  },
  {
    key: 'otp_or_secret',
    label: 'OTP / password / PIN',
    pattern: /\b(?:otp|pin|password|passcode|token|secret)\s*[:=-]?\s*[^\s,;]{3,}/gi,
    replacement: '[REDACTED-SECRET]',
  },
  {
    key: 'bank_or_ifsc',
    label: 'bank account or IFSC code',
    pattern: /\b(?:ifsc|a\/c|acct?|account(?:\s+no\.?|\s+number)?)\s*[:=#-]?\s*[A-Z0-9-]{6,22}\b/gi,
    replacement: '[REDACTED-BANK]',
  },
  {
    key: 'ifsc_bare',
    label: 'IFSC code',
    pattern: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED-IFSC]',
  },
  {
    key: 'vehicle_plate',
    label: 'vehicle registration number',
    pattern: /\b[A-Z]{2}[\s-]?\d{2}[\s-]?[A-Z]{1,2}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED-VEHICLE]',
  },
  {
    key: 'precise_gps',
    label: 'high-precision GPS (4+ decimals)',
    pattern: /[-+]?\d{1,2}\.\d{4,}\s*[,/]\s*[-+]?\d{1,3}\.\d{4,}/g,
    replacement: '[REDACTED-COORDS]',
  },
  {
    key: 'house_or_plot',
    label: 'house/plot/survey number',
    pattern: /\b(?:house|flat|apt|apartment|door|plot|h\.?no\.?|s\.?no\.?|sy\.?no\.?)\s*[:#-]?\s*[A-Za-z0-9/-]{1,14}\b/gi,
    replacement: '[REDACTED-ADDRESS]',
  },
  {
    key: 'noc_or_case_ref',
    label: 'official NOC/RTI/complaint ID',
    pattern: /\b(?:CGWA|KGWA|UPGWD|HWRA|PWRDA|NOC|RTI|CMP|COMP)[-/][A-Z0-9/-]{4,}\b/gi,
    replacement: '[REDACTED-REF]',
  },
  {
    key: 'private_party',
    label: 'labeled private party name',
    pattern:
      /\b(?:owner(?:\s+name)?|landholder|landowner|complainant(?:\s+name)?|petitioner|accused|driller(?:\s+name)?|operator(?:\s+name)?|resident(?:\s+name)?|tenant(?:\s+name)?)\s*[:=-]\s*[A-Za-z][A-Za-z .'-]{1,48}(?=[,;\n.]|$)/gi,
    replacement: '[REDACTED-PARTY]',
  },
]);

/**
 * Validates that a URL uses HTTPS, has no embedded credentials, is not a
 * shortener/IP/localhost, and matches `ALLOWED_OFFICIAL_HOSTS`.
 */
export function isOfficialGroundwaterUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  // Reject ASCII control chars that browsers may strip before parsing.
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 31 || code === 127) return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local')) return false;
    if (IPV4_PATTERN.test(host) || host.startsWith('[')) return false;
    if (BLOCKED_SHORTENERS.has(host)) return false;
    return ALLOWED_OFFICIAL_HOSTS.includes(host);
  } catch {
    return false;
  }
}

/**
 * Returns a clean HTTPS official URL (query/fragment stripped for privacy) or ''.
 */
export function safeOfficialUrl(rawUrl) {
  if (!isOfficialGroundwaterUrl(rawUrl)) return '';
  const stripped = stripUrlForSharing(rawUrl.trim());
  return isOfficialGroundwaterUrl(stripped) ? stripped : rawUrl.trim();
}

/**
 * Redacts personal data, secrets, exact coordinates, and official IDs from free
 * text while keeping plain-language factual observations intact.
 * Returns `{ text, findings }`.
 */
export function redactGroundwaterNote(rawValue, { max = 700, multiline = true } = {}) {
  const cleaned = sanitizePlainText(rawValue, { max: max * 2, multiline });
  if (!cleaned) return { text: '', findings: [] };

  const findings = [];
  let text = cleaned;

  // Run extra groundwater/India-specific redactions first so UPI handles,
  // 4+ decimal GPS, house/plot numbers, and NOC IDs keep specific labels.
  for (const rule of EXTRA_REDACTION_PATTERNS) {
    rule.pattern.lastIndex = 0;
    if (rule.pattern.test(text)) {
      findings.push(rule.label);
      rule.pattern.lastIndex = 0;
      text = text.replace(rule.pattern, rule.replacement);
    }
    rule.pattern.lastIndex = 0;
  }

  const afterBase = minimizeForExternal(text);
  if (afterBase !== text) {
    if (afterBase.includes('[REDACTED_EMAIL]')) findings.push('email address');
    if (afterBase.includes('[REDACTED_PHONE]')) findings.push('phone number');
    if (afterBase.includes('[REDACTED_AADHAAR]')) findings.push('Aadhaar-like 12-digit number');
    if (afterBase.includes('[REDACTED_PAN]')) findings.push('PAN identifier');
    if (afterBase.includes('[REDACTED_LOCATION]')) findings.push('exact GPS coordinates');
    if (afterBase.includes('[REDACTED_REF]')) findings.push('reference ID');
    if (afterBase.includes('[REDACTED_SECRET]')) findings.push('token or secret');
    if (afterBase.includes('[REDACTED_ID]')) findings.push('ID document number');
    text = afterBase;
  }

  return {
    text: text.trim().slice(0, max),
    findings: Array.from(new Set(findings)),
  };
}

/**
 * Neutralizes CSV formula injection (CWE-1236) and escapes quotes.
 */
export function neutralizeCsvCell(value) {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Produces a strictly sanitized local-storage entry object.
 * Never persists raw PII or claims official verification/submission.
 */
export function sanitizeEntryForStorage(entry) {
  const labelRes = redactGroundwaterNote(entry.publicLabel || '', { max: 120, multiline: false });
  const notesRes = redactGroundwaterNote(entry.notes || '', { max: 700, multiline: true });
  return {
    id: sanitizePlainText(String(entry.id || ''), { max: 80, multiline: false }),
    maskedRef: sanitizePlainText(String(entry.maskedRef || ''), { max: 48, multiline: false }),
    entryKind: entry.entryKind === 'compliance_check' ? 'compliance_check' : 'illegal_extraction_note',
    publicLabel: labelRes.text,
    stateId: sanitizePlainText(String(entry.stateId || 'OTHER'), { max: 24, multiline: false }),
    usageCategory: sanitizePlainText(String(entry.usageCategory || 'domestic_individual'), {
      max: 40,
      multiline: false,
    }),
    issueType: sanitizePlainText(String(entry.issueType || 'unpermitted_drilling'), {
      max: 48,
      multiline: false,
    }),
    stage: sanitizePlainText(String(entry.stage || 'draft_prepared'), { max: 40, multiline: false }),
    observedDate: sanitizePlainText(String(entry.observedDate || ''), { max: 10, multiline: false }),
    approxCoords: sanitizePlainText(String(entry.approxCoords || ''), { max: 24, multiline: false }),
    notes: notesRes.text,
    safePublicVantageConfirmed: Boolean(entry.safePublicVantageConfirmed),
    isIllustrativeSample: Boolean(entry.isIllustrativeSample),
    officiallyConfirmed: false,
    submittedByPlatform: false,
    dataKind: entry.isIllustrativeSample ? 'illustrative_sample' : 'local_draft_unverified',
    updatedAt: sanitizePlainText(String(entry.updatedAt || ''), { max: 32, multiline: false }),
    redactionFindings: Array.from(new Set([...labelRes.findings, ...notesRes.findings])),
  };
}
