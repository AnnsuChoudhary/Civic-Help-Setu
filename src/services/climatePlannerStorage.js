/**
 * @file climatePlannerStorage.js
 * @description Consent-gated, actor-scoped localStorage persistence for the
 * Climate Adaptation Town Planner (#3534).
 *
 * - Writes only after explicit opt-in consent via `safeStorageWrite` under allowlisted
 *   key `chs_climate_town_planner_v1`.
 * - Rejects Aadhaar, PAN, IFSC, OTP, password, or corrupted/mismatched schema/data versions.
 * - Provides one-click reset and consent revocation purge.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  CLIMATE_PLANNER_SCHEMA_VERSION,
  findSensitivePersonalData,
  validatePersistedProgress,
} from '../data/climatePlannerSchema.js';

export const CLIMATE_PLANNER_STORAGE_KEY = 'chs_climate_town_planner_v1';

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function resolveStorageScope(actor = null) {
  if (actor && typeof actor === 'object' && actor.id) return String(actor.id);
  if (typeof actor === 'string' && actor.trim()) return actor.trim();
  return getCurrentActor()?.id || 'guest';
}

function readEnvelope(storage) {
  if (!storage) return { version: CLIMATE_PLANNER_SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(CLIMATE_PLANNER_STORAGE_KEY);
    if (!raw) return { version: CLIMATE_PLANNER_SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: CLIMATE_PLANNER_SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: CLIMATE_PLANNER_SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(CLIMATE_PLANNER_STORAGE_KEY, envelope, storage);
}

export function readStorageConsent({ storage = resolveStorage(), actor = null } = {}) {
  if (!storage) return false;
  const scope = resolveStorageScope(actor);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function grantStorageConsent(granted, { storage = resolveStorage(), actor = null } = {}) {
  if (!storage) return { consentGranted: false, persisted: false };
  const scope = resolveStorageScope(actor);
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(CLIMATE_PLANNER_STORAGE_KEY);
        return { consentGranted: false, persisted: true };
      } catch {
        return { consentGranted: false, persisted: false };
      }
    }
    const ok = writeEnvelope(storage, {
      version: CLIMATE_PLANNER_SCHEMA_VERSION,
      actors,
    });
    return { consentGranted: false, persisted: ok };
  }

  actors[scope] = {
    ...(actors[scope] || {}),
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    session: actors[scope]?.session || null,
  };
  const ok = writeEnvelope(storage, {
    version: CLIMATE_PLANNER_SCHEMA_VERSION,
    actors,
  });
  return { consentGranted: ok, persisted: ok };
}

export function saveProgressWithConsent(
  session,
  { storage = resolveStorage(), actor = null } = {}
) {
  if (!storage || !session) return { saved: false, reason: 'unavailable' };
  const scope = resolveStorageScope(actor);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'no_consent' };
  }

  const pii = findSensitivePersonalData(session);
  if (pii.length > 0) {
    return { saved: false, reason: 'sensitive_data_blocked' };
  }

  const sanitizedSession = {
    schemaVersion: session.schemaVersion || CLIMATE_PLANNER_SCHEMA_VERSION,
    packId: session.packId,
    dataVersion: session.dataVersion,
    scenarioId: session.scenarioId,
    adapterId: session.adapterId,
    mode: session.mode,
    untimed: true,
    competitiveRanking: false,
    currentStageId: session.currentStageId,
    completedStageIds: Array.isArray(session.completedStageIds)
      ? [...session.completedStageIds]
      : [],
    placements: session.placements || {},
    revealedHintIds: Array.isArray(session.revealedHintIds)
      ? [...session.revealedHintIds]
      : [],
    history: Array.isArray(session.history) ? session.history : [],
    score: Number(session.score) || 0,
    maxPossibleScore: Number(session.maxPossibleScore) || 100,
    savedAt: new Date().toISOString(),
  };

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      consentGranted: true,
      session: sanitizedSession,
    },
  };

  const ok = writeEnvelope(storage, {
    version: CLIMATE_PLANNER_SCHEMA_VERSION,
    actors,
  });
  return { saved: ok, reason: ok ? null : 'write_blocked' };
}

export function loadProgressIfConsented(
  expectedDataVersion,
  expectedSchemaVersion = CLIMATE_PLANNER_SCHEMA_VERSION,
  { storage = resolveStorage(), actor = null } = {}
) {
  if (!storage) {
    return { status: 'unavailable', consentGranted: false, session: null, reason: 'Storage unavailable.' };
  }
  const scope = resolveStorageScope(actor);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { status: 'no_consent', consentGranted: false, session: null, reason: null };
  }
  const raw = actorBucket.session;
  if (!raw) {
    return { status: 'empty', consentGranted: true, session: null, reason: null };
  }

  const validation = validatePersistedProgress(raw, expectedDataVersion, expectedSchemaVersion);
  if (!validation.valid) {
    return {
      status: 'incompatible',
      consentGranted: true,
      session: null,
      reason: validation.reason,
    };
  }

  return {
    status: 'ok',
    consentGranted: true,
    session: raw,
    reason: null,
  };
}

export function resetProgressOnly({ storage = resolveStorage(), actor = null } = {}) {
  if (!storage) return false;
  const scope = resolveStorageScope(actor);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket) return true;

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      session: null,
    },
  };
  return writeEnvelope(storage, {
    version: CLIMATE_PLANNER_SCHEMA_VERSION,
    actors,
  });
}

export function deleteAllPlannerData({ storage = resolveStorage(), actor = null } = {}) {
  return grantStorageConsent(false, { storage, actor }).persisted;
}
