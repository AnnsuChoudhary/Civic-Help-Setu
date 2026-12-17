/**
 * Consent-gated, actor-scoped progress persistence for the
 * Municipal Boundary Change Impact Simulator (#3575).
 *
 * - Stores progress under `civicbridge_ward_boundary_sim_v1` (allowlisted in
 *   sensitiveStorageGuardService.js) ONLY after explicit user opt-in consent.
 * - Scopes snapshots by actor ID (`getCurrentActor()?.id || 'guest'`).
 * - Provides explicit scenario reset and full delete / withdraw-consent controls.
 * - Never stores Aadhaar, PAN, EPIC, passwords, OTPs, financial details, or personal documents.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './wardBoundarySimulatorService';

export const WARD_BOUNDARY_STORAGE_KEY = 'civicbridge_ward_boundary_sim_v1';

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
    const raw = storage.getItem(WARD_BOUNDARY_STORAGE_KEY);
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
  return safeStorageWrite(WARD_BOUNDARY_STORAGE_KEY, envelope, storage);
}

export function getBoundarySimConsent(storage = resolveStorage(), actorId = null) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  return Boolean(env.actors?.[scope]?.consentGranted);
}

export function setBoundarySimConsent(granted, storage = resolveStorage(), actorId = null) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { consentGranted: false, persisted: false };

  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(WARD_BOUNDARY_STORAGE_KEY);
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

export function loadBoundarySimProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario) {
    return { status: 'empty', session: null, consentGranted: false };
  }
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { status: 'no_consent', session: null, consentGranted: false };
  }
  const rawSaved = actorBucket.scenarios?.[scenario.id];
  if (!rawSaved) {
    return { status: 'empty', session: null, consentGranted: true };
  }
  const migrated = migrateProgressPayload(rawSaved, scenario);
  if (!migrated) {
    return { status: 'invalid', session: null, consentGranted: true };
  }
  return {
    status: 'loaded',
    session: migrated,
    updatedAt: rawSaved.updatedAt || null,
    consentGranted: true,
  };
}

export function saveBoundarySimProgress(scenario, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario || !session) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return false;

  const actors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [scenario.id]: {
          ...session,
          scenarioId: scenario.id,
          updatedAt: new Date().toISOString(),
        },
      },
    },
  };

  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
}

export function listSavedBoundarySimProgress(scenarios = [], { storage = resolveStorage(), actorId = null } = {}) {
  const result = {};
  if (!storage) return result;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return result;

  for (const sc of scenarios) {
    const raw = actorBucket.scenarios?.[sc.id];
    if (raw) {
      const migrated = migrateProgressPayload(raw, sc);
      if (migrated) {
        result[sc.id] = {
          completed: migrated.completed,
          currentStageId: migrated.currentStageId,
          alignmentScore: migrated.alignmentScore,
          updatedAt: raw.updatedAt || null,
        };
      }
    }
  }
  return result;
}

export function resetBoundarySimProgress(scenarioId, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioId) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket) return true;

  const nextScenarios = { ...(actorBucket.scenarios || {}) };
  delete nextScenarios[scenarioId];

  return writeEnvelope(storage, {
    version: SCHEMA_VERSION,
    actors: {
      ...(env.actors || {}),
      [scope]: {
        ...actorBucket,
        scenarios: nextScenarios,
      },
    },
  });
}

export function clearAllBoundarySimProgress({ storage = resolveStorage(), actorId = null, withdrawConsent = true } = {}) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (withdrawConsent) {
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(WARD_BOUNDARY_STORAGE_KEY);
        return true;
      } catch {
        return false;
      }
    }
    return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  }

  if (actors[scope]) {
    actors[scope] = {
      ...actors[scope],
      scenarios: {},
    };
    return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  }
  return true;
}
