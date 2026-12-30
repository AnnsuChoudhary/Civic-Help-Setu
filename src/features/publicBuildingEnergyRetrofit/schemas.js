/**
 * @file schemas.js
 * @description Normalized domain schemas (authority, location, document, status,
 * effective period), deterministic checksums, calendar-date validation, schema migration,
 * and out-of-scope guards for Issue #5607: Public Building Energy Retrofit Grant and
 * Verified Savings Disclosure System.
 */

import { parseDay } from '../../services/issue2356ScholarshipAlertService.js';

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['0.9.0', '1.0.0']);
export const DEFAULT_REFERENCE_DATE = '2026-12-28';
export const REVIEW_DUE_SOON_DAYS = 60;
export const STALE_AFTER_DAYS = 90;
export const MIN_ANNUAL_PERIOD_DAYS = 360;
export const MAX_ANNUAL_PERIOD_DAYS = 366;

export const OUT_OF_SCOPE_NOTICE =
  'Civic Help Setu organizes public energy audit, grant, procurement, commissioning, and post-retrofit disclosure records for civic transparency only. It performs no automatic grant approval, energy-savings certification, payment processing, or legal determination.';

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
      'Anchored to a published government audit, grant order, procurement notice, commissioning record, or performance disclosure.',
  }),
  [DATA_LAYERS.DERIVED]: Object.freeze({
    id: DATA_LAYERS.DERIVED,
    label: 'Derived Indicator (Calculated)',
    shortLabel: 'Derived',
    description:
      'Deterministically computed from linked official records (stage completeness, funding deltas, savings math). Not an independent certification.',
  }),
  [DATA_LAYERS.PUBLIC_SUBMISSION]: Object.freeze({
    id: DATA_LAYERS.PUBLIC_SUBMISSION,
    label: 'Public Submission (Unverified)',
    shortLabel: 'Public Submission',
    description:
      'Citizen or building-user observation stored separately from official records until verified by editors against primary disclosures.',
  }),
});

export const DOCUMENT_KINDS = Object.freeze({
  ENERGY_AUDIT: 'energy_audit',
  FUNDING_ORDER: 'funding_order',
  PROCUREMENT: 'procurement',
  INSTALLATION_MILESTONE: 'installation_milestone',
  PERFORMANCE_REPORT: 'performance_report',
});

export const DOCUMENT_KIND_ORDER = Object.freeze([
  DOCUMENT_KINDS.ENERGY_AUDIT,
  DOCUMENT_KINDS.FUNDING_ORDER,
  DOCUMENT_KINDS.PROCUREMENT,
  DOCUMENT_KINDS.INSTALLATION_MILESTONE,
  DOCUMENT_KINDS.PERFORMANCE_REPORT,
]);

export const DOCUMENT_KIND_LABELS = Object.freeze({
  [DOCUMENT_KINDS.ENERGY_AUDIT]: '1. Energy Audit & Baseline',
  [DOCUMENT_KINDS.FUNDING_ORDER]: '2. Public Funding / Grant Order',
  [DOCUMENT_KINDS.PROCUREMENT]: '3. Procurement & Work Award',
  [DOCUMENT_KINDS.INSTALLATION_MILESTONE]: '4. Installation & Commissioning',
  [DOCUMENT_KINDS.PERFORMANCE_REPORT]: '5. Post-Retrofit Performance Report',
});

export const DOCUMENT_STATUSES = Object.freeze([
  'draft_disclosure',
  'baseline_established',
  'baseline_revised',
  'grant_sanctioned',
  'tranche_released',
  'tender_published',
  'contract_awarded',
  'in_progress',
  'commissioned',
  'verified_disclosure',
  'partial_or_pending',
  'superseded',
  'withdrawn',
  'unavailable',
]);

export const BUILDING_TYPES = Object.freeze({
  hospital: 'Public hospital / health complex',
  school: 'Public school / university campus',
  secretariat: 'Secretariat / administrative complex',
  court: 'Court / tribunal building',
  municipal: 'Municipal / civic utility complex',
  other: 'Other public building',
});

