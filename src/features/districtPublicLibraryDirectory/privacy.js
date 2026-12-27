/**
 * @file privacy.js
 * @description Privacy-conscious sanitization, redaction, and safe URL helpers
 * for the District Public Library Directory (#6495).
 * Reuses repository-wide helpers from dataMinimization.js and safeContent.js.
 */

import {
  minimizeForExternal,
  redactPersonalData,
  redactSecrets,
  stripUrlForSharing,
} from '../../utils/dataMinimization.js';
import {
  safeHttpUrl,
  safeMailtoHref,
  safeTelHref,
  sanitizePlainText,
} from '../../utils/safeContent.js';

const LIBRARY_SPECIFIC_PATTERNS = [
  // Library card / membership numbers
  [
    /\b(?:library\s*card|member(?:ship)?\s*(?:id|no|number|#)|borrower\s*(?:id|no|number)|reader\s*card)\s*[:#-]?\s*[A-Z0-9-]{4,20}\b/gi,
    '[REDACTED_LIBRARY_CARD]',
  ],
  // OTP / PIN references
  [
    /\b(?:otp|pin|passcode)\s*[:#-]?\s*\d{4,8}\b/gi,
    '[REDACTED_SECRET]',
  ],
  // Explicit bank account numbers
  [
    /\b(?:a\/c|acct|account)\s*(?:no|number|#)?\s*[:#-]?\s*\d{9,18}\b/gi,
    '[REDACTED_ACCOUNT]',
  ],
  // IFSC codes
  [
    /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    '[REDACTED_IFSC]',
  ],
  // UPI handles
  [
    /\b[a-z0-9._-]{2,}@(?:upi|ybl|ibl|axl|okaxis|okhdfcbank|okicici|oksbi|paytm)\b/gi,
    '[REDACTED_UPI]',
  ],
];

const READING_HISTORY_TERMS = [
  /\bborrowing\s+history\b/i,
  /\breading\s+history\b/i,
  /\bbooks?\s+(?:i|we)\s+borrowed\b/i,
  /\bloan\s+history\b/i,
  /\bcheckout\s+history\b/i,
  /\bmy\s+borrowed\s+books?\b/i,
  /\bisbn[\s:-]*[0-9X-]{10,17}\b/i,
];

/**
 * Redacts personal identifiers, credentials, library card IDs, and banking details.
 * Returns both the cleaned text and the list of redaction tags applied.
 */
export function redactLibraryText(rawText = '') {
  const plain = sanitizePlainText(rawText, { max: 2000, multiline: true });
  if (!plain) {
    return { text: '', redactions: [], readingHistoryDetected: false };
  }

  let text = plain;
  const redactions = new Set();

  const afterSecrets = redactSecrets(text);
  if (afterSecrets !== text) {
    redactions.add('secret_or_token');
    text = afterSecrets;
  }

  const afterPersonal = redactPersonalData(text);
  if (afterPersonal !== text) {
    redactions.add('personal_identifier');
    text = afterPersonal;
  }

  for (const [pattern, replacement] of LIBRARY_SPECIFIC_PATTERNS) {
    const next = text.replace(pattern, replacement);
    if (next !== text) {
      if (replacement === '[REDACTED_LIBRARY_CARD]') redactions.add('library_card_id');
      else if (replacement === '[REDACTED_SECRET]') redactions.add('otp_or_pin');
      else redactions.add('financial_identifier');
      text = next;
    }
  }

  const readingHistoryDetected = READING_HISTORY_TERMS.some((re) => re.test(plain));

  return {
    text,
    redactions: Array.from(redactions),
    readingHistoryDetected,
  };
}

/**
 * Sanitizes a user-entered feedback draft before preview, slip generation, or local storage.
 */
export function sanitizeFeedbackDraft(draft = {}) {
  const locationResult = redactLibraryText(draft.locationZone || '');
  const descriptionResult = redactLibraryText(draft.description || '');
  const userRefResult = redactLibraryText(draft.userReferenceNote || '');
  const customLibResult = redactLibraryText(draft.customLibraryName || '');
  const customJurisdictionResult = redactLibraryText(draft.customJurisdiction || '');

  const redactions = Array.from(
    new Set([
      ...locationResult.redactions,
      ...descriptionResult.redactions,
      ...userRefResult.redactions,
      ...customLibResult.redactions,
      ...customJurisdictionResult.redactions,
    ]),
  );

  const readingHistoryDetected =
    locationResult.readingHistoryDetected ||
    descriptionResult.readingHistoryDetected ||
    userRefResult.readingHistoryDetected;

  const cleanedEvidenceUrl = draft.evidenceUrl ? safeHttpUrl(draft.evidenceUrl) : '';

  return {
    draft: {
      libraryId: sanitizePlainText(draft.libraryId || '', { max: 120, multiline: false }),
      customLibraryName: customLibResult.text.slice(0, 140),
      customJurisdiction: customJurisdictionResult.text.slice(0, 140),
      category: sanitizePlainText(draft.category || 'ramp_or_wheelchair_access', { max: 80, multiline: false }),
      severity: ['low', 'medium', 'high'].includes(draft.severity) ? draft.severity : 'medium',
      locationZone: locationResult.text.slice(0, 120),
      description: descriptionResult.text.slice(0, 600),
      userReferenceNote: userRefResult.text.slice(0, 160),
      evidenceUrl: cleanedEvidenceUrl,
      evidenceUrlStripped: cleanedEvidenceUrl ? stripUrlForSharing(cleanedEvidenceUrl) : '',
      observedDate: /^\d{4}-\d{2}-\d{2}$/.test(draft.observedDate || '') ? draft.observedDate : '',
    },
    redactions,
    readingHistoryDetected,
  };
}

/**
 * Validates and returns a safe external URL (http/https only, no embedded credentials).
 */
export function safeExternalLink(url) {
  return safeHttpUrl(url);
}

/**
 * Strips query parameters and fragments from an official URL when copying/sharing plain text.
 */
export function safeShareableUrl(url) {
  const safe = safeHttpUrl(url);
  if (!safe) return '';
  return stripUrlForSharing(safe) || safe;
}

/**
 * Final external minimization pass for copied plain-text feedback slips.
 */
export function minimizeSlipText(text = '') {
  return minimizeForExternal(redactLibraryText(text).text);
}

export { safeMailtoHref, safeTelHref, sanitizePlainText };
