/**
 * Consent-gated, actor-scoped local storage for Public Library Facility Feedback (#3615).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_library_facility_feedback_v1`.
 * - Persists ONLY when explicit user consent is granted.
 * - Rejects personal identifiers, library card numbers, borrowing history, and reading preferences.
 * - Preserves corrupt storage on read failure with an explicit error so users can retry or clear.
 * - Supports correction (upsert), single-record deletion, and full erasure on consent withdrawal.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  SCHEMA_VERSION,
  detectProhibitedPrivacyData,
} from './libraryFacilityFeedbackService.js';

export const LIBRARY_FEEDBACK_STORAGE_KEY = 'chs_library_facility_feedback_v1';
const MAX_STORED_REPORTS = 100;

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveActorScope(actorId) {
  if (actorId) return String(actorId);
  return getCurrentActor()?.id || 'guest';
}

function sanitizeRecordList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim())
    .slice(0, MAX_STORED_REPORTS)
    .map((item) => ({ ...item, schemaVersion: item.schemaVersion || SCHEMA_VERSION }));
}

function inspectReportsForPrivacy(reports) {
  for (const r of reports) {
    const combined = [
      r.customLibraryName,
      r.customJurisdiction,
      r.locationZone,
      r.description,
      r.acknowledgement?.ackRef,
      ...(Array.isArray(r.history) ? r.history.map((h) => h.note) : []),
    ]
      .filter(Boolean)
      .join(' ');
    const violations = detectProhibitedPrivacyData(combined);
    if (violations.length > 0) return violations;
  }
  return [];
}

function readEnvelope(storage) {
  if (!storage) return { ok: true, envelope: { schemaVersion: SCHEMA_VERSION, actors: {} }, error: '' };
  try {
    const raw = storage.getItem(LIBRARY_FEEDBACK_STORAGE_KEY);
    if (!raw) {
      return { ok: true, envelope: { schemaVersion: SCHEMA_VERSION, actors: {} }, error: '' };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      throw new Error('Unexpected storage format.');
    }
    return { ok: true, envelope: parsed, error: '' };
  } catch {
    return {
      ok: false,
      envelope: null,
      error: 'Saved library feedback on this device could not be read. Existing browser data was left untouched.',
    };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(LIBRARY_FEEDBACK_STORAGE_KEY, envelope, storage);
}

export function getLibraryFeedbackConsent(explicitStorage, actorId = null) {
  const storage = resolveStorage(explicitStorage);
  if (!storage) return false;
  const { ok, envelope } = readEnvelope(storage);
  if (!ok || !envelope) return false;
  const scope = resolveActorScope(actorId);
  return Boolean(envelope.actors?.[scope]?.consentGranted);
}

export function setLibraryFeedbackConsent(granted, explicitStorage, actorId = null) {
  const storage = resolveStorage(explicitStorage);
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false, error: 'Browser storage is unavailable.' };

  const readRes = readEnvelope(storage);
  const env = readRes.ok && readRes.envelope ? readRes.envelope : { schemaVersion: SCHEMA_VERSION, actors: {} };
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(LIBRARY_FEEDBACK_STORAGE_KEY);
        return { consentGranted: false, persisted: true, error: '' };
      } catch {
        return { consentGranted: false, persisted: false, error: 'Could not clear browser storage.' };
      }
    }
    const ok = writeEnvelope(storage, { schemaVersion: SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok, error: ok ? '' : 'Could not update storage.' };
  }

  actors[scope] = {
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    reports: sanitizeRecordList(actors[scope]?.reports || []),
  };
  const ok = writeEnvelope(storage, { schemaVersion: SCHEMA_VERSION, actors });
  return {
    consentGranted: ok,
    persisted: ok,
    error: ok ? '' : 'Could not enable local feedback storage.',
  };
}

export function loadLibraryFeedbackReports(explicitStorage, actorId = null) {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return { ok: true, consentGranted: false, reports: [], error: '' };
  }
  const readRes = readEnvelope(storage);
  if (!readRes.ok) {
    return { ok: false, consentGranted: false, reports: [], error: readRes.error };
  }
  const scope = resolveActorScope(actorId);
  const bucket = readRes.envelope.actors?.[scope];
  if (!bucket?.consentGranted) {
    return { ok: true, consentGranted: false, reports: [], error: '' };
  }
  return {
    ok: true,
    consentGranted: true,
    reports: sanitizeRecordList(bucket.reports || []),
    error: '',
  };
}

export function saveLibraryFeedbackReports(reports, explicitStorage, actorId = null) {
  const cleanList = sanitizeRecordList(reports);
  const violations = inspectReportsForPrivacy(cleanList);
  if (violations.length > 0) {
    return {
      ok: false,
      reports: cleanList,
      error: `Save blocked to protect privacy: detected ${violations.join(', ')}.`,
    };
  }

  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return {
      ok: false,
      reports: cleanList,
      error: 'Browser storage is unavailable; records remain in memory for this session only.',
    };
  }

  const readRes = readEnvelope(storage);
  if (!readRes.ok) {
    return { ok: false, reports: cleanList, error: readRes.error };
  }

  const scope = resolveActorScope(actorId);
  const existingBucket = readRes.envelope.actors?.[scope];
  if (!existingBucket?.consentGranted) {
    return {
      ok: false,
      reports: cleanList,
      error: 'Enable local storage consent before saving feedback records to this device.',
    };
  }

  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSION,
    actors: {
      ...(readRes.envelope.actors || {}),
      [scope]: {
        ...existingBucket,
        consentGranted: true,
        reports: cleanList,
      },
    },
  };

  const written = writeEnvelope(storage, nextEnvelope);
  if (!written) {
    return {
      ok: false,
      reports: cleanList,
      error: 'Storage write was blocked by privacy guard or browser restrictions.',
    };
  }

  return { ok: true, reports: cleanList, error: '' };
}

export function upsertLibraryFeedbackReport(report, currentReports = [], explicitStorage, actorId = null) {
  const list = Array.isArray(currentReports) ? currentReports : [];
  const exists = list.some((item) => item.id === report.id);
  const next = exists ? list.map((item) => (item.id === report.id ? report : item)) : [report, ...list];
  return saveLibraryFeedbackReports(next, explicitStorage, actorId);
}

export function deleteLibraryFeedbackReport(reportId, currentReports = [], explicitStorage, actorId = null) {
  const list = Array.isArray(currentReports) ? currentReports : [];
  const next = list.filter((item) => item.id !== reportId);
  return saveLibraryFeedbackReports(next, explicitStorage, actorId);
}

export function clearAllLibraryFeedbackReports(explicitStorage, actorId = null) {
  const storage = resolveStorage(explicitStorage);
  if (!storage) return { ok: true, reports: [], error: '' };

  const readRes = readEnvelope(storage);
  if (!readRes.ok) {
    // Allow explicit user-triggered full reset to remove corrupt key.
    try {
      storage.removeItem(LIBRARY_FEEDBACK_STORAGE_KEY);
      return { ok: true, reports: [], error: '' };
    } catch {
      return { ok: false, reports: [], error: 'Could not clear browser storage.' };
    }
  }

  const scope = resolveActorScope(actorId);
  const actors = { ...(readRes.envelope.actors || {}) };
  if (!actors[scope]) {
    return { ok: true, reports: [], error: '' };
  }
  actors[scope] = {
    ...actors[scope],
    reports: [],
  };
  const written = writeEnvelope(storage, { schemaVersion: SCHEMA_VERSION, actors });
  return {
    ok: written,
    reports: [],
    error: written ? '' : 'Could not clear saved feedback records.',
  };
}
