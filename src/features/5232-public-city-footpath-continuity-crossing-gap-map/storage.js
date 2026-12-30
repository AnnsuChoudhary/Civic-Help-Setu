/**
 * Device-local storage, date/freshness validators, completeness checks,
 * local-only evidence upload sanitization (EXIF/GPS stripping & magic bytes),
 * user reminders, and JSON backup import/export for Issue #5232.
 */

import { inspectStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import {
  ACCESSIBLE_FEATURE_KEYS,
  EVIDENCE_POLICY,
  FEATURE_STATUSES,
  FRESHNESS_WINDOWS_DAYS,
  JURISDICTION_AUTHORITIES,
  JURISDICTIONS,
  RECORD_TIERS,
  RECORD_TYPES,
  REQUIRED_FIELDS,
  SEGMENT_STATUSES,
  detectSensitiveData,
  sanitizeText,
  validateSourceUrl,
} from './catalog.js';
import { validateSegmentGeometry } from './geometry.js';

export const STORAGE_KEY = 'chs_footpath_continuity_map_v1';
export const STORAGE_SCHEMA_VERSION = 1;

export function todayUtc(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.valueOf())) return new Date().toISOString().slice(0, 10);
  return d.toISOString().slice(0, 10);
}

export function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function daysSinceVerification(lastVerifiedDate, nowDate = todayUtc()) {
  if (!isValidCalendarDate(lastVerifiedDate) || !isValidCalendarDate(nowDate)) return null;
  const verifiedMs = Date.parse(`${lastVerifiedDate}T00:00:00.000Z`);
  const nowMs = Date.parse(`${nowDate}T00:00:00.000Z`);
  return Math.floor((nowMs - verifiedMs) / (24 * 60 * 60 * 1000));
}

export function getFreshnessSummary(record, nowDate = todayUtc()) {
  const maxAgeDays = FRESHNESS_WINDOWS_DAYS[record?.recordType] ?? FRESHNESS_WINDOWS_DAYS.default;
  const lastVerifiedDate = record?.lastVerifiedDate || null;

  if (!lastVerifiedDate) {
    return {
      isStale: true,
      isFutureDate: false,
      isMissingVerificationDate: true,
      daysOld: null,
      maxAgeDays,
      status: 'unverified',
      reason: 'No official last-verified date recorded; cannot present as current verified evidence.',
    };
  }

  if (!isValidCalendarDate(lastVerifiedDate)) {
    return {
      isStale: true,
      isFutureDate: false,
      isMissingVerificationDate: true,
      daysOld: null,
      maxAgeDays,
      status: 'invalid_date',
      reason: `Verification date "${lastVerifiedDate}" is not a valid calendar date.`,
    };
  }

  const daysOld = daysSinceVerification(lastVerifiedDate, nowDate);
  if (daysOld !== null && daysOld < 0) {
    return {
      isStale: true,
      isFutureDate: true,
      isMissingVerificationDate: false,
      daysOld,
      maxAgeDays,
      status: 'future_date',
      reason: `Last-verified date (${lastVerifiedDate}) is in the future relative to ${nowDate}; treated as unverified.`,
    };
  }

  const stale = daysOld === null || daysOld > maxAgeDays;
  return {
    isStale: stale,
    isFutureDate: false,
    isMissingVerificationDate: false,
    daysOld,
    maxAgeDays,
    status: stale ? 'stale' : 'current',
    reason: stale
      ? `Last verified ${daysOld} days ago (exceeds ${maxAgeDays}-day review window for ${record?.recordType || 'record'}).`
      : `Verified ${daysOld} days ago (within ${maxAgeDays}-day review window).`,
  };
}

export function isStale(record, nowDate = todayUtc()) {
  return getFreshnessSummary(record, nowDate).isStale;
}