export const ENERGY_UNITS = Object.freeze({
  kwh: 'kWh',
  mwh: 'MWh',
  gwh: 'GWh',
  gj: 'GJ',
  kwh_per_sqm: 'kWh/m²/yr',
});

export const MEASUREMENT_METHODOLOGIES = Object.freeze({
  utility_bills: '12-month utility bills & sub-meter logs',
  ami_scada: 'Smart meter / AMI / BMS continuous telemetry',
  ipmvp_option: 'IPMVP formal M&V protocol',
  sample_spot: 'Short-term spot / clamp measurement',
  estimated: 'Engineering estimate / normative calculation',
  missing: 'Methodology not disclosed',
});

export const VERIFIABLE_METHODOLOGIES = Object.freeze([
  'utility_bills',
  'ami_scada',
  'ipmvp_option',
  'sample_spot',
]);

export const PERIOD_COMPLETENESS = Object.freeze({
  complete: 'Complete annual measurement period',
  partial: 'Partial / incomplete period',
  estimated: 'Estimated / extrapolated period',
  missing: 'Measurement data missing',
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
  [HEALTH_STATES.STALE]: 'Stale (>90d — Needs Re-verification)',
  [HEALTH_STATES.CONFLICTING]: 'Conflicting Official Records',
  [HEALTH_STATES.UNAVAILABLE]: 'Source Unavailable / Withdrawn',
  [HEALTH_STATES.MISSING_PROVENANCE]: 'Missing Provenance or Date',
});

export const RETRIEVAL_STATUSES = Object.freeze([
  'verified',
  'archived',
  'unavailable',
  'withdrawn',
  'missing_provenance',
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
  'grantApprovedByPlatform',
  'certifiedSavings',
  'savingsCertificateIssued',
  'paymentProcessed',
  'disbursementAuthorized',
  'legalDetermination',
  'violationConfirmed',
  'guiltyParty',
]);

const SLUG_RE = /^[a-z][a-z0-9._-]{2,79}$/;
const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const SHA256_RE = /^(?:sha256:)?[a-f0-9]{64}$/i;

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

export function inclusivePeriodDays(fromDay, toDay) {
  const diff = daysBetweenIso(fromDay, toDay);
  if (diff === null || diff < 0) return null;
  return diff + 1;
}

export function isValidEffectivePeriod(period) {
  if (!period || typeof period !== 'object' || Array.isArray(period)) return false;
  const { effectiveFrom, effectiveTo } = period;
  if (effectiveFrom !== null && effectiveFrom !== undefined && effectiveFrom !== '' && !isValidIsoDate(effectiveFrom)) {
    return false;
  }
  if (effectiveTo !== null && effectiveTo !== undefined && effectiveTo !== '' && !isValidIsoDate(effectiveTo)) {
    return false;
  }
  if (effectiveFrom && effectiveTo && effectiveTo < effectiveFrom) return false;
  return Boolean(effectiveFrom || effectiveTo);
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
  return typeof value === 'string' && (SHA256_RE.test(value.trim()) || /^fnv1a64:[a-f0-9]{16}$/i.test(value.trim()));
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
        retrievedAt: String(provenance.retrievedAt || '').trim(),
        lastVerifiedDate: String(provenance.lastVerifiedDate || '').trim(),
        documentVersion: doc.version ?? provenance.documentVersion ?? 1,
        retrievalStatus: provenance.retrievalStatus || 'verified',
      }
    : null;
  return { ...rest, provenance: prov };
}

