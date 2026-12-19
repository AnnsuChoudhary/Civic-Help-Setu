/**
 * Consent-gated, actor-scoped local storage for C&D Disposal & Receipt Logs (#3618).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_cd_debris_records_v1`.
 * - Persists ONLY after explicit user consent.
 * - Supports full correction (update), single-record deletion, and complete erasure.
 * - Never stores Aadhaar, PAN, phone numbers, emails, bank accounts, or full citizen profiles.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  containsSensitivePII,
  normalizeUserRecord,
} from './constructionDebrisFinderService.js';

export const CD_DEBRIS_STORAGE_KEY = 'chs_cd_debris_records_v1';
export const CD_DEBRIS_SCHEMA_VERSION = 1;

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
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

function readEnvelope(storage) {
  if (!storage) return { version: CD_DEBRIS_SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(CD_DEBRIS_STORAGE_KEY);
    if (!raw) return { version: CD_DEBRIS_SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: CD_DEBRIS_SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: CD_DEBRIS_SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(CD_DEBRIS_STORAGE_KEY, envelope, storage);
}

export function getDebrisStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setDebrisStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      storage.removeItem(CD_DEBRIS_STORAGE_KEY);
      return { consentGranted: false, persisted: true };
    }
    const ok = writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    records: Array.isArray(actors[scope]?.records) ? actors[scope].records : [],
  };
  const ok = writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function listStoredDebrisRecords({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return [];
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const bucket = env.actors?.[scope];
  if (!bucket?.consentGranted || !Array.isArray(bucket.records)) return [];
  return [...bucket.records];
}

export function saveDebrisRecord(
  input,
  { storage = resolveStorage(), actorId = null, nowIso = new Date().toISOString() } = {}
) {
  if (!storage) {
    const err = new Error('Browser storage is unavailable.');
    err.code = 'ERR_STORAGE_UNAVAILABLE';
    throw err;
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const bucket = env.actors?.[scope];

  if (!bucket?.consentGranted) {
    const err = new Error('Enable local storage consent before saving a disposal or receipt log.');
    err.code = 'ERR_CONSENT_REQUIRED';
    throw err;
  }

  const normalized = normalizeUserRecord(input, null, nowIso);
  if (containsSensitivePII(JSON.stringify(normalized))) {
    const err = new Error('Sensitive personal data cannot be stored.');
    err.code = 'ERR_SENSITIVE_DATA';
    throw err;
  }

  const currentRecords = Array.isArray(bucket.records) ? bucket.records : [];
  const nextRecords = [normalized, ...currentRecords].slice(0, 50);
  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...bucket,
      records: nextRecords,
    },
  };

  if (!writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors })) {
    const err = new Error('Record blocked by sensitive storage guard.');
    err.code = 'ERR_STORAGE_GUARD';
    throw err;
  }
  return normalized;
}

export function updateDebrisRecord(
  recordId,
  patch,
  { storage = resolveStorage(), actorId = null, nowIso = new Date().toISOString() } = {}
) {
  if (!storage) {
    const err = new Error('Browser storage is unavailable.');
    err.code = 'ERR_STORAGE_UNAVAILABLE';
    throw err;
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const bucket = env.actors?.[scope];
  if (!bucket?.consentGranted) {
    const err = new Error('Enable local storage consent before editing stored records.');
    err.code = 'ERR_CONSENT_REQUIRED';
    throw err;
  }

  const currentRecords = Array.isArray(bucket.records) ? bucket.records : [];
  const existing = currentRecords.find((r) => r.id === recordId);
  if (!existing) {
    const err = new Error('Record not found.');
    err.code = 'ERR_NOT_FOUND';
    throw err;
  }

  const updated = normalizeUserRecord({ ...existing, ...patch, id: existing.id }, existing, nowIso);
  const nextRecords = currentRecords.map((r) => (r.id === recordId ? updated : r));
  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...bucket,
      records: nextRecords,
    },
  };

  if (!writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors })) {
    const err = new Error('Updated record blocked by sensitive storage guard.');
    err.code = 'ERR_STORAGE_GUARD';
    throw err;
  }
  return updated;
}

export function deleteDebrisRecord(recordId, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const bucket = env.actors?.[scope];
  if (!bucket || !Array.isArray(bucket.records)) return false;

  const nextRecords = bucket.records.filter((r) => r.id !== recordId);
  if (nextRecords.length === bucket.records.length) return false;

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...bucket,
      records: nextRecords,
    },
  };
  return writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors });
}

export function clearAllDebrisRecords({ storage = resolveStorage(), actorId = null, revokeConsent = false } = {}) {
  if (!storage) return false;
  if (revokeConsent) {
    return setDebrisStorageConsent(false, storage, actorId).persisted;
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const bucket = env.actors?.[scope];
  if (!bucket) return true;

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...bucket,
      records: [],
    },
  };
  return writeEnvelope(storage, { version: CD_DEBRIS_SCHEMA_VERSION, actors });
}