export function computeMissingFields(record) {
  const missing = [];
  if (!record || typeof record !== 'object') return ['record'];

  for (const field of REQUIRED_FIELDS) {
    if (typeof record[field] !== 'string' || !record[field].trim()) {
      missing.push(field);
    }
  }
  if (!record.lastVerifiedDate) {
    missing.push('lastVerifiedDate');
  }
  if (!record.geometry || !record.geometry.start || !record.geometry.end) {
    missing.push('geometry');
  }
  const features = record.accessibleFeatures || {};
  const featureKeys = Object.keys(features);
  if (featureKeys.length === 0) {
    missing.push('accessibleFeatures');
  } else {
    const unverifiedCount = featureKeys.filter((k) => features[k]?.status === FEATURE_STATUSES.UNVERIFIED).length;
    if (unverifiedCount === featureKeys.length) {
      missing.push('verifiedFeatureEvidence');
    }
  }
  if (record.recordType === RECORD_TYPES.REPAIR_COMMITMENT && (!Array.isArray(record.repairCommitments) || record.repairCommitments.length === 0)) {
    missing.push('repairCommitments');
  }
  return missing;
}

export function validateRecord(record, nowDate = todayUtc()) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== 'object') {
    return { valid: false, errors: ['Record must be an object.'], warnings: [], missingFields: ['record'] };
  }

  for (const field of REQUIRED_FIELDS) {
    if (typeof record[field] !== 'string' || !record[field].trim()) {
      errors.push(`Missing required field: ${field}.`);
    }
  }

  if (record.jurisdiction && !JURISDICTIONS[record.jurisdiction]) {
    errors.push(`Unknown jurisdiction code: ${record.jurisdiction}.`);
  }

  if (record.jurisdiction && record.authority) {
    const allowedAuthorities = JURISDICTION_AUTHORITIES[record.jurisdiction] || [];
    if (!allowedAuthorities.includes(record.authority) && record.authority !== 'DISTRICT_PWD') {
      errors.push(`Cross-jurisdiction mismatch: authority ${record.authority} is not valid for jurisdiction ${record.jurisdiction}.`);
    }
  }

  if (record.sourceUrl) {
    const urlCheck = validateSourceUrl(record.sourceUrl);
    if (!urlCheck.valid) errors.push(urlCheck.reason);
  }

  if (record.publicationDate && !isValidCalendarDate(record.publicationDate)) {
    errors.push(`Invalid publicationDate: ${record.publicationDate}. Expected real YYYY-MM-DD calendar date.`);
  }

  if (record.lastVerifiedDate) {
    if (!isValidCalendarDate(record.lastVerifiedDate)) {
      errors.push(`Invalid lastVerifiedDate: ${record.lastVerifiedDate}. Expected real YYYY-MM-DD calendar date.`);
    } else if (isValidCalendarDate(record.publicationDate) && record.lastVerifiedDate < record.publicationDate) {
      errors.push('lastVerifiedDate cannot precede publicationDate.');
    }
  }

  if (record.recordTier && !Object.values(RECORD_TIERS).includes(record.recordTier)) {
    errors.push(`Invalid recordTier: ${record.recordTier}.`);
  }

  if (record.recordType && !Object.values(RECORD_TYPES).includes(record.recordType)) {
    errors.push(`Invalid recordType: ${record.recordType}.`);
  }

  if (record.status && !Object.values(SEGMENT_STATUSES).includes(record.status)) {
    errors.push(`Invalid status: ${record.status}.`);
  }

  // Relationship integrity checks (no self-links)
  const rel = record.relationships || {};
  if (rel.supersedesId && rel.supersedesId === record.stableId) {
    errors.push('Record cannot supersede itself.');
  }
  if (rel.supersededById && rel.supersededById === record.stableId) {
    errors.push('Record cannot be superseded by itself.');
  }
  if (rel.duplicateOfId && rel.duplicateOfId === record.stableId) {
    errors.push('Record cannot be marked as a duplicate of itself.');
  }

  // Safety claim without evidence check
  if (record.safetyClaimOverride === 'safe' || record.safetyClaimOverride === 'unsafe') {
    const hasVerifiedObs = Array.isArray(record.verifiedObservations) && record.verifiedObservations.length > 0;
    const hasVerifiedFeature = Object.values(record.accessibleFeatures || {}).some(
      (f) => f && f.status && f.status !== FEATURE_STATUSES.UNVERIFIED && isValidCalendarDate(f.evidenceDate)
    );
    if (!hasVerifiedObs && !hasVerifiedFeature) {
      errors.push('Route gaps and segments cannot be classified as safe or unsafe without dated physical or official evidence.');
    }
  }

  // Geometry checks
  const geom = validateSegmentGeometry(record);
  if (!geom.valid) {
    errors.push(...geom.issues);
  }
  warnings.push(...geom.warnings);

  // Sensitive data checks across text fields
  const textToScan = [record.title, record.locality, record.officialClaim, record.explanatoryGuidance, record.provenanceNote]
    .filter(Boolean)
    .join(' ');
  const pii = detectSensitiveData(textToScan);
  if (pii.length > 0) {
    errors.push(`Prohibited personal data detected in public record fields: ${pii.join(', ')}.`);
  }

  // Accessible feature keys check
  if (record.accessibleFeatures && typeof record.accessibleFeatures === 'object') {
    for (const [k, v] of Object.entries(record.accessibleFeatures)) {
      if (!ACCESSIBLE_FEATURE_KEYS.includes(k)) {
        warnings.push(`Unrecognized accessible feature key "${k}".`);
      }
      if (v && v.status && !Object.values(FEATURE_STATUSES).includes(v.status)) {
        errors.push(`Invalid status "${v.status}" for accessible feature "${k}".`);
      }
    }
  }

  const freshness = getFreshnessSummary(record, nowDate);
  if (freshness.isFutureDate) {
    errors.push(freshness.reason);
  } else if (freshness.isStale) {
    warnings.push(freshness.reason);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    missingFields: computeMissingFields(record),
    geometry: geom,
    freshness,
  };
}