export function sealDocumentRecord(doc) {
  const normalizedVersion = Number.isSafeInteger(doc.version) && doc.version >= 1 ? doc.version : 1;
  const computed = computeCanonicalDigestSync(documentDigestPayload({ ...doc, version: normalizedVersion }));
  const supplied = doc.provenance?.checksum && isValidChecksumFormat(doc.provenance.checksum)
    ? doc.provenance.checksum.trim().toLowerCase()
    : '';
  const checksum = supplied || computed;
  return Object.freeze({
    ...doc,
    schemaVersion: SCHEMA_VERSION,
    dataLayer: DATA_LAYERS.OFFICIAL,
    isOfficialFact: true,
    version: normalizedVersion,
    previousVersion: normalizedVersion === 1 ? null : normalizedVersion - 1,
    archivedHistory: Object.freeze(Array.isArray(doc.archivedHistory) ? doc.archivedHistory : []),
    provenance: Object.freeze({
      sourceName: String(doc.provenance?.sourceName || '').trim(),
      sourceUrl: String(doc.provenance?.sourceUrl || '').trim(),
      referenceNumber: String(doc.provenance?.referenceNumber || doc.referenceNumber || '').trim(),
      publishedAt: doc.provenance?.publishedAt || null,
      retrievedAt: String(doc.provenance?.retrievedAt || '').trim(),
      lastVerifiedDate: String(doc.provenance?.lastVerifiedDate || '').trim(),
      documentVersion: normalizedVersion,
      checksum,
      canonicalDigest: computed,
      previousChecksum: doc.provenance?.previousChecksum || null,
      retrievalStatus: doc.provenance?.retrievalStatus || 'verified',
      availabilityNote: String(doc.provenance?.availabilityNote || '').trim(),
    }),
  });
}

export function assertNoOutOfScopeClaims(record) {
  if (!record || typeof record !== 'object') return;
  for (const key of FORBIDDEN_OUT_OF_SCOPE_KEYS) {
    if (Object.hasOwn(record, key) && record[key] !== undefined && record[key] !== null && record[key] !== false) {
      throw new Error(`Out-of-scope claim forbidden: "${key}". ${OUT_OF_SCOPE_NOTICE}`);
    }
  }
}

export function migrateDocumentToCurrentVersion(rawDoc) {
  if (!rawDoc || typeof rawDoc !== 'object' || Array.isArray(rawDoc)) {
    throw new Error('Document record must be an object.');
  }
  const versionTag = rawDoc.schemaVersion || '0.9.0';
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(versionTag)) {
    throw new Error(`Unsupported schemaVersion "${versionTag}".`);
  }
  if (versionTag === SCHEMA_VERSION && rawDoc.effectivePeriod && rawDoc.provenance) {
    return { record: rawDoc, migrated: false, fromVersion: SCHEMA_VERSION, toVersion: SCHEMA_VERSION };
  }
  const effectiveFrom = rawDoc.effectivePeriod?.effectiveFrom || rawDoc.effectiveFrom || rawDoc.publishedAt || null;
  const effectiveTo = rawDoc.effectivePeriod?.effectiveTo || rawDoc.effectiveTo || null;
  const docVersion = Number.isSafeInteger(rawDoc.version)
    ? rawDoc.version
    : Number.isSafeInteger(Number(rawDoc.documentVersion)) && Number(rawDoc.documentVersion) >= 1
      ? Number(rawDoc.documentVersion)
      : 1;
  const migrated = {
    ...rawDoc,
    schemaVersion: SCHEMA_VERSION,
    seriesId: rawDoc.seriesId || rawDoc.id,
    version: docVersion,
    previousVersion: docVersion === 1 ? null : docVersion - 1,
    effectivePeriod: { effectiveFrom, effectiveTo },
    archivedHistory: Array.isArray(rawDoc.archivedHistory) ? rawDoc.archivedHistory : [],
    provenance: {
      sourceName: rawDoc.provenance?.sourceName || rawDoc.sourceName || '',
      sourceUrl: rawDoc.provenance?.sourceUrl || rawDoc.sourceUrl || '',
      referenceNumber: rawDoc.provenance?.referenceNumber || rawDoc.referenceNumber || '',
      publishedAt: rawDoc.provenance?.publishedAt || rawDoc.publishedAt || null,
      retrievedAt: rawDoc.provenance?.retrievedAt || rawDoc.retrievedAt || '',
      lastVerifiedDate: rawDoc.provenance?.lastVerifiedDate || rawDoc.lastVerifiedDate || '',
      documentVersion: docVersion,
      checksum: rawDoc.provenance?.checksum || rawDoc.checksum || '',
      previousChecksum: rawDoc.provenance?.previousChecksum || null,
      retrievalStatus: rawDoc.provenance?.retrievalStatus || rawDoc.retrievalStatus || 'verified',
      availabilityNote: rawDoc.provenance?.availabilityNote || rawDoc.availabilityNote || '',
    },
  };
  return { record: migrated, migrated: true, fromVersion: versionTag, toVersion: SCHEMA_VERSION };
}

