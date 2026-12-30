/**
 * @file schemas.js
 * @description Normalized domain schemas (authority, location, route, stop, document,
 * status, effectivePeriod), deterministic checksums, calendar-date and timestamp
 * validation, v0.9.0 -> v1.0.0 schema migration, and out-of-scope guards for Issue #5608:
 * Public School Transport Route Safety and Service Reliability Coordination Map.
 */

import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['0.9.0', '1.0.0']);
export const DEFAULT_REFERENCE_DATE = '2026-12-28';
export const REVIEW_DUE_SOON_DAYS = 60;
export const STALE_AFTER_DAYS = 90;

export const OUT_OF_SCOPE_NOTICE =
  'Out-of-Scope & Non-Certification Notice: Civic Help Setu consolidates publicly operated and publicly documented school transport routes, stop accessibility attributes, operator responsibilities, and official disruption notices strictly for civic coordination. It collects NO student-level location data and performs NO automatic approval, route certification, fare/payment processing, or legal determination.';

export const STUDENT_PRIVACY_NOTICE =
  'Zero Student-Level Location Policy: This directory tracks only public institutional school campuses, designated transport corridors, and public boarding stops. Student home addresses, residential coordinates, pickup house numbers, student IDs, and personal tracking feeds are strictly blocked.';

export const DATA_LAYERS = Object.freeze({
  OFFICIAL: 'official',
  DERIVED: 'derived',
  PUBLIC_SUBMISSION: 'public_submission',
});

export const DATA_LAYER_META = Object.freeze({
  [DATA_LAYERS.OFFICIAL]: Object.freeze({
    id: DATA_LAYERS.OFFICIAL,
    label: 'Official Disclosure Record',
    shortLabel: 'Official',
    description:
      'Anchored to a published transport department, municipal/SRTC, or school education authority circular, permit extract, stop audit, or disruption notice.',
  }),
  [DATA_LAYERS.DERIVED]: Object.freeze({
    id: DATA_LAYERS.DERIVED,
    label: 'Derived Indicator (Computed)',
    shortLabel: 'Derived',
    description:
      'Deterministically computed from linked official records (stop accessibility coverage, linkage completeness, reliability posture). Never overrides or replaces an official notice.',
  }),
  [DATA_LAYERS.PUBLIC_SUBMISSION]: Object.freeze({
    id: DATA_LAYERS.PUBLIC_SUBMISSION,
    label: 'Public Submission (Unverified)',
    shortLabel: 'Public Submission',
    description:
      'Family or commuter observation stored separately from official records until verified by editors against a primary authority notice.',
  }),
});

export const ENTITY_TYPES = Object.freeze({
  AUTHORITY: 'authority',
  LOCATION: 'location',
  ROUTE: 'route',
  STOP: 'stop',
  DOCUMENT: 'document',
  STATUS: 'status',
});

export const DOCUMENT_KINDS = Object.freeze({
  ROUTE_CHARTER: 'route_charter',
  SAFETY_PERMIT_AUDIT: 'safety_permit_audit',
  STOP_ACCESSIBILITY_AUDIT: 'stop_accessibility_audit',
  OPERATOR_RESPONSIBILITY: 'operator_responsibility',
  DISRUPTION_NOTICE: 'disruption_notice',
  CORRIGENDUM_OR_WITHDRAWAL: 'corrigendum_or_withdrawal',
});

export const DOCUMENT_KIND_ORDER = Object.freeze([
  DOCUMENT_KINDS.ROUTE_CHARTER,
  DOCUMENT_KINDS.OPERATOR_RESPONSIBILITY,
  DOCUMENT_KINDS.SAFETY_PERMIT_AUDIT,
  DOCUMENT_KINDS.STOP_ACCESSIBILITY_AUDIT,
  DOCUMENT_KINDS.DISRUPTION_NOTICE,
  DOCUMENT_KINDS.CORRIGENDUM_OR_WITHDRAWAL,
]);