/**
 * Strips EXIF/APP/COM metadata segments from JPEG bytes while keeping image frames intact.
 */
export function stripJpegMetadataBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 4) return bytes;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const out = [0xff, 0xd8];
  let i = 2;
  while (i < bytes.length - 1) {
    if (bytes[i] !== 0xff) break;
    const marker = bytes[i + 1];
    if (marker === 0xda) {
      // Start of Scan: copy rest of stream
      for (let j = i; j < bytes.length; j += 1) out.push(bytes[j]);
      return new Uint8Array(out);
    }
    if (marker === 0xd9) {
      out.push(0xff, 0xd9);
      return new Uint8Array(out);
    }
    if (i + 3 >= bytes.length) break;
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2 || i + 2 + segLen > bytes.length) break;
    const isAppOrComment = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!isAppOrComment) {
      for (let j = i; j < i + 2 + segLen; j += 1) out.push(bytes[j]);
    }
    i += 2 + segLen;
  }
  return new Uint8Array(out);
}

/**
 * Strips ancillary metadata chunks (tEXt, zTXt, iTXt, eXIf, tIME) from PNG bytes.
 */
export function stripPngMetadataBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 16) return bytes;
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i += 1) {
    if (bytes[i] !== sig[i]) return bytes;
  }
  const dropTypes = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
  const out = [...sig];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const len =
      ((bytes[offset] << 24) >>> 0) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3];
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7]
    );
    const chunkTotal = 12 + len;
    if (offset + chunkTotal > bytes.length) break;
    if (!dropTypes.has(type)) {
      for (let j = offset; j < offset + chunkTotal; j += 1) out.push(bytes[j]);
    }
    offset += chunkTotal;
    if (type === 'IEND') break;
  }
  return new Uint8Array(out);
}

