/**
 * Reusable domain models, schema contracts, and validators for
 * Public Transport Fare Revision & Passenger Entitlement Change Explainer (#3824).
 *
 * Design guarantees:
 * - Zero invented fees, entitlements, deadlines, or legal conclusions from incomplete records.
 * - Explicit separation between dated official notices, provisional extracted clauses, and
 *   unverified user-submitted observations / mismatch reports.
 * - All relative imports use explicit `.js` extensions for Node ESM compatibility.
 */

import { INDIAN_STATES_AND_UTS } from './jurisdictions.js';

export const FARE_CONTRACT_VERSION = '1.0.0';
export const STALE_VERIFICATION_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;
export const MAX_OBSERVATION_LENGTH = 1000;

export const TRANSIT_MODES = Object.freeze([
  { id: 'bus', label: 'City & State Bus' },
  { id: 'metro', label: 'Metro Rail' },
  { id: 'suburban_rail', label: 'Suburban Rail' },
  { id: 'ferry', label: 'Public Ferry / Water Metro' },
]);

export const TRANSIT_MODE_IDS = Object.freeze(TRANSIT_MODES.map((m) => m.id));

export const GEOGRAPHY_LEVELS = Object.freeze(['state', 'city', 'corridor', 'zone']);

export const FARE_REVISION_CATEGORIES = Object.freeze([
  { id: 'fare_slab_revision', label: 'Fare Slab Revision' },
  { id: 'concession_rule_change', label: 'Passenger Concession Change' },
  { id: 'pass_tariff_revision', label: 'Monthly / Season Pass Tariff' },
  { id: 'route_zone_reclassification', label: 'Route / Zone Boundary Change' },
  { id: 'surcharge_or_cess', label: 'Service Tier / Surcharge Update' },
]);

export const FARE_CATEGORY_IDS = Object.freeze(FARE_REVISION_CATEGORIES.map((c) => c.id));

export const FARE_RECORD_STATUSES = Object.freeze({
  VERIFIED: 'verified',
  AMENDED: 'amended',
  SUPERSEDED: 'superseded',
  SUSPENDED_OR_DEFERRED: 'suspended_or_deferred',
  UNVERIFIED: 'unverified',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  MISSING: 'missing',
});

export const VALID_RECORD_STATUSES = Object.freeze(Object.values(FARE_RECORD_STATUSES));

export const REVIEW_STATUSES = Object.freeze({
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  NEEDS_VERIFICATION: 'needs_verification',
  DISPUTED: 'disputed',
  REJECTED: 'rejected',
  DISMISSED: 'dismissed',
});

export const VALID_REVIEW_STATUSES = Object.freeze(Object.values(REVIEW_STATUSES));

export const CONCESSION_PASSENGER_GROUPS = Object.freeze([
  { id: 'student', label: 'Students (School / College / ITI)' },
  { id: 'senior_citizen', label: 'Senior Citizens' },
  { id: 'disability_pwd', label: 'Persons with Disabilities (Divyangjan / UDID)' },
  { id: 'women_pink', label: 'Women / Notified Free or Subsidised Travel' },
  { id: 'general_commuter', label: 'General Commuters (Daily / Monthly / Quarterly Pass)' },
]);

export const OBSERVATION_KINDS = Object.freeze([
  { id: 'fare_overcharge_mismatch', label: 'Fare charged higher than notified slab' },
  { id: 'concession_not_honored', label: 'Concession / pass rule not honored on route' },
  { id: 'zone_stage_boundary_mismatch', label: 'Route stage or zone boundary mismatch' },
  { id: 'source_correction', label: 'Updated official circular or amendment notice' },
  { id: 'conflict_flag', label: 'Conflicting official notices or charts' },
  { id: 'duplicate_notice_flag', label: 'Duplicate notice or overlapping record' },
]);

export const OBSERVATION_KIND_IDS = Object.freeze(OBSERVATION_KINDS.map((k) => k.id));

export const REVIEW_TARGET_TYPES = Object.freeze([
  'correction',
  'conflict',
  'extracted_clause',
  'sensitive_submission',
]);

export const NON_DETERMINATION_NOTICE =
  'Informational civic guidance only — never a legal determination, binding fare quote, or entitlement guarantee. Missing, stale, or conflicting rules are never guessed; verify current fares on the issuing transport authority’s dated notification or depot counter.';

