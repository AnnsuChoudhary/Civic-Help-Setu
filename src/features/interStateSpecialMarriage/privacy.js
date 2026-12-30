/**
 * @file privacy.js
 * @description Data-minimization, PII auto-redaction, and official HTTPS URL
 * allowlist checks for Issue #6929.
 *
 * Civic Help Setu never uploads documents or transmits local tracker entries
 * to any government or third-party server. These helpers minimize accidental
 * personal-data retention in browser storage and exported drafts.
 */

import { ALLOWED_OFFICIAL_HOSTS, TRACKER_STATUSES, isValidIsoDate } from './schema.js';

const AADHAAR_REGEX = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
const PAN_REGEX = /\b[A-Z]{5}\d{4}[A-Z]\b/gi;
const PASSPORT_REGEX = /\b(?:passport\s*(?:no\.?|number|#|:)?\s*)?[A-Z][1-9]\d{6}\b/gi;
const VOTER_ID_REGEX = /\b[A-Z]{3}\d{7}\b/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g;
const PIN_CODE_REGEX = /\b(?:pin(?:\s*code)?[\s:#-]*)?[1-9]\d{5}\b/gi;
const DOB_REGEX = /\b(?:dob|date\s*of\s*birth)[\s:#-]*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi;
const NAMED_PARTY_REGEX =
  /\b(spouse|bride|groom|partner|applicant|party\s*[ab12]|witness|parent|father|mother|name)\s*[:=-]\s*[A-Za-z][A-Za-z .'-]{1,48}/gi;
const URL_CREDENTIAL_REGEX = /(https?:\/\/)([^/\s:@]+:[^/\s@]+@)/gi;

const ALLOWED_HOST_SET = new Set(ALLOWED_OFFICIAL_HOSTS.map((h) => h.toLowerCase()));
const VALID_STATUS_SET = new Set(TRACKER_STATUSES.map((s) => s.id));

/**
 * Validates that a link is a credential-free HTTPS URL pointing strictly to an
 * allowlisted official government/statutory host (or its exact subdomain).
 *
 * @param {string} rawUrl
 * @param {string[]} [customAllowlist]
 * @returns {string|null}
 */
export function safeHttpsUrl(rawUrl, customAllowlist = null) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;

  const hostname = parsed.hostname.toLowerCase();
  const allowSet = Array.isArray(customAllowlist)
    ? new Set(customAllowlist.map((h) => String(h).toLowerCase()))
    : ALLOWED_HOST_SET;

  const isAllowed =
    allowSet.has(hostname) ||
    Array.from(allowSet).some((allowed) => hostname.endsWith(`.${allowed}`));

  if (!isAllowed) return null;
  return parsed.toString();
}

/**
 * Strips control characters, trims excessive length, and redacts common
 * sensitive identifiers (Aadhaar, PAN, passport, voter ID, email, mobile,
 * DOB phrases, PIN codes, named party labels, and URL credentials).
 *
 * @param {string} input
 * @param {number} [maxLength]
 * @returns {{ text: string, redactedKinds: string[] }}
 */
export function redactSensitiveText(input, maxLength = 400) {
  if (typeof input !== 'string') {
    return { text: '', redactedKinds: [] };
  }

  let output = Array.from(input)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();

  const redactedKinds = [];

  const applyRule = (regex, replacement, kind) => {
    regex.lastIndex = 0;
    if (regex.test(output)) {
      redactedKinds.push(kind);
      regex.lastIndex = 0;
      output = output.replace(regex, replacement);
    }
  };

  applyRule(URL_CREDENTIAL_REGEX, '$1[REDACTED-CRED]@', 'url_credentials');
  applyRule(EMAIL_REGEX, '[REDACTED-EMAIL]', 'email');
  applyRule(AADHAAR_REGEX, '[REDACTED-ID]', 'aadhaar');
  applyRule(PAN_REGEX, '[REDACTED-PAN]', 'pan');
  applyRule(VOTER_ID_REGEX, '[REDACTED-EPIC]', 'voter_id');
  applyRule(PASSPORT_REGEX, '[REDACTED-PASSPORT]', 'passport');
  applyRule(PHONE_REGEX, '[REDACTED-PHONE]', 'phone');
  applyRule(DOB_REGEX, '[REDACTED-DOB]', 'dob');
  applyRule(PIN_CODE_REGEX, '[REDACTED-PIN]', 'pin_code');
  applyRule(NAMED_PARTY_REGEX, '$1: [REDACTED-NAME]', 'named_party');

  if (output.length > maxLength) {
    output = output.slice(0, maxLength);
  }

  return { text: output, redactedKinds };
}

/**
 * Masks reference codes that look like raw mobile/Aadhaar/email values.
 *
 * @param {string} value
 * @returns {{ reference: string, wasMasked: boolean }}
 */
export function sanitizeMaskedReference(value) {
  if (typeof value !== 'string') return { reference: '', wasMasked: false };
  const cleaned = value.trim().slice(0, 48);
  if (!cleaned) return { reference: '', wasMasked: false };

  const redacted = redactSensitiveText(cleaned, 48);
  if (redacted.redactedKinds.length > 0) {
    return { reference: redacted.text, wasMasked: true };
  }

  // Keep only safe reference characters (letters, digits, hyphen, slash, underscore)
  const safeRef = cleaned.replace(/[^A-Za-z0-9\-/_]/g, '');
  return { reference: safeRef, wasMasked: safeRef !== cleaned };
}

export function sanitizeTrackerEntry(raw, fallbackDate = '2026-12-30') {
  if (!raw || typeof raw !== 'object') return null;

  const { reference, wasMasked: refMasked } = sanitizeMaskedReference(
    raw.maskedRef || raw.reference || '',
  );
  const titleCheck = redactSensitiveText(raw.label || '', 120);
  const notesCheck = redactSensitiveText(raw.notes || '', 360);

  if (!reference && !titleCheck.text) return null;

  const status = VALID_STATUS_SET.has(raw.status) ? raw.status : 'preparing_docs';
  const redactedKinds = Array.from(
    new Set([
      ...(refMasked ? ['reference_masked'] : []),
      ...titleCheck.redactedKinds,
      ...notesCheck.redactedKinds,
    ]),
  );

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40)
        : `entry-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    maskedRef: reference || 'LOCAL-DRAFT',
    label: titleCheck.text || 'Untitled local preparation note',
    notes: notesCheck.text,
    procedureId: typeof raw.procedureId === 'string' ? raw.procedureId.slice(0, 40) : 'sma_chapter_2',
    filingStateCode:
      typeof raw.filingStateCode === 'string' ? raw.filingStateCode.slice(0, 10) : 'DL',
    isInterState: Boolean(raw.isInterState),
    status,
    targetDate: isValidIsoDate(raw.targetDate) ? raw.targetDate : '',
    updatedAt: isValidIsoDate(raw.updatedAt) ? raw.updatedAt : fallbackDate,
    isIllustrativeSample: Boolean(raw.isIllustrativeSample),
    isUserEntered: !raw.isIllustrativeSample,
    officiallyConfirmed: false,
    transmitted: false,
    redactedKinds,
  };
}

export function sanitizeCorrectionDraftInput(raw) {
  const detailsCheck = redactSensitiveText(raw?.details || '', 500);
  const suggestedUrlRaw = typeof raw?.suggestedOfficialUrl === 'string'
    ? raw.suggestedOfficialUrl.trim()
    : '';
  const verifiedSuggestedUrl = suggestedUrlRaw ? safeHttpsUrl(suggestedUrlRaw) : null;

  return {
    sourceId: typeof raw?.sourceId === 'string' ? raw.sourceId.slice(0, 80) : 'general',
    issueType: typeof raw?.issueType === 'string' ? raw.issueType.slice(0, 60) : 'outdated_rule_version',
    geography: redactSensitiveText(raw?.geography || '', 80).text,
    details: detailsCheck.text,
    suggestedOfficialUrl: verifiedSuggestedUrl || '',
    suggestedUrlRejected: Boolean(suggestedUrlRaw && !verifiedSuggestedUrl),
    redactedKinds: detailsCheck.redactedKinds,
  };
}