function detectMagicMime(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 4) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'application/pdf';
  if (
    bytes.length >= 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function validateEvidenceUpload({ name = '', type = '', size = 0, bytes = null, width = null, height = null } = {}) {
  const cleanName = sanitizeText(String(name || ''), 120);
  const lowerName = cleanName.toLowerCase();

  for (const blockedExt of EVIDENCE_POLICY.blockedExtensions) {
    if (lowerName.endsWith(blockedExt)) {
      return { valid: false, error: `Blocked unsafe file extension (${blockedExt}). Allowed: JPG, PNG, WEBP, PDF.` };
    }
  }
  const hasAllowedExt = EVIDENCE_POLICY.allowedExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return { valid: false, error: 'Unsupported file extension. Upload only JPG, PNG, WEBP, or PDF files.' };
  }
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(type)) {
    return { valid: false, error: `Unsupported MIME type "${type || 'unknown'}".` };
  }
  if (!Number.isFinite(size) || size <= 0) {
    return { valid: false, error: 'File appears empty.' };
  }
  if (size > EVIDENCE_POLICY.maxSizeBytes) {
    return { valid: false, error: 'File exceeds the 2 MB maximum local attachment limit.' };
  }
  if (width !== null && width > EVIDENCE_POLICY.maxWidthPx) {
    return { valid: false, error: `Image width exceeds ${EVIDENCE_POLICY.maxWidthPx}px limit.` };
  }
  if (height !== null && height > EVIDENCE_POLICY.maxHeightPx) {
    return { valid: false, error: `Image height exceeds ${EVIDENCE_POLICY.maxHeightPx}px limit.` };
  }

  let metadataStripped = false;
  let strippedBytes = bytes;
  if (bytes instanceof Uint8Array) {
    const headerAscii = new TextDecoder('ascii', { fatal: false }).decode(bytes.slice(0, 64)).toLowerCase();
    if (headerAscii.includes('<svg') || headerAscii.includes('<html') || headerAscii.includes('<script')) {
      return { valid: false, error: 'Rejected active HTML/SVG markup payload masquerading as evidence.' };
    }
    const detected = detectMagicMime(bytes);
    if (!detected || detected !== type) {
      return { valid: false, error: `File signature does not match declared type ${type}.` };
    }
    if (detected === 'image/jpeg') {
      strippedBytes = stripJpegMetadataBytes(bytes);
      metadataStripped = true;
    } else if (detected === 'image/png') {
      strippedBytes = stripPngMetadataBytes(bytes);
      metadataStripped = true;
    } else if (detected === 'image/webp') {
      metadataStripped = true;
    }
  }

  return {
    valid: true,
    metadata: {
      id: `EV-${Date.now().toString(36).toUpperCase()}`,
      fileName: cleanName,
      mimeType: type,
      sizeBytes: size,
      strippedSizeBytes: strippedBytes instanceof Uint8Array ? strippedBytes.length : size,
      metadataStripped,
      privateDeviceOnly: true,
      warning:
        type === 'application/pdf'
          ? 'PDF embedded author/title metadata cannot be stripped automatically in browser; inspect before sharing directly on an official portal.'
          : 'EXIF/GPS markers stripped locally; manually crop faces, house numbers, and vehicle plates.',
    },
  };
}

export function createUserReminder({ segmentId, targetDate, note = '' }) {
  if (!isValidCalendarDate(targetDate)) {
    return { ok: false, error: 'Reminder date must be a valid YYYY-MM-DD calendar date.' };
  }
  const cleanNote = sanitizeText(note, 240);
  const pii = detectSensitiveData(cleanNote);
  if (pii.length > 0) {
    return { ok: false, error: `Remove personal identifiers from local reminder (${pii.join(', ')}).` };
  }
  return {
    ok: true,
    reminder: {
      id: `REM-${Date.now().toString(36).toUpperCase()}`,
      segmentId: sanitizeText(segmentId, 80),
      targetDate,
      note: cleanNote,
      isUserEnteredReminder: true,
      isOfficialDate: false,
      sourceLabel: 'User-entered local reminder (non-official)',
      createdAt: new Date().toISOString(),
    },
  };
}

export function scopeKeyForActor(actorId) {
  const clean = typeof actorId === 'string' && actorId.trim() ? actorId.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  return clean ? `user:${clean}` : 'guest';
}

function getEmptyScopePayload() {
  return {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    checklistIds: [],
    evidenceInventory: [],
    reminders: [],
    privateNotesBySegment: {},
    updatedAt: null,
  };
}

export function loadWorkspaceState(actorId = null, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return getEmptyScopePayload();
  const scope = scopeKeyForActor(actorId);
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return getEmptyScopePayload();
    const parsed = JSON.parse(raw);
    const scoped = parsed?.scopes?.[scope];
    if (!scoped || typeof scoped !== 'object') return getEmptyScopePayload();
    return {
      ...getEmptyScopePayload(),
      ...scoped,
      checklistIds: Array.isArray(scoped.checklistIds) ? scoped.checklistIds : [],
      evidenceInventory: Array.isArray(scoped.evidenceInventory) ? scoped.evidenceInventory : [],
      reminders: Array.isArray(scoped.reminders) ? scoped.reminders : [],
      privateNotesBySegment:
        scoped.privateNotesBySegment && typeof scoped.privateNotesBySegment === 'object'
          ? scoped.privateNotesBySegment
          : {},
    };
  } catch {
    return getEmptyScopePayload();
  }
}