export const OFFICIAL_VS_COMMUNITY_NOTICE =
  'Official records come only from dated public authority notifications. Passenger mismatch reports, extracted clauses awaiting review, and conflict flags are kept separate and clearly marked as unverified until human review completes.';

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isOfficialHttpsUrl(urlValue, allowedHosts = []) {
  if (typeof urlValue !== 'string' || !urlValue.trim()) return false;
  try {
    const parsed = new URL(urlValue.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const isGovDomain =
      host.endsWith('.gov.in') ||
      host.endsWith('.nic.in') ||
      host.endsWith('.org.in') ||
      host.endsWith('.res.in');
    if (allowedHosts.length > 0) {
      const matchesAllowed = allowedHosts.some((allowed) => {
        const clean = String(allowed || '').toLowerCase();
        return clean && (host === clean || host.endsWith(`.${clean}`));
      });
      return matchesAllowed || isGovDomain;
    }
    return isGovDomain;
  } catch {
    return false;
  }
}

export function validateAuthorityModel(authority) {
  const errors = [];
  if (!authority || typeof authority !== 'object' || Array.isArray(authority)) {
    return ['Authority model must be an object.'];
  }
  if (typeof authority.id !== 'string' || !/^[a-z0-9-]{2,80}$/.test(authority.id)) {
    errors.push('authority.id must be a lowercase slug (2–80 chars).');
  }
  if (typeof authority.name !== 'string' || authority.name.trim().length < 3) {
    errors.push('authority.name is required.');
  }
  if (!TRANSIT_MODE_IDS.includes(authority.mode)) {
    errors.push(`authority.mode must be one of ${TRANSIT_MODE_IDS.join(', ')}.`);
  }
  if (authority.officialPortalUrl !== null && !isOfficialHttpsUrl(authority.officialPortalUrl, authority.allowedHosts || [])) {
    errors.push('authority.officialPortalUrl must be null or a valid official HTTPS URL.');
  }
  return errors;
}

export function validateGeographyModel(geography) {
  const errors = [];
  if (!geography || typeof geography !== 'object' || Array.isArray(geography)) {
    return ['Geography model must be an object.'];
  }
  if (!GEOGRAPHY_LEVELS.includes(geography.level)) {
    errors.push(`geography.level must be one of ${GEOGRAPHY_LEVELS.join(', ')}.`);
  }
  if (typeof geography.state !== 'string' || !INDIAN_STATES_AND_UTS.includes(geography.state)) {
    errors.push('geography.state must match an official State/UT from INDIAN_STATES_AND_UTS.');
  }
  if (typeof geography.city !== 'string' || !geography.city.trim()) {
    errors.push('geography.city is required.');
  }
  if (typeof geography.zoneOrCorridor !== 'string' || !geography.zoneOrCorridor.trim()) {
    errors.push('geography.zoneOrCorridor is required.');
  }
  return errors;
}

export function validateEffectiveDatesModel(dates) {
  const errors = [];
  if (!dates || typeof dates !== 'object' || Array.isArray(dates)) {
    return ['Effective dates model must be an object.'];
  }
  for (const field of ['publicationDate', 'effectiveDate', 'verificationDate', 'validUntil']) {
    if (dates[field] !== null && dates[field] !== undefined && !isValidIsoDate(dates[field])) {
      errors.push(`${field} must be null or a valid YYYY-MM-DD date.`);
    }
  }
  if (dates.publicationDate && dates.effectiveDate && dates.effectiveDate < dates.publicationDate) {
    // Retroactive notices can occur in rare notifications, so only flag if explicitly invalid structure;
    // keep date ordering deterministic via amendmentHistory.
  }
  if (!Array.isArray(dates.amendmentHistory)) {
    errors.push('amendmentHistory must be an array.');
  } else {
    dates.amendmentHistory.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') {
        errors.push(`amendmentHistory[${idx}] must be an object.`);
        return;
      }
      if (!entry.id || !entry.noticeTitle) {
        errors.push(`amendmentHistory[${idx}] requires id and noticeTitle.`);
      }
      if (entry.publicationDate !== null && entry.publicationDate !== undefined && !isValidIsoDate(entry.publicationDate)) {
        errors.push(`amendmentHistory[${idx}].publicationDate must be null or YYYY-MM-DD.`);
      }
      if (entry.effectiveDate !== null && entry.effectiveDate !== undefined && !isValidIsoDate(entry.effectiveDate)) {
        errors.push(`amendmentHistory[${idx}].effectiveDate must be null or YYYY-MM-DD.`);
      }
    });
  }
  return errors;
}

export function validateFareRevisionRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    return ['Fare revision record must be an object.'];
  }
  if (typeof record.id !== 'string' || !/^[a-z0-9-]{3,100}$/.test(record.id)) {
    errors.push('record.id must be a valid slug.');
  }
  if (typeof record.title !== 'string' || record.title.trim().length < 5) {
    errors.push('record.title is required.');
  }
  if (!FARE_CATEGORY_IDS.includes(record.category)) {
    errors.push(`record.category must be one of ${FARE_CATEGORY_IDS.join(', ')}.`);
  }
  if (!VALID_RECORD_STATUSES.includes(record.status)) {
    errors.push(`record.status must be one of ${VALID_RECORD_STATUSES.join(', ')}.`);
  }
  errors.push(...validateAuthorityModel(record.authority));
  errors.push(...validateGeographyModel(record.geography));
  errors.push(...validateEffectiveDatesModel(record.dates));

  if (record.sourceUrl !== null && !isOfficialHttpsUrl(record.sourceUrl, record.authority?.allowedHosts || [])) {
    errors.push('record.sourceUrl must be null or a valid official HTTPS URL.');
  }
  if (!Array.isArray(record.fareSlabs)) {
    errors.push('record.fareSlabs must be an array.');
  } else {
    record.fareSlabs.forEach((slab, idx) => {
      if (slab.previousFareInr !== null && typeof slab.previousFareInr !== 'number') {
        errors.push(`fareSlabs[${idx}].previousFareInr must be null or a number.`);
      }
      if (slab.revisedFareInr !== null && typeof slab.revisedFareInr !== 'number') {
        errors.push(`fareSlabs[${idx}].revisedFareInr must be null or a number.`);
      }
    });
  }
  if (!Array.isArray(record.concessions)) {
    errors.push('record.concessions must be an array.');
  }
  if (!Array.isArray(record.extractedClauses)) {
    errors.push('record.extractedClauses must be an array.');
  } else {
    record.extractedClauses.forEach((clause, idx) => {
      if (!clause.id || !clause.clauseRef || !clause.originalText) {
        errors.push(`extractedClauses[${idx}] requires id, clauseRef, and originalText.`);
      }
      if (!VALID_REVIEW_STATUSES.includes(clause.reviewStatus)) {
        errors.push(`extractedClauses[${idx}].reviewStatus is invalid.`);
      }
    });
  }
  return errors;
}