export function validateAuthority(authority) {
  const errors = [];
  if (!authority || typeof authority !== 'object') return ['Authority record must be an object.'];
  if (!isValidSlug(authority.id)) errors.push('Authority ID must be a stable lowercase slug.');
  if (typeof authority.name !== 'string' || !authority.name.trim()) errors.push('Authority name is required.');
  if (typeof authority.state !== 'string' || !authority.state.trim()) errors.push('Authority state/jurisdiction is required.');
  if (typeof authority.jurisdictionKey !== 'string' || !authority.jurisdictionKey.trim()) {
    errors.push('Authority jurisdictionKey is required.');
  }
  if (authority.officialPortalUrl && !/^https:\/\//i.test(authority.officialPortalUrl)) {
    errors.push('Authority officialPortalUrl must use HTTPS.');
  }
  return errors;
}

export function validateLocation(location, authoritiesById = new Map()) {
  const errors = [];
  if (!location || typeof location !== 'object') return ['Location record must be an object.'];
  if (!isValidSlug(location.id)) errors.push('Location ID must be a stable lowercase slug.');
  if (typeof location.buildingCode !== 'string' || !location.buildingCode.trim()) {
    errors.push('Building institutional code is required.');
  }
  if (typeof location.buildingName !== 'string' || !location.buildingName.trim()) {
    errors.push('Building name is required.');
  }
  if (!Object.hasOwn(BUILDING_TYPES, location.buildingType)) {
    errors.push('Building type is missing or unsupported.');
  }
  if (typeof location.state !== 'string' || !location.state.trim() || typeof location.district !== 'string' || !location.district.trim()) {
    errors.push('Location state and district are both required.');
  }
  if (location.floorAreaSqm !== null && location.floorAreaSqm !== undefined) {
    if (typeof location.floorAreaSqm !== 'number' || !Number.isFinite(location.floorAreaSqm) || location.floorAreaSqm <= 0) {
      errors.push('Floor area (m²) must be a positive number when provided.');
    }
  }
  if (authoritiesById.size > 0) {
    const auth = authoritiesById.get(location.authorityId);
    if (!auth) {
      errors.push(`Unknown authorityId "${location.authorityId}".`);
    } else if (auth.state !== 'India' && auth.state !== location.state) {
      errors.push(`Jurisdiction boundary mismatch: authority state "${auth.state}" != location state "${location.state}".`);
    }
  }
  return errors;
}

