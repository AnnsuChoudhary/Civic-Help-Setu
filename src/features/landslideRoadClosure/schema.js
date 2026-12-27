/**
 * @file schema.js
 * @description Strict validators for official source references, closure notice
 * records, preserved version histories, and privacy-safe citizen reference
 * notes (#6488).
 */

import {
  JURISDICTION_TIERS,
  NOTICE_STATUSES,
  VERIFICATION_STATUSES,
} from './catalog.js';
import { detectSensitiveData, isSafeHttpUrl } from './privacy.js';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_TIMESTAMP_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

export function parseIsoDateStrict(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function parseIsoTimestampStrict(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!ISO_TIMESTAMP_RE.test(trimmed)) return null;
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return null;
  return new Date(ms);
}

export function validateSourceReference(source = {}) {
  const errors = [];
  const warnings = [];

  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'], warnings: [] };
  }
  if (!String(source.id || '').trim()) errors.push('Missing source id.');
  if (!String(source.title || '').trim()) errors.push('Missing source title.');
  if (!String(source.issuingAuthority || '').trim()) errors.push('Missing issuingAuthority.');
  if (!JURISDICTION_TIERS.includes(source.jurisdiction)) {
    errors.push(`Invalid jurisdiction "${source.jurisdiction}".`);
  }
  if (!source.sourceUrl || !isSafeHttpUrl(source.sourceUrl)) {
    errors.push('Missing or unsafe sourceUrl (only http/https URLs allowed).');
  }
  if (!parseIsoDateStrict(source.lastVerifiedAt)) {
    warnings.push('Missing or invalid lastVerifiedAt (YYYY-MM-DD).');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateClosureNotice(notice = {}) {
  const errors = [];
  const warnings = [];

  if (!notice || typeof notice !== 'object') {
    return { valid: false, errors: ['Notice must be an object.'], warnings: [] };
  }

  if (!String(notice.id || '').trim()) errors.push('Missing notice id.');
  if (!String(notice.noticeCode || '').trim()) errors.push('Missing noticeCode.');
  if (!String(notice.title || '').trim()) errors.push('Missing notice title.');
  if (!String(notice.state || '').trim()) errors.push('Missing state.');
  if (!String(notice.district || '').trim()) errors.push('Missing district.');
  if (!String(notice.department || '').trim()) errors.push('Missing department.');
  if (!String(notice.issuingAuthority || '').trim()) errors.push('Missing issuingAuthority.');

  if (!NOTICE_STATUSES.includes(notice.status)) {
    errors.push(`Invalid status "${notice.status}".`);
  }
  if (!VERIFICATION_STATUSES.includes(notice.verificationStatus)) {
    errors.push(`Invalid verificationStatus "${notice.verificationStatus}".`);
  }
  if (!sourceUrlValid(notice.sourceUrl)) {
    errors.push('Missing or unsafe sourceUrl.');
  }
  if (notice.secondarySourceUrl && !isSafeHttpUrl(notice.secondarySourceUrl)) {
    errors.push('Unsafe secondarySourceUrl.');
  }
  if (notice.liveFeedStatus && notice.liveFeedStatus !== 'not_connected') {
    errors.push('Fabricated live feed status is not allowed without an official live integration.');
  }

  const issuedDate = parseIsoTimestampStrict(notice.issuedAt);
  if (!issuedDate) {
    errors.push('Missing or invalid ISO timestamp issuedAt.');
  }
  if (notice.lastVerifiedAt !== null && notice.lastVerifiedAt !== undefined) {
    const verifiedDate = parseIsoTimestampStrict(notice.lastVerifiedAt);
    if (!verifiedDate) {
      warnings.push('Invalid lastVerifiedAt timestamp.');
    } else if (issuedDate && verifiedDate.getTime() < issuedDate.getTime()) {
      warnings.push('lastVerifiedAt is earlier than issuedAt; review chronology.');
    }
  } else {
    warnings.push('Missing lastVerifiedAt; notice must not be used for active routing.');
  }

  if (!Array.isArray(notice.versions) || notice.versions.length === 0) {
    errors.push('Notice must preserve at least one version history entry.');
  } else {
    notice.versions.forEach((v, idx) => {
      if (!String(v.version || '').trim()) {
        errors.push(`Version entry ${idx} missing version label.`);
      }
      if (!String(v.authority || '').trim()) {
        errors.push(`Version entry ${idx} missing issuing authority.`);
      }
      if (!parseIsoTimestampStrict(v.recordedAt)) {
        errors.push(`Version entry ${idx} missing valid recordedAt ISO timestamp.`);
      }
      if (!isSafeHttpUrl(v.sourceUrl)) {
        errors.push(`Version entry ${idx} missing valid http/https sourceUrl.`);
      }
    });
  }

  if (notice.alternateRoute) {
    if (!Array.isArray(notice.alternateRoute.waypoints) || notice.alternateRoute.waypoints.length < 2) {
      warnings.push('Alternate route should include at least two waypoints.');
    }
    if (!isSafeHttpUrl(notice.alternateRoute.sourceUrl)) {
      errors.push('Alternate route missing safe official sourceUrl.');
    }
  }

  return { valid: errors.length === 0, errors, warnings };
}

function sourceUrlValid(value) {
  return Boolean(value) && isSafeHttpUrl(value);
}

/**
 * Validates a citizen's personal local notice/tracking reference entry.
 * Never allows a user-entered note to claim official government confirmation.
 */
export function validateReferenceEntry(entry = {}) {
  const errors = [];
  const warnings = [];

  if (!String(entry.state || '').trim()) errors.push('Select a state.');
  if (!String(entry.district || '').trim()) errors.push('Select a district.');
  if (!String(entry.corridorLabel || '').trim() || String(entry.corridorLabel).trim().length < 4) {
    errors.push('Enter a road or corridor label (at least 4 characters).');
  }
  if (!parseIsoDateStrict(entry.observedDate)) {
    errors.push('Enter a valid observation date (YYYY-MM-DD).');
  }
  const refCode = String(entry.referenceCode || '').trim();
  if (refCode && refCode.length > 80) {
    errors.push('Keep the reference note under 80 characters.');
  }
  const obs = String(entry.observationNote || '').trim();
  if (obs.length > 600) {
    errors.push('Keep the observation note under 600 characters.');
  }

  if (entry.officialStatus && entry.officialStatus !== 'local_unverified_note') {
    errors.push('User-entered references cannot set an official confirmed status.');
  }

  const combined = [entry.referenceCode, entry.corridorLabel, entry.authorityNote, entry.observationNote]
    .filter(Boolean)
    .join(' ');
  const sensitivity = detectSensitiveData(combined);
  if (!sensitivity.safe) {
    warnings.push(
      `Sensitive values detected and redacted before local saving: ${sensitivity.findings.join(', ')}.`,
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    sensitivityFindings: sensitivity.findings,
  };
}