export const DOCUMENT_KIND_LABELS = Object.freeze({
  [DOCUMENT_KINDS.ROUTE_CHARTER]: '1. Public Route & Schedule Charter',
  [DOCUMENT_KINDS.OPERATOR_RESPONSIBILITY]: '2. Operator Responsibility Matrix',
  [DOCUMENT_KINDS.SAFETY_PERMIT_AUDIT]: '3. Vehicle Permit & Safety Inspection',
  [DOCUMENT_KINDS.STOP_ACCESSIBILITY_AUDIT]: '4. Stop Accessibility & Infrastructure Audit',
  [DOCUMENT_KINDS.DISRUPTION_NOTICE]: '5. Official Service Disruption / Diversion Notice',
  [DOCUMENT_KINDS.CORRIGENDUM_OR_WITHDRAWAL]: '6. Corrigendum / Withdrawal Notice',
});

export const OPERATOR_TYPES = Object.freeze({
  SRTC_DEDICATED_FLEET: 'srtc_dedicated_fleet',
  MUNICIPAL_SCHOOL_BUS: 'municipal_school_bus',
  PUBLIC_SCHOOL_CONTRACTED: 'public_school_contracted',
  JOINT_PWD_EDUCATION: 'joint_pwd_education',
});

export const OPERATOR_TYPE_LABELS = Object.freeze({
  [OPERATOR_TYPES.SRTC_DEDICATED_FLEET]: 'State Road Transport Undertaking (SRTU) Dedicated School Fleet',
  [OPERATOR_TYPES.MUNICIPAL_SCHOOL_BUS]: 'Municipal Corporation Public School Transport',
  [OPERATOR_TYPES.PUBLIC_SCHOOL_CONTRACTED]: 'Government School / SMC Contracted Operator',
  [OPERATOR_TYPES.JOINT_PWD_EDUCATION]: 'Joint Education + Transport Department Operated Corridor',
});

export const SERVICE_STATUSES = Object.freeze({
  OPERATIONAL: 'operational',
  DIVERTED_NOTICE: 'diverted_notice',
  PARTIAL_SUSPENSION: 'partial_suspension',
  SUSPENDED_NOTICE: 'suspended_notice',
  RELIABILITY_UNVERIFIED: 'reliability_unverified',
  UNAVAILABLE: 'unavailable',
});

export const SERVICE_STATUS_LABELS = Object.freeze({
  [SERVICE_STATUSES.OPERATIONAL]: 'Operating as Published',
  [SERVICE_STATUSES.DIVERTED_NOTICE]: 'Diverted (Official Notice Active)',
  [SERVICE_STATUSES.PARTIAL_SUSPENSION]: 'Partial Stop / Trip Disruption',
  [SERVICE_STATUSES.SUSPENDED_NOTICE]: 'Temporarily Suspended (Official Notice)',
  [SERVICE_STATUSES.RELIABILITY_UNVERIFIED]: 'Reliability Unverified / Conflicting',
  [SERVICE_STATUSES.UNAVAILABLE]: 'Status Unavailable / Source Missing',
});

export const ACCESSIBILITY_FEATURES = Object.freeze([
  'step_free_ramp',
  'tactile_paving',
  'covered_shelter_lighting',
  'marked_school_bay',
  'crossing_attendant',
  'audio_visual_signage',
]);

export const ACCESSIBILITY_FEATURE_LABELS = Object.freeze({
  step_free_ramp: 'Step-free boarding / wheelchair ramp',
  tactile_paving: 'Tactile warning paving',
  covered_shelter_lighting: 'Covered shelter & evening lighting',
  marked_school_bay: 'Marked school bus bay & kerb barrier',
  crossing_attendant: 'Scheduled crossing guard / attendant',
  audio_visual_signage: 'High-contrast / tactile route signage',
});

export const SAFETY_ATTRIBUTES = Object.freeze([
  'valid_fitness_permit',
  'speed_governor_fitted',
  'cctv_operational',
  'trained_escort_mandated',
  'first_aid_fire_extinguisher',
  'emergency_helpline_displayed',
]);

export const SAFETY_ATTRIBUTE_LABELS = Object.freeze({
  valid_fitness_permit: 'RTO Fitness & School Permit Reference',
  speed_governor_fitted: 'Speed Governor Sealed (40 km/h norm)',
  cctv_operational: 'On-board CCTV / Recording Notice',
  trained_escort_mandated: 'Trained Attendant / Escort Assigned',
  first_aid_fire_extinguisher: 'First-Aid Kit & Fire Extinguisher Checked',
  emergency_helpline_displayed: 'Childline / Transport Helpline Displayed',
});

