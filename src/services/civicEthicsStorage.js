/**
 * Consent-gated, actor-scoped progress persistence for Civic Ethics Dilemma Simulator (#3559).
 *
 * - Uses allowlisted key `civicbridge_ethics_dilemma_v1` via safeStorageWrite.
 * - Writes ONLY after explicit user consent.
 * - Stores only non-identifying decision IDs, redaction action keys, and hint counts.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './civicEthicsService';

export const ETHICS_STORAGE_KEY = 'civicbridge_ethics_dilemma_v1';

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
    const raw = storage.getItem(ETHICS_STORAGE_KEY);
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
  return safeStorageWrite(ETHICS_STORAGE_KEY, envelope, storage);
}

export function getStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(ETHICS_STORAGE_KEY);
        return { consentGranted: false, persisted: true };
      } catch {
        return { consentGranted: false, persisted: false };
      }
    }
    const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    ...(actors[scope] || {}),
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString(),
    progress: actors[scope]?.progress || {},
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function saveScenarioProgress(scenarioId, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioId || !session) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) return false;

  const sanitized = {
    schemaVersion: SCHEMA_VERSION,
    scenarioId,
    mode: session.mode,
    currentNodeId: session.currentNodeId,
    completed: Boolean(session.completed),
    branchDecisions: session.branchDecisions || {},
    redactionDecisions: session.redactionDecisions || {},
    revealedHints: session.revealedHints || {},
    history: Array.isArray(session.history) ? session.history : [],
    updatedAt: session.updatedAt || new Date().toISOString(),
  };

  const nextActors = {
    ...env.actors,
    [scope]: {
      ...env.actors[scope],
      progress: {
        ...(env.actors[scope].progress || {}),
        [scenarioId]: sanitized,
      },
    },
  };

  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
}

export function loadScenarioProgress(scenarioId, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioId) return null;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) return null;
  const raw = env.actors[scope].progress?.[scenarioId];
  return migrateProgressPayload(raw);
}

export function listSavedProgress(scenarios = [], { storage = resolveStorage(), actorId = null } = {}) {
  const result = {};
  if (!storage) return result;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]?.consentGranted) return result;
  const progressMap = env.actors[scope].progress || {};
  scenarios.forEach((sc) => {
    const migrated = migrateProgressPayload(progressMap[sc.id]);
    if (migrated) result[sc.id] = migrated;
  });
  return result;
}

export function resetScenarioProgress(scenarioId, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioId) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]) return false;

  const nextProgress = { ...(env.actors[scope].progress || {}) };
  delete nextProgress[scenarioId];

  return writeEnvelope(storage, {
    version: SCHEMA_VERSION,
    actors: {
      ...env.actors,
      [scope]: {
        ...env.actors[scope],
        progress: nextProgress,
      },
    },
  });
}

export function clearAllEthicsProgress({ storage = resolveStorage(), actorId = null } = {}) {
  return setStorageConsent(false, storage, actorId);
}