export function saveWorkspaceState(
  actorId = null,
  state = {},
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!storage) return { ok: false, reason: 'Storage unavailable.' };
  const scope = scopeKeyForActor(actorId);

  let root = { schemaVersion: STORAGE_SCHEMA_VERSION, scopes: {} };
  try {
    const existing = storage.getItem(STORAGE_KEY);
    if (existing) {
      const parsed = JSON.parse(existing);
      if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
        root = parsed;
      }
    }
  } catch {
    root = { schemaVersion: STORAGE_SCHEMA_VERSION, scopes: {} };
  }

  const nextScope = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    checklistIds: Array.isArray(state.checklistIds) ? state.checklistIds.slice(0, 20) : [],
    evidenceInventory: Array.isArray(state.evidenceInventory) ? state.evidenceInventory.slice(0, 20) : [],
    reminders: Array.isArray(state.reminders) ? state.reminders.slice(0, 30) : [],
    privateNotesBySegment:
      state.privateNotesBySegment && typeof state.privateNotesBySegment === 'object'
        ? state.privateNotesBySegment
        : {},
    updatedAt: new Date().toISOString(),
  };

  root.scopes[scope] = nextScope;
  const serialized = JSON.stringify(root);
  const check = inspectStorageWrite(STORAGE_KEY, serialized, 'localStorage');
  if (!check.allowed) {
    return { ok: false, reason: check.reason, violationType: check.violationType };
  }

  try {
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'Browser storage write failed.' };
  }
}

export function clearWorkspaceState(actorId = null, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  const scope = scopeKeyForActor(actorId);
  try {
    const existing = storage.getItem(STORAGE_KEY);
    if (!existing) return true;
    const parsed = JSON.parse(existing);
    if (parsed?.scopes?.[scope]) {
      delete parsed.scopes[scope];
      if (Object.keys(parsed.scopes).length === 0) {
        storage.removeItem(STORAGE_KEY);
      } else {
        storage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function buildChecklistJsonExport(state = {}) {
  return JSON.stringify(
    {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      tool: '5232-public-city-footpath-continuity-crossing-gap-map',
      exportedAt: new Date().toISOString(),
      checklistIds: Array.isArray(state.checklistIds) ? state.checklistIds : [],
      evidenceInventory: (Array.isArray(state.evidenceInventory) ? state.evidenceInventory : []).map((ev) => ({
        id: ev.id,
        fileName: ev.fileName,
        mimeType: ev.mimeType,
        sizeBytes: ev.sizeBytes,
        metadataStripped: Boolean(ev.metadataStripped),
      })),
      reminders: (Array.isArray(state.reminders) ? state.reminders : []).map((r) => ({
        id: r.id,
        segmentId: r.segmentId,
        targetDate: r.targetDate,
        note: sanitizeText(r.note, 240),
        isUserEnteredReminder: true,
        isOfficialDate: false,
      })),
    },
    null,
    2
  );
}

export function parseChecklistJsonImport(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'Invalid JSON backup object.' };
    const pii = detectSensitiveData(JSON.stringify(parsed));
    if (pii.length > 0) {
      return { ok: false, error: `Import rejected due to personal data patterns: ${pii.join(', ')}.` };
    }
    const reminders = (Array.isArray(parsed.reminders) ? parsed.reminders : [])
      .filter((r) => r && isValidCalendarDate(r.targetDate))
      .map((r) => ({
        id: sanitizeText(r.id || `REM-${Date.now()}`, 40),
        segmentId: sanitizeText(r.segmentId || '', 80),
        targetDate: r.targetDate,
        note: sanitizeText(r.note || '', 240),
        isUserEnteredReminder: true,
        isOfficialDate: false,
        sourceLabel: 'User-entered local reminder (non-official)',
      }));

    return {
      ok: true,
      state: {
        checklistIds: Array.isArray(parsed.checklistIds)
          ? parsed.checklistIds.map((x) => sanitizeText(String(x), 60)).filter(Boolean)
          : [],
        evidenceInventory: (Array.isArray(parsed.evidenceInventory) ? parsed.evidenceInventory : []).map((ev) => ({
          id: sanitizeText(ev.id || '', 40),
          fileName: sanitizeText(ev.fileName || '', 120),
          mimeType: sanitizeText(ev.mimeType || '', 40),
          sizeBytes: Number(ev.sizeBytes) || 0,
          metadataStripped: Boolean(ev.metadataStripped),
          privateDeviceOnly: true,
        })),
        reminders,
      },
    };
  } catch {
    return { ok: false, error: 'Malformed JSON backup file.' };
  }
}
