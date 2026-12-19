/**
 * Consent-gated, actor-scoped local progress persistence for the
 * Community Mediation Practice Arena (#3560).
 *
 * - Disabled by default until explicit user consent is granted.
 * - Uses allowlisted key `civicbridge_community_mediation_v1` via safeStorageWrite.
 * - Never persists real Aadhaar, PAN, bank details, passwords, OTPs, or raw documents.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './communityMediationService';

export const MEDIATION_STORAGE_KEY = 'civicbridge_community_mediation_v1';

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
  if (!storage) return { version: SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(MEDIATION_STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(MEDIATION_STORAGE_KEY, envelope, storage);
}

export function getMediationStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setMediationStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(MEDIATION_STORAGE_KEY);
      } catch {
        // Ignore removal errors when storage is unavailable
      }
      return { consentGranted: false, persisted: true };
    }
    const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    ...(actors[scope] || {}),
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    scenarios: actors[scope]?.scenarios || {},
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function saveMediationProgress(
  scenario,
  sessionState,
  { storage = resolveStorage(), actorId = null } = {}
) {
  if (!storage || !scenario || !sessionState) return { saved: false, reason: 'unavailable' };
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) {
    return { saved: false, reason: 'consent_required' };
  }

  const actors = { ...(env.actors || {}) };
  actors[scope] = {
    ...actors[scope],
    scenarios: {
      ...(actors[scope].scenarios || {}),
      [scenario.id]: sessionState,
    },
  };

  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { saved: ok, reason: ok ? null : 'blocked_or_failed' };
}

export function loadMediationProgress(
  scenario,
  { storage = resolveStorage(), actorId = null } = {}
) {
  if (!storage || !scenario) {
    return { status: 'empty', session: null, consentGranted: false };
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  const consentGranted = Boolean(actorRecord?.consentGranted);
  if (!consentGranted) {
    return { status: 'consent_not_granted', session: null, consentGranted: false };
  }

  const raw = actorRecord?.scenarios?.[scenario.id];
  if (!raw) {
    return { status: 'empty', session: null, consentGranted: true };
  }

  const migrated = migrateProgressPayload(raw, scenario);
  if (!migrated) {
    return { status: 'corrupted', session: null, consentGranted: true };
  }
  return { status: 'loaded', session: migrated, consentGranted: true };
}

export function listSavedMediationProgress(
  scenarios = [],
  { storage = resolveStorage(), actorId = null } = {}
) {
  if (!storage) return {};
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  if (!actorRecord?.consentGranted) return {};

  const out = {};
  for (const sc of scenarios) {
    const raw = actorRecord.scenarios?.[sc.id];
    if (raw) {
      const migrated = migrateProgressPayload(raw, sc);
      if (migrated) out[sc.id] = migrated;
    }
  }
  return out;
}

export function resetMediationProgress(
  scenarioId,
  { storage = resolveStorage(), actorId = null } = {}
) {
  if (!storage || !scenarioId) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  if (!actorRecord) return true;

  const scenarios = { ...(actorRecord.scenarios || {}) };
  delete scenarios[scenarioId];
  const actors = {
    ...(env.actors || {}),
    [scope]: { ...actorRecord, scenarios },
  };
  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
}

export function clearAllMediationProgress({ storage = resolveStorage(), actorId = null } = {}) {
  return setMediationStorageConsent(false, storage, actorId).persisted;
}