export function validateDocumentDatesAndPeriod(doc) {
  const errors = [];
  const p = doc?.provenance || {};
  if (p.publishedAt !== null && p.publishedAt !== undefined && p.publishedAt !== '' && !isValidIsoDate(p.publishedAt)) {
    errors.push('publishedAt must be null or a valid YYYY-MM-DD calendar date.');
  }
  if (!isValidIsoTimestamp(p.retrievedAt)) {
    errors.push('retrievedAt must be a valid ISO-8601 date or timestamp.');
  }
  if (!isValidIsoDate(p.lastVerifiedDate)) {
    errors.push('lastVerifiedDate must be a valid YYYY-MM-DD calendar date.');
  }
  if (p.publishedAt && isValidIsoDate(p.publishedAt) && isValidIsoDate(p.lastVerifiedDate) && p.publishedAt > p.lastVerifiedDate) {
    errors.push('publishedAt cannot be after lastVerifiedDate.');
  }
  if (!isValidEffectivePeriod(doc?.effectivePeriod)) {
    errors.push('effectivePeriod requires valid calendar dates and effectiveTo >= effectiveFrom.');
  }
  if (doc?.documentKind === DOCUMENT_KINDS.ENERGY_AUDIT && doc.baselinePeriod) {
    const { from, to } = doc.baselinePeriod;
    if ((from && !isValidIsoDate(from)) || (to && !isValidIsoDate(to)) || (from && to && to < from)) {
      errors.push('Energy audit baselinePeriod has invalid or inverted dates.');
    }
  }
  if (doc?.documentKind === DOCUMENT_KINDS.PERFORMANCE_REPORT && doc.measurementPeriod) {
    const { from, to } = doc.measurementPeriod;
    if ((from && !isValidIsoDate(from)) || (to && !isValidIsoDate(to)) || (from && to && to < from)) {
      errors.push('Performance report measurementPeriod has invalid or inverted dates.');
    }
  }
  return errors;
}

export function validateDocument(doc, { authoritiesById = new Map(), locationsById = new Map() } = {}) {
  const errors = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['Document must be an object.'];
  try {
    assertNoOutOfScopeClaims(doc);
  } catch (err) {
    errors.push(err.message);
  }
  if (!isValidSlug(doc.id)) errors.push('Document ID must be a stable lowercase slug.');
  if (!isValidSlug(doc.seriesId || doc.id)) errors.push('Document seriesId must be a stable lowercase slug.');
  if (!isValidSlug(doc.projectId)) errors.push('Document projectId must be a stable lowercase slug.');
  if (!Object.values(DOCUMENT_KINDS).includes(doc.documentKind)) {
    errors.push('Unsupported documentKind.');
  }
  if (!DOCUMENT_STATUSES.includes(doc.status)) {
    errors.push(`Unsupported document status "${doc.status}".`);
  }
  if (!Number.isSafeInteger(doc.version) || doc.version < 1) {
    errors.push('Document version must be a positive integer.');
  }
  const expectedPrev = doc.version === 1 ? null : doc.version - 1;
  if ((doc.previousVersion ?? null) !== expectedPrev) {
    errors.push('Document previousVersion must match version - 1 (or null for v1).');
  }
  if (typeof doc.title !== 'string' || !doc.title.trim()) errors.push('Document title is required.');
  if (!doc.provenance || typeof doc.provenance !== 'object') {
    errors.push('Document provenance metadata is required.');
  } else {
    if (!doc.provenance.sourceName?.trim()) errors.push('provenance.sourceName is required.');
    if (!doc.provenance.referenceNumber?.trim()) errors.push('provenance.referenceNumber is required.');
    if (!RETRIEVAL_STATUSES.includes(doc.provenance.retrievalStatus)) {
      errors.push('provenance.retrievalStatus is invalid.');
    }
    if (!isValidChecksumFormat(doc.provenance.checksum)) {
      errors.push('provenance.checksum must be a SHA-256 hex digest or fnv1a64 digest.');
    }
  }
  errors.push(...validateDocumentDatesAndPeriod(doc));

  if (authoritiesById.size > 0 && !authoritiesById.has(doc.authorityId)) {
    errors.push(`Unknown authorityId "${doc.authorityId}".`);
  }
  if (locationsById.size > 0) {
    const loc = locationsById.get(doc.locationId);
    if (!loc) {
      errors.push(`Unknown locationId "${doc.locationId}".`);
    } else if (authoritiesById.size > 0) {
      const auth = authoritiesById.get(doc.authorityId);
      if (auth && auth.state !== 'India' && auth.state !== loc.state) {
        errors.push(`Cross-state authority mismatch: "${auth.state}" vs "${loc.state}".`);
      }
    }
  }
  return errors;
}
