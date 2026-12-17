/**
 * Consent-gated, actor-scoped progress persistence for the Civic Data Forensics Lab (#3529).
 *
 * - Stores progress locally via `civicbridge_forensics_lab_v1` (allowlisted in
 *   sensitiveStorageGuardService.js) ONLY after explicit user consent.
 * - Scopes snapshots by authenticated actor ID (`getCurrentActor()?.id || 'guest'`)
 *   and supports optional syncing via an authenticated draft-sync client when provided.
 * - Never stores Aadhaar, bank details, passwords, OTPs, or sensitive PII.
 */

import { getCurrentActor } from './accessControl';
import { safeStorageWrite } from './sensitiveStorageGuardService';
import { migrateProgressPayload, SCHEMA_VERSION } from './civicForensicsLabService';

export const CIVIC_FORENSICS_STORAGE_KEY = 'civicbridge_forensics_lab_v1';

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
    const raw = storage.getItem(CIVIC_FORENSICS_STORAGE_KEY);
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
  return safeStorageWrite(CIVIC_FORENSICS_STORAGE_KEY, envelope, storage);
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

export function loadLabProgress(scenario, { storage = resolveStorage(), actorId = null } = {}) {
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
  return {
    ...migrated,
    consentGranted: true,
  };
}

export function saveLabProgress(scenarioSlug, session, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioSlug || !session) return { saved: false, reason: 'unavailable' };
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) {
    return { saved: false, reason: 'consent_required' };
  }

  const nextActors = {
    ...(env.actors || {}),
    [scope]: {
      ...actorBucket,
      scenarios: {
        ...(actorBucket.scenarios || {}),
        [scenarioSlug]: {
          ...session,
          savedAt: new Date().toISOString().slice(0, 10),
        },
      },
    },
  };

  const saved = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
  return { saved, reason: saved ? null : 'storage_write_failed' };
}

export function resetLabProgress(scenarioSlug, { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage || !scenarioSlug) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.scenarios?.[scenarioSlug]) return true;

  const nextScenarios = { ...actorBucket.scenarios };
  delete nextScenarios[scenarioSlug];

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

export function clearAllLabProgress({ storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return false;
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  if (!env.actors?.[scope]) return true;

  const nextActors = { ...env.actors };
  delete nextActors[scope];

  if (Object.keys(nextActors).length === 0) {
    try {
      storage.removeItem(CIVIC_FORENSICS_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
}

export function listSavedScenarioProgress(scenarios = [], { storage = resolveStorage(), actorId = null } = {}) {
  if (!storage) return {};
  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorBucket = env.actors?.[scope];
  if (!actorBucket?.consentGranted) return {};

  const out = {};
  scenarios.forEach((sc) => {
    const raw = actorBucket.scenarios?.[sc.slug];
    if (raw) {
      const migrated = migrateProgressPayload(raw, sc);
      if (migrated.session) out[sc.slug] = migrated.session;
    }
  });
  return out;
}
