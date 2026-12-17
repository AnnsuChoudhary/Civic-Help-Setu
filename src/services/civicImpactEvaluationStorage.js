/**
 * Consent-gated, actor-scoped progress persistence for the Civic Impact Evaluation Lab (#3569).
 *
 * - Stores progress locally via `civicbridge_impact_eval_v1` (allowlisted in
 *   sensitiveStorageGuardService.js) ONLY after explicit user consent.
 * - Scopes snapshots by authenticated actor ID (`getCurrentActor()?.id || 'guest'`).
 * - Never stores real identity documents, OTPs, credentials, or financial details.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './civicImpactEvaluationService';

export const IMPACT_EVAL_STORAGE_KEY = 'civicbridge_impact_eval_v1';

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
    const raw = storage.getItem(IMPACT_EVAL_STORAGE_KEY);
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
  return safeStorageWrite(IMPACT_EVAL_STORAGE_KEY, envelope, storage);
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
        storage.removeItem(IMPACT_EVAL_STORAGE_KEY);
      } catch {
        // Ignore storage deletion failure when unavailable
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

export function loadImpactLabProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario) {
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
  if (!migrated.ok) {
    return {
      status: 'migrated_reset',
      session: null,
      consentGranted: true,
      reason: migrated.reason,
    };
  }

  return {
    status: 'loaded',
    session: migrated.state,
    consentGranted: true,
    reason: null,
  };
}

export function saveImpactLabProgress(scenario, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenario || !session) return { saved: false, reason: 'missing_arguments' };
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'consent_required' };
  }

  const updatedActors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [scenario.slug]: {
          ...session,
          savedAt: new Date().toISOString().slice(0, 10),
        },
      },
    },
  };

  const ok = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: updatedActors });
  return { saved: ok, reason: ok ? null : 'write_blocked' };
}

export function resetImpactLabProgress(slug, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !slug) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.scenarios) return false;

  const nextScenarios = { ...actorBucket.scenarios };
  delete nextScenarios[slug];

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

export function clearAllImpactLabProgress({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };
  delete actors[scope];
  if (Object.keys(actors).length === 0) {
    try {
      storage.removeItem(IMPACT_EVAL_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
}

export function listSavedImpactLabProgress(scenarios, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !Array.isArray(scenarios)) return {};
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return {};

  const out = {};
  scenarios.forEach((sc) => {
    const snap = actorBucket.scenarios?.[sc.slug];
    if (snap) {
      const migrated = migrateProgressPayload(snap, sc);
      if (migrated.ok) {
        out[sc.slug] = {
          completed: Boolean(migrated.state.completed),
          stagesAnswered: Object.keys(migrated.state.answers || {}).length,
          totalStages: sc.stages.length,
          selectedDesign: migrated.state.selectedDesign,
          savedAt: snap.savedAt || null,
        };
      }
    }
  });
  return out;
}
