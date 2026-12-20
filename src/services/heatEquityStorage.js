/**
 * Consent-gated, actor-scoped progress persistence for the
 * Urban Heat Equity Detective Game (#3571).
 *
 * - Stores snapshots under `civicbridge_heat_equity_v1` (allowlisted in
 *   sensitiveStorageGuardService.js) ONLY after explicit user opt-in consent.
 * - Scopes snapshots by actor ID (`getCurrentActor()?.id || 'guest'`).
 * - Provides explicit reset (single scenario) and delete/purge (withdraw consent).
 * - Never stores Aadhaar, PAN, passwords, OTPs, financial details, or real addresses.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './heatEquityDetectiveService';

export const HEAT_EQUITY_STORAGE_KEY = 'civicbridge_heat_equity_v1';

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
    const raw = storage.getItem(HEAT_EQUITY_STORAGE_KEY);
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
  return safeStorageWrite(HEAT_EQUITY_STORAGE_KEY, envelope, storage);
}

export function getHeatEquityStorageConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setHeatEquityStorageConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(HEAT_EQUITY_STORAGE_KEY);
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
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
    scenarios: actors[scope]?.scenarios || {},
  };
  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consentGranted: ok, persisted: ok };
}

export function loadHeatEquityProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) {
    return { status: 'unavailable', session: null, consentGranted: false, reason: 'Local storage unavailable.' };
  }
  if (!scenario) {
    return { status: 'empty', session: null, consentGranted: false, reason: null };
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { status: 'no_consent', session: null, consentGranted: false, reason: null };
  }
  const rawSnapshot = actorBucket.scenarios?.[scenario.slug];
  if (!rawSnapshot) {
    return { status: 'empty', session: null, consentGranted: true, reason: null };
  }
  const migrated = migrateProgressPayload(rawSnapshot, scenario);
  return {
    ...migrated,
    consentGranted: true,
  };
}

export function saveHeatEquityProgress(scenario, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario || !session) return { saved: false, reason: 'unavailable' };
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'no_consent' };
  }

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      consentGranted: true,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [scenario.slug]: session,
      },
    },
  };

  const saved = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { saved, reason: saved ? null : 'blocked_or_failed' };
}

export function resetHeatEquityProgress(slug, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !slug) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.scenarios) return true;

  const nextScenarios = { ...actorBucket.scenarios };
  delete nextScenarios[slug];

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: nextScenarios,
    },
  };
  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
}

export function clearAllHeatEquityProgress({ storage = resolveStorage(), actorId = null } = {}) {
  return setHeatEquityStorageConsent(false, storage, actorId).persisted;
}

export function listSavedHeatEquityProgress(scenarios = [], { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return {};
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return {};

  const result = {};
  for (const sc of scenarios) {
    const raw = actorBucket.scenarios?.[sc.slug];
    if (!raw) continue;
    const migrated = migrateProgressPayload(raw, sc);
    if (migrated.status === 'ok' && migrated.session) {
      result[sc.slug] = {
        completed: Boolean(migrated.session.completed),
        currentStageId: migrated.session.currentStageId,
        visitedCount: migrated.session.visitedStageIds?.length || 1,
        equityScore: migrated.session.equityScore || 0,
        privacyScore: migrated.session.privacyScore || 0,
        lastUpdatedAt: migrated.session.lastUpdatedAt || '',
      };
    }
  }
  return result;
}