export const HEALTH_STATES = Object.freeze({
  HEALTHY: 'healthy',
  REVIEW_DUE_SOON: 'review_due_soon',
  STALE: 'stale',
  CONFLICTING: 'conflicting',
  UNAVAILABLE: 'unavailable',
  MISSING_PROVENANCE: 'missing_provenance',
});

export const HEALTH_STATE_LABELS = Object.freeze({
  [HEALTH_STATES.HEALTHY]: 'Verified & Current',
  [HEALTH_STATES.REVIEW_DUE_SOON]: 'Review Due Soon (61–90d)',
  [HEALTH_STATES.STALE]: 'Stale (>90d — Re-verification Needed)',
  [HEALTH_STATES.CONFLICTING]: 'Conflicting Official Records',
  [HEALTH_STATES.UNAVAILABLE]: 'Source Unavailable / Withdrawn',
  [HEALTH_STATES.MISSING_PROVENANCE]: 'Missing Provenance or Timestamp',
});

export const RETRIEVAL_STATUSES = Object.freeze([
  'verified',
  'archived',
  'unavailable',
  'withdrawn',
  'missing_provenance',
]);

export const DOCUMENT_STATUSES = Object.freeze([
  'active_verified',
  'active_disruption',
  'scheduled_change',
  'partial_disclosure',
  'superseded',
  'withdrawn',
  'unavailable',
]);

export const REVIEW_CATEGORIES = Object.freeze([
  'conflict',
  'sensitive_record',
  'stale_source',
  'unavailable_source',
  'missing_provenance',
  'public_submission',
  'broken_link',
  'appeal',
]);

export const REVIEW_STATUSES = Object.freeze([
  'queued',
  'under_review',
  'conflict_unresolved',
  'held_sensitive',
  'needs_official_source',
  'verified_for_update',
  'resolved_applied',
  'rejected',
]);

export const FORBIDDEN_OUT_OF_SCOPE_KEYS = Object.freeze([
  'automaticApproval',
  'routeApprovedByPlatform',
  'safetyCertified',
  'fitnessCertificateIssued',
  'permitApprovedByPlatform',
  'paymentProcessed',
  'farePaymentStatus',
  'feeTransactionId',
  'legalDetermination',
  'liabilityFinding',
  'violationConfirmed',
  'penaltyImposed',
]);

const SLUG_RE = /^[a-z][a-z0-9._-]{2,79}$/;
const ISO_TS_RE =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const SHA256_RE = /^(?:sha256:)?[a-f0-9]{64}$/i;
const FNV_RE = /^fnv1a64:[a-f0-9]{16}$/i;

export function isValidSlug(value) {
  return typeof value === 'string' && SLUG_RE.test(value.trim());
}

export function isValidIsoDate(value) {
  return Boolean(parseDay(value));
}

export function isValidIsoTimestamp(value) {
  if (typeof value !== 'string' || !ISO_TS_RE.test(value.trim())) return false;
  const day = value.trim().slice(0, 10);
  if (!parseDay(day)) return false;
  const parsed = Date.parse(value.trim());
  return Number.isFinite(parsed);
}

export function daysBetweenIso(fromDay, toDay) {
  if (!isValidIsoDate(fromDay) || !isValidIsoDate(toDay)) return null;
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isValidEffectivePeriod(period) {
  if (!period || typeof period !== 'object' || Array.isArray(period)) return false;
  const { effectiveFrom, effectiveTo } = period;
  if (
    effectiveFrom !== null &&
    effectiveFrom !== undefined &&
    effectiveFrom !== '' &&
    !isValidIsoDate(effectiveFrom)
  ) {
    return false;
  }
  if (
    effectiveTo !== null &&
    effectiveTo !== undefined &&
    effectiveTo !== '' &&
    !isValidIsoDate(effectiveTo)
  ) {
    return false;
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) return false;
  return Boolean(effectiveFrom || effectiveTo);
}

export function isPeriodActiveOnDate(period, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!isValidEffectivePeriod(period) || !isValidIsoDate(referenceDate)) return false;
  if (period.effectiveFrom && referenceDate < period.effectiveFrom) return false;
  if (period.effectiveTo && referenceDate > period.effectiveTo) return false;
  return true;
}

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

/**
 * Synchronous deterministic 64-bit FNV-1a canonical digest for browser/SSR parity.
 */
export function computeCanonicalDigestSync(payload) {
  const text = typeof payload === 'string' ? payload : stableStringify(payload);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fnv1a64:${p1}${p2}`;
}

/**
 * Computes a SHA-256 digest via Web Crypto when available, falling back cleanly
 * to the deterministic synchronous FNV-1a digest.
 */
export async function computeSha256Checksum(payload) {
  const text = typeof payload === 'string' ? payload : stableStringify(payload);
  try {
    const subtle = globalThis?.crypto?.subtle;
    if (subtle && typeof TextEncoder !== 'undefined') {
      const bytes = new TextEncoder().encode(text);
      const digest = await subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `sha256:${hex}`;
    }
  } catch {
    // Fallback below when subtle crypto is unavailable.
  }
  return computeCanonicalDigestSync(text);
}

export function isValidChecksumFormat(value) {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return SHA256_RE.test(trimmed) || FNV_RE.test(trimmed);
}

function documentDigestPayload(doc) {
  const rest = { ...doc };
  delete rest.archivedHistory;
  delete rest.schemaVersion;
  delete rest.dataLayer;
  delete rest.isOfficialFact;
  const { provenance } = rest;
  delete rest.provenance;
  const prov = provenance
    ? {
        sourceName: String(provenance.sourceName || '').trim(),
        sourceUrl: String(provenance.sourceUrl || '').trim(),
        referenceNumber: String(provenance.referenceNumber || doc.referenceNumber || '').trim(),
        publishedAt: provenance.publishedAt || null,
        retrievedAt: provenance.retrievedAt || '',
        lastVerifiedDate: provenance.lastVerifiedDate || '',
        documentVersion: String(provenance.documentVersion || doc.version || 1),
        retrievalStatus: provenance.retrievalStatus || 'verified',
      }
    : null;
  return { ...rest, provenance: prov };
}

export function computeDocumentDigest(doc) {
  return computeCanonicalDigestSync(documentDigestPayload(doc));
}

export function sealDocumentRecord(doc) {
  const versionNum = Number.isSafeInteger(Number(doc.version)) ? Number(doc.version) : 1;
  const canonicalDigest = computeDocumentDigest(doc);
  const existingChecksum = doc?.provenance?.checksum;
  const checksum =
    existingChecksum && isValidChecksumFormat(existingChecksum) ? existingChecksum : canonicalDigest;
  return {
    ...doc,
    schemaVersion: SCHEMA_VERSION,
    dataLayer: doc.dataLayer || DATA_LAYERS.OFFICIAL,
    isOfficialFact: (doc.dataLayer || DATA_LAYERS.OFFICIAL) === DATA_LAYERS.OFFICIAL,
    provenance: {
      ...doc.provenance,
      documentVersion: String(doc.provenance?.documentVersion || versionNum),
      canonicalDigest,
      checksum,
    },
  };
}

export function verifyDocumentChecksum(doc) {
  if (!doc?.provenance) {
    return { valid: false, reason: 'Missing provenance object.' };
  }
  const actualDigest = computeDocumentDigest(doc);
  if (doc.provenance.canonicalDigest && doc.provenance.canonicalDigest !== actualDigest) {
    return {
      valid: false,
      reason: 'Document payload does not match recorded canonicalDigest.',
    };
  }
  if (doc.provenance.checksum && !isValidChecksumFormat(doc.provenance.checksum)) {
    return { valid: false, reason: 'Invalid checksum format.' };
  }
  if (
    doc.provenance.checksum &&
    FNV_RE.test(doc.provenance.checksum) &&
    doc.provenance.checksum !== actualDigest
  ) {
    return { valid: false, reason: 'Checksum mismatch against canonical payload.' };
  }
  return { valid: true, canonicalDigest: actualDigest };
}

/**
 * Migrates a legacy v0.9.0 route/safety document payload into normalized v1.0.0 shape.
 */
export function migrateDocumentToCurrentVersion(rawDoc) {
  if (!rawDoc || typeof rawDoc !== 'object' || Array.isArray(rawDoc)) {
    throw new Error('Document record must be a plain object.');
  }
  const versionTag = String(rawDoc.schemaVersion || '0.9.0');
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(versionTag)) {
    throw new Error(`Unsupported schemaVersion "${versionTag}".`);
  }
  if (versionTag === SCHEMA_VERSION && rawDoc.provenance && rawDoc.effectivePeriod) {
    return {
      record: {
        ...rawDoc,
        schemaVersion: SCHEMA_VERSION,
        archivedHistory: Array.isArray(rawDoc.archivedHistory) ? rawDoc.archivedHistory : [],
      },
      migrated: false,
      fromVersion: SCHEMA_VERSION,
      toVersion: SCHEMA_VERSION,
    };
  }

  const versionNum = Number.isSafeInteger(Number(rawDoc.version)) && Number(rawDoc.version) >= 1
    ? Number(rawDoc.version)
    : 1;

  const provenance = rawDoc.provenance || {
    sourceName: rawDoc.sourceName || rawDoc.issuer || '',
    sourceUrl: rawDoc.sourceUrl || '',
    referenceNumber: rawDoc.referenceNumber || '',
    publishedAt: rawDoc.publishedAt || null,
    retrievedAt:
      rawDoc.retrievedAt || (rawDoc.lastVerifiedDate ? `${rawDoc.lastVerifiedDate}T00:00:00Z` : ''),
    lastVerifiedDate: rawDoc.lastVerifiedDate || '',
    documentVersion: String(rawDoc.documentVersion || versionNum),
    checksum: rawDoc.checksum || '',
    previousChecksum: rawDoc.previousChecksum || null,
    retrievalStatus: rawDoc.retrievalStatus || 'verified',
    availabilityNote: rawDoc.availabilityNote || '',
  };

  const effectivePeriod = rawDoc.effectivePeriod || {
    effectiveFrom: rawDoc.effectiveFrom || rawDoc.publishedAt || null,
    effectiveTo: rawDoc.effectiveTo || null,
  };

  const normalized = {
    id: rawDoc.id,
    seriesId: rawDoc.seriesId || rawDoc.id,
    routeId: rawDoc.routeId || '',
    stopIds: Array.isArray(rawDoc.stopIds) ? rawDoc.stopIds : [],
    authorityId: rawDoc.authorityId || '',
    locationId: rawDoc.locationId || '',
    documentKind: rawDoc.documentKind || DOCUMENT_KINDS.ROUTE_CHARTER,
    title: rawDoc.title || '',
    issuer: rawDoc.issuer || provenance.sourceName || '',
    issuedAt: rawDoc.issuedAt || rawDoc.publishedAt || provenance.retrievedAt || '',
    referenceNumber: rawDoc.referenceNumber || provenance.referenceNumber || '',
    version: versionNum,
    previousVersion: rawDoc.previousVersion ?? (versionNum > 1 ? versionNum - 1 : null),
    status: rawDoc.status || 'active_verified',
    dataLayer: rawDoc.layer || rawDoc.dataLayer || DATA_LAYERS.OFFICIAL,
    isOfficialFact: (rawDoc.layer || rawDoc.dataLayer || DATA_LAYERS.OFFICIAL) === DATA_LAYERS.OFFICIAL,
    effectivePeriod,
    provenance,
    summary: rawDoc.summary || '',
    reportedStatus: rawDoc.reportedStatus || null,
    reportedOperatorName: rawDoc.reportedOperatorName || null,
    reportedSafetyAttributes: rawDoc.reportedSafetyAttributes || null,
    reportedStopAccessibility: rawDoc.reportedStopAccessibility || null,
    affectedStopIds: Array.isArray(rawDoc.affectedStopIds) ? rawDoc.affectedStopIds : [],
    supersededDocId: rawDoc.supersededDocId || null,
    archivedHistory: Array.isArray(rawDoc.archivedHistory) ? rawDoc.archivedHistory : [],
    schemaVersion: SCHEMA_VERSION,
    migratedFromVersion: versionTag,
  };

  return {
    record: normalized,
    migrated: true,
    fromVersion: versionTag,
    toVersion: SCHEMA_VERSION,
  };
}

export function validateAuthority(authority) {
  const errors = [];
  if (!authority || typeof authority !== 'object' || Array.isArray(authority)) {
    return ['Authority must be an object.'];
  }
  if (!isValidSlug(authority.id)) errors.push('Authority id must be a valid slug.');
  if (!authority.name || String(authority.name).trim().length < 3) {
    errors.push('Authority name is required.');
  }
  if (!authority.state || String(authority.state).trim().length < 2) {
    errors.push('Authority state is required.');
  }
  if (!authority.jurisdictionKey || String(authority.jurisdictionKey).trim().length < 3) {
    errors.push('Authority jurisdictionKey is required.');
  }
  if (!authority.operatorType || !Object.values(OPERATOR_TYPES).includes(authority.operatorType)) {
    errors.push('Authority operatorType must be a supported public operator category.');
  }
  if (!authority.officialPortalUrl || typeof authority.officialPortalUrl !== 'string') {
    errors.push('Authority officialPortalUrl is required.');
  }
  return errors;
}

export function validateLocation(location) {
  const errors = [];
  if (!location || typeof location !== 'object' || Array.isArray(location)) {
    return ['Location must be an object.'];
  }
  if (!isValidSlug(location.id)) errors.push('Location id must be a valid slug.');
  if (!location.campusCode || String(location.campusCode).trim().length < 3) {
    errors.push('Public campus/corridor code is required.');
  }
  if (!location.schoolOrCorridorName || String(location.schoolOrCorridorName).trim().length < 3) {
    errors.push('Public school or transport corridor name is required.');
  }
  if (!location.state || !location.district) {
    errors.push('Location state and district are required.');
  }
  if (!isValidSlug(location.authorityId)) {
    errors.push('Location authorityId must reference a valid authority.');
  }
  return errors;
}

export function validateStop(stop) {
  const errors = [];
  if (!stop || typeof stop !== 'object' || Array.isArray(stop)) {
    return ['Stop must be an object.'];
  }
  if (!isValidSlug(stop.id)) errors.push('Stop id must be a valid slug.');
  if (!isValidSlug(stop.routeId)) errors.push('Stop routeId must reference a valid route.');
  if (!stop.stopName || String(stop.stopName).trim().length < 3) {
    errors.push('Public stop name is required.');
  }
  if (!stop.stopCode || String(stop.stopCode).trim().length < 2) {
    errors.push('Public stop code is required.');
  }
  if (!Number.isInteger(stop.sequenceOrder) || stop.sequenceOrder < 1) {
    errors.push('Stop sequenceOrder must be a positive integer.');
  }
  if (!stop.accessibilityState || !['verified_accessible', 'partial_access', 'missing_or_unverified', 'barrier_reported'].includes(stop.accessibilityState)) {
    errors.push('Stop accessibilityState must be an enumerated state.');
  }
  return errors;
}

export function validateRoute(route) {
  const errors = [];
  if (!route || typeof route !== 'object' || Array.isArray(route)) {
    return ['Route must be an object.'];
  }
  if (!isValidSlug(route.id)) errors.push('Route id must be a valid slug.');
  if (!route.routeCode || String(route.routeCode).trim().length < 2) {
    errors.push('Route code is required.');
  }
  if (!route.routeName || String(route.routeName).trim().length < 4) {
    errors.push('Route name is required.');
  }
  if (!isValidSlug(route.authorityId)) errors.push('Route authorityId is required.');
  if (!isValidSlug(route.locationId)) errors.push('Route locationId is required.');
  if (!route.operatorName || String(route.operatorName).trim().length < 3) {
    errors.push('Route operatorName is required.');
  }
  if (!isValidEffectivePeriod(route.effectivePeriod)) {
    errors.push('Route effectivePeriod must contain valid non-inverted ISO dates.');
  }
  return errors;
}

export function validateStatusRecord(statusRecord) {
  const errors = [];
  if (!statusRecord || typeof statusRecord !== 'object' || Array.isArray(statusRecord)) {
    return ['Status record must be an object.'];
  }
  if (!isValidSlug(statusRecord.id)) errors.push('Status id must be a valid slug.');
  if (!isValidSlug(statusRecord.routeId)) errors.push('Status routeId is required.');
  if (!Object.values(SERVICE_STATUSES).includes(statusRecord.operationalStatus)) {
    errors.push('Status operationalStatus must be a supported service status.');
  }
  if (!Object.values(HEALTH_STATES).includes(statusRecord.healthState)) {
    errors.push('Status healthState must be a supported health state.');
  }
  if (!isValidEffectivePeriod(statusRecord.effectivePeriod)) {
    errors.push('Status effectivePeriod must contain valid ISO dates.');
  }
  if (!statusRecord.asOfTimestamp || !isValidIsoTimestamp(statusRecord.asOfTimestamp)) {
    errors.push('Status asOfTimestamp must be a valid ISO timestamp.');
  }
  return errors;
}

export function validateDocument(doc) {
  const errors = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return ['Document must be an object.'];
  }
  if (!isValidSlug(doc.id)) errors.push('Document id must be a valid slug.');
  if (!isValidSlug(doc.seriesId)) errors.push('Document seriesId must be a valid slug.');
  if (!isValidSlug(doc.routeId)) errors.push('Document routeId must be a valid slug.');
  if (!isValidSlug(doc.authorityId)) errors.push('Document authorityId must be a valid slug.');
  if (!isValidSlug(doc.locationId)) errors.push('Document locationId must be a valid slug.');
  if (!Object.values(DOCUMENT_KINDS).includes(doc.documentKind)) {
    errors.push(`Invalid documentKind "${doc.documentKind}".`);
  }
  if (!DOCUMENT_STATUSES.includes(doc.status)) {
    errors.push(`Invalid document status "${doc.status}".`);
  }
  if (!doc.title || String(doc.title).trim().length < 4) {
    errors.push('Document title is required.');
  }
  if (!doc.referenceNumber || String(doc.referenceNumber).trim().length < 3) {
    errors.push('Document referenceNumber is required.');
  }
  if (!Number.isSafeInteger(doc.version) || doc.version < 1) {
    errors.push('Document version must be a positive integer.');
  }
  if (!isValidEffectivePeriod(doc.effectivePeriod)) {
    errors.push('Document effectivePeriod must contain valid non-inverted ISO dates.');
  }
  if (doc.documentKind === DOCUMENT_KINDS.DISRUPTION_NOTICE) {
    if (!doc.issuer || String(doc.issuer).trim().length < 3) {
      errors.push('Service disruption notice must state its official issuer.');
    }
    if (!doc.issuedAt || !isValidIsoTimestamp(doc.issuedAt)) {
      errors.push('Service disruption notice must carry a valid issuedAt timestamp.');
    }
  }
  for (const key of FORBIDDEN_OUT_OF_SCOPE_KEYS) {
    if (Object.hasOwn(doc, key)) {
      errors.push(`Out-of-scope decision field "${key}" is prohibited.`);
    }
  }

  const prov = doc.provenance;
  if (!prov || typeof prov !== 'object') {
    errors.push('Document provenance is required.');
    return errors;
  }
  if (!prov.sourceName || String(prov.sourceName).trim().length < 3) {
    errors.push('Provenance sourceName is required.');
  }
  if (prov.publishedAt !== null && prov.publishedAt !== undefined && !isValidIsoDate(prov.publishedAt)) {
    errors.push('Provenance publishedAt must be null or a valid YYYY-MM-DD date.');
  }
  if (prov.retrievedAt && !isValidIsoTimestamp(prov.retrievedAt)) {
    errors.push('Provenance retrievedAt must be a valid ISO-8601 timestamp.');
  }
  if (prov.lastVerifiedDate && !isValidIsoDate(prov.lastVerifiedDate)) {
    errors.push('Provenance lastVerifiedDate must be a valid YYYY-MM-DD date.');
  }
  if (prov.publishedAt && prov.lastVerifiedDate && prov.publishedAt > prov.lastVerifiedDate) {
    errors.push('Provenance publishedAt cannot be later than lastVerifiedDate.');
  }
  if (prov.publishedAt && prov.retrievedAt && prov.retrievedAt.slice(0, 10) < prov.publishedAt) {
    errors.push('Provenance retrievedAt cannot precede publishedAt.');
  }
  if (!RETRIEVAL_STATUSES.includes(prov.retrievalStatus)) {
    errors.push('Provenance retrievalStatus is invalid.');
  }
  if (!isValidChecksumFormat(prov.checksum)) {
    errors.push('Provenance checksum must be SHA-256 or fnv1a64 format.');
  }
  return errors;
}
